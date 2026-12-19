import api, { API_URL } from "../api";

export type Category = {
  id: number;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent?: number | null;
  is_active: boolean;
  sort_order: number;
  children: Category[];
};

export type Brand = {
  id: number;
  name: string;
  slug: string;
  logo?: string;
  is_active: boolean;
};

export type ProductVariant = {
  id: number;
  color: string;
  size: string;
  sku?: string;
  stock?: number;
  reserved_stock?: number;
  available_stock: number;
  price_modifier?: number;
  final_price: number;
  original_price?: number;
  is_active: boolean;
  images: ProductImage[];
};

export type ProductImage = {
  id: number;
  variant: number;
  image?: string;
  image_url?: string;
  alt_text: string;
  is_primary: boolean;
  sort_order: number;
};

export type ProductAttributeValue = {
  id: number;
  attribute: number;
  attribute_code: string;
  value: string;
};

export type ProductListItem = {
  id: number;
  name: string;
  slug: string;
  short_description: string;
  base_price: number;
  category: number;
  category_name: string;
  category_slug?: string;
  brand: number;
  brand_name: string;
  brand_slug?: string;
  gender: string;
  status: string;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  discount_percent?: number;
  discount_starts_at?: string | null;
  discount_ends_at?: string | null;
  is_discounted?: boolean;
  final_price?: number;
  original_price?: number;
  in_stock?: boolean;
  is_purchasable?: boolean;
  available_stock?: number;
  favorite_count?: number;
  sales_count?: number;
  variants: ProductVariant[];
  primary_image?: string | null;
  created_at: string;
};

export type ProductDetail = Omit<ProductListItem, "category" | "brand"> & {
  description: string;
  attribute_values: ProductAttributeValue[];
  category: number | Category;
  brand: number | Brand;
  category_name?: string;
  brand_name?: string;
  primary_image?: string | null;
};

export type PaginatedResponse<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

/**
 * لیست محصولات با فیلتر و صفحه‌بندی
 */
export async function fetchProducts(params?: {
  category?: string;
  brand?: string;
  gender?: string;
  is_featured?: string;
  is_bestseller?: string;
  is_new?: string;
  search?: string;
  page?: number;
  page_size?: number;
  ordering?: string;
  price_min?: string | number;
  price_max?: string | number;
  size?: string;
  color?: string;
  in_stock?: string;
  section?: string;
}): Promise<PaginatedResponse<ProductListItem>> {
  const searchParams = new URLSearchParams();
  if (params?.category) searchParams.set("category", params.category);
  if (params?.brand) searchParams.set("brand", params.brand);
  if (params?.gender) searchParams.set("gender", params.gender);
  if (params?.is_featured) searchParams.set("is_featured", params.is_featured);
  if (params?.is_bestseller) searchParams.set("is_bestseller", params.is_bestseller);
  if (params?.is_new) searchParams.set("is_new", params.is_new);
  if (params?.search) searchParams.set("search", params.search);
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.page_size) searchParams.set("page_size", String(params.page_size));
  if (params?.ordering) searchParams.set("ordering", params.ordering);
  if (params?.price_min !== undefined && params?.price_min !== "") searchParams.set("price_min", String(params.price_min));
  if (params?.price_max !== undefined && params?.price_max !== "") searchParams.set("price_max", String(params.price_max));
  if (params?.size) searchParams.set("size", params.size);
  if (params?.color) searchParams.set("color", params.color);
  if (params?.in_stock) searchParams.set("in_stock", params.in_stock);
  if (params?.section) searchParams.set("section", params.section);

  const { data } = await api.get<PaginatedResponse<ProductListItem>>(
    `/catalog/products/?${searchParams.toString()}`
  );
  return data;
}

/**
 * جزئیات یک محصول بر اساس slug
 */
export async function fetchProductDetail(slug: string): Promise<ProductDetail> {
  const { data } = await api.get<ProductDetail>(`/catalog/products/${slug}/`);
  return data;
}

/**
 * محصولات انتخاب‌شده مدیر (featured)
 */
export async function fetchFeaturedProducts(): Promise<ProductListItem[]> {
  const { data } = await api.get<PaginatedResponse<ProductListItem>>(
    "/catalog/products/featured/"
  );
  return data.results;
}

/**
 * پرفروش‌ها
 */
export async function fetchBestsellers(): Promise<ProductListItem[]> {
  const { data } = await api.get<PaginatedResponse<ProductListItem>>(
    "/catalog/products/bestsellers/"
  );
  return data.results;
}

/**
 * جدیدترین‌ها
 */
export async function fetchNewArrivals(): Promise<ProductListItem[]> {
  const { data } = await api.get<PaginatedResponse<ProductListItem>>(
    "/catalog/products/new/"
  );
  return data.results;
}

/**
 * دسته‌بندی‌ها
 */
export async function fetchCategories(): Promise<Category[]> {
  const { data } = await api.get<PaginatedResponse<Category>>(
    "/catalog/categories/"
  );
  return data.results;
}

/**
 * برندها
 */
export async function fetchBrands(): Promise<Brand[]> {
  const { data } = await api.get<PaginatedResponse<Brand>>(
    "/catalog/brands/"
  );
  return data.results;
}

/**
 * بخش‌های داینامیک صفحه اصلی (مدیریت‌شده از پنل ادمین)
 */
export type HomeSection = {
  key: string;
  title: string;
  subtitle: string;
  is_active: boolean;
  is_manual: boolean;
  display_limit: number;
  sort_order: number;
  show_view_all: boolean;
  total_count: number;
  products: ProductListItem[];
};

export async function fetchHomeSections(): Promise<HomeSection[]> {
  const { data } = await api.get<{ success: boolean; sections: HomeSection[] }>(
    "/catalog/home/"
  );
  return data.sections || [];
}

export async function fetchHomeSection(
  sectionKey: string,
  limit?: number
): Promise<HomeSection> {
  const query = limit ? `?limit=${encodeURIComponent(String(limit))}` : "";
  const { data } = await api.get<{ success: boolean; section: HomeSection }>(
    `/catalog/home/${encodeURIComponent(sectionKey)}/${query}`
  );
  return data.section;
}

/**
 * ثبت/حذف واقعی علاقه‌مندی برای محاسبه بخش محبوب‌ترین‌ها
 */
export async function toggleProductFavorite(
  productSlug: string,
  visitorKey: string,
  action: "add" | "remove" | "toggle" = "toggle"
): Promise<{ success: boolean; favorited: boolean; favorite_count: number }> {
  const { data } = await api.post(
    `/catalog/products/${encodeURIComponent(productSlug)}/favorite/`,
    {
      visitor_key: visitorKey,
      action,
    }
  );
  return data;
}

/**
 * بنرهای فعال صفحه اصلی
 */
export type Banner = {
  id: number;
  title: string;
  image_desktop: string;
  image_mobile: string;
  link_url: string;
  placement: string;
};

export async function fetchActiveBanners(): Promise<Banner[]> {
  const { data } = await api.get<{ banners: Banner[] }>("/banners/active/");
  return data.banners;
}