import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FARVIN SHOES | PREMIUM FOOTWEAR",
  description: "فروشگاه اینترنتی کفش‌های اورجینال و پریمیوم FARVIN SHOES. بهترین کتانی‌های مردانه، زنانه و یونیسکس با ضمانت اصالت.",
  keywords: "فروین شوز, کفش, کتانی, فروشگاه اینترنتی کفش, FARVIN SHOES, پریمیوم فوتوير",
  authors: [{ name: "FARVIN SHOES" }],
  openGraph: {
    title: "FARVIN SHOES | PREMIUM FOOTWEAR",
    description: "فروشگاه اینترنتی کفش‌های اورجینال و پریمیوم FARVIN SHOES.",
    type: "website",
    locale: "fa_IR",
    siteName: "FARVIN SHOES",
  },
  twitter: {
    card: "summary_large_image",
    title: "FARVIN SHOES | PREMIUM FOOTWEAR",
    description: "فروشگاه اینترنتی کفش‌های اورجینال و پریمیوم FARVIN SHOES.",
  },
  robots: "index, follow",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#171A20" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black" />
        <meta name="apple-mobile-web-app-title" content="FARVIN SHOES" />
      </head>
      <body className="antialiased">{children}</body>
    </html>
  );
}