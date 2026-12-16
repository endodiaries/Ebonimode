import type { Metadata } from "next";
import { Suspense } from "react";
import type { AddressRow } from "@/components/account/AccountForms";
import { AccountView, type Order } from "@/components/account/AccountView";
import { isAdmin, requireUser } from "@/lib/auth";
import { whatsappWith } from "@/lib/contact";
import { getCatalogueCards } from "@/lib/data/home";
import { getSiteContact } from "@/lib/data/settings";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./actions";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return (
    // The session is request-time data, so the whole account streams in behind this boundary.
    <Suspense fallback={<AccountSkeleton />}>
      <Account />
    </Suspense>
  );
}

/** Shaped like the page it stands in for: the centred greeting, then the first row. */
function AccountSkeleton() {
  return (
    <div aria-hidden="true" className="gutter pt-10 pb-20 md:pt-16">
      <div className="mx-auto flex max-w-[90rem] flex-col items-center">
        <div className="h-4 w-32 animate-pulse rounded-card bg-sand" />
        <div className="mt-10 h-12 w-72 max-w-full animate-pulse rounded-card bg-sand" />
        <div className="mt-8 h-11 w-[28rem] max-w-full animate-pulse rounded-full bg-sand" />
        <div className="mt-16 h-80 w-full animate-pulse rounded-card bg-sand" />
      </div>
    </div>
  );
}

async function Account() {
  const user = await requireUser("/account");
  const db = await createClient();
  const [admin, auth, profile, orders, saved, addresses, catalogue, contact] =
    await Promise.all([
      isAdmin(),
      db.auth.getUser(),
      db
        .from("profiles")
        .select("full_name,phone")
        .eq("id", user.id)
        .maybeSingle(),
      // Row-level security returns only this shopper's orders. Unpaid attempts are left out.
      db
        .from("orders")
        .select(
          "id,order_number,status,total_ngn,shipping_ngn,created_at,tracking_number,shipping_rate_name,shipping_address,order_items(product_name,colour,size,quantity,unit_price_ngn,image_public_id)",
        )
        .neq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(30),
      db
        .from("wishlists")
        .select("product_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
      db
        .from("addresses")
        .select(
          "id,label,full_name,phone,line1,line2,city,state,country,postal_code,is_default",
        )
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false }),
      getCatalogueCards(),
      getSiteContact(),
    ]);

  const fullName = profile.data?.full_name ?? user.fullName ?? "";
  const byId = new Map(catalogue.map((p) => [p.id, p]));
  return (
    <AccountView
      fullName={fullName}
      phone={profile.data?.phone ?? ""}
      email={user.email}
      since={auth.data.user?.created_at ?? null}
      orders={(orders.data ?? []) as unknown as Order[]}
      saved={(saved.data ?? [])
        .map((r) => byId.get(r.product_id as string))
        .filter((p) => p !== undefined)}
      addresses={(addresses.data ?? []) as AddressRow[]}
      admin={admin}
      whatsappHref={whatsappWith(
        contact,
        `Hello Ebonímode, this is ${fullName || "a customer"}. I would like some help with`,
      )}
      signOut={signOut}
    />
  );
}
