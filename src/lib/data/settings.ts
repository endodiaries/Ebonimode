import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { resolveContact, type SavedContact, type SiteContact } from "@/lib/contact";
import { createPublicClient } from "@/lib/supabase/public";

/** The raw saved contact fields (for the admin form). */
export async function getSavedContact(): Promise<SavedContact | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  try {
    const { data } = await createPublicClient().from("site_settings").select("value").eq("key", "contact").maybeSingle();
    return (data?.value as SavedContact | undefined) ?? null;
  } catch {
    return null;
  }
}

/** The shop's contact details, with the original values filling any gap. */
export async function getSiteContact(): Promise<SiteContact> {
  return resolveContact(await getSavedContact());
}
