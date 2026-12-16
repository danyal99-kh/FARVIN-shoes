"""
مدل‌های مشترک و پایه استفاده‌شده در تمام اپ‌ها.
"""

from django.db import models
from django.conf import settings


class TimeStampedModel(models.Model):
    """مدل پایه با Created/Modified برای همه مدل‌های nghiệp務."""

    created_at = models.DateTimeField(auto_now_add=True, verbose_name="ایجاد شده در")
    updated_at = models.DateTimeField(auto_now=True, verbose_name="به‌روزرسانی شده در")

    class Meta:
        abstract = True


class AuditLog(TimeStampedModel):
    """
    ثبت bedeutete عملیات مهم مدیر برای پاسخگویی امنیتی (Audit Trail).
    """

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        verbose_name="کاربر",
    )
    action = models.CharField(max_length=100, verbose_name="عملیات")
    target_model = models.CharField(max_length=100, verbose_name="مدل هدف", blank=True)
    target_id = models.PositiveBigIntegerField(null=True, blank=True, verbose_name="شناسه هدف")
    details = models.JSONField(null=True, blank=True, verbose_name="جزئیات")
    ip_address = models.GenericIPAddressField(null=True, blank=True, verbose_name="آدرس IP")

    class Meta:
        verbose_name = "ثبت فعالیت مدیر"
        verbose_name_plural = "ثبت فعالیت‌های مدیر"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.action} — {self.user} — {self.created_at}"