import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


def backfill_owner_memberships(apps, schema_editor):
    """
    For every existing Workspace, create a Membership row for its owner
    with role='owner' and is_admin=True.

    Idempotent — safe to re-run.
    """
    Workspace = apps.get_model('tenants', 'Workspace')
    Membership = apps.get_model('tenants', 'Membership')

    created = 0
    for ws in Workspace.objects.all().iterator():
        _, was_created = Membership.objects.get_or_create(
            user_id=ws.owner_id,
            workspace_id=ws.id,
            defaults={
                'role': 'owner',
                'is_admin': True,
                'is_active': True,
            },
        )
        if was_created:
            created += 1
    print(f'\n  Backfilled {created} owner Membership rows.')


def unbackfill_owner_memberships(apps, schema_editor):
    """
    Reverse — no-op.

    Membership rows are the source of truth going forward; deleting them
    on a rollback would lose data the old schema cannot represent. The
    old `Workspace.owner` field is still intact, so the schema rollback
    (AlterField back to OneToOne) is itself lossless.
    """
    pass


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('tenants', '0005_onboardingprogress_referrer_and_more'),
    ]

    operations = [
        # 1. Create Membership (schema only).
        migrations.CreateModel(
            name='Membership',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('role', models.CharField(
                    choices=[
                        ('owner', 'Owner'),
                        ('admin', 'Admin'),
                        ('cashier', 'Cashier'),
                        ('viewer', 'Viewer'),
                    ],
                    default='cashier',
                    max_length=20,
                )),
                ('is_admin', models.BooleanField(db_index=True, default=False)),
                ('is_active', models.BooleanField(db_index=True, default=True)),
                ('joined_at', models.DateTimeField(auto_now_add=True)),
                ('user', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='memberships',
                    to=settings.AUTH_USER_MODEL,
                )),
                ('workspace', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='memberships',
                    to='tenants.workspace',
                )),
            ],
            options={
                'ordering': ['-joined_at'],
                'unique_together': {('user', 'workspace')},
                'indexes': [
                    models.Index(fields=['workspace', 'is_active'], name='tenants_mem_workspa_idx'),
                    models.Index(fields=['user', 'is_active'], name='tenants_mem_user_id_idx'),
                ],
            },
        ),

        # 2. Backfill owner memberships while Workspace.owner is still
        #    a OneToOne.
        migrations.RunPython(backfill_owner_memberships, unbackfill_owner_memberships),

        # 3. Workspace.owner: OneToOne -> ForeignKey.
        migrations.AlterField(
            model_name='workspace',
            name='owner',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.CASCADE,
                related_name='owned_workspaces',
                to=settings.AUTH_USER_MODEL,
                db_index=True,
            ),
        ),
    ]