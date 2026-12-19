"use client";

import { useEffect, useState, useCallback, useMemo, useRef, Suspense } from "react";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Search,
  Star,
  Heart,
  ChevronRight as Chevron,
  X as Close,
  Menu,
  ShoppingBag as Bag,
  User,
  ArrowLeft,
  Check,
  ArrowLeftRight,
  Trash2,
  Minus,
  Plus,
  Filter,
  LogOut,
  MapPin,
  Package,
  Clock,
  Lock,
  Copy,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Wallet,
  Truck,
  History,
  Pencil,
  RefreshCw,
  ExternalLink,
} from "lucide-react";

/* ==================== TYPES ==================== */
type Page =
  | "home"
  | "shop"
  | "product"
  | "cart"
  | "checkout"
  | "account"
  | "wishlist"
  | "compare"
  | "order-track"
  | "payment-result";

type Product = {
  id: number;
  slug?: string;
  name: string;
  category: string;
  category_name?: string;
  category_slug?: string;
  brand_name?: string;
  brand_slug?: string;
  description?: string;
  short_description?: string;
  price: number;
  oldPrice?: number;
  rating: string;
  image: string;
  badge?: string;
  gender?: string;
  is_featured?: boolean;
  is_bestseller?: boolean;
  is_new?: boolean;
  is_discounted?: boolean;
  discount_percent?: number;
  favorite_count?: number;
  inStock?: boolean;
  isPurchasable?: boolean;
  base_price?: number;
  primary_image?: string | null;
  variantId?: number;
  color?: string;
  size?: string;
  quantity?: number;
  stockAvailable?: number;
  variants?: import("@/lib/api/catalog").ProductVariant[];
};

/* ==================== API IMPORTS ==================== */
import {
  fetchProducts,
  fetchProductDetail,
  fetchCategories,
  fetchBrands,
  fetchActiveBanners,
  fetchHomeSections,
  toggleProductFavorite,
  type Banner,
  type ProductListItem,
  type ProductDetail,
  type HomeSection,
} from "@/lib/api/catalog";
import {
  login as loginUser,
  register as registerUser,
  logout,
  fetchMe,
  getAccessToken,
  updateMe,
  changePassword,
  fetchAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  type Address,
  type User as AuthUser,
} from "@/lib/api/auth";
import { getAdminUser, isAdminAuthenticated, adminLogout } from "@/lib/api/admin";
import {
  createGuestOrder,
  fetchMyOrders,
  fetchOrderDetail,
  cancelMyOrder,
  trackOrder,
  type Order,
  type OrderItem,
  type Shipment,
  type TimelineItem,
} from "@/lib/api/orders";
import { initiatePayment, fetchPaymentStatus, type PaymentStatusResponse } from "@/lib/api/payments";
import { validateDiscountCode } from "@/lib/api/discounts";
import { fetchStoreSettings, type PublicStoreSettings } from "@/lib/api/settings";

/* ==================== UTILS ==================== */
const formatPrice = (price: number) =>
  `${price.toLocaleString("fa-IR").replace(/٬/g, "،")} تومان`;

const toFaDigits = (value: string | number) =>
  String(value).replace(/[0-9]/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]);

const FALLBACK_PRODUCT_IMAGE = "/assets/placeholder-product.svg";

const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "در انتظار پرداخت",
  pending_review: "در انتظار بررسی",
  approved: "تایید شده",
  preparing: "در حال آماده‌سازی",
  ready_to_ship: "آماده ارسال",
  handed_to_post: "تحویل به شرکت حمل‌ونقل",
  shipped: "ارسال‌شده",
  delivered: "تحویل‌شده",
  cancelled: "لغوشده یا ناموفق",
};

const ORDER_STATUS_OPTIONS: [string, string][] = Object.entries(ORDER_STATUS_LABELS);

const formatDateTime = (value?: string | null) => {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  try {
    return d.toLocaleString("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

const normalizeDigits = (value: string) =>
  value
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[\s-]/g, "");

const firstErrorMessage = (value: any): string => {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return firstErrorMessage(value[0]);
  if (typeof value === "object") {
    const preferred = value.error ?? value.detail ?? value;
    if (preferred !== value) return firstErrorMessage(preferred);
    const first = Object.values(value)[0];
    return firstErrorMessage(first);
  }
  return String(value);
};

const getErrorMessage = (err: any, fallback: string): string => {
  const resp = err?.response;
  const message = firstErrorMessage(resp?.data?.error ?? resp?.data?.detail ?? resp?.data);
  return message || (err?.message ? String(err.message) : "") || fallback;
};

const statusTone = (status: string) => {
  if (status === "delivered") return "status-pill status-success";
  if (status === "cancelled") return "status-pill status-danger";
  if (status === "shipped" || status === "handed_to_post") return "status-pill status-info";
  if (status === "ready_to_ship" || status === "preparing" || status === "approved") return "status-pill status-gold";
  return "status-pill status-neutral";
};

const paymentTone = (status: string) => {
  if (status === "successful") return "status-pill status-success";
  if (status === "failed") return "status-pill status-danger";
  if (status === "refunded") return "status-pill status-info";
  if (status === "cancelled") return "status-pill status-neutral";
  return "status-pill status-gold";
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  pending: "در انتظار پرداخت",
  successful: "پرداخت موفق",
  failed: "پرداخت ناموفق",
  cancelled: "لغو شده",
  refunded: "بازپرداخت شده",
};

const cartItemKey = (p: Product) => `${p.id}:${p.variantId ?? "0"}`;

const GENDER_LABELS: Record<string, string> = {
  male: "مردانه",
  female: "زنانه",
  unisex: "یونیسکس",
};

const toProductItem = (p: ProductListItem): Product => {
  const price = p.final_price ?? p.base_price ?? 0;
  const original = p.original_price ?? p.base_price ?? 0;
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    category: p.category_name || "",
    category_name: p.category_name,
    category_slug: p.category_slug,
    brand_name: p.brand_name,
    brand_slug: p.brand_slug,
    gender: p.gender,
    short_description: p.short_description,
    description: (p as ProductDetail).description || "",
    is_featured: p.is_featured,
    is_bestseller: p.is_bestseller,
    is_new: p.is_new,
    is_discounted: p.is_discounted,
    discount_percent: p.discount_percent,
    favorite_count: p.favorite_count,
    inStock: p.in_stock !== false,
    isPurchasable: p.is_purchasable !== false && price > 0,
    price,
    oldPrice: p.is_discounted && original > price ? original : undefined,
    badge:
      p.is_discounted && p.discount_percent
        ? `${toFaDigits(p.discount_percent)}٪ تخفیف`
        : undefined,
    base_price: p.base_price,
    rating: "۴.۹",
    image: p.primary_image || "",
    primary_image: p.primary_image,
    variants: p.variants,
  };
};

const toProductDetailItem = (d: ProductDetail): Product => {
  const categoryName =
    d.category_name ||
    (typeof d.category === "object" && d.category ? (d.category as any).name : "") ||
    "";
  const brandName =
    d.brand_name ||
    (typeof d.brand === "object" && d.brand ? (d.brand as any).name : "") ||
    "";
  const price = d.final_price ?? d.base_price ?? 0;
  const original = d.original_price ?? d.base_price ?? 0;
  const activeVariants = (d.variants || []).filter((v) => v.is_active !== false);
  const inStock =
    d.in_stock !== undefined
      ? d.in_stock
      : activeVariants.some((v) => (v.available_stock ?? 0) > 0);
  const purchasable =
    d.is_purchasable !== undefined ? d.is_purchasable : inStock && price > 0;
  return {
    id: d.id,
    slug: d.slug,
    name: d.name,
    category: categoryName,
    category_name: categoryName,
    category_slug:
      typeof d.category === "object" && d.category ? (d.category as any).slug : undefined,
    brand_name: brandName,
    brand_slug:
      typeof d.brand === "object" && d.brand ? (d.brand as any).slug : (d as any).brand_slug,
    gender: d.gender,
    short_description: d.short_description,
    description: d.description,
    is_featured: d.is_featured,
    is_bestseller: d.is_bestseller,
    is_new: d.is_new,
    is_discounted: d.is_discounted,
    discount_percent: d.discount_percent,
    favorite_count: d.favorite_count,
    inStock,
    isPurchasable: purchasable,
    price,
    oldPrice: d.is_discounted && original > price ? original : undefined,
    badge:
      d.is_discounted && d.discount_percent
        ? `${toFaDigits(d.discount_percent)}٪ تخفیف`
        : undefined,
    base_price: d.base_price,
    rating: "۴.۹",
    image: d.primary_image || "",
    primary_image: d.primary_image,
    variants: d.variants,
  };
};

/* ==================== ICON ==================== */
function Icon({
  name,
  size = 22,
}: {
  name:
    | "search"
    | "user"
    | "bag"
    | "heart"
    | "menu"
    | "arrow"
    | "star"
    | "close"
    | "chevron"
    | "trash"
    | "left"
    | "compare"
    | "check";
  size?: number;
}) {
  const lucideMap: Record<string, React.ElementType> = {
    search: Search,
    user: User,
    bag: Bag,
    heart: Heart,
    menu: Menu,
    arrow: ArrowRight,
    star: Star,
    close: Close,
    chevron: Chevron,
    trash: Trash2,
    left: ArrowLeft,
    compare: ArrowLeftRight,
    check: Check,
  };
  const Comp = lucideMap[name] || ArrowRight;
  return (
    <Comp size={size} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden />
  );
}

/* ==================== TOAST ==================== */
function useToast() {
  const [toast, setToast] = useState("");
  const show = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };
  return { toast, show };
}

function Toast({ message }: { message: string }) {
  if (!message) return null;
  return (
    <div className="toast show">
      <span>✓</span>
      {message}
    </div>
  );
}

/* ==================== HEADER ==================== */
function Header({
  page,
  go,
  cartCount,
  wishlistCount,
  compareCount,
  announcement,
  onSearch,
}: {
  page: Page;
  go: (page: Page) => void;
  cartCount: number;
  wishlistCount: number;
  compareCount: number;
  announcement?: string;
  onSearch?: (q: string) => void;
}) {
  const router = useRouter();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const [query, setQuery] = useState("");

  const submitSearch = () => {
    const q = query.trim();
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
    onSearch?.(q);
    setSearch(false);
    setMenu(false);
  };

  return (
    <>
      <div className="topbar">
        {announcement || "ارسال رایگان برای سفارش‌های بالای ۳ میلیون تومان"}
      </div>
      <header className="header">
        <div className="nav-wrap">
          <button className="logo" onClick={() => go("home")} aria-label="لوگو FARVIN SHOES">
            <div className="logo-brand">
              <Image src="/assets/logo.jpg" alt="FARVIN SHOES" width={40} height={40} className="logo-img" />
              <span className="logo-text">FARVIN SHOES</span>
            </div>
          </button>
          <button className="mobile-button" aria-label="باز کردن فهرست" onClick={() => setMenu(true)}>
            <Icon name="menu" />
          </button>
          <nav className="desktop-nav" aria-label="ناوبری اصلی">
            <button className={page === "home" ? "active" : ""} onClick={() => go("home")}>
              خانه
            </button>
            <button className={page === "shop" ? "active" : ""} onClick={() => go("shop")}>
              فروشگاه
            </button>
            <button onClick={() => router.push("/shop?gender=male")}>مردانه</button>
            <button onClick={() => router.push("/shop?gender=female")}>زنانه</button>
            <button onClick={() => router.push("/shop")}>برندها</button>
            <button className="sale-link" onClick={() => router.push("/shop")}>
              تخفیف‌ها
            </button>
          </nav>
          <div className="nav-actions">
            <button aria-label="جستجو" onClick={() => setSearch(!search)}>
              <Icon name="search" />
            </button>
            <button
              aria-label="علاقه‌مندی‌ها"
              onClick={() => go("wishlist")}
              style={{ position: "relative" }}
            >
              <Icon name="heart" />
              {wishlistCount > 0 && (
                <span className="cart-badge">{wishlistCount.toLocaleString("fa-IR")}</span>
              )}
            </button>
            <button
              aria-label="مقایسه محصولات"
              onClick={() => go("compare")}
              style={{ position: "relative" }}
            >
              <Icon name="compare" />
              {compareCount > 0 && (
                <span className="cart-badge">{compareCount.toLocaleString("fa-IR")}</span>
              )}
            </button>
            <button
              aria-label="حساب کاربری"
              className="desktop-icon"
              onClick={() => go("account")}
            >
              <Icon name="user" />
            </button>
            <button className="cart-icon" aria-label="سبد خرید" onClick={() => go("cart")}>
              <Icon name="bag" />
              {cartCount > 0 && <span className="cart-badge">{cartCount.toLocaleString("fa-IR")}</span>}
            </button>
          </div>
        </div>
        {search && (
          <div className="search-panel">
            <div>
              <Icon name="search" />
              <input
                autoFocus
                placeholder="جستجوی کفش، برند یا دسته‌بندی..."
                className="w-full"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitSearch();
                }}
              />
            </div>
            <button onClick={submitSearch}>جستجو</button>
            <button onClick={() => setSearch(false)}>بستن</button>
          </div>
        )}
      </header>
      <div className={`mobile-drawer ${menu ? "open" : ""}`}>
        <button className="drawer-close" onClick={() => setMenu(false)}>
          <Icon name="close" />
        </button>
        <div className="logo">
          <Image src="/assets/logo.jpg" alt="لوگو FARVIN SHOES" width={150} height={150} />
        </div>
        {[
          "خانه",
          "فروشگاه",
          "مردانه",
          "زنانه",
          "برندها",
          "تخفیف‌ها",
          "علاقه‌مندی‌ها",
          "حساب کاربری",
          "پیگیری سفارش",
          "مقایسه محصولات",
        ].map((item, index) => (
          <button
            key={item}
            onClick={() => {
              const target: Page =
                index === 6
                  ? "wishlist"
                  : index === 7
                  ? "account"
                  : index === 8
                  ? "order-track"
                  : index === 9
                  ? "compare"
                  : index === 0
                  ? "home"
                  : "shop";
              if (index === 3) router.push("/shop?gender=female");
              else if (index === 2) router.push("/shop?gender=male");
              else go(target);
              setMenu(false);
            }}
          >
            {item}
            <Icon name="chevron" size={18} />
          </button>
        ))}
      </div>
      {menu && <div className="overlay" onClick={() => setMenu(false)} />}
    </>
  );
}

/* ==================== SECTION HEADER ==================== */
function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  onAction,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-header">
      <div>
        <p>{eyebrow}</p>
        <h2>{title}</h2>
        {description && <span className="section-desc">{description}</span>}
      </div>
      {action && (
        <button onClick={onAction}>
          {action}
          <Icon name="arrow" size={18} />
        </button>
      )}
    </div>
  );
}

