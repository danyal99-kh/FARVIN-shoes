from rest_framework import serializers
from .models import Category, Brand, ProductAttribute, ProductAttributeValue, Product, ProductVariant, ProductImage


class CategorySerializer(serializers.ModelSerializer):
    children = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "image", "parent", "is_active", "sort_order", "children"]

    def get_children(self, obj):
        return CategorySerializer(obj.children.filter(is_active=True), many=True).data


class BrandSerializer(serializers.ModelSerializer):
    class Meta:
        model = Brand
        fields = ["id", "name", "slug", "logo", "is_active"]


class ProductAttributeSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductAttribute
        fields = ["id", "name", "code", "data_type", "is_filterable"]


class ProductAttributeValueSerializer(serializers.ModelSerializer):
    attribute_code = serializers.CharField(source="attribute.code", read_only=True)

    class Meta:
        model = ProductAttributeValue
        fields = ["id", "attribute", "attribute_code", "value"]


class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "variant", "image", "image_url", "alt_text", "is_primary", "sort_order"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url if obj.image else None


class ProductVariantSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    final_price = serializers.IntegerField(read_only=True)
    available_stock = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProductVariant
        fields = [
            "id", "product", "color", "size", "sku", "stock", "reserved_stock",
            "available_stock", "price_modifier", "final_price", "is_active", "images",
        ]


class ProductListSerializer(serializers.ModelSerializer):
    """برای لیست محصولات — فقط اطلاعات لازم."""
    variants = ProductVariantSerializer(many=True, read_only=True)
    primary_image = serializers.SerializerMethodField()
    category_name = serializers.CharField(source="category.name", read_only=True)
    brand_name = serializers.CharField(source="brand.name", read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "short_description", "base_price",
            "category", "category_name", "brand", "brand_name", "gender",
            "status", "is_featured", "is_bestseller", "is_new", "variants",
            "primary_image", "created_at",
        ]

    def get_primary_image(self, obj):
        primary = obj.variants.filter(is_active=True).prefetch_related("images").first()
        if primary:
            img = primary.images.filter(is_primary=True).first() or primary.images.first()
            if img:
                request = self.context.get("request")
                if img.image and request:
                    return request.build_absolute_uri(img.image.url)
                return img.image.url if img.image else None
        return None


class ProductDetailSerializer(serializers.ModelSerializer):
    """برای صفحه جزئیات محصول."""
    variants = ProductVariantSerializer(many=True, read_only=True)
    attribute_values = ProductAttributeValueSerializer(many=True, read_only=True)
    category = CategorySerializer(read_only=True)
    brand = BrandSerializer(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "description", "short_description", "base_price",
            "category", "brand", "gender", "status", "is_featured", "is_bestseller",
            "is_new", "variants", "attribute_values", "created_at",
        ]


class ProductCreateUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "name", "slug", "description", "short_description", "category", "brand",
            "gender", "base_price", "status", "is_featured", "is_bestseller", "is_new",
        ]