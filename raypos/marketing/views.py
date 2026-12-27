from django.contrib import messages
from django.contrib.auth import login, logout
from django.contrib.auth.models import Group
from django.core.management import call_command
from django.shortcuts import render, redirect
from django.views.decorators.http import require_POST

from .forms import OnboardingBusinessForm


# ---------------------------------------------------------------------------
# Public pages
# ---------------------------------------------------------------------------

def landing(request):
    modules = [
        {'slug': 'retail', 'name': 'Retail',
         'tagline': 'Point of sale, inventory, receipts — the core pharmacy workspace.',
         'icon_fa': 'fa-prescription-bottle-medical'},
        {'slug': 'lab', 'name': 'Lab',
         'tagline': 'Sample tracking, results, and clinician handoff.',
         'icon_fa': 'fa-flask'},
        {'slug': 'masscare', 'name': 'MassCare',
         'tagline': 'Campaigns, outreach, and community health programs.',
         'icon_fa': 'fa-people-group'},
        {'slug': 'neverexpire', 'name': 'Never-Expire',
         'tagline': 'FEFO rotation and automatic expiry intelligence.',
         'icon_fa': 'fa-calendar-check'},
    ]

    # Resume banner: if this session has an incomplete onboarding for a
    # logged-in or logged-out user, show the "continue where you left off"
    # banner. Uses the OnboardingProgress row, not just session — so it
    # works even after a hard refresh.
    resume = None
    try:
        from tenants.models import OnboardingProgress
        if request.user.is_authenticated:
            resume = OnboardingProgress.objects.filter(
                user=request.user, completed=False,
            ).first()
        else:
            email = request.session.get('onboarding.email')
            if email:
                resume = OnboardingProgress.objects.filter(
                    user__email__iexact=email, completed=False,
                ).order_by('-updated_at').first()
    except Exception:
        resume = None

    return render(request, 'marketing/landing.html', {
        'modules': modules,
        'resume': resume,
    })


def features(request):
    return render(request, 'marketing/features.html')


# ---------------------------------------------------------------------------
# Onboarding helpers
# ---------------------------------------------------------------------------

def _require_in_progress_workspace(request):
    """Return the workspace the visitor is mid-onboarding, or None."""
    from tenants.models import Workspace
    ws_id = request.session.get('onboarding.workspace_id')
    if not ws_id or not request.user.is_authenticated:
        return None
    try:
        return Workspace.objects.get(id=ws_id, owner=request.user)
    except Workspace.DoesNotExist:
        return None


def _module_order():
    """The ordered list of module slugs to walk through in step 2.
    Retail is auto-included (it's core and always on), so it's excluded
    from the walkthrough pages."""
    from tenants.models import Module
    return list(
        Module.objects
        .filter(is_core=False)
        .order_by('order', 'name')
        .values_list('slug', flat=True)
    )


def _next_module(slug):
    """Return the next module slug in the walkthrough, or None if last."""
    order = _module_order()
    try:
        i = order.index(slug)
    except ValueError:
        return order[0] if order else None
    if i + 1 < len(order):
        return order[i + 1]
    return None


def _prev_module(slug):
    order = _module_order()
    try:
        i = order.index(slug)
    except ValueError:
        return None
    if i > 0:
        return order[i - 1]
    return None


def _selected_modules(request, ws):
    """Current selection for onboarding — session first, then DB, then
    default to ['retail']."""
    sel = request.session.get('onboarding.modules')
    if sel is None:
        try:
            from tenants.models import OnboardingProgress
            p = OnboardingProgress.objects.filter(user=request.user).first()
            if p and p.selected_modules:
                sel = list(p.selected_modules)
            else:
                sel = ['retail']
        except Exception:
            sel = ['retail']
    if 'retail' not in sel:
        sel = ['retail'] + sel
    return sel


def _save_selected_modules(request, ws, slugs):
    """Persist the module selection to session + DB."""
    request.session['onboarding.modules'] = list(slugs)
    request.session.modified = True
    try:
        from tenants.services import update_onboarding_step
        update_onboarding_step(request.user, 'modules', modules=list(slugs))
        from tenants.services import enable_modules
        enable_modules(ws, [s for s in slugs if s != 'retail'])
    except Exception:
        pass


# ---------------------------------------------------------------------------
# Onboarding — Step 1
# ---------------------------------------------------------------------------

