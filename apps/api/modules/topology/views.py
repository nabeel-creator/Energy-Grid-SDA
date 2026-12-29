"""API views for Grid Topology."""

from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.identity.permissions import IsInternalGridUser
from modules.topology.services import get_grid_topology


class GridTopologyView(APIView):
    """Return the distribution grid topology graph (nodes and edges)."""

    permission_classes = [IsInternalGridUser]

    def get(self, request: Request) -> Response:
        return Response(get_grid_topology())
