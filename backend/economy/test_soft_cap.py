from decimal import Decimal

from django.test import TestCase
from django.utils import timezone

from teams.models import Team
from .formulas import SOFT_CAP_DECAY, WEEKLY_SOFT_CAP, apply_weekly_soft_cap


class RewardTests(TestCase):
    def test_only_excess_reward_is_reduced(self):
        team = Team.objects.create(name='North')
        start = timezone.now()
        self.assertEqual(apply_weekly_soft_cap(team, WEEKLY_SOFT_CAP, start), WEEKLY_SOFT_CAP)
        extra = Decimal('100')
        self.assertEqual(
            apply_weekly_soft_cap(team, WEEKLY_SOFT_CAP + extra, start),
            WEEKLY_SOFT_CAP + extra * SOFT_CAP_DECAY,
        )
