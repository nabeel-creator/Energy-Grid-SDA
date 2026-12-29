"""URL routing for Demand Response (`/api/demand-response/`)."""

from django.urls import path

from modules.demand_response.views import (
    DemandResponseEventActivateView,
    DemandResponseEventDetailView,
    DemandResponseEventListCreateView,
)

urlpatterns = [
    path("events/", DemandResponseEventListCreateView.as_view(), name="dr-event-list-create"),
    path("events/<int:pk>/", DemandResponseEventDetailView.as_view(), name="dr-event-detail"),
    path(
        "events/<int:pk>/activate/",
        DemandResponseEventActivateView.as_view(),
        name="dr-event-activate",
    ),
]
