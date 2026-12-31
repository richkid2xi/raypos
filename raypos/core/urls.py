from django.urls import path
from . import views
from .views import ProductAutocomplete


urlpatterns = [
    path('product-autocomplete/', ProductAutocomplete.as_view(), name='product-autocomplete'),
    path('remove_from_cart/<int:product_id>/', views.remove_from_cart, name='remove_from_cart'),
    path('update_cart_quantity/<int:product_id>/', views.update_cart_quantity, name='update_cart_quantity'),
    path('sales-point/', views.pos, name='pos'),
    path('clear-cart/', views.clear_cart, name='clear_cart'),
    path('products/', views.products, name='dashboard-products'),
    path('invoice/<int:pk>/', views.invoiceitem, name='invoice'),
    path('products/delete/<int:pk>/', views.product_delete, name='dashboard-products-delete'),
    path('order/delete/<int:pk>/', views.order_delete, name='order-delete'),
    path('products/detail/<int:pk>/', views.product_detail, name='dashboard-products-detail'),
    path('products/edit/<int:pk>/', views.product_edit, name='dashboard-products-edit'),
    path('products/stock/<int:product_id>/', views.product_stock_update, name='product_stock_update'),
    path('products/receive-batch/<int:product_id>/', views.receive_batch_view, name='receive_batch'),
    path('order/edit/<int:pk>/', views.order_edit, name='order-edit'),
    path('customers/', views.customers, name='dashboard-customers'),
    path('customers/detial/<int:pk>/', views.customer_detail, name='dashboard-customer-detail'),
    path('order/', views.order, name='dashboard-order'),
    path('cart/', views.pdf, name='cart_view'),
    path('add-to-cart/<int:product_id>/', views.add_to_cart, name='add_to_cart'),
    path('profile/', views.profile, name='profile'),
    path('receipt/<int:pk>/', views.receipt, name='receipt'),
    path('quick-serve/<int:pk>/', views.quick_serve, name='quick_serve'),
    path('bulk-serve/', views.bulk_serve, name='bulk_serve'),
    path('receipt-print/<int:pk>/', views.receipt_print, name='receipt_print'),
    path('financial-report/', views.financial_report, name='financial-report'),
    path('financial-report/export/', views.financial_report_export, name='financial-report-export'),
    path('financial-report/trends/', views.financial_trends, name='financial-trends'),
    path('financial-report/trends/export/', views.financial_trends_export, name='financial-trends-export'),

    path('expenses/', views.expenses_list, name='expenses-list'),
    path('expenses/new/', views.expense_create, name='expense-create'),
    path('expenses/<int:pk>/edit/', views.expense_edit, name='expense-edit'),
    path('expenses/<int:pk>/delete/', views.expense_delete, name='expense-delete'),
    path('expenses/export/', views.expenses_export, name='expenses-export'),

    path('search/', views.search_products, name='search_products'),
    path('delete-held-order/<int:order_id>/', views.delete_held_order, name='delete_held_order'),
]