"use client";

import Link from "next/link";
import Script from "next/script";
import { useSyncExternalStore } from "react";
import { GA_ID, PIXEL_ID, analyticsConfigured, readConsent, setConsent, subscribeConsent, type Consent } from "@/lib/analytics";

const serverConsent = (): Consent => "denied"; // nothing loads or shows during server rendering

function useConsent(): Consent {
  return useSyncExternalStore(subscribeConsent, readConsent, serverConsent);
}

/**
 * The cookie banner and, once the visitor agrees, GA4 and the Meta Pixel. Renders nothing
 * at all until an analytics ID is configured.
 */
export function Analytics() {
  const consent = useConsent();
  if (!analyticsConfigured) return null;
  return (
    <>
      {consent === null && (
        <section
          aria-label="Cookies"
          className="pb-safe fixed inset-x-0 bottom-[var(--tabbar-h)] z-50 border-t border-ink/15 bg-ivory md:bottom-0"
        >
          <div className="gutter mx-auto flex max-w-[90rem] flex-col gap-4 py-4 md:flex-row md:items-center md:justify-between">
            <p className="max-w-2xl text-base">
              We would like to use analytics cookies to see which pieces you love and improve the shop. They are only set if you say yes.{" "}
              <Link href="/privacy" className="text-link">
                Privacy policy
              </Link>
            </p>
            <div className="flex shrink-0 gap-3">
              <button type="button" className="btn btn-outline h-11 min-h-0" onClick={() => setConsent("denied")}>
                No, thanks
              </button>
              <button type="button" className="btn h-11 min-h-0" onClick={() => setConsent("granted")}>
                Accept
              </button>
            </div>
          </div>
        </section>
      )}
      {consent === "granted" && GA_ID && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(GA_ID)});`}
          </Script>
        </>
      )}
      {consent === "granted" && PIXEL_ID && (
        <Script id="meta-pixel" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init',${JSON.stringify(PIXEL_ID)});fbq('track','PageView');`}
        </Script>
      )}
    </>
  );
}

/** "Cookie settings" in the footer: shows the banner again so the visitor can change their mind. */
export function CookieSettings({ className = "" }: { className?: string }) {
  const consent = useConsent();
  if (!analyticsConfigured) return null;
  return (
    <button type="button" className={`cursor-pointer ${className}`} onClick={() => setConsent(null)} aria-label={`Cookie settings (currently ${consent === "granted" ? "accepted" : "declined"})`}>
      Cookie settings
    </button>
  );
}

/** Fires one analytics event when shown (product pages, checkout, confirmation). */
export { TrackOnView } from "./TrackOnView";