def onboarding_business(request):
    from tenants.services import create_workspace_from_user, record_onboarding_start

    if request.user.is_authenticated and getattr(request, 'workspace', None):
        return redirect('pos')

    if request.method == 'POST':
        form = OnboardingBusinessForm(request.POST)
        if form.is_valid():
            user = form.save()
            user.groups.add(Group.objects.get(name='Customers'))
            ws = create_workspace_from_user(
                user,
                name=form.cleaned_data['business_name'],
                slug=form.cleaned_data['slug'],
            )
            login(request, user,
                  backend='django.contrib.auth.backends.ModelBackend')
            request.session['onboarding.workspace_id'] = ws.id
            request.session['onboarding.modules'] = ['retail']
            request.session['onboarding.email'] = user.email
            record_onboarding_start(user, request)
            return redirect('marketing:onboarding_modules')
    else:
        form = OnboardingBusinessForm()
    return render(request, 'marketing/onboarding/step_business.html',
                  {'form': form, 'step': 1})


# ---------------------------------------------------------------------------
# Onboarding — Step 2: hub + per-module pages
# ---------------------------------------------------------------------------

def onboarding_modules_hub(request):
    """Redirect to the first module page."""
    ws = _require_in_progress_workspace(request)
    if ws is None:
        return redirect('marketing:onboarding')
    order = _module_order()
    if not order:
        # No non-core modules exist (shouldn't happen) → go to review.
        return redirect('marketing:onboarding_review')
    return redirect('marketing:onboarding_module_page', slug=order[0])


def onboarding_module_page(request, slug):
    """
    One page per module: illustration, feature list, Add / Skip buttons.

    POST with `add` → add to selection, advance to next module.
    POST with `skip` → remove from selection, advance to next module.
    """
    from tenants.models import Module

    ws = _require_in_progress_workspace(request)
    if ws is None:
        return redirect('marketing:onboarding')

    try:
        module = Module.objects.get(slug=slug)
    except Module.DoesNotExist:
        return redirect('marketing:onboarding_modules')

    if module.is_core:
        # Retail is auto-included, shouldn't be walked through. Redirect
        # to the first non-core module.
        order = _module_order()
        if order:
            return redirect('marketing:onboarding_module_page', slug=order[0])
        return redirect('marketing:onboarding_review')

    order = _module_order()
    current_index = order.index(slug) if slug in order else 0
    total = len(order)

    selected = _selected_modules(request, ws)

    if request.method == 'POST':
        if 'add' in request.POST:
            if slug not in selected:
                selected.append(slug)
        elif 'skip' in request.POST:
            if slug in selected:
                selected.remove(slug)
        _save_selected_modules(request, ws, selected)

        # Advance to the next module, or to review if this was the last.
        nxt = _next_module(slug)
        if nxt:
            return redirect('marketing:onboarding_module_page', slug=nxt)
        return redirect('marketing:onboarding_review')

    # GET — render the page
    next_slug = _next_module(slug)
    prev_slug = _prev_module(slug)

    return render(request, 'marketing/onboarding/step_module.html', {
        'module': module,
        'step': 2,
        'module_index': current_index + 1,
        'module_total': total,
        'is_selected': slug in selected,
        'next_slug': next_slug,
        'prev_slug': prev_slug,
        'retail_included': True,
    })


# ---------------------------------------------------------------------------
# Onboarding — Step 3: review
# ---------------------------------------------------------------------------

def onboarding_review(request):
    from tenants.models import Module

    ws = _require_in_progress_workspace(request)
    if ws is None:
        return redirect('marketing:onboarding')

    selected = _selected_modules(request, ws)

    if request.method == 'POST':
        # Finalize — persist modules, mark onboarding complete.
        _save_selected_modules(request, ws, selected)
        try:
            from tenants.services import complete_onboarding
            complete_onboarding(request.user)
        except Exception:
            pass
        request.session.pop('onboarding.workspace_id', None)
        request.session.pop('onboarding.modules', None)
        request.session.pop('onboarding.email', None)
        messages.success(request, 'Welcome to RayPos — your workspace is ready.')
        return redirect('pos')

    modules_ordered = list(
        Module.objects.filter(slug__in=selected).order_by('order', 'name')
    )
    return render(request, 'marketing/onboarding/step_review.html', {
        'workspace': ws,
        'enabled_modules': modules_ordered,
        'step': 3,
    })


# ---------------------------------------------------------------------------
# Demo sandbox — unchanged
# ---------------------------------------------------------------------------

@require_POST
def start_demo(request):
    from tenants.services import create_demo_workspace

    user, ws = create_demo_workspace()
    call_command('seed_demo_workspace', ws.slug, verbosity=0)
    login(
        request, user,
        backend='django.contrib.auth.backends.ModelBackend',
    )
    request.session['demo.user_id'] = user.id
    messages.info(
        request,
        'You are exploring a demo workspace with sample data.',
    )
    return redirect('pos')


def convert_from_demo(request):
    from tenants.services import prune_demo_data

    ws = getattr(request, 'workspace', None)
    if ws is not None and ws.is_demo:
        request.session.pop('demo.user_id', None)
        prune_demo_data(ws)
    logout(request)
    return redirect('marketing:onboarding')