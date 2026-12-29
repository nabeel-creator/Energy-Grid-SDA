"""URL routing for Load Forecasting (`/api/forecasts/`)."""

from django.urls import path

from modules.forecasting.views import GenerateForecastView, LoadForecastListView

urlpatterns = [
    path("load/", LoadForecastListView.as_view(), name="forecasts-load"),
    path("generate/", GenerateForecastView.as_view(), name="forecasts-generate"),
]
