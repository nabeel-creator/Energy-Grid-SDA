"""URL routing for Restoration Planning (`/api/restoration/`)."""

from django.urls import path

from modules.restoration.views import (
    RestorationPlanApproveView,
    RestorationPlanDetailView,
    RestorationPlanExecuteView,
    RestorationPlanListView,
)

urlpatterns = [
    path("plans/", RestorationPlanListView.as_view(), name="restoration-plan-list"),
    path("plans/<int:pk>/", RestorationPlanDetailView.as_view(), name="restoration-plan-detail"),
    path(
        "plans/<int:pk>/approve/",
        RestorationPlanApproveView.as_view(),
        name="restoration-plan-approve",
    ),
    path(
        "plans/<int:pk>/execute/",
        RestorationPlanExecuteView.as_view(),
        name="restoration-plan-execute",
    ),
]
