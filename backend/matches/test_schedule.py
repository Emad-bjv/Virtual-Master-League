from itertools import permutations

from django.test import TestCase
from django.utils import timezone

from teams.models import Team
from .fixture_engine import generate_league_fixtures
from .models import Match, Tournament


class ScheduleTests(TestCase):
    def test_double_round_robin(self):
        for size in (5, 8):
            with self.subTest(size=size):
                teams = [Team.objects.create(name=f'League {size} club {i}') for i in range(size)]
                league = Tournament.objects.create(name=f'League {size}', tournament_type='LEAGUE')
                count = generate_league_fixtures(league, teams, timezone.now())
                self.assertEqual(count, size * (size - 1))
                pairs = Match.objects.filter(tournament=league).values_list('home_team_id', 'away_team_id')
                self.assertCountEqual(pairs, permutations([team.pk for team in teams], 2))
