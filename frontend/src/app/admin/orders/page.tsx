"use client";

import { useEffect, useState } from "react";
import { fetchAdminOrders, updateOrderStatus } from "@/lib/api/admin";
import {
  ShoppingCart,
  CreditCard,
  Clock,
  CheckCircle,
  XCircle,
  Package,
  AlertTriangle,
  Filter,
  Search,
  ArrowRight,
} from "lucide-react";

type OrderStatusInfo = {
  label: string;
  color: string;
};

const STATUS_MAP: Record<string, OrderStatusInfo> = {
  awaiting_payment: { label: "در انتظار پرداخت", color: "#D6A45F" },
  pending_review: { label: "در انتظار بررسی", color: "#2563EB" },
  approved: { label: "تایید شده", color: "#16A34A" },
  preparing: { label: "در حال آماده‌سازی", color: "#7C3AED" },
  handed_to_post: { label: "تحویل به پست", color: "#EA580C" },
  shipped: { label: "ارسال شده", color: "#0891B2" },
  delivered: { label: "تحویل شده", color: "#15803D" },
  cancelled: { label: "لغو شده", color: "#DC2626" },
};

const PAYMENT_MAP: Record<string, OrderStatusInfo> = {
  pending: { label: "در انتظار", color: "#D6A45F" },
  successful: { label: "موفق", color: "#16A34A" },
  failed: { label: "ناموفق", color: "#DC2626" },
  cancelled: { label: "لغو شده", color: "#6B7280" },
  refunded: { label: "بازپرداخت شده", color: "#4F46E5" },
};

export default function AdminOrders() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");

  useEffect(() => {
    loadOrders();
  }, [filterStatus]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrders({
        status: filterStatus || undefined,
        page: 1,
      });
      setOrders(res.results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      await updateOrderStatus(orderId, { status: newStatus });
      loadOrders();
    } catch (e) {
      alert("تغییر وضعیت با خطا مواجه شد.");
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <ShoppingCart size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری سفارش‌ها...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت سفارش‌ها</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            مشاهده، تایید و تغییر وضعیت سفارشات مشتریان
          </p>
        </div>
        <button
          onClick={() => setFilterStatus("")}
          className="flex items-center gap-2 px-4 py-2 bg-[#292B27] text-[#F5F3EF]/80 rounded-lg text-sm hover:border-[#D6A45F] border transition"
        >
          <Filter size={16} strokeWidth={2} />
          حذف فیلتر
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 mb-4">
        {Object.entries(STATUS_MAP).map(([key, info]) => (
          <button
            key={key}
            onClick={() => setFilterStatus(key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
              filterStatus === key
                ? `bg-[#D6A45F] text-[#171A20]`
                : `bg-[#171A20] border border-[#3A3A37] text-[#F5F3EF]/70 hover:bg-[#292B27]`
            }`}
          >
            {info.label}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#3A3A37] text-xs uppercase text-[#888]">
              <th className="pb-3 font-semibold">شماره سفارش</th>
              <th className="pb-3 font-semibold">مشتری</th>
              <th className="pb-3 font-semibold">مبلغ</th>
              <th className="pb-3 font-semibold">وضعیت سفارش</th>
              <th className="pb-3 font-semibold">وضعیت پرداخت</th>
              <th className="pb-3 font-semibold">تاریخ</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#888]">
                  سفارشی یافت نشد.
                </td>
              </tr>
            ) : (
              orders.map((o) => (
                <tr key={o.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4 font-mono text-[#F5F3EF]/90">
                    {o.order_number}
                  </td>
                  <td className="py-4">
                    <div>
                      <p className="text-[#F5F3EF]/90">
                        {o.guest_name || (o.user_mobile ? "کاربر " + o.user_mobile : "ناشناس")}
                      </p>
                      <p className="text-[10px] text-[#888]">
                        {o.guest_mobile || o.user_mobile}
                      </p>
                    </div>
                  </td>
                  <td className="py-4 font-mono text-[#F5F3EF]">
                    {o.total_amount.toLocaleString("fa-IR")} تومان
                  </td>
                  <td className="py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border ${
                        STATUS_MAP[o.status]?.color
                      }`}
                      style={{
                        backgroundColor:
                          STATUS_MAP[o.status]?.color + "20",
                        color: STATUS_MAP[o.status]?.color,
                        borderColor: STATUS_MAP[o.status]?.color + "40",
                      }}
                    >
                      {STATUS_MAP[o.status]?.label || o.status}
                    </span>
                  </td>
                  <td className="py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor:
                          PAYMENT_MAP[o.payment_status]?.color + "20",
                        color: PAYMENT_MAP[o.payment_status]?.color,
                        borderColor: PAYMENT_MAP[o.payment_status]?.color + "40",
                      }}
                    >
                      {PAYMENT_MAP[o.payment_status]?.label || o.payment_status}
                    </span>
                  </td>
                  <td className="py-4 font-mono text-[#888]">
                    {new Date(o.created_at).toLocaleDateString("fa-IR")}
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center gap-2">
                      <select
                        value={o.status}
                        onChange={(e) =>
                          handleStatusChange(o.id, e.target.value)
                        }
                        className="text-xs bg-[#171A20] border border-[#4A4C47] text-[#F5F3EF]/80 rounded px-2 py-1 focus:border-[#D6A45F] outline-none"
                      >
                        {Object.entries(STATUS_MAP).map(([key, info]) => (
                          <option key={key} value={key}>
                            {info.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}