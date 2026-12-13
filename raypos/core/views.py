import json
from django.utils.decorators import method_decorator
from dal import autocomplete
from django.shortcuts import render, redirect, get_object_or_404
from django.http import HttpResponseRedirect
from django.contrib.auth.models import User
from django.core.paginator import Paginator
from django.core.cache import cache
from django.db.models import Count, Sum, F, Q, Avg, Value, When, Case, IntegerField, DecimalField
from django.db.models.functions import Coalesce, ExtractHour, ExtractMonth, ExtractYear
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.views.generic import UpdateView, DeleteView, ListView
from django.urls import reverse_lazy
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.db import transaction
from django.utils import timezone
from datetime import datetime, timedelta
from dateutil.relativedelta import relativedelta
import calendar
from decimal import Decimal
from .models import Product, Order, OrderItem, InvoiceItem, Invoice, HeldOrder
from .forms import ProductForm, OrderForm, UpdateForm, InvoiceForm, InvoiceitemForm, OrderUpdateForm, CashierForm
from .decorators import auth_users, allowed_users
from .cart import Cart


# Create your views here.

# Base context function to reduce duplication
def get_base_context():
    return {
        'product_count': Product.objects.count(),
        'customer_count': User.objects.filter(groups=2).count(),
    }

def decimal_to_float(data):
    """Recursively convert Decimal objects to float for JSON serialization"""
    if isinstance(data, dict):
        return {key: decimal_to_float(value) for key, value in data.items()}
    elif isinstance(data, list):
        return [decimal_to_float(item) for item in data]
    elif isinstance(data, Decimal):
        return float(data)
    else:
        return data


