from django.db import IntegrityError
from django.db.models import ProtectedError
from rest_framework import serializers, viewsets
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.routers import DefaultRouter

from apps.accounts.models import User
from apps.banners.models import Banner
from apps.catalog.models import Brand, Category, Product, ProductImage, ProductVariant
from apps.discounts.models import DiscountCode
from apps.orders.models import Order


class BigPage(PageNumberPagination):
    page_size = 1000


class Base(viewsets.ModelViewSet):
    permission_classes = [IsAdminUser]
    pagination_class = BigPage

    def handle_exception(self, exc):
        if isinstance(exc, ProtectedError):
            return Response(
                {"error": "این مورد در جای دیگری استفاده شده و قابل حذف نیست."},
                status=400,
            )
        if isinstance(exc, IntegrityError):
            return Response(
                {"error": "مقدار تکراری یا نامعتبر است (مثلاً slug یا کد)."}, status=400
            )
        return super().handle_exception(exc)


def make(model_cls, fields="__all__", **extra):
    meta = type("Meta", (), {"model": model_cls, "fields": fields})
    attrs = {
        "Meta": meta,
        "label": serializers.CharField(source="__str__", read_only=True),
        **extra,
    }
    serializer = type(
        f"{model_cls.__name__}AdminSerializer", (serializers.ModelSerializer,), attrs
    )
    return type(
        f"{model_cls.__name__}AdminViewSet",
        (Base,),
        {"queryset": model_cls.objects.all(), "serializer_class": serializer},
    )


def slug():
    return serializers.CharField(required=False, allow_blank=True)


class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, required=False, allow_blank=True, min_length=8
    )

    class Meta:
        model = User
        fields = [
            "id",
            "mobile",
            "first_name",
            "last_name",
            "email",
            "is_staff",
            "is_active",
            "password",
        ]

    def validate(self, data):
        me = self.context["request"].user
        if not me.is_superuser and (
            data.get("is_staff") or (self.instance and self.instance.is_superuser)
        ):
            raise serializers.ValidationError("فقط مدیر ارشد اجازه این تغییر را دارد.")
        if not self.instance and not data.get("password"):
            raise serializers.ValidationError({"password": "رمز عبور الزامی است."})
        return data

    def create(self, data):
        return User.objects.create_user(**data)

    def update(self, user, data):
        password = data.pop("password", None)
        if password:
            user.set_password(password)
        return super().update(user, data)


class UserViewSet(Base):
    queryset = User.objects.all()
    serializer_class = UserSerializer

    def destroy(self, request, *args, **kwargs):
        target = self.get_object()
        if target == request.user or (
            target.is_superuser and not request.user.is_superuser
        ):
            return Response({"error": "حذف این کاربر مجاز نیست."}, status=400)
        return super().destroy(request, *args, **kwargs)


OrderBase = make(
    Order,
    [
        "id",
        "order_number",
        "guest_name",
        "guest_mobile",
        "status",
        "payment_status",
        "total_amount",
        "cancellation_reason",
        "label",
    ],
)


class OrderViewSet(OrderBase):
    http_method_names = ["get", "patch", "delete"]


router = DefaultRouter()
router.register("products", make(Product, slug=slug()), "a-products")
router.register("variants", make(ProductVariant), "a-variants")
router.register("images", make(ProductImage), "a-images")
router.register("categories", make(Category, slug=slug()), "a-categories")
router.register("brands", make(Brand, slug=slug()), "a-brands")
router.register("discounts", make(DiscountCode), "a-discounts")
router.register("banners", make(Banner), "a-banners")
router.register("users", UserViewSet, "a-users")
router.register("orders", OrderViewSet, "a-orders")
