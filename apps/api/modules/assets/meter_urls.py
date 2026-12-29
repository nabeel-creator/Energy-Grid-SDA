"""URL routing for Smart Meters (`/api/meters/`)."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from modules.assets.views import MeterViewSet

router = DefaultRouter()
router.register("", MeterViewSet, basename="meter")

urlpatterns = [
    path("", include(router.urls)),
]
