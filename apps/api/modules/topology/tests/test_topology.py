"""Unit and API tests for NetworkX Grid Topology generation."""

from decimal import Decimal

import networkx as nx
import pytest
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.management import call_command
from rest_framework.test import APIClient

from modules.assets.models import Customer, Feeder, Substation, Transformer
from modules.identity.roles import ROLE_CUSTOMER, ROLE_GRID_OPERATOR
from modules.topology.services import build_grid_topology_graph, get_grid_topology

User = get_user_model()


@pytest.mark.django_db
def test_empty_topology_returns_empty_nodes_and_edges() -> None:
    payload = get_grid_topology()
    assert payload == {"nodes": [], "edges": []}


@pytest.mark.django_db
def test_topology_graph_reflects_asset_hierarchy() -> None:
    sub = Substation.objects.create(
        code="SUB-1",
        name="Substation A",
        region="North",
        capacity_mw=Decimal("100.00"),
    )
    feeder = Feeder.objects.create(
        code="FDR-1",
        name="Feeder A1",
        substation=sub,
        capacity_mw=Decimal("30.00"),
    )
    trf = Transformer.objects.create(
        code="TRF-1",
        name="Transformer A1",
        feeder=feeder,
        rated_capacity_kva=Decimal("500.00"),
    )
    cust = Customer.objects.create(
        customer_number="CUST-1",
        display_name="Customer A1",
        transformer=trf,
    )

    graph = build_grid_topology_graph()
    assert isinstance(graph, nx.Graph)
    assert graph.number_of_nodes() == 4
    assert graph.number_of_edges() == 3
    assert nx.is_connected(graph)
    assert nx.shortest_path(
        graph,
        f"substation-{sub.id}",
        f"customer-{cust.id}",
    ) == [
        f"substation-{sub.id}",
        f"feeder-{feeder.id}",
        f"transformer-{trf.id}",
        f"customer-{cust.id}",
    ]


@pytest.mark.django_db
def test_topology_endpoint_permissions_and_payload() -> None:
    call_command("setup_roles")
    sub = Substation.objects.create(
        code="SUB-2",
        name="Substation B",
        region="South",
        capacity_mw=Decimal("80.00"),
    )
    feeder = Feeder.objects.create(
        code="FDR-2",
        name="Feeder B1",
        substation=sub,
        capacity_mw=Decimal("20.00"),
    )

    customer_user = User.objects.create_user(username="cust_topo", password="pw")
    customer_user.groups.add(Group.objects.get(name=ROLE_CUSTOMER))

    operator_user = User.objects.create_user(username="op_topo", password="pw")
    operator_user.groups.add(Group.objects.get(name=ROLE_GRID_OPERATOR))

    client = APIClient()

    # Unauthenticated -> 401
    assert client.get("/api/grid/topology/").status_code == 401

    # Customer -> 403
    client.force_authenticate(user=customer_user)
    assert client.get("/api/grid/topology/").status_code == 403

    # Grid Operator -> 200
    client.force_authenticate(user=operator_user)
    resp = client.get("/api/grid/topology/")
    assert resp.status_code == 200
    data = resp.json()
    assert len(data["nodes"]) == 2
    assert len(data["edges"]) == 1
    assert data["edges"][0] == {
        "source": f"substation-{sub.id}",
        "target": f"feeder-{feeder.id}",
    }
