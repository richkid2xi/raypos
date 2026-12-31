import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0004_workspace_stock'),
        ('tenants', '0006_membership_and_owner_fk'),
    ]

    operations = [
        migrations.CreateModel(
            name='Batch',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('batch_number', models.CharField(db_index=True, max_length=100)),
                ('expiration', models.DateField(db_index=True)),
                ('quantity', models.PositiveIntegerField(db_index=True, default=0)),
                ('cost_price', models.DecimalField(blank=True, decimal_places=2, max_digits=10, null=True)),
                ('received_at', models.DateTimeField(auto_now_add=True)),
                ('product', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='batches',
                    to='core.product',
                )),
                ('workspace', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='batches',
                    to='tenants.workspace',
                )),
            ],
            options={
                'ordering': ['expiration', 'batch_number'],
                'unique_together': {('workspace', 'product', 'batch_number')},
                'indexes': [
                    models.Index(fields=['workspace', 'product', 'expiration'], name='core_batch_ws_prod_exp_idx'),
                    models.Index(fields=['workspace', 'expiration'], name='core_batch_ws_exp_idx'),
                    models.Index(fields=['workspace', 'quantity'], name='core_batch_ws_qty_idx'),
                ],
            },
        ),
        migrations.AddField(
            model_name='orderitem',
            name='batch',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='order_items',
                to='core.batch',
            ),
        ),
        migrations.AddField(
            model_name='invoiceitem',
            name='batch',
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='invoice_items',
                to='core.batch',
            ),
        ),
        migrations.AddIndex(
            model_name='orderitem',
            index=models.Index(fields=['batch'], name='core_orderitem_batch_idx'),
        ),
    ]