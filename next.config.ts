import type { NextConfig } from "next";

/**
 * Content Security Policy: where the browser may load code, images, video and data from.
 * Scripts allow 'unsafe-inline' because pages are prerendered (per-request nonces would make every
 * page dynamic); everything else is limited to this site and the services it really uses:
 * Supabase (data, sign-in), Cloudinary (images, video, admin uploads), Paystack (payment page),
 * and GA4 and the Meta Pixel (only loaded after the visitor agrees to analytics).
 */
const dev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com https://connect.facebook.net`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com https://*.google-analytics.com https://*.googletagmanager.com https://www.facebook.com",
  "media-src 'self' blob: https://res.cloudinary.com",
  "font-src 'self'",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.cloudinary.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://connect.facebook.net${dev ? " ws:" : ""}`,
  "frame-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  // Without JavaScript, checkout and Google sign-in post here and are redirected onwards.
  "form-action 'self' https://checkout.paystack.com https://*.supabase.co https://accounts.google.com",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Security headers (Next.js PWA guide): no MIME sniffing, no framing (clickjacking), a careful
  // referrer, HTTPS remembered, and powerful browser features off except the camera on this site
  // (stocktake barcode scanning).
  // Search is a band under the header now (owner, 14 Dec 2026); old links to the page go to the shop.
  async redirects() {
    return [{ source: "/search", destination: "/shop", permanent: false }];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(self), usb=(), interest-cohort=()" },
        ],
      },
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [60, 75],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
};

export default nextConfig;
