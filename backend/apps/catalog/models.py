"""
مدل‌های کاتالوگ FARVIN:
- Category: دسته‌بندی (درختی، فعال/غیرفعال)
- Brand: برند
- ProductAttribute / ProductAttributeValue: ویژگی‌های پویا (Dynamic Attributes)
- Product: محصول (Draft, Published, Inactive)
- ProductVariant: تنوع محصول (رنگ، سایز، موجودی مستقل، SKU)
- ProductImage: تصاویر محصول (متصل به Variant، تصویر اصلی، مرتب‌سازی)
"""

from django.db import models
from django.utils.text import slugify


class Category(models.Model):
    name = models.CharField(max_length=100, verbose_name="نام دسته‌بندی")
    slug = models.SlugField(max_length=120, unique=True, verbose_name="شناسه URLs")
    description = models.TextField(blank=True, verbose_name="توضیحات")
    image = models.ImageField(upload_to="categories/", blank=True, null=True, verbose_name="تصویر دسته‌بندی")
    parent = models.ForeignKey(
        "self",
        null=True,
        blank=True,
        related_name="children",
        on_delete=models.SET_NULL,
        verbose_name="دسته‌بندی والد",
    )
    is_active = models.BooleanField(default=True, verbose_name="فعال")
    sort_order = models.PositiveIntegerField(default=0, verbose_name="ترتیب نمایش")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "دسته‌بندی"
        verbose_name_plural = "دسته‌بندی‌ها"
        ordering = ["sort_order", "name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)


class Brand(models.Model):
    name = models.CharField(max_length=100, verbose_name="نام برند")
    slug = models.SlugField(max_length=120, unique=True, verbose_name="شناسه URLs")
    logo = models.ImageField(upload_to="brands/", blank=True, null=True, verbose_name="لوگو برند")
    is_active = models.BooleanField(default=True, verbose_name="فعال")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "برند"
        verbose_name_plural = "برندها"
        ordering = ["name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)


class ProductAttribute(models.Model):
    """
    ویژگی پویای تعریف‌شده توسط مدیر (مثلاً: جنس رویه، جنس زیره، نوع کفش، جنسیت، فصل).
    """

    DATA_TYPE_CHOICES = [
        ("text", "متن"),
        ("number", "عدد"),
        ("select", "انتخاب یک گزینه"),
        ("multiselect", "انتخاب چند گزینه"),
        ("boolean", "بله/خیر"),
    ]

    name = models.CharField(max_length=100, verbose_name="نام ویژگی")
    code = models.SlugField(max_length=100, unique=True, verbose_name="کد ویژگی")
    data_type = models.CharField(max_length=20, choices=DATA_TYPE_CHOICES, default="text", verbose_name="نوع داده")
    is_filterable = models.BooleanField(default=True, verbose_name="قابل فیلتر در فروشگاه")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "ویژگی پویا"
        verbose_name_plural = "ویژگی‌های پویا"
        ordering = ["name"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.code:
            self.code = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)


class ProductAttributeValue(models.Model):
    """
    مقدار یک ویژگی برای یک محصول خاص (اتصال pویmany به Product).
    """

    product = models.ForeignKey(
        "Product",
        related_name="attribute_values",
        on_delete=models.CASCADE,
        verbose_name="محصول",
    )
    attribute = models.ForeignKey(
        ProductAttribute,
        on_delete=models.CASCADE,
        verbose_name="ویژگی",
    )
    value = models.CharField(max_length=255, verbose_name="مقدار")

    class Meta:
        verbose_name = "مقدار ویژگی محصول"
        verbose_name_plural = "مقادیر ویژگی‌های محصول"
        unique_together = ("product", "attribute")

    def __str__(self):
        return f"{self.product} — {self.attribute}: {self.value}"


class Product(models.Model):
    STATUS_CHOICES = [
        ("draft", "پیش‌نویس"),
        ("published", "منتشر شده"),
        ("inactive", "غیرفعال"),
    ]

    GENDER_CHOICES = [
        ("male", "مردانه"),
        ("female", "زنانه"),
        ("unisex", "یونیسکس"),
    ]

    name = models.CharField(max_length=200, verbose_name="نام محصول")
    slug = models.SlugField(max_length=220, unique=True, verbose_name="شناسه URLs")
    description = models.TextField(verbose_name="توضیحات کامل")
    short_description = models.TextField(blank=True, verbose_name="توضیحات کوتاه")

    category = models.ForeignKey(
        Category,
        related_name="products",
        on_delete=models.PROTECT,
        verbose_name="دسته‌بندی",
    )
    brand = models.ForeignKey(
        Brand,
        related_name="products",
        on_delete=models.PROTECT,
        verbose_name="برند",
    )

    gender = models.CharField(max_length=20, choices=GENDER_CHOICES, default="unisex", verbose_name="جنسیت")
    base_price = models.PositiveBigIntegerField(verbose_name="قیمت پایه (تومان)")

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="draft", verbose_name="وضعیت")
    is_featured = models.BooleanField(default=False, verbose_name="منتخب مدیر")
    is_bestseller = models.BooleanField(default=False, verbose_name="پرفروش")
    is_new = models.BooleanField(default=False, verbose_name="جدید")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "محصول"
        verbose_name_plural = "محصولات"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["slug"]),
            models.Index(fields=["status", "is_featured"]),
            models.Index(fields=["category", "brand"]),
        ]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name, allow_unicode=True)
        super().save(*args, **kwargs)

    @property
    def is_published(self):
        return self.status == "published"

    def get_absolute_url(self):
        return f"/products/{self.slug}/"


