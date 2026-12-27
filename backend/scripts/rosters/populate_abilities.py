import os
import django

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(BACKEND_DIR))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from teams.models import Team, Player, ClubFacilities

def run():
    teams = Team.objects.all()
    for t in teams:
        if not hasattr(t, 'facilities') or t.facilities is None:
            ClubFacilities.objects.create(team=t)

    print(f"Populated facilities for {teams.count()} teams.")

if __name__ == "__main__":
    run()
