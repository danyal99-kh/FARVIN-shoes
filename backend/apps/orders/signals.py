"""
سیگنال‌های اپ سفارشات FARVIN.
هنگام ایجاد سفارش جدید، اعلان بلادرنگ به مدیران broadcast می‌شود.
"""

from django.db.models.signals import post_save
from django.dispatch import receiver
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync
from .models import Order


@receiver(post_save, sender=Order)
def notify_new_order(sender, instance, created, **kwargs):
    """
    هنگام ثبت سفارش جدید، اعلان به گروه مدیران ارسال می‌شود.
    """
    if not created:
        return

    channel_layer = get_channel_layer()
    if channel_layer is None:
        return

    async_to_sync(channel_layer.group_send)(
        "admin_orders",
        {
            "type": "order.created",
            "order_number": instance.order_number,
            "total_amount": instance.total_amount,
            "customer_name": instance.guest_name or (
                instance.user.get_full_name() if instance.user else ""
            ),
            "created_at": instance.created_at.isoformat(),
        },
    )