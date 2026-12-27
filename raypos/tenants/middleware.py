from .models import Workspace


class RequestWorkspaceMiddleware:
    """
    Attaches `request.workspace` — the Workspace owned by the logged-in user,
    or None.

    Strictly read-only. Never redirects, never writes to session, never
    raises. This keeps retail behavior byte-identical for users who never
    went through onboarding.

    Must be listed AFTER `AuthenticationMiddleware` in settings.MIDDLEWARE.
    """
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.workspace = None
        user = getattr(request, 'user', None)
        if user is not None and user.is_authenticated:
            try:
                request.workspace = user.workspace
            except Workspace.DoesNotExist:
                request.workspace = None
        return self.get_response(request)