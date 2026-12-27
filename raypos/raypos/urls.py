"""
URL configuration for raypos project.
"""
from django.contrib import admin
from django.urls import path, include
from django.contrib.auth import views as auth_views
from user import views as user_views
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path('admin/', admin.site.urls),

    # Marketing site at the root — must come first so `/` resolves to
    # the landing page, not the LoginView.
    path('', include('marketing.urls')),

    # Tenants app — the /modules/... routes (module catalogue, onboarding
    # progress tracking). Mounted before core so nothing in core can
    # shadow them.
    path('modules/', include('tenants.urls')),

    # Retail app — every existing URL name and path preserved.
    path('', include('core.urls')),

    # Registration endpoint.
    path('register/', user_views.register, name='user-register'),

    # Login moved to /login/ — the URL *name* `'user-login'` is
    # unchanged so every {% url 'user-login' %} and LOGIN_URL setting
    # continues to resolve.
    path('login/', auth_views.LoginView.as_view(
        template_name='user/login.html'), name='user-login'),

    path('profile/', user_views.profile, name='user-profile'),
    path('profile/update/', user_views.profile_update,
         name='user-profile-update'),
    path('logout/', auth_views.LogoutView.as_view(template_name='user/logout.html'),
         name='user-logout'),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL,
                          document_root=settings.MEDIA_ROOT)