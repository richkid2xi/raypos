"""
Batch + stock allocation helpers, report aggregation helpers,
expense summarisation, month-over-month trend queries, and
plain-language insight lines for the report.
"""
from datetime import date, timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import (
    Count, DecimalField, F, IntegerField, Sum, Value,
)
from django.db.models.functions import Coalesce, TruncMonth
from django.utils import timezone

from .models import Batch, Expense, Order, OrderItem, WorkspaceStock


class InsufficientStock(Exception):
    pass


# ---------------------------------------------------------------------------
# Stock / batch helpers
# ---------------------------------------------------------------------------

def recalc_workspace_stock_quantity(workspace, product, save=True):
    """
    Recompute WorkspaceStock.quantity = SUM(Batch.quantity) for the given
    (workspace, product). Creates the WorkspaceStock row if it doesn't
    exist. Call after any Batch create/update/delete.
    """
    total = (
        Batch.objects
        .filter(workspace=workspace, product=product)
        .aggregate(total=Sum('quantity'))['total']
        or 0
    )
    stock, _ = WorkspaceStock.objects.get_or_create(
        workspace=workspace, product=product,
        defaults={'quantity': total, 'price': Decimal('0')},
    )
    if stock.quantity != total:
        stock.quantity = total
        if save:
            stock.save(update_fields=['quantity'])
    return stock


def receive_batch(*, workspace, product, batch_number, expiration,
                  quantity, cost_price=None):
    """
    Receive `quantity` units of `product` in a batch. If a Batch with the
    same (workspace, product, batch_number) exists, its quantity is bumped
    and expiration updated. Updates WorkspaceStock.quantity.
    """
    with transaction.atomic():
        batch, created = Batch.objects.get_or_create(
            workspace=workspace,
            product=product,
            batch_number=batch_number,
            defaults={
                'expiration': expiration,
                'quantity': quantity,
                'cost_price': cost_price,
            },
        )
        if not created:
            batch.quantity = F('quantity') + quantity
            batch.expiration = expiration
            if cost_price is not None:
                batch.cost_price = cost_price
            batch.save()
            batch.refresh_from_db()

        recalc_workspace_stock_quantity(workspace, product)
        return batch


def allocate_batches_fefo(*, workspace, product, quantity_needed):
    """
    Allocate `quantity_needed` units of `product` across the workspace's
    live batches FEFO (earliest expiry first). Must be called inside a
    transaction that will then save the batches. Returns list of
    (batch, qty_taken) tuples. Raises InsufficientStock if not enough
    live stock.
    """
    today = timezone.now().date()
    batches = list(
        Batch.objects
        .select_for_update()
        .filter(
            workspace=workspace,
            product=product,
            expiration__gte=today,
            quantity__gt=0,
        )
        .order_by('expiration', 'batch_number')
    )
    available = sum(b.quantity for b in batches)
    if available < quantity_needed:
        raise InsufficientStock(
            f'Only {available} units available for {product.name}, '
            f'need {quantity_needed}.'
        )

    remaining = quantity_needed
    allocations = []
    for batch in batches:
        if remaining <= 0:
            break
        take = min(batch.quantity, remaining)
        allocations.append((batch, take))
        remaining -= take

    return allocations


# ---------------------------------------------------------------------------
# Report aggregation helpers
# ---------------------------------------------------------------------------

