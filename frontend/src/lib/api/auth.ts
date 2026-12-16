import api from "../api";

export type User = {
  id: number;
  mobile: string;
  email: string;
  first_name: string;
  last_name: string;
  default_address?: string;
  city?: string;
  province?: string;
  postal_code?: string;
  date_joined: string;
};

export type RegisterData = {
  mobile: string;
  password: string;
  email?: string;
  first_name?: string;
  last_name?: string;
};

export type LoginData = {
  mobile: string;
  password: string;
};

export type TokenResponse = {
  access: string;
  refresh: string;
  user: User;
};

/**
 * ثبت‌نام کاربر جدید
 */
export async function register(data: RegisterData): Promise<{ success: boolean; user: User }> {
  const { data: response } = await api.post<{ success: boolean; user: User }>(
    "/auth/register/",
    data
  );
  return response;
}

/**
 * ورود کاربر و دریافت توکن
 */
export async function login(data: LoginData): Promise<TokenResponse> {
  const { data: response } = await api.post<TokenResponse>("/auth/login/", data);
  if (response.access) {
    localStorage.setItem("access_token", response.access);
    localStorage.setItem("refresh_token", response.refresh);
  }
  return response;
}

/**
 * خروج کاربر
 */
export async function logout(): Promise<void> {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

/**
 * دریافت مشخصات کاربر فعلی
 */
export async function fetchMe(): Promise<User> {
  const { data } = await api.get<{ success: boolean; user: User }>("/auth/me/");
  return data.user;
}

/**
 * به‌روزرسانی مشخصات کاربر
 */
export async function updateMe(data: Partial<User>): Promise<User> {
  const { data: response } = await api.patch<{ success: boolean; user: User }>(
    "/auth/me/",
    data
  );
  return response.user;
}

/**
 * خواندن توکن ذخیره‌شده
 */
export function getAccessToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem("access_token");
}