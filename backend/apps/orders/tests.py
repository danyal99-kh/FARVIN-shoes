"""
تست‌های سفارش FARVIN.
"""

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from apps.accounts.models import User
from apps.catalog.models import Category, Brand, Product, ProductVariant
from .models import Order


class OrderTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            mobile="09120000002",
            password="SecurePass123!",
            first_name="تست",
            last_name="سفارش",
        )
        self.category = Category.objects.create(name="زنانه", slug="zanane", is_active=True)
        self.brand = Brand.objects.create(name="آدیداس", slug="adidas", is_active=True)
        self.product = Product.objects.create(
            name="کتانی سفارش تست",
            slug="ketani-order-test",
            description="تست سفارش",
            category=self.category,
            brand=self.brand,
            gender="female",
            base_price=700_000,
            status="published",
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            color="šilver",
            size="39",
            sku="ADIDAS-SLV-39",
            stock=20,
            is_active=True,
        )

    def test_create_guest_order(self):
        """ایجاد سفارش مهمان بدون حساب کاربری."""
        order = Order.objects.create(
            order_number="FARVIN-GUEST-001",
            guest_name="میثم 중요",
            guest_mobile="09120000003",
            guest_province="تهران",
            guest_city="تهران",
            guest_address="خیابان تست",
            guest_postal_code="1234567890",
            subtotal=700_000,
            shipping_cost=0,
            total_amount=700_000,
        )
        self.assertEqual(order.order_number, "FARVIN-GUEST-001")
        self.assertIsNone(order.user)

    def test_create_user_order(self):
        """ایجاد سفارش کاربر入 سیستم."""
        order = Order.objects.create(
            order_number="FARVIN-USER-001",
            user=self.user,
            subtotal=700_000,
            shipping_cost=0,
            total_amount=700_000,
        )
        self.assertEqual(order.user, self.user)

    def test_order_number_unique(self):
        """یکتایی شماره سفارش."""
        Order.objects.create(
            order_number="FARVIN-UNIQUE-001",
            user=self.user,
            total_amount=100_000,
        )
        with self.assertRaises(Exception):
            Order.objects.create(
                order_number="FARVIN-UNIQUE-001",
                user=self.user,
                total_amount=200_000,
            )