def report_summary(workspace, start_date, end_date):
    orders = Order.objects.filter(
        workspace=workspace, served=True,
        created_at__range=(start_date, end_date),
    )
    revenue = orders.aggregate(
        total=Coalesce(
            Sum('total_amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
            Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
        )
    )['total']
    order_count = orders.count()
    avg = (revenue / order_count) if order_count else Decimal('0')

    cogs = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            order__created_at__range=(start_date, end_date),
            batch__isnull=False, batch__cost_price__isnull=False,
        )
        .aggregate(
            total=Coalesce(
                Sum(F('quantity') * F('batch__cost_price'),
                    output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            )
        )['total']
    )
    costed_revenue = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            order__created_at__range=(start_date, end_date),
            batch__isnull=False, batch__cost_price__isnull=False,
        )
        .aggregate(
            total=Coalesce(
                Sum('price', output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            )
        )['total']
    )
    gross_profit = costed_revenue - cogs
    gross_margin_pct = (
        (gross_profit / costed_revenue) * Decimal('100')
        if costed_revenue > 0 else Decimal('0')
    )
    coverage = (costed_revenue / revenue) if revenue > 0 else Decimal('0')

    first_costed = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            batch__isnull=False, batch__cost_price__isnull=False,
        )
        .order_by('order__served_at')
        .values_list('order__served_at', flat=True)
        .first()
    )

    return {
        'revenue': revenue,
        'order_count': order_count,
        'avg_order_value': avg,
        'cogs': cogs,
        'gross_profit': gross_profit,
        'gross_margin_pct': gross_margin_pct,
        'cost_coverage': coverage,
        'first_costed_sale': first_costed,
    }


