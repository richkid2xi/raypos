from django.contrib.auth.models import User
from django.test import TestCase, RequestFactory
from django.contrib.sessions.middleware import SessionMiddleware
from django.contrib.auth.middleware import AuthenticationMiddleware
from django.contrib.auth.models import AnonymousUser

from .middleware import RequestWorkspaceMiddleware
from .models import Membership, Workspace
from .services import create_workspace_from_user


class MembershipModelTests(TestCase):
    def test_user_can_own_multiple_workspaces(self):
        user = User.objects.create_user(username='multi', password='pw')
        ws1 = Workspace.objects.create(name='A', slug='a', owner=user)
        ws2 = Workspace.objects.create(name='B', slug='b', owner=user)
        self.assertEqual(user.owned_workspaces.count(), 2)
        self.assertEqual(set(user.owned_workspaces.values_list('id', flat=True)),
                         {ws1.id, ws2.id})

    def test_workspace_can_have_multiple_members(self):
        owner = User.objects.create_user(username='owner', password='pw')
        cashier = User.objects.create_user(username='cashier', password='pw')
        ws = Workspace.objects.create(name='Shop', slug='shop', owner=owner)
        Membership.objects.create(user=owner, workspace=ws, role=Membership.ROLE_OWNER)
        Membership.objects.create(user=cashier, workspace=ws, role=Membership.ROLE_CASHIER)
        self.assertEqual(ws.memberships.count(), 2)

    def test_is_admin_synced_with_role(self):
        user = User.objects.create_user(username='u', password='pw')
        ws = Workspace.objects.create(name='S', slug='s', owner=user)
        owner_m = Membership.objects.create(user=user, workspace=ws, role=Membership.ROLE_OWNER)
        self.assertTrue(owner_m.is_admin)
        cashier = User.objects.create_user(username='c', password='pw')
        c_m = Membership.objects.create(user=cashier, workspace=ws, role=Membership.ROLE_CASHIER)
        self.assertFalse(c_m.is_admin)
        # Promote
        c_m.role = Membership.ROLE_ADMIN
        c_m.save()
        c_m.refresh_from_db()
        self.assertTrue(c_m.is_admin)


class WorkspaceMiddlewareTests(TestCase):
    def _make_request(self, user, session_data=None):
        rf = RequestFactory()
        request = rf.get('/')
        SessionMiddleware(lambda r: None).process_request(request)
        request.session.save()
        if session_data:
            for k, v in session_data.items():
                request.session[k] = v
            request.session.save()
        AuthenticationMiddleware(lambda r: None).process_request(request)
        request.user = user
        return request

    def test_single_membership_resolves_without_session(self):
        user = User.objects.create_user(username='solo', password='pw')
        ws = Workspace.objects.create(name='Solo', slug='solo', owner=user)
        Membership.objects.create(user=user, workspace=ws, role=Membership.ROLE_OWNER)

        request = self._make_request(user)
        RequestWorkspaceMiddleware(lambda r: None)(request)

        self.assertEqual(request.workspace, ws)
        self.assertEqual(request.membership.workspace, ws)

    def test_session_selects_among_multiple_memberships(self):
        user = User.objects.create_user(username='two', password='pw')
        ws1 = Workspace.objects.create(name='One', slug='one', owner=user)
        ws2 = Workspace.objects.create(name='Two', slug='two', owner=user)
        Membership.objects.create(user=user, workspace=ws1, role=Membership.ROLE_OWNER)
        Membership.objects.create(user=user, workspace=ws2, role=Membership.ROLE_ADMIN)

        request = self._make_request(user, {'workspace_id': ws2.id})
        RequestWorkspaceMiddleware(lambda r: None)(request)

        self.assertEqual(request.workspace, ws2)
        self.assertEqual(request.membership.workspace, ws2)

    def test_stale_session_is_cleared_and_falls_back(self):
        user = User.objects.create_user(username='stale', password='pw')
        ws = Workspace.objects.create(name='Real', slug='real', owner=user)
        Membership.objects.create(user=user, workspace=ws, role=Membership.ROLE_OWNER)

        request = self._make_request(user, {'workspace_id': 999999})
        RequestWorkspaceMiddleware(lambda r: None)(request)

        self.assertEqual(request.workspace, ws)
        self.assertNotIn('workspace_id', request.session)

    def test_no_membership_leaves_workspace_none(self):
        user = User.objects.create_user(username='nomem', password='pw')
        request = self._make_request(user)
        RequestWorkspaceMiddleware(lambda r: None)(request)
        self.assertIsNone(request.workspace)
        self.assertIsNone(request.membership)

    def test_anonymous_user_leaves_workspace_none(self):
        request = self._make_request(AnonymousUser())
        RequestWorkspaceMiddleware(lambda r: None)(request)
        self.assertIsNone(request.workspace)
        self.assertIsNone(request.membership)