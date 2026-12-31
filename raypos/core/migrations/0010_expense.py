import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('core', '0009_order_cashier_customer_split'),
    ]

    operations = [
        migrations.CreateModel(
            name='Expense',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('category', models.CharField(
                    choices=[
                        ('rent', 'Rent'),
                        ('salaries', 'Salaries'),
                        ('utilities', 'Utilities'),
                        ('transport', 'Transport'),
                        ('waste', 'Waste / Disposal'),
                        ('marketing', 'Marketing'),
                        ('other', 'Other'),
                    ],
                    db_index=True, default='other', max_length=20,
                )),
                ('amount', models.DecimalField(decimal_places=2, max_digits=12)),
                ('spent_on', models.DateField(db_index=True)),
                ('description', models.CharField(blank=True, default='', max_length=300)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('recorded_by', models.ForeignKey(
                    blank=True, null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='expenses_recorded',
                    to=settings.AUTH_USER_MODEL,
                )),
                ('workspace', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='expenses',
                    to='tenants.workspace',
                )),
            ],
            options={
                'ordering': ['-spent_on', '-id'],
                'indexes': [
                    models.Index(fields=['workspace', 'spent_on'], name='core_expens_workspa_4e7d3a_idx'),
                    models.Index(fields=['workspace', 'category'], name='core_expens_workspa_cf4f6b_idx'),
                ],
            },
        ),
    ]