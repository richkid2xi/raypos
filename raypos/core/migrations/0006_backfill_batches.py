from datetime import date, timedelta

from django.db import migrations


def backfill_batches(apps, schema_editor):
    """
    For every existing (workspace, product) WorkspaceStock row with
    quantity > 0, create a single Batch carrying that quantity.

    - batch_number: legacy Product.Batch if set, else 'LEGACY-<product_id>'.
    - expiration: Product.expiration if set, else today + 365 days.
    - quantity: WorkspaceStock.quantity.
    - cost_price: NULL (unknown).
    """
    Product = apps.get_model('core', 'Product')
    WorkspaceStock = apps.get_model('core', 'WorkspaceStock')
    Batch = apps.get_model('core', 'Batch')

    today = date.today()
    fallback_expiry = today + timedelta(days=365)

    created = 0
    for stock in WorkspaceStock.objects.select_related('product').iterator():
        product = stock.product
        if not stock.quantity or stock.quantity <= 0:
            continue

        legacy_batch = getattr(product, 'Batch', None)
        batch_number = (legacy_batch or '').strip() or f'LEGACY-{product.id}'
        expiry = getattr(product, 'expiration', None) or fallback_expiry

        if Batch.objects.filter(
            workspace_id=stock.workspace_id,
            product_id=stock.product_id,
            batch_number=batch_number,
        ).exists():
            continue

        Batch.objects.create(
            workspace_id=stock.workspace_id,
            product_id=stock.product_id,
            batch_number=batch_number,
            expiration=expiry,
            quantity=stock.quantity,
            cost_price=None,
        )
        created += 1

    print(f'\n  Created {created} Batch rows from existing stock.')


def unbackfill_batches(apps, schema_editor):
    Batch = apps.get_model('core', 'Batch')
    OrderItem = apps.get_model('core', 'OrderItem')
    InvoiceItem = apps.get_model('core', 'InvoiceItem')

    referenced = (
        set(OrderItem.objects.filter(batch__isnull=False).values_list('batch_id', flat=True))
        | set(InvoiceItem.objects.filter(batch__isnull=False).values_list('batch_id', flat=True))
    )
    Batch.objects.exclude(id__in=referenced).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_batch_and_fks'),
    ]

    operations = [
        migrations.RunPython(backfill_batches, unbackfill_batches),
    ]