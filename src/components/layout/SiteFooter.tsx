import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { CookieSettings } from "@/components/analytics/Analytics";
import type { ExplorePages } from "@/lib/data/home";
import type { SiteContact } from "@/lib/contact";
import { BRAND_STORY, footerNav, paymentMethods } from "@/lib/site";
import { FooterNewsletter } from "./FooterNewsletter";
import wordmark from "@/assets/brand/ebonimode-wordmark.svg";

/** Explore pages that appear only once they have real content. */
const OPTIONAL: { key: keyof ExplorePages; label: string; href: string }[] = [
  { key: "lookbook", label: "Lookbook", href: "/lookbook" },
  { key: "journal", label: "Journal", href: "/journal" },
  { key: "artisans", label: "Artisans", href: "/artisans" },
  { key: "reviews", label: "Reviews", href: "/reviews" },
];

/** The policies sit in the bottom bar rather than the link columns. */
const LEGAL = [
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms of sale", href: "/terms" },
];

/**
 * The footer (owner, 16 Dec 2026, from an editorial reference; structure only): on white, an
 * outlined box with the newsletter and the social links; the brand-system wordmark set across the
 * full width; the brand story on the left and link columns on the right; the payment methods; then
 * a thin line and a bottom bar with the policies and the copyright (clear of the Chat with us pill).
 */
export function SiteFooter({ explore, contact }: { explore: ExplorePages; contact: SiteContact }) {
  const socialLinks = [{ label: "WhatsApp", href: contact.whatsappHref }, ...contact.social];
  const legalHrefs = new Set(LEGAL.map((l) => l.href));
  const nav = footerNav.map((g) => ({
    ...g,
    links: [...g.links, ...(g.title === "Explore" ? OPTIONAL.filter((l) => explore[l.key]) : [])].filter((l) => !legalHrefs.has(l.href)),
  }));


  return (
    <footer className="mt-auto border-t border-ink/15 bg-white text-ink">
      <div className="gutter pt-16 pb-[calc(var(--tabbar-h)+2rem)] md:pt-24 md:pb-8">
        <section aria-labelledby="footer-newsletter" className="mx-auto max-w-[38rem] rounded-card border border-ink/20 px-6 py-10 text-center md:px-12" data-reveal>
          <h2 id="footer-newsletter" className="font-display text-2xl text-balance md:text-3xl">
            Letters from the studio
          </h2>
          <p className="mt-3 text-pretty text-ink-soft">Be first to see new collections and stories from the studio.</p>
          <FooterNewsletter />
          {socialLinks.length > 0 && (
            <ul aria-label="Follow us" className="mt-4 flex flex-wrap justify-center gap-x-8">
              {socialLinks.map((s) => (
                <li key={s.label}>
                  <a href={s.href} rel="noopener" target="_blank" className="text-link inline-flex min-h-11 items-center">
                    {s.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* The brand-system wordmark, edge to edge of the page margins (never redrawn or recoloured). */}
        <Link href="/" aria-label="Ebonímode home" className="mx-auto mt-20 block max-w-[90rem] md:mt-28" data-reveal>
          <Image src={wordmark} alt="" unoptimized className="h-auto w-full" />
        </Link>

        <div className="mx-auto mt-12 grid max-w-[90rem] gap-12 md:mt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <p className="max-w-md text-pretty">{BRAND_STORY}</p>
            <p className="mt-8 text-sm text-ink-soft">
              <span className="sr-only">We accept: </span>
              {paymentMethods.join(" · ")}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {nav.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="mb-4 font-display text-xl md:text-2xl">{group.title}</h2>
                <ul>
                  {group.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="inline-flex min-h-11 items-center text-ink-soft transition-colors duration-150 hover:text-ink md:min-h-9">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-14 flex max-w-[90rem] flex-col gap-4 border-t border-ink/15 pt-6 text-sm text-ink-soft md:mt-20 md:pr-44 lg:flex-row lg:items-center lg:justify-between">
          <ul aria-label="Policies" className="flex flex-wrap items-center gap-x-6">
            {LEGAL.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="inline-flex min-h-11 items-center hover:text-ink">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <CookieSettings className="min-h-11 cursor-pointer hover:text-ink" />
            </li>
          </ul>
          <p>
            © <CopyrightYear /> Ebonímode
          </p>
        </div>
      </div>
    </footer>
  );
}

/** Cached so the static shell can prerender; refreshes daily. */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
