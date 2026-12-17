from django.urls import path
from .views import (
    DashboardStatsView,
    AdminOrderListView,
    AdminProductListView,
    AdminCategoryListView,
    AdminBrandListView,
    AdminDiscountListView,
    AdminBannerListView,
    AdminUserListView,
)

urlpatterns = [
    # Administrative dashboard endpoints (graphical admin panel)
    path("admin/dashboard-stats/", DashboardStatsView.as_view(), name="admin-dashboard-stats"),
    path("admin/orders/", AdminOrderListView.as_view(), name="admin-orders"),
    path("admin/products/", AdminProductListView.as_view(), name="admin-products"),
    path("admin/categories/", AdminCategoryListView.as_view(), name="admin-categories"),
    path("admin/brands/", AdminBrandListView.as_view(), name="admin-brands"),
    path("admin/discounts/", AdminDiscountListView.as_view(), name="admin-discounts"),
    path("admin/banners/", AdminBannerListView.as_view(), name="admin-banners"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users"),
]