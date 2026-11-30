import type { Metadata } from "next";
import { ImportScreen } from "@/components/admin/stock/ImportScreen";
import { AdminTitle } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Import and export stock" };

export default function ImportPage() {
  return (
    <>
      <AdminTitle title="Import and export" sub="Download every size as a spreadsheet, change numbers in Excel or Google Sheets, and upload it back. You see every change before anything is saved." />
      <section aria-labelledby="export-title" className="border-b border-ink/10 pb-10">
        <h2 id="export-title" className="font-display text-xl">
          1. Download the stock
        </h2>
        <p className="mt-2 text-ink-soft">One row per size: stock, reorder level and quantity, cost price, barcode, shelf and supplier.</p>
        {/* A plain link: the browser downloads the file the server sends. */}
        <a href="/admin/stock/export" className="btn mt-4" download>
          Download CSV
        </a>
      </section>
      <section aria-labelledby="import-title" className="pt-10">
        <h2 id="import-title" className="font-display text-xl">
          2. Upload your changes
        </h2>
        <ul className="mt-2 mb-6 list-disc space-y-1 pl-5 text-ink-soft">
          <li>Keep the variant_id column: it tells the site which size each row is (sku works too).</li>
          <li>Leave a cell empty to keep what is saved. Product, colour and size columns are only there to help you read.</li>
          <li>Suppliers must already exist, written exactly as on the Suppliers page.</li>
        </ul>
        <ImportScreen />
      </section>
    </>
  );
}
