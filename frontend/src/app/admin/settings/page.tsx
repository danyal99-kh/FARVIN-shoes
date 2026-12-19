"use client";

import { useEffect, useState } from "react";
import { fetchAdminSettings, updateAdminSettings, type StoreSettings } from "@/lib/api/admin";

const EMPTY: StoreSettings = {
  store_name: "FARVIN SHOES",
  phone: "",
  email: "",
  address: "",
  instagram: "",
  telegram: "",
  whatsapp: "",
  shipping_cost: 0,
  free_shipping_threshold: 3000000,
  announcement: "",
};

const box = "w-full p-2 rounded bg-[#171A20] border border-[#4A4C47] text-sm";

export default function AdminSettings() {
  const [form, setForm] = useState<StoreSettings>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAdminSettings()
      .then((data) => setForm({ ...EMPTY, ...data }))
      .catch((e: any) => setError(e?.response?.data?.error || "خطا در دریافت تنظیمات"))
      .finally(() => setLoading(false));
  }, []);

  const set = (key: keyof StoreSettings, value: string | number) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const updated = await updateAdminSettings({
        ...form,
        shipping_cost: Number(form.shipping_cost || 0),
        free_shipping_threshold: Number(form.free_shipping_threshold || 0),
      });
      setForm({ ...EMPTY, ...updated });
      setMessage("تنظیمات با موفقیت ذخیره شد.");
    } catch (err: any) {
      const raw = err?.response?.data?.error;
      setError(typeof raw === "string" ? raw : JSON.stringify(raw || "خطا در ذخیره تنظیمات"));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-[#F5F3EF]/70">در حال بارگذاری تنظیمات...</div>;
  }

  return (
    <form onSubmit={save} className="space-y-5 max-w-3xl">
      <h1 className="text-xl font-bold">تنظیمات فروشگاه</h1>
      {error && <p className="p-3 rounded bg-[#8D3548]/30 text-sm">{error}</p>}
      {message && <p className="p-3 rounded bg-green-900/30 text-sm text-green-300">{message}</p>}
      <div className="grid md:grid-cols-2 gap-4 p-4 rounded-xl bg-[#292B27]">
        <label className="text-xs space-y-1">
          <span className="block">نام فروشگاه</span>
          <input className={box} value={form.store_name} onChange={(e) => set("store_name", e.target.value)} required />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">تلفن</span>
          <input className={box} dir="ltr" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">ایمیل</span>
          <input className={box} dir="ltr" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">هزینه ارسال (تومان)</span>
          <input className={box} dir="ltr" type="number" min={0} value={form.shipping_cost} onChange={(e) => set("shipping_cost", Number(e.target.value))} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">سقف ارسال رایگان (تومان)</span>
          <input className={box} dir="ltr" type="number" min={0} value={form.free_shipping_threshold} onChange={(e) => set("free_shipping_threshold", Number(e.target.value))} />
        </label>
        <label className="text-xs space-y-1 md:col-span-2">
          <span className="block">نشانی</span>
          <textarea className={box} rows={2} value={form.address} onChange={(e) => set("address", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">اینستاگرام</span>
          <input className={box} dir="ltr" value={form.instagram} onChange={(e) => set("instagram", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">تلگرام</span>
          <input className={box} dir="ltr" value={form.telegram} onChange={(e) => set("telegram", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">واتساپ</span>
          <input className={box} dir="ltr" value={form.whatsapp} onChange={(e) => set("whatsapp", e.target.value)} />
        </label>
        <label className="text-xs space-y-1">
          <span className="block">متن نوار اعلان</span>
          <input className={box} value={form.announcement} onChange={(e) => set("announcement", e.target.value)} />
        </label>
      </div>
      <button disabled={saving} className="px-5 py-2.5 bg-[#D6A45F] text-[#171A20] rounded font-bold disabled:opacity-50">
        {saving ? "در حال ذخیره..." : "ذخیره تنظیمات"}
      </button>
    </form>
  );
}
