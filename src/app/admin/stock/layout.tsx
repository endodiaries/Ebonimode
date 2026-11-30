import { Suspense, type ReactNode } from "react";
import { StockNav } from "@/components/admin/stock/StockNav";

/** Every stock page shares the stock tabs. */
export default function StockLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={<div className="mb-8 h-11" aria-hidden="true" />}>
        <StockNav />
      </Suspense>
      {children}
    </>
  );
}
