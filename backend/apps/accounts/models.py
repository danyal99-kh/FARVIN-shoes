from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, mobile, password=None, **extra_fields):
        if not mobile:
            raise ValueError("شماره موبایل الزامی است.")

        user = self.model(mobile=mobile, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, mobile, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_customer", False)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")

        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(mobile, password, **extra_fields)


class User(AbstractUser):
    username = None

    email = models.EmailField(blank=True, verbose_name="ایمیل")
    mobile = models.CharField(max_length=15, unique=True, verbose_name="شماره موبایل")
    first_name = models.CharField(max_length=100, blank=True, verbose_name="نام")
    last_name = models.CharField(
        max_length=100, blank=True, verbose_name="نام خانوادگی"
    )
    default_address = models.TextField(blank=True, verbose_name="آدرس پیش‌فاکتور ارسال")
    postal_code = models.CharField(max_length=20, blank=True, verbose_name="کد پستی")
    city = models.CharField(max_length=100, blank=True, verbose_name="شهر")
    province = models.CharField(max_length=100, blank=True, verbose_name="استان")
    phone_verified = models.BooleanField(default=False, verbose_name="تأیید شده")
    is_customer = models.BooleanField(default=True, verbose_name="مشتری")

    objects = UserManager()

    USERNAME_FIELD = "mobile"
    REQUIRED_FIELDS = ["email", "first_name", "last_name"]

    class Meta:
        verbose_name = "کاربر"
        verbose_name_plural = "کاربران"
        ordering = ["-date_joined"]

    def __str__(self):
        return self.mobile

    def get_full_name(self):
        return f"{self.first_name} {self.last_name}".strip() or self.mobile
