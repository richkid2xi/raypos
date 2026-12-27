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


class Product(models.Model):
    """
    Global catalog — one row per medicine, shared across every pharmacy.

    The catalog is curated by workspace admins. Per-pharmacy stock counts,
    prices, and reorder thresholds live on WorkspaceStock.
    """
    medstatus = [
        ("Expired", "Expired"),
        ("Active", "Active"),
    ]
    name = models.CharField(max_length=100, null=True, db_index=True)
    supplier = models.CharField(max_length=100, null=True, blank=True)
    Batch = models.CharField(max_length=100, null=True, blank=True)
    category = models.CharField(max_length=50, choices=CATEGORY, null=True, db_index=True)
    form = models.CharField(max_length=100, choices=FORM, null=True, db_index=True)
    status = models.CharField(max_length=50, choices=medstatus, null=True, default='Active', db_index=True)
    expiration = models.DateField(null=True)
    new_expiration = models.DateField(null=True, blank=True)

    def __str__(self):
        return f'{self.name}'

    class Meta:
        indexes = [
            models.Index(fields=['status', 'expiration']),
            models.Index(fields=['category', 'status']),
            models.Index(fields=['name']),
        ]


class WorkspaceStock(models.Model):
    """
    One pharmacy's stock + price for a catalog product.

    - Created automatically when a workspace receives stock for a product.
    - Created on demand when a non-admin "adds a catalog product to my stock".
    - `price` is the pharmacy's own selling price; it can differ from other
      pharmacies for the same product.
    - A product with no WorkspaceStock row for a pharmacy is shown in that
      pharmacy's catalog as "Not stocked" (quantity 0).
    """
    workspace = models.ForeignKey(
        'tenants.Workspace',
        on_delete=models.CASCADE,
        related_name='stock',
        db_index=True,
    )
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name='workspace_stocks',
        db_index=True,
    )
    quantity = models.PositiveIntegerField(default=0, db_index=True)
    min_stock = models.PositiveIntegerField(default=5)
    new_quantity = models.PositiveIntegerField(null=True, blank=True)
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
    workspace = models.ForeignKey(
        'tenants.Workspace',
        on_delete=models.CASCADE,
        null=True, blank=True,
        related_name='orders',
        db_index=True,
    )
    customer = models.ForeignKey(User, on_delete=models.CASCADE, null=True, db_index=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    created_at = models.DateField(null=True, db_index=True)
    served = models.BooleanField(default=False, db_index=True)
    amount_given = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    change = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    served_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f'{self.created_at}'


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, db_index=True)
    product = models.ForeignKey(Product, related_name='items', on_delete=models.CASCADE)
    price = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    quantity = models.IntegerField(default=1, db_index=True)

    def __str__(self):
        return f'{self.product}'

    class Meta:
        indexes = [
            models.Index(fields=['order', 'product']),
        ]


class Invoice(models.Model):
    workspace = models.ForeignKey(
        'tenants.Workspace',
        on_delete=models.CASCADE,
        null=True, blank=True,
        related_name='invoices',
        db_index=True,
    )
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='invoices', db_index=True)
    serial = models.CharField(max_length=100, db_index=True)
    timestamp = models.DateField(auto_now_add=True, db_index=True)
    products = models.ManyToManyField(Product, through='InvoiceItem', db_index=True)

    def __str__(self):
        return f'{self.serial}'


class HeldOrder(models.Model):
    workspace = models.ForeignKey(
        'tenants.Workspace',
        on_delete=models.CASCADE,
        null=True, blank=True,
        related_name='held_orders',
        db_index=True,
    )
    cart_data = models.JSONField()
    customer = models.ForeignKey(User, on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Held order for {self.customer.username} - {self.created_at}"


class InvoiceItem(models.Model):
    invoice = models.ForeignKey(Invoice, on_delete=models.CASCADE, related_name='invoice_items', null=True, db_index=True)
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='invoice_items', db_index=True)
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