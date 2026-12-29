"""Outage detection, graph-based correlation, and affected-customer identification."""

from django.db import transaction
from django.utils import timezone

from modules.assets.models import AssetStatus, Customer, Feeder, Substation, Transformer
from modules.outages.models import (
    FaultType,
    Outage,
    OutageAffectedCustomer,
    OutageSeverity,
    OutageStatus,
)
from modules.topology.models import GridConnection
from modules.topology.services import build_grid_topology_graph, find_unreachable_customer_ids


class DuplicateOutageError(ValueError):
    """Raised when an active outage already exists for the target asset or connection."""


class UnavailableAssetError(ValueError):
    """Raised when the target asset or connection is already inactive/unavailable."""


@transaction.atomic
def report_and_correlate_outage(
    *,
    fault_type: str,
    severity: str = OutageSeverity.HIGH,
    substation_id: int | None = None,
    feeder_id: int | None = None,
    transformer_id: int | None = None,
    connection_id: int | None = None,
    description: str = "",
) -> Outage:
    """
    Create an outage, mark the faulted component unavailable, traverse the
    active NetworkX topology from operational substations, and record all
    de-energized customers.
    """
    targets = [substation_id, feeder_id, transformer_id, connection_id]
    if sum(1 for t in targets if t is not None) != 1:
        raise ValueError(
            "Exactly one target (substation_id, feeder_id, transformer_id, or connection_id) must be provided."
        )

    region = ""
    substation: Substation | None = None
    feeder: Feeder | None = None
    transformer: Transformer | None = None
    connection: GridConnection | None = None

    active_statuses = [OutageStatus.DETECTED, OutageStatus.CONFIRMED, OutageStatus.RESTORATION_PLANNED]

    if substation_id is not None:
        substation = Substation.objects.select_for_update().get(pk=substation_id)
        if Outage.objects.filter(substation=substation, status__in=active_statuses).exists():
            raise DuplicateOutageError(f"Active outage already exists for substation {substation.code}.")
        if substation.status != AssetStatus.ACTIVE:
            raise UnavailableAssetError(f"Substation {substation.code} is already {substation.status}.")
        substation.status = AssetStatus.INACTIVE
        substation.save(update_fields=["status", "updated_at"])
        region = substation.region

    elif feeder_id is not None:
        feeder = Feeder.objects.select_related("substation").select_for_update().get(pk=feeder_id)
        if Outage.objects.filter(feeder=feeder, status__in=active_statuses).exists():
            raise DuplicateOutageError(f"Active outage already exists for feeder {feeder.code}.")
        if feeder.status != AssetStatus.ACTIVE:
            raise UnavailableAssetError(f"Feeder {feeder.code} is already {feeder.status}.")
        feeder.status = AssetStatus.INACTIVE
        feeder.save(update_fields=["status", "updated_at"])
        region = feeder.substation.region

    elif transformer_id is not None:
        transformer = (
            Transformer.objects.select_related("feeder__substation")
            .select_for_update()
            .get(pk=transformer_id)
        )
        if Outage.objects.filter(transformer=transformer, status__in=active_statuses).exists():
            raise DuplicateOutageError(
                f"Active outage already exists for transformer {transformer.code}."
            )
        if transformer.status != AssetStatus.ACTIVE:
            raise UnavailableAssetError(
                f"Transformer {transformer.code} is already {transformer.status}."
            )
        transformer.status = AssetStatus.INACTIVE
        transformer.save(update_fields=["status", "updated_at"])
        region = transformer.feeder.substation.region

    elif connection_id is not None:
        connection = GridConnection.objects.select_for_update().get(pk=connection_id)
        if Outage.objects.filter(connection=connection, status__in=active_statuses).exists():
            raise DuplicateOutageError(f"Active outage already exists for connection {connection.code}.")
        if connection.is_faulted or connection.status != AssetStatus.ACTIVE:
            raise UnavailableAssetError(f"Connection {connection.code} is already unavailable.")
        connection.is_faulted = True
        connection.status = AssetStatus.INACTIVE
        connection.save(update_fields=["is_faulted", "status", "updated_at"])

    outage = Outage.objects.create(
        fault_type=fault_type,
        severity=severity,
        status=OutageStatus.DETECTED,
        substation=substation,
        feeder=feeder,
        transformer=transformer,
        connection=connection,
        detected_at=timezone.now(),
        description=description,
        affected_region=region,
    )

    # Reuse the single shared NetworkX topology service
    graph = build_grid_topology_graph(active_only=True, include_open_connections=False)
    unreachable_ids = find_unreachable_customer_ids(graph)

    if unreachable_ids:
        affected_customers = Customer.objects.filter(id__in=unreachable_ids)
        OutageAffectedCustomer.objects.bulk_create(
            [OutageAffectedCustomer(outage=outage, customer=cust) for cust in affected_customers]
        )

    outage.affected_customers_count = len(unreachable_ids)
    outage.status = OutageStatus.CONFIRMED
    outage.save(update_fields=["affected_customers_count", "status", "updated_at"])
    return outage


def infer_fault_type(
    substation_id: int | None = None,
    feeder_id: int | None = None,
    transformer_id: int | None = None,
    connection_id: int | None = None,
) -> str:
    """Select default FaultType matching the target asset."""
    if substation_id is not None:
        return FaultType.SUBSTATION_FAULT
    if feeder_id is not None:
        return FaultType.FEEDER_FAULT
    if transformer_id is not None:
        return FaultType.TRANSFORMER_FAULT
    return FaultType.CONNECTION_FAULT
