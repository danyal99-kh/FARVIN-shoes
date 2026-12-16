"""
مدل بنرهای صفحه اصلی FARVIN.
"""

from django.db import models
from django.utils import timezone


class Banner(models.Model):
    PLACEMENT_CHOICES = [
        ("home_hero", "بنر اصلی صفحه اول"),
        ("home_side", "بنر کنار صفحه اول"),
    ]

    title = models.CharField(max_length=200, verbose_name="عنوان بنر")
    image_desktop = models.ImageField(upload_to="banners/", verbose_name="تصویر دسکتاپ")
    image_mobile = models.ImageField(upload_to="banners/", blank=True, null=True, verbose_name="تصویر موبایل")
    link_url = models.CharField(max_length=255, blank=True, verbose_name="لینک مقصد")
    placement = models.CharField(max_length=30, choices=PLACEMENT_CHOICES, default="home_hero", verbose_name="مکان نمایش")
    start_date = models.DateTimeField(verbose_name="تاریخ شروع نمایش")
    end_date = models.DateTimeField(verbose_name="تاریخ پایان نمایش")
    is_active = models.BooleanField(default=True, verbose_name="فعال")
    sort_order = models.PositiveIntegerField(default=0, verbose_name="ترتیب نمایش")

    class Meta:
        verbose_name = "بنر"
        verbose_name_plural = "بنرها"
        ordering = ["sort_order", "-start_date"]

    def __str__(self):
        return self.title

    def is_visible(self):
        now = timezone.now()
        return self.is_active and self.start_date <= now <= self.end_date