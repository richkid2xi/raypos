from django.db import migrations, models


def drop_dead_product_indexes(apps, schema_editor):
    """
    Drop the two indexes on Product that no longer exist in the model
    (they referenced the dropped `expiration` field). Safe whether or
    not they exist in the DB.
    """
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT name FROM sqlite_master WHERE type='index' "
            "AND tbl_name='core_product'"
        )
        existing = {row[0] for row in cursor.fetchall()}
        for name in ('core_produc_status_fde92b_idx',
                     'core_produc_quantit_3beb02_idx'):
            if name in existing:
                cursor.execute(f'DROP INDEX IF EXISTS "{name}"')


def recreate_batch_indexes(apps, schema_editor):
    """
    SQLite cannot rename indexes. If an old index name exists on
    core_batch / core_orderitem, drop it; the model's new named
    indexes will be created by the AddIndex operations below (which
    run after this).
    """
    connection = schema_editor.connection
    with connection.cursor() as cursor:
        # Drop old index names if they exist on core_batch / core_orderitem.
        old_names = [
            'core_batch_ws_prod_exp_idx',
            'core_batch_ws_exp_idx',
            'core_batch_ws_qty_idx',
            'core_orderitem_batch_idx',
        ]
        for name in old_names:
            cursor.execute(
                "SELECT 1 FROM sqlite_master WHERE type='index' AND name=%s",
                [name],
            )
            if cursor.fetchone():
                cursor.execute(f'DROP INDEX IF EXISTS "{name}"')


def noop(apps, schema_editor):
    pass


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0007_drop_product_batch_fields'),
        ('tenants', '0007_rename_tenants_mem_workspa_idx_tenants_mem_workspa_4031fd_idx_and_more'),
    ]

    operations = [
        # 1. Drop the two dead indexes on Product (if they exist).
        migrations.RunPython(drop_dead_product_indexes, noop),

        # 2. Drop the old batch/orderitem index names (if they exist).
        #    The AddIndex operations below will recreate them with
        #    names Django's state expects.
        migrations.RunPython(recreate_batch_indexes, noop),

        # 3. Drop the dead new_quantity field. Django's RemoveField is
        #    safe on SQLite even if the column is already gone — it
        #    inspects the table and skips if missing in recent versions,
        #    or does a table rebuild in older ones. Either way it works.
        migrations.RemoveField(
            model_name='workspacestock',
            name='new_quantity',
        ),

        # 4. Recreate the indexes with the names Django's state expects.
        migrations.AddIndex(
            model_name='product',
            index=models.Index(fields=['status'], name='core_produc_status_b17a10_idx'),
        ),
        migrations.AddIndex(
            model_name='product',
            index=models.Index(fields=['name'], name='core_produc_name_be3252_idx'),
        ),
        migrations.AddIndex(
            model_name='batch',
            index=models.Index(fields=['workspace', 'product', 'expiration'], name='core_batch_workspa_027efa_idx'),
        ),
        migrations.AddIndex(
            model_name='batch',
            index=models.Index(fields=['workspace', 'expiration'], name='core_batch_workspa_2b8a49_idx'),
        ),
        migrations.AddIndex(
            model_name='batch',
            index=models.Index(fields=['workspace', 'quantity'], name='core_batch_workspa_6d19bc_idx'),
        ),
        migrations.AddIndex(
            model_name='orderitem',
            index=models.Index(fields=['batch'], name='core_orderi_batch_i_94b62b_idx'),
        ),
        migrations.AddIndex(
            model_name='workspacestock',
            index=models.Index(fields=['workspace', 'product'], name='core_worksp_workspa_cbcea3_idx'),
        ),
        migrations.AddIndex(
            model_name='workspacestock',
            index=models.Index(fields=['workspace', 'quantity'], name='core_worksp_workspa_88c528_idx'),
        ),
    ]