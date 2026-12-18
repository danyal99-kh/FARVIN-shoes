"""
VNهای ادمین پنل مدیریت FARVIN.
آمار دیشبورد و عملیات کامل CRUD برای داشبورد مدیر.
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework import status
from django.db.models import Count, Sum
from django.utils import timezone
from django.shortcuts import get_object_or_404
from datetime import timedelta

from apps.orders.models import Order
from apps.catalog.models import Product, ProductVariant, Category, Brand
from apps.accounts.models import User
from apps.discounts.models import DiscountCode
from apps.banners.models import Banner


def _require_fields(data, fields):
    missing = [f for f in fields if f not in data or data[f] in (None, "")]
    if missing:
        return f"فیلدهای الزامی نانaviyابند: {', '.join(missing)}"
    return None


class DashboardStatsView(APIView):
    """آمار دیشبورد مدیریت."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        now = timezone.now()
        last_24h = now - timedelta(hours=24)
        last_7d = now - timedelta(days=7)

        data = {
            "total_orders": Order.objects.count(),
            "orders_24h": Order.objects.filter(created_at__gte=last_24h).count(),
            "orders_7d": Order.objects.filter(created_at__gte=last_7d).count(),
            "pending_orders": Order.objects.filter(
                status="awaiting_payment", payment_status="pending"
            ).count(),
            "total_sales": Order.objects.filter(
                payment_status="successful"
            ).aggregate(total=Sum("total_amount"))["total"] or 0,
            "total_products": Product.objects.count(),
            "published_products": Product.objects.filter(status="published").count(),
            "total_variants": ProductVariant.objects.count(),
            "total_users": User.objects.count(),
            "active_discounts": DiscountCode.objects.filter(is_active=True).count(),
            "active_banners": Banner.objects.filter(is_active=True).count(),
        }
        return Response({"success": True, "stats": data})


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

