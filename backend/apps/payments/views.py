from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.db import models

from .models import PaymentTransaction
from apps.orders.models import Order


class PaymentViewSet(viewsets.ViewSet):
    permission_classes = [IsAuthenticated]

    def list(self, request):
        qs = PaymentTransaction.objects.filter(order__user=request.user).order_by("-created_at")
        data = [
            {
                "id": t.id,
                "order_number": t.order.order_number,
                "transaction_id": t.transaction_id,
                "amount": t.amount,
                "status": t.status,
                "created_at": t.created_at,
            }
            for t in qs
        ]
        return Response({"success": True, "transactions": data})

    @action(detail=False, methods=["post"])
    def initiate(self, request):
        """
        شروع فرآیند پرداخت (.placeholder — در نسخه ۱ هیچ درگاه واقعی وصل نمی‌شود).
        """
        order_id = request.data.get("order_id")
        order = get_object_or_404(Order, id=order_id, user=request.user)

        import uuid
        tx_id = f"FARVIN-{uuid.uuid4().hex[:16].upper()}"

        with transaction.atomic():
            tx = PaymentTransaction.objects.create(
                order=order,
                transaction_id=tx_id,
                amount=order.total_amount,
                status="pending",
                provider="placeholder",
            )
            order.payment_status = "pending"
            order.status = "awaiting_payment"
            order.save()

        return Response({
            "success": True,
            "transaction_id": tx.transaction_id,
            "amount": tx.amount,
            "status": tx.status,
            "message": "در نسخه ۱ پرداخت simulating است؛ درگاه واقعی وصل نشده است.",
        })

    @action(detail=False, methods=["post"])
    def callback(self, request):
        """
        Callback درگاه (placeholder). در نسخه واقعی، امضای درگاه تایید می‌شود.
        """
        tx_id = request.data.get("transaction_id")
        status_value = request.data.get("status")  # successful / failed / cancelled

        tx = get_object_or_404(PaymentTransaction, transaction_id=tx_id)

        # Idempotency: اگر قبلاً پردازش شده است، دوباره تغییر نمی‌دهیم
        if tx.status != "pending":
            return Response({"success": True, "message": "تراکنش قبلاً پردازش شده است."})

        tx.callback_data = request.data
        tx.status = status_value or "failed"
        tx.save()

        order = tx.order
        if tx.status == "successful":
            order.payment_status = "successful"
            order.status = "pending_review"
            order.save()
        else:
            order.payment_status = tx.status
            # آزادسازی رزرو موجودی در صورت ناموفق/لغو
            from apps.catalog.models import ProductVariant
            for item in order.items.all():
                variant = item.variant
                variant.reserved_stock = models.F("reserved_stock") - item.quantity
                variant.save(update_fields=["reserved_stock"])
            order.save()

        return Response({"success": True, "transaction_id": tx.transaction_id, "status": tx.status})