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
    CashierForm, ExpenseForm, InvoiceForm, InvoiceitemForm,
    OrderForm, OrderUpdateForm, ProductForm, ProductStockForm, UpdateForm,
)
from .models import (
    Batch, Expense, HeldOrder, Invoice, InvoiceItem, Order, OrderItem,
    Product, WorkspaceStock,
)
from .scoping import (
    assign_workspace, get_or_create_workspace_stock, get_workspace_stock, scope_qs,
)
from .services import (
    InsufficientStock,
    allocate_batches_fefo,
    recalc_workspace_stock_quantity,
    receive_batch,
)


def _stock_subquery(ws, field):
    return Subquery(
        WorkspaceStock.objects
        .filter(workspace=ws, product=OuterRef('pk'))
        .values(field)[:1]
    )


def _soonest_batch_expiry_subquery(ws):
    return Subquery(
        Batch.objects
        .filter(workspace=ws, product=OuterRef('pk'), quantity__gt=0)
        .order_by('expiration')
        .values('expiration')[:1]
    )


def get_base_context(request):
    return {
        'product_count': Product.objects.count(),
        'customer_count': User.objects.filter(groups=2).count(),
    }


def _catalog_admin(request):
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
        products_qs = (
            Product.objects
            .annotate(
                stock_quantity=_stock_subquery(ws, 'quantity'),
                stock_price=_stock_subquery(ws, 'price'),
                soonest_expiration=_soonest_batch_expiry_subquery(ws),
            )
            .filter(status='Active')
            .only('id', 'name', 'category', 'form', 'status')
            .order_by('name')
        )
        if search_query:
            products_qs = products_qs.filter(name__icontains=search_query)
        products = list(products_qs[:30])

        three_months_later = (now + relativedelta(months=3)).date()
        about_to_expire_ids = [
            p.id for p in products
            if getattr(p, 'soonest_expiration', None)
            and p.soonest_expiration < three_months_later
        ]

    held_orders = HeldOrder.objects.filter(
        cashier=request.user, workspace=ws,
    ).order_by('-created_at')
    held_orders_count = held_orders.count()

    if request.method == 'POST':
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
                    cashier=request.user, workspace=ws,
                    cart_data=cart_data, total_amount=cart.get_total_cost(),
                )
                cart.clear()
                messages.success(request, 'Order held successfully! You can retrieve it later.')
            return redirect('pos')

        elif 'retrieve_order' in request.POST:
            order_id = request.POST.get('order_id')
            try:
                held_order = HeldOrder.objects.get(
                    id=order_id, cashier=request.user, workspace=ws,
                )
                if len(cart) > 0:
                    if held_orders.count() >= 3:
                        messages.error(request, 'Cannot retrieve order: you already have 3 held orders.')
                        return redirect('pos')
                    active_cart_data = cart.get_cart_for_serialization()
                    HeldOrder.objects.create(
                        cashier=request.user, workspace=ws,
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

        else:
            form = OrderForm(request.POST)
            if form.is_valid():
                try:
                    order = _complete_order_with_fefo(request, cart, ws, now)
                except InsufficientStock as e:
                    messages.error(request, str(e))
                    return redirect('pos')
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


def _complete_order_with_fefo(request, cart, ws, now):
    with transaction.atomic():
        order = Order.objects.create(
            workspace=ws, cashier=request.user, customer=None,
            total_amount=cart.get_total_cost(),
            created_at=now, served=True, served_at=timezone.now(),
        )

        amount_given = request.POST.get('amount_given')
        if amount_given:
            amount_given = Decimal(amount_given)
            order.amount_given = amount_given
            order.change = amount_given - order.total_amount
            order.save(update_fields=['amount_given', 'change'])

        cart_items = list(cart)
        touched_products = set()

        for item in cart_items:
            product = item['product']
            quantity = item['quantity']
            unit_price = item['stock'].price if item.get('stock') else item['price_decimal']

            allocations = allocate_batches_fefo(
                workspace=ws, product=product, quantity_needed=quantity,
            )

            order_items = []
            for batch, qty_taken in allocations:
                order_items.append(OrderItem(
                    order=order, product=product, batch=batch,
                    price=unit_price * qty_taken, quantity=qty_taken,
                ))
                batch.quantity -= qty_taken
                batch.save(update_fields=['quantity'])

            OrderItem.objects.bulk_create(order_items)
            touched_products.add(product.id)

        for product_id in touched_products:
            product = Product.objects.get(id=product_id)
            recalc_workspace_stock_quantity(ws, product)

        cart.clear()
        return order


@login_required(login_url='user-login')
def delete_held_order(request: HttpRequest, order_id: int) -> HttpResponse:
    if request.method == 'POST':
        try:
            held_order = HeldOrder.objects.get(
                id=order_id, cashier=request.user, workspace=request.workspace,
            )
            held_order.delete()
            messages.success(request, 'Held order deleted successfully!')
        except HeldOrder.DoesNotExist:
            messages.error(request, 'Order not found.')
    return redirect('pos')


@login_required
def search_products(request):
    term = request.GET.get('term', '').strip()
    ws = getattr(request, 'workspace', None)
    if ws is None:
        return JsonResponse({'data': [], 'recordsTotal': 0, 'recordsFiltered': 0})

    three_months_later = timezone.now().date() + relativedelta(months=3)

    qs = (
        Product.objects
        .annotate(
            stock_quantity=_stock_subquery(ws, 'quantity'),
            stock_price=_stock_subquery(ws, 'price'),
            soonest_expiration=_soonest_batch_expiry_subquery(ws),
        )
        .filter(status='Active')
    )
    if term:
        qs = qs.filter(
            Q(name__icontains=term) | Q(category__icontains=term) | Q(form__icontains=term)
        )
    qs = qs.order_by('name')
    total_count = qs.count()
    products = qs[:700]

    data = []
    for p in products:
        stock_quantity = p.stock_quantity
        stocked = stock_quantity is not None
        soonest = getattr(p, 'soonest_expiration', None)
        data.append({
            'id': p.id,
            'name': p.name,
            'category': p.category,
            'form': p.form,
            'price': float(p.stock_price or 0),
            'quantity': stock_quantity if stock_quantity is not None else 0,
            'stocked': stocked,
            'status': p.status,
            'expiration': soonest.strftime('%b %d, %Y') if soonest else 'N/A',
            'about_to_expire': bool(soonest and soonest < three_months_later),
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

def _group_order_items(items):
    grouped = {}
    for item in items:
        pid = item.product_id
        if pid not in grouped:
            grouped[pid] = {
                'product': item.product,
                'quantity': 0,
                'total_price': Decimal('0'),
            }
        grouped[pid]['quantity'] += item.quantity
        grouped[pid]['total_price'] += (item.price or Decimal('0'))
    return list(grouped.values())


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
            Q(cashier__username__icontains=search_query) |
            Q(cashier__first_name__icontains=search_query) |
            Q(cashier__last_name__icontains=search_query)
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
    order = get_object_or_404(
        scope_qs(Order.objects.all(), request).select_related('cashier', 'customer'), pk=pk,
    )
    items = list(OrderItem.objects.filter(order=order).select_related('product', 'batch'))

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
        'grouped_items': _group_order_items(items),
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
            qs = scope_qs(Order.objects.all(), request).filter(id__in=order_ids, served=False)
            count = qs.update(served=True, served_at=timezone.now())
            messages.success(request, f'{count} orders marked as served.')
        else:
            messages.error(request, 'No orders selected.')
    return redirect('cart_view')


@login_required(login_url='user-login')
def receipt_print(request: HttpRequest, pk: int) -> HttpResponse:
    order = get_object_or_404(
        scope_qs(Order.objects.all(), request).select_related('cashier', 'customer'), pk=pk,
    )
    items = list(OrderItem.objects.filter(order=order).select_related('product', 'batch'))

    subtotal = order.total_amount
    tax_rate = Decimal('0.00')
    tax_amount = subtotal * tax_rate
    total_amount = subtotal + tax_amount

    return render(request, 'dashboard/receipt_print.html', {
        'order': order,
        'items': items,
        'grouped_items': _group_order_items(items),
        'subtotal': subtotal,
        'tax_rate': tax_rate * 100,
        'tax_amount': tax_amount,
        'total_amount': total_amount,
        'now': timezone.now(),
        'print_mode': True,
    })


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def products(request: HttpRequest) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    is_admin = _catalog_admin(request)
    base_context = get_base_context(request)
    now = timezone.now().date()

    if ws is not None:
        product_list = (
            Product.objects
            .annotate(
                ws_quantity=_stock_subquery(ws, 'quantity'),
                ws_price=_stock_subquery(ws, 'price'),
                ws_min_stock=_stock_subquery(ws, 'min_stock'),
                soonest_expiration=_soonest_batch_expiry_subquery(ws),
            )
            .order_by('name')
        )
    else:
        product_list = Product.objects.order_by('name')

    invoices = scope_qs(Invoice.objects.all(), request).order_by('-timestamp')[:5]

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
                    WorkspaceStock.objects.get_or_create(
                        workspace=ws, product=product,
                        defaults={'quantity': 0, 'price': Decimal('0')},
                    )
            messages.success(request, f'{product.name} added to catalog')
            return redirect('dashboard-products')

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

    if ws is not None:
        low_stock_names = WorkspaceStock.objects.filter(
            workspace=ws, quantity__lt=F('min_stock'), quantity__gt=0,
        ).select_related('product').values_list('product__name', flat=True)[:5]
        for name in low_stock_names:
            messages.warning(request, f'{name} is below min stock')

        expired_count = Batch.objects.filter(
            workspace=ws, expiration__lt=now, quantity__gt=0,
        ).count()

        three_months = now + relativedelta(months=3)
        three_month_to_expired = list(
            Batch.objects
            .filter(workspace=ws, expiration__gte=now, expiration__lt=three_months, quantity__gt=0)
            .select_related('product')
            .order_by('expiration')[:10]
        )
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
    batches_json_dict = {}
    for p in product_list:
        qty = getattr(p, 'ws_quantity', None)
        price = getattr(p, 'ws_price', None)
        min_stock = getattr(p, 'ws_min_stock', None)
        soonest = getattr(p, 'soonest_expiration', None)

        batches = []
        if ws is not None:
            batches = list(
                Batch.objects
                .filter(workspace=ws, product=p, quantity__gt=0)
                .order_by('expiration')
            )
            batches_json_dict[str(p.id)] = [
                {
                    'batch_number': b.batch_number,
                    'expiration': b.expiration.strftime('%b %d, %Y'),
                    'expiration_iso': b.expiration.isoformat(),
                    'quantity': b.quantity,
                    'cost_price': float(b.cost_price) if b.cost_price is not None else None,
                }
                for b in batches
            ]

        products_with_stock.append({
            'product': p,
            'quantity': qty if qty is not None else 0,
            'price': price,
            'min_stock': min_stock if min_stock is not None else 5,
            'is_stocked': qty is not None,
            'soonest_expiration': soonest,
            'batches': batches,
            'batch_count': len(batches),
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
        'batches_json': json.dumps(batches_json_dict),
        'today_iso': now.isoformat(),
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
            messages.success(request, f'Stock settings updated for {product.name}')
    return redirect('dashboard-products')


@login_required(login_url='user-login')
def receive_batch_view(request: HttpRequest, product_id: int) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')
    product = get_object_or_404(Product, id=product_id)

    if request.method == 'POST':
        batch_number = (request.POST.get('batch_number') or '').strip()
        expiration_raw = (request.POST.get('expiration') or '').strip()
        quantity_raw = (request.POST.get('quantity') or '').strip()
        cost_raw = (request.POST.get('cost_price') or '').strip()

        errors = []
        if not batch_number:
            errors.append('Batch number is required.')
        if not expiration_raw:
            errors.append('Expiry date is required.')
        try:
            quantity = int(quantity_raw)
            if quantity <= 0:
                errors.append('Quantity must be positive.')
        except (TypeError, ValueError):
            errors.append('Quantity must be a number.')

        expiration = None
        if expiration_raw:
            try:
                expiration = datetime.strptime(expiration_raw, '%Y-%m-%d').date()
            except ValueError:
                errors.append('Expiry date must be YYYY-MM-DD.')

        cost_price = None
        if cost_raw:
            try:
                cost_price = Decimal(cost_raw)
            except Exception:
                errors.append('Cost price must be a number.')

        if errors:
            for e in errors:
                messages.error(request, e)
            return redirect('dashboard-products')

        receive_batch(
            workspace=ws, product=product, batch_number=batch_number,
            expiration=expiration, quantity=quantity, cost_price=cost_price,
        )
        messages.success(
            request, f'Received {quantity} units of {product.name} ({batch_number}).'
        )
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
# Catalog CRUD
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
        Order.objects.select_related('cashier', 'customer').prefetch_related('orderitem_set__product'),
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
            Q(cashier__username__icontains=search_query) |
            Q(cashier__first_name__icontains=search_query) |
            Q(cashier__last_name__icontains=search_query)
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
        items__order__created_at=today, items__order__workspace=ws,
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
    item = InvoiceItem.objects.filter(invoice=invoice).select_related('product', 'batch')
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

                batch_number = form.cleaned_data['batch_number'].strip()
                batch = receive_batch(
                    workspace=request.workspace,
                    product=invoiceitem.product,
                    batch_number=batch_number,
                    expiration=invoiceitem.expiry,
                    quantity=invoiceitem.quantity,
                    cost_price=invoiceitem.cost_price,
                )
                invoiceitem.batch = batch
                invoiceitem.save(update_fields=['batch'])

                if invoiceitem.selling_price:
                    stock, _ = get_or_create_workspace_stock(
                        request.workspace, invoiceitem.product,
                    )
                    stock.price = invoiceitem.selling_price
                    stock.save(update_fields=['price'])

            messages.success(request, 'Invoice item received as a new batch.')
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
# Expenses
# ---------------------------------------------------------------------------

def _expense_filter(request):
    today = timezone.now().date()
    start_raw = request.GET.get('start_date', (today - timedelta(days=30)).isoformat())
    end_raw = request.GET.get('end_date', today.isoformat())
    try:
        start_date = datetime.strptime(start_raw, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_raw, '%Y-%m-%d').date()
    except ValueError:
        start_date = today - timedelta(days=30)
        end_date = today
    if start_date > end_date:
        start_date, end_date = end_date, start_date
    category = (request.GET.get('category') or '').strip()
    return {
        'start_date': start_date,
        'end_date': end_date,
        'category': category,
    }


@login_required(login_url='user-login')
def expenses_list(request: HttpRequest) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')

    filters = _expense_filter(request)
    qs = Expense.objects.filter(workspace=ws)
    qs = qs.filter(spent_on__range=(filters['start_date'], filters['end_date']))
    if filters['category']:
        qs = qs.filter(category=filters['category'])
    qs = qs.select_related('recorded_by').order_by('-spent_on', '-id')

    total = qs.aggregate(t=Sum('amount'))['t'] or Decimal('0')
    by_category = list(
        qs.values('category')
        .annotate(total=Sum('amount'), count=Count('id'))
        .order_by('-total')
    )

    paginator = Paginator(qs, 25)
    page = paginator.get_page(request.GET.get('page'))

    today = timezone.now().date()
    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)

    return render(request, 'dashboard/expenses.html', {
        'expenses': page,
        'total': total,
        'count': qs.count(),
        'by_category': by_category,
        'category_choices': Expense._meta.get_field('category').choices,
        'filters': filters,
        'is_admin': _catalog_admin(request),
        'today': today,
        'week_start': week_start,
        'month_start': month_start,
    })


@login_required(login_url='user-login')
def expense_create(request: HttpRequest) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')
    if not _catalog_admin(request):
        messages.error(request, 'Only workspace admins can record expenses.')
        return redirect('expenses-list')

    if request.method == 'POST':
        form = ExpenseForm(request.POST)
        if form.is_valid():
            expense = form.save(commit=False)
            expense.workspace = ws
            expense.recorded_by = request.user
            expense.save()
            messages.success(
                request,
                f'Expense recorded: {expense.get_category_display()} — ¢{expense.amount}.'
            )
            return redirect('expenses-list')
    else:
        initial = {'spent_on': timezone.now().date()}
        form = ExpenseForm(initial=initial)

    return render(request, 'dashboard/expense_form.html', {
        'form': form,
        'is_edit': False,
    })


@login_required(login_url='user-login')
def expense_edit(request: HttpRequest, pk: int) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')
    if not _catalog_admin(request):
        messages.error(request, 'Only workspace admins can edit expenses.')
        return redirect('expenses-list')

    expense = get_object_or_404(Expense, id=pk, workspace=ws)

    if request.method == 'POST':
        form = ExpenseForm(request.POST, instance=expense)
        if form.is_valid():
            form.save()
            messages.success(request, 'Expense updated.')
            return redirect('expenses-list')
    else:
        form = ExpenseForm(instance=expense)

    return render(request, 'dashboard/expense_form.html', {
        'form': form,
        'is_edit': True,
        'expense': expense,
    })


@login_required(login_url='user-login')
def expense_delete(request: HttpRequest, pk: int) -> HttpResponse:
    ws = getattr(request, 'workspace', None)
    if ws is None:
        messages.error(request, 'You need a workspace first.')
        return redirect('dashboard-products')
    if not _catalog_admin(request):
        messages.error(request, 'Only workspace admins can delete expenses.')
        return redirect('expenses-list')

    expense = get_object_or_404(Expense, id=pk, workspace=ws)
    if request.method == 'POST':
        desc = f'{expense.get_category_display()} — ¢{expense.amount}'
        expense.delete()
        messages.success(request, f'Expense deleted: {desc}.')
        return redirect('expenses-list')

    return render(request, 'dashboard/expense_delete.html', {'expense': expense})


@login_required(login_url='user-login')
def expenses_export(request: HttpRequest) -> HttpResponse:
    import csv
    from django.http import HttpResponse as DjangoHttpResponse

    ws = getattr(request, 'workspace', None)
    if ws is None:
        return HttpResponse('No workspace', status=400)

    filters = _expense_filter(request)
    qs = (
        Expense.objects
        .filter(workspace=ws,
                spent_on__range=(filters['start_date'], filters['end_date']))
        .select_related('recorded_by')
        .order_by('spent_on', 'id')
    )
    if filters['category']:
        qs = qs.filter(category=filters['category'])

    response = DjangoHttpResponse(content_type='text/csv')
    response['Content-Disposition'] = (
        f'attachment; filename="expenses-{filters["start_date"]}-{filters["end_date"]}.csv"'
    )
    writer = csv.writer(response)
    writer.writerow(['Date', 'Category', 'Description', 'Amount', 'Recorded by'])
    for e in qs:
        writer.writerow([
            e.spent_on, e.get_category_display(), e.description, e.amount,
            (e.recorded_by.get_full_name() or e.recorded_by.username) if e.recorded_by else '',
        ])
    return response


# ---------------------------------------------------------------------------
# Financial report — overview (period)
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def financial_report(request: HttpRequest) -> HttpResponse:
    from .services import (
        expiry_buckets,
        expiry_loss,
        insights_for_report,
        inventory_value,
        net_summary,
        pct_change,
        previous_period,
        revenue_by_category,
        revenue_by_hour,
        slow_movers,
    )

    today = timezone.now().date()

    start_raw = request.GET.get('start_date', (today - timedelta(days=30)).isoformat())
    end_raw = request.GET.get('end_date', today.isoformat())
    try:
        start_date = datetime.strptime(start_raw, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_raw, '%Y-%m-%d').date()
    except ValueError:
        start_date = today - timedelta(days=30)
        end_date = today
    if start_date > end_date:
        start_date, end_date = end_date, start_date

    prev_start, prev_end = previous_period(start_date, end_date)

    ws = getattr(request, 'workspace', None)
    scoped_orders = scope_qs(Order.objects.all(), request)
    scoped_stock = (
        WorkspaceStock.objects.filter(workspace=ws)
        if ws else WorkspaceStock.objects.none()
    )

    if ws:
        cur = net_summary(ws, start_date, end_date)
        prev = net_summary(ws, prev_start, prev_end)
    else:
        zero = {
            'revenue': Decimal('0'), 'order_count': 0,
            'avg_order_value': Decimal('0'), 'cogs': Decimal('0'),
            'gross_profit': Decimal('0'), 'gross_margin_pct': Decimal('0'),
            'cost_coverage': Decimal('0'), 'first_costed_sale': None,
            'expenses_total': Decimal('0'), 'expenses_count': 0,
            'expenses_by_category': [],
            'net_profit': Decimal('0'), 'net_margin_pct': Decimal('0'),
            'breakeven_revenue': None,
        }
        cur = prev = zero

    growth = {
        'revenue': pct_change(cur['revenue'], prev['revenue']),
        'orders': pct_change(cur['order_count'], prev['order_count']),
        'aov': pct_change(cur['avg_order_value'], prev['avg_order_value']),
        'profit': pct_change(cur['gross_profit'], prev['gross_profit']),
        'net_profit': pct_change(cur['net_profit'], prev['net_profit']),
    }

    daily_rows = (
        scoped_orders
        .filter(created_at__range=(start_date, end_date), served=True)
        .values('created_at')
        .annotate(revenue=Sum('total_amount'), orders=Count('id'))
        .order_by('created_at')
    )
    daily = list(daily_rows)
    revenue_chart = {
        'dates': [r['created_at'].strftime('%Y-%m-%d') for r in daily],
        'revenue': [float(r['revenue'] or 0) for r in daily],
        'orders': [r['orders'] for r in daily],
    }

    day_names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
    weekday_rows = (
        scoped_orders
        .filter(created_at__range=(start_date, end_date), served=True)
        .annotate(weekday=F('created_at__week_day'))
        .values('weekday')
        .annotate(revenue=Sum('total_amount'), orders=Count('id'))
    )
    weekday_map = {1: 6, 2: 0, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5}
    by_weekday = {}
    for r in weekday_rows:
        idx = weekday_map.get(r['weekday'], -1)
        if idx >= 0:
            by_weekday[idx] = {
                'sales': float(r['revenue'] or 0),
                'orders': r['orders'],
            }
    weekly_chart = {
        'days': day_names,
        'sales': [by_weekday.get(i, {}).get('sales', 0) for i in range(7)],
        'orders': [by_weekday.get(i, {}).get('orders', 0) for i in range(7)],
    }

    hourly = revenue_by_hour(ws, start_date, end_date) if ws else {
        'hours': list(range(24)), 'revenue': [0] * 24, 'count': [0] * 24,
    }

    cat_rows = revenue_by_category(ws, start_date, end_date) if ws else []
    category_chart = {
        'categories': [r['product__category'] or 'Uncategorized' for r in cat_rows],
        'revenue': [float(r['revenue'] or 0) for r in cat_rows],
        'units': [int(r['units'] or 0) for r in cat_rows],
    }

    if ws:
        top_base = (
            Product.objects
            .filter(
                items__order__workspace=ws,
                items__order__served=True,
                items__order__created_at__range=(start_date, end_date),
            )
            .annotate(
                total_sold=Sum('items__quantity'),
                total_revenue=Sum('items__price'),
            )
        )
        top_by_units = list(top_base.filter(total_sold__gt=0).order_by('-total_sold')[:10])
        top_by_revenue = list(top_base.filter(total_revenue__gt=0).order_by('-total_revenue')[:10])
    else:
        top_by_units = []
        top_by_revenue = []

    inv_value = inventory_value(ws) if ws else {'selling': Decimal('0'), 'cost': Decimal('0')}

    low_stock = list(
        scoped_stock.filter(
            quantity__lt=F('min_stock'), quantity__gt=0, product__status='Active',
        ).select_related('product').order_by('quantity')[:20]
    )
    out_of_stock = scoped_stock.filter(quantity=0).count()

    stock_health = {
        'total_products': scoped_stock.count(),
        'low_stock': len(low_stock),
        'out_of_stock': out_of_stock,
        'well_stocked': scoped_stock.filter(quantity__gte=F('min_stock')).count(),
    }

    if ws:
        buckets = expiry_buckets(ws, today)
        expiring_soon = list(
            Batch.objects
            .filter(
                workspace=ws,
                expiration__range=(today, today + timedelta(days=90)),
                quantity__gt=0,
            )
            .select_related('product')
            .order_by('expiration')[:20]
        )
        loss = expiry_loss(ws, start_date, end_date)
    else:
        buckets = {
            'expired': {'count': 0, 'units': 0, 'cost_value': Decimal('0')},
            'next_30': {'count': 0, 'units': 0, 'cost_value': Decimal('0')},
            'next_90': {'count': 0, 'units': 0, 'cost_value': Decimal('0')},
            'later':   {'count': 0, 'units': 0, 'cost_value': Decimal('0')},
        }
        expiring_soon = []
        loss = {'count': 0, 'cost_value': Decimal('0')}

    slow = slow_movers(ws, start_date, end_date, limit=10) if ws else []

    if ws:
        top_cashiers = (
            User.objects
            .filter(
                orders_served__in=scoped_orders.filter(
                    created_at__range=(start_date, end_date), served=True,
                )
            )
            .annotate(
                total_served=Sum('orders_served__total_amount',
                                 output_field=DecimalField(max_digits=10, decimal_places=2)),
                order_count=Count('orders_served'),
            )
            .filter(total_served__isnull=False)
            .order_by('-total_served')[:10]
        )
        recent_expenses = list(
            Expense.objects
            .filter(workspace=ws, spent_on__range=(start_date, end_date))
            .select_related('recorded_by')
            .order_by('-spent_on', '-id')[:5]
        )
    else:
        top_cashiers = []
        recent_expenses = []

    week_start = today - timedelta(days=today.weekday())
    month_start = today.replace(day=1)
    year_start = today.replace(month=1, day=1)
    last_month_end = month_start - timedelta(days=1)
    last_month_start = last_month_end.replace(day=1)

    stock_health_data = {
        'categories': ['Well Stocked', 'Low Stock', 'Out of Stock'],
        'values': [stock_health['well_stocked'], stock_health['low_stock'], stock_health['out_of_stock']],
    }

    # --- Dynamic insight lines (new in step 4) ------------------------
    insights = insights_for_report(
        revenue_chart=revenue_chart,
        weekly_chart=weekly_chart,
        category_chart=category_chart,
        hourly_chart=hourly,
        cur=cur,
        prev=prev,
        growth=growth,
        order_count=cur['order_count'],
        cost_coverage=cur['cost_coverage'],
        expenses_count=cur['expenses_count'],
    )

    return render(request, 'dashboard/financial_report.html', {
        'today': today,
        'start_date': start_date,
        'end_date': end_date,
        'prev_start': prev_start,
        'prev_end': prev_end,
        'period_days': (end_date - start_date).days + 1,

        'week_start': week_start,
        'month_start': month_start,
        'year_start': year_start,
        'last_month_start': last_month_start,
        'last_month_end': last_month_end,

        'revenue': cur['revenue'],
        'order_count': cur['order_count'],
        'average_order_value': cur['avg_order_value'],
        'cogs': cur['cogs'],
        'gross_profit': cur['gross_profit'],
        'gross_margin_pct': cur['gross_margin_pct'],
        'cost_coverage': cur['cost_coverage'],
        'first_costed_sale': cur['first_costed_sale'],

        'expenses_total': cur['expenses_total'],
        'expenses_count': cur['expenses_count'],
        'expenses_by_category': cur['expenses_by_category'],
        'net_profit': cur['net_profit'],
        'net_margin_pct': cur['net_margin_pct'],
        'breakeven_revenue': cur['breakeven_revenue'],
        'recent_expenses': recent_expenses,

        'prev_revenue': prev['revenue'],
        'prev_order_count': prev['order_count'],
        'prev_aov': prev['avg_order_value'],
        'prev_gross_profit': prev['gross_profit'],
        'prev_net_profit': prev['net_profit'],
        'prev_expenses_total': prev['expenses_total'],

        'growth_revenue': growth['revenue'],
        'growth_orders': growth['orders'],
        'growth_aov': growth['aov'],
        'growth_profit': growth['profit'],
        'growth_net_profit': growth['net_profit'],

        'inventory_selling_value': inv_value['selling'],
        'inventory_cost_value': inv_value['cost'],
        'stock_health': stock_health,
        'low_stock_products': low_stock,

        'expiry_buckets': buckets,
        'expiring_soon': expiring_soon,
        'expiry_loss_count': loss['count'],
        'expiry_loss_value': loss['cost_value'],

        'top_selling_products': top_by_units,
        'top_products_by_revenue': top_by_revenue,
        'slow_movers': slow,
        'top_cashiers': top_cashiers,

        'revenue_chart_data': json.dumps(revenue_chart),
        'weekly_chart_data': json.dumps(weekly_chart),
        'hourly_chart_data': json.dumps(hourly),
        'category_chart_data': json.dumps(category_chart),
        'stock_health_data': json.dumps(stock_health_data),

        # Insight strings for the report's 3-card row + chart panel lines
        'insight_cards': insights['cards'],
        'insight_panel_lines': insights['panel_lines'],

        'active_tab': 'overview',
    })


@login_required(login_url='user-login')
def financial_report_export(request: HttpRequest) -> HttpResponse:
    import csv
    from django.http import HttpResponse as DjangoHttpResponse

    ws = getattr(request, 'workspace', None)
    if ws is None:
        return HttpResponse('No workspace', status=400)

    today = timezone.now().date()
    start_raw = request.GET.get('start_date', (today - timedelta(days=30)).isoformat())
    end_raw = request.GET.get('end_date', today.isoformat())
    try:
        start_date = datetime.strptime(start_raw, '%Y-%m-%d').date()
        end_date = datetime.strptime(end_raw, '%Y-%m-%d').date()
    except ValueError:
        start_date = today - timedelta(days=30)
        end_date = today

    section = request.GET.get('section', 'kpis')
    from .services import net_summary, expiry_loss, inventory_value
    cur = net_summary(ws, start_date, end_date)
    inv = inventory_value(ws)
    loss = expiry_loss(ws, start_date, end_date)

    response = DjangoHttpResponse(content_type='text/csv')
    response['Content-Disposition'] = (
        f'attachment; filename="raypos-report-{section}-{start_date}-{end_date}.csv"'
    )
    writer = csv.writer(response)

    if section == 'kpis':
        writer.writerow(['RayPos — Financial summary'])
        writer.writerow(['Period', f'{start_date} to {end_date}'])
        writer.writerow([])
        writer.writerow(['Metric', 'Value'])
        writer.writerow(['Revenue', cur['revenue']])
        writer.writerow(['Orders', cur['order_count']])
        writer.writerow(['Average order value', cur['avg_order_value']])
        writer.writerow(['Cost of goods sold (costed sales only)', cur['cogs']])
        writer.writerow(['Gross profit (costed sales only)', cur['gross_profit']])
        writer.writerow(['Gross margin % (costed sales only)', cur['gross_margin_pct']])
        writer.writerow(['Expenses (this period)', cur['expenses_total']])
        writer.writerow(['Net profit', cur['net_profit']])
        writer.writerow(['Net margin %', cur['net_margin_pct']])
        if cur['breakeven_revenue'] is not None:
            writer.writerow(['Break-even revenue', cur['breakeven_revenue']])
        writer.writerow(['Cost data coverage %', cur['cost_coverage'] * 100])
        writer.writerow(['Inventory value (selling)', inv['selling']])
        writer.writerow(['Inventory value (cost)', inv['cost']])
        writer.writerow(['Expiry loss (cost, this period)', loss['cost_value']])
        writer.writerow(['Expired batch count', loss['count']])

    elif section == 'products':
        writer.writerow(['Product', 'Category', 'Units sold', 'Revenue'])
        rows = (
            OrderItem.objects
            .filter(order__workspace=ws, order__served=True,
                    order__created_at__range=(start_date, end_date))
            .values('product__name', 'product__category')
            .annotate(units=Sum('quantity'), revenue=Sum('price'))
            .order_by('-revenue')
        )
        for r in rows:
            writer.writerow([r['product__name'], r['product__category'], r['units'], r['revenue']])

    elif section == 'low_stock':
        writer.writerow(['Product', 'Category', 'On hand', 'Min stock', 'Price'])
        rows = (
            WorkspaceStock.objects
            .filter(workspace=ws, quantity__lt=F('min_stock'), quantity__gt=0)
            .select_related('product').order_by('quantity')
        )
        for s in rows:
            writer.writerow([s.product.name, s.product.category, s.quantity, s.min_stock, s.price])

    elif section == 'expiry':
        writer.writerow(['Product', 'Batch', 'Expiry', 'Quantity', 'Cost price'])
        rows = (
            Batch.objects
            .filter(workspace=ws, quantity__gt=0, expiration__lte=today + timedelta(days=90))
            .select_related('product').order_by('expiration')
        )
        for b in rows:
            writer.writerow([b.product.name, b.batch_number, b.expiration, b.quantity, b.cost_price or ''])

    elif section == 'cashiers':
        writer.writerow(['Cashier', 'Email', 'Orders served', 'Total revenue'])
        rows = (
            User.objects
            .filter(orders_served__workspace=ws, orders_served__served=True,
                    orders_served__created_at__range=(start_date, end_date))
            .annotate(orders=Count('orders_served'), revenue=Sum('orders_served__total_amount'))
            .order_by('-revenue')
        )
        for u in rows:
            writer.writerow([u.get_full_name() or u.username, u.email, u.orders, u.revenue])

    elif section == 'expenses':
        writer.writerow(['Date', 'Category', 'Description', 'Amount'])
        rows = (
            Expense.objects
            .filter(workspace=ws, spent_on__range=(start_date, end_date))
            .order_by('spent_on', 'id')
        )
        for e in rows:
            writer.writerow([e.spent_on, e.get_category_display(), e.description, e.amount])

    elif section == 'slow':
        from .services import slow_movers
        writer.writerow(['Product', 'Category', 'On hand', 'Units sold', 'Inventory value'])
        for row in slow_movers(ws, start_date, end_date, limit=100):
            writer.writerow([
                row['product'].name, row['product'].category,
                row['quantity'], row['units_sold'], row['value'],
            ])

    return response


# ---------------------------------------------------------------------------
# Financial report — trends (month over month)
# ---------------------------------------------------------------------------

@login_required(login_url='user-login')
def financial_trends(request: HttpRequest) -> HttpResponse:
    from .services import monthly_trend

    ws = getattr(request, 'workspace', None)

    try:
        months = int(request.GET.get('months', '12'))
    except (TypeError, ValueError):
        months = 12
    if months not in (6, 12, 24):
        months = 12

    compare_year = request.GET.get('compare') in ('1', 'true', 'on', 'yes')

    if ws:
        data = monthly_trend(ws, months=months, compare_year=compare_year)
    else:
        data = {
            'rows': [],
            'totals': {
                'revenue': Decimal('0'), 'orders': 0,
                'avg_revenue': Decimal('0'), 'gross_profit': Decimal('0'),
                'expenses_total': Decimal('0'), 'net_profit': Decimal('0'),
                'avg_net_profit': Decimal('0'),
                'last_year_revenue': None, 'last_year_net_profit': None,
            },
            'chart': {
                'labels': [], 'revenue': [], 'net_profit': [],
                'expenses': [], 'projected_revenue': [],
                'last_year_revenue': None,
            },
            'months': months,
            'compare_year': compare_year,
        }

    return render(request, 'dashboard/financial_trends.html', {
        'today': timezone.now().date(),
        'rows': data['rows'],
        'totals': data['totals'],
        'months': data['months'],
        'compare_year': data['compare_year'],
        'chart_data': json.dumps(data['chart']),
        'active_tab': 'trends',
    })


@login_required(login_url='user-login')
def financial_trends_export(request: HttpRequest) -> HttpResponse:
    import csv
    from django.http import HttpResponse as DjangoHttpResponse
    from .services import monthly_trend

    ws = getattr(request, 'workspace', None)
    if ws is None:
        return HttpResponse('No workspace', status=400)

    try:
        months = int(request.GET.get('months', '12'))
    except (TypeError, ValueError):
        months = 12
    if months not in (6, 12, 24):
        months = 12

    compare_year = request.GET.get('compare') in ('1', 'true', 'on', 'yes')
    data = monthly_trend(ws, months=months, compare_year=compare_year)

    response = DjangoHttpResponse(content_type='text/csv')
    response['Content-Disposition'] = (
        f'attachment; filename="raypos-trends-{months}mo-{timezone.now().date()}.csv"'
    )
    writer = csv.writer(response)

    headers = [
        'Month', 'Revenue', 'Orders', 'Avg order value',
        'Gross profit', 'Expenses', 'Net profit', 'Net margin %',
        'MoM revenue %', 'MoM net profit %',
    ]
    if compare_year:
        headers += ['Last year revenue', 'Last year net profit']
    writer.writerow(headers)

    for r in data['rows']:
        row = [
            r['label'] + (' (to date)' if r['is_current'] else ''),
            r['revenue'],
            r['orders'],
            f'{r["aov"]:.2f}',
            r['gross_profit'],
            r['expenses_total'],
            r['net_profit'],
            f'{r["net_margin_pct"]:.2f}',
            f'{r["mom_revenue_pct"]:.2f}' if r['mom_revenue_pct'] is not None else '',
            f'{r["mom_profit_pct"]:.2f}' if r['mom_profit_pct'] is not None else '',
        ]
        if compare_year:
            row += [
                r['last_year_revenue'] if r['last_year_revenue'] is not None else '',
                r['last_year_net_profit'] if r['last_year_net_profit'] is not None else '',
            ]
        writer.writerow(row)

    t = data['totals']
    writer.writerow([])
    writer.writerow(['Total', t['revenue'], t['orders'], '', t['gross_profit'],
                     t['expenses_total'], t['net_profit'], '', '', ''])
    if compare_year:
        writer.writerow(['Last year total',
                         t['last_year_revenue'] or '', '',
                         '', '', '', t['last_year_net_profit'] or '', '', '', ''])
    return response


def profile(request: HttpRequest) -> HttpResponse:
    return render(request, 'dashboard/profile.html', {'user': request.user})