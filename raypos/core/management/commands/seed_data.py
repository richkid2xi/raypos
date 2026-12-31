"""
Seed sales data + expenses for the existing pharmacies.

Never creates workspaces or users. Never touches existing Order or
Expense rows except to skip days that already have them.

Usage:
    python manage.py seed_data
    python manage.py seed_data --with-expenses
    python manage.py seed_data --days 180 --orders-per-day 20 --topup
    python manage.py seed_data --seed 42
"""
import random
from datetime import date, timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from core.models import (
    Batch, Expense, HeldOrder, Order, OrderItem, Product, WorkspaceStock,
)
from tenants.models import Membership, Workspace


PRICE_RANGES = {
    'Prescription': (Decimal('8.00'), Decimal('45.00')),
    'OTC':          (Decimal('3.00'), Decimal('18.00')),
    'Supplement':   (Decimal('12.00'), Decimal('60.00')),
    'Cosmetics':    (Decimal('15.00'), Decimal('70.00')),
    'Mart':         (Decimal('5.00'), Decimal('120.00')),
}
QTY_RANGES = {
    'Prescription': (20, 150),
    'OTC':          (30, 300),
    'Supplement':   (15, 120),
    'Cosmetics':    (10, 80),
    'Mart':         (15, 200),
}


def _money(lo, hi):
    cents = random.randint(int(lo * 100), int(hi * 100))
    return Decimal(cents) / Decimal('100')


