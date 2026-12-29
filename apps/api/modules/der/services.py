"""Simulated Solar PV and Battery Storage dispatch service."""

import math
from decimal import Decimal
from typing import Any

from django.db import transaction

from modules.audit.safety import validate_der_dispatch
from modules.der.models import (
    DERDispatch,
    DERDispatchStatus,
    DERDispatchType,
    DERUnit,
    WeatherCondition,
)

WEATHER_MULTIPLIER: dict[str, Decimal] = {
    WeatherCondition.CLEAR: Decimal("1.00"),
    WeatherCondition.PARTLY_CLOUDY: Decimal("0.60"),
    WeatherCondition.OVERCAST: Decimal("0.25"),
}


class DERSafetyError(ValueError):
    """Raised when the independent safety validator rejects a DER dispatch."""


def calculate_solar_irradiance_factor(hour_of_day: int) -> Decimal:
    """
    Simple synthetic daylight curve (06:00 to 18:00).
    Peaks at 12:00 (1.00); returns 0.00 outside daylight hours.
    """
    if hour_of_day < 6 or hour_of_day > 18:
        return Decimal("0.00")
    angle = math.pi * (hour_of_day - 6) / 12.0
    return Decimal(str(round(math.sin(angle), 4)))


def execute_der_dispatch(
    *,
    der_unit_id: int,
    dispatch_type: str,
    requested_power_kw: Decimal,
    duration_hours: Decimal = Decimal("1.00"),
    simulated_weather: str = WeatherCondition.CLEAR,
    hour_of_day: int = 12,
    actor: Any = None,
) -> DERDispatch:
    """
    Validate a DER dispatch through the independent safety service and,
    if approved, simulate solar generation or update battery state of charge.
    """
    decision = validate_der_dispatch(
        der_unit_id=der_unit_id,
        dispatch_type=dispatch_type,
        requested_power_kw=requested_power_kw,
        duration_hours=duration_hours,
        actor=actor,
    )

    if not decision.approved:
        # Record rejected dispatch attempt if unit exists
        if DERUnit.objects.filter(pk=der_unit_id).exists():
            DERDispatch.objects.create(
                der_unit_id=der_unit_id,
                dispatch_type=dispatch_type,
                requested_power_kw=requested_power_kw,
                duration_hours=duration_hours,
                simulated_energy_kwh=Decimal("0.0000"),
                simulated_weather=simulated_weather,
                status=DERDispatchStatus.REJECTED,
                safety_reason=decision.reason,
            )
        raise DERSafetyError(decision.reason)

    with transaction.atomic():
        unit = DERUnit.objects.select_for_update().get(pk=der_unit_id)

        if dispatch_type == DERDispatchType.SOLAR_GENERATION:
            daylight = calculate_solar_irradiance_factor(hour_of_day)
            weather_factor = WEATHER_MULTIPLIER.get(simulated_weather, Decimal("1.00"))
            effective_power = min(requested_power_kw, unit.rated_power_kw) * daylight * weather_factor
            simulated_energy = round(effective_power * duration_hours, 4)
        elif dispatch_type == DERDispatchType.CHARGE:
            simulated_energy = round(requested_power_kw * duration_hours, 4)
            unit.state_of_charge_kwh = round(unit.state_of_charge_kwh + simulated_energy, 2)
            unit.save(update_fields=["state_of_charge_kwh", "updated_at"])
        else:
            simulated_energy = round(requested_power_kw * duration_hours, 4)
            unit.state_of_charge_kwh = round(unit.state_of_charge_kwh - simulated_energy, 2)
            unit.save(update_fields=["state_of_charge_kwh", "updated_at"])

        return DERDispatch.objects.create(
            der_unit=unit,
            dispatch_type=dispatch_type,
            requested_power_kw=requested_power_kw,
            duration_hours=duration_hours,
            simulated_energy_kwh=simulated_energy,
            simulated_weather=simulated_weather,
            status=DERDispatchStatus.EXECUTED,
            safety_reason=decision.reason,
        )
