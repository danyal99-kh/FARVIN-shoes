"use client";

import { useEffect, useState } from "react";
import { fetchAdminProducts } from "@/lib/api/admin";
import {
  Package,
  Edit,
  Trash2,
  Search,
  Filter,
  Plus,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  draft: { label: "پیش‌نویس", color: "#D6A45F" },
  published: { label: "منتشر شده", color: "#16A34A" },
  inactive: { label: "غیرفعال", color: "#DC2626" },
};

export default function AdminProducts() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadProducts();
  }, [filterStatus]);

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts({
        status: filterStatus || undefined,
        page: 1,
      });
      setProducts(res.results);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const visible = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.slug.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <Package size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری محصولات...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت محصولات</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            افزودن، ویرایش و مدیریت موجودی محصولات فروین شوز
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded-lg text-sm hover:bg-[#e6b47c] transition"
        >
          <Plus size={16} strokeWidth={2} />
          افزودن محصول جدید
        </button>
      </div>

      {/* Search & Filter */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="relative flex-1 md:w-96">
          <Search size={16} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#888]" />
          <input
            type="text"
            placeholder="جستجو در نام محصول..."
            className="w-full pl-9 pr-4 py-2.5 bg-[#171A20] border border-[#4A4C47] rounded-lg text-[#F5F3EF] focus:border-[#D6A45F] outline-none transition text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {Object.entries(STATUS_LABELS).map(([key, info]) => (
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
              <th className="pb-3 font-semibold w-20">تصویر</th>
              <th className="pb-3 font-semibold">نام محصول</th>
              <th className="pb-3 font-semibold">دسته‌بندی</th>
              <th className="pb-3 font-semibold">برند</th>
              <th className="pb-3 font-semibold text-right">قیمت</th>
              <th className="pb-3 font-semibold">وضعیت</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {visible.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#888]">
                  محصولی یافت نشد.
                </td>
              </tr>
            ) : (
              visible.map((p) => (
                <tr key={p.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4">
                    <div className="w-12 h-12 rounded-lg bg-[#171A20] overflow-hidden flex items-center justify-center text-[10px] text-[#888]">
                      –
                    </div>
                  </td>
                  <td className="py-4">
                    <p className="text-[#F5F3EF]/90 font-medium">{p.name}</p>
                    <p className="text-[10px] text-[#888]">{p.slug}</p>
                  </td>
                  <td className="py-4 text-[#F5F3EF]/80">{p.category_name}</td>
                  <td className="py-4 text-[#F5F3EF]/80">{p.brand_name}</td>
                  <td className="py-4 font-mono text-[#F5F3EF] text-right">
                    {p.base_price.toLocaleString("fa-IR")} تومان
                  </td>
                  <td className="py-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor:
                          STATUS_LABELS[p.status]?.color + "20",
                        color: STATUS_LABELS[p.status]?.color,
                        borderColor: STATUS_LABELS[p.status]?.color + "40",
                      }}
                    >
                      {STATUS_LABELS[p.status]?.label}
                    </span>
                    <div className="flex gap-1 mt-1">
                      {p.is_featured && (
                        <span className="text-[10px] bg-[#D6A45F]/20 text-[#D6A45F] px-2 py-0.5 rounded">
                          منتخب مدیر
                        </span>
                      )}
                      {p.is_bestseller && (
                        <span className="text-[10px] bg-[#16A34A]/20 text-[#16A34A] px-2 py-0.5 rounded">
                          پرفروش
                        </span>
                      )}
                      {p.is_new && (
                        <span className="text-[10px] bg-[#2563EB]/20 text-[#2563EB] px-2 py-0.5 rounded">
                          جدید
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-[#F5F3EF]/80 hover:text-[#D6A45F] hover:bg-[#292B27] rounded transition" title="ویرایش">
                        <Edit size={16} strokeWidth={2} />
                      </button>
                      <button className="p-2 text-[#F5F3EF]/50 hover:text-[#DC2626] rounded transition" title="حذف">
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