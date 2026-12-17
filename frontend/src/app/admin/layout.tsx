"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Tag,
  Image as LucideImage,
  User,
  Settings,
  LogOut,
  Menu,
  ChevronRight,
  ArrowRight,
  Bell,
  X,
} from "lucide-react";
import Image from "next/image";
import { adminLogout, getAdminUser, isAdminAuthenticated } from "@/lib/api/admin";

type NavItem = {
  href: string;
  label: string;
  icon: React.ElementType;
};

const NAV: NavItem[] = [
  { href: "/admin/dashboard", label: "دیشبورد", icon: LayoutDashboard },
  { href: "/admin/orders", label: "سفارش‌ها", icon: ShoppingCart },
  { href: "/admin/products", label: "محصولات", icon: Package },
  { href: "/admin/categories", label: "دسته‌بندی‌ها", icon: Tag },
  { href: "/admin/brands", label: "برندها", icon: Image },
  { href: "/admin/discounts", label: "تخفیف‌ها", icon: Tag },
  { href: "/admin/banners", label: "بنرها", icon: Image },
  { href: "/admin/users", label: "کاربران", icon: User },
  { href: "/admin/settings", label: "تنظیمات", icon: Settings },
];

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      router.replace("/admin/login");
      return;
    }
    setUser(getAdminUser());
  }, [router]);

  const handleLogout = () => {
    adminLogout();
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen bg-[#171A20] text-[#F5F3EF]">
      {/* Topbar */}
      <header className="sticky top-0 z-40 border-b border-[#292B27] bg-[#171A20]/95 backdrop-blur">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="md:hidden p-2 hover:bg-[#292B27] rounded-lg"
            >
              <Menu size={20} strokeWidth={2} />
            </button>
            <Image
              src="/assets/logo.jpg"
              alt="FARVIN SHOES"
              width={120}
              height={120}
              className="h-8 w-auto object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-[#292B27] rounded-lg text-xs">
              <Bell size={16} strokeWidth={2} />
              <span>اعلان‌های جدید</span>
            </div>
            <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-[#292B27] rounded-lg">
              <div className="text-right">
                <p className="text-sm font-semibold">{user?.mobile}</p>
                <p className="text-[10px] text-[#8D3548]">مدیر سیستم</p>
              </div>
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-xs hover:text-[#D6A45F] transition"
              >
                <LogOut size={16} strokeWidth={2} />
                خروج
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar (Desktop) */}
        <aside
          className={`hidden md:flex w-64 flex-col border-r border-[#292B27] bg-[#171A20]`}
        >
          <div className="p-4 border-b border-[#292B27]">
            <Image
              src="/assets/logo.jpg"
              alt="FARVIN SHOES"
              width={100}
              height={100}
              className="h-6 w-auto object-contain mx-auto mb-2"
            />
            <p className="text-[10px] text-[#8D3548] text-center font-medium">
              پنل مدیریت FARVIN SHOES
            </p>
          </div>
          <nav className="flex-1 py-4 space-y-1 px-3">
            {NAV.map((item) => {
              const current =
                typeof window !== "undefined"
                  ? window.location.pathname === item.href
                  : false;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => {
                    if (item.href === "/admin/settings") e.preventDefault();
                  }}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                    current
                      ? "bg-[#D6A45F] text-[#171A20] font-semibold"
                      : "text-[#F5F3EF]/80 hover:bg-[#292B27] hover:text-[#D6A45F]"
                  }`}
                >
                  <item.icon size={18} strokeWidth={2} />
                  {item.label}
                  {item.href === "/admin/settings" && (
                    <span className="ml-auto text-[10px]">به زودی</span>
                  )}
                </a>
              );
            })}
          </nav>
          <div className="p-4 border-t border-[#292B27]">
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm bg-transparent hover:bg-[#8D3548]/30 text-[#F5F3EF]/80 transition"
            >
              <LogOut size={18} strokeWidth={2} />
              خروج از حساب
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-6 md:p-10">
          {/* Mobile Drawer Overlay */}
          {mobileMenu && (
            <div
              className="fixed inset-0 z-50 bg-black/60 md:hidden"
              onClick={() => setMobileMenu(false)}
            />
          )}
          {/* Mobile Drawer */}
          {mobileMenu && (
            <aside
              className="fixed inset-y-0 right-0 z-50 w-full md:w-80 bg-[#171A20] border-l border-[#292B27] flex flex-col transform transition-transform duration-300 translate-x-full md:translate-x-0"
            >
              <div className="p-4 border-b border-[#292B27] flex items-center justify-between">
                <Image
                  src="/assets/logo.jpg"
                  alt="FARVIN SHOES"
                  width={80}
                  height={80}
                  className="h-5 w-auto object-contain"
                />
                <button
                  onClick={() => setMobileMenu(false)}
                  className="p-2 hover:bg-[#292B27] rounded"
                >
                  <X size={20} strokeWidth={2} />
                </button>
              </div>
              <nav className="flex-1 py-4 space-y-1 px-3 overflow-y-auto">
                {NAV.map((item) => {
                  const current =
                    typeof window !== "undefined"
                      ? window.location.pathname === item.href
                      : false;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition ${
                        current
                          ? "bg-[#D6A45F] text-[#171A20] font-semibold"
                          : "text-[#F5F3EF]/80 hover:bg-[#292B27] hover:text-[#D6A45F]"
                      }`}
                    >
                      <item.icon size={18} strokeWidth={2} />
                      {item.label}
                    </a>
                  );
                })}
              </nav>
              <div className="p-4 border-t border-[#292B27]">
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm bg-transparent hover:bg-[#8D3548]/30 text-[#F5F3EF]/80 transition"
                >
                  <LogOut size={18} strokeWidth={2} />
                  خروج
                </button>
              </div>
            </aside>
          )}

          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}