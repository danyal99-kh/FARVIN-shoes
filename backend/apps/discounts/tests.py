"""
تست‌های کد تخفیف FARVIN.
"""

from django.test import TestCase
from django.utils import timezone
from datetime import timedelta
from .models import DiscountCode


class DiscountTests(TestCase):
    def setUp(self):
        now = timezone.now()
        self.discount = DiscountCode.objects.create(
            code="FARVIN10",
            type="percentage",
            value=10,
            starts_at=now,
            ends_at=now + timedelta(days=30),
            min_order_amount=100_000,
            is_active=True,
        )

    def test_discount_valid(self):
        """کد تخفیف معتبر باشد."""
        self.assertTrue(self.discount.is_valid())

    def test_discount_inactive(self):
        """کد غیرفعال معتبر نباشد."""
        self.discount.is_active = False
        self.discount.save()
        self.assertFalse(self.discount.is_valid())

    def test_discount_expired(self):
        """کد منقضی‌شده معتبر نباشد."""
        self.discount.ends_at = timezone.now() - timedelta(days=1)
        self.discount.save()
        self.assertFalse(self.discount.is_valid())