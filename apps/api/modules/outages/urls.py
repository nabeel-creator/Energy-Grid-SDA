"""URL routing for Outage Management (`/api/outages/`)."""

from django.urls import path

from modules.outages.views import (
    OutageAffectedCustomersView,
    OutageDetailView,
    OutageListCreateView,
)
from modules.restoration.views import OutageRestorationPlanCreateView

urlpatterns = [
    path("", OutageListCreateView.as_view(), name="outage-list-create"),
    path("<int:pk>/", OutageDetailView.as_view(), name="outage-detail"),
    path(
        "<int:pk>/affected-customers/",
        OutageAffectedCustomersView.as_view(),
        name="outage-affected-customers",
    ),
    path(
        "<int:pk>/restoration-plan/",
        OutageRestorationPlanCreateView.as_view(),
        name="outage-restoration-plan",
    ),
]
