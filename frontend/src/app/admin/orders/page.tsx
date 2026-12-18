"use client";
import Crud from "@/components/admin/Crud";

export default function Page() {
  return <Crud title="سفارش‌ها" res="orders" noCreate noDelete fields={[
    { k: "order_number", l: "شماره سفارش" }, { k: "guest_name", l: "گیرنده" }, { k: "total_amount", l: "مبلغ", t: "number" },
    { k: "user_mobile", l: "موبایل کاربر" },
    { k: "status", l: "وضعیت", t: "select", o: [["awaiting_payment", "در انتظار پرداخت"], ["pending_review", "در انتظار بررسی"], ["approved", "تایید شده"], ["preparing", "آماده‌سازی"], ["handed_to_post", "تحویل به پست"], ["shipped", "ارسال شده"], ["delivered", "تحویل شده"], ["cancelled", "لغو شده"]] },
    { k: "payment_status", l: "پرداخت", t: "select", o: [["pending", "در انتظار"], ["successful", "موفق"], ["failed", "ناموفق"], ["cancelled", "لغو"], ["refunded", "بازپرداخت"]] },
  ]} />;
}
