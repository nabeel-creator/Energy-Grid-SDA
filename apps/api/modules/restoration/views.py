"""API views for Capacity-Constrained Restoration Planning."""

from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.identity.permissions import IsInternalGridUser
from modules.outages.models import Outage
from modules.restoration.models import RestorationPlan
from modules.restoration.serializers import (
    GenerateRestorationPlanSerializer,
    RestorationPlanSerializer,
)
from modules.restoration.services import (
    PlanStateError,
    SafetyValidationError,
    approve_restoration_plan,
    execute_restoration_plan,
    generate_restoration_plans,
)


class OutageRestorationPlanCreateView(APIView):
    """POST /api/outages/{id}/restoration-plan/ - Generate greedy/OR-Tools restoration plans."""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request, pk: int) -> Response:
        outage = get_object_or_404(Outage, pk=pk)
        serializer = GenerateRestorationPlanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        plans = generate_restoration_plans(
            outage_id=outage.id,
            algorithm=data["algorithm"],
            max_switches=data["max_switches"],
        )
        return Response(
            RestorationPlanSerializer(plans, many=True).data,
            status=status.HTTP_201_CREATED,
        )


class RestorationPlanListView(generics.ListAPIView):
    """GET /api/restoration/plans/ - List restoration plans."""

    serializer_class = RestorationPlanSerializer
    permission_classes = [IsInternalGridUser]

    def get_queryset(self):
        qs = RestorationPlan.objects.prefetch_related(
            "steps__transformer",
            "steps__connection",
            "switching_orders__switch",
        ).all()
        outage_id = self.request.query_params.get("outage")
        if outage_id:
            qs = qs.filter(outage_id=outage_id)
        return qs


class RestorationPlanDetailView(generics.RetrieveAPIView):
    """GET /api/restoration/plans/{id}/ - Retrieve a single restoration plan."""

    queryset = RestorationPlan.objects.prefetch_related(
        "steps__transformer",
        "steps__connection",
        "switching_orders__switch",
    )
    serializer_class = RestorationPlanSerializer
    permission_classes = [IsInternalGridUser]


class RestorationPlanApproveView(APIView):
    """POST /api/restoration/plans/{id}/approve/ - Approve a draft restoration plan."""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request, pk: int) -> Response:
        get_object_or_404(RestorationPlan, pk=pk)
        try:
            plan = approve_restoration_plan(plan_id=pk, user=request.user)
        except PlanStateError as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(RestorationPlanSerializer(plan).data)


class RestorationPlanExecuteView(APIView):
    """POST /api/restoration/plans/{id}/execute/ - Validate via safety service & execute."""

    permission_classes = [IsInternalGridUser]

    def post(self, request: Request, pk: int) -> Response:
        get_object_or_404(RestorationPlan, pk=pk)
        try:
            plan = execute_restoration_plan(plan_id=pk, user=request.user)
        except (PlanStateError, SafetyValidationError) as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(RestorationPlanSerializer(plan).data)
