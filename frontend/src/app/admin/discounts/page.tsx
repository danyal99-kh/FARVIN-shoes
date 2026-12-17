"use client";

import { useEffect, useState } from "react";
import { fetchAdminDiscounts } from "@/lib/api/admin";
import { Tag, Plus, Edit, Trash2, Clock } from "lucide-react";

export default function AdminDiscounts() {
  const [discounts, setDiscounts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminDiscounts()
      .then((res) => setDiscounts(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <Tag size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری تخفیف‌ها...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت کدهای تخفیف</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            ایجاد و مدیریت کدهای تخفیفociate است.
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded-lg text-sm hover:bg-[#e6b47c] transition"
        >
          <Plus size={16} strokeWidth={2} />
          کد تخفیف جدید
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#3A3A37] text-xs uppercase text-[#888]">
              <th className="pb-3 font-semibold">کد تخفیف</th>
              <th className="pb-3 font-semibold text-center">نوع</th>
              <th className="pb-3 font-semibold text-right">مقدار</th>
              <th className="pb-3 font-semibold">تاریخ شروع</th>
              <th className="pb-3 font-semibold">تاریخ پایان</th>
              <th className="pb-3 font-semibold text-center">وضعیت</th>
              <th className="pb-3 font-semibold text-right">استفاده</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {discounts.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-[#888]">
                  کد تخفیفی ثبت نشده است.
                </td>
              </tr>
            ) : (
              discounts.map((d) => (
                <tr key={d.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4 font-mono text-[#F5F3EF]/90">{d.code}</td>
                  <td className="py-4 text-center">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-bold ${
                        d.type === "percentage"
                          ? "bg-[#2563EB]/20 text-[#2563EB]"
                          : "bg-[#0891B2]/20 text-[#0891B2]"
                      }`}
                    >
                      {d.type === "percentage" ? "درصدی" : "مبلغ ثابت"}
                    </span>
                  </td>
                  <td className="py-4 text-right font-mono text-[#F5F3EF]">
                    {d.value}
                  </td>
                  <td className="py-4 font-mono text-[#888]">
                    {new Date(d.starts_at).toLocaleDateString("fa-IR")}
                  </td>
                  <td className="py-4 font-mono text-[#888]">
                    {new Date(d.ends_at).toLocaleDateString("fa-IR")}
                  </td>
                  <td className="py-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor: d.is_active ? "#16A34A20" : "#DC262620",
                        color: d.is_active ? "#16A34A" : "#DC2626",
                        borderColor: d.is_active ? "#16A34A40" : "#DC262640",
                      }}
                    >
                      {d.is_active ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    {d.used_count} بار
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-[#F5F3EF]/80 hover:text-[#D6A45F] rounded transition">
                        <Edit size={16} strokeWidth={2} />
                      </button>
                      <button className="p-2 text-[#F5F3EF]/50 hover:text-[#DC2626] rounded transition">
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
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