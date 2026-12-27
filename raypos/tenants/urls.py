from django.urls import path
from . import views

app_name = 'tenants'

urlpatterns = [
    path('', views.module_list, name='module_list'),
    path('onboarding-progress/', views.onboarding_progress_list, name='onboarding_progress'),
    path('onboarding-progress/<int:pk>/', views.onboarding_progress_detail, name='onboarding_progress_detail'),
]