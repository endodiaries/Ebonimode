import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { signOut } from "@/app/account/actions";
import { AdminNav } from "@/components/admin/AdminNav";
import mark from "@/assets/brand/ebonimode-mark.svg";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/**
 * The admin area has its own calm chrome: the shop's header, footer and phone tab bar are hidden
 * (see .admin-shell in globals.css), with a slim bar on top and the sections in a sidebar.
 * Anyone who is not an admin gets a 404, so it is not advertised.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-shell min-h-dvh bg-[color-mix(in_srgb,var(--color-sand)_35%,white)]">
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  const user = await requireAdmin();
  return (
    <>
      <header className="sticky top-0 z-40 border-b border-ink/10 bg-white">
        <div className="mx-auto flex h-14 max-w-[100rem] items-center justify-between gap-4 px-4 md:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <Image src={mark} alt="" width={26} unoptimized className="h-auto w-[1.625rem]" />
            <span className="font-display text-[1rem] tracking-[0.16em]">Ebonímode</span>
            <span className="admin-eyebrow">Admin</span>
          </Link>
          <div className="flex items-center gap-1 text-[0.875rem]">
            <Link href="/" className="flex h-11 items-center px-3 whitespace-nowrap hover:text-emerald-deep">
              <span className="sm:hidden">Shop</span>
              <span className="hidden sm:inline">View the shop</span>
              <span aria-hidden="true">&nbsp;↗</span>
            </Link>
            <form action={signOut}>
              <button type="submit" className="flex h-11 cursor-pointer items-center px-3 whitespace-nowrap text-ink-soft hover:text-ink" title={user.email}>
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[100rem] gap-6 px-4 pt-4 pb-24 md:px-6 lg:grid-cols-[13.5rem_minmax(0,1fr)] lg:gap-10 lg:pt-8">
        <aside className="lg:sticky lg:top-[4.5rem] lg:self-start">
          {/* The menu reads the current address, so it streams in on its own. */}
          <Suspense fallback={<div className="h-11 lg:h-96" aria-hidden="true" />}>
            <AdminNav />
          </Suspense>
        </aside>
        <div className="admin-content min-w-0">{children}</div>
      </div>
    </>
  );
}
