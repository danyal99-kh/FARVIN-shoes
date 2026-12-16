from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone

from .models import Banner


class BannerViewSet(viewsets.ModelViewSet):
    queryset = Banner.objects.all()
    permission_classes = [IsAdminUser]

    def get_permissions(self):
        if self.action == "active":
            return [AllowAny()]
        return super().get_permissions()

    @action(detail=False, methods=["get"], url_path="active")
    def active(self, request):
        now = timezone.now()
        qs = self.get_queryset().filter(is_active=True, start_date__lte=now, end_date__gte=now).order_by("sort_order")
        data = [
            {
                "id": b.id,
                "title": b.title,
                "image_desktop": b.image_desktop.url if b.image_desktop else "",
                "image_mobile": b.image_mobile.url if b.image_mobile else (b.image_desktop.url if b.image_desktop else ""),
                "link_url": b.link_url,
                "placement": b.placement,
            }
            for b in qs
        ]
        return Response({"success": True, "banners": data})