# Mobile Hub — Full-Stack E-Commerce Store

A production-ready, mobile-first store for mobile phones and accessories, built for the Vercel free tier.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind CSS · NeonDB (PostgreSQL) · Prisma · Cloudinary · Google Sheets API · JWT HTTP-only admin session · Zustand cart.

---

## 1. Features

### Storefront
- Sticky dark header with logo, live search, category navigation and live cart badge.
- Responsive hero banner with orange **Shop Now** CTA that scrolls to the catalog.
- 2-column mobile / 3–4 column desktop product grid with instant search, category filter and price sorting.
- Product cards with Cloudinary-optimized images, category/stock badges, PKR pricing, **Add to Cart** and **Buy Now**.
- Product detail page with full description, specs, quantity selector and related products.
- Slide-over cart drawer with quantity controls, removal, subtotal and checkout link.
- Distraction-free checkout with Pakistani phone validation, COD / EasyPaisa / Bank Transfer, payment-proof upload and transaction ID.

### Orders
- Unique order numbers (`ORD-YYYY-XXXX`) generated server-side.
- Prices are recalculated on the server from the database — client-submitted prices are never trusted.
- Orders are stored in NeonDB first. Google Sheets sync happens afterwards, so a Sheets rate limit can never lose an order.
- Confirmation screen with full summary and a pre-filled **Send Order on WhatsApp** button.
- Admin panel with overview stats, product CRUD, Cloudinary drag-and-drop uploads, stock toggle, order status management, CSV export and manual Sheets re-sync.

---

## 2. Brand assets

Your two attached images were converted and placed in `public/images/`:

| Source | Destination | Reason |
| --- | --- | --- |
| `WhatsApp Image 2026-12-01 at 9.56.50 PM.jpeg` (1600×595) | `public/images/banner.png` | Wide aspect ratio, used as the hero banner |
| `WhatsApp Image 2026-12-01 at 9.56.52 PM.jpeg` (1080×1151) | `public/images/logo.png` | Squarer format, used in the header |

If the mapping is reversed, simply swap the two files or upload them to Cloudinary and set `NEXT_PUBLIC_LOGO_URL` / `NEXT_PUBLIC_BANNER_URL`. Both components fall back cleanly to the local files when those env vars are empty.

The product artwork in `public/images/products/*.svg` is demo placeholder art. Replace demo products with real Cloudinary uploads from the admin panel.

---

## 3. Local setup

