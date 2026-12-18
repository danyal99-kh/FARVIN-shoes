"use client";
import Crud from "@/components/admin/Crud";

export default function Page() {
  return <Crud title="کدهای تخفیف" res="discounts" fields={[
    { k: "code", l: "کد" },
    { k: "type", l: "نوع", t: "select", o: [["percentage", "درصدی"], ["fixed", "مبلغ ثابت"]] },
    { k: "value", l: "مقدار", t: "number" },
    { k: "starts_at", l: "شروع", t: "datetime" }, { k: "ends_at", l: "پایان", t: "datetime" },
    { k: "max_uses", l: "حداکثر استفاده", t: "number" }, { k: "is_active", l: "فعال", t: "check" },
  ]} />;
}