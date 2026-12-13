from django import forms
from .models import Product, Order, Invoice, InvoiceItem
from dal import autocomplete

class ProductForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = ['name','supplier', 'quantity', 'category','form', 'price', 'expiration']

class UpdateForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = '__all__'

class OrderUpdateForm(forms.ModelForm):
    class Meta:
        model = Order
        fields = '__all__'


class OrderForm(forms.ModelForm):

    class Meta:
        model = Order
        fields = []

class CashierForm(forms.ModelForm):
    amount_given = forms.DecimalField(label='Amount Given', min_value=0.01)


    amount_given = forms.DecimalField(
        widget=forms.TextInput(
            attrs={
                "class": "form-control",
                'placeholder': 'Amount Given',
            }
        )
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
        )
    )

    class Meta:
        model = InvoiceItem
        fields = ['product', 'quantity', 'selling_price', 'cost_price', 'expiry']
