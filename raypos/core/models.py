from django.db import models
from django.contrib.auth.models import User


CATEGORY = (
    ('Prescription', 'Prescription'),
    ('OTC', 'OTC'),
    ('Supplement', 'Supplement'),
    ('Cosmetics', 'Cosmetics'),
    ('Mart', 'Mart'),
)

FORM = (
    ('tablet', 'tablet'),
    ('strip', 'strip'),
    ('pack', 'pack'),
    ('box', 'box'),
    ('vial', 'vial'),
    ('bottle', 'bottle'),
    ('supp', 'supp'),
)


EXPENSE_CATEGORY = (
    ('rent', 'Rent'),
    ('salaries', 'Salaries'),
    ('utilities', 'Utilities'),
    ('transport', 'Transport'),
    ('waste', 'Waste / Disposal'),
    ('marketing', 'Marketing'),
    ('other', 'Other'),
)


class Product(models.Model):
    """Global catalog — one row per medicine, shared across every pharmacy."""
    medstatus = [
        ("Expired", "Expired"),
        ("Active", "Active"),
    ]
    name = models.CharField(max_length=100, null=True, db_index=True)
    supplier = models.CharField(max_length=100, null=True, blank=True)
    category = models.CharField(max_length=50, choices=CATEGORY, null=True, db_index=True)
    form = models.CharField(max_length=100, choices=FORM, null=True, db_index=True)
    status = models.CharField(max_length=50, choices=medstatus, null=True, default='Active', db_index=True)

    def __str__(self):
        return f'{self.name}'

    class Meta:
        indexes = [
            models.Index(fields=['status']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['name']),
        ]


class Batch(models.Model):
    """One physical batch of a product, held by one pharmacy."""
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='batches', db_index=True,
    )
    workspace = models.ForeignKey(
        'tenants.Workspace', on_delete=models.CASCADE, related_name='batches', db_index=True,
    )
    batch_number = models.CharField(max_length=100, db_index=True)
    expiration = models.DateField(db_index=True)
    quantity = models.PositiveIntegerField(default=0, db_index=True)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('workspace', 'product', 'batch_number')]
        ordering = ['expiration', 'batch_number']
        indexes = [
            models.Index(fields=['workspace', 'product', 'expiration']),
            models.Index(fields=['workspace', 'expiration']),
            models.Index(fields=['workspace', 'quantity']),
        ]

    def __str__(self):
        return f'{self.workspace.slug} · {self.product.name} · {self.batch_number}'


class WorkspaceStock(models.Model):
    """Per-pharmacy stock listing. quantity = cached sum of Batch.quantity."""
    workspace = models.ForeignKey(
        'tenants.Workspace', on_delete=models.CASCADE, related_name='stock', db_index=True,
    )
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name='workspace_stocks', db_index=True,
    )
    quantity = models.PositiveIntegerField(default=0, db_index=True)
    min_stock = models.PositiveIntegerField(default=5)
    price = models.DecimalField(default=0, decimal_places=2, max_digits=10)

    class Meta:
        unique_together = [('workspace', 'product')]
        indexes = [
            models.Index(fields=['workspace', 'product']),
            models.Index(fields=['workspace', 'quantity']),
        ]

    def __str__(self):
        return f'{self.workspace.slug} · {self.product.name} · {self.quantity}'

    @property
    def total_price(self):
        return self.quantity * self.price


class Order(models.Model):
    """
    A sale. `cashier` = staff who rang it, `customer` = buyer (currently
    almost always NULL — walk-in sales).
    """
    workspace = models.ForeignKey(
        'tenants.Workspace', on_delete=models.CASCADE,
        null=True, blank=True, related_name='orders', db_index=True,
    )
    cashier = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True,
        related_name='orders_served', db_index=True,
    )
    customer = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name='orders_placed', db_index=True,
    )
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    created_at = models.DateField(null=True, db_index=True)
    served = models.BooleanField(default=False, db_index=True)
    amount_given = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    change = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    served_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f'{self.created_at}'

    @property
    def cashier_display(self):
        if self.cashier is None:
            return 'Deleted user'
        return self.cashier.get_full_name() or self.cashier.username


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, db_index=True)
    product = models.ForeignKey(Product, related_name='items', on_delete=models.CASCADE)
    batch = models.ForeignKey(
        Batch, on_delete=models.PROTECT, null=True, blank=True,
        related_name='order_items', db_index=True,
    )
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    quantity = models.IntegerField(default=1, db_index=True)

    def __str__(self):
        return f'{self.product}'

    class Meta:
        indexes = [
            models.Index(fields=['order', 'product']),
            models.Index(fields=['batch']),
        ]


class Invoice(models.Model):
    workspace = models.ForeignKey(
        'tenants.Workspace', on_delete=models.CASCADE,
        null=True, blank=True, related_name='invoices', db_index=True,
    )
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='invoices', db_index=True)
    serial = models.CharField(max_length=100, db_index=True)
    timestamp = models.DateField(auto_now_add=True, db_index=True)
    products = models.ManyToManyField(Product, through='InvoiceItem', db_index=True)

    def __str__(self):
        return f'{self.serial}'


class HeldOrder(models.Model):
    workspace = models.ForeignKey(
        'tenants.Workspace', on_delete=models.CASCADE,
        null=True, blank=True, related_name='held_orders', db_index=True,
    )
    cart_data = models.JSONField()
    cashier = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Held order for {self.cashier.username} - {self.created_at}"


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='invoice_items', null=True, db_index=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='invoice_items', db_index=True)
    batch = models.ForeignKey(
        Batch, on_delete=models.PROTECT, null=True, blank=True,
        related_name='invoice_items', db_index=True,
    )
    quantity = models.PositiveIntegerField(db_index=True)
    expiry = models.DateField(null=True)
    cost_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    selling_price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)

    def __str__(self):
        return f'{self.product}'

    @property
    def gross_item(self):
        if self.cost_price and self.quantity:
            return self.cost_price * self.quantity
        return 0

    @property
    def net_sales(self):
        if self.selling_price and self.quantity:
            return self.selling_price * self.quantity
        return 0

    @property
    def profit(self):
        if self.selling_price and self.cost_price and self.quantity:
            return (self.selling_price - self.cost_price) * self.quantity
        return 0

    @property
    def profit_margin(self):
        if self.net_sales > 0 and self.cost_price:
            return ((self.selling_price - self.cost_price) / self.cost_price) * 100
        return 0


class Expense(models.Model):
    """
    A cost the pharmacy incurred, entered manually by a workspace admin.

    - `spent_on` is the source of truth for which report period includes
      this expense. An owner can enter last month's rent today and it
      lands in last month's report.
    - `recorded_by` is `SET_NULL` — if a staff member who recorded
      expenses is deleted, the expense survives with a null recorder.
    - Per-workspace only. `amount` is positive (a cost, not income).
    """
    workspace = models.ForeignKey(
        'tenants.Workspace',
        on_delete=models.CASCADE,
        related_name='expenses',
        db_index=True,
    )
    category = models.CharField(
        max_length=20,
        choices=EXPENSE_CATEGORY,
        default='other',
        db_index=True,
    )
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    spent_on = models.DateField(db_index=True)
    description = models.CharField(max_length=300, blank=True, default='')
    recorded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name='expenses_recorded',
        db_index=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-spent_on', '-id']
        indexes = [
            models.Index(fields=['workspace', 'spent_on']),
            models.Index(fields=['workspace', 'category']),
        ]

    def __str__(self):
        return f'{self.workspace.slug} · {self.get_category_display()} · ¢{self.amount}'