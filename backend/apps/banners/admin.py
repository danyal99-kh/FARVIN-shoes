from django.contrib import admin
from django.utils.html import format_html
from .models import Banner


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    """مدیریت بنرهای صفحه اصلی."""

    list_display = (
        "title",
        "placement",
        "start_date",
        "end_date",
        "is_active_badge",
        "sort_order",
        "image_preview",
    )
    list_filter = ("placement", "is_active", "start_date", "end_date")
    search_fields = ("title",)
    ordering = ("sort_order", "-start_date")
    actions = ["activate_banners", "deactivate_banners"]
    readonly_fields = ("image_preview_desktop", "image_preview_mobile")

    fieldsets = (
        ("محتوای بنر", {"fields": ("title", "link_url", "placement")}),
        ("تصاویر", {"fields": ("image_desktop", "image_mobile", "image_preview_desktop", "image_preview_mobile")}),
        ("مدت نمایش", {"fields": ("start_date", "end_date")}),
        ("تنظیمات", {"fields": ("is_active", "sort_order")}),
    )

    def image_preview(self, obj):
        if obj.image_desktop:
            return format_html('<img src="{}" width="50" height="50" style="object-fit:cover;border-radius:4px;" />', obj.image_desktop.url)
        return "—"

    image_preview.short_description = "پیش‌نمایش"

    def image_preview_desktop(self, obj):
        if obj.image_desktop:
            return format_html('<img src="{}" width="100" height="100" style="object-fit:cover;border-radius:4px;" />', obj.image_desktop.url)
        return "—"

    image_preview_desktop.short_description = "پیش‌نمایش دسکتاپ"

    def image_preview_mobile(self, obj):
        if obj.image_mobile:
            return format_html('<img src="{}" width="100" height="100" style="object-fit:cover;border-radius:4px;" />', obj.image_mobile.url)
        return "—"

    image_preview_mobile.short_description = "پیش‌نمایش موبایل"

    def is_active_badge(self, obj):
        color = "#28a745" if obj.is_active else "#dc3545"
        text = "فعال" if obj.is_active else "غیرفعال"
        return format_html('<span style="color:{}; font-weight:bold">{}</span>', color, text)

    is_active_badge.short_description = "وضعیت"

    @admin.action(description="فعال‌سازی بنرهای انتخاب‌شده")
    def activate_banners(self, request, queryset):
        updated = queryset.update(is_active=True)
        self.message_user(request, f"{updated} بنر فعال شد.")

    @admin.action(description="غیرفعال‌سازی بنرهای انتخاب‌شده")
    def deactivate_banners(self, request, queryset):
        updated = queryset.update(is_active=False)
        self.message_user(request, f"{updated} بنر غیرفعال شد.")