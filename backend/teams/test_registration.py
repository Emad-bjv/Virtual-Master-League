from secrets import token_urlsafe
from unittest.mock import patch

from django.test import override_settings
from rest_framework.test import APITestCase

from users.models import User
from .models import Team


class RegistrationTests(APITestCase):
    url = '/api/teams/admin_register_coach/'

    def setUp(self):
        self.admin = User.objects.create_superuser('league-admin', token_urlsafe())
        self.client.force_authenticate(self.admin)

    def register(self, **fields):
        return self.client.post(self.url, {'club_name': 'North', **fields}, format='json')

    @override_settings(DEBUG=True)
    def test_debug_keeps_admin_actions_private(self):
        for user in (None, User.objects.create_user('regular')):
            self.client.force_authenticate(user)
            self.assertIn(self.register().status_code, (401, 403))
            self.assertIn(self.client.post('/api/teams/live_stream/', {}).status_code, (401, 403))
            self.assertEqual(self.client.get('/api/teams/live_stream/').status_code, 200)
        self.assertFalse(Team.objects.exists())

    def test_new_coach(self):
        self.assertEqual(self.admin.role, 'admin')
        password = token_urlsafe()
        response = self.register(username='coach', password=password)
        self.assertEqual(response.status_code, 201, response.data)
        self.assertTrue(Team.objects.get().manager.check_password(password))

    def test_password_validation(self):
        for password in ('', 'short', ' ' * 12):
            self.assertEqual(self.register(username='coach', password=password).status_code, 400)
        self.assertFalse(User.objects.filter(username='coach').exists())
        self.assertFalse(Team.objects.exists())

    def test_existing_coach(self):
        original = token_urlsafe()
        coach = User.objects.create_user('coach', original)
        self.assertEqual(self.register(username='coach', password=token_urlsafe()).status_code, 400)
        self.assertEqual(self.register(username='coach').status_code, 201)
        coach.refresh_from_db()
        self.assertTrue(coach.check_password(original))
        self.assertEqual(Team.objects.get().manager, coach)

    def test_protected_accounts(self):
        User.objects.create_user('disabled', is_active=False)
        for username in ('disabled', self.admin.username):
            self.assertEqual(self.register(username=username).status_code, 400)

    def test_team_without_coach(self):
        self.assertEqual(self.register().status_code, 201)
        self.assertIsNone(Team.objects.get().manager)

    def test_seed_does_not_reset_existing_passwords(self):
        from scripts.seed.setup_official_coaches import assign_official_coaches

        team = Team.objects.create(name='North')
        with patch('scripts.seed.setup_official_coaches.OFFICIAL_COACHES',
                   [{'team_keywords': ['North'], 'username': 'coach'}]):
            assign_official_coaches()
            team.refresh_from_db()
            coach = team.manager
            self.assertFalse(coach.has_usable_password())
            coach.set_password(token_urlsafe())
            coach.save()
            saved = coach.password
            team.manager = None
            team.save()
            assign_official_coaches()
            coach.refresh_from_db()
            self.assertEqual(coach.password, saved)
            self.assertEqual(User.objects.count(), 2)

    @override_settings(DEBUG=True)
    def test_login_requires_a_real_password_even_in_debug(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/users/auth/quick/', {'role': 'admin'}).status_code, 404)
        coach = User.objects.create_user('pending')
        url = '/api/users/auth/login/'
        data = {'username': coach.username, 'password': token_urlsafe()}
        self.assertEqual(self.client.post(url, data).status_code, 401)
        coach.set_password(data['password'])
        coach.save()
        self.assertEqual(self.client.post(url, data).status_code, 200)

    def test_admin_password_validation(self):
        url = '/api/users/admins/'
        data = {'username': 'assistant-admin', 'password': 'short'}
        self.assertEqual(self.client.post(url, data).status_code, 400)
        data['password'] = token_urlsafe()
        self.assertEqual(self.client.post(url, data).status_code, 201)
        self.assertTrue(User.objects.get(username=data['username']).check_password(data['password']))

    def test_admin_serializer_passwords(self):
        from admin_api.serializers import UserSerializer

        for password in ('', 'short'):
            self.assertFalse(UserSerializer(data={'username': 'another', 'password': password}).is_valid())
        password = token_urlsafe()
        form = UserSerializer(data={'username': 'another', 'password': password})
        self.assertTrue(form.is_valid(), form.errors)
        self.assertTrue(form.save().check_password(password))
        self.assertNotIn('password', form.data)