class AdminProductListView(APIView):
    """لیست و ایجاد محصولات برای پنل مدیریت."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = Product.objects.all().select_related("category", "brand").order_by("-created_at")

        status_filter = request.query_params.get("status")
        if status_filter:
            qs = qs.filter(status=status_filter)

        page = int(request.query_params.get("page", "1"))
        page_size = int(request.query_params.get("page_size", "20"))
        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size
        page_qs = qs[start:end]

        results = [
            {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "category": p.category_id,
                "category_name": p.category.name,
                "brand": p.brand_id,
                "brand_name": p.brand.name,
                "base_price": p.base_price,
                "status": p.status,
                "is_featured": p.is_featured,
                "is_bestseller": p.is_bestseller,
                "is_new": p.is_new,
                "created_at": p.created_at.isoformat(),
            }
            for p in page_qs
        ]

        return Response({
            "success": True,
            "count": total,
            "next": f"?page={page + 1}" if end < total else None,
            "previous": f"?page={page - 1}" if page > 1 else None,
            "results": results,
        })

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["name", "category", "brand", "base_price"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        category = get_object_or_404(Category, id=d.get("category"))
        brand = get_object_or_404(Brand, id=d.get("brand"))

        product = Product.objects.create(
            name=d.get("name"),
            slug=d.get("slug") or "",
            description=d.get("description", ""),
            short_description=d.get("short_description", ""),
            category=category,
            brand=brand,
            gender=d.get("gender", "unisex"),
            base_price=int(d.get("base_price", 0)),
            status=d.get("status", "draft"),
            is_featured=d.get("is_featured", False) in (True, "true", "1"),
            is_bestseller=d.get("is_bestseller", False) in (True, "true", "1"),
            is_new=d.get("is_new", False) in (True, "true", "1"),
        )
        return Response({
            "success": True,
            "result": {
                "id": product.id,
                "name": product.name,
                "slug": product.slug,
                "category": product.category_id,
                "category_name": product.category.name,
                "brand": product.brand_id,
                "brand_name": product.brand.name,
                "base_price": product.base_price,
                "status": product.status,
                "is_featured": product.is_featured,
                "is_bestseller": product.is_bestseller,
                "is_new": product.is_new,
                "created_at": product.created_at.isoformat(),
            },
        }, status=status.HTTP_201_CREATED)


class AdminProductDetailView(APIView):
    """مشاهده، بروزرسانی و حذف یک محصول."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(Product, pk=pk)

    def get(self, request, pk):
        p = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "description": p.description,
                "short_description": p.short_description,
                "category": p.category_id,
                "category_name": p.category.name,
                "brand": p.brand_id,
                "brand_name": p.brand.name,
                "gender": p.gender,
                "base_price": p.base_price,
                "status": p.status,
                "is_featured": p.is_featured,
                "is_bestseller": p.is_bestseller,
                "is_new": p.is_new,
                "created_at": p.created_at.isoformat(),
            },
        })

    def patch(self, request, pk):
        p = self.get_object(pk)
        d = request.data

        if "category" in d:
            p.category = get_object_or_404(Category, id=d.get("category"))
        if "brand" in d:
            p.brand = get_object_or_404(Brand, id=d.get("brand"))

        for field in ["name", "slug", "description", "short_description", "gender", "status"]:
            if field in d:
                setattr(p, field, d.get(field))

        if "base_price" in d:
            p.base_price = int(d.get("base_price", 0))

        for bool_field in ["is_featured", "is_bestseller", "is_new"]:
            if bool_field in d:
                setattr(p, bool_field, d.get(bool_field) in (True, "true", "1"))

        p.save()
        return Response({
            "success": True,
            "result": {
                "id": p.id,
                "name": p.name,
                "slug": p.slug,
                "category": p.category_id,
                "category_name": p.category.name,
                "brand": p.brand_id,
                "brand_name": p.brand.name,
                "base_price": p.base_price,
                "status": p.status,
                "is_featured": p.is_featured,
                "is_bestseller": p.is_bestseller,
                "is_new": p.is_new,
                "created_at": p.created_at.isoformat(),
            },
        })

    def delete(self, request, pk):
        p = self.get_object(pk)
        p.delete()
        return Response({"success": True, "message": "محصول حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

class AdminCategoryListView(APIView):
    """لیست و ایجاد دسته‌بندی‌ها."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = Category.objects.all().order_by("sort_order", "name")
        data = [
            {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "parent": c.parent_id,
                "is_active": c.is_active,
                "sort_order": c.sort_order,
            }
            for c in qs
        ]
        return Response({"success": True, "results": data})

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["name"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        parent = None
        if d.get("parent"):
            parent = get_object_or_404(Category, id=d.get("parent"))

        c = Category.objects.create(
            name=d.get("name"),
            slug=d.get("slug") or "",
            description=d.get("description", ""),
            parent=parent,
            is_active=d.get("is_active", True) in (True, "true", "1"),
            sort_order=int(d.get("sort_order", 0) or 0),
        )
        return Response({
            "success": True,
            "result": {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "parent": c.parent_id,
                "is_active": c.is_active,
                "sort_order": c.sort_order,
            },
        }, status=status.HTTP_201_CREATED)


class AdminCategoryDetailView(APIView):
    """مشاهده، بروزرسانی و حذف دسته‌بندی."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(Category, pk=pk)

    def get(self, request, pk):
        c = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "parent": c.parent_id,
                "is_active": c.is_active,
                "sort_order": c.sort_order,
            },
        })

    def patch(self, request, pk):
        c = self.get_object(pk)
        d = request.data

        if "parent" in d:
            c.parent = get_object_or_404(Category, id=d.get("parent")) if d.get("parent") else None
        for field in ["name", "slug", "description"]:
            if field in d:
                setattr(c, field, d.get(field))
        if "is_active" in d:
            c.is_active = d.get("is_active") in (True, "true", "1")
        if "sort_order" in d:
            c.sort_order = int(d.get("sort_order", 0) or 0)
        c.save()
        return Response({
            "success": True,
            "result": {
                "id": c.id,
                "name": c.name,
                "slug": c.slug,
                "parent": c.parent_id,
                "is_active": c.is_active,
                "sort_order": c.sort_order,
            },
        })

    def delete(self, request, pk):
        c = self.get_object(pk)
        c.delete()
        return Response({"success": True, "message": "دسته‌بندی حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Brands
# ---------------------------------------------------------------------------

class AdminBrandListView(APIView):
    """لیست و ایجاد برندها."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = Brand.objects.all().order_by("name")
        data = [
            {
                "id": b.id,
                "name": b.name,
                "slug": b.slug,
                "is_active": b.is_active,
            }
            for b in qs
        ]
        return Response({"success": True, "results": data})

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["name"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        b = Brand.objects.create(
            name=d.get("name"),
            slug=d.get("slug") or "",
            is_active=d.get("is_active", True) in (True, "true", "1"),
        )
        return Response({
            "success": True,
            "result": {
                "id": b.id,
                "name": b.name,
                "slug": b.slug,
                "is_active": b.is_active,
            },
        }, status=status.HTTP_201_CREATED)


class AdminBrandDetailView(APIView):
    """مشاهده، بروزرسانی و حذف برند."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(Brand, pk=pk)

    def get(self, request, pk):
        b = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": b.id,
                "name": b.name,
                "slug": b.slug,
                "is_active": b.is_active,
            },
        })

    def patch(self, request, pk):
        b = self.get_object(pk)
        d = request.data
        for field in ["name", "slug"]:
            if field in d:
                setattr(b, field, d.get(field))
        if "is_active" in d:
            b.is_active = d.get("is_active") in (True, "true", "1")
        b.save()
        return Response({
            "success": True,
            "result": {
                "id": b.id,
                "name": b.name,
                "slug": b.slug,
                "is_active": b.is_active,
            },
        })

    def delete(self, request, pk):
        b = self.get_object(pk)
        b.delete()
        return Response({"success": True, "message": "برند حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Discounts
# ---------------------------------------------------------------------------

class AdminDiscountListView(APIView):
    """لیست و ایجاد کدهای تخفیف."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = DiscountCode.objects.all().order_by("-created_at")
        data = [
            {
                "id": d.id,
                "code": d.code,
                "type": d.type,
                "value": d.value,
                "starts_at": d.starts_at.isoformat(),
                "ends_at": d.ends_at.isoformat(),
                "is_active": d.is_active,
                "used_count": d.used_count,
            }
            for d in qs
        ]
        return Response({"success": True, "results": data})

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["code", "type", "value", "starts_at", "ends_at"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        disc = DiscountCode.objects.create(
            code=d.get("code"),
            type=d.get("type"),
            value=int(d.get("value", 0)),
            starts_at=d.get("starts_at"),
            ends_at=d.get("ends_at"),
            min_order_amount=int(d.get("min_order_amount", 0) or 0),
            max_uses=int(d.get("max_uses")) if d.get("max_uses") not in (None, "") else None,
            max_uses_per_user=int(d.get("max_uses_per_user", 1) or 1),
            is_active=d.get("is_active", True) in (True, "true", "1"),
            applies_to_all=d.get("applies_to_all", True) in (True, "true", "1"),
        )
        return Response({
            "success": True,
            "result": {
                "id": disc.id,
                "code": disc.code,
                "type": disc.type,
                "value": disc.value,
                "starts_at": disc.starts_at.isoformat(),
                "ends_at": disc.ends_at.isoformat(),
                "is_active": disc.is_active,
                "used_count": disc.used_count,
            },
        }, status=status.HTTP_201_CREATED)


class AdminDiscountDetailView(APIView):
    """مشاهده، بروزرسانی و حذف کد تخفیف."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(DiscountCode, pk=pk)

    def get(self, request, pk):
        d = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": d.id,
                "code": d.code,
                "type": d.type,
                "value": d.value,
                "starts_at": d.starts_at.isoformat(),
                "ends_at": d.ends_at.isoformat(),
                "is_active": d.is_active,
                "used_count": d.used_count,
            },
        })

    def patch(self, request, pk):
        d = self.get_object(pk)
        data = request.data
        for field in ["code", "type", "starts_at", "ends_at"]:
            if field in data:
                setattr(d, field, data.get(field))
        if "value" in data:
            d.value = int(data.get("value", 0))
        if "min_order_amount" in data:
            d.min_order_amount = int(data.get("min_order_amount", 0) or 0)
        if "max_uses" in data:
            d.max_uses = int(data.get("max_uses")) if data.get("max_uses") not in (None, "") else None
        if "max_uses_per_user" in data:
            d.max_uses_per_user = int(data.get("max_uses_per_user", 1) or 1)
        if "is_active" in data:
            d.is_active = data.get("is_active") in (True, "true", "1")
        if "applies_to_all" in data:
            d.applies_to_all = data.get("applies_to_all") in (True, "true", "1")
        d.save()
        return Response({
            "success": True,
            "result": {
                "id": d.id,
                "code": d.code,
                "type": d.type,
                "value": d.value,
                "starts_at": d.starts_at.isoformat(),
                "ends_at": d.ends_at.isoformat(),
                "is_active": d.is_active,
                "used_count": d.used_count,
            },
        })

    def delete(self, request, pk):
        d = self.get_object(pk)
        d.delete()
        return Response({"success": True, "message": "کد تخفیف حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Banners
# ---------------------------------------------------------------------------

class AdminBannerListView(APIView):
    """لیست و ایجاد بنرها."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = Banner.objects.all().order_by("sort_order", "-start_date")
        data = [
            {
                "id": b.id,
                "title": b.title,
                "placement": b.placement,
                "is_active": b.is_active,
                "start_date": b.start_date.isoformat(),
                "end_date": b.end_date.isoformat(),
                "sort_order": b.sort_order,
            }
            for b in qs
        ]
        return Response({"success": True, "results": data})

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["title", "start_date", "end_date"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        banner = Banner.objects.create(
            title=d.get("title"),
            image_desktop=request.FILES.get("image_desktop") or d.get("image_desktop"),
            image_mobile=request.FILES.get("image_mobile") or d.get("image_mobile"),
            link_url=d.get("link_url", ""),
            placement=d.get("placement", "home_hero"),
            start_date=d.get("starts_at") or d.get("start_date"),
            end_date=d.get("ends_at") or d.get("end_date"),
            is_active=d.get("is_active", True) in (True, "true", "1"),
            sort_order=int(d.get("sort_order", 0) or 0),
        )
        return Response({
            "success": True,
            "result": {
                "id": banner.id,
                "title": banner.title,
                "placement": banner.placement,
                "is_active": banner.is_active,
                "start_date": banner.start_date.isoformat(),
                "end_date": banner.end_date.isoformat(),
                "sort_order": banner.sort_order,
            },
        }, status=status.HTTP_201_CREATED)


class AdminBannerDetailView(APIView):
    """مشاهده، بروزرسانی و حذف بنر."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(Banner, pk=pk)

    def get(self, request, pk):
        b = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": b.id,
                "title": b.title,
                "placement": b.placement,
                "is_active": b.is_active,
                "start_date": b.start_date.isoformat(),
                "end_date": b.end_date.isoformat(),
                "sort_order": b.sort_order,
            },
        })

    def patch(self, request, pk):
        b = self.get_object(pk)
        d = request.data
        for field in ["title", "link_url", "placement"]:
            if field in d:
                setattr(b, field, d.get(field))
        if "image_desktop" in request.FILES:
            b.image_desktop = request.FILES["image_desktop"]
        if "image_mobile" in request.FILES:
            b.image_mobile = request.FILES["image_mobile"]
        if "start_date" in d:
            b.start_date = d.get("start_date")
        if "end_date" in d:
            b.end_date = d.get("end_date")
        if "is_active" in d:
            b.is_active = d.get("is_active") in (True, "true", "1")
        if "sort_order" in d:
            b.sort_order = int(d.get("sort_order", 0) or 0)
        b.save()
        return Response({
            "success": True,
            "result": {
                "id": b.id,
                "title": b.title,
                "placement": b.placement,
                "is_active": b.is_active,
                "start_date": b.start_date.isoformat(),
                "end_date": b.end_date.isoformat(),
                "sort_order": b.sort_order,
            },
        })

    def delete(self, request, pk):
        b = self.get_object(pk)
        b.delete()
        return Response({"success": True, "message": "بنر حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Users
# ---------------------------------------------------------------------------

class AdminUserListView(APIView):
    """لیست و ایجاد کاربران."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        qs = User.objects.all().order_by("-date_joined")
        data = [
            {
                "id": u.id,
                "mobile": u.mobile,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "email": u.email,
                "is_staff": u.is_staff,
                "is_active": u.is_active,
                "date_joined": u.date_joined.isoformat(),
            }
            for u in qs
        ]
        return Response({"success": True, "results": data})

    def post(self, request):
        d = request.data
        err = _require_fields(d, ["mobile", "password"])
        if err:
            return Response({"success": False, "error": err}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.create_user(
            mobile=d.get("mobile"),
            password=d.get("password"),
            email=d.get("email", ""),
            first_name=d.get("first_name", ""),
            last_name=d.get("last_name", ""),
            is_staff=d.get("is_staff", False) in (True, "true", "1"),
            is_active=d.get("is_active", True) in (True, "true", "1"),
        )
        return Response({
            "success": True,
            "result": {
                "id": user.id,
                "mobile": user.mobile,
                "first_name": user.first_name,
                "last_name": user.last_name,
                "email": user.email,
                "is_staff": user.is_staff,
                "is_active": user.is_active,
                "date_joined": user.date_joined.isoformat(),
            },
        }, status=status.HTTP_201_CREATED)


class AdminUserDetailView(APIView):
    """مشاهده، بروزرسانی و حذف کاربر."""

    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_object(self, pk):
        return get_object_or_404(User, pk=pk)

    def get(self, request, pk):
        u = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": u.id,
                "mobile": u.mobile,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "email": u.email,
                "is_staff": u.is_staff,
                "is_active": u.is_active,
                "date_joined": u.date_joined.isoformat(),
            },
        })

    def patch(self, request, pk):
        u = self.get_object(pk)
        d = request.data
        for field in ["mobile", "first_name", "last_name", "email"]:
            if field in d:
                setattr(u, field, d.get(field))
        if "password" in d and d.get("password"):
            u.set_password(d.get("password"))
        if "is_staff" in d:
            u.is_staff = d.get("is_staff") in (True, "true", "1")
        if "is_active" in d:
            u.is_active = d.get("is_active") in (True, "true", "1")
        u.save()
        return Response({
            "success": True,
            "result": {
                "id": u.id,
                "mobile": u.mobile,
                "first_name": u.first_name,
                "last_name": u.last_name,
                "email": u.email,
                "is_staff": u.is_staff,
                "is_active": u.is_active,
                "date_joined": u.date_joined.isoformat(),
            },
        })

    def delete(self, request, pk):
        u = self.get_object(pk)
        u.delete()
        return Response({"success": True, "message": "کاربر حذف شد."}, status=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# Orders (read-only list + status update)
# ---------------------------------------------------------------------------

class AdminOrderListView(APIView):
    """لیست سفارش‌ها برای پنل مدیریت."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.all().select_related("user").order_by("-created_at")

        status_filter = request.query_params.get("status")
        payment_status = request.query_params.get("payment_status")
        page = int(request.query_params.get("page", "1"))
        page_size = int(request.query_params.get("page_size", "20"))

        if status_filter:
            qs = qs.filter(status=status_filter)
        if payment_status:
            qs = qs.filter(payment_status=payment_status)

        total = qs.count()
        start = (page - 1) * page_size
        end = start + page_size
        page_qs = qs[start:end]

        results = [
            {
                "id": o.id,
                "order_number": o.order_number,
                "guest_name": o.guest_name,
                "guest_mobile": o.guest_mobile,
                "user": o.user_id,
                "user_mobile": o.user.mobile if o.user else None,
                "status": o.status,
                "payment_status": o.payment_status,
                "total_amount": o.total_amount,
                "created_at": o.created_at.isoformat(),
                "items_count": o.items.count(),
            }
            for o in page_qs
        ]

        return Response({
            "success": True,
            "count": total,
            "next": f"?page={page + 1}" if end < total else None,
            "previous": f"?page={page - 1}" if page > 1 else None,
            "results": results,
        })


class AdminOrderDetailView(APIView):
    """تغییر وضعیت سفارش توسط مدیر."""

    permission_classes = [IsAdminUser]
    parser_classes = [JSONParser]

    def get_object(self, pk):
        return get_object_or_404(Order, pk=pk)

    def get(self, request, pk):
        o = self.get_object(pk)
        return Response({
            "success": True,
            "result": {
                "id": o.id,
                "order_number": o.order_number,
                "guest_name": o.guest_name,
                "guest_mobile": o.guest_mobile,
                "user": o.user_id,
                "user_mobile": o.user.mobile if o.user else None,
                "status": o.status,
                "payment_status": o.payment_status,
                "total_amount": o.total_amount,
                "created_at": o.created_at.isoformat(),
                "items_count": o.items.count(),
            },
        })

    def patch(self, request, pk):
        o = self.get_object(pk)
        d = request.data
        if "status" in d:
            o.status = d.get("status")
        if "payment_status" in d:
            o.payment_status = d.get("payment_status")
        if "cancellation_reason" in d:
            o.cancellation_reason = d.get("cancellation_reason", "")
        o.save()
        return Response({
            "success": True,
            "result": {
                "id": o.id,
                "order_number": o.order_number,
                "status": o.status,
                "payment_status": o.payment_status,
                "cancellation_reason": o.cancellation_reason,
            },
        })