class Command(BaseCommand):
    help = 'Seed sales + (optionally) expenses for the existing pharmacies.'

    def add_arguments(self, parser):
        parser.add_argument('--days', type=int, default=90)
        parser.add_argument('--orders-per-day', type=int, default=12)
        parser.add_argument(
            '--topup', action='store_true',
            help='Also add quantity to existing WorkspaceStock rows.',
        )
        parser.add_argument(
            '--with-expenses', action='store_true',
            help='Seed plausible expenses (rent, salaries, utilities) for each pharmacy.',
        )
        parser.add_argument('--seed', type=int, default=None)

    def handle(self, *args, **opts):
        if opts['seed'] is not None:
            random.seed(opts['seed'])

        workspaces = list(Workspace.objects.all())
        if not workspaces:
            self.stdout.write(self.style.ERROR(
                'No workspaces found. Create at least one pharmacy first.'
            ))
            return

        products = list(Product.objects.all())
        if not products:
            self.stdout.write(self.style.ERROR(
                'No products found. Add some products to the catalogue first.'
            ))
            return

        self.stdout.write(
            f'Using {len(workspaces)} existing pharmacies and '
            f'{len(products)} existing products.'
        )

        with transaction.atomic():
            self._ensure_stock(workspaces, products, topup=opts['topup'])
            self._generate_sales(
                workspaces, products,
                days=opts['days'], orders_per_day=opts['orders_per_day'],
            )
            self._ensure_pending_orders(workspaces, products)
            self._ensure_held_orders(workspaces, products)

            if opts['with_expenses']:
                self._seed_expenses(workspaces, days=opts['days'])

        self._summarise()

    # ------------------------------------------------------------------
    # Stock
    # ------------------------------------------------------------------

    def _ensure_stock(self, workspaces, products, topup=False):
        created = 0
        topped = 0
        for ws in workspaces:
            for p in products:
                existing = WorkspaceStock.objects.filter(workspace=ws, product=p).first()
                if existing is None:
                    lo, hi = PRICE_RANGES.get(p.category, (Decimal('5.00'), Decimal('30.00')))
                    jitter = Decimal(random.randint(-150, 150)) / Decimal('100')
                    price = max(Decimal('1.00'), _money(lo, hi) + jitter)
                    qlo, qhi = QTY_RANGES.get(p.category, (10, 100))
                    qty = random.randint(qlo, qhi)
                    WorkspaceStock.objects.create(
                        workspace=ws, product=p, quantity=qty,
                        min_stock=random.choice([5, 8, 10, 12, 15]), price=price,
                    )
                    created += 1
                elif topup:
                    qlo, qhi = QTY_RANGES.get(p.category, (10, 100))
                    existing.quantity += random.randint(qlo, qhi)
                    existing.save(update_fields=['quantity'])
                    topped += 1
        self.stdout.write(f'  WorkspaceStock rows created: {created}.')
        if topup:
            self.stdout.write(f'  WorkspaceStock rows topped up: {topped}.')

    # ------------------------------------------------------------------
    # Sales
    # ------------------------------------------------------------------

    def _generate_sales(self, workspaces, products, days, orders_per_day):
        today = date.today()
        total_orders = 0
        for ws in workspaces:
            stocks = list(
                WorkspaceStock.objects
                .filter(workspace=ws)
                .select_related('product')
                .exclude(product__status='Expired')
                .exclude(quantity__lte=0)
            )
            if not stocks:
                self.stdout.write(self.style.WARNING(
                    f'  Skipping sales for {ws.slug}: no stocked products.'
                ))
                continue

            staff_ids = list(
                Membership.objects.filter(workspace=ws, is_active=True)
                .values_list('user_id', flat=True)
            ) or [ws.owner_id]

            for day_offset in range(days, 0, -1):
                day = today - timedelta(days=day_offset)
                if Order.objects.filter(workspace=ws, created_at=day).exists():
                    continue

                weekday_factor = 1.3 if day.weekday() >= 4 else 1.0
                growth_factor = 1.0 + (days - day_offset) / days * 0.25
                n_orders = max(1, int(
                    orders_per_day * weekday_factor * growth_factor
                    + random.randint(-3, 3)
                ))

                for _ in range(n_orders):
                    self._create_order(ws, stocks, staff_ids, day)
                    total_orders += 1

        self.stdout.write(f'  Sales generated: {total_orders} served orders.')

    def _create_order(self, ws, stocks, staff_ids, day):
        n_items = random.choices([1, 2, 3, 4, 5, 6], weights=[25, 25, 20, 15, 10, 5])[0]
        chosen = random.sample(stocks, k=min(n_items, len(stocks)))
        line_items = []
        total = Decimal('0')
        for stock in chosen:
            qty = random.choices([1, 2, 3, 5, 10], weights=[50, 25, 15, 7, 3])[0]
            line_total = stock.price * qty
            line_items.append((stock.product, qty, line_total))
            total += line_total
        total = total.quantize(Decimal('0.01'))

        if total <= Decimal('20'):
            amount_given = Decimal('20')
        elif total <= Decimal('50'):
            amount_given = Decimal('50')
        elif total <= Decimal('100'):
            amount_given = Decimal('100')
        elif total <= Decimal('200'):
            amount_given = Decimal('200')
        else:
            amount_given = total
        change = amount_given - total

        served_time = timezone.make_aware(
            timezone.datetime(
                day.year, day.month, day.day,
                random.randint(8, 19), random.randint(0, 59),
            )
        )

        order = Order.objects.create(
            workspace=ws, cashier_id=random.choice(staff_ids), customer=None,
            total_amount=total, created_at=day, served=True,
            served_at=served_time, amount_given=amount_given, change=change,
        )
        OrderItem.objects.bulk_create([
            OrderItem(order=order, product=p, price=lt, quantity=q)
            for p, q, lt in line_items
        ])
        return order

    def _ensure_pending_orders(self, workspaces, products):
        today = date.today()
        created = 0
        for ws in workspaces:
            if Order.objects.filter(workspace=ws, created_at=today, served=False).exists():
                continue
            stocks = list(
                WorkspaceStock.objects
                .filter(workspace=ws).exclude(product__status='Expired')
                .exclude(quantity__lte=0).select_related('product')
            )
            staff_ids = list(
                Membership.objects.filter(workspace=ws, is_active=True)
                .values_list('user_id', flat=True)
            ) or [ws.owner_id]
            if not stocks:
                continue
            for _ in range(random.randint(3, 6)):
                n_items = random.randint(1, 3)
                chosen = random.sample(stocks, k=min(n_items, len(stocks)))
                line_items = []
                total = Decimal('0')
                for stock in chosen:
                    qty = random.randint(1, 3)
                    line_total = stock.price * qty
                    line_items.append((stock.product, qty, line_total))
                    total += line_total
                total = total.quantize(Decimal('0.01'))
                order = Order.objects.create(
                    workspace=ws, cashier_id=random.choice(staff_ids), customer=None,
                    total_amount=total, created_at=today, served=False, served_at=None,
                )
                OrderItem.objects.bulk_create([
                    OrderItem(order=order, product=p, price=lt, quantity=q)
                    for p, q, lt in line_items
                ])
                created += 1
        self.stdout.write(f'  Pending orders created: {created}.')

    def _ensure_held_orders(self, workspaces, products):
        created = 0
        for ws in workspaces:
            staff_ids = list(
                Membership.objects.filter(workspace=ws, is_active=True)
                .values_list('user_id', flat=True)
            )
            if not staff_ids:
                continue
            stocks = list(
                WorkspaceStock.objects
                .filter(workspace=ws).exclude(product__status='Expired')
                .exclude(quantity__lte=0).select_related('product')[:10]
            )
            if not stocks:
                continue
            for user_id in staff_ids:
                if HeldOrder.objects.filter(workspace=ws, cashier_id=user_id).exists():
                    continue
                if random.random() < 0.5:
                    continue
                chosen = random.sample(stocks, k=min(2, len(stocks)))
                items = []
                total = Decimal('0')
                for stock in chosen:
                    qty = random.randint(1, 3)
                    line_total = stock.price * qty
                    total += line_total
                    items.append({
                        'product_id': stock.product.id,
                        'product_name': stock.product.name,
                        'price': float(stock.price),
                        'quantity': qty,
                        'total_price': float(line_total),
                    })
                HeldOrder.objects.create(
                    workspace=ws, cashier_id=user_id,
                    cart_data={'items': items, 'total_cost': float(total)},
                    total_amount=total.quantize(Decimal('0.01')),
                )
                created += 1
        self.stdout.write(f'  Held orders created: {created}.')

    # ------------------------------------------------------------------
    # Expenses (new)
    # ------------------------------------------------------------------

    def _seed_expenses(self, workspaces, days):
        """
        Seed plausible monthly expenses for each workspace:
          - rent: ~¢800-1500 once per month (1st of each month)
          - salaries: ~¢1500-3000 twice per month (1st and 15th)
          - utilities: ~¢200-500 once per month (5th of each month)
          - a few random one-off transport + waste entries

        Skips months where an Expense for that category+date already
        exists, so re-running is safe.
        """
        today = date.today()
        start = today - timedelta(days=days)
        created = 0
        skipped = 0

        for ws in workspaces:
            # Iterate every month in the range
            cursor = start.replace(day=1)
            while cursor <= today:
                month_start = cursor

                # Rent — 1st of the month
                if not Expense.objects.filter(
                    workspace=ws, category='rent', spent_on=month_start,
                ).exists():
                    Expense.objects.create(
                        workspace=ws, category='rent',
                        amount=_money(Decimal('800'), Decimal('1500')),
                        spent_on=month_start,
                        description=f'{month_start.strftime("%B %Y")} rent',
                    )
                    created += 1
                else:
                    skipped += 1

                # Salaries — 1st and 15th
                for day_num in (1, 15):
                    try:
                        payday = month_start.replace(day=day_num)
                    except ValueError:
                        continue
                    if payday > today:
                        continue
                    if not Expense.objects.filter(
                        workspace=ws, category='salaries', spent_on=payday,
                    ).exists():
                        Expense.objects.create(
                            workspace=ws, category='salaries',
                            amount=_money(Decimal('1500'), Decimal('3000')),
                            spent_on=payday,
                            description=f'Staff salaries — {payday.strftime("%b %d")}',
                        )
                        created += 1
                    else:
                        skipped += 1

                # Utilities — 5th of the month
                try:
                    utils_day = month_start.replace(day=5)
                except ValueError:
                    utils_day = month_start
                if utils_day <= today:
                    if not Expense.objects.filter(
                        workspace=ws, category='utilities', spent_on=utils_day,
                    ).exists():
                        Expense.objects.create(
                            workspace=ws, category='utilities',
                            amount=_money(Decimal('200'), Decimal('500')),
                            spent_on=utils_day,
                            description=f'{utils_day.strftime("%B %Y")} electricity + water',
                        )
                        created += 1
                    else:
                        skipped += 1

                # Advance to next month
                if month_start.month == 12:
                    cursor = month_start.replace(year=month_start.year + 1, month=1)
                else:
                    cursor = month_start.replace(month=month_start.month + 1)

            # A few random one-off expenses spread over the period
            for _ in range(6):
                offset = random.randint(0, days)
                d = today - timedelta(days=offset)
                cat = random.choice(['transport', 'waste', 'marketing', 'other'])
                if not Expense.objects.filter(
                    workspace=ws, category=cat, spent_on=d,
                ).exists():
                    amount_range = {
                        'transport': (Decimal('20'), Decimal('80')),
                        'waste': (Decimal('50'), Decimal('200')),
                        'marketing': (Decimal('30'), Decimal('150')),
                        'other': (Decimal('10'), Decimal('60')),
                    }[cat]
                    Expense.objects.create(
                        workspace=ws, category=cat,
                        amount=_money(*amount_range),
                        spent_on=d,
                        description={
                            'transport': 'Delivery / stock transport',
                            'waste': 'Expired stock disposal',
                            'marketing': 'Local advertising',
                            'other': 'Miscellaneous',
                        }[cat],
                    )
                    created += 1

        self.stdout.write(f'  Expenses created: {created} (skipped {skipped}).')

    # ------------------------------------------------------------------
    # Summary
    # ------------------------------------------------------------------

    def _summarise(self):
        self.stdout.write('')
        self.stdout.write(self.style.SUCCESS('Seed complete.'))
        self.stdout.write(f'  Products:      {Product.objects.count()}')
        self.stdout.write(f'  Workspaces:    {Workspace.objects.count()}')
        self.stdout.write(f'  Stock rows:    {WorkspaceStock.objects.count()}')
        self.stdout.write(f'  Batches:       {Batch.objects.count()}')
        self.stdout.write(f'  Orders:        {Order.objects.count()}')
        self.stdout.write(f'  Order items:   {OrderItem.objects.count()}')
        self.stdout.write(f'  Held orders:   {HeldOrder.objects.count()}')
        self.stdout.write(f'  Expenses:      {Expense.objects.count()}')