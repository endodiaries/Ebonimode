import type { Metadata } from "next";
import Link from "next/link";
import { SupplierForm } from "@/components/admin/stock/SupplierForm";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add a supplier" };

export default function NewSupplierPage() {
  return (
    <>
      <Link href="/admin/stock/suppliers" className="text-link label">
        All suppliers
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add a supplier" />
      </div>
      <SupplierForm />
    </>
  );
}
