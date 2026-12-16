"""
تست‌های احراز هویت FARVIN.
"""

from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient
from rest_framework import status
from .models import User


class AuthTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = reverse("register")
        self.login_url = reverse("login")
        self.user_data = {
            "mobile": "09120000001",
            "password": "SecurePass123!",
            "email": "user@farvin.test",
            "first_name": "تست",
            "last_name": "کاربر",
        }

    def test_register_user(self):
        """ثبت‌نام کاربر جدید با شماره موبایل و رمز عبور."""
        response = self.client.post(self.register_url, self.user_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(response.data["success"])
        self.assertEqual(response.data["user"]["mobile"], "09120000001")
        self.assertTrue(User.objects.filter(mobile="09120000001").exists())

    def test_register_duplicate_mobile(self):
        """عدم مجاز بودن ثبت‌نام با شماره موبایل تکراری."""
        self.client.post(self.register_url, self.user_data, format="json")
        response = self.client.post(self.register_url, self.user_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_login_success(self):
        """ورود موفق با شماره موبایل و رمز عبور."""
        self.client.post(self.register_url, self.user_data, format="json")
        login_data = {"mobile": "09120000001", "password": "SecurePass123!"}
        response = self.client.post(self.login_url, login_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["success"])
        self.assertIn("access", response.data)

    def test_login_wrong_password(self):
        """ورود ناموفق با رمز عبور اشتباه."""
        self.client.post(self.register_url, self.user_data, format="json")
        login_data = {"mobile": "09120000001", "password": "WrongPass123!"}
        response = self.client.post(self.login_url, login_data, format="json")
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_password_hashed(self):
        """رمز عبور در دیتابیس هش شده باشد (ساده متن نباشد)."""
        self.client.post(self.register_url, self.user_data, format="json")
        user = User.objects.get(mobile="09120000001")
        self.assertNotEqual(user.password, "SecurePass123!")
        self.assertTrue(user.check_password("SecurePass123!"))