@login_required(login_url='user-login')
def pos(request: HttpRequest) -> HttpResponse:
    now = datetime.today()
    cart = Cart(request)

    if request.session.pop('retrieved_order_notice', False):
        messages.info(request, 'Held order restored to your cart. You can now continue editing or complete it.')

    search_query = request.GET.get('search', '').strip()

    products_qs = (
        Product.objects
        .filter(status="Active", quantity__gt=0)
        .only('id', 'name', 'price', 'quantity', 'expiration', 'category', 'form', 'status')
        .order_by('name')
    )
    if search_query:
        products_qs = products_qs.filter(name__icontains=search_query)

    products = list(products_qs[:30])

    three_months_later = (now + relativedelta(months=3)).date()
    about_to_expire_ids = [
        p.id for p in products
        if p.expiration and p.expiration < three_months_later and p.status != "Expired"
    ]

    held_orders = HeldOrder.objects.filter(customer=request.user).order_by('-created_at')
    held_orders_count = held_orders.count()

    if request.method == 'POST':
        # --- HOLD ORDER ---
        if 'hold_order' in request.POST:
            # ... (keep your existing hold logic exactly as is) ...
            if len(cart) == 0:
                messages.error(request, 'Cannot hold an empty order.')
            elif held_orders_count >= 3:
                messages.error(request, 'You can only hold up to 3 orders at a time.')
            else:
                cart_items = [{
                    'product_id': int(item['product'].id),
                    'product_name': str(item['product'].name),
                    'price': float(item['price']),
                    'quantity': int(item['quantity']),
                    'total_price': float(item['total_price'])
                } for item in cart]
                cart_data = {'items': cart_items, 'total_cost': float(cart.get_total_cost())}
                HeldOrder.objects.create(customer=request.user, cart_data=cart_data, total_amount=cart.get_total_cost())
                cart.clear()
                messages.success(request, 'Order held successfully! You can retrieve it later.')
            return redirect('pos')

        # --- RETRIEVE ORDER ---
        elif 'retrieve_order' in request.POST:
            # ... (keep your existing retrieve logic exactly as is) ...
            order_id = request.POST.get('order_id')
            try:
                held_order = HeldOrder.objects.get(id=order_id, customer=request.user)
                if len(cart) > 0:
                    if held_orders.count() >= 3:
                        messages.error(request, 'Cannot retrieve order: you already have 3 held orders.')
                        return redirect('pos')
                    active_cart_data = cart.get_cart_for_serialization()
                    HeldOrder.objects.create(customer=request.user, cart_data=active_cart_data,
                                             total_amount=active_cart_data['total_cost'])
                    messages.info(request, 'Your active cart was automatically held before retrieving.')

                cart.clear()
                request.session['cart'] = {}
                request.session.modified = True
                cart = Cart(request)

                restored_count = 0
                for item in held_order.cart_data.get('items', []):
                    try:
                        product = Product.objects.get(id=item['product_id'])
                        if product.quantity > 0 and product.status != 'Expired':
                            cart.add(product=product, quantity=item['quantity'], update_quantity=False)
                            restored_count += 1
                        else:
                            messages.warning(request, f"{item['product_name']} unavailable; skipped.")
                    except Product.DoesNotExist:
                        messages.warning(request, f"{item['product_name']} no longer exists; skipped.")

                request.session['cart'] = cart.cart
                request.session.modified = True
                held_order.delete()

                if restored_count > 0:
                    messages.success(request, f"Held order restored successfully ({restored_count} items).")
                else:
                    messages.warning(request, "Held order had no valid items to restore.")
                request.session['retrieved_order_notice'] = True
                return redirect('pos')
            except HeldOrder.DoesNotExist:
                messages.error(request, 'Order not found or already retrieved.')
                return redirect('pos')

        # --- COMPLETE ORDER (PROCESS SALE) ---
        else:
            form = OrderForm(request.POST)
            if form.is_valid():
                with transaction.atomic():
                    order = form.save(commit=False)
                    order.customer = request.user
                    order.total_amount = cart.get_total_cost()
                    order.created_at = now

                    # 👇 NEW: Capture the amount given and calculate change
                    amount_given = request.POST.get('amount_given')
                    if amount_given:
                        amount_given = Decimal(amount_given)
                        order.amount_given = amount_given
                        order.change = amount_given - order.total_amount

                    order.served = True  # Mark as served/completed immediately
                    order.served_at = timezone.now()
                    order.save()

                    order_items = []
                    updated_products = []

                    for item in cart:
                        product = item['product']
                        quantity = item['quantity']
                        order_items.append(
                            OrderItem(order=order, product=product, price=product.price * quantity, quantity=quantity))
                        product.quantity -= quantity
                        updated_products.append(product)

                    OrderItem.objects.bulk_create(order_items)
                    Product.objects.bulk_update(updated_products, ['quantity'])
                    cart.clear()

                    messages.success(request, f'Order completed successfully! Change: ¢{order.change}')
                    return redirect(
                        'pos')  # Or redirect to receipt if you want: return redirect('receipt', pk=order.id)
            else:
                for field, errors in form.errors.items():
                    for error in errors:
                        messages.error(request, f"{field}: {error}")
    else:
        form = OrderForm()

    context = {
        'products': products,
        'cart': cart,
        'form': form,
        'about_to_expire_ids': about_to_expire_ids,
        'search_query': search_query,
        'held_orders': held_orders,
        'held_orders_count': held_orders_count,
        'max_held_orders': 3,
    }

    return render(request, 'dashboard/pos.html', context)


@login_required(login_url='user-login')
def delete_held_order(request: HttpRequest, order_id: int) -> HttpResponse:
    if request.method == 'POST':
        try:
            held_order = HeldOrder.objects.get(id=order_id, customer=request.user)
            held_order.delete()
            messages.success(request, 'Held order deleted successfully!')
        except HeldOrder.DoesNotExist:
            messages.error(request, 'Order not found.')
    return redirect('pos')


@login_required
def search_products(request):
    term = request.GET.get('term', '').strip()

    products_qs = (
        Product.objects
        .filter(status="Active", quantity__gt=0)
        .only('id', 'name', 'price', 'quantity', 'expiration', 'category', 'form', 'status')
    )

    if term:
        products_qs = products_qs.filter(Q(name__icontains=term) | Q(category__icontains=term))

    products = products_qs.order_by('name')[:700]  # still cap results for safety

    data = [
        {
            "id": p.id,
            "name": p.name,
            "category": p.category,
            "form": p.form,
            "price": float(p.price),
            "quantity": p.quantity,
            "status": p.status,
            "expiration": p.expiration.strftime("%b %d, %Y") if p.expiration else "N/A",
        }
        for p in products
    ]

    return JsonResponse({"data": data})


@login_required(login_url='user-login')
def clear_cart(request: HttpRequest) -> HttpResponse:
    if request.method == 'POST':
        cart = Cart(request)
        cart.clear()
        messages.info(request, 'Cart cleared successfully')
        return redirect('pos')
    return redirect('pos')


