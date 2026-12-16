from django.contrib import admin
from .models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    """ثبت فعالیت مدیر — فقط برای نمایش و پاسخگویی امنیتی."""

    list_display = (
        "created_at",
        "user",
        "action",
        "target_model",
        "target_id",
        "ip_address",
    )
    list_filter = ("action", "created_at", "user")
    search_fields = ("action", "target_model", "user__mobile", "ip_address")
    readonly_fields = (
        "created_at",
        "updated_at",
        "user",
        "action",
        "target_model",
        "target_id",
        "details",
        "ip_address",
    )
    date_hierarchy = "created_at"

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def has_change_permission(self, request, obj=None):
        return False