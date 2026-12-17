"""
VNهای ادمین پنل مدیریت FARVIN.
آمار دیشبورد و لیست‌های عمومی برای داشبورد مدیر.
"""

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAdminUser
from django.db.models import Count, Sum
from django.utils import timezone
from datetime import timedelta

from apps.orders.models import Order
from apps.catalog.models import Product, ProductVariant
from apps.accounts.models import User
from apps.discounts.models import DiscountCode
from apps.banners.models import Banner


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


class AdminOrderListView(APIView):
    """لیست سفارش‌ها برای پنل مدیریت."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        qs = Order.objects.all().select_related("user").order_by("-created_at")

        status = request.query_params.get("status")
        payment_status = request.query_params.get("payment_status")
        page = int(request.query_params.get("page", "1"))
        page_size = int(request.query_params.get("page_size", "20"))

        if status:
            qs = qs.filter(status=status)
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


class AdminProductListView(APIView):
    """لیست محصولات برای پنل مدیریت."""

    permission_classes = [IsAdminUser]

    def get(self, request):
        from apps.catalog.models import Category, Brand

        qs = Product.objects.all().select_related("category", "brand").order_by("-created_at")

        status = request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)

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


class AdminCategoryListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        from apps.catalog.models import Category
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


class AdminBrandListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        from apps.catalog.models import Brand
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


class AdminDiscountListView(APIView):
    permission_classes = [IsAdminUser]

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


class AdminBannerListView(APIView):
    permission_classes = [IsAdminUser]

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


class AdminUserListView(APIView):
    permission_classes = [IsAdminUser]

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