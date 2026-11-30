import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Jost, Marcellus, Pinyon_Script } from "next/font/google";
import { MobileTabBar } from "@/components/layout/MobileTabBar";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { WishlistSync } from "@/components/account/WishlistSync";
import { CurrencyProvider } from "@/lib/currency";
import { getDisplayCurrencies, getExplorePages, getMenuData } from "@/lib/data/home";
import { BRAND_NAME, BRAND_STORY, siteUrl } from "@/lib/site";
import "./globals.css";

/** Text and UI: Jost, a clean geometric sans. */
const jost = Jost({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-jost",
  display: "swap",
});

/** Headings: Marcellus, a soft, flared classical face that reads feminine in spaced capitals. */
const marcellus = Marcellus({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-marcellus",
  display: "swap",
});

/** Calligraphy accents only (one word over spaced capitals, sign-offs): Pinyon Script, a formal copperplate. Chosen by the owner, 30 Nov 2026. */
const pinyon = Pinyon_Script({
  weight: "400",
  subsets: ["latin", "latin-ext"],
  variable: "--font-pinyon",
  display: "swap",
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
  const [menu, currencies, explore] = await Promise.all([getMenuData(), getDisplayCurrencies(), getExplorePages()]);
  return (
    <html lang="en-NG" className={`${jost.variable} ${marcellus.variable} ${pinyon.variable}`}>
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
          <SiteHeader menu={menu} explore={explore} />
        </div>
        <main id="main" className="flex-1">
          {children}
        </main>
        <div className="shop-chrome contents">
          <SiteFooter explore={explore} />
          {/* The tab bar highlights the current page, so it reads the address: keep it in its own boundary. */}
          <Suspense fallback={null}>
            <MobileTabBar />
          </Suspense>
        </div>
        <WishlistSync />
        </CurrencyProvider>
      </body>
    </html>
  );
}
