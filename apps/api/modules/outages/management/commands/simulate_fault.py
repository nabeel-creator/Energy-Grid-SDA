"""Management command to introduce a synthetic fault into an eligible grid component."""

from django.core.management.base import BaseCommand, CommandError

from modules.assets.models import Feeder, Transformer
from modules.outages.models import FaultType, OutageSeverity
from modules.outages.services import (
    DuplicateOutageError,
    UnavailableAssetError,
    report_and_correlate_outage,
)


class Command(BaseCommand):
    help = "Simulate a synthetic grid fault on a feeder or transformer."

    def add_arguments(self, parser: object) -> None:
        parser.add_argument("--feeder-code", type=str, default=None, help="Feeder code to fault.")  # type: ignore[attr-defined]
        parser.add_argument("--transformer-code", type=str, default=None, help="Transformer code to fault.")  # type: ignore[attr-defined]
        parser.add_argument("--description", type=str, default="Simulated fault injection", help="Fault description.")  # type: ignore[attr-defined]

    def handle(self, *args: object, **options: object) -> None:
        feeder_code = options.get("feeder_code")
        transformer_code = options.get("transformer_code")
        description = str(options.get("description") or "Simulated fault injection")

        if bool(feeder_code) == bool(transformer_code):
            raise CommandError("Specify exactly one of --feeder-code or --transformer-code.")

        try:
            if feeder_code:
                feeder = Feeder.objects.get(code=str(feeder_code))
                outage = report_and_correlate_outage(
                    fault_type=FaultType.FEEDER_FAULT,
                    severity=OutageSeverity.HIGH,
                    feeder_id=feeder.id,
                    description=description,
                )
            else:
                trf = Transformer.objects.get(code=str(transformer_code))
                outage = report_and_correlate_outage(
                    fault_type=FaultType.TRANSFORMER_FAULT,
                    severity=OutageSeverity.MEDIUM,
                    transformer_id=trf.id,
                    description=description,
                )
        except (Feeder.DoesNotExist, Transformer.DoesNotExist) as exc:
            raise CommandError(f"Target asset not found: {exc}") from exc
        except (DuplicateOutageError, UnavailableAssetError) as exc:
            raise CommandError(str(exc)) from exc

        self.stdout.write(
            self.style.SUCCESS(
                f"Simulated Outage #{outage.id} on {outage.target_label}: "
                f"{outage.affected_customers_count} affected customer(s)."
            )
        )
