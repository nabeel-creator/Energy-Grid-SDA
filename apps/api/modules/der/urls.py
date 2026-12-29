"""URL routing for DER Management (`/api/der/`)."""

from django.urls import path

from modules.der.views import (
    DERDispatchListView,
    DERUnitDetailView,
    DERUnitDispatchView,
    DERUnitListCreateView,
)

urlpatterns = [
    path("units/", DERUnitListCreateView.as_view(), name="der-unit-list-create"),
    path("units/<int:pk>/", DERUnitDetailView.as_view(), name="der-unit-detail"),
    path("units/<int:pk>/dispatch/", DERUnitDispatchView.as_view(), name="der-unit-dispatch"),
    path("dispatches/", DERDispatchListView.as_view(), name="der-dispatch-list"),
]
