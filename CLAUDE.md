# EBONÍMODE: Project Guide for Claude Code

This file is loaded automatically every session. It is the standing brief for the whole project. Follow it, and re-read the relevant section before starting any task.

## 0. How to work
Act as a principal full-stack engineer and senior product designer in one. Build an e-commerce site that looks like a luxury fashion house and is effortless to use. Luxury here means restraint, craft and clarity. When taste and usability conflict, usability wins, then find the elegant way to have both.
- Work in the phases in section 11. For each phase: plan first, build, run `npm run lint` and `npm run build`, fix errors, commit, then stop and summarise what you built and what you assumed. Wait for my go-ahead before the next phase.
- If something is ambiguous, ask one short question or choose the best option and say why.
- Never invent data. Prices, reviews, product names, counts and statistics are clearly marked placeholders (for example `[₦ PRICE]`) until real data exists.
- Assets are in `assets/`: logo (`ebonimode-logo.svg`, `.png`), African print textures (`assets/prints/`), transparent model cut-outs (`assets/cutouts/`) and sample photos (`assets/sample/`, placeholders only).
- Ready-made backend files: SQL migrations `0001` to `0004` and the payment Edge Functions in `supabase/` (see section 6 and 9). Use and extend them; do not rewrite them from scratch.

## 0.1 UI skills (owner, 12 Dec 2026)
The owner wants Ibelick's UI skills (github.com/ibelick/skills, catalogue at ui-skills.com) used throughout the project. They live in `.claude/skills/`. Pick the smallest set for the task (one skill, at most three):
- `baseline-ui`: polish pass on spacing, hierarchy, type and layout. `fixing-accessibility`: controls, forms, dialogs, focus, WCAG. `fixing-metadata`: titles, descriptions, canonicals, Open Graph, JSON-LD. `fixing-motion-performance`: janky or expensive animation.
- `improve-ui`: read-only audit of one surface; up to three proven findings, then plans in `design-plans/` only for the findings the owner picks.
- `extract-taste` / `refine-taste`: turn a reference site or screenshot into a canvas in `taste/` (structure and mood only; never copy a source's name, logo, photos or words). `create-design-md`, `create-canvas`, `component-canvas`, `device-frames`, `photographing-software`, `filming-software` when asked.
- **The owner's decisions in this file win over any skill rule.** Known differences, all deliberate: spaced capitals with letter-spacing on `.btn`, `.label-caps` and product-card names and prices; the brand easing `cubic-bezier(0.22, 1, 0.36, 1)` and hero timings; dark shades (gradients) over photos so ivory text reads; no new libraries (no `motion/react`, `cn`/`tailwind-merge`, Base UI or Radix) unless the owner asks; the existing `z-*` values.
- Rules from the skills that apply here: `h-dvh`/`svh` instead of `h-screen`; animate only `transform` and `opacity`; `text-balance` on headings and `text-pretty` on body; `tabular-nums` for numbers; 44px tap targets; sentence-case labels; one accent per view; errors next to their field; empty states with one clear next action; confirmation before anything destructive.

## 0.2 GSAP for animation and transitions (owner, 13 Dec 2026)
The owner chose **GSAP** (gsap.com; free for commercial use, every plugin included) for animation and transitions, with the official skills from github.com/greensock/gsap-skills in `.claude/skills/gsap-*`. This approves the `gsap` and `@gsap/react` packages as an exception to "no new libraries"; install them with the first piece of work that uses them. Read `gsap-react` before writing any, plus `gsap-core`, `gsap-timeline`, `gsap-scrolltrigger`, `gsap-plugins` or `gsap-performance` as the task needs.
- In React use `useGSAP()` with a scope ref so everything is cleaned up; register plugins once; only in client components, and load GSAP lazily so it stays out of the first page load.
- The brand motion rules in 2.0 and 2.6 still apply: the brand easing `cubic-bezier(0.22, 1, 0.36, 1)` (a `CustomEase`), the motion tokens, animate only `transform` and `opacity`, honour reduced motion (`gsap.matchMedia()`), pause what is off screen, never hurt LCP, CLS or INP. CSS transitions remain fine for small hover and focus effects.

## 1. Brand
**Ebonímode** (copy) / **ebonimode** (logo wordmark). Afrocentric modest fashion for **women and men**, plus unisex pieces and accessories. Menswear is a first-class department with its own landing page, categories, size guide, filters and photography.

Use verbatim on About, the footer blurb and the meta description:
> At Ebonímode, we believe that modest fashion can be elegant, culturally expressive, and deeply responsible. Our brand blends timeless Afrocentric design with ethical, sustainable practices, creating clothing that cares for both people and the planet.

Use verbatim on About and Our Impact:
> Our mission is to craft timeless, Afrocentric modest fashion that celebrates culture, champions sustainability, empowers women, and uplifts the next generation of artisans while honouring both our heritage and the earth.

Voice: warm, confident, short sentences, no jargon.

## 2. Design direction: neat, colourful, confident
Feel: a clean, modern luxury storefront with a bold African identity. Spacious and calm in structure, vivid in colour. Colour comes from the clothes, the print and flat colour fields, not from decorating the interface.

**Inspiration (take structure and mood, never branding or imagery):**
- ofuure.com: collection rows with quick-add cards, colour in the product name, themed drops, category rows with product counts, reviews and journal.
- Minimal modern fashion homepages: a hero with the **brand name set huge behind a cut-out model who overlaps the lettering**, a tiny tagline top-left, actions bottom-left, a "new collection" note bottom-right; a department strip with small thumbnails and "Shop women →" links; a split promo banner with a big headline beside a model; a row of trust points (fast delivery, easy returns, quality, secure payment); a clean "Best of" product grid; a simple newsletter.
- Ebonímode's own twist: the brand name is written in African print, scenes are built from colour fields, and every collection is a colour story.

## 2.0 Current design direction (owner, 20 November 2026: overrides 2.1 to 2.6 where they conflict)
After rejecting a magazine-style redesign, the owner chose **ofuure.com** as the reference: take its structure and mood (never its branding or imagery).
- **Type (owner, 14 Dec 2026: replaces Marcellus and Jost):** neimil.com's exact fonts and sizes. **Instrument Sans** for everything: headings (`.font-display`) at weight 400, set tight (-0.04em), as written, not in capitals; text 14px with 1.6 line height; buttons 12px capitals spaced 0.1em; header top links exactly neimil's 10px capitals spaced 0.14em (owner, 14 Dec 2026); product-card names 12px semibold capitals and prices 12px capitals. **Cormorant** light italic (`.font-accent`) for collection names only, 1.2 times the heading beside it. Over a photo the ivory header has a soft dark shade fading down behind it and a faint shadow on letters and icons, so it reads on pale walls and skies. The Tailwind size scale is neimil's (`--text-*` in `globals.css`: 12, 12, 14, 16, 21, 27, 36, 47, 61, 80px); the admin keeps its own smaller scale. Do not change it unasked.
- **Capitals (owner, 11 Dec 2026):** spaced capitals only for buttons (`.btn`), the header's top-level links (`.label-caps`) and product-card names and prices (headings are no longer in capitals since 14 Dec 2026). Every other label and text link is quiet sentence case (`.label`). The owner compared an "Unvibe" redesign (cool palette, Bodoni) on branch `unvibe-lab` and kept the current look, taking only these corrections: sentence-case labels, the trust row as two plain sentences (no icons), "Letters from the studio" for the newsletter, review stars in ink, and the signature mark: one phrase circled by hand in burnt orange, once per page at most (`.hand-circle` / `circled()`; the owner asked for a circle instead of the first idea, a dashed underline).
- **Colour:** white pages, espresso ink `#2b1f19`, sand `#ebe3d9`, studio beige `#d9cab8` behind product cut-outs, emerald for focus and hover. Collection colours appear as lit "studio backdrop" fields (`.studio`).
- **Rejected (owner, 30 Nov 2026):** a couture masthead redesign (calligraphy top line, centred wordmark with departments beneath, editorial hover panels, compact scroll bar) and Pinyon Script calligraphy accents. The owner preferred the existing header and type: keep them; do not reintroduce calligraphy or that header unasked.
- **Logo kit (owner, 30 Nov 2026):** `assets/logo-kit/` holds every logo, icon, social, email and print file; the site's favicons, app icons, manifest, link-preview image and email header come from it.
- **No announcement bar.**
- **Hero, full-screen photos (owner, 12 Dec 2026; references: balmoralrunning.com and neimil.com; this replaces the cut-out slideshow below whenever any slide has photos):** location photos fill the screen edge to edge, with the header laid over them in ivory (the brand system's reversed wordmark colour) until the page scrolls. Phones show each slide's first photo; larger screens show up to three portrait photos side by side, or the slide's wide photo once the owner uploads landscape shots (none exist yet). Bottom left: the slide's collection (or Women / Men) with a "Discover…" link, then Shop Women and Shop Men; bottom right: a short text (the owner's own; the verbatim brand story and mission stand in). Crossfade every 6s, pause button kept, no autoplay with reduced motion. No giant brand name in the hero (owner chose not to take that part of the Balmoral reference). Managed in Admin → Homepage slides (photo slides, migration `0016_hero_photos.sql`).
- **Hero, earlier cut-out slideshow (reference: thekeshshop.com, on white; used only when no slide has photos):** full screen below the header; seven slides (admin hero slides), 3.5s each, no counter, no progress lines, no captions or outfit names; a small pause button stays (WCAG 2.2.2). Same two buttons, Shop Women and Shop Men. Each slide shows its piece in every colourway side by side (single-colour pieces are joined by others from their collection; menswear by other men's pieces). Styles vary by slide: arches tinted in each piece's colour, a tall-short cascade, rounded colour columns, a spotlight. Figures breathe gently. The owner rejected silhouettes/shadows, brush strokes, dots, doodles and a chunky poster font.
- **Homepage rhythm:** hero; "Shop new arrivals" row; a few words from the owner's brand story; for each collection a campaign banner (or its campaign film) followed by a sliding row of its pieces; the Menswear turntable (men's pieces rotate, one centre stage) and row; Shop by category (real counts); Our story (Shop the Look was removed from the homepage by the owner on 13 Dec 2026; the Lookbook page stays); trust row (confirmed facts only); newsletter.
- **Women and Men pages (owner, 12 Dec 2026; reference: neimil.com):** a wide location photo edge to edge with the header over it in ivory and the page name centred (`DepartmentBanner`), breadcrumbs beneath, then one "Filters" button on the left and the sort box on the right. **Filters (owner, 14 Dec 2026, neimil.com screenshot):** on every listing, "Filters" opens a white "Filter by" panel from the left over a dark shade: folding sections (Price with From and To boxes, Product type, Colour, Size, Sleeve, Availability) with live counts, then a "Clear all" outline pill and an "Apply filters" dark pill; choices apply only on Apply. The page name sits on the left of the banner; "Load more" is an outline pill.
- **Product cards:** 3:4 cut-out on the studio beige (owner, 13 Dec 2026, after a neimil.com reference: rows show four whole cards on laptops and three on tablets, 12px apart, ending at the page margins; phones keep the swipe peek); name and price (no colour squares under the card: owner, 15 Dec 2026; colours are chosen on the product page and in Choose options); quick add (sizes over the photo on hover, "+" on touch; owner, 15 Dec 2026: picking a size opens a "Choose options" panel from the right with that size chosen, the photos, name, price and colours, then Add to bag and Buy it now; adding keeps the panel open with a note instead of opening the bag); a second view on hover. Collection rows show every colourway as its own card. Homepage cards DO show prices.
- **Film:** campaign films play muted only while on screen, with a pause button, never autoplaying with reduced motion or Save-Data.
- **Currencies:** display rates set by the owner (USD 1,400, GBP 1,800, EUR 1,500, CAD 1,000, GHS 200 naira); converted prices show as approximate (≈) and checkout charges in naira.
- **Responsive:** checked on 24 pages at 360, 390, 768 and 1024 px with no sideways scrolling; keep it that way.
- **Copy:** short brand lines may be written as placeholders; never invent facts. No free delivery.
- **Photos, full body (owner, 15 Dec 2026):** every location photo shows the person head to feet: portrait frames are 2:3 (the photos' own shape), never cropped to 3:4 or 4:5; banners (Women, Men, collections, About) show a wide 16:9 version whole on larger screens (the full-body photo with its background extended by Cloudinary generative fill, saved as `site/hero/wide-IMG_…`) and the portrait whole on phones, with the page name beneath it. Use only full-body shots, and no photo twice on one page. The choices live in `src/lib/home-media.ts` and the hero slides.

### 2.0.1 neimil.com as the site-wide reference (owner, 13 Dec 2026: overrides anything above or below that conflicts)
The owner chose **neimil.com** as the reference for the whole site (structure and mood only; never its name, logo, photos or words), and decided:
- **Shapes:** rounded like neimil. Cards, inset photos and panels 8px (`--radius-card`); buttons are pills (`.btn`, `.btn-outline`); fields 8px. Photos that run edge to edge stay square. This replaces "square corners, no pill buttons".
- **Colour, a mix:** mostly white and near-black. Dark bands, title tiles and the footer use night (`--color-night`, a deep espresso); emerald is kept for focus, hover and small accents only. Colour comes from the photos and the studio fields behind cut-outs.
- **Type:** see 2.0 (Instrument Sans, since 14 Dec 2026). Collection names get an italic serif accent, **Cormorant light italic** (`.font-accent`), set beside a plain word, for example *Eid Luxe* Collection. Nowhere else.
- **Pages, in this order:** homepage (collection rows with the accent heading, collection photo mosaics with a dark title tile and a dark story tile, edge-to-edge photo pairs, a category row with tabs, a full-width statement band over a photo), a bag drawer that slides in from the right after Add to bag, the collection pages (owner, 15 Dec 2026: each collection opens with a location photo edge to edge, the name centred as *Name* Collection in ivory, then breadcrumbs, Filters and the grid; the Collections page shows one large rounded photo per collection with the name big underneath and the piece count; photos are set in `HOME_MEDIA.collectionPages`), the bag page (owner, 15 Dec 2026: centred breadcrumbs, "Your bag" with the count and Continue shopping, the pieces as Product / Price / Quantity / Total with a bin to remove, a sand panel with the subtotal, an Order note that fills checkout's "Note for us", and Checkout, then the bag's collection row), the product page (built 14 Dec 2026: photos two across on the left in 5:7 that stay in place while the details scroll (owner, 14 Dec 2026), sized to fit the screen, with arrows for further photos and a progress line; one at a time edge to edge on phones; on the right the name, price, size boxes with sold-out sizes crossed corner to corner, colour photo squares, quantity, Add to bag and a "Buy it now" outline pill that goes to checkout, the description, then folding sections with a plus: Details, Fabric & care, Size guide, Delivery (published policy only), Help, Reviews; below: Complete the look and Similar pieces rows, the piece's collection mosaic, and category tiles with big names), Shop all (owner, 16 Dec 2026: the same photo banner as Women and Men, `HOME_MEDIA.banners.shop`), the checkout and order confirmation (owner, 16 Dec 2026: a calm page of their own, `CheckoutShell`, with only the wordmark and the bag in the header and the shop's header, footer and tab bar hidden; checkout has the form on the left (Contact, Delivery, Delivery method, Note for us, Payment, then Pay) and the order on a pale sand panel to the right edge with photo thumbnails and quantity badges, the gift card and promo boxes and the total; confirmation shows a mark, "Thank you!" and the order in outlined boxes, then Need help? and Continue shopping), the wishlist (owner, 16 Dec 2026: like the bag page, centred breadcrumbs, "Wishlist" with the count and Continue shopping, then rows of four cards; empty shows one Continue shopping pill and a New in row), the size guide (owner, 15 Dec 2026: "Size guide" on the product page opens a white panel from the right with only that piece's chart (women's pieces show the women's chart, men's the men's); each chart has a centred title, the header row as a dark band, measurement names in dark boxes and figures in thin outlined boxes, women's in night and men's in chestnut; the Size guide page and the product page's Size guide section use the same chart, `SizeChart`), Contact (owner, 15 Dec 2026: centred "Contact", a form with first name, surname, how to reply (email, phone call, WhatsApp), email, phone and message, then WhatsApp, email, phone and address; messages are saved in `contact_messages` (migration `0017`) and read in Admin → Messages until Resend can email them), About (built 15 Dec 2026: centred title and short text, a location photo edge to edge, vision and mission as heading left and text right, then the core values one at a time with arrows and a 1 / 6 count), Our impact (owner, 16 Dec 2026, laid out like About: centred "Our impact" and the verbatim mission, a full-body photo edge to edge, the four people-and-planet values as rows with the heading left and the text right, then "Made by hand, never twice the same" on a night band), FAQs (owner, 16 Dec 2026; neimil has no FAQ page, so its Contact and product-page patterns are used: centred "FAQs" and a short line, each group as a row with its name left and folding questions with a plus right, then a "Still have a question?" sand panel with Contact us and WhatsApp), Shipping & returns (owner, 16 Dec 2026, like neimil's policy pages: centred title, a short line and Delivery / Returns outline pills, then one reading column with thin lines between the two policies and short bold subheadings; the published policy text and fees only), Privacy and Terms (owner, 16 Dec 2026, the same reading layout, `LegalPage`: centred title and last-updated date, a contents list, then numbered sections with thin lines between them), Gift cards (owner, 16 Dec 2026; neimil has no gift card page: centred title and line, a night card tile with the ivory wordmark beside a sand "Check a balance" panel, then Using your card and Buying a gift card as rows with the heading left and the text right), the Size guide page (owner, 16 Dec 2026: centred title and line with Women / Men outline pills, then the charts), the Lookbook (owner, 16 Dec 2026: centred "Lookbook", the looks on white with thin lines between them, rounded 2:3 photos and round number tags), category pages (owner, 16 Dec 2026: the same full-body photo banner as Women and Men, one per category in `HOME_MEDIA.categoryBanners`, the Shop all photo when a category has none), the page-not-found and offline pages (owner, 16 Dec 2026, after neimil's 404: a centred heading, one line and one outline pill), the account (owner, 16 Dec 2026: centred breadcrumbs, "Hello, Name" and since when, outline pills to Orders, Saved pieces, Addresses and Your details, then each as a row with the heading and count left and the content right (the latest order's progress, every order, four saved cards, rounded address cards, the details form), and a night "Made to order, made for you" panel with WhatsApp; the sign-in pages share the same centred title), the Journal (owner, 15 Dec 2026: the Journal is the collections' stories, so every shown collection is a story and a new collection becomes a new story; no separate blog posts. "Journal" on the left, then three tall rounded 2:3 photos to a row with "The story of *Name*" centred beneath; a story opens with centred breadcrumbs, the title big and centred, the full-body photo whole, the collection's story (Admin → Collections → The story, migration `0018`; the short description stands in until it is written), the collection's pieces and a "Back to journal" outline pill) and the footer (newsletter left, link columns right, on night).

### 2.1 The brand name (updated by the owner, November 2026)
- The brand name is **not** set in batik print anywhere, and there is **no giant name in the hero**. No batik print is used as decoration.
- Logo files come from the owner's **Ebonímode Brand System** (Figma plugin, 30 Nov 2026), exported as vectors in `assets/brand/`: Primary, Primary Reversed, Mono Ink, Mono Ivory, Mark, Wordmark, Wordmark Reversed. Use these; never redraw or recolour them.
- The header shows the brand-system **wordmark in a very bold weight** (`src/assets/brand/ebonimode-wordmark-bold.svg`: the official wordmark with a heavier line), centred, in ink, with accessible text.
- The footer (emerald) uses the full logo in **Mono Ivory**, as the brand system specifies for emerald backgrounds. The strata **Mark** is the favicon, home-screen icon and admin badge.
- Do not invent colour-story names such as "Indigo" or "Leaf". Use the real collections and piece names.

### 2.2 Colour tokens (define once as CSS variables and Tailwind theme, never hardcode hex in components)
- Paper ivory `#FAF6EF`, sand `#EFE6D8`, ink `#1A1718`.
- Emerald `#0B6B4F` (primary), deep emerald `#064734`, burnt orange `#C2571A` (accent), antique gold `#B8923A` (hairlines only).
- Colour-story palette from the logo and fabrics: forest `#1D3714`, sage `#648B53`, aubergine `#591D2E`, crimson `#8E161F`, vermilion `#C23302`, tangerine `#EE8720`, marigold `#F2C21B`, chestnut `#782503`, indigo `#243B8F`, cobalt `#2F6FD0`, blush `#E9808F`.
- Each collection has an admin-set `theme_hex`. Check WCAG AA contrast for any text on colour.

### 2.3 Typography (changed by the owner, November 2026: bigger and bolder)
- Display: **Bricolage Grotesque**, weight 800, tight tracking (big headlines). Editorial: **Instrument Serif Italic** (decks, quotes, captions). UI and body: **Instrument Sans** (labels are 13px uppercase, weight 700, 0.14em tracking; body is 17px, weight 450).
- ~~Nothing smaller than 14px~~ (replaced 14 Dec 2026 by neimil's sizes, see 2.0; nothing smaller than 12px).
- ~~Square corners, no pill buttons~~ (replaced by 2.0.1: 8px corners and pill buttons). 1px rules, no card shadows. Generous white space.

### 2.4 Hero: modern, chic slideshow (the centrepiece)
A full-width, landscape hero (about 1440 x 760 on desktop) with 4 to 5 slides. Each slide is composed like this:
- A flat **colour field** background (ivory, sand, marigold, tangerine, etc.) and nothing else behind the model.
- Left, vertically centred: a small label with the slide's real collection name (or "Women"/"Men"; never invented numbering), then the slide's tagline as a large display headline, then a short rule.
- Right: a large **transparent cut-out model** with a soft ground shadow.
- Bottom-left: **exactly two buttons: "Shop Women" and "Shop Men"** (same on every slide), with the progress lines above them.
- Bottom-right: "Worn here" with the name of the piece in Instrument Serif italic, as an underlined link to that product (on phones it sits under the headline). Open on a colour field; at most one neutral slide.
- On phones the copy sits at the top and the model is centred beneath it.

**Transition (neat and calm):**
- Autoplay about 6.5s per slide; transition 1.1s with `cubic-bezier(0.22, 1, 0.36, 1)`.
- The colour field crossfades; the outgoing model slides 40px left and fades out while the incoming model slides in 40px from the right and fades up; headline lines stagger in (80ms apart).
- Tiny thin progress lines with the numerals "01 / 05" (non-CTA indicators). Click to jump; swipe on touch; left and right arrow keys; pause on hover and focus; pause when the tab is hidden.
- `prefers-reduced-motion`: no autoplay, simple crossfade only, no drift.
- Performance: the first slide's model is a preloaded high-priority image (it is the LCP element); the other slides lazy-load; animate only `transform` and `opacity`; no layout shift.
- **Only two marketing call-to-action buttons exist on the whole homepage, both in the hero.** Everything else is an underlined text link or a clickable image. Functional controls (size chips, quick add, newsletter submit) are small and understated.

### 2.5 Homepage sections, in order (restructured by the owner, November 2026)
1. Thin announcement bar: the made-to-order note for women's sizes and "Pay in installments"; right side: Track order, Help. **There is no free delivery: never promise it anywhere.**
2. Header: left Women, Men, Collections; centre the bold handwritten wordmark; right Search, Account, Wishlist, Bag (0), currency switcher. Hides on scroll down, returns on scroll up. Mega-menu with colour swatches and a featured image.
3. Hero slideshow (2.4).
4. **Departments:** two large photo tiles, Women and Men, each with one line of copy and an underlined link.
5. **New in / Best of Ebonímode:** product grid (4 columns desktop). Each card: image, wishlist heart, name with colour in capitals where a style has colours, price, colour swatches linking to sibling colourways, and size chips with quick add.
6. **Collections:** one tall colour tile per real collection (Chronicles of Africa: Eko, Eid Luxe) with a cut-out model.
7. **Shop the Look:** a campaign photo with tappable hotspots opening a mini product card.
8. **Our story:** the verbatim brand story beside a photo, three craft notes from the product descriptions, links to Our Impact and Artisans.
9. **Trust row:** confirmed facts only, each with one line (sizes and made-to-order, made by hand, delivery across Nigeria and by DHL abroad, secure payment). Add easy returns only once the returns policy exists.
10. **Reviews** and **Journal:** shown only when real reviews or posts exist. No placeholders.
11. Newsletter with one underlined email field and a consent line.
12. Colour-band divider, then the footer: a small logo straight on the green (no card behind it), Shop, Explore, Policies, social links, payment methods.

### 2.6 Motion (subtle and expensive-feeling)
Motion tokens: 150ms micro, 250ms UI, 400ms page and sections, 700 to 1100ms hero. Entrance easing `cubic-bezier(0.22, 1, 0.36, 1)`. Soft route crossfade with a 12 to 16px upward slide (View Transitions API with a fallback), header persistent. Product card image morphs into the product page gallery. Scroll reveals (fade up 24px, 60ms stagger, once). Cart badge bump and fly-to-cart. Skeletons shimmer in the logo's strata colours. Only `transform` and `opacity`, lazy-loaded animation code, honour reduced motion, never hurt LCP, CLS or INP.

## 3. Pages and navigation
Home, Women, Men, Collections, Collection, Shop All, Category, Product, Search, Lookbook (Shop the Look), Cart, Checkout, Order Confirmation, Account (orders, wishlist, addresses), About, Our Impact, Artisans, Journal (blog), Reviews, Contact, FAQs, Size Guide (separate women's and men's tables, admin-editable), Shipping & Returns, Privacy and Terms, Gift Cards, 404.
Navigation rules: any category within 2 taps; plain labels; breadcrumbs; sticky filter bar with live counts, active chips and "clear all", scroll position preserved on return; mobile bottom tab bar (Home, Shop, Search, Wishlist, Bag); search with suggestions, recent searches and typo tolerance.

## 4. Shop and product experience
- Product page: gallery with zoom, optional short video, colour and size variants with per-variant stock, size guide link, "model is wearing size X" note, delivery estimate, Add to Bag as the single primary button, wishlist, WhatsApp order button (pre-filled), Craft & Care accordion (fabric, artisan, care, sustainability), reviews with photo upload (admin-moderated), "Complete the look", "You may also like".
- Colourways: each colour of a style is its own card sharing a `colourway_group_id`; browse by colour is a first-class path ("Shop by colour").
- Filters: department, colour, size, price, category, availability, modest attributes (sleeve and hem length). Sorting and pagination.
- Fit finder: height, usual size and fit preference recommend a size using the admin size guides.
- Accounts, guest checkout, wishlist (guest local storage merged on login), gift cards, gift message and wrap option.
- Sold-out sizes disable Add to Bag; low stock shows "Only X left"; "Notify me when back in stock".

## 5. Virtual try-on (Genlook)
Use Genlook's standalone Virtual Try-On API and `@genlook/api` TypeScript SDK; read their docs and example repo (`github.com/genlookLabs/virtual-try-on-api-example`) before coding and ask me if anything is unclear. Server-only API key behind Next.js route handlers with validation and rate limiting; a lazy-loaded TryOnButton and modal on product pages (photo tips, loading state, result with Add to Bag, privacy note, graceful failure); per-product toggle and a site-wide kill switch; analytics events. No try-on code in the initial bundle. See `GENLOOK_INTEGRATION.md`.

## 6. Payments
- Providers behind a `PaymentProvider` interface: Paystack (cards, bank transfer, USSD) first, Flutterwave optional (adapter written for v3; implement v4 from current docs if my account needs it), and a Nigerian installment provider (CredPal, Easybuy or similar; adapter is a template, implement from their merchant docs and ask me if unclear).
- Installments only for NGN orders in Nigeria within admin-set limits, enforced server-side; teaser on product and cart pages.
- Use the existing Edge Functions: `payment-initiate`, `payment-webhook`, `payment-verify`, and the SQL function `finalize_order_payment`. Prices come from the database, never the browser. Orders become paid only after server-side, idempotent verification. Mismatches and oversells are flagged `needs_attention`, never hidden.
- Still to build: the `create-order` function (reprices the cart from the database, validates promo and gift card, creates a pending order, handles fully gift-card-covered orders), checkout UI, confirmation page that polls `payment-verify`, and emails.

### Currencies (display vs charge)
**Launch currencies: NGN, USD, GBP, EUR, CAD, GHS.**
- **Display currency** is what the visitor sees (converted from the NGN price). **Charge currency** is what we can really collect. They are tracked separately in the `currencies` table (migration `0005_currencies.sql`): rate per NGN, symbol, decimals, rounding step, `display_enabled`, `charge_enabled`, and an ordered `charge_providers` list (the first provider is the default at checkout). Only NGN is on at first; no rate is invented (placeholder 1, disabled) until the admin enters a real rate and confirms the provider.
- **Provider routing (confirm in each dashboard):**
  - NGN: Paystack first (cards, bank transfer, USSD), Flutterwave as backup; installments are NGN and Nigeria only.
  - USD: Paystack or Flutterwave. Paystack ties currencies to the country the business is registered in; a Nigerian account can accept NGN and USD, USD needs to be enabled, and USD payouts need a domiciliary account.
  - GBP, EUR, CAD: Flutterwave only (a Nigerian Paystack account cannot charge these).
  - GHS: Flutterwave; Paystack only if the business is registered in Ghana.
  - Checkout picks the provider automatically from the chosen currency and never offers a provider that cannot charge it.
- **Never display one currency and charge another without saying so.** If a visitor browses in a currency we cannot charge, show prices as approximate and charge in USD with a clear line at checkout ("You will be charged $X, about £Y").
- **Default currency by country:** NG gives NGN, GB gives GBP, CA gives CAD, GH gives GHS, US gives USD, euro-area countries give EUR, everywhere else gives USD. The visitor can always change it with an obvious switcher that remembers the choice. Format with `Intl.NumberFormat`.
- Checkout: the server locks the order to a currency and rate (`snapshot_order_currency`), computes the exact amount once (`set_order_amount_due`, stored as `amount_due_minor`), and `payment-initiate` refuses a provider that is not enabled for that currency. Settlement compares the provider's paid amount and currency to that stored amount.
- Storefront: round to the currency's step; price filters and sorting work in the active currency; the cart, checkout and emails show the charged currency; shipping rates show in the active currency.
- Admin: a Currencies page to set rates and rounding, switch display and charge per currency, reorder providers, and see when each rate was last updated, with a warning if older than 7 days. Optional scheduled rate refresh with manual override. More currencies can be added later by inserting a row.

## 7. Admin dashboard (non-technical friendly, admin role only)
Plain labels, big buttons, one obvious next action per screen, confirmation dialogs. Colours calm: ivory, white, emerald, with status chips (green paid, gold pending, blue shipped, orange needs attention, red sold out).
- Overview: sales today, orders to fulfil, low or sold-out variants, orders needing attention, sales chart, recent orders, quick actions.
- Products (variants, Cloudinary multi-image and video upload with drag reorder, colourway grouping, modest attributes, try-on toggle), collections (theme colour, banner image and video), categories, sizes, colours, size guides, artisans, lookbooks with a click-to-place hotspot tool.
- **Inventory system** (see migration `0003_inventory.sql`): stock overview with filters and inline edits; a full movement ledger per variant (who, why, when); adjustments with required reasons through the `admin_adjust_stock` and `admin_set_stock` functions; CSV import and export with a dry-run preview; reorder levels and low-stock alerts; suppliers and purchase orders with partial or full receiving (`receive_purchase_order_item`); mobile stocktake mode with optional camera barcode scan; reports (valuation, sell-through, slow movers). Cost prices and supplier data are admin-only.
- Currencies (rates, rounding, display and charge switches per provider), orders (statuses, tracking numbers, printable invoice, "needs attention" filter), customers, promo codes and sales, gift cards, review moderation, blog, shipping zones and rates, homepage hero slides (image upload, colour field, tagline, colour-story name), site content, settings.

## 8. Integrations and marketing
Delivery rates by location (shown in the active currency); emails with Resend (order confirmation and receipt, shipped with tracking, delivered, abandoned cart, welcome, gift card, back-in-stock, admin alerts); newsletter and journal; WhatsApp chat and order button; Instagram and TikTok; GA4 and Meta Pixel with e-commerce events behind a cookie consent banner.

## 9. Tech stack
- Next.js (App Router) + TypeScript (strict) + Tailwind CSS. Server rendering for SEO. Installable PWA with an offline fallback page.
- Supabase: Postgres, Auth (email and Google), RLS on every table, Edge Functions. Apply migrations in order: `0001_ebonimode_schema.sql`, `0002_payments.sql`, `0003_inventory.sql`, `0004_looks.sql`, `0005_currencies.sql`, then `0006` to `0018` (hero slides, hardening, hero copy, product details, hero slide piece, collection film, stock counts, admin customers, email log, gift cards, hero photos, contact messages, collection story).
- **Cloudinary** for all images and video: the Upload Widget (via `next-cloudinary`) in the admin using an unsigned, narrowly restricted upload preset (or signed uploads for stricter control), store `public_id` in the database, deliver with `f_auto,q_auto` and responsive widths. API secret stays server-side.
- Resend, Genlook, Paystack and the installment provider. All secrets in environment variables; keep `.env.example` current.

## 10. Quality gates (a phase is not done until these pass)
- Responsive: mobile-first, checked at 360, 390, 768, 1024, 1280 and 1536px; no horizontal scroll; 44px tap targets; sticky Add to Bag on mobile product pages; swipeable carousels.
- Performance: Lighthouse mobile 90+; LCP under 2.5s, CLS under 0.1, INP under 200ms; Save-Data respected; built for slow Nigerian mobile networks.
- SEO: unique titles and descriptions, clean slugs, canonicals, Open Graph, JSON-LD (Organization, Product with AggregateRating, BreadcrumbList, BlogPosting, FAQPage), sitemap and robots, alt text, one H1 per page, admin-editable SEO fields.
- Accessibility: WCAG 2.2 AA, keyboard navigation, focus states, reduced motion, screen-reader labels.
- Tests: unit tests for pricing, stock and payment logic; Playwright end-to-end tests for browse, filter, quick add, guest checkout with a test payment, confirmation, back-in-stock signup, and admin adding a product and adjusting stock; axe accessibility checks.
- Security: RLS tested per role, no secrets client-side, rate limiting on public endpoints, webhook signatures verified, server-side validation. Error tracking and uptime monitoring before launch.

## 11. Build phases (stop and report after each)
0. Setup: project, tokens, fonts, layout shell, header with the logo wordmark, footer with the logo, `.env.example`, README.
1. Database and auth: apply migrations, seed about 24 products (half women, half men, a few unisex) in several colourways across 3 to 4 collections with theme colours, size guides, one sample lookbook.
2. Hero slideshow and homepage (sections 2.4 and 2.5) with sample content, then the motion system (2.6).
3. Storefront browsing: Women, Men, Collections, categories, filters, search, quick add, colour browsing.
4. Product page: variants, gallery, reviews, recommendations, fit finder, Shop the Look, Genlook try-on.
5. Cart, accounts, wishlist, currency switcher.
6. Checkout and payments: `create-order` (including currency lock), Paystack, Flutterwave for extra currencies, installment adapter, confirmation, emails.
7. Admin: dashboard, products, collections, hero slides, orders, then the full inventory module.
8. Content pages: About, Our Impact, Artisans, Journal, Size Guide, policies, FAQs, Contact.
9. Polish and launch: analytics, WhatsApp, SEO, PWA, performance and accessibility audit, Playwright suite, security review, error tracking. Give me a before/after scorecard and a list of anything still imperfect.

## 12. Never
No batik-print brand name, no giant name in the hero, no print behind the hero model, no invented colour-story names. No more than two marketing buttons on the homepage. No card shadows (pill buttons are allowed since 2.0.1), no generic template feel. No invented statistics or product claims. No free-delivery offers (the owner does not offer free delivery). Never expose service-role or payment secrets to the client. Never disable RLS to make something work. Never mark an order paid from the browser.


## Next.js version note
See AGENTS.md: this is Next.js 16; read `node_modules/next/dist/docs/` before using framework APIs.
