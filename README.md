# RayPOS

A Django-based Point-of-Sale (POS) and pharmacy management web application, built for a retail pharmacy/mart workflow: product and supplier inventory management, session-backed cart and POS sales with cashier payment/change, held orders, supplier invoices with stock receiving, order/receipt management, customer management, role-based users, and financial reporting with charts.

## Features

- **Point of Sale** (`/sales-point/`) — browse and search active, in-stock products; build a cart; complete a sale that records the amount given and change. Zero-tolerance cart: quantity cannot exceed available stock.
- **Cart** (`/cart/`) — session-backed cart with held orders per cashier (hold up to 3 orders, retrieve and merge). `Cart` class in `core/cart.py`; context processor injects the cart into every template (`core/context_processors.py`).
- **Product inventory** (`/products/`) — CRUD for products (Prescription / OTC / Supplement / Cosmetics / Mart categories; tablet / strip / pack / box / vial / bottle / supp forms), low-stock warnings, automatic expiry status, and about-to-expire (within 3 months) alerts.
- **Orders** (`/order/`) — order history with date/status filters, today/month revenue statistics, receipt printing.
- **Invoices / Receiving** (`/invoice/<id>/`) — supplier deliveries recorded against an invoice serial, with cost price, selling price, expiry, and quantity; receiving updates product stock, price and expiry.
- **Customers** (`/customers/`) — users in the `Customers` auth group.
- **Financial Report** (`/financial-report/`) — revenue (daily/period, month-over-month growth), category performance, top-selling products, top customers, stock health, and expiry analytics, with Chart.js dashboards.
- **Receiving tags** — autocomplete product picker powered by django-autocomplete-light (`/product-autocomplete/`).
- **Accounts** — registration assigns users to the `Customers` group; custom `Profile` and `Role` (Pharmacist / M.C.A / Cashier) models with user signals that auto-create profile records; profile update with image upload.

## Tech Stack

| Component | Version (observed) |
|---|---|
| Python | 3.12.10 |
| Django | 6.1.4 (installed metadata; project was generated with Django 5.2.7 per `settings.py` header) |
| django-autocomplete-light | 5.0.0 |
| django-crispy-forms | 2.7 |
| crispy-bootstrap4 | 2026.2 |
| crispy-bootstrap5 | 2026.9 (installed; project templates use the `bootstrap4` pack) |
| Pillow | 13.0.0 |
| python-dateutil | 4.0.0 |
| Database | SQLite (`db.sqlite3`) |

**There is no `requirements.txt` in the repository.** Recreate the environment from the versions above, or generate one locally with `pip freeze > ..\requirements.txt` from an existing working environment and commit it.

Frontend vendor assets live under `raypos/static/assets/vendor/` (Bootstrap, Chart.js, ECharts, ApexCharts, Quill, TinyMCE, Boxicons, Bootstrap Icons, Simple-DataTables, RemixIcon, php-email-form). Note that the `STATIC_ROOT` setting points at `raypos/asert/` (a quirk of the original project layout — see *Configuration*).

## Project Structure

```
raypos/                              (repository root)
├── .gitignore
└── raypos/                          (Django project)
    ├── manage.py
    ├── db.sqlite3                  (SQLite database — not tracked by git)
    ├── reset.py                    (placeholder script)
    ├── fallback.txt                (stray retrieve-order snippet)
    ├── asert/                      (STATIC_ROOT target; not tracked)
    ├── media/                      (user-uploaded profile images; not tracked)
    ├── static/                     (frontend vendor assets)
    ├── templates/                  (HTML templates)
    │   ├── partials/               (base, nav, nicebase, receiptbase, topside)
    │   ├── dashboard/              (pos, products, invoice, order, receipt, ...)
    │   └── user/                   (login, logout, register, profile, ...)
    ├── venv/                       (Python virtualenv; not tracked)
    ├── raypos/                     (Django settings package)
    │   ├── settings.py
    │   ├── urls.py
    │   ├── wsgi.py
    │   └── asgi.py
    ├── core/                       (POS / inventory app)
    │   ├── models.py               (Product, Order, OrderItem, Invoice, InvoiceItem, HeldOrder)
    │   ├── views.py                (POS, cart, products, orders, reports, invoices)
    │   ├── cart.py                 (session-backed Cart)
    │   ├── forms.py
    │   ├── urls.py
    │   ├── decorators.py
    │   ├── context_processors.py
    │   └── migrations/
    └── user/                       (accounts app)
        ├── models.py               (Role, Profile)
        ├── views.py                (register, profile, profile_update)
        ├── forms.py
        ├── signals.py              (auto-create Profile on user creation)
        └── migrations/
```

