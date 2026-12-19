from django.utils import timezone
from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response

from .models import Banner
from .serializers import BannerSerializer


class BannerViewSet(viewsets.ModelViewSet):
    queryset = Banner.objects.all().order_by("sort_order", "-start_date")
    serializer_class = BannerSerializer
    permission_classes = [IsAdminUser]
    pagination_class = None

    def get_permissions(self):
        if self.action == "active":
            return [AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        if self.action == "active":
            return Banner.objects.filter(is_active=True)
        return super().get_queryset()

    @action(detail=False, methods=["get"], url_path="active")
    def active(self, request):
        now = timezone.now()
        qs = self.get_queryset().filter(
            is_active=True, start_date__lte=now, end_date__gte=now
        ).order_by("sort_order")
        data = []
        for b in qs:
            try:
                desktop = b.image_desktop.url if b.image_desktop else ""
            except ValueError:
                desktop = ""
            try:
                mobile = b.image_mobile.url if b.image_mobile else desktop
            except ValueError:
                mobile = desktop
            data.append({
                "id": b.id,
                "title": b.title,
                "image_desktop": desktop,
                "image_mobile": mobile,
                "link_url": b.link_url,
                "placement": b.placement,
                "start_date": b.start_date,
                "end_date": b.end_date,
                "sort_order": b.sort_order,
            })
        return Response({"success": True, "banners": data})
