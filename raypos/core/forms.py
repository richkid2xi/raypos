from django import forms
from dal import autocomplete
from .models import Expense, Product, Order, Invoice, InvoiceItem, WorkspaceStock


class ProductForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = ['name', 'supplier', 'category', 'form', 'status']


class UpdateForm(forms.ModelForm):
    class Meta:
        model = Product
        fields = ['name', 'supplier', 'category', 'form', 'status']


class ProductStockForm(forms.ModelForm):
    class Meta:
        model = WorkspaceStock
        fields = ['price', 'min_stock']
        widgets = {
            'price': forms.NumberInput(attrs={'step': '0.01', 'min': '0'}),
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
    batch_number = forms.CharField(
        max_length=100,
        label='Batch number',
        widget=forms.TextInput(attrs={'placeholder': 'e.g. AMX-2025-01'}),
    )

    class Meta:
        model = InvoiceItem
        fields = ['product', 'batch_number', 'quantity',
                  'selling_price', 'cost_price', 'expiry']


class ExpenseForm(forms.ModelForm):
    """
    Record a business cost. `recorded_by` and `workspace` are set in
    the view — not exposed to the form.
    """
    class Meta:
        model = Expense
        fields = ['category', 'amount', 'spent_on', 'description']
        widgets = {
            'amount': forms.NumberInput(attrs={
                'step': '0.01', 'min': '0.01',
                'placeholder': '0.00',
            }),
            'spent_on': forms.DateInput(attrs={'type': 'date'}),
            'description': forms.TextInput(attrs={
                'placeholder': 'Optional note, e.g. "March electricity bill"',
            }),
        }
        labels = {
            'spent_on': 'Date incurred',
            'description': 'Description (optional)',
        }

    def clean_amount(self):
        amount = self.cleaned_data.get('amount')
        if amount is not None and amount <= 0:
            raise forms.ValidationError('Amount must be greater than zero.')
        return amount