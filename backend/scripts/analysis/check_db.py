"""Print aggregate counts without exposing account data."""
import os
import sys
from pathlib import Path

import django


def main():
    BACKEND_DIR = Path(__file__).resolve().parents[2]
    sys.path.insert(0, str(BACKEND_DIR))
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    django.setup()
    from django.apps import apps

    for label in ('teams.Team', 'teams.Player', 'users.User', 'matches.Match',
                  'transfers.TransferListing', 'economy.StorePackage',
                  'gacha.Pack', 'notifications.Notification'):
        model = apps.get_model(label)
        print(f'{label}: {model.objects.count()}')


if __name__ == '__main__':
    main()
