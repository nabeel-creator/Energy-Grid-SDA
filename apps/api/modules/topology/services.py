"""NetworkX grid topology construction and traversal service backed by PostgreSQL."""

from typing import Any

import networkx as nx

from modules.assets.models import AssetStatus, Customer, Feeder, Substation, Transformer
from modules.topology.models import GridConnection


def build_grid_topology_graph(
    active_only: bool = False,
    include_open_connections: bool = False,
) -> nx.Graph:
    """
    Load grid assets and connections from the database and construct an undirected NetworkX graph.

    Hierarchy + Switchable Connections:
        Substation -- Feeder -- Transformer -- Customer
        (+ GridConnection edges when active/non-faulted and closed or include_open_connections=True)
    """
    graph = nx.Graph()

    substations = Substation.objects.all()
    feeders = Feeder.objects.select_related("substation").all()
    transformers = Transformer.objects.select_related("feeder").all()
    customers = Customer.objects.select_related("transformer").all()

    if active_only:
        substations = substations.filter(status=AssetStatus.ACTIVE)
        feeders = feeders.filter(status=AssetStatus.ACTIVE)
        transformers = transformers.filter(status=AssetStatus.ACTIVE)
        customers = customers.filter(status=AssetStatus.ACTIVE)

    for substation in substations:
        graph.add_node(
            f"substation-{substation.id}",
            type="substation",
            label=substation.name,
            code=substation.code,
            status=substation.status,
            region=substation.region,
        )

    for feeder in feeders:
        feeder_node = f"feeder-{feeder.id}"
        sub_node = f"substation-{feeder.substation_id}"
        graph.add_node(
            feeder_node,
            type="feeder",
            label=feeder.name,
            code=feeder.code,
            status=feeder.status,
        )
        if not active_only or graph.has_node(sub_node):
            graph.add_edge(sub_node, feeder_node)

    for transformer in transformers:
        transformer_node = f"transformer-{transformer.id}"
        fdr_node = f"feeder-{transformer.feeder_id}"
        graph.add_node(
            transformer_node,
            type="transformer",
            label=transformer.name,
            code=transformer.code,
            status=transformer.status,
        )
        if not active_only or graph.has_node(fdr_node):
            graph.add_edge(fdr_node, transformer_node)

    for customer in customers:
        customer_node = f"customer-{customer.id}"
        trf_node = f"transformer-{customer.transformer_id}"
        graph.add_node(
            customer_node,
            type="customer",
            label=customer.display_name,
            code=customer.customer_number,
            status=customer.status,
        )
        if not active_only or graph.has_node(trf_node):
            graph.add_edge(trf_node, customer_node)

    connections = GridConnection.objects.select_related("switch").all()
    for conn in connections:
        if conn.is_faulted or conn.status != AssetStatus.ACTIVE:
            continue
        is_closed = hasattr(conn, "switch") and conn.switch.is_closed
        if not include_open_connections and conn.is_normally_open and not is_closed:
            continue
        if graph.has_node(conn.source_node) and graph.has_node(conn.target_node):
            graph.add_edge(
                conn.source_node,
                conn.target_node,
                connection_id=conn.id,
                connection_code=conn.code,
                capacity_mw=float(conn.capacity_mw),
                is_closed=is_closed,
            )

    return graph


def find_energized_nodes(graph: nx.Graph) -> set[str]:
    """Traverse the graph via NetworkX BFS from all active substation nodes."""
    energized: set[str] = set()
    substation_nodes = [
        node_id
        for node_id, attrs in graph.nodes(data=True)
        if attrs.get("type") == "substation" and attrs.get("status") == AssetStatus.ACTIVE
    ]
    for sub_node in substation_nodes:
        if sub_node in energized:
            continue
        bfs_tree = nx.bfs_tree(graph, sub_node)
        energized.update(bfs_tree.nodes())
    return energized


def find_unreachable_customer_ids(graph: nx.Graph) -> list[int]:
    """Return database IDs of customers that have no valid path to an active substation."""
    energized = find_energized_nodes(graph)
    unreachable_ids: list[int] = []
    for node_id, attrs in graph.nodes(data=True):
        if attrs.get("type") == "customer" and node_id not in energized:
            unreachable_ids.append(int(node_id.split("-", 1)[1]))
    return sorted(unreachable_ids)


def serialize_topology_graph(graph: nx.Graph) -> dict[str, list[dict[str, Any]]]:
    """Convert a NetworkX topology graph into a JSON-serializable nodes/edges payload."""
    nodes = [
        {
            "id": node_id,
            "type": attrs.get("type"),
            "label": attrs.get("label"),
            "code": attrs.get("code"),
            "status": attrs.get("status"),
        }
        for node_id, attrs in graph.nodes(data=True)
    ]
    edges = [
        {
            "source": source,
            "target": target,
        }
        for source, target in graph.edges()
    ]
    return {"nodes": nodes, "edges": edges}


def get_grid_topology() -> dict[str, list[dict[str, Any]]]:
    """Build and serialize the current distribution grid topology."""
    graph = build_grid_topology_graph()
    return serialize_topology_graph(graph)
