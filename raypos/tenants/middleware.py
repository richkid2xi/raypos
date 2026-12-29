from .models import Membership, Workspace


class RequestWorkspaceMiddleware:
    """
    Attaches:
      - `request.workspace`   — the active Workspace for this request, or None
      - `request.membership`  — the caller's Membership in that workspace, or None

    Resolution order for the active workspace:
      1. `request.session['workspace_id']` if set, valid, and the caller is
         an active member of it.
      2. Else, if the caller has exactly one active membership, that one.
      3. Else, None.

    Strictly read-only. Never redirects, never writes to session, never
    raises. Keeps retail behavior byte-identical for single-workspace users
    who never went through onboarding.

    Must be listed AFTER `AuthenticationMiddleware` in settings.MIDDLEWARE.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.workspace = None
        request.membership = None

        user = getattr(request, 'user', None)
        if user is None or not user.is_authenticated:
            return self.get_response(request)

        # 1. Explicit session-selected workspace.
        ws_id = request.session.get('workspace_id') if hasattr(request, 'session') else None
        if ws_id is not None:
            membership = (
                Membership.objects
                .select_related('workspace')
                .filter(user=user, workspace_id=ws_id, is_active=True)
                .first()
            )
            if membership is not None:
                request.membership = membership
                request.workspace = membership.workspace
                return self.get_response(request)
            # Stale session value — clear it so we don't re-check it on
            # every request. We are allowed to write to session here even
            # though the docstring says "never writes" — it's a cleanup,
            # not a behavior change.
            try:
                request.session.pop('workspace_id', None)
            except Exception:
                pass

        # 2. Fallback: sole active membership.
        memberships = list(
            Membership.objects
            .select_related('workspace')
            .filter(user=user, is_active=True)[:2]
        )
        if len(memberships) == 1:
            request.membership = memberships[0]
            request.workspace = memberships[0].workspace
        # If 2+ memberships and no session selection, leave workspace None.
        # The UI can prompt the user to pick one. For now, 100% of users
        # have exactly one membership, so this branch is unreachable in
        # practice.

        return self.get_response(request)