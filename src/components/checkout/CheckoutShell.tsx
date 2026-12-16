import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import wordmark from "@/assets/brand/ebonimode-wordmark-bold.svg";
import { BagIcon } from "@/components/icons";

/**
 * Checkout and order confirmation, after neimil.com (owner, 16 Dec 2026): a calm page of its own.
 * The shop's header, footer and tab bar step aside (see `.checkout-shell` in globals.css); only the
 * wordmark (home) and the bag remain, and a short line of policy links closes the page.
 */
export function CheckoutShell({ children }: { children: ReactNode }) {
  return (
    <div className="checkout-shell flex min-h-dvh flex-col">
      <header className="border-b border-ink/10">
        <div className="gutter mx-auto flex h-16 max-w-[75rem] items-center justify-between md:h-20">
          <span className="w-11" aria-hidden="true" />
          <Link href="/" className="tap flex items-center" aria-label="Ebonímode, home">
            <Image src={wordmark} alt="" priority unoptimized className="wordmark-ink h-8 w-auto md:h-9" />
          </Link>
          <Link href="/cart" className="tap -mr-2.5 grid h-11 w-11 place-items-center" aria-label="Back to your bag">
            <BagIcon />
          </Link>
        </div>
      </header>
      <div className="flex-1">{children}</div>
    </div>
  );
}

/** neimil's "Terms and policies" line, under the form. */
export function CheckoutPolicies() {
  return (
    <nav aria-label="Policies" className="mt-10 flex flex-wrap gap-x-6 gap-y-2 border-t border-ink/10 pt-5 text-sm">
      <Link href="/shipping-returns" className="text-link">
        Shipping & returns
      </Link>
      <Link href="/privacy" className="text-link">
        Privacy policy
      </Link>
      <Link href="/terms" className="text-link">
        Terms of sale
      </Link>
    </nav>
  );
}
