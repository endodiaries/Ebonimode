import "server-only";
import { createHash } from "node:crypto";

/**
 * Server-side Cloudinary helpers. The API secret is read here only and never sent to the
 * browser: the browser gets a one-off signature and uploads the file straight to Cloudinary.
 */
const cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "";
const apiKey = process.env.CLOUDINARY_API_KEY ?? "";
const apiSecret = process.env.CLOUDINARY_API_SECRET ?? "";

export const cloudinaryServerReady = Boolean(cloudName && apiKey && apiSecret);

/** Cloudinary signature: sorted key=value pairs joined with &, plus the secret, SHA-1. */
function sign(params: Record<string, string | number>): string {
  const base = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(base + apiSecret).digest("hex");
}

export type UploadTicket = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  publicId: string;
  resourceType: "image" | "video";
};

/** A one-off, signed permission to upload one image (or video) into `folder` as `publicId`. */
export function uploadTicket(folder: string, publicId: string, resourceType: "image" | "video" = "image"): UploadTicket {
  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, public_id: publicId, timestamp };
  return { cloudName, apiKey, timestamp, signature: sign(params), folder, publicId, resourceType };
}

/**
 * Makes a background-free, trimmed copy of an uploaded photo and stores it in `folder`
 * (site/product-cutouts/ by default, like every other product photo on the site). Cloudinary's background
 * removal runs on first request and answers 423 while it works, so we wait for it first.
 * Returns the new public id, or null if removal did not finish in time.
 */
export async function makeCutout(sourcePublicId: string, targetName: string, folder = "site/product-cutouts"): Promise<string | null> {
  const derived = `https://res.cloudinary.com/${cloudName}/image/upload/e_background_removal/e_trim/f_png/${sourcePublicId}`;
  let ready = false;
  for (let i = 0; i < 24; i++) {
    const res = await fetch(derived, { method: "HEAD", cache: "no-store" });
    if (res.ok) {
      ready = true;
      break;
    }
    if (res.status !== 423) return null;
    await new Promise((r) => setTimeout(r, 2500));
  }
  if (!ready) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const params = { folder, overwrite: "true", public_id: targetName, timestamp };
  const form = new FormData();
  form.set("file", derived); // Cloudinary fetches the cut-out itself
  form.set("api_key", apiKey);
  form.set("timestamp", String(timestamp));
  form.set("folder", folder);
  form.set("public_id", targetName);
  form.set("overwrite", "true");
  form.set("signature", sign(params));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, { method: "POST", body: form, cache: "no-store" });
  if (!res.ok) return null;
  const json = (await res.json()) as { public_id?: string };
  return json.public_id ?? null;
}
