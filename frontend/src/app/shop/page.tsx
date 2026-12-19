import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "فروشگاه | FARVIN SHOES",
  description: "خرید آنلاین کفش‌های اورجینال مردانه، زنانه و یونیسکس از FARVIN SHOES با فیلتر قیمت، سایز و برند.",
  alternates: { canonical: "/shop" },
};

export default function ShopPage() {
  return <Storefront />;
}
