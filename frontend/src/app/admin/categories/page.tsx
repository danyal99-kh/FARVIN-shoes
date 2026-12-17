"use client";

import { useEffect, useState } from "react";
import { fetchAdminCategories } from "@/lib/api/admin";
import { Tag, Plus, Edit, Trash2 } from "lucide-react";

export default function AdminCategories() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminCategories()
      .then((res) => setCategories(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <Tag size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری دسته‌بندی‌ها...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت دسته‌بندی‌ها</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            دسته‌بندی محصولات فروشگاه فروین شوز
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded-lg text-sm hover:bg-[#e6b47c] transition"
        >
          <Plus size={16} strokeWidth={2} />
          دسته‌بندی جدید
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#3A3A37] text-xs uppercase text-[#888]">
              <th className="pb-3 font-semibold">نام دسته‌بندی</th>
              <th className="pb-3 font-semibold text-right">Slug</th>
              <th className="pb-3 font-semibold text-center">دسته والد</th>
              <th className="pb-3 font-semibold text-center">وضعیت</th>
              <th className="pb-3 font-semibold text-right">ترتیب</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#888]">
                  دسته‌بندی‌ای ثبت نشده است.
                </td>
              </tr>
            ) : (
              categories.map((c) => (
                <tr key={c.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4 text-[#F5F3EF]/90 font-medium">{c.name}</td>
                  <td className="py-4 font-mono text-right text-[#888]">{c.slug}</td>
                  <td className="py-4 text-center text-[#F5F3EF]/70">
                    {c.parent ? "دارد" : "رئیشه"}
                  </td>
                  <td className="py-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor: c.is_active ? "#16A34A20" : "#DC262620",
                        color: c.is_active ? "#16A34A" : "#DC2626",
                        borderColor: c.is_active ? "#16A34A40" : "#DC262640",
                      }}
                    >
                      {c.is_active ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className="py-4 text-right font-mono text-[#F5F3EF]/80">
                    {c.sort_order}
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