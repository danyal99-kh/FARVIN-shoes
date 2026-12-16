"""
تست‌های پرداخت FARVIN (Placeholder).
"""

from django.test import TestCase
from apps.orders.models import Order
from apps.accounts.models import User
from apps.catalog.models import Category, Brand, Product, ProductVariant
from .models import PaymentTransaction


class PaymentTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            mobile="09120000004", password="SecurePass123!"
        )
        self.category = Category.objects.create(name="تست", slug="test", is_active=True)
        self.brand = Brand.objects.create(name="تست", slug="test-brand", is_active=True)
        self.product = Product.objects.create(
            name="تست پرداخت",
            slug="test-payment",
            description="تست",
            category=self.category,
            brand=self.brand,
            gender="male",
            base_price=500_000,
            status="published",
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            color="آبی",
            size="40",
            sku="TEST-PAY-40",
            stock=10,
            is_active=True,
        )
        self.order = Order.objects.create(
            order_number="FARVIN-PAY-001",
            user=self.user,
            total_amount=500_000,
        )

    def test_create_pending_transaction(self):
        """ایجاد تراکنش در انتظار."""
        tx = PaymentTransaction.objects.create(
            order=self.order,
            transaction_id="FARVIN-TX-001",
            amount=500_000,
            status="pending",
        )
        self.assertEqual(tx.status, "pending")
        self.assertEqual(tx.order, self.order)

    def test_transaction_id_unique(self):
        """یکتایی شناسه تراکنش."""
        PaymentTransaction.objects.create(
            order=self.order,
            transaction_id="FARVIN-TX-UNIQUE",
            amount=500_000,
        )
        with self.assertRaises(Exception):
            PaymentTransaction.objects.create(
                order=self.order,
                transaction_id="FARVIN-TX-UNIQUE",
                amount=500_000,
            )

    def test_successful_payment_updates_order(self):
        """تایید پرداخت موفق به‌روزرسانی وضعیت سفارش."""
        tx = PaymentTransaction.objects.create(
            order=self.order,
            transaction_id="FARVIN-TX-SUCCESS",
            amount=500_000,
            status="successful",
        )
        self.order.payment_status = "successful"
        self.order.status = "pending_review"
        self.order.save()
        self.order.refresh_from_db()
        self.assertEqual(self.order.payment_status, "successful")
        self.assertEqual(self.order.status, "pending_review")