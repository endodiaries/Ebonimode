# Ebonímode

Afrocentric modest fashion for women and men. A luxury storefront built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Supabase and Cloudinary.

The project brief lives in [CLAUDE.md](CLAUDE.md). Build phases are in its section 11.

## Requirements
- Node.js 20.9 or newer (developed on 22 LTS)
- A Supabase project and the Supabase CLI (from Phase 1)
- A Cloudinary account

## Getting started
```bash
cp .env.example .env.local   # fill in values
npm install
npm run dev                  # http://localhost:3000
npm run lint
npm run build
```

## Project layout
```
src/app/               routes (App Router)
src/components/brand/  PrintName (the batik-filled wordmark), StrataDivider
src/components/layout/ AnnouncementBar, SiteHeader, MobileTabBar, SiteFooter, CurrencySwitcher
src/lib/               site copy and nav, motion tokens, Cloudinary helpers, auth, Supabase clients
src/app/globals.css    design tokens (colour, type, motion) as CSS variables + Tailwind theme
public/prints/         batik fills for the wordmark (PLACEHOLDER tiles for now)
assets/                source brand assets (logo, prints, cut-outs, sample photos)
supabase/              migrations and payment Edge Functions
```

## Homepage and hero
The homepage (`src/app/page.tsx`) follows section 2.5 of the brief. Its data comes from cached reads in `src/lib/data/home.ts`, so the page is served as static HTML and refreshes hourly.

**Hero slides** live in the `hero_slides` table (colour field, print, tagline, colour-story name, model image). The model image field accepts three kinds of value:

| Value | Meaning |
|---|---|
| `placeholder/...` | draws a stand-in silhouette (what the sample slides use) |
| `/cutouts/indigo.webp` | a transparent cut-out saved in `public/cutouts/` |
| anything else | a Cloudinary `public_id` (needs `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`) |

**To use the real assets:** put the batik prints in `public/prints/` and point `--print-a`, `--print-b`, `--print-c` in `globals.css` at them; put cut-outs in `public/cutouts/` (or upload to Cloudinary) and update `hero_slides.model_public_id`.

**Placeholders still on the homepage:** model silhouettes, product and journal colour fields, `[₦ PRICE]`, `[COLLECTION DESCRIPTION]`, review cards and the review count `[N]`, journal titles. Each disappears as real data is added.

**Motion** (`globals.css`, bottom): hero transitions, scroll reveals (`data-reveal` plus `RevealObserver`), the `.skeleton` shimmer, the mega-menu, and route crossfades (`src/app/template.tsx`). All respect reduced motion.

## Design tokens
All colours, fonts and easings are defined once in `src/app/globals.css` under `@theme`, so Tailwind classes like `bg-ivory`, `text-emerald`, `font-display` and `ease-entrance` work everywhere. Do not hardcode hex values in components.

Fonts (via `next/font`, self-hosted at build): Abril Fatface (display), Cormorant Garamond Italic (editorial), Archivo (UI and body).

### The print-filled name
`<PrintName print="a|b|c" />` renders EBONÍMODE filled with a batik texture through `background-clip: text`. The `print` keys match `hero_slides.print_key`. The textures are set in `globals.css` as `--print-a`, `--print-b` and `--print-c`. To swap in the real prints, upload them to Cloudinary (or put them in `public/prints/`) and point those variables at them. If a texture fails to load, the letters fall back to solid ink.

## Supabase
Migrations are in `supabase/migrations/`. Apply them in order:

| File | Purpose |
|---|---|
| 0001_ebonimode_schema.sql | core catalogue, orders, users, RLS |
| 0002_payments.sql | payment columns, `finalize_order_payment()` |
| 0003_inventory.sql | inventory ledger, suppliers, purchase orders |
| 0004_looks.sql | Shop the Look lookbooks and hotspots |
| 0005_currencies.sql | multi-currency display and charge |
| 0006_hero_slides.sql | admin-editable hero slides (renamed from a second `0005_` file so versions stay unique) |
| 0007_hardening.sql | advisor fixes: pinned `search_path`, internal functions not callable over the API |
| 0008_hero_slide_copy.sql | tagline and colour-story name on hero slides |
| 0009_product_details.sql | product details, occasions, care and fabric |
| 0010_hero_slide_product.sql | the piece each hero slide shows (`product_id`) |
| 0011_collection_film.sql | `film_note` on collections; moves the Eko campaign film out of the code |
| 0012_stock_counts.sql | `admin_apply_stock_counts()`: applies a stocktake or CSV import in one all-or-nothing step, logged |
| 0013_admin_customers.sql | `admin_customers()`: account emails for the admin Customers page (admins only) |
| 0014_email_log.sql | `email_log` (every email sent, once per kind/ref/recipient) and the welcome-email claim functions |

