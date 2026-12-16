# FARVIN SHOES

فروشگاه اینترنتی حرفه‌ای فروش کفش با برند **FARVIN SHOES** و شعار **PREMIUM FOOTWEAR**.

## ساختار پروژه (Monorepo)

```
farvin/
  frontend/          # Next.js 14 + TypeScript + Tailwind CSS (RTL, PWA)
  backend/           # Django 5.1 + DRF + Django Channels (PostgreSQL + Redis)
  infrastructure/    # Nginx reverse proxy
  docker-compose.yml
  .env.example
  README.md
  .gitignore
  Makefile
```

## تکنولوژی‌ها

| لایه | تکنولوژی | نسخه |
|------|----------|------|
| Frontend | Next.js (App Router), React, TypeScript, Tailwind CSS | 14.2 |
| Backend | Python, Django, Django REST Framework, Django Channels | 5.1 |
| Database | PostgreSQL | 15 |
| Cache / Realtime | Redis | 7 |
| ASGI Server | Daphne | 4.0 |
| Web Server | Nginx | alpine |
| Authentication | JWT (simplejwt) | 5.3 |
| API Docs | drf-spectacular | 0.27 |
| Background Tasks | Django Q | 1.5 |

## هویت بصری FARVIN

- نام برند: **FARVIN SHOES** (در هدر، لوگو، فوتر، متادیتا، PWA Manifest)
- شعار: **PREMIUM FOOTWEAR**
- پالت رنگی به عنوان متغیرهای CSS در `:root` (globals.css)
- RTL کامل، فونت Vazirmatn، واحد تومان
- حالت‌های Hover، Focus، Active، Disabled با رنگ‌های یکپارچه

## راه‌اندازی سریع (توسعه)

```bash
# ۱. فایل متغیر محیطی را بسازید
cp .env.example .env
# (مقادیر حساس را در .env قرار دهید — هرگز در Git commit نکنید)

# ۲. اجرا با Docker Compose
docker-compose up --build

# ۳. Migration و ایجاد مدیر (اتوماتیک از طریق entrypoint.sh)
# یا به صورت دستی:
docker-compose exec backend python manage.py migrate --noinput
docker-compose exec backend python manage.py createsuperuser

# ۴. دسترسی
# Frontend: http://localhost:3000
# Backend API: http://localhost:8000/api
# API Docs: http://localhost:8000/api/docs/
# Admin: http://localhost:8000/admin
```

##Makefile دستورات

```bash
make up             # اجرای پروژه با Docker Compose
make down           # متوقف کردن سرویس‌ها
make build          # ساخت ایmeج‌های داکر
make migrate        - اجرای Migrationها در بک‌اند
make superuser      # ساخت مدیر اولیه
make test-backend   # اجرای تست‌های بک‌اند
make frontend-install # نصب وابستگی‌های فِرونت
```

## مراحل توسعه (برنامه ۱۳ فازی)

| فاز | عنوان | وضعیت |
|-----|-------|-------|
| ۱ | بررسی پروژه و هویت بصری FARVIN | ✅ انجام شد |
| ۲ | زیرساخت، Docker، دیتابیس، Migrationها | ✅ انجام شد |
| ۳ | احراز هویت (ثبت‌نام/ورود/ثبت⁩ الخروج) | ✅ API آماده |
| ۴ | مدیریت محصولات، دسته‌بندی، Variantها | ✅ API آماده |
| ۵ | صفحات فروشگاه (خانه، فروشگاه، محصول) | ✅ UI connect شده به API |
| ۶ | جست‌وجو، فیلتر، مرتب‌سازی | ✅ فیلترهای UI آماده |
| ۷ | سبد خرید و تسویه‌حساب | ✅ UI آماده |
| ۸ | سیستم سفارش و مدیریت موجودی | ✅ مدل‌ها و سیگنال‌ها |
| ۹ | سیستم پرداخت (آماده اتصال درگاه) | ✅ Placeholder آماده |
| ۱۰ | اعلان Countries랜드 پنل مدیریت (Channels + Redis) | ✅ Consumer + Signal |
| ۱۱ | تخفیف، علاقه‌مندی، مقایسه | ✅ UI + API |
| ۱۲ | SEO و PWA | ✅ Sitemap, Robots, Manifest, SW |
| ۱۳ | تست، امنیت، آماده‌سازی Production | ⏳ در حال انجام |

