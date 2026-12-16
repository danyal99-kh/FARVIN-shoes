from rest_framework import serializers
from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["id", "product_name_snapshot", "color", "size", "quantity", "unit_price", "total_price"]


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "order_number", "user", "guest_name", "guest_mobile", "guest_province",
            "guest_city", "guest_address", "guest_postal_code", "shipping_cost", "discount_amount",
            "subtotal", "total_amount", "status", "payment_status", "cancellation_reason",
            "items", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "order_number", "user", "status", "payment_status", "created_at", "updated_at"]