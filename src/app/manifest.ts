import type { MetadataRoute } from "next";
import { BRAND_NAME, BRAND_STORY } from "@/lib/site";

/** The installable-app manifest, from the logo kit (icons in /public). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    description: BRAND_STORY,
    start_url: "/",
    display: "standalone",
    background_color: "#FAF6EF",
    theme_color: "#0B6B4F",
    icons: [
      { src: "/android-chrome-192.png", sizes: "192x192", type: "image/png" },
      { src: "/android-chrome-512.png", sizes: "512x512", type: "image/png" },
      { src: "/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
