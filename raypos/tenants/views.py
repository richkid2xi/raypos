from django.contrib.auth.decorators import login_required
from django.contrib import messages
from .models import Module
from django.contrib import messages
from django.db.models import Q
from django.shortcuts import render, redirect, get_object_or_404

from .models import OnboardingProgress



@login_required(login_url='user-login')
def module_list(request):
    """
    Read-only summary of modules enabled on the caller's workspace.

    The actual enable/disable UI lives in the onboarding flow at
    /onboarding/modules/ (which is idempotent and safe to re-run).
    """
    ws = getattr(request, 'workspace', None)
    if ws is None:
        return redirect('marketing:onboarding')

    modules = Module.objects.order_by('order', 'name')
    enabled_slugs = set(
        ws.modules.filter(enabled=True).values_list('module__slug', flat=True)
    )
    context = {
        'workspace': ws,
        'modules': modules,
        'enabled_slugs': enabled_slugs,
    }
    return render(request, 'tenants/module_list.html', context)




@login_required(login_url='user-login')
def onboarding_progress_list(request):
    """Admin-only: list of every onboarding (finished or abandoned)."""
    if not getattr(getattr(request.user, 'profile', None), 'is_Admin', False):
        messages.error(request, 'Only workspace admins can view signup activity.')
        return redirect('dashboard-products')

    qs = OnboardingProgress.objects.select_related('user').order_by('-updated_at')

    # Filters
    step = request.GET.get('step', '').strip()
    state = request.GET.get('state', '').strip()  # 'completed' | 'incomplete' | ''
    if step:
        qs = qs.filter(current_step=step)
    if state == 'completed':
        qs = qs.filter(completed=True)
    elif state == 'incomplete':
        qs = qs.filter(completed=False)

    rows = list(qs[:200])

    # Snapshot stats
    total = OnboardingProgress.objects.count()
    completed_count = OnboardingProgress.objects.filter(completed=True).count()
    in_progress_count = OnboardingProgress.objects.filter(completed=False).count()

    return render(request, 'tenants/onboarding_progress_list.html', {
        'rows': rows,
        'total': total,
        'completed_count': completed_count,
        'in_progress_count': in_progress_count,
        'step_choices': OnboardingProgress.STEP_CHOICES,
        'step_filter': step,
        'state_filter': state,
    })


@login_required(login_url='user-login')
def onboarding_progress_detail(request, pk):
    if not getattr(getattr(request.user, 'profile', None), 'is_Admin', False):
        messages.error(request, 'Only workspace admins can view signup activity.')
        return redirect('dashboard-products')

    progress = get_object_or_404(OnboardingProgress, pk=pk)

    if request.method == 'POST' and 'delete' in request.POST:
        username = progress.user.username
        progress.delete()
        messages.success(request, f'Deleted signup record for {username}.')
        return redirect('tenants:onboarding_progress')

    return render(request, 'tenants/onboarding_progress_detail.html', {
        'progress': progress,
    })