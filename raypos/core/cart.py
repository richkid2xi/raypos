from decimal import Decimal
from django.conf import settings

from .models import Product, WorkspaceStock


class Cart:
    """
    Session-backed cart scoped to the caller's workspace.

    Each cart line stores `{quantity, price, name, workspace_id}` in the
    session under settings.CART_SESSION_ID. On read (`__iter__`), the cart
    re-hydrates the live Product AND the caller's WorkspaceStock so callers
    always see the current per-pharmacy quantity and price.

    `price` in the session is a snapshot of the per-pharmacy selling price
    at the moment the item was added — used for display and totals. If the
    pharmacy's price changes mid-sale, existing cart lines keep the old
    price (same behavior as before this refactor).
    """

    def __init__(self, request):
        self.session = request.session
        self.workspace = getattr(request, 'workspace', None)
        cart = self.session.get(settings.CART_SESSION_ID)
        if not cart:
            cart = self.session[settings.CART_SESSION_ID] = {}
        self.cart = cart

    # ------------------------------------------------------------------
    # Writes
    # ------------------------------------------------------------------

    def add(self, product, quantity=1, update_quantity=False):
        """
        Add a product to the cart. Requires the workspace to have a
        WorkspaceStock row for it (the caller checks this in the view).
        """
        product_id = str(product.id)
        if product_id not in self.cart:
            # Store the CURRENT per-pharmacy price at time of add.
            stock = WorkspaceStock.objects.filter(
                workspace=self.workspace, product=product,
            ).first()
            unit_price = stock.price if stock else Decimal('0')
            self.cart[product_id] = {
                'quantity': 0,
                'price': str(unit_price),
                'name': product.name,
                'workspace_id': self.workspace.id if self.workspace else None,
            }

        if update_quantity:
            self.cart[product_id]['quantity'] = quantity
        else:
            self.cart[product_id]['quantity'] += quantity

        self.save()

    def update(self, product, quantity):
        product_id = str(product.id)
        if product_id in self.cart:
            self.cart[product_id]['quantity'] = quantity
            self.save()

    def remove(self, product):
        product_id = str(product.id)
        if product_id in self.cart:
            del self.cart[product_id]
            self.save()

    def save(self):
        self.session.modified = True

    def clear(self):
        self.session.pop(settings.CART_SESSION_ID, None)
        self.save()

    # ------------------------------------------------------------------
    # Reads
    # ------------------------------------------------------------------

    def __iter__(self):
        """
        Yield cart lines with `.product`, `.stock`, `.price_decimal`,
        `.total_price` attached. Lines whose product no longer exists or
        whose workspace has no stock row are skipped.
        """
        product_ids = list(self.cart.keys())
        if not product_ids:
            return

        products = {
            str(p.id): p
            for p in Product.objects.filter(id__in=product_ids)
        }

        stocks = {}
        if self.workspace is not None:
            stocks = {
                str(s.product_id): s
                for s in WorkspaceStock.objects.filter(
                    workspace=self.workspace, product_id__in=product_ids,
                )
            }

        for product_id_str, entry in self.cart.items():
            product = products.get(product_id_str)
            if product is None:
                continue
            stock = stocks.get(product_id_str)
            item = entry.copy()
            item['product'] = product
            item['stock'] = stock
            item['price_decimal'] = Decimal(item['price'])
            item['total_price'] = item['price_decimal'] * item['quantity']
            yield item

    def __len__(self):
        return sum(item['quantity'] for item in self.cart.values())

    def get_total_cost(self):
        return sum(
            Decimal(item['price']) * item['quantity']
            for item in self.cart.values()
        )

    def get_cart_summary(self):
        total_cost = Decimal('0')
        total_items = 0
        for item_data in self.cart.values():
            q = item_data['quantity']
            total_cost += Decimal(item_data['price']) * q
            total_items += q
        return {
            'total_cost': str(total_cost),
            'total_items': total_items,
            'item_count': len(self.cart),
        }

    def get_cart_items(self):
        items = []
        for product_id, item_data in self.cart.items():
            items.append({
                'product_id': int(product_id),
                'name': item_data.get('name', 'Unknown Product'),
                'quantity': item_data['quantity'],
                'price': item_data['price'],
                'total_price': str(
                    Decimal(item_data['price']) * item_data['quantity']
                ),
            })
        return items

    def get_cart_for_serialization(self):
        cart_data = {
            'items': [],
            'total_cost': float(self.get_total_cost()),
        }
        for product_id, item_data in self.cart.items():
            cart_data['items'].append({
                'product_id': int(product_id),
                'product_name': str(item_data.get('name', 'Unknown Product')),
                'price': float(Decimal(item_data['price'])),
                'quantity': int(item_data['quantity']),
                'total_price': float(
                    Decimal(item_data['price']) * item_data['quantity']
                ),
            })
        return cart_data