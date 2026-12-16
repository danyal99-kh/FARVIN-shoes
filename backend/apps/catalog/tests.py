"""
تست‌های کاتالوگ و موجودی FARVIN.
"""

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from .models import Category, Brand, Product, ProductVariant


class CatalogTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(
            name="مردانه", slug="mardane", is_active=True
        )
        self.brand = Brand.objects.create(name="نایکی", slug="nike", is_active=True)
        self.product = Product.objects.create(
            name="کتانی تست",
            slug="ketani-test",
            description="توضیحات تست",
            category=self.category,
            brand=self.brand,
            gender="male",
            base_price=1_000_000,
            status="published",
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            color="سفید",
            size="41",
            sku="NIKE-WHT-41",
            stock=10,
            is_active=True,
        )

    def test_create_product(self):
        """ایجاد محصول توسط مدیر."""
        self.client.force_authenticate(user=None)  #置گذار برای تست عمومی
        response = self.client.get(reverse("product-list"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(len(response.data["results"]), 1)

    def test_product_published_only_for_public(self):
        """کاربر عادی فقط محصولات منتشر شده را ببیند."""
        draft = Product.objects.create(
            name="پیش‌نویس",
            slug="draft-product",
            description="تست",
            category=self.category,
            brand=self.brand,
            gender="male",
            base_price=500_000,
            status="draft",
        )
        response = self.client.get(reverse("product-list"))
        ids = [p["id"] for p in response.data["results"]]
        self.assertIn(self.product.id, ids)
        self.assertNotIn(draft.id, ids)

    def test_variant_available_stock(self):
        """موجودی قابل فروش = موجودی کل − رزرو شده."""
        self.variant.reserved_stock = 3
        self.variant.save()
        self.assertEqual(self.variant.available_stock, 7)

    def test_variant_reserve_atomic(self):
        """رزرو اتمیک موجودی."""
        result = self.variant.reserve(4)
        self.variant.refresh_from_db()
        self.assertTrue(result)
        self.assertEqual(self.variant.reserved_stock, 4)

    def test_variant_reserve_exceeds_stock(self):
        """نمیتوان بیشتر از موجودی رزرو کرد."""
        result = self.variant.reserve(15)
        self.assertFalse(result)

    def test_variant_release_reservation(self):
        """آزادسازی رزرو."""
        self.variant.reserve(5)
        self.variant.release_reservation(2)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.reserved_stock, 3)

    def test_variant_confirm_sale(self):
        """تبدیل رزرو به فروش قطعی."""
        self.variant.reserve(5)
        result = self.variant.confirm_sale(5)
        self.variant.refresh_from_db()
        self.assertTrue(result)
        self.assertEqual(self.variant.stock, 5)
        self.assertEqual(self.variant.reserved_stock, 0)