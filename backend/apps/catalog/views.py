from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticatedOrReadOnly
from django.db.models import Q

from .models import Category, Brand, ProductAttribute, ProductAttributeValue, Product, ProductVariant, ProductImage
from .serializers import (
    CategorySerializer, BrandSerializer, ProductAttributeSerializer,
    ProductAttributeValueSerializer, ProductListSerializer,
    ProductDetailSerializer, ProductCreateUpdateSerializer, ProductVariantSerializer,
    ProductImageSerializer,
)


class IsAdminOrReadOnly(IsAuthenticatedOrReadOnly):
    def has_permission(self, request, view):
        if request.method in ["GET", "HEAD", "OPTIONS"]:
            return True
        return bool(request.user and request.user.is_staff)


class CategoryViewSet(viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"


class BrandViewSet(viewsets.ModelViewSet):
    queryset = Brand.objects.all()
    serializer_class = BrandSerializer
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"


class ProductAttributeViewSet(viewsets.ModelViewSet):
    queryset = ProductAttribute.objects.all()
    serializer_class = ProductAttributeSerializer
    permission_classes = [IsAdminOrReadOnly]


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().select_related("category", "brand").prefetch_related("variants__images")
    permission_classes = [IsAdminOrReadOnly]
    lookup_field = "slug"

    def get_serializer_class(self):
        if self.action == "list":
            return ProductListSerializer
        if self.action == "retrieve":
            return ProductDetailSerializer
        return ProductCreateUpdateSerializer

    def get_queryset(self):
        queryset = super().get_queryset()
        if not (self.request.user and self.request.user.is_staff):
            queryset = queryset.filter(status="published")
        category = self.request.query_params.get("category")
        brand = self.request.query_params.get("brand")
        gender = self.request.query_params.get("gender")
        is_featured = self.request.query_params.get("is_featured")
        is_bestseller = self.request.query_params.get("is_bestseller")
        is_new = self.request.query_params.get("is_new")

        if category:
            queryset = queryset.filter(Q(category__slug=category) | Q(category__parent__slug=category))
        if brand:
            queryset = queryset.filter(brand__slug=brand)
        if gender:
            queryset = queryset.filter(gender=gender)
        if is_featured is not None:
            queryset = queryset.filter(is_featured=is_featured.lower() == "true")
        if is_bestseller is not None:
            queryset = queryset.filter(is_bestseller=is_bestseller.lower() == "true")
        if is_new is not None:
            queryset = queryset.filter(is_new=is_new.lower() == "true")

        return queryset.distinct()

    @action(detail=False, methods=["get"])
    def featured(self, request):
        qs = self.get_queryset().filter(is_featured=True)
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=False, methods=["get"])
    def bestsellers(self, request):
        qs = self.get_queryset().filter(is_bestseller=True)
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)

    @action(detail=False, methods=["get"])
    def new(self, request):
        qs = self.get_queryset().filter(is_new=True)
        page = self.paginate_queryset(qs)
        serializer = self.get_serializer(page, many=True)
        return self.get_paginated_response(serializer.data)


class ProductVariantViewSet(viewsets.ModelViewSet):
    queryset = ProductVariant.objects.all().prefetch_related("images")
    serializer_class = ProductVariantSerializer
    permission_classes = [IsAdminOrReadOnly]


class ProductImageViewSet(viewsets.ModelViewSet):
    queryset = ProductImage.objects.all()
    serializer_class = ProductImageSerializer
    permission_classes = [IsAdminOrReadOnly]