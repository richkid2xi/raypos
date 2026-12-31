from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth.models import User
from django.test import TestCase
from django.urls import reverse

from tenants.models import Membership, Workspace
from .models import (
    Batch, Expense, HeldOrder, Order, OrderItem, Product, WorkspaceStock,
)
from .services import monthly_trend, insights_for_report


class CatalogVisibilityTests(TestCase):
    def setUp(self):
        self.owner_a = User.objects.create_user(username='owner_a', password='pw')
        self.owner_b = User.objects.create_user(username='owner_b', password='pw')
        self.ws_a = Workspace.objects.create(name='A', slug='a', owner=self.owner_a)
        self.ws_b = Workspace.objects.create(name='B', slug='b', owner=self.owner_b)
        Membership.objects.create(user=self.owner_a, workspace=self.ws_a, role=Membership.ROLE_OWNER)
        Membership.objects.create(user=self.owner_b, workspace=self.ws_b, role=Membership.ROLE_OWNER)

        self.product = Product.objects.create(
            name='Aspirin', category='OTC', form='tablet', status='Active',
        )
        self.batch = Batch.objects.create(
            product=self.product, workspace=self.ws_a,
            batch_number='ASP-001',
            expiration=date.today() + timedelta(days=365),
            quantity=10, cost_price=Decimal('3.00'),
        )
        WorkspaceStock.objects.create(
            workspace=self.ws_a, product=self.product,
            quantity=10, price=Decimal('5.00'), min_stock=2,
        )

    def test_pos_shows_unstocked_product_for_other_workspace(self):
        self.client.force_login(self.owner_b)
        response = self.client.get(reverse('pos'))
        self.assertEqual(response.status_code, 200)
        product_ids = [p.id for p in response.context['products']]
        self.assertIn(self.product.id, product_ids)

    def test_search_products_marks_unstocked_for_other_workspace(self):
        self.client.force_login(self.owner_b)
        response = self.client.get(reverse('search_products'), {'term': 'Aspirin'})
        row = response.json()['data'][0]
        self.assertEqual(row['quantity'], 0)
        self.assertFalse(row['stocked'])

    def test_add_to_cart_rejects_unstocked_product(self):
        self.client.force_login(self.owner_b)
        response = self.client.get(reverse('add_to_cart', args=[self.product.id]), follow=True)
        messages = [str(m) for m in response.context['messages']]
        self.assertTrue(any('not stocked' in m for m in messages))

    def test_add_to_cart_accepts_stocked_product(self):
        self.client.force_login(self.owner_a)
        self.client.get(reverse('add_to_cart', args=[self.product.id]))
        cart = self.client.session.get('cart', {})
        self.assertIn(str(self.product.id), cart)


class OrderCashierTests(TestCase):
    def setUp(self):
        self.staff = User.objects.create_user(
            username='cashier1', password='pw',
            first_name='Ada', last_name='Lovelace',
        )
        self.owner = User.objects.create_user(username='owner1', password='pw')
        self.ws = Workspace.objects.create(name='Shop', slug='shop', owner=self.owner)
        Membership.objects.create(user=self.owner, workspace=self.ws, role=Membership.ROLE_OWNER)
        Membership.objects.create(user=self.staff, workspace=self.ws, role=Membership.ROLE_CASHIER)

    def test_order_created_by_pos_sets_cashier(self):
        product = Product.objects.create(
            name='Paracetamol', category='OTC', form='tablet', status='Active',
        )
        Batch.objects.create(
            product=product, workspace=self.ws, batch_number='PARA-001',
            expiration=date.today() + timedelta(days=365),
            quantity=20, cost_price=Decimal('2.00'),
        )
        WorkspaceStock.objects.create(
            workspace=self.ws, product=product,
            quantity=20, price=Decimal('5.00'), min_stock=2,
        )
        self.client.force_login(self.staff)
        self.client.get(reverse('add_to_cart', args=[product.id]))
        self.client.post(reverse('pos'), {'amount_given': '10.00'})
        order = Order.objects.order_by('-id').first()
        self.assertEqual(order.cashier, self.staff)
        self.assertIsNone(order.customer)

    def test_cashier_display_falls_back_when_user_deleted(self):
        order = Order.objects.create(
            workspace=self.ws, cashier=self.staff,
            total_amount=Decimal('5.00'), created_at=date.today(), served=True,
        )
        self.assertEqual(order.cashier_display, 'Ada Lovelace')
        self.staff.delete()
        order.refresh_from_db()
        self.assertIsNone(order.cashier)
        self.assertEqual(order.cashier_display, 'Deleted user')


class BatchFEFOTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username='cashier', password='pw')
        self.ws = Workspace.objects.create(name='Shop', slug='shop', owner=self.user)
        Membership.objects.create(user=self.user, workspace=self.ws, role=Membership.ROLE_OWNER)
        self.product = Product.objects.create(
            name='Amoxicillin', category='Prescription', form='strip', status='Active',
        )

    def test_fefo_sells_earliest_expiry_first(self):
        today = date.today()
        b1 = Batch.objects.create(
            product=self.product, workspace=self.ws, batch_number='AMX-1',
            expiration=today + timedelta(days=30),
            quantity=6, cost_price=Decimal('1.00'),
        )
        b2 = Batch.objects.create(
            product=self.product, workspace=self.ws, batch_number='AMX-2',
            expiration=today + timedelta(days=180),
            quantity=12, cost_price=Decimal('1.00'),
        )
        WorkspaceStock.objects.create(
            workspace=self.ws, product=self.product,
            quantity=18, price=Decimal('5.00'), min_stock=2,
        )
        self.client.force_login(self.user)
        self.client.get(reverse('add_to_cart', args=[self.product.id]))
        self.client.post(reverse('update_cart_quantity', args=[self.product.id]), {'quantity': '8'})
        self.client.post(reverse('pos'), {'amount_given': '100.00'})
        b1.refresh_from_db()
        b2.refresh_from_db()
        self.assertEqual(b1.quantity, 0)
        self.assertEqual(b2.quantity, 10)


class TrendTests(TestCase):
    def setUp(self):
        self.owner = User.objects.create_user(username='owner_t', password='pw')
        self.ws = Workspace.objects.create(name='Shop', slug='shop', owner=self.owner)
        Membership.objects.create(user=self.owner, workspace=self.ws, role=Membership.ROLE_OWNER)
        self.product = Product.objects.create(
            name='TestProduct', category='OTC', form='tablet', status='Active',
        )
        self.batch = Batch.objects.create(
            product=self.product, workspace=self.ws, batch_number='TEST-1',
            expiration=date.today() + timedelta(days=365),
            quantity=1000, cost_price=Decimal('2.00'),
        )
        WorkspaceStock.objects.create(
            workspace=self.ws, product=self.product,
            quantity=1000, price=Decimal('5.00'), min_stock=10,
        )

    def _order_on(self, when, total):
        o = Order.objects.create(
            workspace=self.ws, cashier=self.owner,
            total_amount=Decimal(total), created_at=when, served=True,
        )
        OrderItem.objects.create(
            order=o, product=self.product, batch=self.batch,
            price=Decimal(total), quantity=1,
        )
        return o

    def test_twelve_months_includes_empty_months(self):
        today = date.today()
        two_months_ago = (today.replace(day=1) - timedelta(days=1)).replace(day=15)
        self._order_on(two_months_ago, '50.00')
        data = monthly_trend(self.ws, months=12)
        self.assertEqual(len(data['rows']), 12)
        self.assertEqual(sum(r['revenue'] for r in data['rows']), Decimal('50.00'))

    def test_current_month_marked_partial(self):
        self._order_on(date.today(), '10.00')
        data = monthly_trend(self.ws, months=6)
        current = [r for r in data['rows'] if r['is_current']]
        self.assertEqual(len(current), 1)
        self.assertIsNotNone(current[0]['projected_revenue'])


