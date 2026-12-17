"use client";

import { useEffect, useState } from "react";
import { fetchDashboardStats } from "@/lib/api/admin";
import {
  ShoppingCart,
  Package,
  CreditCard,
  Users,
  Bell,
  Percent,
  Image as LucideImage,
  Tag,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";

type StatCard = {
  title: string;
  value: string | number;
  subtitle: string;
  icon: React.ElementType;
  color: string;
  trend?: { label: string; value: number; up: boolean };
};

export default function Dashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardStats()
      .then((res) => setStats(res))
      .catch(() => setStats(null))
      .finally(() => setLoading(false));
  }, []);

  const cards: StatCard[] = [
    {
      title: "كل سفارش‌ها",
      value: stats?.total_orders ?? 0,
      subtitle: "ثبت‌شده در سیستم",
      icon: ShoppingCart,
      color: "#D6A45F",
      trend: { label: "۷ روز اخیر", value: stats?.orders_7d ?? 0, up: true },
    },
    {
      title: "در انتظار پرداخت",
      value: stats?.pending_orders ?? 0,
      subtitle: "بخش بررسی نشده",
      icon: CreditCard,
      color: "#8D3548",
      trend: { label: "۲۴ ساعت اخیر", value: stats?.orders_24h ?? 0, up: false },
    },
    {
      title: "مبلغ فروش‌ها",
      value: stats?.total_sales ?? 0,
      subtitle: "تومان",
      icon: Percent,
      color: "#292B27",
    },
    {
      title: "محصولات",
      value: stats?.total_products ?? 0,
      subtitle: "وضعیت بررسی نشده",
      icon: Package,
      color: "#D6A45F",
    },
    {
      title: "کاربران",
      value: stats?.total_users ?? 0,
      subtitle: "ثبت‌نام کرده‌اند",
      icon: Users,
      color: "#8D3548",
    },
    {
      title: "تخفیف‌های فعال",
      value: stats?.active_discounts ?? 0,
      subtitle: "کد تخفیف فعال",
      icon: Bell,
      color: "#292B27",
    },
  ];

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <div className="animate-pulse rounded-full h-12 w-12 bg-[#D6A45F]"></div>
        <p className="mt-4 text-[#F5F3EF]/80 text-sm">بارگذاری دیشبورد...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">دیشبورد مدیریت</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            بررسی کلی وضعیت فروشگاه فروین شوز
          </p>
        </div>
        <div className="flex gap-2">
          <button className="px-4 py-2 bg-[#292B27] text-[#F5F3EF]/80 rounded-lg text-sm hover:bg-[#8D3548]/50 transition">
            تجزیه و تحلیل
          </button>
          <button className="px-4 py-2 bg-[#292B27] text-[#F5F3EF]/80 rounded-lg text-sm hover:bg-[#8D3548]/50 transition">
            گزارش‌گیری
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
        {cards.map((card) => (
          <div
            key={card.title}
            className="bg-[#292B27] border border-[#3A3A37] rounded-xl p-6 hover:border-[#D6A45F]/50 transition"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 rounded-lg bg-[#171A20]/50 text-[#D6A45F]">
                <card.icon size={20} strokeWidth={2} />
              </div>
              <div className="w-8 h-8 rounded-full bg-[#8D3548]/20 flex items-center justify-center text-[#8D3548] text-[10px]">
                New
              </div>
            </div>
            <p className="text-xs text-[#888] uppercase tracking-wider font-semibold mb-1">
              {card.title}
            </p>
            <p className="text-3xl font-bold text-[#F5F3EF]">{card.value}</p>
            <p className="text-xs text-[#F5F3EF]/60 mt-1">{card.subtitle}</p>
            {card.trend && (
              <div className="mt-4 pt-3 border-t border-[#3A3A37] flex items-center gap-1">
                <span
                  className={`text-[10px] font-semibold ${
                    card.trend.up ? "text-[#4ade80]" : "text-[#f87171]"
                  }`}
                >
                  {card.trend.up ? "▲" : "▼"} {card.trend.value}%
                </span>
                <span className="text-[10px] text-[#888]">{card.trend.label}</span>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders Placeholder */}
        <div className="bg-[#292B27] border border-[#3A3A37] rounded-xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sm font-bold text-[#F5F3EF]">سفارش‌های اخیر</h2>
            <a href="/admin/orders" className="text-xs text-[#D6A45F] hover:underline">
              مشاهده همه <span>→</span>
            </a>
          </div>
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-lg border border-[#3A3A37]/50"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#171A20] flex items-center justify-center text-xs font-bold text-[#D6A45F]">
                    F{i}
                  </div>
                  <div>
                    <p className="text-sm text-[#F5F3EF]">سفارش #{1000 + i}</p>
                    <p className="text-[10px] text-[#888]">
                      ۰۹۱۲۰۰۰۰۰۰{ i }
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-[#F5F3EF]">
                    {500000 * i} تومان
                  </p>
                  <span className="text-[10px] text-[#4ade80] font-medium">
                    در انتظار پرداخت
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="bg-[#292B27] border border-[#3A3A37] rounded-xl p-6">
          <h2 className="text-sm font-bold text-[#F5F3EF] mb-6">عملیات سریع</h2>
          <div className="grid grid-cols-2 gap-4">
            <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-[#3A3A37] hover:border-[#D6A45F] hover:bg-[#D6A45F]/10 transition group">
              <Package size={24} strokeWidth={2} className="text-[#F5F3EF]/80 group-hover:text-[#D6A45F]" />
              <span className="text-[10px] font-semibold text-[#F5F3EF]/80 group-hover:text-[#D6A45F]">
                افزودن محصول
              </span>
            </button>
            <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-[#3A3A37] hover:border-[#D6A45F] hover:bg-[#D6A45F]/10 transition group">
              <ShoppingCart size={24} strokeWidth={2} className="text-[#F5F3EF]/80 group-hover:text-[#D6A45F]" />
              <span className="text-[10px] font-semibold text-[#F5F3EF]/80 group-hover:text-[#D6A45F]">
                بررسی سفارشات
              </span>
            </button>
            <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-[#3A3A37] hover:border-[#D6A45F] hover:bg-[#D6A45F]/10 transition group">
              <Tag size={24} strokeWidth={2} className="text-[#F5F3EF]/80 group-hover:text-[#D6A45F]" />
              <span className="text-[10px] font-semibold text-[#F5F3EF]/80 group-hover:text-[#D6A45F]">
                کد تخفیف جدید
              </span>
            </button>
            <button className="flex flex-col items-center gap-2 p-4 rounded-lg border border-[#3A3A37] hover:border-[#D6A45F] hover:bg-[#D6A45F]/10 transition group">
              <LucideImage size={24} strokeWidth={2} className="text-[#F5F3EF]/80 group-hover:text-[#D6A45F]" />
              <span className="text-[10px] font-semibold text-[#F5F3EF]/80 group-hover:text-[#D6A45F]">
                آپلود بنر
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}