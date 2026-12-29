"""Unit and API tests for Identity, JWT authentication, and role permissions."""

import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.identity.roles import ALL_ROLES, ROLE_CUSTOMER, ROLE_GRID_OPERATOR

User = get_user_model()


@pytest.mark.django_db
def test_setup_roles_command_is_idempotent() -> None:
    call_command("setup_roles")
    call_command("setup_roles")
    group_names = set(Group.objects.values_list("name", flat=True))
    assert set(ALL_ROLES).issubset(group_names)


@pytest.mark.django_db
def test_jwt_login_refresh_and_me_endpoint() -> None:
    call_command("setup_roles")
    user = User.objects.create_user(
        username="operator1",
        email="operator1@example.com",
        password="StrongPassword123!",
    )
    user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))

    client = APIClient()

    # Unauthenticated /api/auth/me/ is rejected
    assert client.get("/api/auth/me/").status_code == 401

    # Invalid credentials rejected
    bad_login = client.post(
        "/api/auth/token/",
        {"username": "operator1", "password": "wrong"},
        format="json",
    )
    assert bad_login.status_code == 401

    # Valid login returns access & refresh tokens
    login_resp = client.post(
        "/api/auth/token/",
        {"username": "operator1", "password": "StrongPassword123!"},
        format="json",
    )
    assert login_resp.status_code == 200
    tokens = login_resp.json()
    assert "access" in tokens
    assert "refresh" in tokens

    # Refresh token returns new access token
    refresh_resp = client.post(
        "/api/auth/token/refresh/",
        {"refresh": tokens["refresh"]},
        format="json",
    )
    assert refresh_resp.status_code == 200
    assert "access" in refresh_resp.json()

    # Authenticated /api/auth/me/ returns user info & roles
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {tokens['access']}")
    me_resp = client.get("/api/auth/me/")
    assert me_resp.status_code == 200
    me_data = me_resp.json()
    assert me_data["username"] == "operator1"
    assert me_data["roles"] == [ROLE_GRID_OPERATOR]


@pytest.mark.django_db
def test_internal_grid_endpoints_block_unauthenticated_and_customers() -> None:
    call_command("setup_roles")
    customer_user = User.objects.create_user(
        username="customer1",
        password="StrongPassword123!",
    )
    customer_user.groups.add(Group.objects.get(name=ROLE_CUSTOMER))

    operator_user = User.objects.create_user(
        username="operator2",
        password="StrongPassword123!",
    )
    operator_user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))

    client = APIClient()

    # 1. Unauthenticated -> 401
    assert client.get("/api/grid/substations/").status_code == 401
    assert client.get("/api/meters/").status_code == 401

    # 2. Customer role -> 403
    client.force_authenticate(user=customer_user)
    assert client.get("/api/grid/substations/").status_code == 403
    assert client.get("/api/meters/").status_code == 403

    # 3. Grid Operator role -> 200
    client.force_authenticate(user=operator_user)
    assert client.get("/api/grid/substations/").status_code == 200
    assert client.get("/api/meters/").status_code == 200
