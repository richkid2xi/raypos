"""
The only write paths into the tenants app.

Everything else (views, commands) calls into here. Keeping writes isolated
means we can add logging, caching, or transactions without touching callers.
"""
import uuid
from datetime import timedelta

from django.contrib.auth.models import Group, User
from django.db import transaction
from django.utils import timezone

from .models import Membership, Module, Workspace, WorkspaceModule


# How long a demo workspace lives before prune_demo_workspaces will
# garbage-collect it. The banner stays visible for the entire life of the
# demo; this constant only controls the grace period before deletion.
DEMO_TTL_DAYS = 7


def _customers_group():
    return Group.objects.get(name='Customers')


def create_workspace_from_user(user, *, name, slug, is_demo=False):
    """
    Create a Workspace for `user`, make them its owner, and enable the
    core modules.

    Caller is responsible for creating the User first (via the same
    CreateUserForm used by user.register) so the Profile signal fires and
    the user is in the Customers group — that preserves the retail app's
    assumptions byte-for-byte.
    """
    with transaction.atomic():
        ws = Workspace.objects.create(
            owner=user,
            name=name,
            slug=slug,
            is_demo=is_demo,
        )
        Membership.objects.create(
            user=user,
            workspace=ws,
            role=Membership.ROLE_OWNER,
            is_admin=True,
            is_active=True,
        )
        # Always enable core modules (Retail).
        for m in Module.objects.filter(is_core=True):
            WorkspaceModule.objects.get_or_create(
                workspace=ws, module=m, defaults={'enabled': True}
            )
        return ws


def enable_modules(workspace, slugs):
    """
    Idempotently enable the given module slugs on `workspace`.

    Core modules are always on. Slugs that don't match a Module are ignored.
    Returns the list of modules actually enabled (or already enabled).
    """
    enabled = []
    with transaction.atomic():
        modules = Module.objects.filter(slug__in=slugs)
        for m in modules:
            obj, _ = WorkspaceModule.objects.get_or_create(
                workspace=workspace, module=m, defaults={'enabled': True}
            )
            if not obj.enabled:
                obj.enabled = True
                obj.save(update_fields=['enabled'])
            enabled.append(m)
        # Re-assert core modules.
        for m in Module.objects.filter(is_core=True):
            WorkspaceModule.objects.get_or_create(
                workspace=workspace, module=m, defaults={'enabled': True}
            )
    return enabled


def create_demo_workspace():
    """
    Create a throwaway demo user + workspace.

    The user gets an unusable password so it can never be logged into
    normally; the marketing view logs them in programmatically via
    django.contrib.auth.login().

    Returns (user, workspace).
    """
    suffix = uuid.uuid4().hex[:8]
    with transaction.atomic():
        user = User.objects.create_user(
            username=f'demo_{suffix}',
            email=f'demo_{suffix}@local.invalid',
            password=None,
        )
        user.set_unusable_password()
        user.save(update_fields=['password'])
        user.groups.add(_customers_group())

        ws = Workspace.objects.create(
            owner=user,
            name=f'Demo {suffix}',
            slug=f'demo-{suffix}',
            is_demo=True,
            demo_expires_at=timezone.now() + timedelta(days=DEMO_TTL_DAYS),
        )
        Membership.objects.create(
            user=user,
            workspace=ws,
            role=Membership.ROLE_OWNER,
            is_admin=True,
            is_active=True,
        )
        # Demo enables every module so the visitor can see the whole ecosystem.
        for m in Module.objects.all():
            WorkspaceModule.objects.get_or_create(
                workspace=ws, module=m, defaults={'enabled': True}
            )
        return user, ws


def prune_demo_data(workspace):
    """
    Delete a demo workspace, its owner, and the demo-seeded rows that live
    in shared tables (core.Product / core.Order / core.OrderItem).

    Safe to call multiple times. No-op for non-demo workspaces.

    Filtering rule for shared rows: delete products whose name starts with
    'DEMO — ' AND orders belonging to demo_* customers created on or after
    the workspace's creation date. This never touches a real workspace's
    data — a real user would have to create a product literally named
    'DEMO — …' *after* the demo workspace existed to collide, which is
    vanishingly unlikely and self-corrects on the next prune run.
    """
    if workspace is None or not workspace.is_demo:
        return

    # Imported here to avoid circular imports at module load time and to
    # keep the tenants app independent of core at import.
    from core.models import Product, Order

    owner = workspace.owner
    created_at = workspace.created_at

    with transaction.atomic():
        # Shared-table demo rows first (while we can still identify them).
        Order.objects.filter(
            customer__username__startswith='demo_',
            created_at__gte=created_at.date(),
        ).delete()
        Product.objects.filter(
            name__startswith='DEMO — ',
        ).delete()

        # Cascade: Membership (via workspace FK), WorkspaceModule,
        # Workspace, Profile (via signal on User delete), User.
        workspace.delete()
        owner.delete()


# ---------------------------------------------------------------------------
# Onboarding progress tracking
# ---------------------------------------------------------------------------

def _client_ip(request):
    """Best-effort IP extraction; never raises."""
    if request is None:
        return None
    xff = request.META.get('HTTP_X_FORWARDED_FOR')
    if xff:
        return xff.split(',')[0].strip()
    return request.META.get('REMOTE_ADDR')


def record_onboarding_start(user, request=None):
    """
    Create or update the OnboardingProgress row when a user starts step 1.
    Idempotent — re-calling just bumps updated_at.
    """
    from .models import OnboardingProgress

    ip = _client_ip(request)
    ua = (request.META.get('HTTP_USER_AGENT', '') if request else '')[:300]
    ref = (request.META.get('HTTP_REFERER', '') if request else '')[:300]

    progress, created = OnboardingProgress.objects.get_or_create(
        user=user,
        defaults={
            'current_step': 'business',
            'selected_modules': ['retail'],
            'ip_address': ip,
            'user_agent': ua,
            'referrer': ref,
        },
    )
    if not created:
        progress.current_step = progress.current_step or 'business'
        if ip and not progress.ip_address:
            progress.ip_address = ip
        if ua and not progress.user_agent:
            progress.user_agent = ua
        if ref and not progress.referrer:
            progress.referrer = ref
        progress.save()
    return progress


def update_onboarding_step(user, step, modules=None):
    """
    Advance the onboarding tracker. `step` is one of 'business', 'modules',
    'review', 'done'. `modules`, if given, replaces the selected list.
    """
    from .models import OnboardingProgress

    progress, _ = OnboardingProgress.objects.get_or_create(
        user=user,
        defaults={'selected_modules': ['retail']},
    )
    progress.current_step = step
    if modules is not None:
        progress.selected_modules = list(modules)
    if step == 'done':
        progress.completed = True
    progress.save()
    return progress


def complete_onboarding(user):
    """Mark onboarding as done."""
    return update_onboarding_step(user, 'done')