from django.test import TestCase
from django.utils import timezone
from unittest.mock import patch

from matches.fixture_engine import generate_league_fixtures
from matches.models import Match, Tournament
from teams.models import Team
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


class TournamentRegressionTests(TestCase):
    def setUp(self):
        self.north = Team.objects.create(name='North')
        self.south = Team.objects.create(name='South')
        admin = get_user_model().objects.create_user(username='fixture_admin', is_staff=True)
        self.client = APIClient()
        self.client.force_authenticate(user=admin)

    def configure(self, name, teams, **options):
        return self.client.post('/api/matches/admin/league/configure/', {
            'name': name, 'team_ids': [team.pk for team in teams],
            'clear_existing': True, **options,
        }, format='json')

    def test_second_league_preserves_first(self):
        teams = [self.north, self.south]
        self.assertEqual(self.configure('First', teams).status_code, 201)
        self.assertEqual(self.configure('Second', teams).status_code, 201)
        first = Tournament.objects.get(name='First')
        self.assertEqual(Match.objects.filter(tournament=first).count(), 2)
        response = self.client.post('/api/matches/admin/league/reset/', {'league_id': first.pk}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(Match.objects.filter(tournament__name='Second').count(), 2)
        self.assertFalse(Match.objects.filter(tournament=first).exists())

    def test_repeated_generation_is_idempotent(self):
        t = Tournament.objects.create(name='A', tournament_type='LEAGUE')
        for _ in range(2):
            generate_league_fixtures(t, [self.north, self.south], timezone.now())
        self.assertEqual(Match.objects.filter(tournament=t).count(), 2)

    def test_unresolved_tie_keeps_match_open(self):
        t = Tournament.objects.create(name='BR', tournament_type='BATTLE_ROYALE')
        m = Match.objects.create(tournament=t, home_team=self.north, away_team=self.south, date=timezone.now(), is_knockout=True)
        r = self.client.post(f'/api/matches/admin/battle-royale/{m.id}/advance/', dict(home_score=1, away_score=1), format='json')
        m.refresh_from_db()
        self.assertEqual(r.status_code, 400)
        self.assertFalse(m.standings_processed)
        self.assertEqual(m.status, 'SCHEDULED')
        with patch('matches.battle_royale_engine.advance_battle_royale_winner', return_value={'success': True}) as advance:
            for _ in range(2):
                response = self.client.post(f'/api/matches/admin/battle-royale/{m.id}/advance/',
                                            dict(home_score=2, away_score=1), format='json')
                self.assertEqual(response.status_code, 200)
            advance.assert_called_once()

    def test_invalid_rebuild_preserves_schedule(self):
        teams = [self.north, self.south]
        self.assertEqual(self.configure('Cup', teams).status_code, 201)
        before = set(Match.objects.values_list('pk', flat=True))
        for options in [
            {'team_ids': [self.north.pk]}, {'days_between_rounds': 0},
            {'time_slots': ['25:00']}, {'start_date': 'bad'},
        ]:
            response = self.configure('Cup', teams, **options)
            self.assertEqual(response.status_code, 400)
            self.assertSetEqual(set(Match.objects.values_list('pk', flat=True)), before)
