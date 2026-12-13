from decimal import Decimal
from django.conf import settings
from .models import Product


class Cart:
    def __init__(self, request):
        self.session = request.session
        cart = self.session.get('cart')
        if not cart:
            cart = self.session['cart'] = {}
        self.cart = cart

    def add(self, product, quantity=1, update_quantity=False):
        product_id = str(product.id)
        if product_id not in self.cart:
            # store only serializable data (no Product objects)
            self.cart[product_id] = {
                'quantity': 0,
                'price': str(product.price),
                'name': product.name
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
        self.session.pop('cart', None)
        self.save()

    def __iter__(self):
        """Iterate through cart items and attach products temporarily (not in session)."""
        product_ids = self.cart.keys()
        products = Product.objects.filter(id__in=product_ids)

        for product in products:
            item = self.cart[str(product.id)].copy()
            item['product'] = product
            item['price_decimal'] = Decimal(item['price'])
            item['total_price'] = item['price_decimal'] * item['quantity']
            yield item

    def __len__(self):
        return sum(item['quantity'] for item in self.cart.values())

    def get_total_cost(self):
        return sum(Decimal(item['price']) * item['quantity'] for item in self.cart.values())

    def get_cart_summary(self):
        """Fast summary without DB calls."""
        total_cost = Decimal('0')
        total_items = 0
        for item_data in self.cart.values():
            item_quantity = item_data['quantity']
            total_cost += Decimal(item_data['price']) * item_quantity
            total_items += item_quantity

        return {
            'total_cost': str(total_cost),
            'total_items': total_items,
            'item_count': len(self.cart)
        }

    def get_cart_items(self):
        """Quick safe read of items."""
        items = []
        for product_id, item_data in self.cart.items():
            items.append({
                'product_id': int(product_id),
                'name': item_data.get('name', 'Unknown Product'),
                'quantity': item_data['quantity'],
                'price': item_data['price'],
                'total_price': str(Decimal(item_data['price']) * item_data['quantity'])
            })
        return items

    def get_cart_for_serialization(self):
        """✅ Safe version — only JSON-safe data (no Product objects, no Decimals)."""
        cart_data = {
            'items': [],
            'total_cost': float(self.get_total_cost())
        }

        for product_id, item_data in self.cart.items():
            cart_data['items'].append({
                'product_id': int(product_id),
                'product_name': str(item_data.get('name', 'Unknown Product')),
                'price': float(Decimal(item_data['price'])),
                'quantity': int(item_data['quantity']),
                'total_price': float(Decimal(item_data['price']) * item_data['quantity'])
            })

        return cart_data
