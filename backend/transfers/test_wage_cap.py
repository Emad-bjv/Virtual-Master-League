from decimal import Decimal

from django.test import TestCase

from teams.models import Player, Team
from .services import check_wage_cap_compliance


class WageCapTests(TestCase):
    def test_incoming_wage_at_and_above_limit(self):
        team = Team.objects.create(name='North', wage_cap=100)
        player = Player(wage=Decimal('100'))
        self.assertTrue(check_wage_cap_compliance(team, player)['compliant'])
        player.wage += Decimal('0.01')
        self.assertFalse(check_wage_cap_compliance(team, player)['compliant'])
