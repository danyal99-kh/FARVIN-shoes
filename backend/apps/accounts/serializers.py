from rest_framework import serializers
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import RefreshToken

User = get_user_model()


def normalize_mobile(value):
    """شماره موبایل را نرمال می‌کند: اعداد فارسی -> انگلیسی و حذف فاصله‌ها."""
    if value is None:
        return value
    return str(value).translate(str.maketrans("۰۱۲۳۴۵۶۷۸۹", "0123456789")).replace(" ", "")


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "mobile",
            "email",
            "first_name",
            "last_name",
            "default_address",
            "city",
            "province",
            "postal_code",
            "date_joined",
            "is_staff",
            "is_superuser",
        ]
        read_only_fields = ["id", "mobile", "date_joined", "is_staff", "is_superuser"]


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["mobile", "password", "email", "first_name", "last_name"]

    def validate_mobile(self, value):
        return normalize_mobile(value)

    def create(self, validated_data):
        user = User.objects.create_user(
            mobile=validated_data["mobile"],
            password=validated_data["password"],
            email=validated_data.get("email", ""),
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
        )
        return user


class LoginSerializer(serializers.Serializer):
    mobile = serializers.CharField()
    password = serializers.CharField(write_only=True)

    def validate_mobile(self, value):
        return normalize_mobile(value)


class TokenResponseSerializer(serializers.Serializer):
    access = serializers.CharField()
    refresh = serializers.CharField()
    user = UserSerializer()
