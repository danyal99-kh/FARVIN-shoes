"""
مدل‌های سفارش FARVIN:
- Order: سفارش (مهمان یا کاربر)
- OrderItem: آیتم سفارش (سناشپوت قیمت و واریانت)
"""

from django.db import models
from django.conf import settings


class Order(models.Model):
    STATUS_CHOICES = [
        ("awaiting_payment", "در انتظار پرداخت"),
        ("pending_review", "در انتظار بررسی"),
        ("approved", "تایید شده"),
        ("preparing", "در حال آماده‌سازی"),
        ("handed_to_post", "تحویل به پست"),
        ("shipped", "ارسال شده"),
        ("delivered", "تحویل شده"),
        ("cancelled", "لغو شده"),
    ]

    PAYMENT_STATUS_CHOICES = [
        ("pending", "در انتظار"),
        ("successful", "موفق"),
        ("failed", "ناموفق"),
        ("cancelled", "لغو شده"),
        ("refunded", "بازپرداخت شده"),
    ]

    order_number = models.CharField(max_length=24, unique=True, db_index=True, verbose_name="شماره سفارش")
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="orders",
        verbose_name="کاربر",
    )
    # Guest checkout fields
    guest_name = models.CharField(max_length=200, blank=True, verbose_name="نام گیرنده (مهمان)")
    guest_mobile = models.CharField(max_length=15, blank=True, verbose_name="شماره موبایل (مهمان)")
    guest_province = models.CharField(max_length=100, blank=True, verbose_name="استان")
    guest_city = models.CharField(max_length=100, blank=True, verbose_name="شهر")
    guest_address = models.TextField(blank=True, verbose_name="آدرس کامل")
    guest_postal_code = models.CharField(max_length=20, blank=True, verbose_name="کد پستی")

    shipping_cost = models.PositiveBigIntegerField(default=0, verbose_name="هزینه ارسال")
    discount_amount = models.PositiveBigIntegerField(default=0, verbose_name="مبلغ تخفیف")
    subtotal = models.PositiveBigIntegerField(default=0, verbose_name="جمع کالاها")
    total_amount = models.PositiveBigIntegerField(default=0, verbose_name="مبلغ نهایی")

    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default="awaiting_payment", verbose_name="وضعیت سفارش")
    payment_status = models.CharField(max_length=20, choices=PAYMENT_STATUS_CHOICES, default="pending", verbose_name="وضعیت پرداخت")
    cancellation_reason = models.TextField(blank=True, verbose_name="دلیل لغو")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "سفارش"
        verbose_name_plural = "سفارش‌ها"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["order_number"]),
            models.Index(fields=["user"]),
            models.Index(fields=["status", "payment_status"]),
        ]

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, related_name="items", on_delete=models.CASCADE, verbose_name="سفارش")
    variant = models.ForeignKey("catalog.ProductVariant", on_delete=models.PROTECT, verbose_name="تنوع محصول")
    product_name_snapshot = models.CharField(max_length=200, verbose_name="نام محصول (سناشپوت)")
    color = models.CharField(max_length=60, verbose_name="رنگ")
    size = models.CharField(max_length=20, verbose_name="سایز")
    quantity = models.PositiveIntegerField(default=1, verbose_name="تعداد")
    unit_price = models.PositiveBigIntegerField(verbose_name="قیمت واحد در زمان خرید")
    total_price = models.PositiveBigIntegerField(verbose_name="جمع قیمت آیتم")

    class Meta:
        verbose_name = "آیتم سفارش"
        verbose_name_plural = "آیتم‌های سفارش"

    def __str__(self):
        return f"{self.order.order_number} — {self.product_name_snapshot}"