import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('core', '0008_remove_product_core_produc_status_fde92b_idx_and_more'),
    ]

    operations = [
        # 1. Rename Order.customer -> Order.cashier. Every existing
        #    "customer" value was really the staff user who served the
        #    order, so the data carries over unchanged.
        migrations.RenameField(
            model_name='order',
            old_name='customer',
            new_name='cashier',
        ),

        # 2. Update the renamed FK: allow NULL and switch to SET_NULL
        #    so deleting a staff user preserves their sales with a
        #    "deleted user" label rather than cascading.
        migrations.AlterField(
            model_name='order',
            name='cashier',
            field=models.ForeignKey(
                null=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='orders_served',
                to=settings.AUTH_USER_MODEL,
                db_index=True,
            ),
        ),

        # 3. Add a new nullable Order.customer FK for the real buyer.
        #    Existing rows get NULL (there is no real customer data yet).
        migrations.AddField(
            model_name='order',
            name='customer',
            field=models.ForeignKey(
                null=True,
                blank=True,
                on_delete=django.db.models.deletion.SET_NULL,
                related_name='orders_placed',
                to=settings.AUTH_USER_MODEL,
                db_index=True,
            ),
        ),

        # 4. Rename HeldOrder.customer -> HeldOrder.cashier for
        #    consistency. Held orders are ephemeral, so CASCADE is fine.
        migrations.RenameField(
            model_name='heldorder',
            old_name='customer',
            new_name='cashier',
        ),
    ]