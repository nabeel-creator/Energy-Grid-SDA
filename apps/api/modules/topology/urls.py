"""URL routing for Grid Topology (`/api/grid/topology/`)."""

from django.urls import path

from modules.topology.views import GridTopologyView

urlpatterns = [
    path("", GridTopologyView.as_view(), name="grid-topology"),
]
