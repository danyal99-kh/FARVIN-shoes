import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "تکمیل سفارش | FARVIN SHOES",
  description: "تکمیل اطلاعات ارسال و پرداخت سفارش در FARVIN SHOES",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return <Storefront />;
}
