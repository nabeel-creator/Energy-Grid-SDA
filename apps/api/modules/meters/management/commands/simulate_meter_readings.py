"""Management command to generate and publish synthetic smart meter readings."""

import random
import uuid
from datetime import timedelta
from decimal import Decimal

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from modules.assets.models import AssetStatus, CustomerCategory, Meter
from modules.meters.kafka import BrokerUnavailableError, publish_meter_reading_event

CATEGORY_PROFILES: dict[str, tuple[float, float]] = {
    CustomerCategory.RESIDENTIAL: (0.25, 3.50),
    CustomerCategory.COMMERCIAL: (4.00, 28.00),
    CustomerCategory.INDUSTRIAL: (35.00, 180.00),
}


def generate_synthetic_reading(meter: Meter, rng: random.Random) -> dict[str, object]:
    """Generate a single synthetic reading payload for a given meter."""
    category = meter.customer.customer_category
    low_kwh, high_kwh = CATEGORY_PROFILES.get(category, (0.5, 5.0))
    energy_kwh = Decimal(str(round(rng.uniform(low_kwh, high_kwh), 4)))
    voltage_v = Decimal(str(round(rng.uniform(225.0, 235.0), 2)))
    current_a = Decimal(str(round(float(energy_kwh) * 1000.0 / float(voltage_v), 2)))
    offset_minutes = rng.randint(0, 120)
    reading_ts = timezone.now() - timedelta(minutes=offset_minutes)

    return {
        "event_id": str(uuid.uuid4()),
        "meter_id": meter.id,
        "reading_timestamp": reading_ts.isoformat(),
        "energy_kwh": str(energy_kwh),
        "voltage_v": str(voltage_v),
        "current_a": str(current_a),
    }


class Command(BaseCommand):
    help = "Generate synthetic meter readings and publish them to Redpanda."

    def add_arguments(self, parser: object) -> None:
        parser.add_argument(  # type: ignore[attr-defined]
            "--count",
            type=int,
            default=100,
            help="Number of synthetic readings to generate and publish.",
        )
        parser.add_argument(  # type: ignore[attr-defined]
            "--seed",
            type=int,
            default=None,
            help="Optional random seed for reproducible demonstrations.",
        )

    def handle(self, *args: object, **options: object) -> None:
        count = int(options["count"])  # type: ignore[arg-type]
        seed = options["seed"]
        if count <= 0:
            raise CommandError("--count must be a positive integer.")

        meters = list(
            Meter.objects.select_related("customer").filter(status=AssetStatus.ACTIVE)
        )
        if not meters:
            raise CommandError(
                "No active meters found. Run 'python manage.py seed_demo_data' first."
            )

        rng = random.Random(seed)  # type: ignore[arg-type]
        published = 0
        for _ in range(count):
            meter = rng.choice(meters)
            payload = generate_synthetic_reading(meter, rng)
            try:
                publish_meter_reading_event(payload)
            except BrokerUnavailableError as exc:
                raise CommandError(f"Failed to publish to Redpanda: {exc}") from exc
            published += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"Published {published} synthetic meter readings to Redpanda."
            )
        )