Collections (banner photo, campaign film, colour, pieces, order) and homepage slides (piece, headline, colour, dates, order) are edited in the admin under Collections and Homepage slides.

The admin Stock section covers levels, per-size settings (cost price, reorder level and quantity, barcode, shelf, supplier), the stock history, a reorder list grouped by supplier, suppliers, purchase orders with partial receiving, a phone stocktake screen (barcode scanning where the browser supports it), CSV export and import with a dry-run preview, and reports (stock value, sell-through, best sellers, slow movers, by size and colour). Low-stock email alerts wait for Resend (emails phase).

Also in the admin: Reviews (approve, reject, reply; approving marks verified purchases), Promo codes (percentage or amount off, minimum spend, usage limit, dates, some pieces or collections only; checked again by `create-order`), Delivery (zones by country and the options and fees offered at checkout) and Customers (accounts and guest buyers with their orders and spend).

Catalogue tools: Categories (name, department, menu order, show in menu), Size guides (grid editor with paste-from-spreadsheet; the first guide per department is used on product pages and by the size finder, which needs the women's "Bust" row and the men's "Chest" column) and Shop the Look (upload the photo, tap to tag pieces, drag or arrow-key to move; framed 4:5 exactly as on the homepage; the first shown look is featured).

Payment Edge Functions and their setup notes are in `supabase/functions/` and [supabase/PAYMENTS_README.md](supabase/PAYMENTS_README.md).

### Sample data
`supabase/seed.sql` adds development data: 24 sample products (11 women, 10 men, 3 unisex) across 12 styles and 4 colour-story collections, 10 categories, two size-guide shells and one sample look. It is all placeholder data: every product is tagged `sample`, `site_settings.sample_data` is `true`, prices and stock are round test values, and no images are seeded. The storefront must show `[₦ PRICE]` for `sample` products. Remove it before launch (instructions at the top of the file).

### Auth
Email and password plus Google, using `@supabase/ssr` with cookie sessions.

| Path | What it does |
|---|---|
| `src/lib/supabase/client.ts`, `server.ts` | browser and server clients (both act as the visitor under RLS) |
| `src/proxy.ts` | refreshes the session on `/account`, `/admin`, `/checkout`, `/auth`; sends guests to sign in |
| `src/lib/auth.ts` | `getCurrentUser()`, `requireUser()`, `isAdmin()`, `requireAdmin()` |
| `src/app/account/actions.ts` | sign in, create account, Google, password reset, sign out (Server Actions) |
| `src/app/auth/callback/route.ts` | landing route for Google, email confirmation and reset links |