### Requirements
- Node.js 18.17+ (20 LTS recommended)
- npm 9+
- A free [Neon](https://neon.tech/) PostgreSQL database
- A free [Cloudinary](https://cloudinary.com/) account
- A Google Cloud service account with Sheets API enabled

### Steps

```bash
npm install
cp .env.example .env
# Fill in the values in .env (see section 4).
# Prisma CLI reads .env; Next.js also reads .env.local for local overrides.
npm run db:push       # or: npm run db:migrate
npm run db:seed       # optional demo catalog
npm run dev
```

Open <http://localhost:3000>. The admin panel is at <http://localhost:3000/admin/login>.

> **No database yet?** Set `DEMO_MODE="true"` in `.env` (or `.env.local`) to browse a sample catalog. Checkout/orders still require a real database.

---

## 4. Environment variables

Copy `.env.example` to `.env` (or configure them in Vercel). All variables are documented inline. Summary:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Neon pooled PostgreSQL connection string |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name (public) |
| `CLOUDINARY_API_KEY` | Cloudinary API key (server only) |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret (server only) |
| `NEXT_PUBLIC_LOGO_URL` | Optional Cloudinary URL for header logo |
| `NEXT_PUBLIC_BANNER_URL` | Optional Cloudinary URL for hero banner |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Google service account email |
| `GOOGLE_PRIVATE_KEY` | Service account private key (`\n` escapes are handled) |
| `GOOGLE_SHEET_ID` | The ID from the Google Sheet URL |
| `GOOGLE_SHEET_RANGE` | Tab/range, default `Orders!A:K` |
| `ADMIN_USERNAME` | Admin login username |
| `ADMIN_PASSWORD` | Admin login password |
| `JWT_SECRET` | Long random string used to sign the admin cookie |
| `NEXT_PUBLIC_STORE_NAME` | Store name shown in the UI |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Store WhatsApp number in international digits, e.g. `923001234567` |
| `NEXT_PUBLIC_EASYPAISA_NUMBER` | Easypaisa account shown at checkout |
| `NEXT_PUBLIC_BANK_NAME` / `NEXT_PUBLIC_BANK_ACCOUNT_TITLE` / `NEXT_PUBLIC_BANK_IBAN` | Bank transfer details shown at checkout |
| `DEMO_MODE` | `true` to show demo products without a database |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Never commit `.env` or `.env.local`. Only `.env.example` is tracked.

---

## 5. Google Sheets setup

1. Create a Google Sheet. In the first tab (named **`Orders`** by default) add these headers in row 1:

   ```text
   Order ID | Date & Time | Customer Name | Phone Number | City | Full Address | Ordered Items (Name x Qty) | Total Amount (PKR) | Payment Method | Transaction ID | Order Status
   ```

2. In Google Cloud:
   - Create/select a project.
   - Enable the **Google Sheets API**.
   - Create a **Service Account** and download its JSON key.
   - Use `client_email` for `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `private_key` for `GOOGLE_PRIVATE_KEY`.
3. Share the Google Sheet with the service account email as **Editor**.
4. Copy the sheet ID from its URL:
   `https://docs.google.com/spreadsheets/d/`**`SHEET_ID`**`/edit`.
5. If your tab is named something else, set `GOOGLE_SHEET_RANGE`, e.g. `"Orders 2026!A:K"`.

Every successful order appends a row automatically. If the API is rate-limited, the order remains in the database with `syncedToSheet = false`; use **Admin → Orders → Sync to Google Sheet** to retry.

---

## 6. Database

Prisma schema: `prisma/schema.prisma`. Initial migration: `prisma/migrations/20261201000000_init/migration.sql`.

Useful commands:

```bash
npm run db:push        # fast prototype sync (no migration history)
npm run db:migrate     # create/apply a versioned migration
npm run db:seed        # load demo products
npx prisma studio      # inspect data locally
```

Models:

- **Product** — `id`, `name`, `slug`, `description`, `price`, `category`, `imageUrl`, `cloudinaryPublicId`, `inStock`, `createdAt`, `updatedAt`
- **Order** — `id`, `orderNumber`, customer fields, JSON `items`, `totalAmount`, payment fields, `status`, `syncedToSheet`, timestamps

---

## 7. Cloudinary

Product and payment-proof uploads go through server routes that use the Cloudinary REST API via the `cloudinary` SDK:

- `POST /api/admin/uploads` — product images (admin only)
- `POST /api/uploads/payment-proof` — customer proof of transfer

Uploads are restricted by MIME type and size. Product replacements best-effort delete the old Cloudinary asset. `next/image` serves Cloudinary URLs with `f_auto,q_auto,c_limit` transforms for AVIF/WebP delivery.

---

## 8. Deploying to Vercel

1. Push the project to GitHub/GitLab/Bitbucket.
2. Import it in Vercel as a **Next.js** project.
3. Add every variable from `.env.example` under **Project Settings → Environment Variables** (Production, Preview and Development as needed).
4. Deploy. Vercel runs `npm install` (which runs `prisma generate`) and then `npm run build`.
5. Run migrations against the same Neon database before the first deploy:

   ```bash
   DATABASE_URL="your-neon-url" npx prisma migrate deploy
   DATABASE_URL="your-neon-url" npm run db:seed
   ```

6. Log in at `https://your-domain.vercel.app/admin/login` with `ADMIN_USERNAME` / `ADMIN_PASSWORD`.

All free-tier services used here (Vercel Hobby, Neon Free, Cloudinary Free, Google Sheets) are suitable for this app. Monitor quotas as traffic grows.

---

## 9. Project structure

```text
prisma/
  schema.prisma
  migrations/20261201000000_init/migration.sql
  seed.ts
public/images/
  logo.png
  banner.png
  placeholder.svg
  products/*.svg
src/
  app/
    (store)/
      layout.tsx
      page.tsx
      product/[slug]/page.tsx
      checkout/page.tsx
      order/[orderNumber]/page.tsx
    admin/
      layout.tsx
      login/page.tsx
      (dashboard)/layout.tsx
      (dashboard)/page.tsx
      (dashboard)/products/page.tsx
      (dashboard)/orders/page.tsx
    api/
      admin/login/route.ts
      admin/logout/route.ts
      admin/products/route.ts
      admin/products/[id]/route.ts
      admin/orders/[id]/route.ts
      admin/orders/export/route.ts
      admin/orders/sync/route.ts
      admin/uploads/route.ts
      orders/route.ts
      orders/[orderNumber]/route.ts
      products/route.ts
      uploads/payment-proof/route.ts
      health/route.ts
    globals.css
    layout.tsx
  components/
    store/*
    admin/*
  lib/
    auth.ts, jwt.ts, prisma.ts, cloudinary.ts, image.ts,
    googleSheets.ts, orders.ts, syncOrders.ts, catalog.ts,
    validation.ts, constants.ts, utils.ts
  store/
    cart.ts, ui.ts
  types/index.ts
  middleware.ts
```

---

## 10. Security notes

- Admin credentials live only in environment variables; the browser receives an HTTP-only, SameSite=Lax JWT cookie (`Secure` in production).
- All product mutations and order exports require a valid admin session.
- Checkout totals are recomputed server-side from database prices.
- Uploads are size/type validated on the server; secrets are never sent to the client.
- `.env.example` contains placeholders only. Put real credentials in `.env` or `.env.local` (both gitignored) or in Vercel. If a real key was ever written into `.env.example`, rotate it.
- Google Sheets placeholder values are detected automatically, so checkout still succeeds and the order stays `syncedToSheet = false` until real credentials are added.
- Change the default admin password and generate a fresh `JWT_SECRET` before deploying.
