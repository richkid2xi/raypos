from django.db import models
from django.contrib.auth.models import User

# Create your models here.
CATEGORY = (
    ('Prescription', 'Prescription'),
    ('OTC', 'OTC'),
    ('Supplement', 'Supplement'),
    ('Cosmetics', 'Cosmetics'),
    ('Mart', 'Mart')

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
    medstatus = [
        ("Expired", "Expired"),
        ("Active", "Active")
    ]
    name = models.CharField(max_length=100, null=True, db_index=True)
    supplier = models.CharField(max_length=100, null=True, blank=True)
    Batch = models.CharField(max_length=100, null=True, blank=True)
    quantity = models.PositiveIntegerField(null=True, db_index=True)
    min_stock = models.PositiveIntegerField(null=True, default=5)
    new_quantity = models.PositiveIntegerField(null=True, blank=True)
    category = models.CharField(max_length=50, choices=CATEGORY, null=True, db_index=True)
    form = models.CharField(max_length=100, choices=FORM, null=True, db_index=True)
    price = models.DecimalField(default=0, decimal_places=2, max_digits=7, db_index=True)
    status = models.CharField(max_length=50, choices=medstatus, null=True, default='Active', db_index=True)
    expiration = models.DateField(null=True)
    new_expiration = models.DateField(null=True, blank=True)

    def __str__(self):
        return f'{self.name}'


    @property
    def total_price(self):
        return self.quantity * self.price

    class Meta:
        indexes = [
            models.Index(fields=['status', 'expiration']),
            models.Index(fields=['quantity', 'min_stock']),
            models.Index(fields=['category', 'status']),
        ]



class Order(models.Model):
    customer = models.ForeignKey(User, on_delete=models.CASCADE, null=True, db_index=True)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    created_at = models.DateField(null=True, db_index=True)
    served = models.BooleanField(default=False, db_index=True)
    amount_given = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    change = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)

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
    customer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='invoices', db_index=True)
    serial = models.CharField(max_length=100, db_index=True)
    timestamp = models.DateField(auto_now_add=True, db_index=True)
    products = models.ManyToManyField(Product, through='InvoiceItem', db_index=True)

    def __str__(self):
        return f'{self.serial}'




class HeldOrder(models.Model):
    cart_data = models.JSONField()  # Store the cart session data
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
        """Calculate gross value (cost_price * quantity)"""
        if self.cost_price and self.quantity:
            return self.cost_price * self.quantity
        return 0


    @property
    def net_sales(self):
        """Calculate net sales value (selling_price * quantity)"""
        if self.selling_price and self.quantity:
            return self.selling_price * self.quantity
        return 0

    @property
    def profit(self):
        """Calculate profit per item ((selling_price - cost_price) * quantity)"""
        if self.selling_price and self.cost_price and self.quantity:
            return (self.selling_price - self.cost_price) * self.quantity
        return 0

    @property
    def profit_margin(self):
        """Calculate profit margin percentage"""
        if self.net_sales > 0 and self.cost_price:
            return ((self.selling_price - self.cost_price) / self.cost_price) * 100
        return 0