One-time setup in the Supabase dashboard:
1. **Authentication → URL Configuration:** set the Site URL, and add `http://localhost:3000/auth/callback` and the production `/auth/callback` URL to Redirect URLs.
2. **Authentication → Providers → Google:** turn it on and paste the Google OAuth client ID and secret.
3. **Make yourself an admin** (after creating your account on the site), in the SQL editor:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'you@example.com';
   ```

## Cloudinary
Store each asset's `public_id` in the database. Deliver with `f_auto,q_auto` through `cldImage()` / `cldVideo()` in `src/lib/cloudinary.ts`, or pass `loader={cloudinaryLoader}` to `next/image`. The API secret stays server-side.

## Environment variables
See [.env.example](.env.example). `NEXT_PUBLIC_*` values reach the browser, so never put secrets in them.

## Deployment
To be documented in Phase 9 (Vercel is recommended for Next.js 16).

## Email (Resend)
Templates live in `supabase/functions/_shared/email/templates.ts` (plain TypeScript, used by both runtimes; the app imports it as `@email/templates`). Every send is recorded in `email_log` and happens at most once per (kind, ref, recipient).

| Email | Sent by | When |
|---|---|---|
| Order confirmation and receipt | payment functions (`settlePayment`) | an order becomes paid (webhook or return page, whichever is first) |
| New order to the shop (flagged if it needs attention) | payment functions | same moment, to `ADMIN_ALERT_EMAIL` |
| Low stock to the shop | payment functions | the sale took sizes to their reorder level |
| On its way (with tracking) / Delivered (review link) | admin app | the order is marked shipped / delivered |
| Back in stock | admin app | any admin action adds stock to a size people are waiting for |
| Welcome | app (`/auth/callback`) | first confirmed sign-in (email link or Google) |

Setup:
1. In Resend, verify your sending domain (Domains → Add) and create an API key with sending access.
2. In `.env.local`: `RESEND_API_KEY`, `EMAIL_FROM` (e.g. `Ebonímode <orders@yourdomain>`), optional `EMAIL_REPLY_TO`, `ADMIN_ALERT_EMAIL`.
3. In Supabase → Edge Functions → Secrets: the same four plus `SITE_URL`, then redeploy `payment-webhook` and `payment-verify`.
4. Admin → Emails shows a setup checklist, sends a test email, and lists every email with failures.
5. Optional: send Supabase Auth's own emails (confirm address, reset password) through Resend: Supabase → Authentication → SMTP, host `smtp.resend.com`, port 465, user `resend`, password = the API key.

## Journal and Artisans
Written in the admin (Content → Journal / Artisans) as plain text with light formatting (blank line = paragraph, `## Heading`, `- list`, `1. list`, `> quote`, `**bold**`, `*italic*`, `[link](https://…)`), rendered by `src/lib/content/markup.tsx` without ever accepting HTML. Stories need a cover photo to publish (with BlogPosting JSON-LD and their own SEO title and description); artisan profiles need a photo and a few lines of story to be shown, and the pieces ticked on a profile show "Made by" in Fabric & care. Lookbook, Reviews, Journal and Artisans are linked from the menu, footer and sitemap only once they have content (`getExplorePages`).

## Tests
```bash
npm test                 # unit tests (Vitest): pricing, currency rounding, stock import, CSV, payment webhook signatures, email escaping
npm run build && npm start   # then, in another terminal:
npm run test:e2e         # Playwright on a phone and a desktop: browse, filter, bag, checkout page, accessibility (axe, WCAG 2.2 AA), health, headers, PWA, SEO files
```
Tests that write to the live database are opt-in (see `.env.example`): guest checkout up to Paystack (`E2E_CHECKOUT=1`), the back-in-stock sign-up and the admin product and stock flow (`E2E_WRITES=1` plus admin credentials).

## Launch checklist (Phase 9)
- **Analytics:** set `NEXT_PUBLIC_GA4_ID` and/or `NEXT_PUBLIC_META_PIXEL_ID`. A cookie banner appears; nothing loads until a visitor accepts. Events: `view_item`, `add_to_cart`, `begin_checkout`, `purchase` (Pixel: ViewContent, AddToCart, InitiateCheckout, Purchase). Prices are not sent for add-to-cart and purchase (the bag stores no prices by design).
- **Error tracking:** set `SENTRY_DSN`. `src/instrumentation.ts` reports every server error; `app/error.tsx` and `app/global-error.tsx` show a calm message and report browser errors via `/api/client-error` (rate-limited).
- **Uptime:** point an uptime monitor (UptimeRobot, Better Stack…) at `/api/health`; it returns 200 when the site and the database answer, 503 otherwise.
- **Installable app:** `app/manifest.ts`, icons from the logo kit, and `public/sw.js`, which only shows `/offline` when a page cannot load (it never caches pages, prices or stock).
- **Security:** headers in `next.config.ts` (nosniff, no framing, referrer policy, HSTS, permissions policy; no `X-Powered-By`), per-visitor rate limits on public forms (`src/lib/rate-limit.ts`), RLS on every table. Turn on Supabase → Authentication → leaked-password protection.
- **Images:** photos on the site are served as AVIF (`format: "avif"` in `cldImage`); link previews keep `f_auto`.
