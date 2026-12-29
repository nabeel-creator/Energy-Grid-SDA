"""Proportional Demand Response allocation and fairness assessment service."""

from decimal import Decimal

from django.db import transaction

from modules.assets.models import AssetStatus, Customer, CustomerCategory
from modules.demand_response.models import (
    DemandResponseEvent,
    DemandResponseParticipation,
    DemandResponseStatus,
    ParticipationStatus,
)

DEFAULT_FLEXIBLE_LOAD_KW: dict[str, Decimal] = {
    CustomerCategory.RESIDENTIAL: Decimal("2.0000"),
    CustomerCategory.COMMERCIAL: Decimal("10.0000"),
    CustomerCategory.INDUSTRIAL: Decimal("35.0000"),
}

DEFAULT_COMPLIANCE_RATIO = Decimal("0.95")


class InsufficientFlexibleCapacityError(ValueError):
    """Raised when no eligible customers with flexible load are available."""


@transaction.atomic
def allocate_and_activate_dr_event(
    *,
    event_id: int,
    customer_flexibility_kw: dict[int, Decimal] | None = None,
) -> DemandResponseEvent:
    """
    Proportionally allocate demand reduction across eligible active customers,
    ensuring no customer is allocated more than their declared flexible load,
    and compute fairness spread (max - min burden ratio in %).
    """
    event = DemandResponseEvent.objects.select_for_update().get(pk=event_id)
    if event.status not in (DemandResponseStatus.SCHEDULED, DemandResponseStatus.ACTIVE):
        raise ValueError(f"Event cannot be activated from status '{event.status}'.")

    active_customers = list(Customer.objects.filter(status=AssetStatus.ACTIVE).order_by("id"))
    eligible: list[tuple[Customer, Decimal]] = []
    for cust in active_customers:
        if customer_flexibility_kw is not None:
            if cust.id not in customer_flexibility_kw:
                continue
            flex = customer_flexibility_kw[cust.id]
        else:
            flex = DEFAULT_FLEXIBLE_LOAD_KW.get(cust.customer_category, Decimal("2.0000"))
        if flex > Decimal("0"):
            eligible.append((cust, flex))

    if not eligible:
        raise InsufficientFlexibleCapacityError(
            "No eligible active customers with positive flexible load are available."
        )

    total_flexible_kw = sum((flex for _, flex in eligible), Decimal("0.0000"))
    allocation_ratio = min(Decimal("1.0"), event.target_reduction_kw / total_flexible_kw)

    # Clear previous allocations if re-activating a scheduled/active event
    DemandResponseParticipation.objects.filter(event=event).delete()

    participations: list[DemandResponseParticipation] = []
    burden_ratios: list[Decimal] = []
    total_expected = Decimal("0.0000")
    total_achieved = Decimal("0.0000")

    for cust, flex in eligible:
        requested = min(flex, round(flex * allocation_ratio, 4))
        achieved = round(requested * DEFAULT_COMPLIANCE_RATIO, 4)
        total_expected += requested
        total_achieved += achieved
        burden_ratios.append((requested / flex) * Decimal("100"))
        participations.append(
            DemandResponseParticipation(
                event=event,
                customer=cust,
                eligible_flexible_load_kw=flex,
                requested_reduction_kw=requested,
                achieved_reduction_kw=achieved,
                status=ParticipationStatus.ALLOCATED,
            )
        )

    DemandResponseParticipation.objects.bulk_create(participations)

    fairness_spread = round(max(burden_ratios) - min(burden_ratios), 2) if burden_ratios else Decimal("0.00")

    event.baseline_demand_kw = total_flexible_kw
    event.expected_reduction_kw = total_expected
    event.actual_reduction_kw = total_achieved
    event.fairness_spread_pct = fairness_spread
    event.status = DemandResponseStatus.ACTIVE
    event.save(
        update_fields=[
            "baseline_demand_kw",
            "expected_reduction_kw",
            "actual_reduction_kw",
            "fairness_spread_pct",
            "status",
        ]
    )
    return event
