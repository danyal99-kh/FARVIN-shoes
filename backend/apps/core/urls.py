from django.urls import path
from .views import (
    DashboardStatsView,
    AdminOrderListView,
    AdminOrderDetailView,
    AdminProductListView,
    AdminProductDetailView,
    AdminCategoryListView,
    AdminCategoryDetailView,
    AdminBrandListView,
    AdminBrandDetailView,
    AdminDiscountListView,
    AdminDiscountDetailView,
    AdminBannerListView,
    AdminBannerDetailView,
    AdminUserListView,
    AdminUserDetailView,
)

urlpatterns = [
    # Administrative dashboard endpoints (graphical admin panel)
    path("admin/dashboard-stats/", DashboardStatsView.as_view(), name="admin-dashboard-stats"),
    path("admin/orders/", AdminOrderListView.as_view(), name="admin-orders"),
    path("admin/orders/<int:pk>/", AdminOrderDetailView.as_view(), name="admin-order-detail"),
    path("admin/products/", AdminProductListView.as_view(), name="admin-products"),
    path("admin/products/<int:pk>/", AdminProductDetailView.as_view(), name="admin-product-detail"),
    path("admin/categories/", AdminCategoryListView.as_view(), name="admin-categories"),
    path("admin/categories/<int:pk>/", AdminCategoryDetailView.as_view(), name="admin-category-detail"),
    path("admin/brands/", AdminBrandListView.as_view(), name="admin-brands"),
    path("admin/brands/<int:pk>/", AdminBrandDetailView.as_view(), name="admin-brand-detail"),
    path("admin/discounts/", AdminDiscountListView.as_view(), name="admin-discounts"),
    path("admin/discounts/<int:pk>/", AdminDiscountDetailView.as_view(), name="admin-discount-detail"),
    path("admin/banners/", AdminBannerListView.as_view(), name="admin-banners"),
    path("admin/banners/<int:pk>/", AdminBannerDetailView.as_view(), name="admin-banner-detail"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-users"),
    path("admin/users/<int:pk>/", AdminUserDetailView.as_view(), name="admin-user-detail"),
]
