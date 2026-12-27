from django.db import migrations, models


def check_prices(apps, schema_editor):
    listings = apps.get_model('transfers', 'TransferListing')
    if listings.objects.using(schema_editor.connection.alias).filter(price_usd__lte=0).exists():
        raise RuntimeError('Review non-positive listing prices before applying this migration.')


class Migration(migrations.Migration):
    dependencies = [('transfers', '0006_transferoffer_message_transferoffer_rejection_reason')]
    operations = [
        migrations.RunPython(check_prices, migrations.RunPython.noop),
        migrations.AddConstraint(
            model_name='transferlisting',
            constraint=models.CheckConstraint(condition=models.Q(price_usd__gt=0), name='positive_listing_price'),
        ),
    ]
