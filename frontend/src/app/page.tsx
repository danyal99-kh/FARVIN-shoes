"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import Cookies from "js-cookie";
import Image from "next/image";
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
  | "order-track";

type Product = {
  id: number;
  name: string;
  category: string;
  category_name?: string;
  price: number;
  oldPrice?: number;
  rating: string;
  image: string;
  badge?: string;
  gender?: string;
  base_price?: number;
  primary_image?: string | null;
  variants?: Array<{
    id: number;
    color: string;
    size: string;
    sku: string;
    stock: number;
    available_stock: number;
    final_price: number;
    is_active: boolean;
    images: Array<{ image_url?: string; is_primary: boolean }>;
  }>;
};

/* ==================== API IMPORTS ==================== */
import {
  fetchProducts,
  fetchCategories,
  fetchBrands,
  fetchActiveBanners,
  fetchFeaturedProducts,
  fetchBestsellers,
  fetchNewArrivals,
  type Banner,
  type ProductListItem,
} from "@/lib/api/catalog";
import { login as loginUser, register as registerUser, logout, fetchMe, getAccessToken } from "@/lib/api/auth";
import { createGuestOrder, type Order } from "@/lib/api/orders";
import { validateDiscountCode } from "@/lib/api/discounts";

/* ==================== UTILS ==================== */
const formatPrice = (price: number) =>
  `${price.toLocaleString("fa-IR").replace(/٬/g, "،")} تومان`;

