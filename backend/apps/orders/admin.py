from django.contrib import admin
from django.utils.html import format_html
from .models import Order, OrderItem


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ("product_name_snapshot", "color", "size", "quantity", "unit_price", "total_price")


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    """مدیریت سفارش‌ها — دسترسی کامل به تغییر وضعیت و لغو."""

    list_display = (
        "order_number",
        "get_customer",
        "guest_mobile",
        "status_badge",
        "payment_status_badge",
        "total_amount",
        "created_at",
    )
    list_filter = ("status", "payment_status", "created_at")
    search_fields = ("order_number", "guest_mobile", "user__mobile", "guest_name")
    readonly_fields = ("order_number", "created_at", "updated_at")
    date_hierarchy = "created_at"
    inlines = [OrderItemInline]
    actions = [
        "mark_pending_review",
        "mark_approved",
        "mark_preparing",
        "mark_handed_to_post",
        "mark_shipped",
        "mark_delivered",
        "cancel_selected_orders",
    ]

    fieldsets = (
        ("شماره و مشتری", {"fields": ("order_number", "user", "guest_name", "guest_mobile")}),
        ("آدرس ارسال", {"fields": ("guest_province", "guest_city", "guest_address", "guest_postal_code")}),
        ("مبالغ", {"fields": ("subtotal", "discount_amount", "shipping_cost", "total_amount")}),
        ("وضعیت‌ها", {"fields": ("status", "payment_status", "cancellation_reason")}),
        ("تاریخ‌ها", {"fields": ("created_at", "updated_at"), "classes": ("collapse",)}),
    )

    def get_customer(self, obj):
        if obj.user:
            return f"{obj.user.get_full_name() or obj.user.mobile} (کاربری)"
        return f"{obj.guest_name or 'ناشناس'} (مهمان)"

    get_customer.short_description = "مشتری"

    def status_badge(self, obj):
        colors = {
            "awaiting_payment": "#ffc107",
            "pending_review": "#17a2b8",
            "approved": "#28a745",
            "preparing": "#6f42c1",
            "handed_to_post": "#fd7e14",
            "shipped": "#20c997",
            "delivered": "#198754",
            "cancelled": "#dc3545",
        }
        return format_html(
            '<span style="color:{}; font-weight:bold">{}</span>',
            colors.get(obj.status, "#000"),
            obj.get_status_display(),
        )

    status_badge.short_description = "وضعیت سفارش"

    def payment_status_badge(self, obj):
        colors = {
            "pending": "#ffc107",
            "successful": "#28a745",
            "failed": "#dc3545",
            "cancelled": "#6c757d",
            "refunded": "#6610f2",
        }
        return format_html(
            '<span style="color:{}; font-weight:bold">{}</span>',
            colors.get(obj.payment_status, "#000"),
            obj.get_payment_status_display(),
        )

    payment_status_badge.short_description = "وضعیت پرداخت"

    # --- Custom Actions ---
    @admin.action(description="تغییر وضعیت به: در انتظار بررسی")
    def mark_pending_review(self, request, queryset):
        updated = queryset.update(status="pending_review")
        self.message_user(request, f"{updated} سفارش به حالت 'در انتظار بررسی' تغییر کرد.")

    @admin.action(description="تغییر وضعیت به: تایید شده")
    def mark_approved(self, request, queryset):
        updated = queryset.update(status="approved")
        self.message_user(request, f"{updated} سفارش تایید شد.")

    @admin.action(description="تغییر وضعیت به: در حال آماده‌سازی")
    def mark_preparing(self, request, queryset):
        updated = queryset.update(status="preparing")
        self.message_user(request, f"{updated} سفارش در حال آماده‌سازی قرار گرفت.")

    @admin.action(description="تغییر وضعیت به: تحویل به پست")
    def mark_handed_to_post(self, request, queryset):
        updated = queryset.update(status="handed_to_post")
        self.message_user(request, f"{updated} سفارش تحویل به پست شد.")

    @admin.action(description="تغییر وضعیت به: ارسال شده")
    def mark_shipped(self, request, queryset):
        updated = queryset.update(status="shipped")
        self.message_user(request, f"{updated} سفارش ارسال شد.")

    @admin.action(description="تغییر وضعیت به: تحویل شده")
    def mark_delivered(self, request, queryset):
        updated = queryset.update(status="delivered")
        self.message_user(request, f"{updated} سفارش تحویل شده است.")

    @admin.action(description="لغو سفارش‌های انتخاب‌شده")
    def cancel_selected_orders(self, request, queryset):
        updated = 0
        for order in queryset:
            if order.status != "cancelled":
                order.status = "cancelled"
                order.cancellation_reason = "لغو توسط مدیر از پنل مدیریت"
                order.save()
                updated += 1
        self.message_user(request, f"{updated} سفارش لغو شد.")


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    """مدیریت آیتم‌های سفارش."""

    list_display = ("order", "product_name_snapshot", "color", "size", "quantity", "unit_price", "total_price")
    list_filter = ("order__status", "color", "size")
    search_fields = ("order__order_number", "product_name_snapshot", "sku")
    readonly_fields = ("order", "product_name_snapshot", "color", "size", "quantity", "unit_price", "total_price")