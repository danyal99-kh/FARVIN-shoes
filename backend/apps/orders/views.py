from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, IsAdminUser
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404

from .models import Order
from .serializers import OrderSerializer


class IsAdminOrOwner(IsAuthenticated):
    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True
        return obj.user_id == request.user.id


class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = OrderSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if self.request.user.is_staff:
            return Order.objects.all().prefetch_related("items")
        return Order.objects.filter(user=self.request.user).prefetch_related("items")

    @action(detail=True, methods=["post"], permission_classes=[IsAdminUser])
    def cancel(self, request, pk=None):
        order = self.get_object()
        order.status = "cancelled"
        order.cancellation_reason = request.data.get("reason", "")
        order.payment_status = "refunded" if order.payment_status == "successful" else order.payment_status
        order.save()
        return Response({"success": True, "order": OrderSerializer(order).data})

    @action(detail=False, methods=["get"], permission_classes=[IsAdminUser])
    def new_orders(self, request):
        """سفارش‌های جدید برای اعلان بلادرنگ پنل مدیریت."""
        qs = self.get_queryset().filter(status="awaiting_payment", payment_status="pending").order_by("-created_at")[:20]
        serializer = self.get_serializer(qs, many=True)
        return Response({"success": True, "orders": serializer.data})