"use client";
import Crud from "@/components/admin/Crud";

export default function Page() {
  return <Crud title="بنرها" res="banners" fields={[
    { k: "title", l: "عنوان" }, { k: "image_desktop", l: "تصویر دسکتاپ", t: "file" },
    { k: "image_mobile", l: "تصویر موبایل", t: "file" }, { k: "link_url", l: "لینک" },
    { k: "placement", l: "مکان", t: "select", o: [["home_hero", "اصلی"], ["home_side", "کنار"]] },
    { k: "start_date", l: "شروع", t: "datetime" }, { k: "end_date", l: "پایان", t: "datetime" },
    { k: "sort_order", l: "ترتیب", t: "number" }, { k: "is_active", l: "فعال", t: "check" },
  ]} />;
}
