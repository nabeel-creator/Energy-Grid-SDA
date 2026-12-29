"""Unit and API tests for Grid Asset Management (Substation -> Feeder -> Transformer -> Customer -> Meter)."""

from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction
from rest_framework.test import APIClient

from modules.assets.models import (
    AssetStatus,
    Customer,
    CustomerCategory,
    Feeder,
    Meter,
    Substation,
    Transformer,
)
from modules.identity.roles import ROLE_GRID_OPERATOR


def _authenticated_operator_client() -> APIClient:
    user = get_user_model().objects.create_user(
        username="test_operator",
        password="test-password-123",
    )
    group, _ = Group.objects.get_or_create(name=ROLE_GRID_OPERATOR)
    user.groups.add(group)
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.mark.django_db
def test_substation_rejects_non_positive_capacity() -> None:
    substation = Substation(
        code="SUB-BAD",
        name="Invalid Substation",
        region="North",
        capacity_mw=Decimal("0.00"),
    )
    with pytest.raises(ValidationError):
        substation.full_clean()


@pytest.mark.django_db
def test_unique_constraints_across_asset_hierarchy() -> None:
    sub = Substation.objects.create(
        code="SUB-01",
        name="North Substation",
        region="North",
        capacity_mw=Decimal("50.00"),
    )
    with pytest.raises(IntegrityError), transaction.atomic():
        Substation.objects.create(
            code="SUB-01",
            name="Duplicate Substation",
            region="North",
            capacity_mw=Decimal("25.00"),
        )

    feeder = Feeder.objects.create(
        code="FDR-01",
        name="Feeder 1",
        substation=sub,
        capacity_mw=Decimal("15.00"),
    )
    transformer = Transformer.objects.create(
        code="TRF-01",
        name="Transformer 1",
        feeder=feeder,
        rated_capacity_kva=Decimal("500.00"),
    )
    customer = Customer.objects.create(
        customer_number="CUST-0001",
        display_name="Synthetic Household 1",
        transformer=transformer,
        customer_category=CustomerCategory.RESIDENTIAL,
    )
    Meter.objects.create(serial_number="MTR-0001", customer=customer)

    # Customer can only have one meter (OneToOneField)
    with pytest.raises(IntegrityError), transaction.atomic():
        Meter.objects.create(serial_number="MTR-0002", customer=customer)


@pytest.mark.django_db
def test_grid_asset_crud_and_filtering_apis() -> None:
    client = _authenticated_operator_client()

    # 1. Create Substation
    sub_resp = client.post(
        "/api/grid/substations/",
        {
            "code": "SUB-A",
            "name": "Alpha Substation",
            "region": "Central",
            "capacity_mw": "100.00",
            "status": AssetStatus.ACTIVE,
        },
        format="json",
    )
    assert sub_resp.status_code == 201
    sub_id = sub_resp.json()["id"]

    # 2. Create Feeder
    feeder_resp = client.post(
        "/api/grid/feeders/",
        {
            "code": "FDR-A1",
            "name": "Feeder A1",
            "substation": sub_id,
            "capacity_mw": "25.00",
        },
        format="json",
    )
    assert feeder_resp.status_code == 201
    assert feeder_resp.json()["substation_code"] == "SUB-A"
    feeder_id = feeder_resp.json()["id"]

    # 3. Create Transformer
    trf_resp = client.post(
        "/api/grid/transformers/",
        {
            "code": "TRF-A1",
            "name": "Transformer A1",
            "feeder": feeder_id,
            "rated_capacity_kva": "750.00",
        },
        format="json",
    )
    assert trf_resp.status_code == 201
    trf_id = trf_resp.json()["id"]

    # 4. Create Customer
    cust_resp = client.post(
        "/api/grid/customers/",
        {
            "customer_number": "CUST-100",
            "display_name": "Synthetic Commercial 100",
            "transformer": trf_id,
            "customer_category": CustomerCategory.COMMERCIAL,
        },
        format="json",
    )
    assert cust_resp.status_code == 201
    cust_id = cust_resp.json()["id"]

    # 5. Create Meter
    meter_resp = client.post(
        "/api/meters/",
        {
            "serial_number": "MTR-100",
            "customer": cust_id,
            "status": AssetStatus.ACTIVE,
        },
        format="json",
    )
    assert meter_resp.status_code == 201
    assert meter_resp.json()["customer_number"] == "CUST-100"

    # 6. List with pagination & filtering
    list_resp = client.get("/api/grid/substations/?region=Central&search=Alpha")
    assert list_resp.status_code == 200
    assert list_resp.json()["count"] == 1

    # 7. Patch Substation
    patch_resp = client.patch(
        f"/api/grid/substations/{sub_id}/",
        {"status": AssetStatus.MAINTENANCE},
        format="json",
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["status"] == AssetStatus.MAINTENANCE

    # 8. Protected delete returns 409 Conflict when child Feeder exists
    del_resp = client.delete(f"/api/grid/substations/{sub_id}/")
    assert del_resp.status_code == 409


@pytest.mark.django_db
def test_invalid_asset_relationship_returns_400() -> None:
    client = _authenticated_operator_client()
    resp = client.post(
        "/api/grid/feeders/",
        {
            "code": "FDR-ORPHAN",
            "name": "Orphan Feeder",
            "substation": 99999,
            "capacity_mw": "10.00",
        },
        format="json",
    )
    assert resp.status_code == 400
    assert "substation" in resp.json()
