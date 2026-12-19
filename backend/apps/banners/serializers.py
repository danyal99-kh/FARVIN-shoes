from rest_framework import serializers
from .models import Banner
from apps.catalog.serializers import validate_uploaded_image


class BannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = [
            "id", "title", "image_desktop", "image_mobile", "link_url",
            "placement", "start_date", "end_date", "is_active", "sort_order",
        ]

    def validate_title(self, value):
        value = str(value or "").strip()
        if not value:
            raise serializers.ValidationError("عنوان بنر الزامی است.")
        return value

    def validate_image_desktop(self, value):
        return validate_uploaded_image(value, "تصویر دسکتاپ بنر")

    def validate_image_mobile(self, value):
        return validate_uploaded_image(value, "تصویر موبایل بنر")

    def validate_link_url(self, value):
        value = str(value or "").strip()
        if not value:
            return ""
        if value.startswith("/") or value.startswith("https://") or value.startswith("http://"):
            return value
        raise serializers.ValidationError("لینک مقصد باید با / یا http(s):// شروع شود.")

    def validate(self, attrs):
        starts = attrs.get("start_date", self.instance.start_date if self.instance else None)
        ends = attrs.get("end_date", self.instance.end_date if self.instance else None)
        if starts and ends and ends <= starts:
            raise serializers.ValidationError(
                {"end_date": "تاریخ پایان باید بعد از تاریخ شروع باشد."}
            )
        placement = attrs.get("placement", self.instance.placement if self.instance else "home_hero")
        if placement not in dict(Banner.PLACEMENT_CHOICES):
            raise serializers.ValidationError({"placement": "مکان نمایش بنر نامعتبر است."})
        return attrs
