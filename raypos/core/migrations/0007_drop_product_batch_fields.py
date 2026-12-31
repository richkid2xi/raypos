from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0006_backfill_batches'),
    ]

    operations = [
        migrations.RemoveField(model_name='product', name='Batch'),
        migrations.RemoveField(model_name='product', name='expiration'),
        migrations.RemoveField(model_name='product', name='new_expiration'),
    ]