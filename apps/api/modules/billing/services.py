"""Customer electricity billing calculation and safe revisioning service."""

from datetime import UTC, date, datetime, time
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum

from modules.assets.models import Customer
from modules.billing.models import Bill, BillStatus, Tariff
from modules.meters.models import MeterReading


@transaction.atomic
def generate_customer_bill(
    *,
    customer_id: int,
    tariff_id: int,
    period_start: date,
    period_end: date,
) -> tuple[Bill, bool]:
    """
    Calculate a customer bill using Decimal arithmetic from validated MeterReadings.

    Safe recalculation:
    - If an issued bill already exists for the exact same period, tariff, and
      consumption total, return `(existing_bill, False)` without duplicating charges.
    - If consumption or tariff changed (e.g. corrected/late reading arrived),
      mark the prior bill as SUPERSEDED and create a new revision `(new_bill, True)`.
    """
    customer = Customer.objects.select_related("meter").get(pk=customer_id)
    tariff = Tariff.objects.get(pk=tariff_id)

    start_dt = datetime.combine(period_start, time.min, tzinfo=UTC)
    end_dt = datetime.combine(period_end, time.max, tzinfo=UTC)

    meter = getattr(customer, "meter", None)
    if meter is not None:
        agg = MeterReading.objects.filter(
            meter=meter,
            reading_timestamp__gte=start_dt,
            reading_timestamp__lte=end_dt,
        ).aggregate(total=Sum("energy_kwh"))
        total_kwh = Decimal(agg["total"] or Decimal("0.0000")).quantize(Decimal("0.0001"))
    else:
        total_kwh = Decimal("0.0000")

    energy_charge = (total_kwh * tariff.rate_per_kwh).quantize(Decimal("0.01"))
    fixed_charge = tariff.fixed_charge.quantize(Decimal("0.01"))
    total_amount = (energy_charge + fixed_charge).quantize(Decimal("0.01"))

    latest = (
        Bill.objects.select_for_update()
        .filter(
            customer=customer,
            billing_period_start=period_start,
            billing_period_end=period_end,
        )
        .order_by("-revision_number")
        .first()
    )

    if latest is not None:
        if (
            latest.total_consumption_kwh == total_kwh
            and latest.tariff_id == tariff.id
            and latest.total_amount == total_amount
        ):
            return latest, False

        latest.status = BillStatus.SUPERSEDED
        latest.save(update_fields=["status"])
        next_revision = latest.revision_number + 1
    else:
        next_revision = 1

    new_bill = Bill.objects.create(
        customer=customer,
        tariff=tariff,
        billing_period_start=period_start,
        billing_period_end=period_end,
        total_consumption_kwh=total_kwh,
        energy_charge=energy_charge,
        fixed_charge=fixed_charge,
        total_amount=total_amount,
        revision_number=next_revision,
        status=BillStatus.ISSUED,
    )
    return new_bill, True
