"""Root URL configuration for the National Energy Grid API."""

from django.contrib import admin
from django.urls import include, path

from common.dashboard_views import DashboardSummaryView, SystemStatusView
from common.views import HealthCheckView
from modules.billing.views import CustomerBillsListView, TariffListCreateView

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", HealthCheckView.as_view(), name="api-health"),
    path("api/dashboard/summary/", DashboardSummaryView.as_view(), name="dashboard-summary"),
    path("api/system/status/", SystemStatusView.as_view(), name="system-status"),
    path("api/auth/", include("modules.identity.urls")),
    path("api/grid/topology/", include("modules.topology.urls")),
    path("api/grid/", include("modules.assets.urls")),
    path("api/meters/readings/", include("modules.meters.urls")),
    path("api/meters/", include("modules.assets.meter_urls")),
    path("api/forecasts/", include("modules.forecasting.urls")),
    path("api/outages/", include("modules.outages.urls")),
    path("api/restoration/", include("modules.restoration.urls")),
    path("api/der/", include("modules.der.urls")),
    path("api/demand-response/", include("modules.demand_response.urls")),
    path("api/tariffs/", TariffListCreateView.as_view(), name="tariff-list-create"),
    path("api/customers/<int:pk>/bills/", CustomerBillsListView.as_view(), name="customer-bills"),
    path("api/billing/", include("modules.billing.urls")),
]