def expenses_summary(workspace, start_date, end_date):
    base = Expense.objects.filter(
        workspace=workspace, spent_on__range=(start_date, end_date),
    )
    total = base.aggregate(
        t=Coalesce(
            Sum('amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
            Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
        )
    )['t']
    by_category = list(
        base.values('category')
        .annotate(total=Sum('amount'), count=Count('id'))
        .order_by('-total')
    )
    return {'total': total, 'count': base.count(), 'by_category': by_category}


def net_summary(workspace, start_date, end_date):
    summary = report_summary(workspace, start_date, end_date)
    exp = expenses_summary(workspace, start_date, end_date)
    expenses_total = exp['total']
    net_profit = summary['gross_profit'] - expenses_total
    revenue = summary['revenue']
    net_margin_pct = (
        (net_profit / revenue) * Decimal('100') if revenue > 0 else Decimal('0')
    )
    margin = summary['gross_margin_pct']
    breakeven = (expenses_total / margin) * Decimal('100') if margin > 0 else None

    summary.update({
        'expenses_total': expenses_total,
        'expenses_count': exp['count'],
        'expenses_by_category': exp['by_category'],
        'net_profit': net_profit,
        'net_margin_pct': net_margin_pct,
        'breakeven_revenue': breakeven,
    })
    return summary


def previous_period(start_date, end_date):
    span = (end_date - start_date).days + 1
    prev_end = start_date - timedelta(days=1)
    prev_start = prev_end - timedelta(days=span - 1)
    return prev_start, prev_end


def pct_change(current, previous):
    current = Decimal(current or 0)
    previous = Decimal(previous or 0)
    if previous == 0:
        return None
    return ((current - previous) / previous) * Decimal('100')


def expiry_loss(workspace, start_date, end_date):
    batches = Batch.objects.filter(
        workspace=workspace, expiration__range=(start_date, end_date),
        quantity__gt=0,
    )
    costed = batches.filter(cost_price__isnull=False)
    cost_value = costed.aggregate(
        total=Coalesce(
            Sum(F('quantity') * F('cost_price'),
                output_field=DecimalField(max_digits=12, decimal_places=2)),
            Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
        )
    )['total']
    return {'count': batches.count(), 'cost_value': cost_value}


def inventory_value(workspace):
    selling = WorkspaceStock.objects.filter(workspace=workspace).aggregate(
        total=Coalesce(
            Sum(F('price') * F('quantity'),
                output_field=DecimalField(max_digits=12, decimal_places=2)),
            Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
        )
    )['total']
    cost = Batch.objects.filter(workspace=workspace, quantity__gt=0).aggregate(
        total=Coalesce(
            Sum(F('quantity') * F('cost_price'),
                output_field=DecimalField(max_digits=12, decimal_places=2)),
            Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
        )
    )['total']
    return {'selling': selling, 'cost': cost}


def expiry_buckets(workspace, today=None):
    today = today or timezone.now().date()
    live = Batch.objects.filter(workspace=workspace, quantity__gt=0)

    def bucket(qs):
        return qs.aggregate(
            count=Count('id'),
            units=Coalesce(Sum('quantity', output_field=IntegerField()),
                           Value(0, output_field=IntegerField())),
            cost_value=Coalesce(
                Sum(F('quantity') * F('cost_price'),
                    output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
        )

    return {
        'expired': bucket(live.filter(expiration__lt=today)),
        'next_30': bucket(live.filter(expiration__range=(today, today + timedelta(days=30)))),
        'next_90': bucket(live.filter(expiration__range=(today, today + timedelta(days=90)))),
        'later':   bucket(live.filter(expiration__gt=today + timedelta(days=90))),
    }


def revenue_by_hour(workspace, start_date, end_date):
    rows = (
        Order.objects
        .filter(
            workspace=workspace, served=True, served_at__isnull=False,
            created_at__range=(start_date, end_date),
        )
        .annotate(hour=F('served_at__hour'))
        .values('hour')
        .annotate(revenue=Sum('total_amount'), count=Count('id'))
        .order_by('hour')
    )
    by_hour = {r['hour']: r for r in rows}
    return {
        'hours': list(range(24)),
        'revenue': [float(by_hour.get(h, {}).get('revenue') or 0) for h in range(24)],
        'count': [by_hour.get(h, {}).get('count') or 0 for h in range(24)],
    }


def revenue_by_category(workspace, start_date, end_date):
    rows = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            order__created_at__range=(start_date, end_date),
        )
        .values('product__category')
        .annotate(
            revenue=Coalesce(
                Sum('price', output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
            units=Coalesce(Sum('quantity', output_field=IntegerField()),
                           Value(0, output_field=IntegerField())),
        )
        .order_by('-revenue')
    )
    return list(rows)


def slow_movers(workspace, start_date, end_date, limit=10):
    sold = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            order__created_at__range=(start_date, end_date),
        )
        .values('product_id')
        .annotate(units=Sum('quantity'))
    )
    sold_ids = {s['product_id']: s['units'] or 0 for s in sold}
    stocks = (
        WorkspaceStock.objects
        .filter(workspace=workspace, quantity__gt=0)
        .select_related('product')
    )
    rows = []
    for stock in stocks:
        units_sold = sold_ids.get(stock.product_id, 0)
        if units_sold <= 5:
            rows.append({
                'product': stock.product,
                'quantity': stock.quantity,
                'units_sold': units_sold,
                'value': stock.quantity * stock.price,
            })
    rows.sort(key=lambda r: r['value'], reverse=True)
    return rows[:limit]


# ---------------------------------------------------------------------------
# Month-over-month trend
# ---------------------------------------------------------------------------

def _month_key(d):
    return date(d.year, d.month, 1)


def _month_add(d, n):
    year = d.year
    month = d.month + n
    while month > 12:
        month -= 12
        year += 1
    while month < 1:
        month += 12
        year -= 1
    return date(year, month, 1)


def _month_label(d):
    return d.strftime('%b %Y')


def monthly_trend(workspace, months=12, compare_year=False, today=None):
    """
    Build the month-over-month trend table.

    Returns a dict with rows (oldest first), totals, chart payload,
    months, compare_year. Three grouped queries for the whole table.
    """
    today = today or timezone.now().date()
    current_month = _month_key(today)
    start_month = _month_add(current_month, -(months - 1))
    start_date = start_month
    end_date = today

    revenue_rows = (
        Order.objects
        .filter(workspace=workspace, served=True,
                created_at__range=(start_date, end_date))
        .annotate(month=TruncMonth('created_at'))
        .values('month')
        .annotate(
            revenue=Coalesce(
                Sum('total_amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
            orders=Count('id'),
        )
    )
    by_month_rev = {}
    for r in revenue_rows:
        m = r['month']
        if not isinstance(m, date):
            m = m.date() if hasattr(m, 'date') else m
        by_month_rev[_month_key(m)] = {
            'revenue': r['revenue'] or Decimal('0'),
            'orders': r['orders'] or 0,
        }

    costed_rows = (
        OrderItem.objects
        .filter(
            order__workspace=workspace, order__served=True,
            order__created_at__range=(start_date, end_date),
            batch__isnull=False, batch__cost_price__isnull=False,
        )
        .annotate(month=TruncMonth('order__created_at'))
        .values('month')
        .annotate(
            revenue=Coalesce(
                Sum('price', output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
            cogs=Coalesce(
                Sum(F('quantity') * F('batch__cost_price'),
                    output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
        )
    )
    by_month_cost = {}
    for r in costed_rows:
        m = r['month']
        if not isinstance(m, date):
            m = m.date() if hasattr(m, 'date') else m
        by_month_cost[_month_key(m)] = {
            'costed_revenue': r['revenue'] or Decimal('0'),
            'cogs': r['cogs'] or Decimal('0'),
        }

    expense_rows = (
        Expense.objects
        .filter(workspace=workspace, spent_on__range=(start_date, end_date))
        .annotate(month=TruncMonth('spent_on'))
        .values('month')
        .annotate(
            total=Coalesce(
                Sum('amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
                Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
            ),
        )
    )
    by_month_exp = {}
    for r in expense_rows:
        m = r['month']
        if not isinstance(m, date):
            m = m.date() if hasattr(m, 'date') else m
        by_month_exp[_month_key(m)] = r['total'] or Decimal('0')

    last_year = {}
    if compare_year:
        ly_start = _month_add(start_month, -12)
        ly_end = _month_add(current_month, -12)
        ly_end_month_end = _month_add(ly_end, 1) - timedelta(days=1)

        ly_rev_rows = (
            Order.objects
            .filter(workspace=workspace, served=True,
                    created_at__range=(ly_start, ly_end_month_end))
            .annotate(month=TruncMonth('created_at'))
            .values('month')
            .annotate(
                revenue=Coalesce(
                    Sum('total_amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
                    Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
                ),
            )
        )
        for r in ly_rev_rows:
            m = r['month']
            if not isinstance(m, date):
                m = m.date() if hasattr(m, 'date') else m
            last_year[_month_key(m)] = {
                'revenue': r['revenue'] or Decimal('0'),
                'net_profit': None,
            }

        ly_cost_rows = (
            OrderItem.objects
            .filter(
                order__workspace=workspace, order__served=True,
                order__created_at__range=(ly_start, ly_end_month_end),
                batch__isnull=False, batch__cost_price__isnull=False,
            )
            .annotate(month=TruncMonth('order__created_at'))
            .values('month')
            .annotate(
                revenue=Coalesce(
                    Sum('price', output_field=DecimalField(max_digits=12, decimal_places=2)),
                    Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
                ),
                cogs=Coalesce(
                    Sum(F('quantity') * F('batch__cost_price'),
                        output_field=DecimalField(max_digits=12, decimal_places=2)),
                    Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
                ),
            )
        )
        ly_cost = {}
        for r in ly_cost_rows:
            m = r['month']
            if not isinstance(m, date):
                m = m.date() if hasattr(m, 'date') else m
            ly_cost[_month_key(m)] = {
                'costed_revenue': r['revenue'] or Decimal('0'),
                'cogs': r['cogs'] or Decimal('0'),
            }

        ly_exp_rows = (
            Expense.objects
            .filter(workspace=workspace, spent_on__range=(ly_start, ly_end_month_end))
            .annotate(month=TruncMonth('spent_on'))
            .values('month')
            .annotate(
                total=Coalesce(
                    Sum('amount', output_field=DecimalField(max_digits=12, decimal_places=2)),
                    Value(Decimal('0'), output_field=DecimalField(max_digits=12, decimal_places=2)),
                ),
            )
        )
        ly_exp = {}
        for r in ly_exp_rows:
            m = r['month']
            if not isinstance(m, date):
                m = m.date() if hasattr(m, 'date') else m
            ly_exp[_month_key(m)] = r['total'] or Decimal('0')

        for key, row in last_year.items():
            cost = ly_cost.get(key, {'costed_revenue': Decimal('0'), 'cogs': Decimal('0')})
            gross = cost['costed_revenue'] - cost['cogs']
            exp_total = ly_exp.get(key, Decimal('0'))
            row['net_profit'] = gross - exp_total

    rows = []
    for i in range(months):
        month = _month_add(start_month, i)
        rev = by_month_rev.get(month, {'revenue': Decimal('0'), 'orders': 0})
        cost = by_month_cost.get(month, {'costed_revenue': Decimal('0'), 'cogs': Decimal('0')})
        exp_total = by_month_exp.get(month, Decimal('0'))

        revenue = rev['revenue']
        orders = rev['orders']
        aov = (revenue / orders) if orders else Decimal('0')
        gross = cost['costed_revenue'] - cost['cogs']
        net_profit = gross - exp_total
        net_margin = (net_profit / revenue * 100) if revenue > 0 else Decimal('0')

        is_current = (month.year == today.year and month.month == today.month)
        is_future = month > current_month

        projected_revenue = None
        projected_net_profit = None
        if is_current:
            if month.month == 12:
                next_month_start = date(month.year + 1, 1, 1)
            else:
                next_month_start = date(month.year, month.month + 1, 1)
            days_in_month = (next_month_start - month).days
            days_elapsed = today.day
            if days_elapsed > 0:
                factor = Decimal(days_in_month) / Decimal(days_elapsed)
                projected_revenue = (revenue * factor).quantize(Decimal('0.01'))
                projected_net_profit = (net_profit * factor).quantize(Decimal('0.01'))

        prev_rev = rows[-1]['revenue'] if rows else Decimal('0')
        prev_net = rows[-1]['net_profit'] if rows else Decimal('0')
        mom_rev_pct = (
            ((revenue - prev_rev) / prev_rev * 100) if (rows and prev_rev > 0) else None
        )
        mom_net_pct = (
            ((net_profit - prev_net) / abs(prev_net) * 100)
            if (rows and prev_net != 0) else None
        )

        ly_row = last_year.get(_month_add(month, -12)) if compare_year else None

        rows.append({
            'month': month,
            'label': _month_label(month),
            'is_current': is_current,
            'is_future': is_future,
            'revenue': revenue,
            'orders': orders,
            'aov': aov,
            'gross_profit': gross,
            'expenses_total': exp_total,
            'net_profit': net_profit,
            'net_margin_pct': net_margin,
            'mom_revenue_pct': mom_rev_pct,
            'mom_profit_pct': mom_net_pct,
            'projected_revenue': projected_revenue,
            'projected_net_profit': projected_net_profit,
            'last_year_revenue': ly_row['revenue'] if ly_row else None,
            'last_year_net_profit': ly_row['net_profit'] if ly_row else None,
        })

    total_revenue = sum((r['revenue'] for r in rows), Decimal('0'))
    total_orders = sum(r['orders'] for r in rows)
    total_gross = sum((r['gross_profit'] for r in rows), Decimal('0'))
    total_expenses = sum((r['expenses_total'] for r in rows), Decimal('0'))
    total_net = sum((r['net_profit'] for r in rows), Decimal('0'))
    avg_revenue = (total_revenue / months) if months else Decimal('0')
    avg_net = (total_net / months) if months else Decimal('0')
    total_ly_revenue = (
        sum((r['last_year_revenue'] or Decimal('0') for r in rows), Decimal('0'))
        if compare_year else None
    )
    total_ly_net = (
        sum((r['last_year_net_profit'] or Decimal('0') for r in rows), Decimal('0'))
        if compare_year else None
    )

    totals = {
        'revenue': total_revenue,
        'orders': total_orders,
        'avg_revenue': avg_revenue,
        'gross_profit': total_gross,
        'expenses_total': total_expenses,
        'net_profit': total_net,
        'avg_net_profit': avg_net,
        'last_year_revenue': total_ly_revenue,
        'last_year_net_profit': total_ly_net,
    }

    chart = {
        'labels': [r['label'] for r in rows],
        'revenue': [float(r['revenue']) for r in rows],
        'net_profit': [float(r['net_profit']) for r in rows],
        'expenses': [float(r['expenses_total']) for r in rows],
        'projected_revenue': [
            float(r['projected_revenue']) if r['projected_revenue'] is not None else None
            for r in rows
        ],
        'last_year_revenue': (
            [float(r['last_year_revenue']) if r['last_year_revenue'] is not None else None for r in rows]
            if compare_year else None
        ),
    }

    return {
        'rows': rows,
        'totals': totals,
        'chart': chart,
        'months': months,
        'compare_year': compare_year,
    }


# ---------------------------------------------------------------------------
# Insight lines for the Overview report
# ---------------------------------------------------------------------------

def _is_positive_number(v):
    """
    True if v is a numeric value strictly greater than 0.
    Works for Decimal, int, float, or numeric strings; returns False for
    None or non-numeric values.
    """
    try:
        return float(v) > 0
    except (TypeError, ValueError):
        return False


def _fmt_money(val):
    """Format a Decimal / number as ¢1,234 or ¢1,234.50. Handles None."""
    if val is None:
        return '—'
    val = Decimal(val)
    if val == val.to_integral_value():
        return f'¢{int(val):,}'
    return f'¢{val:,.2f}'


def _fmt_pct(val, decimals=1):
    if val is None:
        return '—'
    return f'{float(val):.{decimals}f}%'


def insights_for_report(*, revenue_chart, weekly_chart, category_chart,
                        hourly_chart, cur, prev, growth, order_count,
                        cost_coverage, expenses_count):
    """
    Compute the plain-language insight strings for the Overview report.

    Returns a dict:
      - cards: list of up to 3 dicts {icon, label, headline, sub, tone}
        for the 3-card insight row at the top of the report.
      - panel_lines: dict of panel key -> short insight string, to be
        used as the `rp-panel__insight` under each chart title.

    All inputs are the already-computed aggregates from the view — this
    function does no DB queries. Every branch handles the empty /
    degenerate case by returning a sane fallback line rather than a
    nonsense one.

    Tones: 'positive', 'negative', 'neutral', 'muted'
    """
    panel_lines = {
        'revenue': '',
        'weekly': '',
        'category': '',
        'hourly': '',
    }
    cards = []

    # ------------------------------------------------------------------
    # Card 1 — Growth trajectory
    # ------------------------------------------------------------------
    g = growth.get('revenue') if growth else None
    if order_count == 0:
        cards.append({
            'icon': 'bi-graph-up-arrow',
            'label': 'Growth',
            'headline': 'No sales in this period',
            'sub': 'Try a different date range to see a trend.',
            'tone': 'muted',
        })
    elif g is None:
        cards.append({
            'icon': 'bi-graph-up-arrow',
            'label': 'Growth',
            'headline': 'No prior-period data',
            'sub': 'We need a comparable previous period to compute growth.',
            'tone': 'muted',
        })
    else:
        direction = 'up' if g > 0 else ('down' if g < 0 else 'flat')
        if direction == 'up':
            cards.append({
                'icon': 'bi-arrow-up-right-circle',
                'label': 'Growth',
                'headline': f'Revenue is up {abs(float(g)):.1f}%',
                'sub': f'vs the previous period — {_fmt_money(cur["revenue"])} this period.',
                'tone': 'positive',
            })
        elif direction == 'down':
            cards.append({
                'icon': 'bi-arrow-down-right-circle',
                'label': 'Growth',
                'headline': f'Revenue is down {abs(float(g)):.1f}%',
                'sub': f'vs the previous period — {_fmt_money(cur["revenue"])} this period.',
                'tone': 'negative',
            })
        else:
            cards.append({
                'icon': 'bi-dash-circle',
                'label': 'Growth',
                'headline': 'Revenue is flat',
                'sub': f'Same as the previous period — {_fmt_money(cur["revenue"])}.',
                'tone': 'neutral',
            })

    # ------------------------------------------------------------------
    # Card 2 — Best / weakest day
    # ------------------------------------------------------------------
    dates = revenue_chart.get('dates') or []
    revenues = revenue_chart.get('revenue') or []
    if not order_count or not revenues or not any(_is_positive_number(v) for v in revenues):
        cards.append({
            'icon': 'bi-calendar-star',
            'label': 'Best day',
            'headline': 'No daily data yet',
            'sub': 'Sell something to see your best and quietest days.',
            'tone': 'muted',
        })
    else:
        rev_pairs = list(zip(dates, revenues))
        active = [(d, float(r)) for d, r in rev_pairs if float(r) > 0]
        if len(active) < 2:
            cards.append({
                'icon': 'bi-calendar-star',
                'label': 'Best day',
                'headline': f'Only {len(active)} day of sales',
                'sub': f'{_fmt_money(active[0][1])} on {active[0][0]}.' if active else 'Not enough data.',
                'tone': 'neutral',
            })
        else:
            total_rev = sum(r for _, r in active)
            avg_day = total_rev / len(active)
            best_day, best_rev = max(active, key=lambda x: x[1])
            worst_day, worst_rev = min(active, key=lambda x: x[1])
            best_pct = ((best_rev - avg_day) / avg_day * 100) if avg_day else 0

            def _pretty(d):
                try:
                    y, m, day = d.split('-')
                    import datetime as _dt
                    return _dt.date(int(y), int(m), int(day)).strftime('%b %d')
                except Exception:
                    return d

            sub = f'{_pretty(best_day)} — {_fmt_money(best_rev)} ({best_pct:+.0f}% vs avg).'
            if worst_rev < avg_day * 0.6:
                sub += f' Weakest: {_pretty(worst_day)} ({_fmt_money(worst_rev)}).'
            cards.append({
                'icon': 'bi-calendar-star',
                'label': 'Best day',
                'headline': f'{_pretty(best_day)} was your strongest day',
                'sub': sub,
                'tone': 'positive',
            })

    # ------------------------------------------------------------------
    # Card 3 — Margin story
    # ------------------------------------------------------------------
    gross_margin = cur.get('gross_margin_pct') or Decimal('0')
    net_margin = cur.get('net_margin_pct') or Decimal('0')
    if order_count == 0:
        cards.append({
            'icon': 'bi-cash-stack',
            'label': 'Margin',
            'headline': 'No sales yet',
            'sub': 'Complete a sale to see your margin.',
            'tone': 'muted',
        })
    elif cost_coverage == 0:
        cards.append({
            'icon': 'bi-cash-stack',
            'label': 'Margin',
            'headline': 'Cost data missing',
            'sub': 'Receive stock with a cost price so we can compute your margin.',
            'tone': 'muted',
        })
    elif expenses_count == 0:
        cards.append({
            'icon': 'bi-cash-stack',
            'label': 'Margin',
            'headline': f'Gross margin {float(gross_margin):.1f}%',
            'sub': (
                f'You keep {_fmt_money(gross_margin)} of every ¢100 in sales. '
                f'Add expenses to see net margin.'
            ),
            'tone': 'neutral' if gross_margin < Decimal('20') else 'positive',
        })
    else:
        drop = gross_margin - net_margin
        if drop >= Decimal('10'):
            cards.append({
                'icon': 'bi-cash-stack',
                'label': 'Margin',
                'headline': f'Net margin {float(net_margin):.1f}%',
                'sub': (
                    f'Gross margin is {float(gross_margin):.1f}% — expenses are '
                    f'eating {float(drop):.1f} points. Trim costs to protect profit.'
                ),
                'tone': 'negative' if net_margin < Decimal('5') else 'neutral',
            })
        else:
            cards.append({
                'icon': 'bi-cash-stack',
                'label': 'Margin',
                'headline': f'Net margin {float(net_margin):.1f}%',
                'sub': (
                    f'Gross margin {float(gross_margin):.1f}% — expenses take '
                    f'{float(drop):.1f} points.'
                ),
                'tone': 'positive' if net_margin >= Decimal('15') else 'neutral',
            })

    # ------------------------------------------------------------------
    # Panel line — weekly pattern
    # ------------------------------------------------------------------
    days = weekly_chart.get('days') or []
    sales = weekly_chart.get('sales') or []
    if not order_count or not any(_is_positive_number(v) for v in sales):
        panel_lines['weekly'] = 'Not enough data yet — sell across a few days to see your pattern.'
    else:
        pairs = list(zip(days, sales))
        total = sum(float(s) for _, s in pairs)
        if total <= 0 or len(pairs) < 2:
            panel_lines['weekly'] = 'Not enough data yet.'
        else:
            avg_day = total / len(pairs)
            busiest_day, busiest_rev = max(pairs, key=lambda x: float(x[1]))
            quietest_day, quietest_rev = min(pairs, key=lambda x: float(x[1]))
            busiest_pct = (float(busiest_rev) / total) * 100
            if all(abs(float(s) - avg_day) < avg_day * 0.15 for _, s in pairs):
                panel_lines['weekly'] = (
                    f'Every day is about the same — avg {_fmt_money(avg_day)} per day.'
                )
            else:
                line = f'Busiest: {busiest_day} ({busiest_pct:.0f}% of revenue)'
                if float(quietest_rev) < avg_day * 0.6:
                    quiet_pct = (float(quietest_rev) / total) * 100
                    line += f' · Quietest: {quietest_day} ({quiet_pct:.0f}%)'
                    if float(quietest_rev) < float(busiest_rev) * 0.5:
                        line += f' — consider a {quietest_day} promo'
                panel_lines['weekly'] = line + '.'

    # ------------------------------------------------------------------
    # Panel line — category
    # ------------------------------------------------------------------
    categories = category_chart.get('categories') or []
    cat_revenue = category_chart.get('revenue') or []
    if not categories or not any(_is_positive_number(v) for v in cat_revenue):
        panel_lines['category'] = 'No category sales yet.'
    else:
        pairs = [(c or 'Uncategorized', float(r))
                 for c, r in zip(categories, cat_revenue) if float(r) > 0]
        total = sum(r for _, r in pairs)
        if not pairs or total <= 0:
            panel_lines['category'] = 'No category sales yet.'
        else:
            pairs.sort(key=lambda x: x[1], reverse=True)
            top_cat, top_rev = pairs[0]
            top_pct = (top_rev / total) * 100
            if len(pairs) == 1:
                panel_lines['category'] = (
                    f'{top_cat} is your only category — {top_pct:.0f}% of revenue.'
                )
            else:
                parts = [f'{top_cat} leads with {top_pct:.0f}% of revenue']
                if len(pairs) >= 2 and (pairs[1][1] / total * 100) >= 15:
                    parts.append(f'{pairs[1][0]} {pairs[1][1] / total * 100:.0f}%')
                panel_lines['category'] = ' · '.join(parts) + '.'

    # ------------------------------------------------------------------
    # Panel line — hourly
    # ------------------------------------------------------------------
    hours = hourly_chart.get('hours') or []
    hourly_rev = hourly_chart.get('revenue') or []
    if not hours or not any(_is_positive_number(v) for v in hourly_rev):
        panel_lines['hourly'] = 'No hourly data yet — sales need a served_at timestamp.'
    else:
        pairs = [(h, float(r)) for h, r in zip(hours, hourly_rev) if float(r) > 0]
        total = sum(r for _, r in pairs)
        if not pairs or total <= 0:
            panel_lines['hourly'] = 'No hourly data yet.'
        else:
            peak_hour, peak_rev = max(pairs, key=lambda x: x[1])
            peak_pct = (peak_rev / total) * 100
            panel_lines['hourly'] = (
                f'Peak hour: {int(peak_hour):02d}:00 — {peak_pct:.0f}% of '
                f'revenue lands here.'
            )

    # ------------------------------------------------------------------
    # Panel line — revenue trend
    # ------------------------------------------------------------------
    if order_count == 0:
        panel_lines['revenue'] = 'No sales yet in this period.'
    else:
        active_days = len([r for r in (revenue_chart.get('revenue') or [])
                           if float(r) > 0])
        total_days = len(revenue_chart.get('dates') or [])
        if total_days and active_days:
            panel_lines['revenue'] = (
                f'{active_days} of {total_days} days had sales.'
            )
        else:
            panel_lines['revenue'] = ''

    return {
        'cards': cards,
        'panel_lines': panel_lines,
    }