import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "نتیجه پرداخت | FARVIN SHOES",
  robots: { index: false, follow: false },
};

export default function PaymentResultPage() {
  return <Storefront />;
}
