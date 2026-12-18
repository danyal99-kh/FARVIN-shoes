"use client";
import Crud from "@/components/admin/Crud";

export default function AdminProducts() {
  return (
    <Crud title="مدیریت محصولات" res="products" fields={[
      { k: "name", l: "نام محصول" },
      { k: "slug", l: "Slug" },
      { k: "category", l: "دسته‌بندی", t: "select", o: "categories", labelField: "name" },
      { k: "brand", l: "برند", t: "select", o: "brands", labelField: "name" },
      { k: "gender", l: "جنسیت", t: "select", o: [["male", "مردانه"], ["female", "زنانه"], ["unisex", "یونیسکس"]] },
      { k: "base_price", l: "قیمت پایه (تومان)", t: "number" },
      { k: "description", l: "توضیحات", t: "textarea", hide: true },
      { k: "short_description", l: "توضیحات کوتاه", t: "textarea", hide: true },
      { k: "status", l: "وضعیت", t: "select", o: [["draft", "پیش‌نویس"], ["published", "منتشر شده"], ["inactive", "غیرفعال"]] },
      { k: "is_featured", l: "منتخب مدیر", t: "check" },
      { k: "is_bestseller", l: "پرفروش", t: "check" },
      { k: "is_new", l: "جدید", t: "check" },
      { k: "is_active", l: "فعال", t: "check", hide: true },
    ]} />
  );
}
