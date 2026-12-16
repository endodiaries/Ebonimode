import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { CookieSettings } from "@/components/analytics/Analytics";
import type { ExplorePages } from "@/lib/data/home";
import type { SiteContact } from "@/lib/contact";
import { BRAND_STORY, footerNav, paymentMethods } from "@/lib/site";
import { FooterNewsletter } from "./FooterNewsletter";

/** Explore pages that appear only once they have real content. */
const OPTIONAL: { key: keyof ExplorePages; label: string; href: string }[] = [
  { key: "lookbook", label: "Lookbook", href: "/lookbook" },
  { key: "journal", label: "Journal", href: "/journal" },
  { key: "artisans", label: "Artisans", href: "/artisans" },
  { key: "reviews", label: "Reviews", href: "/reviews" },
];
import logo from "@/assets/brand/ebonimode-logo-mono-ivory.svg";

/**
 * The footer after neimil.com (owner, 16 Dec 2026): a night band with the newsletter and social
 * links on the left and plain link columns on the right; beneath a thin line, the Mono Ivory
 * logo with the brand story, then the copyright, cookie settings and payment methods.
 */
export function SiteFooter({
  explore,
  contact,
}: {
  explore: ExplorePages;
  contact: SiteContact;
}) {
  const socialLinks = [
    { label: "WhatsApp", href: contact.whatsappHref },
    ...contact.social,
  ];
  const nav = footerNav.map((g) =>
    g.title === "Explore"
      ? { ...g, links: [...g.links, ...OPTIONAL.filter((l) => explore[l.key])] }
      : g,
  );
  return (
    <footer className="mt-auto">
      <div className="gutter bg-night pt-16 pb-[calc(var(--tabbar-h)+2.5rem)] text-ivory md:pt-20 md:pb-12">
        <div className="mx-auto grid max-w-[90rem] gap-14 lg:grid-cols-2 lg:gap-16">
          <section aria-labelledby="footer-newsletter">
            <h2
              id="footer-newsletter"
              className="font-display text-xl text-balance md:text-2xl"
            >
              Letters from the studio
            </h2>
            <p className="mt-3 text-pretty text-ivory/70">
              Be first to see new collections and stories from the studio.
            </p>
            <FooterNewsletter />
            {socialLinks.length > 0 && (
              <ul aria-label="Social" className="mt-6 flex flex-wrap gap-x-6">
                {socialLinks.map((s) => (
                  <li key={s.label}>
                    <a
                      href={s.href}
                      rel="noopener"
                      target="_blank"
                      className="inline-flex min-h-11 items-center text-ivory/85 hover:text-ivory hover:underline"
                    >
                      {s.label}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
            {nav.map((group) => (
              <nav key={group.title} aria-label={group.title}>
                <h2 className="mb-3 text-sm text-ivory/60">{group.title}</h2>
                <ul>
                  {group.links.map((l) => (
                    <li key={l.href}>
                      <Link
                        href={l.href}
                        className="inline-flex min-h-11 items-center text-base text-ivory/90 hover:text-ivory hover:underline md:min-h-9"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mx-auto mt-14 grid max-w-[90rem] gap-8 border-t border-ivory/15 pt-8 text-sm text-ivory/60 lg:grid-cols-2 lg:gap-16">
          <div className="flex items-start gap-5">
            <Link href="/" aria-label="Ebonímode home" className="shrink-0">
              <Image
                src={logo}
                alt="Ebonímode logo"
                width={72}
                unoptimized
                className="h-auto w-[4.5rem]"
              />
            </Link>
            <p className="max-w-md text-pretty">{BRAND_STORY}</p>
          </div>
          <div className="flex flex-col gap-3 lg:items-end lg:text-right">
            <p>
              <span className="sr-only">We accept: </span>
              {paymentMethods.join(" · ")}
            </p>
            <p className="flex flex-wrap items-center gap-x-6 gap-y-2 lg:justify-end">
              <span>
                © <CopyrightYear /> Ebonímode
              </span>
              <CookieSettings className="min-h-11 text-ivory/60 hover:text-ivory hover:underline" />
            </p>
          </div>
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
