import json
from datetime import datetime, timedelta
from decimal import Decimal

from dal import autocomplete
from dateutil.relativedelta import relativedelta
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.paginator import Paginator
from django.db import transaction
from django.db.models import (
    Avg, Count, DecimalField, F, IntegerField, OuterRef, Q, Subquery, Sum, Value,
)
from django.db.models.functions import Coalesce
from django.http import HttpRequest, HttpResponse, HttpResponseRedirect, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.urls import reverse_lazy
from django.utils import timezone
from django.views.generic import DeleteView, UpdateView

from .cart import Cart
from .forms import (
    CashierForm, InvoiceForm, InvoiceitemForm,
    OrderForm, OrderUpdateForm, ProductForm, ProductStockForm, UpdateForm,
)
from .models import (
    HeldOrder, Invoice, InvoiceItem, Order, OrderItem, Product, WorkspaceStock,
)
from .scoping import (
    assign_workspace, get_or_create_workspace_stock, get_workspace_stock, scope_qs,
)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _stock_subquery(ws, field):
    """Subquery returning the current workspace's `field` from WorkspaceStock."""
    return Subquery(
        WorkspaceStock.objects
        .filter(workspace=ws, product=OuterRef('pk'))
        .values(field)[:1]
    )


def get_base_context(request):
    return {
        'product_count': Product.objects.count(),
        'customer_count': User.objects.filter(groups=2).count(),
    }


def _catalog_admin(request):
    """
    True if the caller is an admin of the *current workspace*.

    Uses `request.membership.is_admin` — the per-workspace flag — not the
    legacy global `Profile.is_Admin`.
    """
    membership = getattr(request, 'membership', None)
    return bool(membership and membership.is_admin)


# ---------------------------------------------------------------------------
# POS
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def pos(request: HttpRequest) -> HttpResponse:
    now = datetime.today()
    cart = Cart(request)

    if request.session.pop('retrieved_order_notice', False):
        messages.info(
            request,
            'Held order restored to your cart. You can now continue editing or complete it.',
        )

    search_query = request.GET.get('search', '').strip()
    ws = getattr(request, 'workspace', None)

    products = []
    about_to_expire_ids = []

    if ws is not None:
        # Show the full active catalogue for this workspace, including
        # products this pharmacy has not stocked yet. `stock_quantity`
        # will be None for unstocked products; the template renders them
        # as "Not stocked" and disables the Add button.
        products_qs = (
            Product.objects
            .annotate(
                stock_quantity=_stock_subquery(ws, 'quantity'),
                stock_price=_stock_subquery(ws, 'price'),
            )
            .filter(status='Active')
            .only('id', 'name', 'expiration', 'category', 'form', 'status')
            .order_by('name')
        )
        if search_query:
            products_qs = products_qs.filter(name__icontains=search_query)

        products = list(products_qs[:30])

        three_months_later = (now + relativedelta(months=3)).date()
        about_to_expire_ids = [
            p.id for p in products
            if p.expiration
            and p.expiration < three_months_later
            and p.status != 'Expired'
        ]

    held_orders = HeldOrder.objects.filter(
        customer=request.user, workspace=ws,
    ).order_by('-created_at')
    held_orders_count = held_orders.count()

    if request.method == 'POST':
        # --- HOLD ORDER ---
        if 'hold_order' in request.POST:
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
                    'total_price': float(item['total_price']),
                } for item in cart]
                cart_data = {
                    'items': cart_items,
                    'total_cost': float(cart.get_total_cost()),
                }
                HeldOrder.objects.create(
                    customer=request.user,
                    workspace=ws,
                    cart_data=cart_data,
                    total_amount=cart.get_total_cost(),
                )
                cart.clear()
                messages.success(request, 'Order held successfully! You can retrieve it later.')
            return redirect('pos')

        # --- RETRIEVE ORDER ---
        elif 'retrieve_order' in request.POST:
            order_id = request.POST.get('order_id')
            try:
                held_order = HeldOrder.objects.get(
                    id=order_id, customer=request.user, workspace=ws,
                )
                if len(cart) > 0:
                    if held_orders.count() >= 3:
                        messages.error(request, 'Cannot retrieve order: you already have 3 held orders.')
                        return redirect('pos')
                    active_cart_data = cart.get_cart_for_serialization()
                    HeldOrder.objects.create(
                        customer=request.user,
                        workspace=ws,
                        cart_data=active_cart_data,
                        total_amount=active_cart_data['total_cost'],
                    )
                    messages.info(request, 'Your active cart was automatically held before retrieving.')

                cart.clear()
                request.session['cart'] = {}
                request.session.modified = True
                cart = Cart(request)

                restored_count = 0
                for item in held_order.cart_data.get('items', []):
                    try:
                        product = Product.objects.get(id=item['product_id'])
                        stock = get_workspace_stock(ws, product) if ws else None
                        if stock and stock.quantity > 0 and product.status != 'Expired':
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

        # --- COMPLETE ORDER ---
        else:
            form = OrderForm(request.POST)
            if form.is_valid():
                with transaction.atomic():
                    order = form.save(commit=False)
                    order.customer = request.user
                    order.total_amount = cart.get_total_cost()
                    order.created_at = now
                    assign_workspace(order, request)

                    amount_given = request.POST.get('amount_given')
                    if amount_given:
                        amount_given = Decimal(amount_given)
                        order.amount_given = amount_given
                        order.change = amount_given - order.total_amount

                    order.served = True
                    order.served_at = timezone.now()
                    order.save()

                    order_items = []
                    stocks_to_update = []
                    for item in cart:
                        product = item['product']
                        quantity = item['quantity']
                        stock = item.get('stock')
                        line_unit_price = stock.price if stock else item['price_decimal']
                        order_items.append(OrderItem(
                            order=order,
                            product=product,
                            price=line_unit_price * quantity,
                            quantity=quantity,
                        ))
                        if stock:
                            stock.quantity -= quantity
                            stocks_to_update.append(stock)

                    OrderItem.objects.bulk_create(order_items)
                    if stocks_to_update:
                        WorkspaceStock.objects.bulk_update(stocks_to_update, ['quantity'])
                    cart.clear()

                    messages.success(request, f'Order completed successfully! Change: ¢{order.change}')
                    return redirect('pos')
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
            held_order = HeldOrder.objects.get(
                id=order_id, customer=request.user, workspace=request.workspace,
            )
            held_order.delete()
            messages.success(request, 'Held order deleted successfully!')
        except HeldOrder.DoesNotExist:
            messages.error(request, 'Order not found.')
    return redirect('pos')


