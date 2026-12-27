"""
Central tenant-scoping helper. Every queryset in core/views.py that touches
per-workspace data goes through this, so the rule is applied uniformly.

Rule:
  - If request.workspace exists → filter by it.
  - If request.workspace is None → filter by workspace__isnull=True,
    which returns only pre-backfill orphan rows (legacy data).

This preserves the retail app's behavior for legacy users while enforcing
strict isolation for onboarded pharmacies.
"""

def scope_qs(qs, request, field='workspace'):
    """
    Filter a queryset to the caller's workspace.

    `qs` is the base queryset (e.g. Product.objects.all()).
    `request` is the current HttpRequest.
    `field` is the FK name on the model — defaults to 'workspace'.

    Returns the filtered queryset.
    """
    ws = getattr(request, 'workspace', None)
    if ws is None:
        return qs.filter(**{f'{field}__isnull': True})
    return qs.filter(**{field: ws})


def scope_get(qs, request, **lookups):
    """
    Like scope_qs, but for .get() / get_object_or_404 calls.

    Usage:
        product = get_object_or_404(
            scope_qs(Product.objects.all(), request),
            pk=pk,
        )
    """
    return scope_qs(qs, request)


def assign_workspace(obj, request):
    """
    Attach the caller's workspace to an unsaved instance before save().

    Usage:
        obj = form.save(commit=False)
        assign_workspace(obj, request)
        obj.save()
    """
    ws = getattr(request, 'workspace', None)
    if ws is not None and hasattr(obj, 'workspace'):
        obj.workspace = ws
    return obj


def get_workspace_stock(workspace, product):
    """
    Return the WorkspaceStock row for (workspace, product), or None if
    the workspace has not stocked this product yet.
    """
    from .models import WorkspaceStock
    if workspace is None or product is None:
        return None
    return WorkspaceStock.objects.filter(
        workspace=workspace, product=product,
    ).first()


def get_or_create_workspace_stock(workspace, product, **defaults):
    """
    Return (stock, created) for (workspace, product). Creates an empty
    WorkspaceStock row if missing, with optional defaults.
    """
    from .models import WorkspaceStock
    return WorkspaceStock.objects.get_or_create(
        workspace=workspace, product=product,
        defaults=defaults,
    )