const toProductItem = (p: ProductListItem): Product => ({
  id: p.id,
  name: p.name,
  category: p.category_name || "",
  price: p.base_price ?? 0,
  rating: "۴.۹",
  image: p.primary_image || "",
  variants: p.variants,
});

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
    trash: Heart,
    left: ArrowLeft,
    compare: Compare,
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
}: {
  page: Page;
  go: (page: Page) => void;
  cartCount: number;
  wishlistCount: number;
}) {
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);

  return (
    <>
      <div className="topbar">
        ارسال رایگان برای سفارش‌های بالای ۳ میلیون تومان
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
            <button onClick={() => go("shop")}>مردانه</button>
            <button onClick={() => go("shop")}>زنانه</button>
            <button onClick={() => go("shop")}>برندها</button>
            <button className="sale-link" onClick={() => go("shop")}>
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
                <span className="cart-badge">{wishlistCount}</span>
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
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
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
              />
            </div>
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
        ].map((item, index) => (
          <button
            key={item}
            onClick={() => {
              const map: Record<number, Page> = {
                0: "home",
                1: "shop",
                6: "wishlist",
                7: "account",
              };
              go(index === 6 ? "wishlist" : index === 7 ? "account" : index === 0 ? "home" : "shop");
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
  action,
  onAction,
}: {
  eyebrow: string;
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <div className="section-header">
      <div>
        <p>{eyebrow}</p>
        <h2>{title}</h2>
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
}: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  onToggleWish: () => void;
}) {
  const [liked, setLiked] = useState(false);

  return (
    <article className="product-card">
      <div className="product-image" onClick={onOpen}>
        <Image
          src={product.image || "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=90"}
          alt={product.name}
          width={900}
          height={900}
          className="object-cover w-full h-full"
        />
        {product.badge && <span className="product-badge">{product.badge}</span>}
        <button
          className={`heart ${liked ? "liked" : ""}`}
          aria-label="افزودن به علاقه‌مندی"
          onClick={(e) => {
            e.stopPropagation();
            setLiked(!liked);
            onToggleWish();
          }}
        >
          <Icon name="heart" size={19} />
        </button>
        <button className="quick-add" onClick={(e) => {
          e.stopPropagation();
          onAdd();
        }}>
          افزودن به سبد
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
  openProduct,
  addToCart,
  toggleWish,
}: {
  go: (p: Page) => void;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  toggleWish: (id: number) => void;
}) {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [featured, setFeatured] = useState<Product[]>([]);
  const [bestsellers, setBestsellers] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Array<{ title: string; subtitle: string; image: string }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const [bannersRes, featuredRes, bestsellersRes, newRes, categoriesRes] =
          await Promise.all([
            fetchActiveBanners().catch(() => [] as Banner[]),
            fetchFeaturedProducts().catch(() => [] as ProductListItem[]),
            fetchBestsellers().catch(() => [] as ProductListItem[]),
            fetchNewArrivals().catch(() => [] as ProductListItem[]),
            fetchCategories().catch(() => [] as never[]),
          ]);
        setBanners(bannersRes);
        setFeatured((featuredRes || []).map(toProductItem));
        setBestsellers((bestsellersRes || []).map(toProductItem));
        setNewArrivals((newRes || []).map(toProductItem));
        // Fallback categories if API empty
        if (!categoriesRes || categoriesRes.length === 0) {
          setCategories([
            { title: "مردانه", subtitle: "استایل روزمره مردان", image: "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=90" },
            { title: "زنانه", subtitle: "ظرافت در هر قدم", image: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?auto=format&fit=crop&w=900&q=90" },
            { title: "اسپرت", subtitle: "برای حرکت بیشتر", image: "https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=90" },
            { title: "روزمره", subtitle: "راحتی، هر روز", image: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=900&q=90" },
          ]);
        } else {
          setCategories(
            (categoriesRes as any).map((c: any) => ({
              title: c.name,
              subtitle: c.description || "دسته‌بندی محصولات",
              image: c.image || "https://images.unsplash.com/photo-1544441893-675973e31985?auto=format&fit=crop&w=900&q=90",
            }))
          );
        }
      } catch (e) {
        console.error("Home load error", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div className="min-h-[600px] flex items-center justify-center">بارگذاری...</div>;

  return (
    <main>
      <section className="hero">
        <Image
          src="/assets/hero-sneakers.png"
          alt="کتانی‌های پریمیوم مجموعه فروین"
          width={1536}
          height={864}
          priority
          className="object-cover w-full h-full"
        />
        <div className="hero-content">
          <p className="eyebrow">کالکشن بهار ۱۴۰۵</p>
          <h1>
            هر قدم،<br />
            <em>بیان استایل تو</em>
          </h1>
          <p className="hero-copy">
            منتخبی از خاص‌ترین کتانی‌های اورجینال؛ جایی که راحتی، کیفیت و طراحی ماندگار به هم می‌رسند.
          </p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={() => go("shop")}>
              مشاهده کالکشن <Icon name="arrow" size={19} />
            </button>
            <button className="text-btn" onClick={() => go("shop")}>
              راهنمای انتخاب سایز
            </button>
          </div>
        </div>
        <div className="hero-number">۰۱ <span /> ۰۳</div>
      </section>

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

      <section className="section categories-section">
        <SectionHeader eyebrow="انتخاب بر اساس سبک" title="دسته‌بندی‌ها" />
        <div className="category-grid">
          {categories.map((cat) => (
            <button className="category-card" key={cat.title} onClick={() => go("shop")}>
              <Image src={cat.image} alt={cat.title} width={900} height={1200} className="object-cover w-full h-full" />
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

      <section className="section products-section">
        <SectionHeader
          eyebrow="محبوب‌ترین انتخاب‌ها"
          title="پرفروش‌های این هفته"
          action="مشاهده همه"
          onAction={() => go("shop")}
        />
        <div className="products-grid">
          {bestsellers.slice(0, 4).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={() => openProduct(p)}
              onAdd={() => addToCart(p)}
              onToggleWish={() => toggleWish(p.id)}
            />
          ))}
        </div>
      </section>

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

      <section className="section products-section">
        <SectionHeader
          eyebrow="تازه به فروین رسیده"
          title="جدیدترین‌ها"
          action="مشاهده همه"
          onAction={() => go("shop")}
        />
        <div className="products-grid">
          {newArrivals.slice(0, 4).map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={() => openProduct(p)}
              onAdd={() => addToCart(p)}
              onToggleWish={() => toggleWish(p.id)}
            />
          ))}
        </div>
      </section>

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
}: {
  go: (p: Page) => void;
  openProduct: (p: Product) => void;
  addToCart: (p: Product) => void;
  toggleWish: (id: number) => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("محبوب‌ترین");
  const [filter, setFilter] = useState("همه");

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchProducts({ page: 1 }).catch(() => ({ results: [] as ProductListItem[] }));
        setProducts((res.results || []).map(toProductItem));
      } catch (e) {
        console.error("Shop load error", e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const visible = filter === "همه" ? products : products.filter((p) => p.category.includes(filter));

  if (loading) return <div className="min-h-[600px] flex items-center justify-center">بارگذاری محصولات...</div>;

  return (
    <main className="inner-page">
      <div className="page-heading">
        <p>خانه / فروشگاه</p>
        <h1>فروشگاه کفش فروین</h1>
        <span>کالکشن منتخب از بهترین برندهای جهان، برای هر سبک و هر قدم</span>
      </div>
      <div className="shop-layout">
        <aside className="filters">
          <div className="filter-title">
            <strong>فیلترها</strong>
            <button onClick={() => setFilter("همه")}>پاک کردن همه</button>
          </div>
          <div className="filter-block">
            <b>دسته‌بندی</b>
            {["همه", "مردانه", "زنانه", "یونیسکس"].map((item) => (
              <label key={item}>
                <input
                  type="radio"
                  checked={filter === item}
                  onChange={() => setFilter(item)}
                />
                <span>{item}</span>
              </label>
            ))}
          </div>
          <div className="filter-block">
            <b>بازه قیمت</b>
            <div className="range-track"><i /></div>
            <small>۲،۰۰۰،۰۰۰ تومان</small>
            <small>۱۲،۰۰۰،۰۰۰ تومان</small>
          </div>
          <div className="filter-block">
            <b>سایز</b>
            <div className="size-filter">
              {[36, 37, 38, 39, 40, 41, 42, 43, 44].map((s) => (
                <button key={s}>{s.toLocaleString("fa-IR")}</button>
              ))}
            </div>
          </div>
        </aside>
        <div className="catalog">
          <div className="catalog-tools">
            <span>{visible.length.toLocaleString("fa-IR")} محصول</span>
            <label>
              مرتب‌سازی:
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                <option>محبوب‌ترین</option>
                <option>جدیدترین</option>
                <option>کمترین قیمت</option>
              </select>
            </label>
          </div>
          <div className="products-grid catalog-grid">
            {visible.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                onOpen={() => openProduct(p)}
                onAdd={() => addToCart(p)}
                onToggleWish={() => toggleWish(p.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

/* ==================== PRODUCT PAGE ==================== */
function ProductPage({
  go,
  product,
  addToCart,
  toggleWish,
}: {
  go: (p: Page) => void;
  product: Product;
  addToCart: (p: Product) => void;
  toggleWish: (id: number) => void;
}) {
  const [size, setSize] = useState(41);
  const [mainImage, setMainImage] = useState(product.image);
  const thumbs = [
    product.image,
    product.variants?.[0]?.images?.[0]?.image_url || product.image,
    product.variants?.[1]?.images?.[0]?.image_url || product.image,
  ].filter(Boolean);

  return (
    <main className="inner-page product-page">
      <div className="breadcrumb">خانه / فروشگاه / {product.name}</div>
      <div className="product-detail">
        <div className="gallery">
          <div className="thumbs">
            {thumbs.map((img, i) => (
              <button
                className={mainImage === img ? "selected" : ""}
                onClick={() => setMainImage(img!)}
                key={i}
              >
                <Image src={img!} alt="" width={160} height={160} className="object-cover w-full h-full" />
              </button>
            ))}
          </div>
          <div className="main-photo">
            <Image src={mainImage} alt={product.name} width={900} height={1000} className="object-cover w-full h-full" />
            <button>
              <Icon name="heart" />
            </button>
          </div>
        </div>
        <div className="detail-info">
          <p className="eyebrow">{product.category}</p>
          <h1>{product.name}</h1>
          <div className="detail-rating">
            <span>★★★★★</span>
            <b>{product.rating}</b>
            <i>۱۲۸ دیدگاه</i>
          </div>
          <div className="detail-price">
            {formatPrice(product.price)}
            {product.oldPrice && <del>{formatPrice(product.oldPrice)}</del>}
          </div>
          <p className="detail-copy">
            ترکیبی بی‌نقص از طراحی معاصر، کیفیت ساخت ممتاز و راحتی در تمام روز. انتخابی ماندگار برای استایل روزمره شما.
          </p>
          <div className="select-row">
            <b>
              رنگ: <span>کرم / طوسی</span>
            </b>
            <div className="colors">
              <button className="color-1 selected" />
              <button className="color-2" />
              <button className="color-3" />
            </div>
          </div>
          <div className="select-row">
            <b>انتخاب سایز</b>
            <button className="guide">راهنمای سایز</button>
          </div>
          <div className="detail-sizes">
            {[39, 40, 41, 42, 43, 44].map((s) => (
              <button
                className={size === s ? "selected" : ""}
                onClick={() => setSize(s)}
                key={s}
              >
                {s.toLocaleString("fa-IR")}
              </button>
            ))}
          </div>
          <button className="add-cart" onClick={() => addToCart(product)}>
            <Icon name="bag" /> افزودن به سبد خرید
            <span>{formatPrice(product.price)}</span>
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
  go,
}: {
  items: Product[];
  remove: (id: number) => void;
  go: (p: Page) => void;
}) {
  const total = items.reduce((sum, p) => sum + p.price, 0);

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
            {items.map((p) => (
              <article key={p.id}>
                <Image src={p.image} alt={p.name} width={250} height={250} className="object-cover w-full h-full" />
                <div>
                  <small>{p.category}</small>
                  <h3>{p.name}</h3>
                  <p>سایز: ۴۱ <span>رنگ: کرم</span></p>
                  <strong>{formatPrice(p.price)}</strong>
                </div>
                <button onClick={() => remove(p.id)} aria-label="حذف">
                  <Icon name="trash" size={19} />
                </button>
              </article>
            ))}
          </div>
          <aside className="order-summary">
            <h2>خلاصه سفارش</h2>
            <p>
              <span>مجموع کالها</span>
              <b>{formatPrice(total)}</b>
            </p>
            <p>
              <span>هزینه ارسال</span>
              <b className="green">رایگان</b>
            </p>
            <div className="coupon">
              <input placeholder="کد تخفیف" />
              <button>اعمال</button>
            </div>
            <hr />
            <p className="total">
              <span>مبلغ قابل پرداخت</span>
              <b>{formatPrice(total)}</b>
            </p>
            <button className="add-cart" onClick={() => go("checkout")}>
              ادامه فرایند خرید <Icon name="arrow" />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

/* ==================== CHECKOUT ==================== */
function Checkout({ items, go }: { items: Product[]; go: (p: Page) => void }) {
  const total = items.reduce((sum, p) => sum + p.price, 0);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    // In production this calls createGuestOrder then initiatePayment
    await new Promise((r) => setTimeout(r, 1500));
    setSubmitting(false);
    go("checkout");
  };

  return (
    <main className="inner-page checkout-page">
      <div className="page-heading compact">
        <p>سبد خرید / تکمیل سفارش</p>
        <h1>تکمیل سفارش</h1>
      </div>
      <div className="checkout-layout">
        <form className="checkout-form" onSubmit={handleSubmit}>
          <h2>
            <span>۱</span>
            اطلاعات ارسال
          </h2>
          <div className="form-grid">
            <label>
              نام
              <input placeholder="مثلاً آرمان" />
            </label>
            <label>
              نام خانوادگی
              <input placeholder="مثلاً موسوی" />
            </label>
            <label>
              شماره موبایل
              <input dir="ltr" placeholder="0912 000 0000" />
            </label>
            <label>
              کد پستی
              <input dir="ltr" placeholder="1234567890" />
            </label>
            <label className="wide">
              استان و شهر
              <input placeholder="تهران، تهران" />
            </label>
            <label className="wide">
              نشانی کامل
              <textarea placeholder="خیابان، کوچه، پلاک و واحد" />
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
            <div className="mini-item" key={p.id}>
              <Image src={p.image} alt={p.name} width={110} height={110} className="object-cover w-full h-full" />
              <span>
                {p.name}
                <small>سایز ۴۱</small>
              </span>
              <b>{formatPrice(p.price)}</b>
            </div>
          ))}
          <hr />
          <p className="total">
            <span>مبلغ نهایی</span>
            <b>{formatPrice(total)}</b>
          </p>
          <button className="add-cart" disabled={submitting}>
            {submitting ? "در حال پردازش..." : "پرداخت و ثبت سفارش"}
          </button>
          <small className="safe">پرداخت شما کاملاً امن و رمزنگاری‌شده است.</small>
        </aside>
      </div>
    </main>
  );
}

/* ==================== WISHLIST ==================== */
function Wishlist({
  items,
  go,
  addToCart,
  removeFromWish,
}: {
  items: Product[];
  go: (p: Page) => void;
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
            <div className="product-image">
              <Image src={p.image} alt={p.name} width={900} height={900} className="object-cover w-full h-full" />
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
              <h3>{p.name}</h3>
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
  removeFromCompare,
}: {
  items: Product[];
  go: (p: Page) => void;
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
          <p>تا ۴ محصول را برای مقایسه انتخاب کنید.</p>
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
                  {p.name}
                  <button onClick={() => removeFromCompare(p.id)} style={{ marginLeft: 8, background: "none", border: 0, cursor: "pointer", color: "#8D3548" }}>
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
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{p.category}</td>
              ))}
            </tr>
            <tr>
              <td style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>جنسیت</td>
              {items.map((p) => (
                <td key={p.id} style={{ textAlign: "right", padding: "12px", borderBottom: "1px solid var(--line)" }}>{p.gender || "یونیسکس"}</td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

/* ==================== ACCOUNT ==================== */
function Account({ go }: { go: (p: Page) => void }) {
  const [isLogin, setIsLogin] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [formData, setFormData] = useState({ fullName: "", mobile: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getAccessToken()) {
      fetchMe().then(setUser).catch(() => {});
    }
  }, []);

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
        window.location.href = "/admin/dashboard";
        return;
      }

      setUser(res.user);
    } catch (err: any) {
      const data = err?.response?.data?.error;
      const message = data ? Object.values(data).flat()[0] : null;
      setError(
        message
          ? String(message)
          : "ارتباط با سرور برقرار نشد یا اطلاعات نادرست است."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    localStorage.removeItem("admin_access_token");
    localStorage.removeItem("admin_refresh_token");
    localStorage.removeItem("admin_user");
    setUser(null);
    go("home");
  };

  return (
    <main className="account-page">
      {user ? (
        <div className="account-art">
          <div>
            <p>خوش آمدید، {user.first_name || user.mobile}</p>
            <h1>حساب کاربری فروین</h1>
            <span>شماره موبایل: {user.mobile}</span>
            <button className="add-cart" onClick={handleLogout}>
              خروج از حساب
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="account-art">
            <div>
              <p>به خانواده فروین بپیوندید</p>
              <h1>استایل شما،<br />داستان شماست.</h1>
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
              <div className="mb-4 p-3 rounded-lg bg-[#8D3548]/10 border border-[#8D3548]/30 text-[#F5F3EF]/90 text-sm flex items-center gap-2">
                <span>⚠</span>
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
            {isLogin && (
              <button type="button" className="forgot">
                رمز عبور را فراموش کرده‌اید؟
              </button>
            )}
            <button type="button" className="add-cart" onClick={handleSubmit} disabled={loading}>
              {loading
                ? "در حال پردازش..."
                : isLogin
                ? "ورود به حساب کاربری"
                : "ایجاد حساب کاربری"}
            </button>
          </div>
        </>
      )}
    </main>
  );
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
function Footer({ go }: { go: (p: Page) => void }) {
  return (
    <footer>
      <div className="footer-main">
        <div className="footer-brand">
          <div className="logo light">
            <Image src="/assets/logo.jpg" alt="لوگو FARVIN SHOES" width={200} height={200} />
          </div>
          <p>فروین، مقصدی برای انتخاب آگاهانه و تجربه‌ای متفاوت از خرید کفش‌های اورجینال.</p>
          <div className="socials">
            <button>in</button>
            <button>ig</button>
            <button>p</button>
            <button>t</button>
          </div>
        </div>
        <div>
          <h3>خرید</h3>
          <button onClick={() => go("shop")}>مردانه</button>
          <button onClick={() => go("shop")}>زنانه</button>
          <button onClick={() => go("shop")}>جدیدترین‌ها</button>
          <button onClick={() => go("shop")}>پرفروش‌ها</button>
        </div>
        <div>
          <h3>راهنمای مشتریان</h3>
          <button>پیگیری سفارش</button>
          <button>راهنمای سایز</button>
          <button>شرایط بازگشت</button>
          <button>سؤالات متداول</button>
        </div>
        <div>
          <h3>ارتباط با ما</h3>
          <p>تهران، خیابان ولیعصر، پلاک ۱۲۸۰</p>
          <p dir="ltr">۰۲۱ - ۸۸۷۷ ۶۶۵۵</p>
          <p>hello@farvin.ir</p>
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
export default function App() {
  const [page, setPage] = useState<Page>("home");
  const [cart, setCart] = useState<Product[]>([]);
  const [wishlist, setWishlist] = useState<number[]>([]);
  const [compare, setCompare] = useState<number[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const { toast, show } = useToast();

  // Mock products for fallback when API fails
  const fallbackProducts: Product[] = [
    {
      id: 1,
      name: "کتانی نیوبالانس 9060",
      category: "مردانه • روزمره",
      price: 8_790_000,
      oldPrice: 10_200_000,
      rating: "۴.۹",
      badge: "پرفروش",
      image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=90",
    },
    {
      id: 2,
      name: "کتانی نایکی ایر مکس",
      category: "زنانه • اسپرت",
      price: 7_450_000,
      rating: "۴.۸",
      badge: "جدید",
      image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=90",
    },
  ];

  const go = (next: Page) => {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openProduct = (product: Product) => {
    setSelected(product);
    go("product");
  };

  const addToCart = (product: Product) => {
    setCart((current) =>
      current.some((p) => p.id === product.id) ? current : [...current, product]
    );
    show(`${product.name} به سبد خرید اضافه شد`);
  };

  const removeFromCart = (id: number) => {
    setCart((c) => c.filter((p) => p.id !== id));
  };

  const toggleWish = (id: number) => {
    setWishlist((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id]
    );
    show(currentWishlistName(id));
  };

  const currentWishlistName = (id: number) =>
    wishlist.includes(id) ? "از علاقه‌مندی‌ها حذف شد" : "به علاقه‌مندی‌ها اضافه شد";

  const removeFromWish = (id: number) => {
    setWishlist((c) => c.filter((x) => x !== id));
    show("از علاقه‌مندی‌ها حذف شد");
  };

  const addToCompare = (id: number) => {
    if (compare.includes(id)) return;
    if (compare.length >= 4) {
      show("حداکثر ۴ محصول برای مقایسه");
      return;
    }
    setCompare([...compare, id]);
    show("به مقایسه اضافه شد");
  };

  const removeFromCompare = (id: number) => {
    setCompare((c) => c.filter((x) => x !== id));
  };

  const wishlistProducts = useMemo(() => {
    // In production, fetch from API. Here we simulate from cart/fallback
    const all = [...fallbackProducts];
    return all.filter((p) => wishlist.includes(p.id));
  }, [wishlist]);

  const compareProducts = useMemo(() => {
    const all = [...fallbackProducts];
    return all.filter((p) => compare.includes(p.id));
  }, [compare]);

  const content = (() => {
    if (page === "shop") return <Shop go={go} openProduct={openProduct} addToCart={addToCart} toggleWish={toggleWish} />;
    if (page === "product" && selected) return <ProductPage go={go} product={selected} addToCart={addToCart} toggleWish={toggleWish} />;
    if (page === "cart") return <Cart items={cart} remove={removeFromCart} go={go} />;
    if (page === "checkout") return <Checkout items={cart} go={go} />;
    if (page === "account") return <Account go={go} />;
    if (page === "wishlist") return <Wishlist items={wishlistProducts} go={go} addToCart={addToCart} removeFromWish={removeFromWish} />;
    if (page === "compare") return <Compare items={compareProducts} go={go} removeFromCompare={removeFromCompare} />;
    return <Home go={go} openProduct={openProduct} addToCart={addToCart} toggleWish={toggleWish} />;
  })();

  return (
    <div className="min-h-screen">
      <Header page={page} go={go} cartCount={cart.length} wishlistCount={wishlist.length} />
      {content}
      {page !== "account" && <Footer go={go} />}
      <Toast message={toast} />
    </div>
  );
}