import os
import django

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from users.models import User
from teams.models import Team

OFFICIAL_COACHES = [
    {
        'team_keywords': ['arsenal'],
        'username': 'arsenal_coach',
        'team_name': 'Arsenal'
    },
    {
        'team_keywords': ['milan', 'ac milan'],
        'username': 'milan_tactics',
        'team_name': 'AC Milan'
    },
    {
        'team_keywords': ['atlético', 'atletico'],
        'username': 'atletico_lead',
        'team_name': 'Atlético Madrid'
    },
    {
        'team_keywords': ['barcelona', 'barca'],
        'username': 'barca_master',
        'team_name': 'FC Barcelona'
    },
    {
        'team_keywords': ['bayern', 'münchen', 'munchen'],
        'username': 'bayern_force',
        'team_name': 'FC Bayern München'
    },
    {
        'team_keywords': ['dortmund', 'bvb'],
        'username': 'bvb_manager',
        'team_name': 'BVB Borussia Dortmund'
    },
    {
        'team_keywords': ['chelsea'],
        'username': 'chelsea_boss',
        'team_name': 'Chelsea'
    },
    {
        'team_keywords': ['inter'],
        'username': 'inter_chief',
        'team_name': 'Inter'
    },
    {
        'team_keywords': ['juventus', 'juve'],
        'username': 'juve_command',
        'team_name': 'Juventus'
    },
    {
        'team_keywords': ['liverpool'],
        'username': 'liverpool_pro',
        'team_name': 'Liverpool'
    },
    {
        'team_keywords': ['manchester city', 'man city'],
        'username': 'mancity_hub',
        'team_name': 'Manchester City'
    },
    {
        'team_keywords': ['manchester united', 'man united'],
        'username': 'united_core',
        'team_name': 'Manchester United'
    },
    {
        'team_keywords': ['newcastle'],
        'username': 'newcastle_unit',
        'team_name': 'Newcastle United'
    },
    {
        'team_keywords': ['paris', 'psg'],
        'username': 'psg_dynasty',
        'team_name': 'Paris Saint-Germain'
    },
    {
        'team_keywords': ['real madrid', 'real'],
        'username': 'realmadrid_win',
        'team_name': 'Real Madrid'
    },
    {
        'team_keywords': ['tottenham', 'spurs'],
        'username': 'spurs_arena',
        'team_name': 'Tottenham Hotspur'
    },
    {
        'team_keywords': ['roma', 'as roma'],
        'username': 'roma_gladiator',
        'team_name': 'AS Roma'
    },
    {
        'team_keywords': ['napoli', 'ssc napoli'],
        'username': 'napoli_prime',
        'team_name': 'SSC Napoli'
    },
]

def assign_official_coaches():
    """Bind available coaches without resetting existing credentials."""
    for item in OFFICIAL_COACHES:
        for keyword in item['team_keywords']:
            team = Team.objects.filter(name__icontains=keyword).first()
            if team:
                break
        if not team or team.manager_id:
            continue
        user = User.objects.filter(username=item['username']).first()
        if user is None:
            user = User.objects.create_user(username=item['username'])
        if (user.role != 'coach' or user.is_staff or user.is_superuser
                or not user.is_active or Team.objects.filter(manager=user).exists()):
            continue
        team.manager = user
        team.save(update_fields=['manager'])


if __name__ == '__main__':
    assign_official_coaches()
