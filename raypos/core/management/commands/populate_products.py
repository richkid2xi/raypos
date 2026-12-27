from datetime import date, timedelta
from decimal import Decimal
import random

from django.core.management.base import BaseCommand
from django.db import transaction

# Adjust the import to match your app name
from core.models import Product


class Command(BaseCommand):
    help = "Populate the Product table with 100 branded drug products sold in Ghana."

    def add_arguments(self, parser):
        parser.add_argument(
            '--force',
            action='store_true',
            help='Delete existing products before populating (use with caution).',
        )
        parser.add_argument(
            '--clear',
            action='store_true',
            help='Only clear products, do not populate.',
        )

    def handle(self, *args, **options):
        if options['clear']:
            self._clear_products()
            return

        if options['force']:
            self._clear_products()

        if Product.objects.count() > 50:
            self.stdout.write(self.style.WARNING(
                "Product table already contains data. "
                "Use --force to clear and repopulate, or --clear to wipe only."
            ))
            return

        created = self._populate()
        self.stdout.write(self.style.SUCCESS(
            f"Successfully created {created} branded products."
        ))

    def _clear_products(self):
        count, _ = Product.objects.all().delete()
        self.stdout.write(self.style.WARNING(f"Deleted {count} existing records."))

    def _populate(self):
        # Format: (Brand Name, Generic Description, Form, Category, Min Price, Max Price)
        # Brand names prioritized from verifiable Ghanaian local manufacturers,
        # then international brands commonly available in Ghanaian pharmacies.
        drugs = [
            # ===== DASPHARMA / Starwin local brands (Ghana) =====
            ("Rapinol", "Paracetamol 500mg Tablet", "tablet", "OTC", 3.00, 8.00),
            ("Asmadrin", "Salbutamol 2mg Tablet", "tablet", "Prescription", 5.00, 12.00),
            ("Koffex", "Cough Syrup 100ml", "bottle", "OTC", 12.00, 25.00),
            ("Durol", "Paracetamol Syrup 60ml", "bottle", "OTC", 8.00, 18.00),
            ("Virol", "Multivitamin Syrup 200ml", "bottle", "Supplement", 15.00, 35.00),
            ("Samalin", "Antacid Suspension 200ml", "bottle", "OTC", 10.00, 22.00),
            ("Milk of Magnesia", "Magnesium Hydroxide Suspension 200ml", "bottle", "OTC", 12.00, 25.00),
            ("ORS", "Oral Rehydration Salts Sachet", "pack", "OTC", 1.00, 3.00),
            ("Painoff", "Paracetamol 500mg Tablet", "tablet", "OTC", 2.50, 7.00),
            ("Starcold", "Cold & Flu Capsule", "strip", "OTC", 5.00, 12.00),

            # ===== Ernest Chemists related brands =====
            ("No-Spa", "Drotaverine 40mg Tablet", "tablet", "Prescription", 8.00, 20.00),
            ("Limzer", "Omeprazole 20mg + Domperidone 30mg Capsule", "strip", "Prescription", 15.00, 35.00),
            ("Nugel", "Antacid Suspension 200ml", "bottle", "OTC", 12.00, 28.00),
            ("Zinnat", "Cefuroxime 125mg/5ml Suspension", "bottle", "Prescription", 35.00, 65.00),

            # ===== International brands common in Ghana =====
            ("Panadol", "Paracetamol 500mg Tablet", "tablet", "OTC", 5.00, 12.00),
            ("Panadol Extra", "Paracetamol 500mg + Caffeine 65mg Tablet", "tablet", "OTC", 8.00, 18.00),
            ("Augmentin", "Amoxicillin 500mg + Clavulanic Acid 125mg Tablet", "tablet", "Prescription", 40.00, 80.00),
            ("Augmentin Syrup", "Amoxicillin 125mg + Clavulanic Acid 31.25mg/5ml", "bottle", "Prescription", 30.00, 60.00),
            ("Rocephin", "Ceftriaxone 1g Injection", "vial", "Prescription", 30.00, 65.00),
            ("Zithromax", "Azithromycin 250mg Capsule", "strip", "Prescription", 25.00, 55.00),
            ("Ciprolet", "Ciprofloxacin 500mg Tablet", "tablet", "Prescription", 10.00, 25.00),
            ("Flagyl", "Metronidazole 400mg Tablet", "tablet", "Prescription", 5.00, 12.00),
            ("Ventolin", "Salbutamol 100mcg Inhaler", "box", "Prescription", 30.00, 60.00),
            ("Ventolin Syrup", "Salbutamol 2mg/5ml Syrup", "bottle", "Prescription", 18.00, 40.00),
            ("Losec", "Omeprazole 20mg Capsule", "strip", "Prescription", 15.00, 35.00),
            ("Nexium", "Esomeprazole 40mg Injection", "vial", "Prescription", 25.00, 50.00),
            ("Diclofen", "Diclofenac 50mg Tablet", "tablet", "Prescription", 5.00, 14.00),
            ("Voltaren", "Diclofenac 100mg Suppository", "pack", "Prescription", 12.00, 28.00),
            ("Brufen", "Ibuprofen 400mg Tablet", "tablet", "OTC", 5.00, 14.00),
            ("Lasix", "Furosemide 40mg Tablet", "tablet", "Prescription", 4.00, 10.00),
            ("Aldactone", "Spironolactone 25mg Tablet", "tablet", "Prescription", 10.00, 22.00),
            ("Norvasc", "Amlodipine 5mg Tablet", "tablet", "Prescription", 8.00, 20.00),
            ("Zestril", "Lisinopril 10mg Tablet", "tablet", "Prescription", 10.00, 25.00),
            ("Cozaar", "Losartan 50mg Tablet", "tablet", "Prescription", 15.00, 35.00),
            ("Glucophage", "Metformin 500mg Tablet", "tablet", "Prescription", 8.00, 18.00),
            ("Diamicron", "Gliclazide 80mg Tablet", "tablet", "Prescription", 12.00, 28.00),
            ("Mixtard", "Insulin Human 100IU/ml Injection", "vial", "Prescription", 50.00, 90.00),
            ("Zocor", "Simvastatin 20mg Tablet", "tablet", "Prescription", 12.00, 30.00),
            ("Lipitor", "Atorvastatin 20mg Tablet", "tablet", "Prescription", 18.00, 40.00),
            ("Zyrtec", "Cetirizine 10mg Tablet", "tablet", "OTC", 5.00, 12.00),
            ("Clarityne", "Loratadine 10mg Tablet", "tablet", "OTC", 6.00, 15.00),
            ("Piriton", "Chlorpheniramine 4mg Tablet", "tablet", "OTC", 3.00, 8.00),
            ("Betnovate", "Betamethasone 0.1% Cream", "pack", "Prescription", 15.00, 35.00),
            ("Canesten", "Clotrimazole 1% Cream", "pack", "OTC", 18.00, 40.00),
            ("Daktarin", "Miconazole 2% Cream", "pack", "OTC", 15.00, 32.00),
            ("Fucidin", "Fusidic Acid 2% Cream", "pack", "Prescription", 25.00, 50.00),
            ("Bactroban", "Mupirocin 2% Ointment", "pack", "Prescription", 22.00, 45.00),
            ("Cravit", "Levofloxacin 500mg Tablet", "tablet", "Prescription", 25.00, 55.00),
            ("Tavanic", "Levofloxacin 500mg Infusion", "bottle", "Prescription", 40.00, 80.00),
            ("Forteo", "Teriparatide 250mcg/ml Pen", "box", "Prescription", 200.00, 400.00),
            ("Euthyrox", "Levothyroxine 50mcg Tablet", "tablet", "Prescription", 10.00, 25.00),
            ("Cardura", "Doxazosin 4mg Tablet", "tablet", "Prescription", 15.00, 35.00),
            ("Tenormin", "Atenolol 50mg Tablet", "tablet", "Prescription", 5.00, 15.00),
            ("Concor", "Bisoprolol 5mg Tablet", "tablet", "Prescription", 10.00, 25.00),
            ("Plavix", "Clopidogrel 75mg Tablet", "tablet", "Prescription", 25.00, 55.00),
            ("Clexane", "Enoxaparin 40mg Injection", "vial", "Prescription", 45.00, 90.00),
            ("Aprovel", "Irbesartan 150mg Tablet", "tablet", "Prescription", 18.00, 40.00),
            ("Micardis", "Telmisartan 40mg Tablet", "tablet", "Prescription", 20.00, 45.00),
            ("Crestor", "Rosuvastatin 10mg Tablet", "tablet", "Prescription", 20.00, 45.00),
            ("Januvia", "Sitagliptin 100mg Tablet", "tablet", "Prescription", 60.00, 120.00),
            ("Galvus", "Vildagliptin 50mg Tablet", "tablet", "Prescription", 35.00, 70.00),
            ("Lantus", "Insulin Glargine 100IU/ml Pen", "box", "Prescription", 80.00, 150.00),
            ("Novorapid", "Insulin Aspart 100IU/ml Pen", "box", "Prescription", 75.00, 140.00),
            ("Amaryl", "Glimepiride 2mg Tablet", "tablet", "Prescription", 12.00, 28.00),
            ("Xanax", "Alprazolam 0.5mg Tablet", "tablet", "Prescription", 10.00, 25.00),
            ("Valium", "Diazepam 5mg Tablet", "tablet", "Prescription", 6.00, 15.00),
            ("Tegretol", "Carbamazepine 200mg Tablet", "tablet", "Prescription", 10.00, 22.00),
            ("Epilim", "Sodium Valproate 200mg Tablet", "tablet", "Prescription", 12.00, 28.00),
            ("Prozac", "Fluoxetine 20mg Capsule", "strip", "Prescription", 15.00, 35.00),
            ("Zoloft", "Sertraline 50mg Tablet", "tablet", "Prescription", 18.00, 40.00),
            ("Seretide", "Fluticasone 250mcg + Salmeterol 50mcg Inhaler", "box", "Prescription", 80.00, 160.00),
            ("Symbicort", "Budesonide 160mcg + Formoterol 4.5mcg Inhaler", "box", "Prescription", 90.00, 180.00),
            ("Singulair", "Montelukast 10mg Tablet", "tablet", "Prescription", 25.00, 55.00),
            ("Spiriva", "Tiotropium 18mcg Inhaler", "box", "Prescription", 100.00, 200.00),
            ("Zantac", "Ranitidine 150mg Tablet", "tablet", "Prescription", 5.00, 12.00),
            ("Pariet", "Rabeprazole 20mg Tablet", "tablet", "Prescription", 18.00, 40.00),
            ("Motilium", "Domperidone 10mg Tablet", "tablet", "Prescription", 8.00, 18.00),
            ("Buscopan", "Hyoscine Butylbromide 10mg Tablet", "tablet", "Prescription", 6.00, 15.00),
            ("Imodium", "Loperamide 2mg Capsule", "strip", "OTC", 5.00, 12.00),
            ("Dulcolax", "Bisacodyl 5mg Tablet", "tablet", "OTC", 4.00, 10.00),
            ("Duphalac", "Lactulose 200ml Solution", "bottle", "Prescription", 25.00, 50.00),
            ("Smecta", "Diosmectite 3g Sachet", "pack", "OTC", 8.00, 18.00),
            ("Enterogermina", "Probiotic 5ml Vial", "vial", "OTC", 6.00, 15.00),
            ("Neurobion", "Vitamin B Complex Tablet", "strip", "Supplement", 8.00, 18.00),
            ("Berocca", "Multivitamin Tablet", "strip", "Supplement", 10.00, 22.00),
            ("Supradyn", "Multivitamin Tablet", "strip", "Supplement", 8.00, 20.00),
            ("Calcium Sandoz", "Calcium 500mg Tablet", "tablet", "Supplement", 10.00, 22.00),
            ("Ferrofol", "Ferrous Sulphate 200mg + Folic Acid Tablet", "tablet", "Supplement", 5.00, 12.00),
            ("Vigantol", "Vitamin D3 Drops", "bottle", "Supplement", 15.00, 30.00),
            ("Osteocare", "Calcium + Vitamin D3 Tablet", "tablet", "Supplement", 12.00, 28.00),
            ("Seven Seas", "Cod Liver Oil Capsule", "strip", "Supplement", 15.00, 35.00),
            ("Scott's Emulsion", "Cod Liver Oil 200ml", "bottle", "Supplement", 20.00, 45.00),
            ("Paracetamol Syrup", "Paracetamol 120mg/5ml 60ml", "bottle", "OTC", 5.00, 12.00),
        ]

        suppliers = ["DASPHARMA", "Ernest Chemists", "Tobinco", "Danadams", "Kinapharma", "M&G", "Import"]

        created = 0
        with transaction.atomic():
            for brand, generic_desc, form, category, min_p, max_p in drugs:
                # Combine brand name + generic description for easy POS search
                full_name = f"{brand} ({generic_desc})"

                if Product.objects.filter(name=full_name).exists():
                    continue

                Product.objects.create(
                    name=full_name,
                    supplier=random.choice(suppliers),
                    Batch=f"B{random.randint(10000, 99999)}",
                    quantity=random.randint(15, 150),
                    min_stock=5,
                    category=category,
                    form=form,
                    price=Decimal(str(round(random.uniform(min_p, max_p), 2))),
                    status='Active',
                    expiration=date.today() + timedelta(days=random.randint(365, 365 * 3)),
                )
                created += 1

        return created