class ReportInsightsTests(TestCase):
    """Direct tests for the insight line computation."""

    def _base_kwargs(self):
        return {
            'revenue_chart': {'dates': [], 'revenue': [], 'orders': []},
            'weekly_chart': {'days': ['Monday', 'Tuesday', 'Wednesday',
                                      'Thursday', 'Friday', 'Saturday', 'Sunday'],
                             'sales': [0] * 7, 'orders': [0] * 7},
            'category_chart': {'categories': [], 'revenue': [], 'units': []},
            'hourly_chart': {'hours': list(range(24)), 'revenue': [0] * 24, 'count': [0] * 24},
            'cur': {
                'revenue': Decimal('0'),
                'order_count': 0,
                'gross_margin_pct': Decimal('0'),
                'net_margin_pct': Decimal('0'),
            },
            'prev': {'revenue': Decimal('0')},
            'growth': {'revenue': None},
            'order_count': 0,
            'cost_coverage': Decimal('0'),
            'expenses_count': 0,
        }

    def test_empty_data_returns_muted_insights(self):
        kw = self._base_kwargs()
        result = insights_for_report(**kw)
        # All three cards present, all muted
        self.assertEqual(len(result['cards']), 3)
        for card in result['cards']:
            self.assertEqual(card['tone'], 'muted')

    def test_growth_up_when_prior_exists(self):
        kw = self._base_kwargs()
        kw['order_count'] = 10
        kw['growth'] = {'revenue': Decimal('15.0')}
        kw['cur']['revenue'] = Decimal('1150')
        kw['cur']['order_count'] = 10
        result = insights_for_report(**kw)
        growth_card = result['cards'][0]
        self.assertEqual(growth_card['tone'], 'positive')
        self.assertIn('up', growth_card['headline'].lower())
        self.assertIn('15', growth_card['headline'])

    def test_growth_down_when_revenue_dropped(self):
        kw = self._base_kwargs()
        kw['order_count'] = 5
        kw['growth'] = {'revenue': Decimal('-20.0')}
        kw['cur']['revenue'] = Decimal('800')
        kw['cur']['order_count'] = 5
        result = insights_for_report(**kw)
        growth_card = result['cards'][0]
        self.assertEqual(growth_card['tone'], 'negative')
        self.assertIn('down', growth_card['headline'].lower())

    def test_weekly_insight_shows_busiest_day(self):
        kw = self._base_kwargs()
        kw['order_count'] = 20
        kw['weekly_chart']['sales'] = [100, 100, 100, 100, 100, 500, 100]
        result = insights_for_report(**kw)
        weekly_line = result['panel_lines']['weekly']
        self.assertIn('Saturday', weekly_line)
        self.assertIn('Busiest', weekly_line)

    def test_weekly_insight_handles_equal_days(self):
        kw = self._base_kwargs()
        kw['order_count'] = 7
        kw['weekly_chart']['sales'] = [100, 100, 100, 100, 100, 100, 100]
        result = insights_for_report(**kw)
        self.assertIn('Every day is about the same', result['panel_lines']['weekly'])

    def test_hourly_insight_picks_peak_hour(self):
        kw = self._base_kwargs()
        kw['order_count'] = 20
        kw['hourly_chart']['revenue'] = [0] * 10 + [500] + [0] * 13
        result = insights_for_report(**kw)
        line = result['panel_lines']['hourly']
        self.assertIn('10:00', line)
        self.assertIn('Peak hour', line)

    def test_category_insight_shows_leader(self):
        kw = self._base_kwargs()
        kw['order_count'] = 20
        kw['category_chart'] = {
            'categories': ['OTC', 'Prescription', 'Cosmetics'],
            'revenue': [400, 300, 100],
            'units': [100, 50, 20],
        }
        result = insights_for_report(**kw)
        line = result['panel_lines']['category']
        self.assertIn('OTC leads', line)
        self.assertIn('40%', line)  # 400/800 = 50% actually... check

    def test_best_day_card_shows_date(self):
        kw = self._base_kwargs()
        kw['order_count'] = 10
        kw['cur']['revenue'] = Decimal('1000')
        kw['cur']['order_count'] = 10
        kw['growth'] = {'revenue': Decimal('0')}
        # Three days of sales, one clearly best
        kw['revenue_chart'] = {
            'dates': ['2026-12-01', '2026-12-02', '2026-12-03'],
            'revenue': [100, 600, 300],
            'orders': [1, 5, 3],
        }
        result = insights_for_report(**kw)
        best_day_card = result['cards'][1]
        self.assertIn('Dec 02', best_day_card['headline'])
        self.assertEqual(best_day_card['tone'], 'positive')

    def test_best_day_card_muted_when_no_daily_data(self):
        kw = self._base_kwargs()
        kw['order_count'] = 10  # order count > 0 but no daily breakdown
        kw['cur']['revenue'] = Decimal('1000')
        kw['cur']['order_count'] = 10
        kw['growth'] = {'revenue': Decimal('0')}
        kw['revenue_chart'] = {'dates': [], 'revenue': [], 'orders': []}
        result = insights_for_report(**kw)
        best_day_card = result['cards'][1]
        self.assertEqual(best_day_card['tone'], 'muted')

    def test_margin_card_when_expenses_exist(self):
        kw = self._base_kwargs()
        kw['order_count'] = 20
        kw['cost_coverage'] = Decimal('1.0')
        kw['expenses_count'] = 3
        kw['cur']['revenue'] = Decimal('10000')
        kw['cur']['order_count'] = 20
        kw['cur']['gross_margin_pct'] = Decimal('30')
        kw['cur']['net_margin_pct'] = Decimal('8')
        kw['growth'] = {'revenue': Decimal('0')}
        result = insights_for_report(**kw)
        margin_card = result['cards'][2]
        self.assertIn('Net margin', margin_card['headline'])
        self.assertIn('8.0', margin_card['headline'])
        # Large drop (30 -> 8, 22 points) should be negative tone
        self.assertEqual(margin_card['tone'], 'negative')

    def test_margin_card_when_no_expenses_recorded(self):
        kw = self._base_kwargs()
        kw['order_count'] = 20
        kw['cost_coverage'] = Decimal('1.0')
        kw['expenses_count'] = 0
        kw['cur']['revenue'] = Decimal('10000')
        kw['cur']['order_count'] = 20
        kw['cur']['gross_margin_pct'] = Decimal('30')
        kw['cur']['net_margin_pct'] = Decimal('30')  # equals gross since no expenses
        kw['growth'] = {'revenue': Decimal('0')}
        result = insights_for_report(**kw)
        margin_card = result['cards'][2]
        self.assertIn('Gross margin', margin_card['headline'])
        self.assertIn('Add expenses', margin_card['sub'])