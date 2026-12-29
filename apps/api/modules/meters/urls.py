"""URL routing for Smart Meter Readings (`/api/meters/readings/`)."""

from django.urls import path

from modules.meters.views import MeterReadingListCreateView

urlpatterns = [
    path("", MeterReadingListCreateView.as_view(), name="meter-readings"),
]