@login_required
def search_products(request):
    """
    DataTables server-side source for the POS product table.

    Returns the *full active catalogue* for the caller's workspace, with
    per-workspace stock/price annotations. Unstocked products come back
    with `quantity: 0` and `stocked: false` — the POS renders them as
    "Not stocked" and disables the Add button.

    Also returns `recordsTotal` / `recordsFiltered` so DataTables's
    counter works, and an `about_to_expire` flag per row so the expiry
    styling can fire client-side.
    """
    term = request.GET.get('term', '').strip()
    ws = getattr(request, 'workspace', None)
    if ws is None:
        return JsonResponse({'data': [], 'recordsTotal': 0, 'recordsFiltered': 0})

    three_months_later = (timezone.now().date() + relativedelta(months=3))

    qs = (
        Product.objects
        .annotate(
            stock_quantity=_stock_subquery(ws, 'quantity'),
            stock_price=_stock_subquery(ws, 'price'),
        )
        .filter(status='Active')
    )
    if term:
        qs = qs.filter(
            Q(name__icontains=term)
            | Q(category__icontains=term)
            | Q(form__icontains=term)
        )
    qs = qs.order_by('name')
    total_count = qs.count()
    products = qs[:700]

    data = []
    for p in products:
        stock_quantity = p.stock_quantity  # None if no WorkspaceStock row
        stocked = stock_quantity is not None
        data.append({
            'id': p.id,
            'name': p.name,
            'category': p.category,
            'form': p.form,
            'price': float(p.stock_price or 0),
            'quantity': stock_quantity if stock_quantity is not None else 0,
            'stocked': stocked,
            'status': p.status,
            'expiration': p.expiration.strftime('%b %d, %Y') if p.expiration else 'N/A',
            'about_to_expire': bool(
                p.expiration
                and p.expiration < three_months_later
                and p.status != 'Expired'
            ),
        })
    return JsonResponse({
        'data': data,
        'recordsTotal': total_count,
        'recordsFiltered': total_count,
    })


@login_required(login_url='user-login')
def clear_cart(request: HttpRequest) -> HttpResponse:
    if request.method == 'POST':
        Cart(request).clear()
        messages.info(request, 'Cart cleared successfully')
        return redirect('pos')
    return redirect('pos')


# ---------------------------------------------------------------------------
# Cashier / receipts
# ---------------------------------------------------------------------------