## Running Locally (Windows)

From the repository root:

```powershell
cd raypos
.\venv\Scripts\Activate.ps1
pip install "Django==6.1.4" "django-autocomplete-light==5.0.0" "django-crispy-forms==2.7" "crispy-bootstrap4==2026.2" "Pillow==13.0.0" "python-dateutil==4.9.0"
```

> If the version pins above don't resolve against your index, install the latest compatible versions of the same packages instead, or run `pip freeze > ..\requirements.txt` from an existing working environment and commit it.

Apply migrations and run the development server:

```powershell
python manage.py migrate
python manage.py runserver
```

Then open `http://127.0.0.1:8000/`. Login redirects to `/sales-point/` (the POS).

To create an administrator:

```powershell
python manage.py createsuperuser
```

Admin is available at `http://127.0.0.1:8000/admin/`.

## Configuration

All settings live in `raypos/raypos/settings.py`:

| Setting | Value |
|---|---|
| `SECRET_KEY` | **Hardcoded insecure key** (committed to this repo — rotate before production use) |
| `DEBUG` | `True` |
| `ALLOWED_HOSTS` | `[]` (localhost only in development) |
| Database | SQLite at `raypos/db.sqlite3` |
| `TIME_ZONE` / `LANGUAGE_CODE` | `UTC` / `en-us` (`USE_TZ = True`) |
| `STATIC_URL` / `STATIC_ROOT` | `static/` / `raypos/asert/` |
| `MEDIA_URL` / `MEDIA_ROOT` | `/media/` / `raypos/media/` |
| `CRISPY_TEMPLATE_PACK` | `bootstrap4` |
| `SESSION_COOKIE_AGE` | `86400` (1 day) |
| `CART_SESSION_ID` | `cart` |

The database file (`db.sqlite3`), `venv/`, `media/`, and `asert/` are excluded from git via `.gitignore`. Run `python manage.py migrate` on a fresh clone to create the database.

> **Security warning:** this repository contains a hardcoded `SECRET_KEY`, `DEBUG = True`, and `ALLOWED_HOSTS = []` in `raypos/raypos/settings.py`. Before deploying RayPOS anywhere beyond a trusted local network, move the secret key into an environment variable, set `DEBUG = False`, and configure `ALLOWED_HOSTS` properly.

## URL Map

| URL | View | Purpose |
|---|---|---|
| `/` | `LoginView` | Login (redirects authenticated users to the POS) |
| `/register/` | `user.register` | Account registration → `Customers` group |
| `/logout/` | `LogoutView` | Logout |
| `/profile/`, `/profile/update/` | `user.profile`, `user.profile_update` | View / edit profile |
| `/admin/` | Django admin | Administration |
| `/sales-point/` | `core.pos` | Point of sale |
| `/cart/` | `core.pdf` | Order list (served/pending), quick & bulk serve |
| `/add-to-cart/<id>/`, `/remove_from_cart/<id>/`, `/update_cart_quantity/<id>/`, `/clear-cart/` | cart views | Cart operations (remove/update are POST; add supports AJAX JSON) |
| `/products/` | `core.products` | Product inventory, alerts, invoice creation |
| `/products/edit/<id>/`, `/products/delete/<id>/`, `/products/detail/<id>/` | product CRUD | Edit/delete/detail |
| `/invoice/<id>/` | `core.invoiceitem` | Receive stock against an invoice |
| `/order/` | `core.order` | Order history and statistics |
| `/order/edit/<id>/`, `/order/delete/<id>/` | order CRUD | Edit/delete |
| `/customers/`, `/customers/detial/<id>/` | `core.customers`, `core.customer_detail` | Customer list/detail |
| `/receipt/<id>/`, `/receipt-print/<id>/` | `core.receipt`, `core.receipt_print` | Print receipts |
| `/financial-report/` | `core.financial_report` | Revenue, category, customer analytics |
| `/search/` | `core.search_products` | JSON product search |
| `/product-autocomplete/` | dal `Select2QuerySetView` | Autocomplete endpoint |
| `/delete-held-order/<id>/` | `core.delete_held_order` | Delete a held order |

## Data Model

`core/models.py`:

