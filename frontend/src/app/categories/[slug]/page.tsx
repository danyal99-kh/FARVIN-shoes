import type { Metadata } from "next";
import Storefront from "@/components/Storefront";

export const metadata: Metadata = {
  title: "دسته‌بندی محصولات | FARVIN SHOES",
  description: "محصولات دسته‌بندی‌شده فروشگاه FARVIN SHOES",
};

export default function CategoryPage() {
  return <Storefront />;
}
