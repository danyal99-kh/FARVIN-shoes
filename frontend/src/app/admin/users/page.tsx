"use client";

import { useEffect, useState } from "react";
import { fetchAdminUsers } from "@/lib/api/admin";
import { User, Plus, Edit } from "lucide-react";

export default function AdminUsers() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminUsers()
      .then((res) => setUsers(res))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-[400px]">
        <User size={32} strokeWidth={2} className="animate-spin mb-2 text-[#D6A45F]" />
        <p className="text-[#F5F3EF]/80 text-sm">بارگذاری کاربران...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#F5F3EF]">مدیریت کاربران</h1>
          <p className="text-[#F5F3EF]/60 text-sm">
            کاربران ثبت‌نام کرده در فروشگاه فروین شوز
          </p>
        </div>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-[#D6A45F] text-[#171A20] font-bold rounded-lg text-sm hover:bg-[#e6b47c] transition"
        >
          <Plus size={16} strokeWidth={2} />
          کاربر جدید
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#3A3A37] text-xs uppercase text-[#888]">
              <th className="pb-3 font-semibold w-12">#</th>
              <th className="pb-3 font-semibold">نام و نام خانوادگی</th>
              <th className="pb-3 font-semibold text-right">شماره موبایل</th>
              <th className="pb-3 font-semibold text-right">ایمیل</th>
              <th className="pb-3 font-semibold text-center">دسترسی مدیر</th>
              <th className="pb-3 font-semibold text-center">وضعیت</th>
              <th className="pb-3 font-semibold text-right">تاریخ ثبت‌نام</th>
              <th className="pb-3 font-semibold text-right">عملیات</th>
            </tr>
          </thead>
          <tbody className="text-sm divide-y divide-[#3A3A37]">
            {users.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-[#888]">
                  Caregister نشده است.
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.id} className="hover:bg-[#171A20]/40 transition">
                  <td className="py-4 font-mono text-right text-[#888]">{u.id}</td>
                  <td className="py-4 text-[#F5F3EF]/90">
                    {u.first_name || u.last_name ? u.first_name + " " + u.last_name : "بدون نام"}
                  </td>
                  <td className="py-4 font-mono text-right text-[#F5F3EF]/80">{u.mobile}</td>
                  <td className="py-4 font-mono text-right text-[#888]">{u.email || "—"}</td>
                  <td className="py-4 text-center">
                    <span
                      className={`px-2 py-1 rounded text-[10px] font-bold ${
                        u.is_staff
                          ? "bg-[#D6A45F]/20 text-[#D6A45F]"
                          : "bg-[#6B7280]/20 text-[#9CA3AF]"
                      }`}
                    >
                      {u.is_staff ? "مدیر" : "مستخدم"}
                    </span>
                  </td>
                  <td className="py-4 text-center">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border`}
                      style={{
                        backgroundColor: u.is_active ? "#16A34A20" : "#DC262620",
                        color: u.is_active ? "#16A34A" : "#DC2626",
                        borderColor: u.is_active ? "#16A34A40" : "#DC262640",
                      }}
                    >
                      {u.is_active ? "فعال" : "غیرفعال"}
                    </span>
                  </td>
                  <td className="py-4 font-mono text-right text-[#888]">
                    {new Date(u.date_joined).toLocaleDateString("fa-IR")}
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex items-center gap-2">
                      <button className="p-2 text-[#F5F3EF]/80 hover:text-[#D6A45F] rounded transition">
                        <Edit size={16} strokeWidth={2} />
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