- **Product** — `name`, `supplier`, `Batch`, `quantity`, `min_stock` (default 5), `new_quantity`, `category` (Prescription/OTC/Supplement/Cosmetics/Mart), `form` (tablet/strip/pack/box/vial/bottle/supp), `price` (Decimal), `status` (Active/Expired), `expiration`, `new_expiration`. `total_price` property = `quantity × price`.
- **Order** — `customer` (FK to `User`), `total_amount`, `created_at`, `served`, `amount_given`, `change`.
- **OrderItem** — `order` (FK), `product` (FK), `price`, `quantity`.
- **Invoice** — `customer` (FK), `serial`, `timestamp`, `products` (M2M through `InvoiceItem`).
- **InvoiceItem** — `invoice` (FK), `product` (FK), `quantity`, `expiry`, `cost_price`, `selling_price`; `gross_item`, `net_sales`, `profit`, and `profit_margin` properties.
- **HeldOrder** — `cart_data` (JSONField snapshot of a held cart), `customer` (FK), `created_at`, `total_amount`.

`user/models.py`:

- **Role** — `title` (Pharmacist / M.C.A / Cashier).
- **Profile** — `customer` (One-to-One to `User`), `full_name`, `role` (FK, nullable), `is_Admin`, `address`, `phone`, `image` (default `default.png`).
- Auth groups seeded in the original database: `Admin` (id 1) and `Customers` (id 2). The `customers` views and `get_base_context()` filter on group id `2` directly.

## Architecture & Key Flows

- **Cart** (`core/cart.py`): the cart is a plain dict stored in the Django session under the key `cart` (`product_id -> {quantity, price (str), name}`), so it survives across requests without a database table. `Cart.__iter__` re-hydrates live `Product` objects and computes line totals; `get_cart_for_serialization()` produces the JSON-safe snapshot persisted into `HeldOrder.cart_data`.
- **POS completion** (`core.views.pos`): on checkout, an `Order` and its `OrderItem`s are created inside `transaction.atomic()`, product quantities are decremented in bulk, the cart is cleared, and `(amount_given − total_amount)` is recorded as `change`.
- **Held orders** (`core.views.pos`): a cashier can hold their cart (`HeldOrder`, max 3 per user) and later retrieve it — retrieval restores items that are still in stock and not expired, auto-holds the active cart first if one is in progress, and deletes the held record.
- **Receiving** (`core.views.invoiceitem`): adding an `InvoiceItem` increases the product's stock, copies the selling price onto the product, and records the new expiry — this is how stock enters the system (invoices are created from the Products page with just a serial number).
- **Expiry handling**: the Products view bulk-flips products whose `expiration` has passed to `status = "Expired"`, so they disappear from the POS and search.
- **Financial report** (`core.views.financial_report`): aggregates served orders and inventory, and passes pre-computed JSON chart series (`revenue_chart_data`, `category_chart_data`, `weekly_chart_data`, `stock_health_data`) into the template.
- **Profiles** (`user/signals.py`): a `post_save` signal on `User` auto-creates a `Profile` for every new account (`ready()` hook in `user/apps.py`).

## Known Issues / Caveats

These are inherited from the original codebase and were noted during a technical audit:

- `SECRET_KEY` is hardcoded (insecure development key) and `DEBUG = True` — see the security warning above.
- `Order` has no `served_at` field, but `pos`, `receipt`, `quick_serve`, and `bulk_serve` assign `order.served_at` (and `bulk_serve` passes it to `QuerySet.update()`, which will raise `FieldError`). Add the field + migration, or remove those assignments.
- `core.models.Order` / views reference a `dashboard-index` URL name (`auth_users` decorator) that is not defined in any URLconf — logged-in users hitting those views may get a `NoReverseMatch`.
- `ProductAutocomplete` is defined twice (`core/urls.py` and `core/views.py`).
- `core.pdf` (the `/cart/` order list) is not protected by `@login_required`.
- `allowed_users` uses a mutable default argument (`allowed_roles=[]`) and only compares against the user's first group.
- `get_base_context()` hardcodes the `Customers` group as id `2`.
- The URL `/customers/detial/<id>/` contains a typo ("detial").
- No `requirements.txt` is tracked (see *Tech Stack*).
- Duplicate variable assignment exists in `CashierForm` (`amount_given` declared twice).
- Tax is hardcoded to `Decimal('0.00')` in receipt views.
- `publishedAt`-style tokenization is not applicable here — there is no test suite: `core/tests.py` and `user/tests.py` are empty stubs.

## Contributing

RayPOS was originally developed for a specific pharmacy/mart, but contributions are welcome:

1. Fork the repository and create a branch: `git checkout -b feature/my-change`
2. Set up the environment (see *Running Locally*) and run `python manage.py migrate`
3. Make your change, then verify it works: `python manage.py check`
4. Open a pull request describing the change

## License

No license file is included in this repository. All rights reserved to the original authors unless stated otherwise.
