"""API views for Identity and Access Management."""

from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from modules.identity.serializers import UserMeSerializer


class MeView(APIView):
    """Return the currently authenticated user's profile and roles."""

    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        serializer = UserMeSerializer(request.user)
        return Response(serializer.data)
