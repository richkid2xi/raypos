from django import forms
from dal import autocomplete
from .models import Product, Order, Invoice, InvoiceItem, WorkspaceStock


class ProductForm(forms.ModelForm):
    """Admin-only: create a new entry in the global catalog."""
    class Meta:
        model = Product
        fields = ['name', 'supplier', 'category', 'form', 'expiration']


class UpdateForm(forms.ModelForm):
    """Admin-only: edit an existing catalog product."""
    class Meta:
        model = Product
        fields = ['name', 'supplier', 'Batch', 'category', 'form',
                  'status', 'expiration', 'new_expiration']


class ProductStockForm(forms.ModelForm):
    """Any authenticated user in the workspace: set price + stock."""
    class Meta:
        model = WorkspaceStock
        fields = ['price', 'quantity', 'min_stock']
        widgets = {
            'price': forms.NumberInput(attrs={'step': '0.01', 'min': '0'}),
            'quantity': forms.NumberInput(attrs={'min': '0'}),
            'min_stock': forms.NumberInput(attrs={'min': '0'}),
        }


class OrderUpdateForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = '__all__'


class OrderForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = []


class CashierForm(forms.ModelForm):
    amount_given = forms.DecimalField(
        label='Amount Given',
        min_value=0.01,
        widget=forms.TextInput(attrs={
            'class': 'form-control',
            'placeholder': 'Amount Given',
        }),
    )

    class Meta:
        model = Order
        fields = ['amount_given']


class InvoiceForm(forms.ModelForm):
    class Meta:
        model = Invoice
        fields = ['serial']


class InvoiceitemForm(forms.ModelForm):
    product = forms.ModelChoiceField(
        queryset=Product.objects.all(),
        widget=autocomplete.ModelSelect2(
            url='product-autocomplete',
            attrs={
                'data-placeholder': 'Search for a product...',
                'data-minimum-input-length': 2,
            },
        ),
    )

    class Meta:
        model = InvoiceItem
        fields = ['product', 'quantity', 'selling_price', 'cost_price', 'expiry']