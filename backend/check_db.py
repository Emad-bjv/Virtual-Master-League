"""Print aggregate counts without exposing account data."""
import os

import django


def main():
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
