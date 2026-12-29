"""
Management command to seed an idempotent synthetic demo grid:
2 substations -> 4 feeders -> 8 transformers -> 40 customers -> 40 meters.
"""

from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from modules.assets.models import (
    AssetStatus,
    Customer,
    CustomerCategory,
    Feeder,
    Meter,
    Substation,
    Transformer,
)
from modules.meters.models import MeterReading


class Command(BaseCommand):
    help = "Seed synthetic demo grid assets (2 substations, 4 feeders, 8 transformers, 40 customers, 40 meters)."

    def add_arguments(self, parser: object) -> None:
        parser.add_argument(  # type: ignore[attr-defined]
            "--reset",
            action="store_true",
            help="Explicitly delete existing grid assets and readings before seeding.",
        )

    @transaction.atomic
    def handle(self, *args: object, **options: object) -> None:
        if options.get("reset"):
            MeterReading.objects.all().delete()
            Meter.objects.all().delete()
            Customer.objects.all().delete()
            Transformer.objects.all().delete()
            Feeder.objects.all().delete()
            Substation.objects.all().delete()
            self.stdout.write(self.style.WARNING("Cleared existing grid assets and readings."))

        categories = [
            CustomerCategory.RESIDENTIAL,
            CustomerCategory.RESIDENTIAL,
            CustomerCategory.RESIDENTIAL,
            CustomerCategory.COMMERCIAL,
            CustomerCategory.INDUSTRIAL,
        ]

        customer_idx = 1
        for sub_idx in range(1, 3):
            substation, _ = Substation.objects.get_or_create(
                code=f"SUB-DEMO-{sub_idx:02d}",
                defaults={
                    "name": f"Demo Substation {sub_idx}",
                    "region": "North" if sub_idx == 1 else "South",
                    "capacity_mw": Decimal("120.00"),
                    "status": AssetStatus.ACTIVE,
                },
            )
            for fdr_offset in range(1, 3):
                fdr_num = (sub_idx - 1) * 2 + fdr_offset
                feeder, _ = Feeder.objects.get_or_create(
                    code=f"FDR-DEMO-{fdr_num:02d}",
                    defaults={
                        "name": f"Demo Feeder {fdr_num}",
                        "substation": substation,
                        "capacity_mw": Decimal("35.00"),
                        "status": AssetStatus.ACTIVE,
                    },
                )
                for trf_offset in range(1, 3):
                    trf_num = (fdr_num - 1) * 2 + trf_offset
                    transformer, _ = Transformer.objects.get_or_create(
                        code=f"TRF-DEMO-{trf_num:02d}",
                        defaults={
                            "name": f"Demo Transformer {trf_num}",
                            "feeder": feeder,
                            "rated_capacity_kva": Decimal("500.00"),
                            "status": AssetStatus.ACTIVE,
                        },
                    )
                    for cust_offset in range(5):
                        category = categories[cust_offset % len(categories)]
                        customer, _ = Customer.objects.get_or_create(
                            customer_number=f"CUST-DEMO-{customer_idx:03d}",
                            defaults={
                                "display_name": f"Synthetic Customer {customer_idx}",
                                "transformer": transformer,
                                "customer_category": category,
                                "status": AssetStatus.ACTIVE,
                            },
                        )
                        Meter.objects.get_or_create(
                            serial_number=f"MTR-DEMO-{customer_idx:03d}",
                            defaults={
                                "customer": customer,
                                "status": AssetStatus.ACTIVE,
                            },
                        )
                        customer_idx += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Demo grid ready: {Substation.objects.count()} substations, "
                f"{Feeder.objects.count()} feeders, {Transformer.objects.count()} transformers, "
                f"{Customer.objects.count()} customers, {Meter.objects.count()} meters."
            )
        )
