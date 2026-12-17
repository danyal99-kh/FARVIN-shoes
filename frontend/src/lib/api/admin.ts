import api from "../api";

export type AdminUser = {
  id: number;
  mobile: string;
  email: string;
  first_name: string;
  last_name: string;
  is_staff: boolean;
  is_superuser: boolean;
  date_joined: string;
};

export type AdminLoginResponse = {
  access: string;
  refresh: string;
  user: AdminUser;
};

export type AdminOrderStatus = {
  key: string;
  label: string;
  color: string;
};

/**
 * پاسخ لیست صفحه‌بندی‌شده
 */
type AdminPaginated<T> = {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
};

/**
 * پاسخ دیشبورد
 */
type DashboardStatsResponse = {
  success: boolean;
  stats: DashboardStats;
};

/**
 * ورود مدیر به پنل مدیریت
 */
export async function adminLogin(data: {
  mobile: string;
  password: string;
}): Promise<AdminLoginResponse> {
  const { data: response } = await api.post<AdminLoginResponse>(
    "/auth/login/",
    data
  );
  if (response.access) {
    localStorage.setItem("admin_access_token", response.access);
    localStorage.setItem("admin_refresh_token", response.refresh);
    localStorage.setItem("admin_user", JSON.stringify(response.user));
  }
  return response;
}

/**
 * خروج مدیر
 */
export async function adminLogout(): Promise<void> {
  localStorage.removeItem("admin_access_token");
  localStorage.removeItem("admin_refresh_token");
  localStorage.removeItem("admin_user");
}

/**
 * دریافت مشخصات مدیر فعلی از localStorage
 */
export function getAdminUser(): AdminUser | null {
  if (typeof localStorage === "undefined") return null;
  const raw = localStorage.getItem("admin_user");
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

/**
 * خواندن توکن مدیریت
 */
export function getAdminToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem("admin_access_token");
}

/**
 * بررسی مدیر به لاگ رسیده باشد
 */
export function isAdminAuthenticated(): boolean {
  return !!getAdminToken();
}

/**
 * آمار دیشبورد مدیریت
 */
export type DashboardStats = {
  total_orders: number;
  orders_24h: number;
  orders_7d: number;
  pending_orders: number;
  total_sales: number;
  total_products: number;
  published_products: number;
  total_variants: number;
  total_users: number;
  active_discounts: number;
  active_banners: number;
};

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const { data } = await api.get<DashboardStatsResponse>(
    "/admin/dashboard-stats/"
  );
  return data.stats;
}

/**
 * سفارش‌ها برای پنل مدیریت
 */
export type AdminOrder = {
  id: number;
  order_number: string;
  guest_name?: string;
  guest_mobile?: string;
  user?: number;
  user_mobile?: string;
  status: string;
  payment_status: string;
  total_amount: number;
  created_at: string;
  items_count: number;
};

export async function fetchAdminOrders(params?: {
  status?: string;
  payment_status?: string;
  page?: number;
}): Promise<AdminPaginated<AdminOrder>> {
  const sp = new URLSearchParams();
  if (params?.status) sp.set("status", params.status);
  if (params?.payment_status) sp.set("payment_status", params.payment_status);
  if (params?.page) sp.set("page", String(params.page));
  const { data } = await api.get<AdminPaginated<AdminOrder>>(
    `/admin/orders/?${sp.toString()}`
  );
  return data;
}

/**
 * تغییر وضعیت سفارش توسط مدیر
 */
export async function updateOrderStatus(
  orderId: number | string,
  payload: { status: string; cancellation_reason?: string }
): Promise<AdminOrder> {
  const { data } = await api.patch<AdminOrder>(
    `/admin/orders/${orderId}/`,
    payload
  );
  return data;
}

/**
 * محصولات برای مدیریت
 */
export type AdminProduct = {
  id: number;
  name: string;
  slug: string;
  category: number;
  category_name: string;
  brand: number;
  brand_name: string;
  base_price: number;
  status: string;
  is_featured: boolean;
  is_bestseller: boolean;
  is_new: boolean;
  created_at: string;
};

export async function fetchAdminProducts(params?: {
  status?: string;
  page?: number;
}): Promise<AdminPaginated<AdminProduct>> {
  const sp = new URLSearchParams();
  if (params?.status) sp.set("status", params.status);
  if (params?.page) sp.set("page", String(params.page));
  const { data } = await api.get<AdminPaginated<AdminProduct>>(
    `/admin/products/?${sp.toString()}`
  );
  return data;
}

/**
 * دسته‌بندی‌ها
 */
export type AdminCategory = {
  id: number;
  name: string;
  slug: string;
  parent?: number | null;
  is_active: boolean;
  sort_order: number;
};

export async function fetchAdminCategories(): Promise<AdminCategory[]> {
  const { data } = await api.get<AdminPaginated<AdminCategory>>(
    "/admin/categories/"
  );
  return data.results;
}

/**
 * برندها
 */
export type AdminBrand = {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
};

export async function fetchAdminBrands(): Promise<AdminBrand[]> {
  const { data } = await api.get<AdminPaginated<AdminBrand>>("/admin/brands/");
  return data.results;
}

/**
 * تخفیف‌ها
 */
export type AdminDiscount = {
  id: number;
  code: string;
  type: string;
  value: number;
  starts_at: string;
  ends_at: string;
  is_active: boolean;
  used_count: number;
};

export async function fetchAdminDiscounts(): Promise<AdminDiscount[]> {
  const { data } = await api.get<AdminPaginated<AdminDiscount>>(
    "/admin/discounts/"
  );
  return data.results;
}

/**
 * بنرها
 */
export type AdminBanner = {
  id: number;
  title: string;
  placement: string;
  is_active: boolean;
  start_date: string;
  end_date: string;
  sort_order: number;
};

export async function fetchAdminBanners(): Promise<AdminBanner[]> {
  const { data } = await api.get<AdminPaginated<AdminBanner>>("/admin/banners/");
  return data.results;
}

/**
 * کاربران
 */
export type AdminUserList = {
  id: number;
  mobile: string;
  first_name: string;
  last_name: string;
  email: string;
  is_staff: boolean;
  is_active: boolean;
  date_joined: string;
};

export async function fetchAdminUsers(): Promise<AdminUserList[]> {
  const { data } = await api.get<AdminPaginated<AdminUserList>>("/admin/users/");
  return data.results;
}