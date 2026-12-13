import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cormorant_Garamond, Jost, Marcellus } from "next/font/google";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ChatWithUs } from "@/components/layout/ChatWithUs";
import { getSiteContact } from "@/lib/data/settings";
import { WishlistSync } from "@/components/account/WishlistSync";
import { Analytics } from "@/components/analytics/Analytics";
import { ServiceWorker } from "@/components/layout/ServiceWorker";
import { CurrencyProvider } from "@/lib/currency";
import { getDisplayCurrencies, getExplorePages, getMenuData } from "@/lib/data/home";
import { BRAND_NAME, BRAND_STORY, siteUrl } from "@/lib/site";
import "./globals.css";
import { BagDrawer } from "@/components/shop/BagDrawer";

/** Text and UI: Jost, a clean geometric sans. */
// Only the basic Latin files are preloaded; letters like ọ and ẹ (latin-ext) still load on
// demand through unicode-range, so the first paint waits for half as many font files.
const jost = Jost({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-jost",
  display: "swap",
});

/** Headings: Marcellus, a soft, flared classical face that reads feminine in spaced capitals. */
const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-marcellus",
  display: "swap",
});

/** Collection names only: an italic serif accent beside a plain word (owner, 13 Dec 2026). Below the fold, so not preloaded. */
const cormorant = Cormorant_Garamond({
  weight: "400",
  style: "italic",
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${BRAND_NAME} | Afrocentric modest fashion for women and men`,
    template: `%s | ${BRAND_NAME}`,
  },
  description: BRAND_STORY,
  applicationName: BRAND_NAME,
  openGraph: {
    type: "website",
    siteName: BRAND_NAME,
    locale: "en_NG",
    description: BRAND_STORY,
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#FFFFFF",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [menu, currencies, explore, contact] = await Promise.all([getMenuData(), getDisplayCurrencies(), getExplorePages(), getSiteContact()]);
  return (
    <html lang="en-NG" className={`${jost.variable} ${marcellus.variable} ${cormorant.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="label sr-only z-50 bg-ink px-4 py-3 text-ivory focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <CurrencyProvider currencies={currencies}>
        {/* .shop-chrome is hidden on admin pages (see .admin-shell in globals.css). */}
        <div className="shop-chrome contents">
          <SiteHeader menu={menu} explore={explore} contact={contact} />
        </div>
        <main id="main" className="flex-1">
          {children}
        </main>
        <div className="shop-chrome contents">
          <SiteFooter explore={explore} contact={contact} />
          {/* The tab bar highlights the current page, so it reads the address: keep it in its own boundary. */}
          <Suspense fallback={null}>
            <MobileTabBar />
            <BagDrawer />
            <ChatWithUs href={contact.whatsappHref} />
          </Suspense>
        </div>
        <WishlistSync />
        <Analytics />
        <ServiceWorker />
        </CurrencyProvider>
      </body>
    </html>
  );
}
