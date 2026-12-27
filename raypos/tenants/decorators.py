from functools import wraps

from django.contrib.auth.decorators import login_required
from django.http import HttpResponseForbidden
from django.shortcuts import render


def requires_module(slug):
    from .models import Module

    def decorator(view_func):
        @login_required(login_url='user-login')
        @wraps(view_func)
        def wrapper(request, *args, **kwargs):
            ws = getattr(request, 'workspace', None)
            if ws is None:
                return render(request, 'tenants/no_workspace.html', status=403)
            has_it = ws.modules.filter(module__slug=slug, enabled=True).exists()
            if not has_it:
                if Module.objects.filter(slug=slug, is_core=True).exists():
                    return view_func(request, *args, **kwargs)
                return render(
                    request,
                    'tenants/module_disabled.html',
                    {'module_slug': slug},
                    status=403,
                )
            return view_func(request, *args, **kwargs)
        return wrapper
    return decorator