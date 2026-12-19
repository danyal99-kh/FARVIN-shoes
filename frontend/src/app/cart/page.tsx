import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "سبد خرید | FARVIN SHOES",
  description: "سبد خرید شما در فروشگاه FARVIN SHOES",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <Storefront />;
}
