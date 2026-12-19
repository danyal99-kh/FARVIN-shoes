import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "پیگیری سفارش | FARVIN SHOES",
  description: "پیگیری وضعیت سفارش سفارش‌های FARVIN SHOES با شماره سفارش و موبایل",
  alternates: { canonical: "/order-track" },
};

export default function OrderTrackPage() {
  return <Storefront />;
}
