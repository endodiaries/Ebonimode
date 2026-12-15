"use server";

import { revalidatePath } from "next/cache";
import { adminDb, isUuid } from "@/lib/admin/server";

/** Marks a Contact page message as answered (or back to new). */
export async function setMessageHandled(id: string, handled: boolean): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("contact_messages").update({ handled }).eq("id", id);
  revalidatePath("/admin", "layout");
}

export async function deleteMessage(id: string): Promise<void> {
  if (!isUuid(id)) return;
  const db = await adminDb();
  await db.from("contact_messages").delete().eq("id", id);
  revalidatePath("/admin", "layout");
}
