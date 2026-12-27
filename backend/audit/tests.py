from unittest.mock import patch

from django.core.cache.backends.locmem import LocMemCache
from rest_framework.test import APITestCase
from rest_framework.throttling import ScopedRateThrottle

from teams.models import Team
from users.models import User
from .models import AdminAuditLog


class BudgetAuditTests(APITestCase):
    def test_admin_changes_are_logged_and_throttled(self):
        team = Team.objects.create(name='North', budget=1000)
        admin = User.objects.create_user('operator', role='admin', is_staff=True)
        self.client.force_authenticate(admin)
        url = '/api/teams/admin_adjust_budget/'
        data = {'team_id': team.pk, 'amount': 100, 'reason': 'Cup prize'}
        with patch.object(ScopedRateThrottle, 'cache', LocMemCache('budget-test', {})), \
                patch.dict(ScopedRateThrottle.THROTTLE_RATES, {'admin_action': '1/min'}):
            self.assertEqual(self.client.post(url, data).status_code, 200)
            self.assertEqual(self.client.post(url, data).status_code, 429)

        entry = AdminAuditLog.objects.get(target_team=team, action_type='BUDGET_ADJUST')
        self.assertEqual(entry.admin_user, admin)
        self.assertEqual(entry.before_value['budget'], 1000)
        self.assertEqual(entry.after_value['budget'], 1100)
        team.refresh_from_db()
        self.assertEqual(team.budget, 1100)