def pdf(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()

    # Get filter parameters
    status_filter = request.GET.get('status', 'pending')
    search_query = request.GET.get('search', '')

    # Base queryset for today's orders
    orders = Order.objects.filter(created_at=today)

    # Apply status filter
    if status_filter == 'pending':
        orders = orders.filter(served=False)
    elif status_filter == 'served':
        orders = orders.filter(served=True)

    # Apply search filter
    if search_query:
        orders = orders.filter(
            Q(id__icontains=search_query) |
            Q(customer__username__icontains=search_query) |
            Q(customer__first_name__icontains=search_query) |
            Q(customer__last_name__icontains=search_query)
        )

    # Order by creation time (oldest first for serving order)
    orders = orders.order_by('created_at')

    # Calculate counts for the template
    total_orders = orders.count()
    pending_orders_count = orders.filter(served=False).count()
    served_orders_count = Order.objects.filter(served=True, created_at=today).count()

    # Calculate totals
    pending_total = Order.objects.filter(served=True, created_at=today).aggregate(
        total=Sum('total_amount')
    )['total'] or 0

    served_total = Order.objects.filter(served=True, created_at=today).aggregate(
        total=Sum('total_amount')
    )['total'] or 0


    context = {
        'orders': orders,
        'total_orders': total_orders,
        'pending_orders_count': pending_orders_count,
        'served_orders_count': served_orders_count,
        'pending_total': pending_total,
        'served_total': served_total,
        'status_filter': status_filter,
        'search_query': search_query,
        'today': today,
    }

    return render(request, 'dashboard/cart_view.html', context)


def receipt(request: HttpRequest, pk: int) -> HttpResponse:
    order = get_object_or_404(Order, pk=pk)

    # Get order items with product details
    items = OrderItem.objects.filter(order=order).select_related('product')

    # Calculate order totals
    subtotal = order.total_amount
    tax_rate = Decimal('0.00')  # You can configure this
    tax_amount = subtotal * tax_rate
    total_amount = subtotal + tax_amount

    if request.method == 'POST':
        form = CashierForm(request.POST, instance=order)
        if form.is_valid():
            amount_given = form.cleaned_data['amount_given']

            # Validate amount given
            if amount_given < total_amount:
                messages.error(request, 'Amount given is less than total amount due.')
                return redirect('receipt', pk=pk)

            with transaction.atomic():
                order.served = True
                order.amount_given = amount_given
                order.change = amount_given - total_amount
                order.served_at = timezone.now()
                order.save()

            messages.success(request, 'Payment processed successfully!')

            # Auto-redirect to print receipt after 2 seconds
            request.session['print_receipt'] = order.id
            return redirect('receipt', pk=pk)
    else:
        # Pre-fill form with calculated total
        initial_data = {'amount_given': total_amount} if not order.served else {}
        form = CashierForm(instance=order, initial=initial_data)

    # Check if we should auto-print
    auto_print = request.session.pop('print_receipt', None) == order.id

    context = {
        'order': order,
        'items': items,
        'form': form,
        'subtotal': subtotal,
        'tax_rate': tax_rate * 100,  # Convert to percentage for display
        'tax_amount': tax_amount,
        'total_amount': total_amount,
        'auto_print': auto_print,
        'now': timezone.now(),
    }

    return render(request, 'dashboard/receipt.html', context)


# Add these new utility functions for better receipt handling
@login_required(login_url='user-login')
def quick_serve(request: HttpRequest, pk: int) -> HttpResponse:
    """Quickly mark an order as served without payment processing"""
    if request.method == 'POST':
        order = get_object_or_404(Order, pk=pk)
        if not order.served:
            order.served = True
            order.served_at = timezone.now()
            order.save()
            messages.success(request, f'Order #{order.id} marked as served.')
        else:
            messages.info(request, f'Order #{order.id} was already served.')
    return redirect('cart_view')


@login_required(login_url='user-login')
def bulk_serve(request: HttpRequest) -> HttpResponse:
    """Mark multiple orders as served at once"""
    if request.method == 'POST':
        order_ids = request.POST.getlist('order_ids')
        if order_ids:
            orders = Order.objects.filter(id__in=order_ids, served=False)
            count = orders.update(served=True, served_at=timezone.now())
            messages.success(request, f'{count} orders marked as served.')
        else:
            messages.error(request, 'No orders selected.')
    return redirect('cart_view')


@login_required(login_url='user-login')
def receipt_print(request: HttpRequest, pk: int) -> HttpResponse:
    """Print-only version of receipt without forms"""
    order = get_object_or_404(Order, pk=pk)
    items = OrderItem.objects.filter(order=order).select_related('product')

    # Calculate totals
    subtotal = order.total_amount
    tax_rate = Decimal('0.00')
    tax_amount = subtotal * tax_rate
    total_amount = subtotal + tax_amount

    context = {
        'order': order,
        'items': items,
        'subtotal': subtotal,
        'tax_rate': tax_rate * 100,
        'tax_amount': tax_amount,
        'total_amount': total_amount,
        'now': timezone.now(),
        'print_mode': True,  # Special flag for print styling
    }

    return render(request, 'dashboard/receipt_print.html', context)


@login_required(login_url='user-login')
def products(request: HttpRequest) -> HttpResponse:
    # Use pagination
    product_list = Product.objects.order_by('name')
    page = request.GET.get('page')
    products = product_list
    invoices = Invoice.objects.order_by('-timestamp')[:5]
    base_context = get_base_context()

    # Optimized annotation for top selling products
    order_price = Product.objects.annotate(
        total_quantity_sold=Sum('items__quantity')
    ).order_by('-total_quantity_sold')[:10]

    # More efficient total income calculation
    total_income = Product.objects.aggregate(
        total_price_sum=Sum(F('price') * F('quantity'))
    )['total_price_sum'] or 0

    total_income = round(total_income, 2)

    # Handle product addition form submission
    form = ProductForm()
    if request.method == 'POST' and 'product_form' in request.POST:
        form = ProductForm(request.POST)
        if form.is_valid():
            form.save()
            product_name = form.cleaned_data.get('name')
            messages.success(request, f'{product_name} has been added')
            return redirect('dashboard-products')

    # Optimized low stock check - single query with filter
    low_stock_products = Product.objects.filter(
        quantity__lt=F('min_stock')
    ).values_list('name', flat=True)[:5]

    for product_name in low_stock_products:
        messages.warning(request, f'{product_name} is below min stock')

    # Optimized expired products handling
    now = timezone.now().date()
    expired_update_count = Product.objects.filter(
        status="Active",
        expiration__lt=now
    ).update(status="Expired")

    expired_count = Product.objects.filter(status="Expired").count()

    # Products about to expire (within 3 months)
    three_months_from_now = now + relativedelta(months=3)
    three_month_to_expired = Product.objects.filter(
        expiration__lt=three_months_from_now,
        expiration__gte=now,  # Not expired yet
        status="Active"
    ).order_by('expiration')[:5]

    # Handle invoice form submission
    in_form = InvoiceForm()
    if request.method == 'POST' and 'invoice_form' in request.POST:
        in_form = InvoiceForm(request.POST)
        if in_form.is_valid():
            invoice = in_form.save(commit=False)
            invoice.customer = request.user
            invoice.save()
            return redirect('dashboard-products')

    # Prepare context data
    context = {
        'products': products,
        'order_price': order_price,
        'total_income': total_income,
        'in_form': in_form,
        'expired_count': expired_count,
        'three_month_to_expired': three_month_to_expired,
        'invoices': invoices,
        'form': form,
        **base_context
    }

    return render(request, 'dashboard/products.html', context)


@login_required(login_url='user-login')
def product_detail(request: HttpRequest, pk: int) -> HttpResponse:
    context = {}
    return render(request, 'dashboard/products_detail.html', context)


def customers(request: HttpRequest) -> HttpResponse:
    customer_list = User.objects.filter(groups=2)
    paginator = Paginator(customer_list, 10)
    page = request.GET.get('page')
    customer = paginator.get_page(page)

    base_context = get_base_context()

    order_count = Order.objects.count()

    context = {
        'customer': customer,
        'order_count': order_count,
        **base_context
    }
    return render(request, 'dashboard/customers.html', context)


def customer_detail(request: HttpRequest, pk: int) -> HttpResponse:
    customers = get_object_or_404(User, id=pk, groups=2)

    base_context = get_base_context()

    order_count = Order.objects.count()

    context = {
        'customers': customers,
        'order_count': order_count,
        **base_context
    }
    return render(request, 'dashboard/customers_detail.html', context)


# Class-Based Views for CRUD operations
class ProductUpdateView(UpdateView):
    model = Product
    form_class = UpdateForm
    template_name = 'dashboard/products_edit.html'
    success_url = reverse_lazy('dashboard-products')

    def form_valid(self, form):
        messages.success(self.request, f'{form.instance.name} has been updated successfully!')
        return super().form_valid(form)


class ProductDeleteView(DeleteView):
    model = Product
    template_name = 'dashboard/products_delete.html'
    success_url = reverse_lazy('dashboard-products')

    def delete(self, request, *args, **kwargs):
        messages.success(request, 'Product deleted successfully!')
        return super().delete(request, *args, **kwargs)


def product_edit(request: HttpRequest, pk: int) -> HttpResponse:
    try:
        item = Product.objects.get(id=pk)
    except Product.DoesNotExist:
        messages.error(request, 'Product not found')
        return redirect('dashboard-products')

    if request.method == 'POST':
        form = UpdateForm(request.POST, instance=item)
        if form.is_valid():
            form.save()
            messages.success(request, f'{item.name} updated successfully!')
            return redirect('dashboard-products')
    else:
        form = UpdateForm(instance=item)

    context = {
        'form': form,
    }
    return render(request, 'dashboard/products_edit.html', context)


def product_delete(request: HttpRequest, pk: int) -> HttpResponse:
    try:
        item = Product.objects.get(id=pk)
    except Product.DoesNotExist:
        messages.error(request, 'Product not found')
        return redirect('dashboard-products')

    if request.method == 'POST':
        item.delete()
        messages.success(request, 'Product deleted successfully!')
        return redirect('dashboard-products')

    context = {
        'item': item
    }
    return render(request, 'dashboard/products_delete.html', context)


@login_required(login_url='user-login')
def order(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()
    current_month = timezone.now().month
    current_month_name = timezone.now().strftime('%B')

    # Get filter parameters
    date_filter = request.GET.get('date_filter', 'today')
    status_filter = request.GET.get('status_filter', 'all')
    search_query = request.GET.get('search', '')

    # Base queryset
    orders_queryset = Order.objects.select_related('customer').prefetch_related('orderitem_set__product')

    # Apply date filters
    if date_filter == 'today':
        orders_queryset = orders_queryset.filter(created_at=today)
    elif date_filter == 'yesterday':
        yesterday = today - timedelta(days=1)
        orders_queryset = orders_queryset.filter(created_at=yesterday)
    elif date_filter == 'week':
        start_week = today - timedelta(days=today.weekday())
        orders_queryset = orders_queryset.filter(created_at__gte=start_week)
    elif date_filter == 'month':
        orders_queryset = orders_queryset.filter(created_at__month=current_month)
    # 'all' shows all orders

    # Apply status filter
    if status_filter == 'served':
        orders_queryset = orders_queryset.filter(served=True)
    elif status_filter == 'pending':
        orders_queryset = orders_queryset.filter(served=False)

    # Apply search
    if search_query:
        orders_queryset = orders_queryset.filter(
            Q(id__icontains=search_query) |
            Q(customer__username__icontains=search_query) |
            Q(customer__first_name__icontains=search_query) |
            Q(customer__last_name__icontains=search_query)
        )

    # Order by most recent first
    orders_queryset = orders_queryset.order_by('-created_at', '-id')

    # Pagination
    paginator = Paginator(orders_queryset, 20)
    page = request.GET.get('page')
    orders = paginator.get_page(page)

    # Statistics
    today_orders = Order.objects.filter(created_at=today, served=True)
    today_orders_count = today_orders.count()
    today_revenue = today_orders.aggregate(total=Sum('total_amount'))['total'] or 0

    pending_orders_count = Order.objects.filter(created_at=today, served=False).count()

    monthly_orders = Order.objects.filter(created_at__month=current_month, served=True)
    monthly_orders_count = monthly_orders.count()
    monthly_revenue = monthly_orders.aggregate(total=Sum('total_amount'))['total'] or 0
    monthly_revenue = round(monthly_revenue, 2)

    # Average order value
    average_order_value = today_orders.aggregate(avg=Avg('total_amount'))['avg'] or 0
    average_order_value = round(average_order_value, 2)

    # Recent sales (today's order items)
    recent_sales = OrderItem.objects.filter(
        order__created_at=today
    ).select_related('product', 'order').order_by('-id')[:10]

    # Top selling products today
    top_products = Product.objects.filter(
        items__order__created_at=today
    ).annotate(
        total_sold=Sum('items__quantity')
    ).order_by('-total_sold')[:5]

    base_context = get_base_context()

    context = {
        'orders': orders,
        'today_orders_count': today_orders_count,
        'today_revenue': today_revenue,
        'pending_orders_count': pending_orders_count,
        'monthly_orders_count': monthly_orders_count,
        'monthly_revenue': monthly_revenue,
        'average_order_value': average_order_value,
        'recent_sales': recent_sales,
        'top_products': top_products,
        'current_month_name': current_month_name,
        'date_filter': date_filter,
        'status_filter': status_filter,
        'search_query': search_query,
        **base_context
    }

    return render(request, 'dashboard/order.html', context)


def order_delete(request: HttpRequest, pk: int) -> HttpResponse:
    try:
        item = Order.objects.get(id=pk)
    except Order.DoesNotExist:
        messages.error(request, 'Order not found')
        return redirect('dashboard-order')

    if request.method == 'POST':
        item.delete()
        messages.success(request, 'Order deleted successfully!')
        return redirect('dashboard-order')

    context = {
        'item': item
    }
    return render(request, 'dashboard/order_delete.html', context)


def order_edit(request: HttpRequest, pk: int) -> HttpResponse:
    try:
        item = Order.objects.get(id=pk)
        orderitems = OrderItem.objects.filter(order=item).select_related('product')
    except Order.DoesNotExist:
        messages.error(request, 'Order not found')
        return redirect('dashboard-order')

    if request.method == 'POST':
        form = OrderUpdateForm(request.POST, instance=item)
        if form.is_valid():
            form.save()
            messages.success(request, 'Order updated successfully!')
            return redirect('dashboard-order')
    else:
        form = OrderUpdateForm(instance=item)

    context = {
        'form': form,
        'items': orderitems,
    }
    return render(request, 'dashboard/order_edit.html', context)


class ProductAutocomplete(autocomplete.Select2QuerySetView):
    def get_queryset(self):
        qs = Product.objects.all()

        if self.q:
            qs = qs.filter(
                Q(name__icontains=self.q) |
                Q(category__icontains=self.q) |
                Q(form__icontains=self.q)
            )
        return qs

def invoiceitem(request: HttpRequest, pk: int) -> HttpResponse:
    invoice = get_object_or_404(Invoice, id=pk)
    item = InvoiceItem.objects.filter(invoice=invoice).select_related('product')
    item_count = item.count()

    # Use aggregation for better performance
    cost_aggregate = item.aggregate(
        total_cost=Sum(F('quantity') * F('cost_price')),
        total_sell=Sum(F('quantity') * F('selling_price'))
    )

    ord = cost_aggregate['total_cost'] or 0
    sel = cost_aggregate['total_sell'] or 0
    profit = sel - ord

    if request.method == 'POST':
        form = InvoiceitemForm(request.POST)
        if form.is_valid():
            invoiceitem = form.save(commit=False)
            invoiceitem.invoice = invoice
            invoiceitem.product.quantity = invoiceitem.product.quantity + invoiceitem.quantity
            invoiceitem.product.new_expiration = invoiceitem.expiry
            invoiceitem.product.price = invoiceitem.selling_price
            invoiceitem.save()
            invoiceitem.product.save()
            messages.success(request, 'Invoice item added successfully!')
            return HttpResponseRedirect(request.META.get('HTTP_REFERER'))
    else:
        form = InvoiceitemForm()

    profit_percent = (profit / ord * 100).__ceil__() if ord > 0 else 0

    context = {
        'form': form,
        'invoice': invoice,
        'item': item,
        'item_count': item_count,
        'ord': ord,
        'sel': sel,
        'profit': profit,
        'profit_percent': profit_percent,
    }

    return render(request, 'dashboard/invoice.html', context)

@login_required(login_url='user-login')
def add_to_cart(request, product_id):
    # Rate limiting (existing)
    key = f"cart_add_{request.user.id}_{product_id}"
    if cache.get(key):
        if request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse({'success': False, 'error': 'Please wait before adding this item again'}, status=429)
        messages.error(request, 'Please wait before adding this item again')
        return redirect('pos')
    cache.set(key, True, 2)  # short cooldown

    cart = Cart(request)
    product = get_object_or_404(Product, id=product_id)

    # Add to cart logic (keeps your existing semantics)
    if str(product.id) in cart.cart:
        cart.add(product, quantity=1, update_quantity=True)
    else:
        cart.add(product, quantity=1, update_quantity=False)

    # If AJAX, return JSON with updated cart summary (count and total)
    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        try:
            total = float(cart.get_total_cost())  # Decimal -> float
        except Exception:
            total = 0.0
        return JsonResponse({
            'success': True,
            'message': 'Product added to cart',
            'cart_count': len(cart),
            'cart_total': total,
        })

    # Fallback for normal requests (redirect + message)
    messages.success(request, 'Product added to cart')
    return redirect('pos')


@login_required(login_url='user-login')
def remove_from_cart(request: HttpRequest, product_id: int) -> HttpResponse:
    if request.method == 'POST':
        cart = Cart(request)
        product = get_object_or_404(Product, id=product_id)
        cart.remove(product)
        messages.success(request, 'Item removed successfully')
        return redirect('pos')
    return JsonResponse({'error': 'Invalid request method'}, status=400)


@login_required(login_url='user-login')
def update_cart_quantity(request: HttpRequest, product_id: int) -> HttpResponse:
    if request.method == 'POST':
        cart = Cart(request)
        product = get_object_or_404(Product, id=product_id)
        try:
            quantity = int(request.POST.get('quantity'))
            if quantity > product.quantity:
                messages.error(request, f'Cannot add more than available quantity ({product.quantity})')
            elif quantity < 1:
                messages.error(request, 'Quantity must be at least 1')
            else:
                cart.update(product, quantity)
                messages.success(request, 'Quantity updated successfully')
        except ValueError:
            messages.error(request, 'Invalid quantity')
        return redirect('pos')
    return JsonResponse({'error': 'Invalid request method'}, status=400)


@login_required(login_url='user-login')
def financial_report(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()
    current_month = timezone.now().month
    current_year = timezone.now().year

    # Date range filters
    start_date = request.GET.get('start_date', (today - timedelta(days=30)).isoformat())
    end_date = request.GET.get('end_date', today.isoformat())

    try:
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
    except ValueError:
        start_date = today - timedelta(days=30)
        end_date = today

    # Revenue Analytics
    daily_revenue = Order.objects.filter(
        created_at__range=[start_date, end_date],
        served=True
    ).values('created_at').annotate(
        total_revenue=Sum('total_amount'),
        order_count=Count('id')
    ).order_by('created_at')

    # Monthly revenue comparison
    current_month_revenue = Order.objects.filter(
        created_at__year=current_year,
        created_at__month=current_month,
        served=True
    ).aggregate(total=Sum('total_amount'))['total'] or 0

    last_month = current_month - 1 if current_month > 1 else 12
    last_month_year = current_year if current_month > 1 else current_year - 1
    last_month_revenue = Order.objects.filter(
        created_at__year=last_month_year,
        created_at__month=last_month,
        served=True
    ).aggregate(total=Sum('total_amount'))['total'] or 0

    revenue_growth = ((
                                  current_month_revenue - last_month_revenue) / last_month_revenue * 100) if last_month_revenue > 0 else 100

    # Product Performance - Fixed annotations with output_field
    top_selling_products = Product.objects.annotate(
        total_sold=Coalesce(
            Sum('items__quantity', output_field=IntegerField()),
            Value(0, output_field=IntegerField())
        ),
        total_revenue=Coalesce(
            Sum('items__price', output_field=DecimalField(max_digits=10, decimal_places=2)),
            Value(0, output_field=DecimalField(max_digits=10, decimal_places=2))
        )
    ).filter(total_sold__gt=0).order_by('-total_sold')[:10]

    low_stock_products = Product.objects.filter(
        quantity__lt=F('min_stock'),
        status='Active'
    ).order_by('quantity')[:10]

    # Expiry Analytics
    expired_products = Product.objects.filter(
        expiration__lt=today,
        status='Active'
    ).count()

    expiring_soon = Product.objects.filter(
        expiration__range=[today, today + timedelta(days=90)],
        status='Active'
    ).order_by('expiration')[:10]

    # Category Performance - Fixed annotations
    category_performance = Product.objects.values('category').annotate(
        total_products=Count('id'),
        total_quantity=Sum('quantity'),
        total_value=Sum(
            F('price') * F('quantity'),
            output_field=DecimalField(max_digits=12, decimal_places=2)
        )
    ).order_by('-total_value')

    # Sales Trends - Simplified weekly pattern without complex SQL
    last_30_days = today - timedelta(days=30)
    recent_orders = Order.objects.filter(
        created_at__range=[last_30_days, today],
        served=True
    )

    # Manually group by day of week
    weekly_sales = {}
    day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

    for order in recent_orders:
        day_name = day_names[order.created_at.weekday()]
        if day_name not in weekly_sales:
            weekly_sales[day_name] = {'sales': 0, 'orders': 0}
        weekly_sales[day_name]['sales'] += float(order.total_amount or 0)
        weekly_sales[day_name]['orders'] += 1

    # Convert to list in correct order
    weekly_sales_data = []
    for day in day_names:
        if day in weekly_sales:
            weekly_sales_data.append({
                'day': day,
                'sales': weekly_sales[day]['sales'],
                'orders': weekly_sales[day]['orders']
            })
        else:
            weekly_sales_data.append({
                'day': day,
                'sales': 0,
                'orders': 0
            })

    # Customer Analytics - Fixed annotations
    top_customers = User.objects.filter(
        order__created_at__range=[start_date, end_date],
        order__served=True
    ).annotate(
        total_spent=Sum('order__total_amount', output_field=DecimalField(max_digits=10, decimal_places=2)),
        order_count=Count('order')
    ).filter(total_spent__isnull=False).order_by('-total_spent')[:10]

    # Inventory Value - Fixed aggregation
    total_inventory_value_result = Product.objects.aggregate(
        total_value=Sum(
            F('price') * F('quantity'),
            output_field=DecimalField(max_digits=12, decimal_places=2)
        )
    )
    total_inventory_value = total_inventory_value_result['total_value'] or 0

    # Profit Analysis
    total_revenue_period_result = Order.objects.filter(
        created_at__range=[start_date, end_date],
        served=True
    ).aggregate(total=Sum('total_amount', output_field=DecimalField(max_digits=10, decimal_places=2)))
    total_revenue_period = total_revenue_period_result['total'] or 0

    # Quick Stats
    total_orders_period = Order.objects.filter(
        created_at__range=[start_date, end_date],
        served=True
    ).count()

    average_order_value = total_revenue_period / total_orders_period if total_orders_period > 0 else 0

    # Stock Health Analysis
    stock_health = {
        'total_products': Product.objects.count(),
        'low_stock': Product.objects.filter(quantity__lt=F('min_stock'), quantity__gt=0).count(),
        'out_of_stock': Product.objects.filter(quantity=0).count(),
        'well_stocked': Product.objects.filter(quantity__gte=F('min_stock')).count()
    }

    # Prepare chart data
    revenue_chart_data = {
        'dates': [item['created_at'].strftime('%Y-%m-%d') for item in daily_revenue],
        'revenue': [float(item['total_revenue'] or 0) for item in daily_revenue],
        'orders': [item['order_count'] for item in daily_revenue]
    }

    category_chart_data = {
        'categories': [item['category'] for item in category_performance],
        'values': [float(item['total_value'] or 0) for item in category_performance]
    }

    weekly_chart_data = {
        'days': [item['day'] for item in weekly_sales_data],
        'sales': [item['sales'] for item in weekly_sales_data]
    }

    # Stock health data for chart
    stock_health_data = {
        'categories': ['Well Stocked', 'Low Stock', 'Out of Stock'],
        'values': [
            stock_health['well_stocked'],
            stock_health['low_stock'],
            stock_health['out_of_stock']
        ]
    }

    context = {
        'today': today,
        'start_date': start_date,
        'end_date': end_date,
        'current_month_revenue': float(current_month_revenue),
        'last_month_revenue': float(last_month_revenue),
        'revenue_growth': round(revenue_growth, 2),
        'top_selling_products': top_selling_products,
        'low_stock_products': low_stock_products,
        'expired_products': expired_products,
        'expiring_soon': expiring_soon,
        'category_performance': category_performance,
        'top_customers': top_customers,
        'total_inventory_value': float(total_inventory_value),
        'total_revenue_period': float(total_revenue_period),
        'total_orders_period': total_orders_period,
        'average_order_value': float(average_order_value),
        'stock_health': stock_health,
        'revenue_chart_data': json.dumps(revenue_chart_data),
        'category_chart_data': json.dumps(category_chart_data),
        'weekly_chart_data': json.dumps(weekly_chart_data),
        'stock_health_data': json.dumps(stock_health_data),
    }

    return render(request, 'dashboard/financial_report.html', context)

def profile(request: HttpRequest) -> HttpResponse:
    user = request.user

    context = {
        'user': user,
    }
    return render(request, 'dashboard/profile.html', context)