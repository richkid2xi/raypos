from django.db import models
from django.contrib.auth.models import User


class Module(models.Model):
    """
    Catalogue of ecosystem modules. Seeded by data migration 0002.

    `is_core=True` modules (Retail) are always enabled for every workspace
    and cannot be disabled through the onboarding UI.
    """
    slug = models.SlugField(max_length=40, unique=True)
    name = models.CharField(max_length=80)
    tagline = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    icon = models.CharField(max_length=40, blank=True, help_text="Bootstrap icon class suffix")
    icon_fa = models.CharField(max_length=40, blank=True, help_text="Font Awesome class suffix")
    is_core = models.BooleanField(default=False)
    order = models.PositiveSmallIntegerField(default=0, db_index=True)

    class Meta:
        ordering = ['order', 'name']

    def __str__(self):
        return self.name


class Workspace(models.Model):
    """
    A tenant (a pharmacy).

    `owner` is the user who created the workspace and is responsible for
    billing / deletion. Ownership is *not* the only way to belong to a
    workspace — staff are attached via Membership rows. A user may own
    more than one workspace.

    `is_demo=True` marks the sample-data sandbox created by the "Try the demo"
    CTA on the marketing site. Demo workspaces are pruned by
    `manage.py prune_demo_workspaces` after their expiry, but never locked out
    while alive — the software is free.
    """
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=80, unique=True)
    owner = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='owned_workspaces',
        db_index=True,
    )
    is_demo = models.BooleanField(default=False, db_index=True)
    demo_expires_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        suffix = ' (demo)' if self.is_demo else ''
        return f'{self.name}{suffix}'


class Membership(models.Model):
    """
    A user's membership in a workspace.

    This is the source of truth for "which pharmacy does this user belong
    to" and "what can they do there". A user may have many memberships;
    a workspace may have many members.

    `role` is the coarse-grained label. `is_admin` is a denormalised flag
    kept in sync with `role in ('owner', 'admin')` so the many places that
    check `request.membership.is_admin` stay cheap and readable.
    """
    ROLE_OWNER = 'owner'
    ROLE_ADMIN = 'admin'
    ROLE_CASHIER = 'cashier'
    ROLE_VIEWER = 'viewer'
    ROLE_CHOICES = [
        (ROLE_OWNER, 'Owner'),
        (ROLE_ADMIN, 'Admin'),
        (ROLE_CASHIER, 'Cashier'),
        (ROLE_VIEWER, 'Viewer'),
    ]
    ADMIN_ROLES = {ROLE_OWNER, ROLE_ADMIN}

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name='memberships',
        db_index=True,
    )
    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name='memberships',
        db_index=True,
    )
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default=ROLE_CASHIER)
    is_admin = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    joined_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('user', 'workspace')]
        indexes = [
            models.Index(fields=['workspace', 'is_active']),
            models.Index(fields=['user', 'is_active']),
        ]
        ordering = ['-joined_at']

    def __str__(self):
        return f'{self.user.username} · {self.workspace.slug} · {self.role}'

    def save(self, *args, **kwargs):
        # Keep is_admin in sync with role.
        self.is_admin = self.role in self.ADMIN_ROLES
        super().save(*args, **kwargs)


class WorkspaceModule(models.Model):
    """
    Join table — which modules a workspace has enabled.

    `enabled=False` is allowed (a module can be turned off without removing
    the row), but core modules always render as enabled in the UI.
    """
    workspace = models.ForeignKey(
        Workspace,
        on_delete=models.CASCADE,
        related_name='modules',
    )
    module = models.ForeignKey(
        Module,
        on_delete=models.CASCADE,
        related_name='workspace_modules',
    )
    enabled = models.BooleanField(default=True)
    enabled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = [('workspace', 'module')]
        ordering = ['module__order']

    def __str__(self):
        return f'{self.workspace.slug} → {self.module.slug}'


class OnboardingProgress(models.Model):
    """
    One row per user who starts onboarding. Tracks where they were so we can:
    - Resume them from the landing page
    - Show admins a list of abandoned onboardings
    - Debug signup funnel drop-off
    """
    STEP_CHOICES = [
        ('business', 'Business info'),
        ('modules', 'Module selection'),
        ('review', 'Review'),
        ('done', 'Complete'),
    ]
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='onboarding')
    current_step = models.CharField(max_length=20, choices=STEP_CHOICES, default='business')
    selected_modules = models.JSONField(default=list)   # slugs
    completed = models.BooleanField(default=False, db_index=True)
    started_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=300, blank=True, default='')
    referrer = models.CharField(max_length=300, blank=True, default='')

    class Meta:
        ordering = ['-updated_at']

    def __str__(self):
        return f"{self.user.username} · {self.current_step}{' (done)' if self.completed else ''}"