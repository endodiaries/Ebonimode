import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AdminNav } from "@/components/admin/AdminNav";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

/** The admin area. Anyone who is not an admin gets a 404, so it is not advertised. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="gutter mx-auto w-full max-w-[90rem] pt-6 pb-24">
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}

async function Gate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      {/* The menu reads the current address, so it streams in on its own. */}
      <Suspense fallback={<div className="h-12 border-b border-ink/10" aria-hidden="true" />}>
        <AdminNav />
      </Suspense>
      <div className="pt-8">{children}</div>
    </>
  );
}
