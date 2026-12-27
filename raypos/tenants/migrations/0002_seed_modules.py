from django.db import migrations


SEED = [
    {
        'slug': 'retail',
        'name': 'Retail',
        'tagline': 'Point of sale, inventory, receipts — the core pharmacy workspace.',
        'icon': 'bi-shop',
        'icon_fa': 'fa-prescription-bottle-medical',
        'is_core': True,
        'order': 10,
    },
    {
        'slug': 'wholesale',
        'name': 'Wholesale',
        'tagline': 'Bulk pricing, tiered customers, large-volume invoicing.',
        'icon': 'bi-boxes',
        'icon_fa': 'fa-boxes-stacked',
        'is_core': False,
        'order': 20,
    },
    {
        'slug': 'warehouse',
        'name': 'Warehouse',
        'tagline': 'Multi-location stock, transfers, and reorder thresholds.',
        'icon': 'bi-building',
        'icon_fa': 'fa-warehouse',
        'is_core': False,
        'order': 30,
    },
    {
        'slug': 'lab',
        'name': 'Lab',
        'tagline': 'Sample tracking, results, and clinician handoff.',
        'icon': 'bi-droplet-half',
        'icon_fa': 'fa-flask',
        'is_core': False,
        'order': 40,
    },
    {
        'slug': 'masscare',
        'name': 'MassCare',
        'tagline': 'Campaigns, outreach, and community health programs.',
        'icon': 'bi-people',
        'icon_fa': 'fa-people-group',
        'is_core': False,
        'order': 50,
    },
    {
        'slug': 'neverexpire',
        'name': 'Never-Expire',
        'tagline': 'FEFO rotation and automatic expiry intelligence.',
        'icon': 'bi-calendar-check',
        'icon_fa': 'fa-calendar-check',
        'is_core': False,
        'order': 60,
    },
]


def seed(apps, schema_editor):
    Module = apps.get_model('tenants', 'Module')
    for row in SEED:
        Module.objects.update_or_create(slug=row['slug'], defaults=row)


def unseed(apps, schema_editor):
    Module = apps.get_model('tenants', 'Module')
    Module.objects.filter(slug__in=[r['slug'] for r in SEED]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('tenants', '0001_initial'),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]