class ProductVariant(models.Model):
    """
    تنوع محصول: رنگ + سایز + موجودی مستقل + SKU.
    """

    product = models.ForeignKey(
        Product,
        related_name="variants",
        on_delete=models.CASCADE,
        verbose_name="محصول",
    )
    color = models.CharField(max_length=60, verbose_name="رنگ")
    size = models.CharField(max_length=20, verbose_name="سایز")
    sku = models.CharField(max_length=60, unique=True, verbose_name="شناسه کالا (SKU)")
    stock = models.PositiveIntegerField(default=0, verbose_name="موجودی")
    reserved_stock = models.PositiveIntegerField(default=0, verbose_name="رزرو شده")
    price_modifier = models.BigIntegerField(default=0, verbose_name="تغییر قیمت (تومان)")
    is_active = models.BooleanField(default=True, verbose_name="فعال")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "تنوع محصول (ورientasnt)"
        verbose_name_plural = "تنوع‌های محصول"
        unique_together = ("product", "color", "size")
        indexes = [
            models.Index(fields=["sku"]),
            models.Index(fields=["product", "color", "size"]),
        ]

    def __str__(self):
        return f"{self.product.name} — {self.color} — {self.size}"

    @property
    def available_stock(self):
        """موجودی قابل فروش = موجودی کل − رزرو شده."""
        return max(self.stock - self.reserved_stock, 0)

    @property
    def final_price(self):
        return self.product.base_price + self.price_modifier

    def reserve(self, quantity):
        """رزرو اتمیک موجودی (در داخل transaction استفاده شود)."""
        if self.available_stock < quantity:
            return False
        self.reserved_stock = models.F("reserved_stock") + quantity
        self.save(update_fields=["reserved_stock"])
        return True

    def release_reservation(self, quantity):
        """آزادسازی رزرو موجودی."""
        self.reserved_stock = models.F("reserved_stock") - quantity
        self.save(update_fields=["reserved_stock"])
        self.refresh_from_db(fields=["reserved_stock"])
        if self.reserved_stock < 0:
            self.reserved_stock = 0
            self.save(update_fields=["reserved_stock"])

    def confirm_sale(self, quantity):
        """تبدیل رزرو به فروش قطعی (کاهش موجودی real و رزرو)."""
        if self.stock < quantity:
            return False
        self.stock = models.F("stock") - quantity
        self.reserved_stock = models.F("reserved_stock") - quantity
        self.save(update_fields=["stock", "reserved_stock"])
        return True


class ProductImage(models.Model):
    """
    تصاویر محصول. هر تصویر به یک Variant (رنگ) متصل است.
    """

    variant = models.ForeignKey(
        ProductVariant,
        related_name="images",
        on_delete=models.CASCADE,
        verbose_name="تنوع محصول",
    )
    image = models.ImageField(upload_to="products/", verbose_name="تصویر")
    alt_text = models.CharField(max_length=200, blank=True, verbose_name="متن جایگزین (Alt)")
    is_primary = models.BooleanField(default=False, verbose_name="تصویر اصلی")
    sort_order = models.PositiveIntegerField(default=0, verbose_name="ترتیب")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name = "تصویر محصول"
        verbose_name_plural = "تصاویر محصول"
        ordering = ["sort_order", "-created_at"]

    def __str__(self):
        return f"تصویر {self.variant}"