import api from "../api";

export type OrderItem = {
  id: number;
  product_name_snapshot: string;
  color: string;
  size: string;
  quantity: number;
  unit_price: number;
  total_price: number;
};

export type Order = {
  id: number;
  order_number: string;
  user?: number;
  guest_name?: string;
  guest_mobile?: string;
  guest_province?: string;
  guest_city?: string;
  guest_address?: string;
  guest_postal_code?: string;
  shipping_cost: number;
  discount_amount: number;
  subtotal: number;
  total_amount: number;
  status: string;
  payment_status: string;
  cancellation_reason?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
};

export type PaginatedOrders = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Order[];
};

/**
 * لیست سفارش‌های کاربر/مدیر
 */
export async function fetchOrders(): Promise<Order[]> {
  const { data } = await api.get<PaginatedOrders>("/orders/");
  return data.results;
}

/**
 * جزئیات یک سفارش
 */
export async function fetchOrderDetail(orderNumber: string): Promise<Order> {
  // order_number به عنوان lookup استفاده می‌شود
  const { data } = await api.get<Order>(`/orders/${orderNumber}/`);
  return data;
}

/**
 * ایجاد سفارش مهمان (سیمنتیوم placeholder تا اتصال کامل به API پرداخت)
 */
export async function createGuestOrder(payload: {
  guest_name: string;
  guest_mobile: string;
  guest_province: string;
  guest_city: string;
  guest_address: string;
  guest_postal_code: string;
  items: Array<{ variant: number; quantity: number }>;
  shipping_cost: number;
  discount_amount: number;
  subtotal: number;
  total_amount: number;
}): Promise<Order> {
  const { data } = await api.post<Order>("/orders/", payload);
  return data;
}