/* ==================== PRODUCT CARD ==================== */
function ProductCard({
  product,
  onOpen,
  onAdd,
  onToggleWish,
  liked = false,
}: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  onToggleWish: () => void;
  liked?: boolean;
}) {
  const [likedState, setLiked] = useState(liked);
  useEffect(() => setLiked(liked), [liked]);
  const isLiked = likedState;
  const outOfStock =
    product.inStock === false ||
    product.isPurchasable === false ||
    !(product.price > 0);

  return (
    <article className={`product-card${outOfStock ? " out-of-stock" : ""}`}>
      <div className="product-image" onClick={onOpen}>
        <Image
          src={product.image || FALLBACK_PRODUCT_IMAGE}
          alt={product.name}
          width={900}
          height={900}
          className="object-cover w-full h-full"
        />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button
          className={`heart ${isLiked ? "liked" : ""}`}
          aria-label="افزودن به علاقه‌مندی"
          onClick={(e) => {
            e.stopPropagation();
            setLiked(!isLiked);
            onToggleWish();
          }}
        >
          <Icon name="heart" size={19} />
        </button>
        <button
          className="quick-add"
          disabled={outOfStock}
          onClick={(e) => {
            e.stopPropagation();
            if (!outOfStock) onAdd();
          }}
        >
          {outOfStock ? "ناموجود" : "افزودن به سبد"}
        </button>
      </div>
      <div className="product-info" onClick={onOpen}>
        <div className="rating">
          <Icon name="star" size={14} />
          {product.rating}
        </div>
        <p>{product.category}</p>
        <h3>{product.name}</h3>
        <div className="price">
          <strong>{formatPrice(product.price)}</strong>
          {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
        </div>
      </div>
    </article>
  );
}

/* ==================== HOME ==================== */
function Home({
  go,
  goCategory,
  openProduct,
  addToCart,
  toggleWish,
  wishlistIds,
}: {
  go: (p: Page) => void;
  goCategory: (slug?: string) => void;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  toggleWish: (p: Product) => void;
  wishlistIds: number[];
}) {
  const router = useRouter();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [sections, setSections] = useState<Array<{
    key: string;
    title: string;
    subtitle: string;
    show_view_all: boolean;
    total_count: number;
    products: Product[];
  }>>([]);
  const [categories, setCategories] = useState<Array<{ id?: number; slug?: string; title: string; subtitle: string; image: string }>>([]);
  const [brands, setBrands] = useState<Array<{ id: number; name: string; logo?: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [bannersRes, homeSectionsRes, categoriesRes, brandsRes] =
          await Promise.all([
            fetchActiveBanners().catch(() => [] as Banner[]),
            fetchHomeSections().catch(() => [] as HomeSection[]),
            fetchCategories().catch(() => [] as any[]),
            fetchBrands().catch(() => [] as any[]),
          ]);
        setBanners(bannersRes);
        setSections(
          (homeSectionsRes || [])
            .map((section) => ({
              key: section.key,
              title: section.title,
              subtitle: section.subtitle,
              show_view_all: section.show_view_all,
              total_count: section.total_count,
              products: (section.products || []).map(toProductItem),
            }))
            .filter((section) => section.products.length > 0)
        );
        setBrands(brandsRes || []);
        setCategories(
          (categoriesRes || []).map((c: any) => ({
            id: c.id,
            slug: c.slug,
            title: c.name,
            subtitle: c.description || "دسته‌بندی محصولات",
            image: c.image || "/assets/placeholder-product.svg",
          }))
        );
      } catch (e) {
        console.error("Home load error", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="min-h-[600px] flex items-center justify-center">بارگذاری...</div>;

  const heroBanner = banners.find((b) => b.placement === "home_hero") || banners[0];
  const otherBanners = banners.filter((b) => b.id !== heroBanner?.id);
  const heroImage = heroBanner?.image_desktop || "/assets/logo.jpg";
  const renderHomeSection = (section: (typeof sections)[number]) => (
    <section className="section products-section" key={section.key}>
      <SectionHeader
        eyebrow="انتخاب فروین"
        title={section.title}
        description={section.subtitle}
        action={section.show_view_all ? "مشاهده همه" : undefined}
        onAction={() =>
          router.push(`/shop?section=${encodeURIComponent(section.key)}`)
        }
      />
      <div className="products-grid">
        {section.products.map((p) => (
          <ProductCard
            key={p.id}
            product={p}
            onOpen={() => openProduct(p)}
            onAdd={() => addToCart(p)}
            onToggleWish={() => toggleWish(p)}
            liked={wishlistIds.includes(p.id)}
          />
        ))}
      </div>
    </section>
  );
  const firstHomeSections = sections.slice(0, 2).map(renderHomeSection);
  const restHomeSections = sections.slice(2).map(renderHomeSection);

  return (
    <main>
      <section className="hero">
        <img
          src={heroImage}
          alt={heroBanner?.title || "کتانی‌های پریمیوم مجموعه فروین"}
          className="object-cover w-full h-full"
        />
        <div className="hero-content">
          <p className="eyebrow">{heroBanner?.title || "کالکشن بهار ۱۴۰۵"}</p>
          <h1>
            هر قدم،<br />
            <em>بیان استایل تو</em>
          </h1>
          <p className="hero-copy">
            منتخبی از خاص‌ترین کتانی‌های اورجینال؛ جایی که راحتی، کیفیت و طراحی ماندگار به هم می‌رسند.
          </p>
          <div className="hero-actions">
            {heroBanner?.link_url ? (
              <a className="primary-btn" href={heroBanner.link_url} style={{ textDecoration: "none" }}>
                مشاهده کالکشن <Icon name="arrow" size={19} />
              </a>
            ) : (
              <button className="primary-btn" onClick={() => go("shop")}>
                مشاهده کالکشن <Icon name="arrow" size={19} />
              </button>
            )}
            <button className="text-btn" onClick={() => go("shop")}>
              راهنمای انتخاب سایز
            </button>
          </div>
        </div>
        <div className="hero-number">۰۱ <span /> ۰۳</div>
      </section>

      {otherBanners.length > 0 && (
        <section className="section">
          <SectionHeader eyebrow="پیشنهادهای ویژه فروین" title="بنرهای فعال" />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
            {otherBanners.map((b) => {
              const content = (
                <>
                  <Image
                    src={b.image_desktop || heroImage}
                    alt={b.title}
                    width={900}
                    height={500}
                    className="object-cover w-full h-44 rounded-xl"
                  />
                  <div style={{ marginTop: 8, fontWeight: 700, fontSize: 13 }}>{b.title}</div>
                </>
              );
              return b.link_url ? (
                <a key={b.id} href={b.link_url} style={{ textDecoration: "none", color: "inherit" }}>
                  {content}
                </a>
              ) : (
                <div key={b.id}>{content}</div>
              );
            })}
          </div>
        </section>
      )}

      <section className="benefits">
        <div>
          <strong>ضمانت اصالت کالا</strong>
          <span>تضمین ۱۰۰٪ اورجینال</span>
        </div>
        <div>
          <strong>ارسال سریع</strong>
          <span>ارسال به سراسر ایران</span>
        </div>
        <div>
          <strong>تعویض آسان</strong>
          <span>تا ۷ روز پس از خرید</span>
        </div>
        <div>
          <strong>پشتیبانی تخصصی</strong>
          <span>۷ روز هفته، ۹ تا ۲۱</span>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="section categories-section">
          <SectionHeader eyebrow="انتخاب بر اساس سبک" title="دسته‌بندی‌ها" />
          <div className="category-grid">
            {categories.map((cat) => (
              <button className="category-card" key={cat.slug || cat.title} onClick={() => goCategory(cat.slug)}>
                <Image src={cat.image} alt={cat.title} width={900} height={1200} className="object-cover w-full h-full" unoptimized />
                <span>
                  <small>{cat.subtitle}</small>
                  <strong>{cat.title}</strong>
                  <i>
                    مشاهده محصولات <Icon name="arrow" size={16} />
                  </i>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {brands.length > 0 && (
        <section className="section">
          <SectionHeader eyebrow="برندهای معتبر فروین" title="برندها" />
          <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
            {brands.map((brand) => (
              <div
                key={brand.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "12px 18px",
                  border: "1px solid var(--line)",
                  borderRadius: 14,
                  background: "var(--color-surface, #fff)",
                }}
              >
                {brand.logo ? (
                  <img
                    src={brand.logo}
                    alt={brand.name}
                    style={{ width: 44, height: 44, objectFit: "cover", borderRadius: 10 }}
                  />
                ) : (
                  <span
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 10,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: "#171A20",
                      color: "#D6A45F",
                      fontWeight: 700,
                    }}
                  >
                    {brand.name.slice(0, 1)}
                  </span>
                )}
                <strong style={{ fontSize: 13 }}>{brand.name}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {firstHomeSections}

      <section className="editorial-banner">
        <div className="banner-image" />
        <div className="banner-copy">
          <p>منتخب سردبیر</p>
          <h2>راحتی را دوباره تعریف کن</h2>
          <span>
            تکنولوژی پیشرفته، طراحی مینیمال و سبکی بی‌نظیر برای روزهای پرتحرک تو.
          </span>
          <button onClick={() => go("shop")}>
            خرید کالکشن اسپرت <Icon name="arrow" size={18} />
          </button>
        </div>
        <div className="discount-stamp">
          <b>۲۰٪</b>
          <span>تخفیف ویژه</span>
        </div>
      </section>

      {restHomeSections}

      <section className="reviews section">
        <SectionHeader eyebrow="تجربه همراهان فروین" title="از زبان شما" />
        <div className="reviews-grid">
          {[
            [
              "«کیفیت و اصالت کفش دقیقاً همونی بود که انتظار داشتم. بسته‌بندی خیلی شیک و ارسال هم سریع بود.»",
              "آرمان موسوی",
              "خریدار نیوبالانس 9060",
            ],
            [
              "«راهنمایی برای انتخاب سایز واقعاً حرفه‌ای بود. کفش کاملاً اندازه و خیلی راحت رسید دستم.»",
              "نگار کریمی",
              "خریدار آدیداس سامبا",
            ],
            [
              "«دومین خرید من از فروین بود و باز هم تجربه بی‌نقصی داشتم. حتماً پیشنهادش می‌کنم.»",
              "سینا رضایی",
              "خریدار اسیکس کایانو",
            ],
          ].map((r, i) => (
            <article key={i}>
              <div className="stars">★★★★★</div>
              <blockquote>{r[0]}</blockquote>
              <div className="reviewer">
                <span>{r[1].slice(0, 1)}</span>
                <p>
                  <b>{r[1]}</b>
                  <small>{r[2]}</small>
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>
      <Newsletter />
    </main>
  );
}

/* ==================== SHOP ==================== */
function Shop({
  go,
  openProduct,
  addToCart,
  toggleWish,
  categorySlug,
  wishlistIds,
  goCategory,
}: {
  go: (p: Page) => void;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  toggleWish: (p: Product) => void;
  categorySlug?: string;
  wishlistIds: number[];
  goCategory: (slug?: string) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const qs = searchParams?.toString() || "";
  const params = useMemo(() => new URLSearchParams(qs), [qs]);

  const search = params.get("search") || "";
  const selectedCategory = categorySlug || params.get("category") || "";
  const selectedBrand = params.get("brand") || "";
  const selectedGender = params.get("gender") || "";
  const selectedSize = params.get("size") || "";
  const selectedSection = params.get("section") || "";
  const priceMin = params.get("price_min") || "";
  const priceMax = params.get("price_max") || "";
  const inStock = params.get("in_stock") === "true";
  const ordering = params.get("ordering") || "newest";
  const page = Math.max(parseInt(params.get("page") || "1", 10) || 1, 1);
  const pageSize = 12;

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [brands, setBrands] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mobileFilters, setMobileFilters] = useState(false);
  const [priceMinInput, setPriceMinInput] = useState(priceMin);
  const [priceMaxInput, setPriceMaxInput] = useState(priceMax);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setPriceMinInput(priceMin);
    setPriceMaxInput(priceMax);
  }, [priceMin, priceMax]);

  useEffect(() => {
    Promise.all([
      fetchCategories().catch(() => []),
      fetchBrands().catch(() => []),
    ]).then(([cats, brs]) => {
      setCategories((cats || []).map((c: any) => ({ id: c.id, name: c.name, slug: c.slug })));
      setBrands((brs || []).map((b: any) => ({ id: b.id, name: b.name, slug: b.slug })));
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchProducts({
      search: search || undefined,
      category: selectedCategory || undefined,
      brand: selectedBrand || undefined,
      gender: selectedGender || undefined,
      size: selectedSize || undefined,
      price_min: priceMin || undefined,
      price_max: priceMax || undefined,
      in_stock: inStock ? "true" : undefined,
      section: selectedSection || undefined,
      ordering: ordering === "newest" ? undefined : ordering,
      page,
      page_size: pageSize,
    })
      .then((res) => {
        if (cancelled) return;
        setProducts((res.results || []).map(toProductItem));
        setTotal(res.count || 0);
      })
      .catch((e: any) => {
        if (cancelled) return;
        const msg = e?.response?.data?.error;
        setError(typeof msg === "string" ? msg : "بارگذاری محصولات انجام نشد. لطفاً دوباره تلاش کنید.");
        setProducts([]);
        setTotal(0);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [qs, categorySlug, reload]);

  const pathname = usePathname();
  const basePath = pathname?.startsWith("/categories/") ? pathname : "/shop";
  const replaceQuery = (query: URLSearchParams) => {
    const queryString = query.toString();
    router.replace(queryString ? `${basePath}?${queryString}` : basePath, { scroll: false });
  };

  const updateParams = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(qs);
    Object.entries(updates).forEach(([key, value]) => {
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
    });
    if (!("page" in updates)) next.delete("page");
    replaceQuery(next);
  };

  const clearFilters = () => {
    if (categorySlug) {
      router.push("/shop");
      return;
    }
    replaceQuery(new URLSearchParams());
  };

  const toggleSize = (size: string) => {
    updateParams({ size: selectedSize === size ? null : size });
  };

  const applyPrice = () => {
    updateParams({
      price_min: priceMinInput.trim() || null,
      price_max: priceMaxInput.trim() || null,
    });
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const activeCategoryName = categories.find((c) => c.slug === selectedCategory)?.name;
  const hasActiveFilters = !!(
    search || selectedCategory || selectedBrand || selectedGender ||
    selectedSize || priceMin || priceMax || inStock || selectedSection
  );

  const filtersContent = (
    <>
      <div className="filter-title">
        <strong>فیلترها</strong>
        <button onClick={clearFilters}>پاک کردن همه</button>
      </div>
      {search && (
        <div className="filter-block">
          <b>جستجو</b>
          <button className="filter-chip" onClick={() => updateParams({ search: null })}>
            «{search}» ×
          </button>
        </div>
      )}
      <div className="filter-block">
        <b>دسته‌بندی</b>
        <label>
          <input
            type="radio"
            checked={selectedCategory === ""}
            onChange={() => router.push("/shop")}
          />
          <span>همه</span>
        </label>
        {categories.map((cat) => (
          <label key={cat.slug}>
            <input
              type="radio"
              checked={selectedCategory === cat.slug}
              onChange={() => {
                if (categorySlug) router.push(`/shop?category=${encodeURIComponent(cat.slug)}`);
                else updateParams({ category: cat.slug });
              }}
            />
            <span>{cat.name}</span>
          </label>
        ))}
      </div>
      {brands.length > 0 && (
        <div className="filter-block">
          <b>برند</b>
          <label>
            <input type="radio" checked={selectedBrand === ""} onChange={() => updateParams({ brand: null })} />
            <span>همه</span>
          </label>
          {brands.map((brand) => (
            <label key={brand.slug}>
              <input
                type="radio"
                checked={selectedBrand === brand.slug}
                onChange={() => updateParams({ brand: brand.slug })}
              />
              <span>{brand.name}</span>
            </label>
          ))}
        </div>
      )}
      <div className="filter-block">
        <b>جنسیت</b>
        {[
          ["", "همه"],
          ["male", "مردانه"],
          ["female", "زنانه"],
          ["unisex", "یونیسکس"],
        ].map(([value, label]) => (
          <label key={value || "all"}>
            <input
              type="radio"
              checked={selectedGender === value}
              onChange={() => updateParams({ gender: value || null })}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <div className="filter-block">
        <b>بازه قیمت (تومان)</b>
        <div className="price-range-inputs">
          <input
            dir="ltr"
            type="number"
            min={0}
            placeholder="از"
            value={priceMinInput}
            onChange={(e) => setPriceMinInput(e.target.value)}
          />
          <span>—</span>
          <input
            dir="ltr"
            type="number"
            min={0}
            placeholder="تا"
            value={priceMaxInput}
            onChange={(e) => setPriceMaxInput(e.target.value)}
          />
        </div>
        <button className="filter-apply" onClick={applyPrice}>اعمال قیمت</button>
      </div>
      <div className="filter-block">
        <b>سایز</b>
        <div className="size-filter">
          {[36, 37, 38, 39, 40, 41, 42, 43, 44].map((s) => (
            <button
              key={s}
              className={selectedSize === String(s) ? "selected" : ""}
              onClick={() => toggleSize(String(s))}
            >
              {s.toLocaleString("fa-IR")}
            </button>
          ))}
        </div>
      </div>
      <div className="filter-block">
        <label style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <input
            type="checkbox"
            checked={inStock}
            onChange={(e) => updateParams({ in_stock: e.target.checked ? "true" : null })}
          />
          <span>فقط کالاهای موجود</span>
        </label>
      </div>
    </>
  );

  return (
    <main className="inner-page">
      <div className="page-heading">
        <p>خانه / فروشگاه{activeCategoryName ? ` / ${activeCategoryName}` : ""}</p>
        <h1>{activeCategoryName || "فروشگاه کفش فروین"}</h1>
        <span>کالکشن منتخب از بهترین برندهای جهان، برای هر سبک و هر قدم</span>
      </div>
      <div className="shop-layout">
        <aside className={`filters ${mobileFilters ? "open-mobile" : ""}`}>
          <button className="filters-close-mobile" onClick={() => setMobileFilters(false)}>
            <Close size={18} /> بستن فیلترها
          </button>
          {filtersContent}
        </aside>
        <div className="catalog">
          <div className="catalog-tools">
            <span>{(total || 0).toLocaleString("fa-IR")} محصول</span>
            <button className="mobile-filter-toggle" onClick={() => setMobileFilters(true)}>
              <Filter size={16} /> فیلترها
            </button>
            <label>
              مرتب‌سازی:
              <select
                value={ordering}
                onChange={(e) => updateParams({ ordering: e.target.value === "newest" ? null : e.target.value })}
              >
                <option value="newest">جدیدترین</option>
                <option value="popular">محبوب‌ترین</option>
                <option value="price">کمترین قیمت</option>
                <option value="-price">بیشترین قیمت</option>
                <option value="name">نام (الفبا)</option>
              </select>
            </label>
          </div>
          {loading ? (
            <div className="shop-state">بارگذاری محصولات...</div>
          ) : error ? (
            <div className="empty-cart">
              <Icon name="bag" size={54} />
              <h2>خطا در دریافت محصولات</h2>
              <p>{error}</p>
              <button className="primary-btn" onClick={() => setReload((r) => r + 1)}>تلاش دوباره</button>
            </div>
          ) : products.length === 0 ? (
            <div className="empty-cart">
              <Icon name="search" size={54} />
              <h2>محصولی یافت نشد</h2>
              <p>{hasActiveFilters ? "فیلترها را تغییر دهید یا همه را پاک کنید." : "هنوز محصولی در فروشگاه منتشر نشده است."}</p>
              {hasActiveFilters && (
                <button className="primary-btn" onClick={clearFilters}>پاک کردن فیلترها</button>
              )}
            </div>
          ) : (
            <div className="products-grid catalog-grid">
              {products.map((p) => (
                <ProductCard
                  key={p.id}
                  product={p}
                  onOpen={() => openProduct(p)}
                  onAdd={() => addToCart(p)}
                  onToggleWish={() => toggleWish(p)}
                  liked={wishlistIds.includes(p.id)}
                />
              ))}
            </div>
          )}
          {totalPages > 1 && !loading && !error && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => updateParams({ page: String(page - 1) })}>
                قبلی
              </button>
              <span>صفحه {page.toLocaleString("fa-IR")} از {totalPages.toLocaleString("fa-IR")}</span>
              <button disabled={page >= totalPages} onClick={() => updateParams({ page: String(page + 1) })}>
                بعدی
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

/* ==================== PRODUCT PAGE ==================== */
function ProductPage({
  slug,
  go,
  addToCart,
  toggleWish,
  toggleCompare,
  wishlistIds,
  compareIds,
}: {
  slug: string;
  go: (p: Page) => void;
  addToCart: (p: Product) => void;
  toggleWish: (p: Product) => void;
  toggleCompare: (p: Product) => void;
  wishlistIds: number[];
  compareIds: number[];
}) {
  const [current, setCurrent] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [mainImage, setMainImage] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    setCurrent(null);
    setSelectedVariantId(null);
    fetchProductDetail(slug)
      .then((res) => {
        if (!cancelled) setCurrent(toProductDetailItem(res));
      })
      .catch((e: any) => {
        if (!cancelled) {
          const status = e?.response?.status;
          setError(status === 404 ? "این محصول یافت نشد یا در حال حاضر منتشر نشده است." : "بارگذاری اطلاعات محصول انجام نشد.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug, reload]);

  const activeVariants = useMemo(
    () => (current?.variants ?? []).filter((v) => v.is_active !== false),
    [current]
  );

  useEffect(() => {
    if (!activeVariants.length) return;
    if (selectedVariantId != null && activeVariants.some((v) => v.id === selectedVariantId)) return;
    const inStock = activeVariants.find((v) => (v.available_stock ?? 0) > 0);
    setSelectedVariantId((inStock || activeVariants[0]).id);
  }, [activeVariants, selectedVariantId]);

  const selectedVariant =
    activeVariants.find((v) => v.id === selectedVariantId) || activeVariants[0] || null;

  const colors = useMemo(
    () => Array.from(new Set(activeVariants.map((v) => v.color).filter(Boolean))),
    [activeVariants]
  );

  const sameColorVariants = useMemo(() => {
    const filtered = activeVariants.filter((v) => v.color === selectedVariant?.color);
    return filtered.length ? filtered : activeVariants;
  }, [activeVariants, selectedVariant?.color]);

  const sizes = useMemo(
    () => Array.from(new Set(sameColorVariants.map((v) => v.size).filter(Boolean))),
    [sameColorVariants]
  );

  const allImages = useMemo(() => {
    if (!current) return [] as string[];
    const urls: string[] = [];
    const add = (url?: string | null) => {
      if (url && !urls.includes(url)) urls.push(url);
    };
    add(current.primary_image);
    activeVariants.forEach((v) => (v.images || []).forEach((img) => add(img.image_url || img.image)));
    add(current.image);
    return urls;
  }, [activeVariants, current]);

  const variantImages = useMemo(() => {
    const urls: string[] = [];
    (selectedVariant?.images || []).forEach((img) => {
      const url = img.image_url || img.image;
      if (url && !urls.includes(url)) urls.push(url);
    });
    return urls;
  }, [selectedVariant]);

  useEffect(() => {
    if (!current) return;
    const preferred = variantImages[0] || current.primary_image || current.image || allImages[0] || "";
    setMainImage(preferred || FALLBACK_PRODUCT_IMAGE);
  }, [current, selectedVariantId, variantImages, allImages]);

  if (loading) {
    return (
      <main className="inner-page product-page">
        <div className="shop-state">در حال بارگذاری محصول...</div>
      </main>
    );
  }

  if (error || !current) {
    return (
      <main className="inner-page product-page">
        <div className="empty-cart">
          <Icon name="bag" size={54} />
          <h2>خطا در نمایش محصول</h2>
          <p>{error || "محصول یافت نشد."}</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <button className="primary-btn" onClick={() => setReload((r) => r + 1)}>تلاش دوباره</button>
            <button className="primary-btn" onClick={() => go("shop")}>بازگشت به فروشگاه</button>
          </div>
        </div>
      </main>
    );
  }

  const displayImage = mainImage || allImages[0] || FALLBACK_PRODUCT_IMAGE;
  const displayPrice = selectedVariant?.final_price ?? current.price;
  const availableStock = selectedVariant?.available_stock ?? 0;
  const wishlisted = wishlistIds.includes(current.id);
  const compared = compareIds.includes(current.id);

  const chooseColor = (color: string) => {
    const match =
      activeVariants.find((v) => v.color === color && v.size === selectedVariant?.size) ||
      activeVariants.find((v) => v.color === color && (v.available_stock ?? 0) > 0) ||
      activeVariants.find((v) => v.color === color);
    if (match) setSelectedVariantId(match.id);
  };

  const chooseSize = (size: string) => {
    const match =
      activeVariants.find((v) => v.size === size && v.color === selectedVariant?.color) ||
      activeVariants.find((v) => v.size === size);
    if (match) setSelectedVariantId(match.id);
  };

  const isPurchasable =
    !!selectedVariant && availableStock > 0 && displayPrice > 0;

  const handleAddToCart = () => {
    if (!selectedVariant || !isPurchasable) return;
    addToCart({
      ...current,
      price: displayPrice,
      image: displayImage,
      variantId: selectedVariant.id,
      color: selectedVariant.color,
      size: selectedVariant.size,
      stockAvailable: selectedVariant.available_stock,
    });
  };

  return (
    <main className="inner-page product-page">
      <div className="breadcrumb">
        <button onClick={() => go("home")} className="crumb-btn">خانه</button> /{" "}
        <button onClick={() => go("shop")} className="crumb-btn">فروشگاه</button> / {current.name}
      </div>
      <div className="product-detail">
        <div className="gallery">
          <div className="thumbs">
            {allImages.map((img, i) => (
              <button
                className={displayImage === img ? "selected" : ""}
                onClick={() => setMainImage(img)}
                key={`${img}-${i}`}
              >
                <Image src={img} alt={current.name} width={160} height={160} className="object-cover w-full h-full" unoptimized />
              </button>
            ))}
          </div>
          <div className="main-photo">
            <Image src={displayImage} alt={current.name} width={900} height={1000} className="object-cover w-full h-full" unoptimized />
            <button
              aria-label="افزودن به علاقه‌مندی"
              onClick={() => toggleWish(current)}
              style={wishlisted ? { color: "#8D3548" } : undefined}
            >
              <Icon name="heart" />
            </button>
          </div>
        </div>
        <div className="detail-info">
          <p className="eyebrow">
            {[current.category, current.brand_name].filter(Boolean).join(" • ")}
          </p>
          <h1>{current.name}</h1>
          {(current.is_new || current.is_bestseller || current.is_featured) && (
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              {current.is_new && (
                <span style={{ padding: "3px 10px", borderRadius: 999, background: "#D6A45F", color: "#171A20", fontSize: 10, fontWeight: 700 }}>جدید</span>
              )}
              {current.is_bestseller && (
                <span style={{ padding: "3px 10px", borderRadius: 999, background: "#171A20", color: "#fff", fontSize: 10, fontWeight: 700 }}>پرفروش</span>
              )}
              {current.is_featured && (
                <span style={{ padding: "3px 10px", borderRadius: 999, border: "1px solid #D6A45F", color: "#D6A45F", fontSize: 10, fontWeight: 700 }}>منتخب مدیر</span>
              )}
            </div>
          )}
          <div className="detail-price">
            {formatPrice(displayPrice)}
            {selectedVariant?.original_price != null && selectedVariant.original_price > displayPrice && (
              <del style={{ marginRight: 10, fontSize: 14, color: "var(--color-text-secondary)", fontWeight: 400 }}>
                {formatPrice(selectedVariant.original_price)}
              </del>
            )}
          </div>
          {current.short_description && (
            <p style={{ margin: "0 0 12px", fontSize: 13, lineHeight: 2, color: "var(--color-text-primary)", fontWeight: 600 }}>
              {current.short_description}
            </p>
          )}
          <p className="detail-copy" style={{ whiteSpace: "pre-line" }}>
            {current.description || "توضیحات کامل این محصول هنوز ثبت نشده است."}
          </p>
          <div
            style={{
              borderBottom: "1px solid var(--line)",
              padding: "16px 0",
              fontSize: 12,
              lineHeight: 2.1,
              color: "var(--color-text-secondary)",
            }}
          >
            <div style={{ fontWeight: 700, color: "var(--color-text-primary)", marginBottom: 6 }}>
              مشخصات محصول
            </div>
            <div><b>دسته‌بندی:</b> {current.category || "—"}</div>
            <div><b>برند:</b> {current.brand_name || "—"}</div>
            <div><b>جنسیت:</b> {GENDER_LABELS[current.gender || ""] || current.gender || "—"}</div>
            {current.base_price != null && (
              <div><b>قیمت پایه:</b> {formatPrice(current.base_price ?? current.price)}</div>
            )}
            {selectedVariant && (
              <>
                <div><b>رنگ:</b> {selectedVariant.color || "—"}</div>
                <div><b>سایز:</b> {toFaDigits(selectedVariant.size)}</div>
                {selectedVariant.sku && (
                  <div><b>کد کالا (SKU):</b> <span dir="ltr">{selectedVariant.sku}</span></div>
                )}
                <div>
                  <b>موجودی قابل خرید:</b>{" "}
                  {availableStock > 0 ? `${toFaDigits(availableStock)} عدد` : "ناموجود"}
                </div>
              </>
            )}
          </div>
          {colors.length > 0 && (
            <div className="select-row">
              <b>
                رنگ: <span>{selectedVariant?.color || colors[0]}</span>
              </b>
              <div className="colors">
                {colors.map((color, i) => (
                  <button
                    key={color}
                    title={color}
                    aria-label={color}
                    className={`color-${(i % 3) + 1} ${selectedVariant?.color === color ? "selected" : ""}`}
                    onClick={() => chooseColor(color)}
                  />
                ))}
              </div>
            </div>
          )}
          {sizes.length > 0 && (
            <>
              <div className="select-row">
                <b>انتخاب سایز</b>
              </div>
              <div className="detail-sizes">
                {sizes.map((size) => {
                  const variantForSize = sameColorVariants.find((v) => v.size === size);
                  const unavailable = !variantForSize || (variantForSize.available_stock ?? 0) <= 0;
                  return (
                    <button
                      className={selectedVariant?.size === size ? "selected" : ""}
                      onClick={() => chooseSize(size)}
                      disabled={unavailable}
                      title={unavailable ? "ناموجود" : undefined}
                      style={unavailable ? { opacity: 0.4, cursor: "not-allowed" } : undefined}
                      key={size}
                    >
                      {toFaDigits(size)}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          <button
            className="add-cart"
            disabled={!isPurchasable}
            onClick={handleAddToCart}
            style={!isPurchasable ? { opacity: 0.55, cursor: "not-allowed" } : undefined}
          >
            <Icon name="bag" /> {!isPurchasable ? "ناموجود" : "افزودن به سبد خرید"}
            <span>{formatPrice(displayPrice)}</span>
          </button>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => toggleCompare(current)}
            style={{
              width: "100%",
              marginTop: 10,
              padding: "12px 16px",
              borderRadius: 14,
              border: "1px solid var(--line)",
              background: compared ? "var(--color-brand-charcoal)" : "transparent",
              color: compared ? "#fff" : "var(--color-text-primary)",
              cursor: "pointer",
              fontWeight: 600,
            }}
          >
            <Icon name="compare" size={18} /> {compared ? "حذف از مقایسه" : "افزودن به مقایسه"}
          </button>
          <div className="detail-benefits">
            <span>✓ ارسال رایگان</span>
            <span>✓ ضمانت اصالت</span>
            <span>✓ امکان تعویض</span>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ==================== CART ==================== */
function Cart({
  items,
  remove,
  updateQty,
  go,
  couponCode,
  onCouponChange,
  settings,
}: {
  items: Product[];
  remove: (key: string) => void;
  updateQty: (key: string, delta: number) => void;
  go: (p: Page) => void;
  couponCode?: string;
  onCouponChange?: (code: string) => void;
  settings: PublicStoreSettings | null;
}) {
  const subtotal = items.reduce((sum, p) => sum + p.price * (p.quantity || 1), 0);
  const [coupon, setCoupon] = useState(couponCode || "");
  const [appliedCode, setAppliedCode] = useState(couponCode || "");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  const shippingCost =
    settings == null
      ? null
      : settings.free_shipping_threshold > 0 && subtotal >= settings.free_shipping_threshold
      ? 0
      : settings.shipping_cost;
  const total = Math.max(subtotal - discountAmount, 0) + (shippingCost || 0);

  useEffect(() => {
    let cancelled = false;
    if (!appliedCode || subtotal <= 0) {
      setDiscountAmount(0);
      return;
    }
    validateDiscountCode(appliedCode, subtotal)
      .then((res) => {
        if (!cancelled) {
          setDiscountAmount(res.discount_amount || 0);
          setCouponMessage(`کد تخفیف اعمال شد؛ تخفیف: ${formatPrice(res.discount_amount || 0)}`);
          setCouponError("");
        }
      })
      .catch((e: any) => {
        if (!cancelled) {
          const error = e?.response?.data?.error;
          setDiscountAmount(0);
          setCouponMessage("");
          setCouponError(typeof error === "string" ? error : "کد تخفیف نامعتبر است.");
          setAppliedCode("");
          onCouponChange?.("");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [appliedCode, subtotal, onCouponChange]);

  const applyCoupon = async () => {
    const code = coupon.trim();
    if (!code) {
      setCouponError("کد تخفیف را وارد کنید.");
      setCouponMessage("");
      return;
    }
    setCheckingCoupon(true);
    setCouponError("");
    setCouponMessage("");
    try {
      const res = await validateDiscountCode(code, subtotal);
      setAppliedCode(code);
      setDiscountAmount(res.discount_amount || 0);
      setCouponMessage(`کد تخفیف اعمال شد؛ تخفیف: ${formatPrice(res.discount_amount || 0)}`);
      onCouponChange?.(code);
    } catch (e: any) {
      const error = e?.response?.data?.error;
      setCouponError(typeof error === "string" ? error : "کد تخفیف نامعتبر است.");
      setDiscountAmount(0);
      setAppliedCode("");
      onCouponChange?.("");
    } finally {
      setCheckingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setCoupon("");
    setAppliedCode("");
    setDiscountAmount(0);
    setCouponMessage("");
    setCouponError("");
    onCouponChange?.("");
  };

  return (
    <main className="inner-page cart-page">
      <div className="page-heading compact">
        <p>خانه / سبد خرید</p>
        <h1>سبد خرید شما</h1>
      </div>
      {items.length === 0 ? (
        <div className="empty-cart">
          <Icon name="bag" size={54} />
          <h2>سبد خرید شما خالی است</h2>
          <p>محصولات مورد علاقه‌تان را پیدا کنید و به سبد اضافه کنید.</p>
          <button className="primary-btn" onClick={() => go("shop")}>
            رفتن به فروشگاه
          </button>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items">
            {items.map((p) => {
              const key = cartItemKey(p);
              const qty = p.quantity || 1;
              return (
                <article key={key}>
                  <Image
                    src={p.image || FALLBACK_PRODUCT_IMAGE}
                    alt={p.name}
                    width={250}
                    height={250}
                    className="object-cover w-full h-full"
                  />
                  <div>
                    <small>{p.category}</small>
                    <h3>{p.name}</h3>
                    <p>
                      {p.size ? `سایز: ${toFaDigits(p.size)}` : "سایز: —"}{" "}
                      <span>رنگ: {p.color || "—"}</span>
                    </p>
                    <div className="cart-qty-row">
                      <div className="cart-qty">
                        <button
                          type="button"
                          aria-label="کاهش تعداد"
                          onClick={() => updateQty(key, -1)}
                        >
                          <Minus size={14} />
                        </button>
                        <span>{toFaDigits(qty)}</span>
                        <button
                          type="button"
                          aria-label="افزایش تعداد"
                          onClick={() => updateQty(key, 1)}
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <strong>{formatPrice(p.price * qty)}</strong>
                    </div>
                  </div>
                  <button onClick={() => remove(key)} aria-label="حذف">
                    <Icon name="trash" size={19} />
                  </button>
                </article>
              );
            })}
          </div>
          <aside className="order-summary">
            <h2>خلاصه سفارش</h2>
            <p>
              <span>مجموع کالاها</span>
              <b>{formatPrice(subtotal)}</b>
            </p>
            <p>
              <span>هزینه ارسال</span>
              <b className={shippingCost === 0 ? "green" : ""}>
                {shippingCost == null
                  ? "در حال محاسبه..."
                  : shippingCost === 0
                  ? "رایگان"
                  : formatPrice(shippingCost)}
              </b>
            </p>
            <div className="coupon">
              <input
                placeholder="کد تخفیف"
                value={coupon}
                onChange={(e) => setCoupon(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
              />
              <button type="button" onClick={applyCoupon} disabled={checkingCoupon}>
                {checkingCoupon ? "..." : "اعمال"}
              </button>
            </div>
            {couponError && <p style={{ color: "#b91c1c", fontSize: 12 }}>{couponError}</p>}
            {couponMessage && <p style={{ color: "#15803d", fontSize: 12 }}>{couponMessage}</p>}
            {discountAmount > 0 && (
              <p>
                <span>
                  تخفیف{" "}
                  <button type="button" onClick={removeCoupon} style={{ border: 0, background: "none", color: "#b91c1c", cursor: "pointer", fontSize: 10 }}>
                    حذف کد
                  </button>
                </span>
                <b style={{ color: "#15803d" }}>- {formatPrice(discountAmount)}</b>
              </p>
            )}
            <hr />
            <p className="total">
              <span>مبلغ تقریبی قابل پرداخت</span>
              <b>{formatPrice(total)}</b>
            </p>
            <small style={{ display: "block", color: "#888", fontSize: 10, marginBottom: 10 }}>
              مبلغ نهایی و هزینه ارسال در سرور به‌صورت دقیق محاسبه می‌شود.
            </small>
            <button className="add-cart" onClick={() => go("checkout")}>
              ادامه فرایند خرید <Icon name="arrow" />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

/* ==================== ORDER UI HELPERS ==================== */
function useCopyText() {
  const [copied, setCopied] = useState(false);
  const copy = async (text: string) => {
    if (!text) return;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement("textarea");
        el.value = text;
        el.setAttribute("readonly", "");
        el.style.position = "absolute";
        el.style.left = "-9999px";
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return { copied, copy };
}

function OrderTimeline({ timeline }: { timeline?: TimelineItem[] }) {
  if (!timeline || timeline.length === 0) return null;
  return (
    <ol className="order-timeline">
      {timeline.map((step) => (
        <li
          key={step.key}
          className={`timeline-step ${step.completed ? "done" : ""} ${step.current ? "current" : ""}`}
        >
          <span className="timeline-dot">{step.completed ? <Check size={12} /> : null}</span>
          <div>
            <b>{step.label}</b>
            <small>{step.at ? formatDateTime(step.at) : step.completed ? "انجام شده" : "در انتظار"}</small>
          </div>
        </li>
      ))}
    </ol>
  );
}

function TrackingBox({ shipment }: { shipment?: Shipment | null }) {
  const { copied, copy } = useCopyText();
  if (!shipment || (!shipment.tracking_code && !shipment.carrier)) return null;
  return (
    <div className="tracking-box">
      <div className="tracking-head">
        <Truck size={18} />
        <b>اطلاعات ارسال و رهگیری</b>
      </div>
      <div className="tracking-grid">
        <div>
          <small>شرکت حمل‌ونقل</small>
          <b>{shipment.carrier_label || shipment.carrier || "—"}</b>
        </div>
        <div>
          <small>کد رهگیری پستی</small>
          <div className="tracking-code-row">
            <b dir="ltr">{shipment.tracking_code || "هنوز ثبت نشده"}</b>
            {shipment.tracking_code && (
              <button type="button" className="btn-tiny" onClick={() => copy(shipment.tracking_code)}>
                <Copy size={13} />
                {copied ? "کپی شد" : "کپی"}
              </button>
            )}
          </div>
        </div>
        <div>
          <small>تاریخ ارسال</small>
          <b>{formatDateTime(shipment.shipped_at)}</b>
        </div>
      </div>
      {shipment.tracking_code && shipment.tracking_url && (
        <a
          className="tracking-link"
          href={shipment.tracking_url}
          target="_blank"
          rel="noopener noreferrer"
        >
          پیگیری در سایت شرکت حمل‌ونقل
          <ExternalLink size={13} />
        </a>
      )}
      {shipment.notes && <p className="tracking-note">{shipment.notes}</p>}
    </div>
  );
}

function OrderItemsTable({ items }: { items?: OrderItem[] }) {
  if (!items || items.length === 0) return <p className="muted-line">قلمی برای این سفارش ثبت نشده است.</p>;
  return (
    <div className="order-items-wrap">
      <table className="data-table order-items-table">
        <thead>
          <tr>
            <th>محصول</th>
            <th>رنگ</th>
            <th>سایز</th>
            <th>تعداد</th>
            <th>قیمت واحد</th>
            <th>جمع</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id}>
              <td>{item.product_name_snapshot || item.product_name || "—"}</td>
              <td>{item.color || "—"}</td>
              <td>{toFaDigits(item.size || "—")}</td>
              <td>{toFaDigits(item.quantity)}</td>
              <td>{formatPrice(item.unit_price)}</td>
              <td><b>{formatPrice(item.total_price)}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function OrderDetailView({
  order,
  onBack,
  onCancel,
  cancelling,
  actionError,
  showTracking = true,
}: {
  order: Order;
  onBack?: () => void;
  onCancel?: () => void;
  cancelling?: boolean;
  actionError?: string;
  showTracking?: boolean;
}) {
  const canCancel = !!onCancel && order.status !== "cancelled" && order.payment_status !== "successful";
  const itemsTotal = (order.items || []).reduce((sum, item) => sum + item.total_price, 0);
  return (
    <div className="order-detail">
      <div className="order-detail-head">
        <div>
          {onBack && (
            <button type="button" className="btn-link" onClick={onBack}>
              <ArrowRight size={15} />
              بازگشت به سفارش‌ها
            </button>
          )}
          <h2>
            سفارش <span dir="ltr">{order.order_number}</span>
          </h2>
          <small>ثبت‌شده در {formatDateTime(order.created_at)}</small>
        </div>
        <div className="order-card-badges">
          <span className={statusTone(order.status)}>
            {order.status_label || ORDER_STATUS_LABELS[order.status] || order.status}
          </span>
          <span className={paymentTone(order.payment_status)}>
            {order.payment_status_label || PAYMENT_STATUS_LABELS[order.payment_status] || order.payment_status}
          </span>
        </div>
      </div>

      {actionError && (
        <div className="account-message error">
          <AlertCircle size={16} />
          <span>{actionError}</span>
        </div>
      )}

      <div className="order-detail-section">
        <h3>وضعیت و روند سفارش</h3>
        <OrderTimeline timeline={order.timeline} />
      </div>

      {order.shipment && showTracking && (
        <div className="order-detail-section">
          <TrackingBox shipment={order.shipment} />
        </div>
      )}

      {order.status === "cancelled" && order.cancellation_reason && (
        <div className="account-message error">
          <AlertCircle size={16} />
          <span>دلیل لغو: {order.cancellation_reason}</span>
        </div>
      )}

      <div className="order-detail-section">
        <h3>اقلام سفارش</h3>
        <OrderItemsTable items={order.items} />
        <div className="order-totals">
          <p><span>جمع کالاها</span><b>{formatPrice(order.subtotal || itemsTotal)}</b></p>
          <p><span>هزینه ارسال</span><b>{order.shipping_cost === 0 ? "رایگان" : formatPrice(order.shipping_cost || 0)}</b></p>
          {order.discount_amount > 0 && (
            <p><span>تخفیف {order.discount_code ? `(${order.discount_code})` : ""}</span><b>- {formatPrice(order.discount_amount)}</b></p>
          )}
          <p className="order-total-row"><span>مبلغ نهایی</span><b>{formatPrice(order.total_amount)}</b></p>
        </div>
      </div>

      <div className="order-detail-grid">
        <div className="order-detail-section">
          <h3>اطلاعات تحویل</h3>
          <dl className="detail-list">
            <div><dt>گیرنده</dt><dd>{order.guest_name || "—"}</dd></div>
            <div><dt>موبایل</dt><dd dir="ltr">{order.guest_mobile || "—"}</dd></div>
            <div><dt>استان / شهر</dt><dd>{[order.guest_province, order.guest_city].filter(Boolean).join(" / ") || "—"}</dd></div>
            <div><dt>نشانی</dt><dd>{order.guest_address || "—"}</dd></div>
            <div><dt>کد پستی</dt><dd dir="ltr">{order.guest_postal_code || "—"}</dd></div>
          </dl>
        </div>
        <div className="order-detail-section">
          <h3>تاریخچه وضعیت</h3>
          {order.status_history && order.status_history.length > 0 ? (
            <ul className="status-history">
              {order.status_history.map((item) => (
                <li key={item.id}>
                  <span className="history-dot" />
                  <div>
                    <b>{item.to_status_label || ORDER_STATUS_LABELS[item.to_status] || item.to_status}</b>
                    <small>{formatDateTime(item.created_at)}</small>
                    {item.note && <p>{item.note}</p>}
                    {item.changed_by_name && <p className="history-actor">توسط: {item.changed_by_name}</p>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-line">تاریخچه‌ای ثبت نشده است.</p>
          )}
        </div>
      </div>

      {canCancel && (
        <div className="order-detail-actions">
          <button type="button" className="btn-danger" onClick={onCancel} disabled={cancelling}>
            {cancelling ? "در حال لغو..." : "لغو سفارش پرداخت‌نشده"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ==================== CHECKOUT ==================== */
function Checkout({
  items,
  go,
  couponCode,
  settings,
  onPaymentRedirect,
}: {
  items: Product[];
  go: (p: Page) => void;
  couponCode?: string;
  settings: PublicStoreSettings | null;
  onPaymentRedirect?: () => void;
}) {
  const subtotal = items.reduce((sum, p) => sum + p.price * (p.quantity || 1), 0);
  const [form, setForm] = useState({
    name: "",
    family: "",
    mobile: "",
    postal: "",
    province: "",
    city: "",
    address: "",
  });
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>("manual");
  const [profileUser, setProfileUser] = useState<AuthUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponError, setCouponError] = useState("");
  const [serverShipping, setServerShipping] = useState<number | null>(null);
  const idempotencyRef = useRef<string>("");

  const newIdempotencyKey = () => {
    if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
    return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  };
  if (!idempotencyRef.current) idempotencyRef.current = newIdempotencyKey();

  useEffect(() => {
    let cancelled = false;
    if (!couponCode || subtotal <= 0) {
      setDiscount(0);
      setCouponError("");
      return;
    }
    validateDiscountCode(couponCode, subtotal)
      .then((res) => {
        if (!cancelled) {
          setDiscount(res.discount_amount || 0);
          setCouponError("");
        }
      })
      .catch((e: any) => {
        if (!cancelled) {
          setDiscount(0);
          const err = e?.response?.data?.error;
          setCouponError(typeof err === "string" ? err : "کد تخفیف نامعتبر است.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [couponCode, subtotal]);

  useEffect(() => {
    if (!getAccessToken()) return;
    let cancelled = false;
    Promise.all([
      fetchMe().catch(() => null),
      fetchAddresses().catch(() => [] as Address[]),
    ]).then(([u, list]) => {
      if (cancelled) return;
      setProfileUser(u);
      setSavedAddresses(list || []);
      const base = {
        name: u?.first_name || "",
        family: u?.last_name || "",
        mobile: u?.mobile || "",
        postal: u?.postal_code || "",
        province: u?.province || "",
        city: u?.city || "",
        address: u?.default_address || "",
      };
      if (list && list.length > 0) {
        const picked = list.find((a) => a.is_default) || list[0];
        setSelectedAddressId(String(picked.id));
        const parts = (picked.recipient_name || `${base.name} ${base.family}`.trim()).trim().split(/\s+/);
        setForm({
          name: parts[0] || base.name,
          family: parts.slice(1).join(" ") || base.family,
          mobile: picked.recipient_mobile || base.mobile,
          postal: picked.postal_code || base.postal,
          province: picked.province || base.province,
          city: picked.city || base.city,
          address: picked.address || base.address,
        });
      } else {
        setSelectedAddressId("manual");
        setForm((prev) => ({
          name: prev.name || base.name,
          family: prev.family || base.family,
          mobile: prev.mobile || base.mobile,
          postal: prev.postal || base.postal,
          province: prev.province || base.province,
          city: prev.city || base.city,
          address: prev.address || base.address,
        }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = (key: keyof typeof form, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const selectSavedAddress = (value: string) => {
    setSelectedAddressId(value);
    if (value === "manual") {
      setForm({
        name: profileUser?.first_name || "",
        family: profileUser?.last_name || "",
        mobile: profileUser?.mobile || "",
        postal: profileUser?.postal_code || "",
        province: profileUser?.province || "",
        city: profileUser?.city || "",
        address: profileUser?.default_address || "",
      });
      return;
    }
    const picked = savedAddresses.find((a) => String(a.id) === value);
    if (!picked) return;
    const fallback = `${profileUser?.first_name || ""} ${profileUser?.last_name || ""}`.trim();
    const parts = (picked.recipient_name || fallback).trim().split(/\s+/);
    setForm({
      name: parts[0] || profileUser?.first_name || "",
      family: parts.slice(1).join(" ") || profileUser?.last_name || "",
      mobile: picked.recipient_mobile || profileUser?.mobile || "",
      postal: picked.postal_code || "",
      province: picked.province || "",
      city: picked.city || "",
      address: picked.address || "",
    });
  };

  const shippingEstimate =
    settings == null
      ? null
      : settings.free_shipping_threshold > 0 && subtotal >= settings.free_shipping_threshold
      ? 0
      : settings.shipping_cost;
  const effectiveShipping = serverShipping ?? shippingEstimate ?? 0;
  const total = Math.max(subtotal - discount, 0) + effectiveShipping;

  const handleSubmit = async () => {
    setError("");
    if (items.length === 0) {
      setError("سبد خرید شما خالی است.");
      return;
    }
    const mobile = normalizeDigits(form.mobile.trim());
    const postal = normalizeDigits(form.postal.trim());
    if (!form.name.trim() || !form.family.trim()) {
      setError("نام و نام خانوادگی گیرنده الزامی است.");
      return;
    }
    if (!/^09\d{9}$/.test(mobile)) {
      setError("شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.");
      return;
    }
    if (!/^\d{10}$/.test(postal)) {
      setError("کد پستی باید ۱۰ رقم باشد.");
      return;
    }
    if (!form.province.trim() || !form.city.trim()) {
      setError("استان و شهر الزامی است.");
      return;
    }
    if (form.address.trim().length < 10) {
      setError("نشانی کامل را وارد کنید (حداقل ۱۰ کاراکتر).");
      return;
    }
    const invalid = items.find((p) => !p.variantId);
    if (invalid) {
      setError(`برای «${invalid.name}» رنگ و سایز انتخاب نشده است. لطفاً از صفحه محصول دوباره به سبد اضافه کنید.`);
      return;
    }
    setSubmitting(true);
    try {
      const order = await createGuestOrder({
        guest_name: `${form.name.trim()} ${form.family.trim()}`.trim(),
        guest_mobile: mobile,
        guest_province: form.province.trim(),
        guest_city: form.city.trim(),
        guest_address: form.address.trim(),
        guest_postal_code: postal,
        address_id: selectedAddressId !== "manual" ? Number(selectedAddressId) : undefined,
        items: items.map((p) => ({ variant: p.variantId as number, quantity: p.quantity || 1 })),
        coupon_code: couponCode || undefined,
        idempotency_key: idempotencyRef.current,
      });
      setServerShipping(order.shipping_cost);

      const payment = await initiatePayment(order.id, order.guest_token);
      if (!payment.success || !payment.payment_url) {
        idempotencyRef.current = newIdempotencyKey();
        setError(
          payment.message ||
            "اتصال به درگاه پرداخت ناموفق بود. سفارش لغو و موجودی کالا آزاد شد؛ لطفاً دوباره تلاش کنید."
        );
        return;
      }
      // انتقال به درگاه پرداخت؛ سبد خرید فقط پس از ایجاد موفق تراکنش خالی می‌شود.
      onPaymentRedirect?.();
      window.location.href = payment.payment_url;
    } catch (e: any) {
      idempotencyRef.current = newIdempotencyKey();
      const data = e?.response?.data;
      const firstError = (value: any): string => {
        if (!value) return "";
        if (typeof value === "string") return value;
        if (Array.isArray(value)) return String(value[0] ?? "");
        if (typeof value === "object") {
          const first = Object.values(value)[0];
          return firstError(first);
        }
        return String(value);
      };
      const status = e?.response?.status;
      let message = firstError(data?.error) || firstError(data);
      if (!message) {
        message =
          status === 503
            ? "درگاه پرداخت در حال حاضر پیکربندی نشده است؛ سفارش لغو و موجودی آزاد شد."
            : "ثبت سفارش یا اتصال به درگاه پرداخت انجام نشد.";
      }
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <main className="inner-page checkout-page">
        <div className="page-heading compact">
          <p>سبد خرید / تکمیل سفارش</p>
          <h1>تکمیل سفارش</h1>
        </div>
        <div className="empty-cart">
          <Icon name="bag" size={54} />
          <h2>سبد خرید شما خالی است</h2>
          <p>برای ثبت سفارش ابتدا محصولی به سبد اضافه کنید.</p>
          <button className="primary-btn" onClick={() => go("shop")}>
            رفتن به فروشگاه
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="inner-page checkout-page">
      <div className="page-heading compact">
        <p>سبد خرید / تکمیل سفارش</p>
        <h1>تکمیل سفارش</h1>
      </div>
      {error && (
        <p style={{ margin: "0 0 16px", padding: 12, borderRadius: 10, background: "#fee2e2", color: "#b91c1c", fontSize: 13 }}>
          {error}
        </p>
      )}
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
          <h2>
            <span>۱</span>
            اطلاعات ارسال
          </h2>
          {savedAddresses.length > 0 && (
            <div className="saved-address-picker">
              <p className="picker-title">آدرس تحویل را انتخاب کنید</p>
              <div className="saved-address-options">
                {savedAddresses.map((a) => (
                  <label
                    key={a.id}
                    className={`saved-address-option ${selectedAddressId === String(a.id) ? "selected" : ""}`}
                  >
                    <input
                      type="radio"
                      name="saved-address"
                      checked={selectedAddressId === String(a.id)}
                      onChange={() => selectSavedAddress(String(a.id))}
                    />
                    <div>
                      <b>
                        {a.title || "آدرس"}
                        {a.is_default && <span className="default-badge small">پیش‌فرض</span>}
                      </b>
                      <small>
                        {[a.province, a.city, a.address].filter(Boolean).join("، ")}
                      </small>
                    </div>
                  </label>
                ))}
                <label className={`saved-address-option ${selectedAddressId === "manual" ? "selected" : ""}`}>
                  <input
                    type="radio"
                    name="saved-address"
                    checked={selectedAddressId === "manual"}
                    onChange={() => selectSavedAddress("manual")}
                  />
                  <div>
                    <b>آدرس جدید / ویرایش موقت</b>
                    <small>نشانی دیگری برای این سفارش وارد کنید</small>
                  </div>
                </label>
              </div>
            </div>
          )}
          <div className="form-grid">
            <label>
              نام
              <input placeholder="مثلاً آرمان" value={form.name} onChange={(e) => setField("name", e.target.value)} />
            </label>
            <label>
              نام خانوادگی
              <input placeholder="مثلاً موسوی" value={form.family} onChange={(e) => setField("family", e.target.value)} />
            </label>
            <label>
              شماره موبایل
              <input dir="ltr" inputMode="tel" placeholder="09120000000" value={form.mobile} onChange={(e) => setField("mobile", e.target.value)} />
            </label>
            <label>
              کد پستی
              <input dir="ltr" inputMode="numeric" placeholder="1234567890" value={form.postal} onChange={(e) => setField("postal", e.target.value)} />
            </label>
            <label>
              استان
              <input placeholder="تهران" value={form.province} onChange={(e) => setField("province", e.target.value)} />
            </label>
            <label>
              شهر
              <input placeholder="تهران" value={form.city} onChange={(e) => setField("city", e.target.value)} />
            </label>
            <label className="wide">
              نشانی کامل
              <textarea placeholder="خیابان، کوچه، پلاک و واحد" value={form.address} onChange={(e) => setField("address", e.target.value)} />
            </label>
          </div>
          <h2>
            <span>۲</span>
            روش پرداخت
          </h2>
          <label className="payment">
            <input type="radio" defaultChecked name="payment" />
            <div>
              <b>پرداخت امن اینترنتی</b>
              <small>کلیه کارت‌های عضو شبکه شتاب</small>
            </div>
          </label>
        </form>
        <aside className="order-summary">
          <h2>سفارش شما</h2>
          {items.map((p) => (
            <div className="mini-item" key={cartItemKey(p)}>
              <Image src={p.image || FALLBACK_PRODUCT_IMAGE} alt={p.name} width={110} height={110} className="object-cover w-full h-full" />
              <span>
                {p.name}
                <small>
                  {p.color ? `رنگ ${p.color}` : ""}{p.size ? ` • سایز ${toFaDigits(p.size)}` : ""}
                  {(p.quantity || 1) > 1 ? ` • تعداد ${toFaDigits(p.quantity || 1)}` : ""}
                </small>
              </span>
              <b>{formatPrice(p.price * (p.quantity || 1))}</b>
            </div>
          ))}
          <hr />
          <p>
            <span>جمع کالاها</span>
            <b>{formatPrice(subtotal)}</b>
          </p>
          <p>
            <span>هزینه ارسال</span>
            <b className={effectiveShipping === 0 ? "green" : ""}>
              {shippingEstimate == null && serverShipping == null
                ? "در سرور محاسبه می‌شود"
                : effectiveShipping === 0
                ? "رایگان"
                : formatPrice(effectiveShipping)}
            </b>
          </p>
          {discount > 0 && (
            <p>
              <span>تخفیف {couponCode ? `(${couponCode})` : ""}</span>
              <b style={{ color: "#15803d" }}>- {formatPrice(discount)}</b>
            </p>
          )}
          {couponError && <p style={{ color: "#b91c1c", fontSize: 12 }}>{couponError}</p>}
          <p className="total">
            <span>مبلغ تقریبی نهایی</span>
            <b>{formatPrice(total)}</b>
          </p>
          <button type="button" className="add-cart" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "در حال اتصال به درگاه..." : "پرداخت و ثبت سفارش"}
          </button>
          <small className="safe">
            پرداخت از طریق درگاه امن بانکی انجام می‌شود و مبلغ نهایی در سرور محاسبه می‌گردد.
          </small>
        </aside>
      </div>
    </main>
  );
}

/* ==================== ORDER TRACK ==================== */
function OrderTrack() {
  const [orderNumber, setOrderNumber] = useState("");
  const [mobile, setMobile] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const submit = async () => {
    setError("");
    setOrder(null);
    if (!orderNumber.trim() || !mobile.trim()) {
      setError("شماره سفارش و شماره موبایل را وارد کنید.");
      return;
    }
    setLoading(true);
    try {
      const res = await trackOrder({ order_number: orderNumber.trim(), mobile: mobile.trim() });
      setOrder(res);
    } catch (e: any) {
      const msg = e?.response?.data?.error;
      setError(typeof msg === "string" ? msg : "سفارش با این مشخصات یافت نشد.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="inner-page">
      <div className="page-heading compact">
        <p>خانه / پیگیری سفارش</p>
        <h1>پیگیری سفارش</h1>
      </div>
      <div className="account-form" style={{ margin: "0 auto 40px" }}>
        {error && (
          <div style={{ marginBottom: 16, padding: 12, borderRadius: 10, background: "#fee2e2", color: "#b91c1c", fontSize: 13 }}>
            {error}
          </div>
        )}
        <label>
          شماره سفارش
          <input dir="ltr" placeholder="FRV-..." value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} />
        </label>
        <label>
          شماره موبایل گیرنده
          <input dir="ltr" inputMode="tel" placeholder="09120000000" value={mobile} onChange={(e) => setMobile(e.target.value)} />
        </label>
        <button className="add-cart" onClick={submit} disabled={loading}>
          {loading ? "در حال جستجو..." : "پیگیری سفارش"}
        </button>
      </div>
      {order && (
        <div className="account-card track-order-card">
          <OrderDetailView order={order} />
        </div>
      )}
    </main>
  );
}

/* ==================== PAYMENT RESULT ==================== */
function PaymentResult({ go }: { go: (p: Page) => void }) {
  const searchParams = useSearchParams();
  const initialSuccessRaw = (searchParams?.get("success") || "").toLowerCase();
  const initialStatus = searchParams?.get("status") || "";
  const initialOrderNumber = searchParams?.get("order_number") || "";
  const initialTransactionId = searchParams?.get("transaction_id") || "";
  const initialError = searchParams?.get("error") || "";
  const hasResult = !!searchParams?.toString();

  const [server, setServer] = useState<PaymentStatusResponse | null>(null);
  const [verifying, setVerifying] = useState(!!initialTransactionId);
  const [verifyError, setVerifyError] = useState("");

  useEffect(() => {
    if (!initialTransactionId) {
      setVerifying(false);
      return;
    }
    let cancelled = false;
    setVerifying(true);
    setVerifyError("");
    fetchPaymentStatus(initialTransactionId, initialOrderNumber || undefined)
      .then((res) => {
        if (!cancelled) setServer(res);
      })
      .catch((e: any) => {
        if (cancelled) return;
        const msg = e?.response?.data?.error;
        setVerifyError(
          typeof msg === "string"
            ? msg
            : "استعلام وضعیت پرداخت از سرور انجام نشد؛ لطفاً از صفحه پیگیری سفارش استفاده کنید."
        );
      })
      .finally(() => {
        if (!cancelled) setVerifying(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialTransactionId, initialOrderNumber]);

  const awaitingServer = !!initialTransactionId && verifying && !server;
  const serverStatus = server?.status || "";
  const success = !!server?.verified && serverStatus === "successful";
  const pending = !success && (awaitingServer || serverStatus === "pending");
  const status = serverStatus || initialStatus || (success ? "successful" : "failed");
  const orderNumber = server?.order_number || initialOrderNumber;
  const transactionId = server?.transaction_id || initialTransactionId;
  const error = verifyError || initialError;

  const heading = awaitingServer
    ? "در حال استعلام وضعیت پرداخت"
    : success
    ? "پرداخت موفق"
    : pending
    ? "پرداخت در انتظار تایید"
    : "نتیجه پرداخت";

  return (
    <main className="inner-page">
      <div className="page-heading compact">
        <p>خانه / نتیجه پرداخت</p>
        <h1>{heading}</h1>
      </div>
      <div className="empty-cart" style={{ maxWidth: 620, margin: "0 auto 60px" }}>
        <Icon name={success ? "check" : pending ? "bag" : "close"} size={54} />
        <h2>
          {awaitingServer
            ? "در حال بررسی وضعیت پرداخت از سرور..."
            : success
            ? "پرداخت شما با موفقیت تایید شد"
            : pending
            ? "پرداخت در انتظار تایید نهایی درگاه است"
            : "پرداخت ناموفق یا لغو شد"}
        </h2>
        {awaitingServer ? (
          <p>لطفاً چند لحظه صبر کنید تا نتیجه واقعی تراکنش از سرور استعلام شود.</p>
        ) : !hasResult || (!initialTransactionId && !initialOrderNumber) ? (
          <p>اطلاعات این صفحه کامل نیست. برای مشاهده وضعیت سفارش از صفحه پیگیری استفاده کنید.</p>
        ) : success ? (
          <>
            <p>سفارش شما پس از تایید نهایی درگاه، در وضعیت «در انتظار بررسی» قرار گرفت.</p>
            {orderNumber && (
              <p>
                شماره سفارش: <b dir="ltr">{orderNumber}</b>
              </p>
            )}
            {transactionId && (
              <p>
                کد پیگیری تراکنش: <b dir="ltr">{transactionId}</b>
              </p>
            )}
          </>
        ) : pending ? (
          <>
            <p>
              پرداخت هنوز از سمت درگاه نهایی نشده است. در صورت کسر وجه، وضعیت طی چند دقیقه
              به‌روزرسانی می‌شود؛ می‌توانید از صفحه پیگیری سفارش نیز بررسی کنید.
            </p>
            {orderNumber && (
              <p>
                شماره سفارش: <b dir="ltr">{orderNumber}</b> — وضعیت:{" "}
                {PAYMENT_STATUS_LABELS[status] || status}
              </p>
            )}
          </>
        ) : (
          <>
            <p>
              {error || "تراکنش تکمیل نشد یا توسط شما لغو شد. در صورت لغو سفارش، رزرو موجودی کالا آزاد شده است."}
            </p>
            {orderNumber && (
              <p>
                شماره سفارش: <b dir="ltr">{orderNumber}</b> — وضعیت:{" "}
                {PAYMENT_STATUS_LABELS[status] || status}
              </p>
            )}
            {!initialTransactionId && initialSuccessRaw === "true" && (
              <p>برای مشاهده وضعیت واقعی، از صفحه پیگیری سفارش استفاده کنید.</p>
            )}
          </>
        )}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center", marginTop: 12 }}>
          <button className="primary-btn" onClick={() => go("shop")}>
            بازگشت به فروشگاه
          </button>
          <button className="primary-btn" onClick={() => go("order-track")}>
            پیگیری سفارش
          </button>
        </div>
      </div>
    </main>
  );
}

/* ==================== WISHLIST ==================== */
function Wishlist({
  items,
  go,
  openProduct,
  addToCart,
  removeFromWish,
}: {
  items: Product[];
  go: (p: Page) => void;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  removeFromWish: (id: number) => void;
}) {
  if (items.length === 0) {
    return (
      <main className="inner-page">
        <div className="page-heading compact">
          <p>خانه / علاقه‌مندی‌ها</p>
          <h1>علاقه‌مندی‌های شما</h1>
        </div>
        <div className="empty-cart">
          <Icon name="heart" size={54} />
          <h2>هیچ محصولی در علاقه‌مندی‌ها نیست</h2>
          <p>محصولات مورد علاقه را به لیست ذخیره‌شده اضافه کنید.</p>
          <button className="primary-btn" onClick={() => go("shop")}>
            رفتن به فروشگاه
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="inner-page">
      <div className="page-heading compact">
        <p>خانه / علاقه‌مندی‌ها</p>
        <h1>علاقه‌مندی‌های شما</h1>
      </div>
      <div className="products-grid catalog-grid">
        {items.map((p) => (
          <article key={p.id} className="product-card">
            <div className="product-image" onClick={() => openProduct(p)}>
              <Image src={p.image || FALLBACK_PRODUCT_IMAGE} alt={p.name} width={900} height={900} className="object-cover w-full h-full" />
              <button className="heart liked" onClick={(e) => {
                e.stopPropagation();
                removeFromWish(p.id);
              }}>
                <Icon name="heart" size={19} />
              </button>
            </div>
            <div className="product-info">
              <div className="rating"><Icon name="star" size={14} /> {p.rating}</div>
              <p>{p.category}</p>
              <h3 onClick={() => openProduct(p)} style={{ cursor: "pointer" }}>{p.name}</h3>
              <div className="price"><strong>{formatPrice(p.price)}</strong></div>
              <button className="add-cart" style={{ marginTop: 10 }} onClick={() => addToCart(p)}>
                افزودن به سبد خرید
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}

/* ==================== COMPARE ==================== */
function Compare({
  items,
  go,
  openProduct,
  removeFromCompare,
}: {
  items: Product[];
  go: (p: Page) => void;
  openProduct: (p: Product) => void;
  removeFromCompare: (id: number) => void;
}) {
  if (items.length === 0) {
    return (
      <main className="inner-page">
        <div className="page-heading compact">
          <p>خانه / مقایسه محصولات</p>
          <h1>مقایسه محصولات</h1>
        </div>
        <div className="empty-cart">
          <Icon name="compare" size={54} />
          <h2>هیچ محصولی برای مقایسه انتخاب نشده است</h2>
          <p>تا ۴ محصول را از صفحه محصولات برای مقایسه انتخاب کنید.</p>
          <button className="primary-btn" onClick={() => go("shop")}>
            رفتن به فروشگاه
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="inner-page">
      <div className="page-heading compact">
        <p>خانه / مقایسه محصولات</p>
        <h1>مقایسه محصولات</h1>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>ویژگی</th>
              {items.map((p) => (
                <th key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>
                  <button onClick={() => openProduct(p)} style={{ background: "none", border: 0, cursor: "pointer", font: "inherit", color: "inherit", padding: 0 }}>
                    {p.name}
                  </button>
                  <button onClick={() => removeFromCompare(p.id)} style={{ marginRight: 8, background: "none", border: 0, cursor: "pointer", color: "#8D3548" }}>
                    حذف
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)", fontWeight: 600 }}>قیمت</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>
                  {formatPrice(p.price)}
                </td>
              ))}
            </tr>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>دسته‌بندی</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{p.category || "—"}</td>
              ))}
            </tr>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>برند</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{p.brand_name || "—"}</td>
              ))}
            </tr>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>جنسیت</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{GENDER_LABELS[p.gender || ""] || p.gender || "یونیسکس"}</td>
              ))}
            </tr>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>توضیح کوتاه</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)", fontSize: 12, lineHeight: 2 }}>{p.short_description || "—"}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

/* ==================== ACCOUNT ==================== */
type AccountTab = "overview" | "profile" | "addresses" | "orders" | "history" | "wishlist" | "security";

type AddressFormState = {
  title: string;
  recipient_name: string;
  recipient_mobile: string;
  province: string;
  city: string;
  address: string;
  postal_code: string;
  is_default: boolean;
};

const EMPTY_ADDRESS_FORM: AddressFormState = {
  title: "",
  recipient_name: "",
  recipient_mobile: "",
  province: "",
  city: "",
  address: "",
  postal_code: "",
  is_default: false,
};

function Account({
  go,
  wishlist,
  openProduct,
  addToCart,
  removeFromWish,
}: {
  go: (p: Page) => void;
  wishlist: Product[];
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  removeFromWish: (id: number) => void;
}) {
  const [isLogin, setIsLogin] = useState(true);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [adminUser, setAdminUser] = useState<any>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [formData, setFormData] = useState({ fullName: "", mobile: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState("");
  const [tab, setTab] = useState<AccountTab>("overview");

  // Profile
  const [profileForm, setProfileForm] = useState({ first_name: "", last_name: "", email: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSuccess, setProfileSuccess] = useState("");

  // Addresses
  const [addressForm, setAddressForm] = useState<AddressFormState | null>(null);
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [addressError, setAddressError] = useState("");
  const [addressSuccess, setAddressSuccess] = useState("");
  const [addressActionId, setAddressActionId] = useState<number | null>(null);

  // Orders
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderActionLoading, setOrderActionLoading] = useState(false);
  const [orderActionError, setOrderActionError] = useState("");
  const [orderQuery, setOrderQuery] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [ordersRefreshing, setOrdersRefreshing] = useState(false);

  // Security
  const [passwordForm, setPasswordForm] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [showPasswords, setShowPasswords] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");

  const loadAccount = useCallback(async () => {
    setDataLoading(true);
    setDataError("");
    try {
      const me = await fetchMe();
      setUser(me);
      const [ordersResult, addressesResult] = await Promise.allSettled([
        fetchMyOrders({ page_size: 100 }),
        fetchAddresses(),
      ]);
      if (ordersResult.status === "fulfilled") {
        setOrders(ordersResult.value.results || []);
      } else {
        setOrders([]);
      }
      if (addressesResult.status === "fulfilled") {
        setAddresses(addressesResult.value);
      } else {
        setAddresses([]);
      }
    } catch (err: any) {
      if (err?.response?.status === 401) {
        await logout();
        setUser(null);
      } else {
        setDataError(getErrorMessage(err, "بارگذاری اطلاعات حساب انجام نشد."));
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  const refreshOrders = useCallback(async () => {
    setOrdersRefreshing(true);
    try {
      const res = await fetchMyOrders({ page_size: 100 });
      setOrders(res.results || []);
    } catch (err: any) {
      setOrderActionError(getErrorMessage(err, "به‌روزرسانی سفارش‌ها انجام نشد."));
    } finally {
      setOrdersRefreshing(false);
    }
  }, []);

  const refreshAddresses = useCallback(async () => {
    try {
      const [list, me] = await Promise.all([fetchAddresses(), fetchMe()]);
      setAddresses(list);
      setUser(me);
    } catch {
      // خطای شبکه مانع نمایش وضعیت فعلی نمی‌شود
    }
  }, []);

  useEffect(() => {
    if (isAdminAuthenticated()) {
      setAdminUser(getAdminUser() || { mobile: "", is_staff: true });
    }
    if (getAccessToken()) {
      loadAccount();
    }
  }, [loadAccount]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        email: user.email || "",
      });
    }
  }, [user]);

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    setError("");
    if (!formData.mobile.trim() || !formData.password) {
      setError("شماره موبایل و رمز عبور را وارد کنید.");
      return;
    }
    if (!isLogin && formData.password.length < 8) {
      setError("رمز عبور باید حداقل ۸ کاراکتر باشد.");
      return;
    }
    setLoading(true);
    try {
      if (!isLogin) {
        const [first_name, ...rest] = formData.fullName.trim().split(/\s+/);
        await registerUser({
          mobile: formData.mobile,
          password: formData.password,
          first_name,
          last_name: rest.join(" "),
        });
      }
      const res: any = await loginUser({
        mobile: formData.mobile,
        password: formData.password,
      });
      if (res.user.is_staff) {
        localStorage.setItem("admin_access_token", res.access);
        localStorage.setItem("admin_refresh_token", res.refresh);
        localStorage.setItem("admin_user", JSON.stringify(res.user));
        setAdminUser(res.user);
      } else {
        adminLogout();
        setAdminUser(null);
      }
      setUser(res.user);
      setTab("overview");
      await loadAccount();
    } catch (err: any) {
      const resp = err?.response;
      let message = getErrorMessage(err, "");
      if (!message) {
        message = resp ? `خطای سرور (کد ${resp.status})` : "ارتباط با سرور برقرار نشد.";
      }
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    adminLogout();
    setAdminUser(null);
    setUser(null);
    setOrders([]);
    setAddresses([]);
    setSelectedOrder(null);
    go("home");
  };

  const saveProfile = async () => {
    setProfileError("");
    setProfileSuccess("");
    if (profileForm.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profileForm.email)) {
      setProfileError("فرمت ایمیل واردشده معتبر نیست.");
      return;
    }
    setProfileSaving(true);
    try {
      const updated = await updateMe({
        first_name: profileForm.first_name.trim(),
        last_name: profileForm.last_name.trim(),
        email: profileForm.email.trim(),
      });
      setUser(updated);
      setProfileSuccess("اطلاعات حساب با موفقیت ذخیره شد.");
    } catch (err: any) {
      setProfileError(getErrorMessage(err, "ذخیره اطلاعات انجام نشد."));
    } finally {
      setProfileSaving(false);
    }
  };

  const openNewAddress = () => {
    setEditingAddressId(null);
    setAddressForm({
      ...EMPTY_ADDRESS_FORM,
      recipient_name: `${user?.first_name || ""} ${user?.last_name || ""}`.trim(),
      recipient_mobile: user?.mobile || "",
      province: user?.province || "",
      city: user?.city || "",
      address: user?.default_address || "",
      is_default: addresses.length === 0,
    });
    setAddressError("");
    setAddressSuccess("");
  };

  const openEditAddress = (item: Address) => {
    setEditingAddressId(item.id);
    setAddressForm({
      title: item.title || "",
      recipient_name: item.recipient_name || "",
      recipient_mobile: item.recipient_mobile || "",
      province: item.province || "",
      city: item.city || "",
      address: item.address || "",
      postal_code: item.postal_code || "",
      is_default: !!item.is_default,
    });
    setAddressError("");
    setAddressSuccess("");
  };

  const saveAddress = async () => {
    if (!addressForm) return;
    setAddressError("");
    setAddressSuccess("");
    const mobile = normalizeDigits(addressForm.recipient_mobile.trim());
    const postal = normalizeDigits(addressForm.postal_code.trim());
    if (mobile && !/^09\d{9}$/.test(mobile)) {
      setAddressError("شماره موبایل گیرنده باید ۱۱ رقم و با ۰۹ شروع شود.");
      return;
    }
    if (!addressForm.province.trim() || !addressForm.city.trim()) {
      setAddressError("استان و شهر الزامی است.");
      return;
    }
    if (!/^\d{10}$/.test(postal)) {
      setAddressError("کد پستی باید ۱۰ رقم باشد.");
      return;
    }
    if (addressForm.address.trim().length < 10) {
      setAddressError("نشانی کامل باید حداقل ۱۰ کاراکتر باشد.");
      return;
    }
    setAddressSaving(true);
    try {
      const payload = {
        title: addressForm.title.trim(),
        recipient_name: addressForm.recipient_name.trim(),
        recipient_mobile: mobile,
        province: addressForm.province.trim(),
        city: addressForm.city.trim(),
        address: addressForm.address.trim(),
        postal_code: postal,
        is_default: addressForm.is_default,
      };
      if (editingAddressId != null) {
        await updateAddress(editingAddressId, payload);
      } else {
        await createAddress(payload);
      }
      setAddressForm(null);
      setEditingAddressId(null);
      setAddressSuccess(editingAddressId != null ? "آدرس با موفقیت ویرایش شد." : "آدرس جدید ذخیره شد.");
      await refreshAddresses();
    } catch (err: any) {
      setAddressError(getErrorMessage(err, "ذخیره آدرس انجام نشد."));
    } finally {
      setAddressSaving(false);
    }
  };

  const makeDefaultAddress = async (id: number) => {
    setAddressActionId(id);
    setAddressError("");
    setAddressSuccess("");
    try {
      await setDefaultAddress(id);
      await refreshAddresses();
      setAddressSuccess("آدرس پیش‌فرض تغییر کرد.");
    } catch (err: any) {
      setAddressError(getErrorMessage(err, "تغییر آدرس پیش‌فرض انجام نشد."));
    } finally {
      setAddressActionId(null);
    }
  };

  const removeAddress = async (id: number) => {
    if (!window.confirm("این آدرس حذف شود؟")) return;
    setAddressActionId(id);
    setAddressError("");
    setAddressSuccess("");
    try {
      await deleteAddress(id);
      await refreshAddresses();
      setAddressSuccess("آدرس حذف شد.");
    } catch (err: any) {
      setAddressError(getErrorMessage(err, "حذف آدرس انجام نشد."));
    } finally {
      setAddressActionId(null);
    }
  };

  const openOrder = async (orderNumber: string) => {
    setOrderActionError("");
    setOrderLoading(true);
    try {
      const detail = await fetchOrderDetail(orderNumber);
      setSelectedOrder(detail);
    } catch (err: any) {
      setOrderActionError(getErrorMessage(err, "دریافت جزئیات سفارش انجام نشد."));
    } finally {
      setOrderLoading(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!selectedOrder) return;
    if (!window.confirm("آیا از لغو این سفارش اطمینان دارید؟")) return;
    setOrderActionError("");
    setOrderActionLoading(true);
    try {
      const updated = await cancelMyOrder(selectedOrder.order_number, "لغو توسط کاربر");
      setSelectedOrder(updated);
      await refreshOrders();
    } catch (err: any) {
      setOrderActionError(getErrorMessage(err, "لغو سفارش انجام نشد."));
    } finally {
      setOrderActionLoading(false);
    }
  };

  const submitPassword = async () => {
    setPasswordError("");
    setPasswordSuccess("");
    if (!passwordForm.old_password || !passwordForm.new_password) {
      setPasswordError("رمز عبور فعلی و رمز عبور جدید الزامی است.");
      return;
    }
    if (passwordForm.new_password.length < 8) {
      setPasswordError("رمز عبور جدید باید حداقل ۸ کاراکتر باشد.");
      return;
    }
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setPasswordError("تکرار رمز عبور جدید با آن مطابقت ندارد.");
      return;
    }
    setPasswordSaving(true);
    try {
      const result = await changePassword(passwordForm);
      setPasswordSuccess(result.message || "رمز عبور با موفقیت تغییر کرد.");
      setPasswordForm({ old_password: "", new_password: "", confirm_password: "" });
    } catch (err: any) {
      setPasswordError(getErrorMessage(err, "تغییر رمز عبور انجام نشد."));
    } finally {
      setPasswordSaving(false);
    }
  };

  // ---------- Unauthenticated view ----------
  if (!user) {
    return (
      <main className="account-page">
        <div className="account-art">
          <div>
            <p>به خانواده فروین بپیوندید</p>
            <h1>
              استایل شما،
              <br />
              داستان شماست.
            </h1>
            <span>
              از پیشنهادهای اختصاصی، پیگیری آسان سفارش‌ها و دسترسی زودتر به کالکشن‌ها بهره‌مند شوید.
            </span>
          </div>
        </div>
        <div className="account-form">
          <div className="logo">
            <Image src="/assets/logo.jpg" alt="لوگو FARVIN SHOES" width={180} height={180} />
          </div>
          <h2>{isLogin ? "خوش آمدید" : "ساخت حساب کاربری"}</h2>
          <p>
            {isLogin
              ? "برای ورود به حساب، اطلاعات خود را وارد کنید."
              : "با چند قدم ساده به خانواده فروین بپیوندید."}
          </p>
          {error && (
            <div className="account-message error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
          <div className="auth-tabs">
            <button
              type="button"
              className={isLogin ? "active" : ""}
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
            >
              ورود
            </button>
            <button
              type="button"
              className={!isLogin ? "active" : ""}
              onClick={() => {
                setIsLogin(false);
                setError("");
              }}
            >
              ثبت‌نام
            </button>
          </div>
          {!isLogin && (
            <label>
              نام و نام خانوادگی
              <input
                placeholder="نام کامل شما"
                value={formData.fullName}
                onChange={(e) => handleInputChange("fullName", e.target.value)}
              />
            </label>
          )}
          <label>
            شماره موبایل
            <input
              dir="ltr"
              type="tel"
              placeholder="۰۹۱۲۰۰۰۰۰۰۰"
              value={formData.mobile}
              onChange={(e) => handleInputChange("mobile", e.target.value)}
            />
          </label>
          <label>
            رمز عبور
            <input
              type="password"
              placeholder="حداقل ۸ کاراکتر"
              value={formData.password}
              onChange={(e) => handleInputChange("password", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          </label>
          <button type="button" className="forgot">
            رمز عبور را فراموش کرده‌اید؟
          </button>
          <button type="button" className="add-cart" onClick={handleSubmit} disabled={loading}>
            {loading
              ? "در حال پردازش..."
              : isLogin
              ? "ورود به حساب کاربری"
              : "ایجاد حساب کاربری"}
          </button>
        </div>
      </main>
    );
  }

  // ---------- Derived data ----------
  const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim();
  const successfulOrders = orders.filter((o) => o.payment_status === "successful");
  const totalSpent = successfulOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
  const activeOrders = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const defaultAddress = addresses.find((a) => a.is_default) || addresses[0] || null;
  const recentOrders = orders.slice(0, 3);

  const needle = orderQuery.trim().toLowerCase();
  const visibleOrders = orders.filter((o) => {
    if (orderStatusFilter && o.status !== orderStatusFilter) return false;
    if (!needle) return true;
    const haystack = [
      o.order_number,
      o.status_label,
      ORDER_STATUS_LABELS[o.status],
      ...(o.items || []).map((it) => it.product_name_snapshot || it.product_name || ""),
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
  const historyOrders = orders.filter(
    (o) => o.payment_status === "successful" || o.status === "delivered"
  );

  const tabs: { key: AccountTab; label: string; icon: any }[] = [
    { key: "overview", label: "پیشخوان", icon: Package },
    { key: "orders", label: "سفارش‌های من", icon: Truck },
    { key: "history", label: "سابقه خرید", icon: History },
    { key: "addresses", label: "آدرس‌ها", icon: MapPin },
    { key: "profile", label: "مشخصات فردی", icon: User },
    { key: "wishlist", label: `علاقه‌مندی‌ها (${toFaDigits(wishlist.length)})`, icon: Heart },
    { key: "security", label: "امنیت حساب", icon: ShieldCheck },
  ];

  return (
    <main className="account-dashboard">
      <div className="account-dashboard-head">
        <div>
          <p className="account-eyebrow">حساب کاربری FARVIN</p>
          <h1>{fullName || user.mobile}</h1>
          <span className="account-mobile" dir="ltr">{user.mobile}</span>
        </div>
        <div className="account-head-actions">
          {adminUser && (
            <a href="/admin/dashboard" className="btn-gold" style={{ textDecoration: "none" }}>
              پنل مدیریت
            </a>
          )}
          <button type="button" className="btn-outline" onClick={() => go("order-track")}>
            پیگیری سفارش مهمان
          </button>
          <button type="button" className="btn-ghost" onClick={handleLogout}>
            <LogOut size={15} />
            خروج
          </button>
        </div>
      </div>

      <div className="account-dashboard-layout">
        <aside className="account-sidebar">
          <nav className="account-nav" aria-label="منوی حساب کاربری">
            {tabs.map((item) => (
              <button
                key={item.key}
                type="button"
                className={`account-nav-item ${tab === item.key ? "active" : ""}`}
                onClick={() => {
                  setTab(item.key);
                  if (item.key !== "orders") setSelectedOrder(null);
                }}
              >
                <item.icon size={17} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="account-content">
          {dataLoading && !orders.length && !addresses.length ? (
            <div className="account-loading">
              <span className="spinner" />
              در حال بارگذاری حساب کاربری...
            </div>
          ) : (
            <>
              {dataError && (
                <div className="account-message error">
                  <AlertCircle size={16} />
                  <span>{dataError}</span>
                  <button type="button" className="btn-tiny" onClick={loadAccount}>تلاش مجدد</button>
                </div>
              )}

              {/* ===== OVERVIEW ===== */}
              {tab === "overview" && (
                <div className="account-panel">
                  <div className="account-hero">
                    <div>
                      <p>خوش آمدید</p>
                      <h2>{fullName || "مشتری فروین"}</h2>
                      <span>
                        خلاصه فعالیت‌ها، سفارش‌های اخیر و اطلاعات حساب شما در یک نگاه.
                      </span>
                    </div>
                    <div className="account-hero-actions">
                      <button type="button" className="btn-gold" onClick={() => setTab("orders")}>
                        مشاهده سفارش‌ها
                      </button>
                      <button type="button" className="btn-outline" onClick={() => setTab("profile")}>
                        ویرایش مشخصات
                      </button>
                    </div>
                  </div>

                  <div className="account-stats">
                    <div className="account-stat">
                      <span className="stat-icon"><Package size={18} /></span>
                      <small>کل سفارش‌ها</small>
                      <b>{toFaDigits(orders.length)}</b>
                    </div>
                    <div className="account-stat">
                      <span className="stat-icon"><Clock size={18} /></span>
                      <small>سفارش‌های در جریان</small>
                      <b>{toFaDigits(activeOrders.length)}</b>
                    </div>
                    <div className="account-stat">
                      <span className="stat-icon"><Wallet size={18} /></span>
                      <small>مجموع خرید موفق</small>
                      <b>{formatPrice(totalSpent)}</b>
                    </div>
                    <div className="account-stat">
                      <span className="stat-icon"><MapPin size={18} /></span>
                      <small>آدرس‌های ذخیره‌شده</small>
                      <b>{toFaDigits(addresses.length)}</b>
                    </div>
                  </div>

                  <div className="account-grid-two">
                    <div className="account-card">
                      <div className="account-card-head">
                        <h3>سفارش‌های اخیر</h3>
                        <button type="button" className="btn-link" onClick={() => setTab("orders")}>
                          همه سفارش‌ها
                          <ArrowLeft size={14} />
                        </button>
                      </div>
                      {recentOrders.length === 0 ? (
                        <div className="empty-state compact">
                          <ShoppingBagIcon />
                          <p>هنوز سفارشی ثبت نکرده‌اید.</p>
                          <button type="button" className="btn-gold" onClick={() => go("shop")}>
                            شروع خرید
                          </button>
                        </div>
                      ) : (
                        <div className="overview-orders">
                          {recentOrders.map((o) => (
                            <button
                              type="button"
                              key={o.id}
                              className="overview-order-row"
                              onClick={() => {
                                setTab("orders");
                                openOrder(o.order_number);
                              }}
                            >
                              <span dir="ltr">{o.order_number}</span>
                              <small>{formatDateTime(o.created_at)}</small>
                              <b>{formatPrice(o.total_amount)}</b>
                              <span className={statusTone(o.status)}>
                                {ORDER_STATUS_LABELS[o.status] || o.status}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="account-card">
                      <div className="account-card-head">
                        <h3>آدرس پیش‌فرض</h3>
                        <button type="button" className="btn-link" onClick={() => setTab("addresses")}>
                          مدیریت آدرس‌ها
                        </button>
                      </div>
                      {defaultAddress ? (
                        <div className="default-address">
                          <b>{defaultAddress.title || "آدرس اصلی"}</b>
                          <p>{[defaultAddress.province, defaultAddress.city, defaultAddress.address].filter(Boolean).join("، ")}</p>
                          <small>کد پستی: <span dir="ltr">{defaultAddress.postal_code}</span></small>
                        </div>
                      ) : (
                        <div className="empty-state compact">
                          <MapPin size={26} />
                          <p>هنوز آدرسی ذخیره نکرده‌اید.</p>
                          <button type="button" className="btn-outline" onClick={() => { setTab("addresses"); openNewAddress(); }}>
                            افزودن آدرس
                          </button>
                        </div>
                      )}

                      <div className="account-info-list">
                        <div><span>وضعیت حساب</span><b className={user.is_active === false ? "text-danger" : "text-success"}>{user.is_active === false ? "غیرفعال" : "فعال"}</b></div>
                        <div><span>تاریخ عضویت</span><b>{formatDateTime(user.date_joined)}</b></div>
                        <div><span>آخرین ورود</span><b>{formatDateTime(user.last_login)}</b></div>
                      </div>
                    </div>
                  </div>

                  <div className="account-card">
                    <div className="account-card-head">
                      <h3>سابقه خرید</h3>
                      <button type="button" className="btn-link" onClick={() => setTab("history")}>
                        مشاهده کامل
                      </button>
                    </div>
                    {historyOrders.length === 0 ? (
                      <p className="muted-line">پس از تکمیل اولین خرید، جزئیات اقلام خریداری‌شده اینجا نمایش داده می‌شود.</p>
                    ) : (
                      <div className="order-card-meta">
                        <span>تعداد خرید موفق: <b>{toFaDigits(historyOrders.length)}</b></span>
                        <span>مجموع مبالغ: <b>{formatPrice(totalSpent)}</b></span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ===== ORDERS ===== */}
              {tab === "orders" && (
                <div className="account-panel">
                  {selectedOrder ? (
                    orderLoading ? (
                      <div className="account-loading"><span className="spinner" /> در حال دریافت جزئیات...</div>
                    ) : (
                      <div className="account-card">
                        <OrderDetailView
                          order={selectedOrder}
                          onBack={() => { setSelectedOrder(null); setOrderActionError(""); }}
                          onCancel={handleCancelOrder}
                          cancelling={orderActionLoading}
                          actionError={orderActionError}
                        />
                      </div>
                    )
                  ) : (
                    <>
                      <div className="account-card-head">
                        <h2 className="panel-title">سفارش‌های من</h2>
                        <button type="button" className="btn-outline" onClick={refreshOrders} disabled={ordersRefreshing}>
                          <RefreshCw size={14} />
                          {ordersRefreshing ? "در حال به‌روزرسانی..." : "به‌روزرسانی"}
                        </button>
                      </div>
                      <div className="orders-filters">
                        <label>
                          جست‌وجو
                          <input
                            placeholder="شماره سفارش یا نام محصول"
                            value={orderQuery}
                            onChange={(e) => setOrderQuery(e.target.value)}
                          />
                        </label>
                        <label>
                          وضعیت سفارش
                          <select value={orderStatusFilter} onChange={(e) => setOrderStatusFilter(e.target.value)}>
                            <option value="">همه وضعیت‌ها</option>
                            {ORDER_STATUS_OPTIONS.map(([value, label]) => (
                              <option key={value} value={value}>{label}</option>
                            ))}
                          </select>
                        </label>
                      </div>
                      {orderActionError && (
                        <div className="account-message error">
                          <AlertCircle size={16} />
                          <span>{orderActionError}</span>
                        </div>
                      )}
                      {orderLoading && (
                        <div className="account-loading"><span className="spinner" /> در حال دریافت جزئیات...</div>
                      )}
                      {visibleOrders.length === 0 ? (
                        <div className="account-card">
                          <div className="empty-state">
                            <Package size={34} />
                            <h3>{orders.length === 0 ? "هنوز سفارشی ندارید" : "سفارشی با این فیلترها یافت نشد"}</h3>
                            <p>{orders.length === 0 ? "با انتخاب محصولات فروین، اولین سفارش خود را ثبت کنید." : "فیلترها را تغییر دهید یا جست‌وجو را پاک کنید."}</p>
                            {orders.length === 0 && (
                              <button type="button" className="btn-gold" onClick={() => go("shop")}>رفتن به فروشگاه</button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="order-list">
                          {visibleOrders.map((o) => {
                            const qty = (o.items || []).reduce((sum, item) => sum + item.quantity, 0) || o.items_count || 0;
                            return (
                              <article key={o.id} className="order-card">
                                <div className="order-card-top">
                                  <div>
                                    <span className="order-number" dir="ltr">{o.order_number}</span>
                                    <small>{formatDateTime(o.created_at)}</small>
                                  </div>
                                  <div className="order-card-badges">
                                    <span className={statusTone(o.status)}>
                                      {o.status_label || ORDER_STATUS_LABELS[o.status] || o.status}
                                    </span>
                                    <span className={paymentTone(o.payment_status)}>
                                      {o.payment_status_label || PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}
                                    </span>
                                  </div>
                                </div>
                                <div className="order-card-meta">
                                  <span>مبلغ نهایی: <b>{formatPrice(o.total_amount)}</b></span>
                                  <span>تعداد اقلام: <b>{toFaDigits(qty)}</b></span>
                                  <span>روش ارسال: <b>{o.shipment?.carrier_label || "در انتظار تعیین"}</b></span>
                                  {o.shipment?.tracking_code && (
                                    <span>کد رهگیری: <b dir="ltr">{o.shipment.tracking_code}</b></span>
                                  )}
                                </div>
                                <div className="order-card-actions">
                                  <button type="button" className="btn-outline" onClick={() => openOrder(o.order_number)}>
                                    مشاهده جزئیات و پیگیری
                                    <ArrowLeft size={14} />
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ===== PURCHASE HISTORY ===== */}
              {tab === "history" && (
                <div className="account-panel">
                  <div className="account-card-head">
                    <h2 className="panel-title">سابقه خرید</h2>
                    <span className="muted-badge">{toFaDigits(historyOrders.length)} خرید موفق</span>
                  </div>
                  {historyOrders.length === 0 ? (
                    <div className="account-card">
                      <div className="empty-state">
                        <History size={34} />
                        <h3>سابقه خریدی ثبت نشده است</h3>
                        <p>سفارش‌های پرداخت‌شده و تحویل‌شده با جزئیات کامل اقلام در این بخش نمایش داده می‌شوند.</p>
                        <button type="button" className="btn-gold" onClick={() => go("shop")}>رفتن به فروشگاه</button>
                      </div>
                    </div>
                  ) : (
                    <div className="order-list">
                      {historyOrders.map((o) => (
                        <article key={o.id} className="account-card history-card">
                          <div className="order-card-top">
                            <div>
                              <span className="order-number" dir="ltr">{o.order_number}</span>
                              <small>تاریخ ثبت: {formatDateTime(o.created_at)}</small>
                            </div>
                            <div className="order-card-badges">
                              <span className={statusTone(o.status)}>
                                {o.status_label || ORDER_STATUS_LABELS[o.status] || o.status}
                              </span>
                              <span className={paymentTone(o.payment_status)}>
                                {o.payment_status_label || PAYMENT_STATUS_LABELS[o.payment_status] || o.payment_status}
                              </span>
                            </div>
                          </div>
                          <OrderItemsTable items={o.items} />
                          <div className="history-footer">
                            <div>
                              <small>نشانی تحویل</small>
                              <p>{[o.guest_province, o.guest_city, o.guest_address].filter(Boolean).join("، ") || "—"}</p>
                            </div>
                            <div className="history-total">
                              <small>مبلغ نهایی پرداخت‌شده</small>
                              <b>{formatPrice(o.total_amount)}</b>
                            </div>
                            <button type="button" className="btn-outline" onClick={() => { setTab("orders"); openOrder(o.order_number); }}>
                              جزئیات سفارش
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ===== ADDRESSES ===== */}
              {tab === "addresses" && (
                <div className="account-panel">
                  <div className="account-card-head">
                    <h2 className="panel-title">آدرس‌های من</h2>
                    {!addressForm && (
                      <button type="button" className="btn-gold" onClick={openNewAddress}>
                        <Plus size={15} />
                        افزودن آدرس جدید
                      </button>
                    )}
                  </div>
                  {addressError && (
                    <div className="account-message error">
                      <AlertCircle size={16} />
                      <span>{addressError}</span>
                    </div>
                  )}
                  {addressSuccess && (
                    <div className="account-message success">
                      <CheckCircle2 size={16} />
                      <span>{addressSuccess}</span>
                    </div>
                  )}

                  {addressForm && (
                    <div className="account-card address-form-card">
                      <h3>{editingAddressId != null ? "ویرایش آدرس" : "آدرس جدید"}</h3>
                      <div className="account-form-grid">
                        <label>
                          عنوان آدرس
                          <input
                            placeholder="مثلاً خانه یا محل کار"
                            value={addressForm.title}
                            onChange={(e) => setAddressForm({ ...addressForm, title: e.target.value })}
                          />
                        </label>
                        <label>
                          نام گیرنده
                          <input
                            value={addressForm.recipient_name}
                            onChange={(e) => setAddressForm({ ...addressForm, recipient_name: e.target.value })}
                          />
                        </label>
                        <label>
                          موبایل گیرنده
                          <input
                            dir="ltr"
                            inputMode="tel"
                            placeholder="09120000000"
                            value={addressForm.recipient_mobile}
                            onChange={(e) => setAddressForm({ ...addressForm, recipient_mobile: e.target.value })}
                          />
                        </label>
                        <label>
                          کد پستی
                          <input
                            dir="ltr"
                            inputMode="numeric"
                            placeholder="1234567890"
                            value={addressForm.postal_code}
                            onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                          />
                        </label>
                        <label>
                          استان
                          <input
                            placeholder="تهران"
                            value={addressForm.province}
                            onChange={(e) => setAddressForm({ ...addressForm, province: e.target.value })}
                          />
                        </label>
                        <label>
                          شهر
                          <input
                            placeholder="تهران"
                            value={addressForm.city}
                            onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                          />
                        </label>
                        <label className="wide">
                          نشانی کامل
                          <textarea
                            rows={3}
                            placeholder="خیابان، کوچه، پلاک و واحد"
                            value={addressForm.address}
                            onChange={(e) => setAddressForm({ ...addressForm, address: e.target.value })}
                          />
                        </label>
                        <label className="checkbox-row wide">
                          <input
                            type="checkbox"
                            checked={addressForm.is_default}
                            onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })}
                          />
                          <span>این آدرس پیش‌فرض من باشد</span>
                        </label>
                      </div>
                      <div className="form-actions">
                        <button type="button" className="btn-gold" onClick={saveAddress} disabled={addressSaving}>
                          {addressSaving ? "در حال ذخیره..." : "ذخیره آدرس"}
                        </button>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => { setAddressForm(null); setEditingAddressId(null); setAddressError(""); }}
                        >
                          انصراف
                        </button>
                      </div>
                    </div>
                  )}

                  {addresses.length === 0 ? (
                    <div className="account-card">
                      <div className="empty-state">
                        <MapPin size={34} />
                        <h3>هنوز آدرسی ثبت نکرده‌اید</h3>
                        <p>آدرس‌های خود را ذخیره کنید تا در خریدهای بعدی سریع‌تر سفارش ثبت کنید.</p>
                        {!addressForm && (
                          <button type="button" className="btn-gold" onClick={openNewAddress}>افزودن آدرس جدید</button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="address-grid">
                      {addresses.map((a) => (
                        <article key={a.id} className={`address-card ${a.is_default ? "is-default" : ""}`}>
                          <div className="address-card-head">
                            <b>{a.title || "آدرس"}</b>
                            {a.is_default && <span className="default-badge">پیش‌فرض</span>}
                          </div>
                          <p className="address-recipient">
                            {a.recipient_name || "—"}
                            {a.recipient_mobile ? <span dir="ltr"> • {a.recipient_mobile}</span> : null}
                          </p>
                          <p>{[a.province, a.city].filter(Boolean).join("، ")}</p>
                          <p className="address-lines">{a.address}</p>
                          <small>کد پستی: <span dir="ltr">{a.postal_code}</span></small>
                          <div className="address-actions">
                            {!a.is_default && (
                              <button
                                type="button"
                                className="btn-tiny"
                                onClick={() => makeDefaultAddress(a.id)}
                                disabled={addressActionId === a.id}
                              >
                                {addressActionId === a.id ? "..." : "انتخاب به‌عنوان پیش‌فرض"}
                              </button>
                            )}
                            <button type="button" className="btn-tiny" onClick={() => openEditAddress(a)}>
                              <Pencil size={13} />
                              ویرایش
                            </button>
                            <button
                              type="button"
                              className="btn-tiny danger"
                              onClick={() => removeAddress(a.id)}
                              disabled={addressActionId === a.id}
                            >
                              <Trash2 size={13} />
                              حذف
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ===== PROFILE ===== */}
              {tab === "profile" && (
                <div className="account-panel">
                  <div className="account-card-head">
                    <h2 className="panel-title">مشخصات فردی</h2>
                  </div>
                  <div className="account-card">
                    {profileError && (
                      <div className="account-message error">
                        <AlertCircle size={16} />
                        <span>{profileError}</span>
                      </div>
                    )}
                    {profileSuccess && (
                      <div className="account-message success">
                        <CheckCircle2 size={16} />
                        <span>{profileSuccess}</span>
                      </div>
                    )}
                    <div className="account-form-grid">
                      <label>
                        نام
                        <input
                          value={profileForm.first_name}
                          onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                        />
                      </label>
                      <label>
                        نام خانوادگی
                        <input
                          value={profileForm.last_name}
                          onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                        />
                      </label>
                      <label>
                        شماره موبایل
                        <input dir="ltr" value={user.mobile} disabled />
                        <small className="field-hint">شماره موبایل به‌عنوان شناسه حساب قابل تغییر نیست.</small>
                      </label>
                      <label>
                        ایمیل
                        <input
                          dir="ltr"
                          type="email"
                          placeholder="name@example.com"
                          value={profileForm.email}
                          onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                        />
                      </label>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn-gold" onClick={saveProfile} disabled={profileSaving}>
                        {profileSaving ? "در حال ذخیره..." : "ذخیره تغییرات"}
                      </button>
                    </div>
                  </div>
                  <div className="account-card account-meta-cards">
                    <div><small>تاریخ عضویت</small><b>{formatDateTime(user.date_joined)}</b></div>
                    <div><small>وضعیت حساب</small><b>{user.is_active === false ? "غیرفعال" : "فعال"}</b></div>
                    <div><small>آخرین ورود</small><b>{formatDateTime(user.last_login)}</b></div>
                  </div>
                </div>
              )}

              {/* ===== WISHLIST ===== */}
              {tab === "wishlist" && (
                <div className="account-panel">
                  <div className="account-card-head">
                    <h2 className="panel-title">علاقه‌مندی‌ها</h2>
                    {wishlist.length > 0 && (
                      <button type="button" className="btn-link" onClick={() => go("wishlist")}>
                        صفحه علاقه‌مندی‌ها
                      </button>
                    )}
                  </div>
                  {wishlist.length === 0 ? (
                    <div className="account-card">
                      <div className="empty-state">
                        <Heart size={34} />
                        <h3>لیست علاقه‌مندی‌های شما خالی است</h3>
                        <p>محصولات مورد علاقه‌تان را با قلب ذخیره کنید تا اینجا قابل مشاهده باشند.</p>
                        <button type="button" className="btn-gold" onClick={() => go("shop")}>مشاهده محصولات</button>
                      </div>
                    </div>
                  ) : (
                    <div className="wishlist-account-grid">
                      {wishlist.map((p) => (
                        <article key={p.id} className="wishlist-item account-card">
                          <button type="button" className="wishlist-thumb" onClick={() => openProduct(p)}>
                            <img src={p.image || FALLBACK_PRODUCT_IMAGE} alt={p.name} />
                          </button>
                          <div className="wishlist-info">
                            <b>{p.name}</b>
                            <small>{p.brand_name || p.category_name || ""}</small>
                            <span>{formatPrice(p.price)}</span>
                            <div className="wishlist-actions">
                              <button type="button" className="btn-gold" onClick={() => addToCart(p)}>افزودن به سبد</button>
                              <button type="button" className="btn-ghost" onClick={() => removeFromWish(p.id)}>
                                <Trash2 size={14} />
                                حذف
                              </button>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ===== SECURITY ===== */}
              {tab === "security" && (
                <div className="account-panel">
                  <div className="account-card-head">
                    <h2 className="panel-title">امنیت حساب</h2>
                  </div>
                  <div className="account-grid-two">
                    <div className="account-card">
                      <h3 className="card-subtitle">
                        <Lock size={16} />
                        تغییر رمز عبور
                      </h3>
                      {passwordError && (
                        <div className="account-message error">
                          <AlertCircle size={16} />
                          <span>{passwordError}</span>
                        </div>
                      )}
                      {passwordSuccess && (
                        <div className="account-message success">
                          <CheckCircle2 size={16} />
                          <span>{passwordSuccess}</span>
                        </div>
                      )}
                      <div className="account-form-grid single">
                        <label>
                          رمز عبور فعلی
                          <input
                            type={showPasswords ? "text" : "password"}
                            autoComplete="current-password"
                            value={passwordForm.old_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, old_password: e.target.value })}
                          />
                        </label>
                        <label>
                          رمز عبور جدید
                          <input
                            type={showPasswords ? "text" : "password"}
                            autoComplete="new-password"
                            placeholder="حداقل ۸ کاراکتر"
                            value={passwordForm.new_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, new_password: e.target.value })}
                          />
                        </label>
                        <label>
                          تکرار رمز عبور جدید
                          <input
                            type={showPasswords ? "text" : "password"}
                            autoComplete="new-password"
                            value={passwordForm.confirm_password}
                            onChange={(e) => setPasswordForm({ ...passwordForm, confirm_password: e.target.value })}
                          />
                        </label>
                      </div>
                      <div className="form-actions">
                        <button type="button" className="btn-gold" onClick={submitPassword} disabled={passwordSaving}>
                          {passwordSaving ? "در حال تغییر..." : "تغییر رمز عبور"}
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setShowPasswords((v) => !v)}>
                          {showPasswords ? <EyeOff size={15} /> : <Eye size={15} />}
                          {showPasswords ? "پنهان کردن رمزها" : "نمایش رمزها"}
                        </button>
                      </div>
                    </div>
                    <div className="account-card">
                      <h3 className="card-subtitle">
                        <ShieldCheck size={16} />
                        وضعیت حساب
                      </h3>
                      <dl className="detail-list">
                        <div><dt>شماره موبایل</dt><dd dir="ltr">{user.mobile}</dd></div>
                        <div><dt>وضعیت</dt><dd>{user.is_active === false ? "غیرفعال" : "فعال"}</dd></div>
                        <div><dt>تاریخ عضویت</dt><dd>{formatDateTime(user.date_joined)}</dd></div>
                        <div><dt>آخرین ورود</dt><dd>{formatDateTime(user.last_login)}</dd></div>
                        <div><dt>تعداد آدرس‌ها</dt><dd>{toFaDigits(addresses.length)}</dd></div>
                      </dl>
                      <div className="form-actions">
                        <button type="button" className="btn-danger" onClick={handleLogout}>
                          <LogOut size={15} />
                          خروج از حساب کاربری
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function ShoppingBagIcon() {
  return <Package size={30} />;
}

/* ==================== NEWSLETTER ==================== */
function Newsletter() {
  return (
    <section className="newsletter">
      <p>نامه‌های فروین</p>
      <h2>یک قدم جلوتر باش</h2>
      <span>از جدیدترین کالکشن‌ها، تخفیف‌های اختصاصی و داستان برندها باخبر شوید.</span>
      <form onSubmit={(e) => e.preventDefault()}>
        <input type="email" placeholder="ایمیل شما" />
        <button>
          عضویت <Icon name="arrow" size={18} />
        </button>
      </form>
      <small>با عضویت، قوانین حریم خصوصی فروین را می‌پذیرید.</small>
    </section>
  );
}

/* ==================== FOOTER ==================== */
function Footer({ go, settings }: { go: (p: Page) => void; settings: PublicStoreSettings | null }) {
  const router = useRouter();
  const phone = settings?.phone || "09182751194";
  const email = settings?.email || "hello@farvin.ir";
  const address = settings?.address || "سقز، خیابان جامعه";
  return (
    <footer>
      <div className="footer-main">
        <div className="footer-brand">
          <div className="logo light">
            <Image src="/assets/logo.jpg" alt="لوگو FARVIN SHOES" width={200} height={200} />
          </div>
          <p>فروین، مقصدی برای انتخاب آگاهانه و تجربه‌ای متفاوت از خرید کفش‌های اورجینال.</p>
          <div className="socials">
            {settings?.instagram ? (
              <a href={settings.instagram} target="_blank" rel="noopener noreferrer">ig</a>
            ) : (
              <button>ig</button>
            )}
            {settings?.telegram ? (
              <a href={settings.telegram} target="_blank" rel="noopener noreferrer">tg</a>
            ) : (
              <button>tg</button>
            )}
            {settings?.whatsapp ? (
              <a href={settings.whatsapp} target="_blank" rel="noopener noreferrer">wa</a>
            ) : (
              <button>wa</button>
            )}
          </div>
        </div>
        <div>
          <h3>خرید</h3>
          <button onClick={() => router.push("/shop?gender=male")}>مردانه</button>
          <button onClick={() => router.push("/shop?gender=female")}>زنانه</button>
          <button onClick={() => go("shop")}>جدیدترین‌ها</button>
          <button onClick={() => go("shop")}>پرفروش‌ها</button>
        </div>
        <div>
          <h3>راهنمای مشتریان</h3>
          <button onClick={() => go("order-track")}>پیگیری سفارش</button>
          <button>راهنمای سایز</button>
          <button>شرایط بازگشت</button>
          <button>سؤالات متداول</button>
        </div>
        <div>
          <h3>ارتباط با ما</h3>
          <p>{address}</p>
          <p dir="ltr">{phone}</p>
          <p dir="ltr">{email}</p>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© ۱۴۰۵ فروین. تمامی حقوق محفوظ است.</span>
        <span>حریم خصوصی　 شرایط استفاده</span>
      </div>
    </footer>
  );
}

/* ==================== ROOT APP ==================== */
const PAGE_ROUTES: Record<Page, string> = {
  home: "/",
  shop: "/shop",
  product: "/shop",
  cart: "/cart",
  checkout: "/checkout",
  account: "/account",
  wishlist: "/wishlist",
  compare: "/compare",
  "order-track": "/order-track",
  "payment-result": "/payment/result",
};

const CART_KEY = "farvin_cart_v1";
const WISHLIST_KEY = "farvin_wishlist_v1";
const VISITOR_KEY = "farvin_visitor_key_v1";

function getVisitorKey(): string {
  if (typeof window === "undefined") return "";
  try {
    let key = window.localStorage.getItem(VISITOR_KEY) || "";
    if (!/^[A-Za-z0-9:_\-]{8,100}$/.test(key)) {
      const randomPart =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      key = `v-${randomPart}`;
      window.localStorage.setItem(VISITOR_KEY, key);
    }
    return key;
  } catch {
    return `guest-${Date.now().toString(36)}`;
  }
}
const COMPARE_KEY = "farvin_compare_v1";

function loadStored<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T) : fallback;
  } catch {
    return fallback;
  }
}

function StorefrontInner() {
  const router = useRouter();
  const pathname = usePathname() || "/";
  const route = pathname.replace(/\/+$/, "") || "/";

  let page: Page = "home";
  let productSlug = "";
  let categorySlug: string | undefined;
  if (route === "/shop") page = "shop";
  else if (route.startsWith("/products/")) {
    page = "product";
    productSlug = decodeURIComponent(route.split("/")[2] || "");
  } else if (route.startsWith("/categories/")) {
    page = "shop";
    categorySlug = decodeURIComponent(route.split("/")[2] || "");
  } else if (route === "/cart") page = "cart";
  else if (route === "/checkout") page = "checkout";
  else if (route === "/account") page = "account";
  else if (route === "/wishlist") page = "wishlist";
  else if (route === "/compare") page = "compare";
  else if (route === "/order-track") page = "order-track";
  else if (route === "/payment/result") page = "payment-result";

  const [cart, setCart] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<Product[]>([]);
  const [compare, setCompare] = useState<Product[]>([]);
  const [couponCode, setCouponCode] = useState("");
  const [settings, setSettings] = useState<PublicStoreSettings | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const { toast, show } = useToast();

  useEffect(() => {
    setCart(loadStored<Product[]>(CART_KEY, []));
    setWishlist(loadStored<Product[]>(WISHLIST_KEY, []));
    setCompare(loadStored<Product[]>(COMPARE_KEY, []));
    setCouponCode(window.sessionStorage.getItem("farvin_coupon") || "");
    setHydrated(true);
    fetchStoreSettings()
      .then(setSettings)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.localStorage.setItem(COMPARE_KEY, JSON.stringify(compare));
  }, [compare, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    window.sessionStorage.setItem("farvin_coupon", couponCode || "");
  }, [couponCode, hydrated]);

  const go = (next: Page) => {
    const target = PAGE_ROUTES[next];
    if (!target) return;
    router.push(target);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openProduct = (product: Product) => {
    if (product.slug) router.push(`/products/${encodeURIComponent(product.slug)}`);
    else router.push("/shop");
  };

  const goCategory = (slug?: string) => {
    router.push(slug ? `/categories/${encodeURIComponent(slug)}` : "/shop");
  };

  const addToCart = (product: Product) => {
    const variant =
      product.variantId != null
        ? undefined
        : product.variants?.find(
            (v) => v.is_active !== false && (v.available_stock ?? 0) > 0
          ) ||
          product.variants?.find((v) => v.is_active !== false) ||
          product.variants?.[0];
    const item: Product = variant
      ? {
          ...product,
          variantId: variant.id,
          color: variant.color,
          size: variant.size,
          price: variant.final_price ?? product.price,
          stockAvailable: variant.available_stock,
          quantity: 1,
        }
      : { ...product, quantity: 1 };
    if (!item.variantId) {
      show("ابتدا رنگ و سایز محصول را از صفحه محصول انتخاب کنید");
      if (item.slug) router.push(`/products/${encodeURIComponent(item.slug)}`);
      return;
    }
    const key = cartItemKey(item);
    const existing = cart.find((p) => cartItemKey(p) === key);
    const currentQty = existing?.quantity || 0;
    const max = item.stockAvailable;
    if (max != null && currentQty + 1 > max) {
      show(`حداکثر موجودی این محصول ${toFaDigits(max)} عدد است`);
      return;
    }
    setCart((current) => {
      const found = current.find((p) => cartItemKey(p) === key);
      if (found) {
        return current.map((p) =>
          cartItemKey(p) === key ? { ...p, quantity: (p.quantity || 1) + 1 } : p
        );
      }
      return [...current, item];
    });
    show(`${item.name} به سبد خرید اضافه شد`);
  };

  const removeFromCart = (key: string) => {
    setCart((c) => c.filter((p) => cartItemKey(p) !== key));
  };

  const updateQty = (key: string, delta: number) => {
    setCart((current) => {
      const item = current.find((p) => cartItemKey(p) === key);
      if (!item) return current;
      const nextQty = (item.quantity || 1) + delta;
      if (nextQty <= 0) return current.filter((p) => cartItemKey(p) !== key);
      if (delta > 0 && item.stockAvailable != null && nextQty > item.stockAvailable) {
        show(`حداکثر موجودی این محصول ${toFaDigits(item.stockAvailable)} عدد است`);
        return current;
      }
      return current.map((p) =>
        cartItemKey(p) === key ? { ...p, quantity: nextQty } : p
      );
    });
  };

  const toggleWish = (product: Product) => {
    const exists = wishlist.some((p) => p.id === product.id);
    setWishlist((current) =>
      exists ? current.filter((p) => p.id !== product.id) : [...current, { ...product, quantity: 1 }]
    );
    if (product.slug) {
      toggleProductFavorite(product.slug, getVisitorKey(), exists ? "remove" : "add").catch(
        () => undefined
      );
    }
    show(exists ? "از علاقه‌مندی‌ها حذف شد" : "به علاقه‌مندی‌ها اضافه شد");
  };

  const removeFromWish = (id: number) => {
    const target = wishlist.find((p) => p.id === id);
    setWishlist((c) => c.filter((p) => p.id !== id));
    if (target?.slug) {
      toggleProductFavorite(target.slug, getVisitorKey(), "remove").catch(() => undefined);
    }
    show("از علاقه‌مندی‌ها حذف شد");
  };

  const toggleCompare = (product: Product) => {
    if (compare.some((p) => p.id === product.id)) {
      setCompare((c) => c.filter((p) => p.id !== product.id));
      show("از مقایسه حذف شد");
      return;
    }
    if (compare.length >= 4) {
      show("حداکثر ۴ محصول برای مقایسه");
      return;
    }
    setCompare((c) => [...c, { ...product, quantity: 1 }]);
    show("به مقایسه اضافه شد");
  };

  const removeFromCompare = (id: number) => {
    setCompare((c) => c.filter((p) => p.id !== id));
  };

  const wishlistIds = useMemo(() => wishlist.map((p) => p.id), [wishlist]);
  const compareIds = useMemo(() => compare.map((p) => p.id), [compare]);

  const announcement =
    settings?.announcement ||
    (settings && settings.free_shipping_threshold > 0
      ? `ارسال رایگان برای سفارش‌های بالای ${formatPrice(settings.free_shipping_threshold)}`
      : undefined);

  const content = (() => {
    if (page === "shop") {
      return (
        <Shop
          go={go}
          openProduct={openProduct}
          addToCart={addToCart}
          toggleWish={toggleWish}
          categorySlug={categorySlug}
          wishlistIds={wishlistIds}
          goCategory={goCategory}
        />
      );
    }
    if (page === "product") {
      if (!productSlug) {
        return (
          <main className="inner-page">
            <div className="empty-cart">
              <h2>محصول یافت نشد</h2>
              <button className="primary-btn" onClick={() => go("shop")}>بازگشت به فروشگاه</button>
            </div>
          </main>
        );
      }
      return (
        <ProductPage
          slug={productSlug}
          go={go}
          addToCart={addToCart}
          toggleWish={toggleWish}
          toggleCompare={toggleCompare}
          wishlistIds={wishlistIds}
          compareIds={compareIds}
        />
      );
    }
    if (page === "cart") {
      return (
        <Cart
          items={cart}
          remove={removeFromCart}
          updateQty={updateQty}
          go={go}
          couponCode={couponCode}
          onCouponChange={setCouponCode}
          settings={settings}
        />
      );
    }
    if (page === "checkout") {
      return (
        <Checkout
          items={cart}
          go={go}
          couponCode={couponCode}
          settings={settings}
          onPaymentRedirect={() => {
            setCart([]);
            setCouponCode("");
          }}
        />
      );
    }
    if (page === "payment-result") return <PaymentResult go={go} />;
    if (page === "order-track") return <OrderTrack />;
    if (page === "account") {
      return (
        <Account
          go={go}
          wishlist={wishlist}
          openProduct={openProduct}
          addToCart={addToCart}
          removeFromWish={removeFromWish}
        />
      );
    }
    if (page === "wishlist") {
      return (
        <Wishlist
          items={wishlist}
          go={go}
          openProduct={openProduct}
          addToCart={addToCart}
          removeFromWish={removeFromWish}
        />
      );
    }
    if (page === "compare") {
      return (
        <Compare
          items={compare}
          go={go}
          openProduct={openProduct}
          removeFromCompare={removeFromCompare}
        />
      );
    }
    return (
      <Home
        go={go}
        goCategory={goCategory}
        openProduct={openProduct}
        addToCart={addToCart}
        toggleWish={toggleWish}
        wishlistIds={wishlistIds}
      />
    );
  })();

  return (
    <div className="min-h-screen">
      <Header
        page={page}
        go={go}
        cartCount={cart.reduce((sum, p) => sum + (p.quantity || 1), 0)}
        wishlistCount={wishlist.length}
        compareCount={compare.length}
        announcement={announcement}
      />
      {content}
      {page !== "account" && <Footer go={go} settings={settings} />}
      <Toast message={toast} />
    </div>
  );
}

export default function Storefront() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center">بارگذاری...</div>}>
      <StorefrontInner />
    </Suspense>
  );
}
