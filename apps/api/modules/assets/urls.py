"""URL routing for Grid Assets (`/api/grid/`)."""

from django.urls import include, path
from rest_framework.routers import DefaultRouter

from modules.assets.views import (
    CustomerViewSet,
    FeederViewSet,
    SubstationViewSet,
    TransformerViewSet,
)

router = DefaultRouter()
router.register("substations", SubstationViewSet, basename="substation")
router.register("feeders", FeederViewSet, basename="feeder")
router.register("transformers", TransformerViewSet, basename="transformer")
router.register("customers", CustomerViewSet, basename="customer")

urlpatterns = [
    path("", include(router.urls)),
]
