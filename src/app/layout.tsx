import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Cormorant, Instrument_Sans } from "next/font/google";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { ChatWithUs } from "@/components/layout/ChatWithUs";
import { RevealObserver } from "@/components/motion/RevealObserver";
import { ScrollMotion } from "@/components/motion/ScrollMotion";
import { getSiteContact } from "@/lib/data/settings";
import { WishlistSync } from "@/components/account/WishlistSync";
import { Analytics } from "@/components/analytics/Analytics";
import { ServiceWorker } from "@/components/layout/ServiceWorker";
import { CurrencyProvider } from "@/lib/currency";
import { getDisplayCurrencies, getExplorePages, getMenuData } from "@/lib/data/home";
import { BRAND_NAME, BRAND_STORY, siteUrl } from "@/lib/site";
import "./globals.css";
import { BagDrawer } from "@/components/shop/BagDrawer";
import { QuickAddDrawer } from "@/components/shop/QuickAddDrawer";

/**
 * Type, after neimil.com (owner, 14 Dec 2026): Instrument Sans for everything (headings, text,
 * buttons) and Cormorant italic for collection names. Both are the exact faces neimil uses.
 * Only the basic Latin files are preloaded; letters like ọ and ẹ (latin-ext) still load on
 * demand through unicode-range.
 */
const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  style: ["normal", "italic"],
  variable: "--font-instrument",
  display: "swap",
});

/** Collection names only: Cormorant light italic beside a plain word. Below the fold, so not preloaded. */
const cormorant = Cormorant({
  weight: ["300", "400"],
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
    <html lang="en-NG" data-scroll-behavior="smooth" className={`${instrumentSans.variable} ${cormorant.variable}`}>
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
            <QuickAddDrawer />
            <ChatWithUs href={contact.whatsappHref} />
          </Suspense>
        </div>
        {/* Site-wide motion: fade-ins on scroll and the drifting, settling photos. */}
        <Suspense fallback={null}>
          <RevealObserver />
          <ScrollMotion />
        </Suspense>
        <WishlistSync />
        <Analytics />
        <ServiceWorker />
        </CurrencyProvider>
      </body>
    </html>
  );
}
