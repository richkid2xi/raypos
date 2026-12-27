from django.urls import path
from . import views

app_name = 'marketing'

urlpatterns = [
    path('', views.landing, name='landing'),
    path('features/', views.features, name='features'),

    path('onboarding/',             views.onboarding_business,    name='onboarding'),
    path('onboarding/modules/',     views.onboarding_modules_hub, name='onboarding_modules'),
    path('onboarding/modules/<slug:slug>/', views.onboarding_module_page, name='onboarding_module_page'),
    path('onboarding/review/',      views.onboarding_review,      name='onboarding_review'),
    path('onboarding/demo/',        views.start_demo,             name='start_demo'),
    path('onboarding/convert/',     views.convert_from_demo,      name='convert_from_demo'),
]