def pdf(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()
    status_filter = request.GET.get('status', 'pending')
    search_query = request.GET.get('search', '')

    orders = scope_qs(Order.objects.all(), request).filter(created_at=today)
    if status_filter == 'pending':
        orders = orders.filter(served=False)
    elif status_filter == 'served':
        orders = orders.filter(served=True)

    if search_query:
        orders = orders.filter(
            Q(id__icontains=search_query) |
            Q(customer__username__icontains=search_query) |
            Q(customer__first_name__icontains=search_query) |
            Q(customer__last_name__icontains=search_query)
        )
    orders = orders.order_by('created_at')

    total_orders = orders.count()
    pending_orders_count = orders.filter(served=False).count()
    served_orders_count = scope_qs(Order.objects.all(), request).filter(
        served=True, created_at=today,
    ).count()
    pending_total = scope_qs(Order.objects.all(), request).filter(
        served=True, created_at=today,
    ).aggregate(total=Sum('total_amount'))['total'] or 0
    served_total = pending_total

    return render(request, 'dashboard/cart_view.html', {
        'orders': orders,
        'total_orders': total_orders,
        'pending_orders_count': pending_orders_count,
        'served_orders_count': served_orders_count,
        'pending_total': pending_total,
        'served_total': served_total,
        'status_filter': status_filter,
        'search_query': search_query,
        'today': today,
    })


def receipt(request: HttpRequest, pk: int) -> HttpResponse:
    order = get_object_or_404(scope_qs(Order.objects.all(), request), pk=pk)
    items = OrderItem.objects.filter(order=order).select_related('product')

    subtotal = order.total_amount
    tax_rate = Decimal('0.00')
    tax_amount = subtotal * tax_rate
    total_amount = subtotal + tax_amount

    if request.method == 'POST':
        form = CashierForm(request.POST, instance=order)
        if form.is_valid():
            amount_given = form.cleaned_data['amount_given']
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
            request.session['print_receipt'] = order.id
            return redirect('receipt', pk=pk)
    else:
        initial_data = {'amount_given': total_amount} if not order.served else {}
        form = CashierForm(instance=order, initial=initial_data)

    auto_print = request.session.pop('print_receipt', None) == order.id

    return render(request, 'dashboard/receipt.html', {
        'order': order,
        'items': items,
        'form': form,
        'subtotal': subtotal,
        'tax_rate': tax_rate * 100,
        'tax_amount': tax_amount,
        'total_amount': total_amount,
        'auto_print': auto_print,
        'now': timezone.now(),
    })


@login_required(login_url='user-login')
def quick_serve(request: HttpRequest, pk: int) -> HttpResponse:
    if request.method == 'POST':
        order = get_object_or_404(scope_qs(Order.objects.all(), request), pk=pk)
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
    if request.method == 'POST':
        order_ids = request.POST.getlist('order_ids')
        if order_ids:
            qs = scope_qs(Order.objects.all(), request).filter(
                id__in=order_ids, served=False,
            )
            count = qs.update(served=True, served_at=timezone.now())
            messages.success(request, f'{count} orders marked as served.')
        else:
            messages.error(request, 'No orders selected.')
    return redirect('cart_view')


@login_required(login_url='user-login')
def receipt_print(request: HttpRequest, pk: int) -> HttpResponse:
    order = get_object_or_404(scope_qs(Order.objects.all(), request), pk=pk)
    items = OrderItem.objects.filter(order=order).select_related('product')

    subtotal = order.total_amount
    tax_rate = Decimal('0.00')
    tax_amount = subtotal * tax_rate
    total_amount = subtotal + tax_amount

    return render(request, 'dashboard/receipt_print.html', {
        'order': order,
        'items': items,
        'subtotal': subtotal,
        'tax_rate': tax_rate * 100,
        'tax_amount': tax_amount,
        'total_amount': total_amount,
        'now': timezone.now(),
        'print_mode': True,
    })


# ---------------------------------------------------------------------------
# Products — global catalog + per-pharmacy stock
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def products(request: HttpRequest) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    is_admin = _catalog_admin(request)
    base_context = get_base_context(request)

    if ws is not None:
        product_list = (
            Product.objects
            .annotate(
                ws_quantity=_stock_subquery(ws, 'quantity'),
                ws_price=_stock_subquery(ws, 'price'),
                ws_min_stock=_stock_subquery(ws, 'min_stock'),
            )
            .order_by('name')
        )
    else:
        product_list = Product.objects.order_by('name')

    invoices = scope_qs(Invoice.objects.all(), request).order_by('-timestamp')[:5]

    # Admin: add a new catalog product
    form = ProductForm()
    if request.method == 'POST' and 'product_form' in request.POST:
        if not is_admin:
            messages.error(request, 'Only workspace admins can add products to the catalog.')
            return redirect('dashboard-products')
        form = ProductForm(request.POST)
        if form.is_valid():
            with transaction.atomic():
                product = form.save()
                if ws is not None:
                    WorkspaceStock.objects.create(
                        workspace=ws, product=product, quantity=0, price=Decimal('0'),
                    )
            messages.success(request, f'{product.name} added to catalog')
            return redirect('dashboard-products')

    # Any user: update their own stock
    stock_form = ProductStockForm()
    if request.method == 'POST' and 'stock_form' in request.POST:
        if ws is None:
            messages.error(request, 'No workspace — cannot update stock.')
            return redirect('dashboard-products')
        product_id = request.POST.get('product_id')
        product = get_object_or_404(Product, id=product_id)
        stock, _ = get_or_create_workspace_stock(ws, product)
        stock_form = ProductStockForm(request.POST, instance=stock)
        if stock_form.is_valid():
            stock_form.save()
            messages.success(request, f'Stock updated for {product.name}')
            return redirect('dashboard-products')

    # Alerts
    if ws is not None:
        low_stock_names = WorkspaceStock.objects.filter(
            workspace=ws, quantity__lt=F('min_stock'), quantity__gt=0,
        ).select_related('product').values_list('product__name', flat=True)[:5]
        for name in low_stock_names:
            messages.warning(request, f'{name} is below min stock')

        now = timezone.now().date()
        Product.objects.filter(status='Active', expiration__lt=now).update(status='Expired')

        expired_count = WorkspaceStock.objects.filter(
            workspace=ws, product__status='Expired',
        ).count()

        three_months = now + relativedelta(months=3)
        three_month_to_expired = Product.objects.filter(
            expiration__lt=three_months,
            expiration__gte=now,
            status='Active',
            workspace_stocks__workspace=ws,
        ).order_by('expiration')[:5]
    else:
        expired_count = 0
        three_month_to_expired = []

    in_form = InvoiceForm()
    if request.method == 'POST' and 'invoice_form' in request.POST:
        in_form = InvoiceForm(request.POST)
        if in_form.is_valid():
            invoice = in_form.save(commit=False)
            invoice.customer = request.user
            assign_workspace(invoice, request)
            invoice.save()
            return redirect('dashboard-products')

    products_with_stock = []
    for p in product_list:
        qty = getattr(p, 'ws_quantity', None)
        price = getattr(p, 'ws_price', None)
        min_stock = getattr(p, 'ws_min_stock', None)
        products_with_stock.append({
            'product': p,
            'quantity': qty if qty is not None else 0,
            'price': price,
            'min_stock': min_stock if min_stock is not None else 5,
            'is_stocked': qty is not None,
        })

    return render(request, 'dashboard/products.html', {
        'products_with_stock': products_with_stock,
        'in_form': in_form,
        'expired_count': expired_count,
        'three_month_to_expired': three_month_to_expired,
        'invoices': invoices,
        'form': form,
        'stock_form': stock_form,
        'is_catalog_admin': is_admin,
        **base_context,
    })


@login_required(login_url='user-login')
def product_stock_update(request: HttpRequest, product_id: int) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')
    product = get_object_or_404(Product, id=product_id)
    stock, _ = get_or_create_workspace_stock(ws, product)
    if request.method == 'POST':
        form = ProductStockForm(request.POST, instance=stock)
        if form.is_valid():
            form.save()
            messages.success(request, f'Stock updated for {product.name}')
    return redirect('dashboard-products')


@login_required(login_url='user-login')
def product_detail(request: HttpRequest, pk: int) -> HttpResponse:
    return render(request, 'dashboard/products_detail.html', {})


def customers(request: HttpRequest) -> HttpResponse:
    customer_list = User.objects.filter(groups=2)
    paginator = Paginator(customer_list, 10)
    customer = paginator.get_page(request.GET.get('page'))
    base_context = get_base_context(request)
    order_count = scope_qs(Order.objects.all(), request).count()
    return render(request, 'dashboard/customers.html', {
        'customer': customer, 'order_count': order_count, **base_context,
    })


def customer_detail(request: HttpRequest, pk: int) -> HttpResponse:
    customers = get_object_or_404(User, id=pk, groups=2)
    base_context = get_base_context(request)
    order_count = scope_qs(Order.objects.all(), request).count()
    return render(request, 'dashboard/customers_detail.html', {
        'customers': customers, 'order_count': order_count, **base_context,
    })


# ---------------------------------------------------------------------------
# Admin-only catalog CRUD
# ---------------------------------------------------------------------------

class ProductUpdateView(UpdateView):
    model = Product
    form_class = UpdateForm
    template_name = 'dashboard/products_edit.html'
    success_url = reverse_lazy('dashboard-products')

    def dispatch(self, request, *args, **kwargs):
        if not _catalog_admin(request):
            messages.error(request, 'Only workspace admins can edit the catalog.')
            return redirect('dashboard-products')
        return super().dispatch(request, *args, **kwargs)

    def form_valid(self, form):
        messages.success(self.request, f'{form.instance.name} updated!')
        return super().form_valid(form)


class ProductDeleteView(DeleteView):
    model = Product
    template_name = 'dashboard/products_delete.html'
    success_url = reverse_lazy('dashboard-products')

    def dispatch(self, request, *args, **kwargs):
        if not _catalog_admin(request):
            messages.error(request, 'Only workspace admins can delete from the catalog.')
            return redirect('dashboard-products')
        return super().dispatch(request, *args, **kwargs)

    def delete(self, request, *args, **kwargs):
        messages.success(request, 'Product deleted from catalog!')
        return super().delete(request, *args, **kwargs)


@login_required(login_url='user-login')
def product_edit(request: HttpRequest, pk: int) -> HttpResponse:
    if not _catalog_admin(request):
        messages.error(request, 'Only workspace admins can edit the catalog.')
        return redirect('dashboard-products')
    item = get_object_or_404(Product, id=pk)
    if request.method == 'POST':
        form = UpdateForm(request.POST, instance=item)
        if form.is_valid():
            form.save()
            messages.success(request, f'{item.name} updated!')
            return redirect('dashboard-products')
    else:
        form = UpdateForm(instance=item)
    return render(request, 'dashboard/products_edit.html', {'form': form})


@login_required(login_url='user-login')
def product_delete(request: HttpRequest, pk: int) -> HttpResponse:
    if not _catalog_admin(request):
        messages.error(request, 'Only workspace admins can delete from the catalog.')
        return redirect('dashboard-products')
    item = get_object_or_404(Product, id=pk)
    if request.method == 'POST':
        item.delete()
        messages.success(request, 'Product deleted from catalog!')
        return redirect('dashboard-products')
    return render(request, 'dashboard/products_delete.html', {'item': item})


# ---------------------------------------------------------------------------
# Orders
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def order(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()
    current_month = timezone.now().month
    current_month_name = timezone.now().strftime('%B')

    date_filter = request.GET.get('date_filter', 'today')
    status_filter = request.GET.get('status_filter', 'all')
    search_query = request.GET.get('search', '')

    orders_queryset = scope_qs(
        Order.objects.select_related('customer').prefetch_related('orderitem_set__product'),
        request,
    )
    if date_filter == 'today':
        orders_queryset = orders_queryset.filter(created_at=today)
    elif date_filter == 'yesterday':
        orders_queryset = orders_queryset.filter(created_at=today - timedelta(days=1))
    elif date_filter == 'week':
        orders_queryset = orders_queryset.filter(created_at__gte=today - timedelta(days=today.weekday()))
    elif date_filter == 'month':
        orders_queryset = orders_queryset.filter(created_at__month=current_month)

    if status_filter == 'served':
        orders_queryset = orders_queryset.filter(served=True)
    elif status_filter == 'pending':
        orders_queryset = orders_queryset.filter(served=False)
    if search_query:
        orders_queryset = orders_queryset.filter(
            Q(id__icontains=search_query) |
            Q(customer__username__icontains=search_query) |
            Q(customer__first_name__icontains=search_query) |
            Q(customer__last_name__icontains=search_query)
        )
    orders_queryset = orders_queryset.order_by('-created_at', '-id')
    orders = Paginator(orders_queryset, 20).get_page(request.GET.get('page'))

    today_orders = scope_qs(Order.objects.all(), request).filter(created_at=today, served=True)
    today_orders_count = today_orders.count()
    today_revenue = today_orders.aggregate(total=Sum('total_amount'))['total'] or 0
    pending_orders_count = scope_qs(Order.objects.all(), request).filter(created_at=today, served=False).count()

    monthly_orders = scope_qs(Order.objects.all(), request).filter(created_at__month=current_month, served=True)
    monthly_orders_count = monthly_orders.count()
    monthly_revenue = round(monthly_orders.aggregate(total=Sum('total_amount'))['total'] or 0, 2)
    average_order_value = round(today_orders.aggregate(avg=Avg('total_amount'))['avg'] or 0, 2)

    ws = getattr(request, 'workspace', None)
    recent_sales = OrderItem.objects.filter(
        order__workspace=ws, order__created_at=today,
    ).select_related('product', 'order').order_by('-id')[:10]

    top_products = Product.objects.filter(
        items__order__created_at=today,
        items__order__workspace=ws,
    ).annotate(total_sold=Sum('items__quantity')).order_by('-total_sold')[:5]

    base_context = get_base_context(request)
    return render(request, 'dashboard/order.html', {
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
        **base_context,
    })


def order_delete(request: HttpRequest, pk: int) -> HttpResponse:
    item = get_object_or_404(scope_qs(Order.objects.all(), request), id=pk)
    if request.method == 'POST':
        item.delete()
        messages.success(request, 'Order deleted!')
        return redirect('dashboard-order')
    return render(request, 'dashboard/order_delete.html', {'item': item})


def order_edit(request: HttpRequest, pk: int) -> HttpResponse:
    item = get_object_or_404(scope_qs(Order.objects.all(), request), id=pk)
    orderitems = OrderItem.objects.filter(order=item).select_related('product')
    if request.method == 'POST':
        form = OrderUpdateForm(request.POST, instance=item)
        if form.is_valid():
            form.save()
            messages.success(request, 'Order updated!')
            return redirect('dashboard-order')
    else:
        form = OrderUpdateForm(instance=item)
    return render(request, 'dashboard/order_edit.html', {'form': form, 'items': orderitems})


# ---------------------------------------------------------------------------
# Autocomplete
# ---------------------------------------------------------------------------

class ProductAutocomplete(autocomplete.Select2QuerySetView):
    def get_queryset(self):
        ws = getattr(self.request, 'workspace', None)
        if ws is None:
            return Product.objects.none()

        qs = Product.objects.annotate(
            ws_quantity=_stock_subquery(ws, 'quantity'),
            ws_price=_stock_subquery(ws, 'price'),
        )
        if self.q:
            qs = qs.filter(
                Q(name__icontains=self.q) |
                Q(category__icontains=self.q) |
                Q(form__icontains=self.q)
            )
        return qs

    def get_result_label(self, item):
        qty = getattr(item, 'ws_quantity', None)
        if qty is None:
            return f'{item.name} — not stocked'
        return f'{item.name} — {qty} in stock'


# ---------------------------------------------------------------------------
# Invoices
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def invoiceitem(request: HttpRequest, pk: int) -> HttpResponse:
    invoice = get_object_or_404(scope_qs(Invoice.objects.all(), request), id=pk)
    item = InvoiceItem.objects.filter(invoice=invoice).select_related('product')
    item_count = item.count()

    cost_aggregate = item.aggregate(
        total_cost=Sum(F('quantity') * F('cost_price')),
        total_sell=Sum(F('quantity') * F('selling_price')),
    )
    ord_ = cost_aggregate['total_cost'] or 0
    sel = cost_aggregate['total_sell'] or 0
    profit = sel - ord_

    if request.method == 'POST':
        form = InvoiceitemForm(request.POST)
        if form.is_valid():
            with transaction.atomic():
                invoiceitem = form.save(commit=False)
                invoiceitem.invoice = invoice
                invoiceitem.save()
                stock, _ = get_or_create_workspace_stock(
                    request.workspace, invoiceitem.product,
                )
                stock.quantity += invoiceitem.quantity
                if invoiceitem.selling_price:
                    stock.price = invoiceitem.selling_price
                if invoiceitem.expiry:
                    invoiceitem.product.new_expiration = invoiceitem.expiry
                stock.save()
                invoiceitem.product.save()
            messages.success(request, 'Invoice item added successfully!')
            return HttpResponseRedirect(request.META.get('HTTP_REFERER'))
    else:
        form = InvoiceitemForm()

    profit_percent = (profit / ord_ * 100).__ceil__() if ord_ > 0 else 0

    return render(request, 'dashboard/invoice.html', {
        'form': form,
        'invoice': invoice,
        'item': item,
        'item_count': item_count,
        'ord': ord_,
        'sel': sel,
        'profit': profit,
        'profit_percent': profit_percent,
    })


# ---------------------------------------------------------------------------
# Cart operations
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def add_to_cart(request, product_id):
    key = f'cart_add_{request.user.id}_{product_id}'
    if cache.get(key):
        if request.headers.get('x-requested-with') == 'XMLHttpRequest':
            return JsonResponse(
                {'success': False, 'error': 'Please wait before adding this item again'},
                status=429,
            )
        messages.error(request, 'Please wait before adding this item again')
        return redirect('pos')
    cache.set(key, True, 2)

    cart = Cart(request)
    product = get_object_or_404(Product, id=product_id)
    ws = getattr(request, 'workspace', None)
    stock = get_workspace_stock(ws, product)
    if product.status == 'Expired':
        messages.error(request, f'{product.name} is expired and cannot be sold.')
        return redirect('pos')
    if stock is None:
        messages.error(request, f'{product.name} is not stocked at this pharmacy.')
        return redirect('pos')
    if stock.quantity <= 0:
        messages.error(request, f'{product.name} is out of stock.')
        return redirect('pos')

    if str(product.id) in cart.cart:
        cart.add(product, quantity=1, update_quantity=True)
    else:
        cart.add(product, quantity=1, update_quantity=False)

    if request.headers.get('x-requested-with') == 'XMLHttpRequest':
        try:
            total = float(cart.get_total_cost())
        except Exception:
            total = 0.0
        return JsonResponse({
            'success': True,
            'message': 'Product added to cart',
            'cart_count': len(cart),
            'cart_total': total,
        })
    messages.success(request, 'Product added to cart')
    return redirect('pos')


@login_required(login_url='user-login')
def remove_from_cart(request: HttpRequest, product_id: int) -> HttpResponse:
    if request.method == 'POST':
        cart = Cart(request)
        product = get_object_or_404(Product, id=product_id)
        cart.remove(product)
        messages.success(request, 'Item removed')
        return redirect('pos')
    return JsonResponse({'error': 'Invalid request method'}, status=400)


@login_required(login_url='user-login')
def update_cart_quantity(request: HttpRequest, product_id: int) -> HttpResponse:
    if request.method == 'POST':
        cart = Cart(request)
        product = get_object_or_404(Product, id=product_id)
        ws = getattr(request, 'workspace', None)
        stock = get_workspace_stock(ws, product)
        max_available = stock.quantity if stock else 0
        try:
            quantity = int(request.POST.get('quantity'))
            if quantity > max_available:
                messages.error(request, f'Cannot exceed available stock ({max_available})')
            elif quantity < 1:
                messages.error(request, 'Quantity must be at least 1')
            else:
                cart.update(product, quantity)
                messages.success(request, 'Quantity updated')
        except (ValueError, TypeError):
            messages.error(request, 'Invalid quantity')
        return redirect('pos')
    return JsonResponse({'error': 'Invalid request method'}, status=400)


# ---------------------------------------------------------------------------
# Financial report
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def financial_report(request: HttpRequest) -> HttpResponse:
    today = timezone.now().date()
    current_month = timezone.now().month
    current_year = timezone.now().year

    start_date = request.GET.get('start_date', (today - timedelta(days=30)).isoformat())
    end_date = request.GET.get('end_date', today.isoformat())
    try:
        start_date = datetime.strptime(start_date, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_date, '%Y-%m-%d').date()
    except ValueError:
        start_date = today - timedelta(days=30)
        end_date = today

    ws = getattr(request, 'workspace', None)
    scoped_orders = scope_qs(Order.objects.all(), request)
    scoped_stock = (
        WorkspaceStock.objects.filter(workspace=ws)
        if ws else WorkspaceStock.objects.none()
    )

    daily_revenue = scoped_orders.filter(
        created_at__range=[start_date, end_date], served=True,
    ).values('created_at').annotate(
        total_revenue=Sum('total_amount'), order_count=Count('id'),
    ).order_by('created_at')

    current_month_revenue = scoped_orders.filter(
        created_at__year=current_year, created_at__month=current_month, served=True,
    ).aggregate(total=Sum('total_amount'))['total'] or 0

    last_month = current_month - 1 if current_month > 1 else 12
    last_month_year = current_year if current_month > 1 else current_year - 1
    last_month_revenue = scoped_orders.filter(
        created_at__year=last_month_year, created_at__month=last_month, served=True,
    ).aggregate(total=Sum('total_amount'))['total'] or 0

    revenue_growth = (
        (current_month_revenue - last_month_revenue) / last_month_revenue * 100
    ) if last_month_revenue > 0 else 100

    top_selling_products = Product.objects.annotate(
        total_sold=Coalesce(Sum('items__quantity', output_field=IntegerField()),
                            Value(0, output_field=IntegerField())),
        total_revenue=Coalesce(
            Sum('items__price', output_field=DecimalField(max_digits=10, decimal_places=2)),
            Value(0, output_field=DecimalField(max_digits=10, decimal_places=2)),
        ),
    ).filter(
        items__order__workspace=ws,
        total_sold__gt=0,
    ).order_by('-total_sold')[:10]

    low_stock_products = scoped_stock.filter(
        quantity__lt=F('min_stock'), quantity__gt=0, product__status='Active',
    ).select_related('product').order_by('quantity')[:10]

    expired_products = scoped_stock.filter(product__expiration__lt=today, product__status='Active').count()
    expiring_soon = scoped_stock.filter(
        product__expiration__range=[today, today + timedelta(days=90)],
        product__status='Active',
    ).select_related('product').order_by('product__expiration')[:10]

    category_performance = scoped_stock.values('product__category').annotate(
        total_products=Count('id'),
        total_quantity=Sum('quantity'),
        total_value=Sum(
            F('price') * F('quantity'),
            output_field=DecimalField(max_digits=12, decimal_places=2),
        ),
    ).order_by('-total_value')

    last_30_days = today - timedelta(days=30)
    recent_orders = scoped_orders.filter(created_at__range=[last_30_days, today], served=True)

    day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    weekly_sales = {}
    for o in recent_orders:
        day_name = day_names[o.created_at.weekday()]
        weekly_sales.setdefault(day_name, {'sales': 0, 'orders': 0})
        weekly_sales[day_name]['sales'] += float(o.total_amount or 0)
        weekly_sales[day_name]['orders'] += 1
    weekly_sales_data = [
        {'day': d, 'sales': weekly_sales.get(d, {}).get('sales', 0),
         'orders': weekly_sales.get(d, {}).get('orders', 0)}
        for d in day_names
    ]

    top_customers = User.objects.filter(
        order__in=scoped_orders.filter(created_at__range=[start_date, end_date], served=True),
    ).annotate(
        total_spent=Sum('order__total_amount',
                        output_field=DecimalField(max_digits=10, decimal_places=2)),
        order_count=Count('order'),
    ).filter(total_spent__isnull=False).order_by('-total_spent')[:10]

    total_inventory_value = scoped_stock.aggregate(
        total_value=Sum(F('price') * F('quantity'),
                        output_field=DecimalField(max_digits=12, decimal_places=2)),
    )['total_value'] or 0

    total_revenue_period = scoped_orders.filter(
        created_at__range=[start_date, end_date], served=True,
    ).aggregate(total=Sum('total_amount',
                          output_field=DecimalField(max_digits=10, decimal_places=2)))['total'] or 0

    total_orders_period = scoped_orders.filter(
        created_at__range=[start_date, end_date], served=True,
    ).count()

    average_order_value = total_revenue_period / total_orders_period if total_orders_period > 0 else 0

    stock_health = {
        'total_products': scoped_stock.count(),
        'low_stock': scoped_stock.filter(quantity__lt=F('min_stock'), quantity__gt=0).count(),
        'out_of_stock': scoped_stock.filter(quantity=0).count(),
        'well_stocked': scoped_stock.filter(quantity__gte=F('min_stock')).count(),
    }

    revenue_chart_data = {
        'dates': [i['created_at'].strftime('%Y-%m-%d') for i in daily_revenue],
        'revenue': [float(i['total_revenue'] or 0) for i in daily_revenue],
        'orders': [i['order_count'] for i in daily_revenue],
    }
    category_chart_data = {
        'categories': [i['product__category'] for i in category_performance],
        'values': [float(i['total_value'] or 0) for i in category_performance],
    }
    weekly_chart_data = {
        'days': [i['day'] for i in weekly_sales_data],
        'sales': [i['sales'] for i in weekly_sales_data],
    }
    stock_health_data = {
        'categories': ['Well Stocked', 'Low Stock', 'Out of Stock'],
        'values': [stock_health['well_stocked'], stock_health['low_stock'], stock_health['out_of_stock']],
    }

    return render(request, 'dashboard/financial_report.html', {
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
    })


def profile(request: HttpRequest) -> HttpResponse:
    return render(request, 'dashboard/profile.html', {'user': request.user})