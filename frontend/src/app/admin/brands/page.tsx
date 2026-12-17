"use client";

import { useEffect, useState } from "react";
import { fetchAdminBrands } from "@/lib/api/admin";
import { Image as LucideImage, Plus, Edit, Trash2 } from "lucide-react";

export default function AdminBrands() {
  const [brands, setBrands] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminBrands()
      .then((res) => setBrands(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <LucideImage size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری برندها...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت برندها</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            برندهای محصولات فروین شوز
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded-lg text-sm hover:bg-[#e6b47c] transition"
        >
          <Plus size={16} strokeWidth={2} />
          برند جدید
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#3A3A37] text-xs uppercase text-[#888]">
              <th className="pb-3 font-semibold w-20">لوگو</th>
              <th className="pb-3 font-semibold">نام برند</th>
              <th className="pb-3 font-semibold text-right">Slug</th>
              <th className="pb-3 font-semibold text-center">وضعیت</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {brands.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-[#888]">
                  برندی ثبت نشده است.
                </td>
              </tr>
            ) : (
              brands.map((b) => (
                <tr key={b.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4">
                    <div className="w-10 h-10 rounded-full bg-[#171A20] overflow-hidden flex items-center justify-center text-[10px] text-[#888] border border-[#3A3A37]">
                      B
                    </div>
                  </td>
                  <td className="py-4 text-[#F5F3EF]/90 font-medium">{b.name}</td>
                  <td className="py-4 font-mono text-right text-[#888]">{b.slug}</td>
                  <td className="py-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor: b.is_active ? "#16A34A20" : "#DC262620",
                        color: b.is_active ? "#16A34A" : "#DC2626",
                        borderColor: b.is_active ? "#16A34A40" : "#DC262640",
                      }}
                    >
                      {b.is_active ? "فعال" : "غیرفعال"}
                    </span>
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