## ویژگی‌های کلیدی

- **احراز هویت:** ثبت‌نام و ورود با شماره موبایل + رمز عبور (هش‌شده با bcrypt)
- **محصولات:** دسته‌بندی درختی، برند، ویژگی‌های پویا (Dynamic Attributes)، واریانت رنگ/سایز/موجودی مستقل
- **موجودی:** رزرو اتمیک در سطح دیتابیس، آزادسازی رزرو، تبدیل رزرو به فروش
- **سفارشات:** سفارش مهمان و کاربری، وضعیت سفارش و پرداخت مستقل، سناشپوت قیمت
- **پرداخت:** معماری Payment Service مستقل، idempotent callback، trاکنش placeholder
- **اعلان بلادرنگ:** Django Channels + Redis، WebSocket برای پنل مدیریت
- **تخفیف:** کد تخفیف درصدی/مبلغ ثابت، تاریخ شروع/پایان، محدودیت استفاده
- **علاقه‌مندی و مقایسه:** ذخیره در یک مرورگر، مقایسه ۲-۴ محصول
- **SEO:** sitemap.xml، robots.txt، Open Graph، Twitter Cards، Schema آماده
- **PWA:** Web App Manifest، Service Worker، نمایش Standalone
- **Docker:** multi-container با PostgreSQL، Redis، Backend، Frontend، Nginx

## فایل‌های ایجاد شده در این مرحله

### Backend (جدید)
- `backend/apps/core/migrations/` — Migration AuditLog
- `backend/apps/accounts/migrations/` — Migration کاربر سفارشی
- `backend/apps/catalog/migrations/` — Migrationهایت کاتالوگ
- `backend/apps/catalog/sitemaps.py` — Sitemap سئو
- `backend/apps/orders/migrations/` — Migration سفارش‌ها
- `backend/apps/orders/consumers.py` — WebSocket Consumer اعلان
- `backend/apps/orders/routing.py` — مسیر WebSocket
- `backend/apps/orders/signals.py` — سیگنال broadcaster سفارش جدید
- `backend/apps/payments/migrations/` — Migration پرداخت
- `backend/apps/discounts/migrations/` — Migration تخفیف
- `backend/apps/banners/migrations/` — Migration بنر
- `backend/apps/*/tests.py` — تست‌های unités
- `backend/pytest.ini` — پیکربندی تست

### Frontend (جدید)
- `frontend/src/lib/api/catalog.ts` — سرویس محصولات، دسته‌بندی، برند، بنر
- `frontend/src/lib/api/auth.ts` — سرویس احراز هویت JWT
- `frontend/src/lib/api/orders.ts` — سرویس سفارش‌ها
- `frontend/src/lib/api/payments.ts` — سرویس پرداخت placeholder
- `frontend/src/lib/api/discounts.ts` — سرویس اعتبارسنجی کد تخفیف
- `frontend/src/app/page.tsx` — بازنویسی کامل با اتصال به API، relationalists، مقایسه
- `frontend/src/app/sitemap.ts` — SitemapNext.js
- `frontend/src/app/robots.ts` — RobotsNext.js
- `frontend/public/robots.txt` — Robots استاتیک
- `frontend/src/app/globals.css` — اضافه cart-badge

### Infrastructure
- `docker-compose.yml` — به‌روز شده (daphne به جای runserver برای WebSocket)
- `Makefile` — دستورات مدیریت پروژه
- `README.md` — به‌روز شده

## لوگو

فایل لوغو فعلی (`frontend/public/favicon.svg` و `frontend/public/icons/icon-512x512.svg`) placeholder است. لطفاً فایل لوگو اصلی FARVIN را جایگزین کنید (بدون تغییر شکل، نسبت ابعاد، یا فیلتر رنگی).

## امنیتی

- کلیدهای محرمانه فقط در `.env` (هرگز در Git commit نشود)
- CSRF، XSS، SQL Injection از طریق Django محافظت می‌شوند
- Rate Limiting از طریق django-ratelimit
- کوکی‌های امن در Production (HTTPS)# FARVIN-shoes
