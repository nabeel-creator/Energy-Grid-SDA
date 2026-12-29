"""URL routing for Billing (`/api/billing/`)."""

from django.urls import path

from modules.billing.views import GenerateBillView

urlpatterns = [
    path("generate/", GenerateBillView.as_view(), name="billing-generate"),
]
