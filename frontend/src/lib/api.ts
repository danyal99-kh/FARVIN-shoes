import axios from "axios";
import Cookies from "js-cookie";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
    "Accept-Language": "fa",
  },
  withCredentials: true,
});

// Attach JWT access token to every request
api.interceptors.request.use((config) => {
  const url = config.url || "";
  const isAuth = url.startsWith("/auth/login") || url.startsWith("/auth/register");
  if (typeof window !== "undefined" && !isAuth) {
    const key = url.startsWith("/admin/") ? "admin_access_token" : "access_token";
    const token = localStorage.getItem(key);
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || "";
    if (err.response?.status === 401 && !url.startsWith("/auth/login")) {
      if (url.startsWith("/admin/")) {
        localStorage.removeItem("admin_access_token");
        window.location.href = "/admin/login";
      } else {
        localStorage.removeItem("access_token");
      }
    }
    return Promise.reject(err);
  }
);

export default api;