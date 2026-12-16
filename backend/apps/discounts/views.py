from rest_framework import viewsets
from rest_framework.permissions import IsAdminUser, AllowAny
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import DiscountCode


class DiscountCodeViewSet(viewsets.ModelViewSet):
    queryset = DiscountCode.objects.all()
    permission_classes = [IsAdminUser]

    def get_permissions(self):
        if self.action == "validate":
            return [AllowAny()]
        return super().get_permissions()

    @action(detail=False, methods=["post"], url_path="validate")
    def validate(self, request):
        code = request.data.get("code")
        amount = request.data.get("amount", 0)

        try:
            discount = DiscountCode.objects.get(code__iexact=code)
        except DiscountCode.DoesNotExist:
            return Response({"success": False, "error": "کد تخفیف نامعتبر است."}, status=400)

        if not discount.is_valid():
            return Response({"success": False, "error": "کد تخفیف منقضی شده یا غیرفعال است."}, status=400)

        if amount < discount.min_order_amount:
            return Response({"success": False, "error": f"حداقل مبلغ برای استفاده {discount.min_order_amount} تومان است."}, status=400)

        if discount.type == "percentage":
            discount_amount = int(amount * discount.value / 100)
        else:
            discount_amount = discount.value

        discount_amount = min(discount_amount, amount)

        return Response({
            "success": True,
            "code": discount.code,
            "type": discount.type,
            "value": discount.value,
            "discount_amount": discount_amount,
            "final_amount": max(amount - discount_amount, 0),
        })