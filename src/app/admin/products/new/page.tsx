import type { Metadata } from "next";
import Link from "next/link";
import { NewProductForm } from "@/components/admin/NewProductForm";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Add a product" };

export default function NewProductPage() {
  return (
    <>
      <Link href="/admin/products" className="text-link label">
        All products
      </Link>
      <div className="mt-6">
        <AdminTitle title="Add a product" sub="Start with the name, who it is for and the price. Photos, sizes and details come next." />
      </div>
      <NewProductForm />
    </>
  );
}
