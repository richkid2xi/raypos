"""
One-time backfill: attach every workspace_id IS NULL row to a chosen workspace.

Usage:
    python manage.py assign_orphans_to_workspace <workspace-slug>
    python manage.py assign_orphans_to_workspace <workspace-slug> --dry-run
"""
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import Product, Order, Invoice, HeldOrder
from tenants.models import Workspace


class Command(BaseCommand):
    help = 'Attach all orphaned core rows (workspace_id IS NULL) to a workspace.'

    def add_arguments(self, parser):
        parser.add_argument('slug', type=str, help='Workspace slug to receive the rows')
        parser.add_argument('--dry-run', action='store_true', help='Report without writing')

    def handle(self, *args, **options):
        try:
            ws = Workspace.objects.get(slug=options['slug'])
        except Workspace.DoesNotExist:
            raise CommandError(f'Workspace "{options["slug"]}" not found.')

        if ws.is_demo:
            raise CommandError(
                'Refusing to attach legacy data to a demo workspace. '
                'Pick a real workspace.'
            )

        models = [
            ('Products', Product),
            ('Orders', Order),
            ('Invoices', Invoice),
            ('Held orders', HeldOrder),
        ]

        counts = {
            label: model.objects.filter(workspace__isnull=True).count()
            for label, model in models
        }

        self.stdout.write(f'Target workspace: {ws.name} ({ws.slug})')
        for label, n in counts.items():
            self.stdout.write(f'  {label}: {n} orphaned')

        if all(n == 0 for n in counts.values()):
            self.stdout.write('Nothing to backfill.')
            return

        if options['dry_run']:
            self.stdout.write(self.style.WARNING('Dry run — no changes made.'))
            return

        with transaction.atomic():
            for label, model in models:
                n = model.objects.filter(workspace__isnull=True).update(workspace=ws)
                self.stdout.write(self.style.SUCCESS(f'  {label}: {n} assigned'))

        self.stdout.write(self.style.SUCCESS(
            f'Done. All legacy rows now belong to "{ws.slug}".'
        ))