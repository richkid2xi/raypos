import django.db.models.deletion
from django.db import migrations, models


def copy_stock_forward(apps, schema_editor):
    Product = apps.get_model('core', 'Product')
    WorkspaceStock = apps.get_model('core', 'WorkspaceStock')

    qs = Product.objects.exclude(workspace__isnull=True)
    to_create = []
    for product in qs.iterator():
        to_create.append(WorkspaceStock(
            workspace_id=product.workspace_id,
            product_id=product.id,
            quantity=product.quantity or 0,
            min_stock=product.min_stock if product.min_stock is not None else 5,
            new_quantity=product.new_quantity,
            price=product.price or 0,
        ))
    WorkspaceStock.objects.bulk_create(to_create, batch_size=500)
    print(f'\n  Copied stock for {len(to_create)} products into WorkspaceStock.')


def copy_stock_backward(apps, schema_editor):
    Product = apps.get_model('core', 'Product')
    WorkspaceStock = apps.get_model('core', 'WorkspaceStock')
    seen = set()
    for stock in WorkspaceStock.objects.iterator():
        if stock.product_id in seen:
            continue
        seen.add(stock.product_id)
        Product.objects.filter(id=stock.product_id).update(
            workspace_id=stock.workspace_id,
            quantity=stock.quantity,
            min_stock=stock.min_stock,
            new_quantity=stock.new_quantity,
            price=stock.price,
        )


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0003_heldorder_workspace_invoice_workspace_and_more'),
        ('tenants', '0003_seed_auth_groups'),
    ]

    operations = [
        migrations.CreateModel(
            name='WorkspaceStock',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('quantity', models.PositiveIntegerField(db_index=True, default=0)),
                ('min_stock', models.PositiveIntegerField(default=5)),
                ('new_quantity', models.PositiveIntegerField(blank=True, null=True)),
                ('price', models.DecimalField(decimal_places=2, default=0, max_digits=10)),
                ('product', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='workspace_stocks',
                    to='core.product',
                )),
                ('workspace', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='stock',
                    to='tenants.workspace',
                )),
            ],
            options={
                'unique_together': {('workspace', 'product')},
            },
        ),

        migrations.RunPython(copy_stock_forward, copy_stock_backward),

        migrations.SeparateDatabaseAndState(
            state_operations=[
                migrations.RemoveIndex(
                    model_name='product',
                    name='core_produc_workspa_106db7_idx',
                ),
                migrations.RemoveField(model_name='product', name='workspace'),
                migrations.RemoveField(model_name='product', name='quantity'),
                migrations.RemoveField(model_name='product', name='min_stock'),
                migrations.RemoveField(model_name='product', name='new_quantity'),
                migrations.RemoveField(model_name='product', name='price'),
            ],
            database_operations=[
                migrations.RunSQL(
                    sql="""
                    CREATE TABLE core_product_new (
                        id integer NOT NULL PRIMARY KEY AUTOINCREMENT,
                        name varchar(100) NULL,
                        supplier varchar(100) NULL,
                        Batch varchar(100) NULL,
                        category varchar(50) NULL,
                        form varchar(100) NULL,
                        status varchar(50) NULL,
                        expiration date NULL,
                        new_expiration date NULL
                    );
                    INSERT INTO core_product_new
                        (id, name, supplier, Batch, category, form, status, expiration, new_expiration)
                    SELECT
                        id, name, supplier, Batch, category, form, status, expiration, new_expiration
                    FROM core_product;
                    DROP TABLE core_product;
                    ALTER TABLE core_product_new RENAME TO core_product;
                    """,
                    reverse_sql=migrations.RunSQL.noop,
                ),
            ],
        ),
    ]