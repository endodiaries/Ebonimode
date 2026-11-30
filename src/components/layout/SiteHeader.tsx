"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import horizontal from "@/assets/brand/ebonimode-horizontal.svg";
import wordmark from "@/assets/brand/ebonimode-wordmark-bold.svg";
import { AccountIcon, BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { colourFamilyToken } from "@/lib/colour";
import type { ExplorePages, MenuData } from "@/lib/data/home";
import { useBagCount } from "@/lib/bag";
import { contact, socialLinks } from "@/lib/site";
import { CurrencySwitcher } from "./CurrencySwitcher";

const DRAWER_SHOP = [
  { label: "Women", href: "/women" },
  { label: "Men", href: "/men" },
  { label: "Collections", href: "/collections" },
  { label: "New in", href: "/shop?sort=new" },
  { label: "Shop all", href: "/shop" },
];
const DRAWER_WORLD = [
  { label: "About us", href: "/about", note: "Our story, vision and values" },
  { label: "Our impact", href: "/impact", note: "Artisans, culture and conscious making" },
  { label: "Contact", href: "/contact", note: "WhatsApp, email and our Lagos address" },
];
/** Pages that appear only once they have real content (see getExplorePages). */
const DRAWER_OPTIONAL: { key: keyof ExplorePages; label: string; href: string; note: string }[] = [
  { key: "lookbook", label: "Lookbook", href: "/lookbook", note: "Pieces styled together, ready to shop" },
  { key: "journal", label: "Journal", href: "/journal", note: "Stories from the studio" },
  { key: "artisans", label: "Artisans", href: "/artisans", note: "The hands behind each piece" },
  { key: "reviews", label: "Reviews", href: "/reviews", note: "What customers say" },
];
const DRAWER_HELP = [
  { label: "Size guide", href: "/size-guide" },
  { label: "Shipping & returns", href: "/shipping-returns" },
  { label: "FAQs", href: "/faqs" },
  { label: "Privacy policy", href: "/privacy" },
  { label: "Terms of sale", href: "/terms" },
];

/** Base icon button. Display is set per use so `hidden md:flex` isn't overridden. */
const iconBtn =
  "h-11 min-w-11 items-center justify-center gap-1.5 text-ink transition-colors duration-[var(--dur-micro)] hover:text-emerald";

/** The departments in the masthead and the compact bar. Lookbook joins once it has looks. */
const DEPARTMENTS = [
  { label: "Women", href: "/women", panel: "women" },
  { label: "Men", href: "/men", panel: "men" },
  { label: "Collections", href: "/collections", panel: "collections" },
  { label: "New in", href: "/shop?sort=new", panel: null },
] as const;

type Dept = { label: string; href: string; panel: "women" | "men" | "collections" | null };

/**
 * The header, after the owner's choice (30 Nov 2026): La Maison's couture masthead (a slim top
 * line with a calligraphy note, the wordmark large and centred, departments in spaced capitals
 * beneath) with Atelier's editorial panels (a script title, links, colours and collection photos).
 * The masthead scrolls away with the page; a compact one-line bar slides down when scrolling back
 * up. It moves rather than resizes, so the page never jumps.
 */
export function SiteHeader({ menu, explore }: { menu: MenuData; explore: ExplorePages }) {
  const world = [...DRAWER_WORLD, ...DRAWER_OPTIONAL.filter((l) => explore[l.key])];
  const departments: Dept[] = [...DEPARTMENTS, ...(explore.lookbook ? [{ label: "Lookbook", href: "/lookbook", panel: null } as Dept] : [])];
  const bagCount = useBagCount();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const masthead = useRef<HTMLElement>(null);
  const lastY = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const delta = y - lastY.current;
        const past = y > (masthead.current?.offsetHeight ?? 160) + 40;
        if (!past) setCompact(false);
        else if (Math.abs(delta) > 6) setCompact(delta < 0); // scrolling up brings it back
        if (Math.abs(delta) > 6) lastY.current = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  const bagLabel = `Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`;
  const panelKeys = (prefix: string) => departments.filter((d) => d.panel).map((d) => `${prefix}${d.label}`);
  // Hover/focus handling shared by both bars; `prefix` keeps their panels apart.
  const bar = (prefix: string) => ({
    onMouseLeave: () => setOpenMenu((m) => (m?.startsWith(prefix) ? null : m)),
    onBlur: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu((m) => (m?.startsWith(prefix) ? null : m));
    },
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    },
  });

  const deptLinks = (prefix: string, className: string) =>
    departments.map((d) => {
      const key = `${prefix}${d.label}`;
      return (
        <li key={d.label} onMouseEnter={() => setOpenMenu(d.panel ? key : null)}>
          <Link
            href={d.href}
            className={`dept-link label relative inline-flex h-11 items-center hover:text-emerald ${className}`}
            {...(d.panel ? { "aria-haspopup": "true" as const, "aria-expanded": openMenu === key } : {})}
            onFocus={() => setOpenMenu(d.panel ? key : null)}
            onClick={() => setOpenMenu(null)}
          >
            {d.label}
          </Link>
        </li>
      );
    });

  const utilities = (size: "lg" | "sm") => (
    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
      {/* Words on large screens, the couture way; icons where space is short */}
      <div className={size === "lg" ? "hidden items-center gap-7 xl:flex" : "hidden"}>
        <Link href="/search" className="label hover:text-emerald">Search</Link>
        <Link href="/account" className="label hover:text-emerald">Account</Link>
        <Link href="/wishlist" className="label hover:text-emerald">Wishlist</Link>
        <Link href="/cart" className="label hover:text-emerald" aria-label={bagLabel}>
          Bag (<span className="tabular-nums">{bagCount}</span>)
        </Link>
      </div>
      <div className={`flex items-center gap-0.5 sm:gap-1 ${size === "lg" ? "xl:hidden" : ""}`}>
        <Link href="/search" className={`${iconBtn} hidden sm:flex`} aria-label="Search">
          <SearchIcon />
        </Link>
        <Link href="/account" className={`${iconBtn} hidden md:flex`} aria-label="Account">
          <AccountIcon />
        </Link>
        <Link href="/wishlist" className={`${iconBtn} hidden md:flex`} aria-label="Wishlist">
          <HeartIcon />
        </Link>
        <Link href="/cart" className={`${iconBtn} -mr-2.5 flex sm:mr-0`} aria-label={bagLabel}>
          <BagIcon />
          <span className="label tabular-nums" aria-hidden="true">
            {bagCount}
          </span>
        </Link>
      </div>
    </div>
  );

  const menuButton = (
    <button
      type="button"
      className="label -ml-2.5 flex h-11 min-w-11 cursor-pointer items-center gap-2.5 px-2.5 hover:text-emerald"
      aria-label="Open menu"
      aria-haspopup="dialog"
      aria-expanded={menuOpen}
      onClick={() => setMenuOpen(true)}
    >
      <MenuIcon />
      <span className="hidden sm:inline" aria-hidden="true">
        Menu
      </span>
    </button>
  );

  return (
    <>
      {/* ─────────── The masthead ─────────── */}
      <header ref={masthead} className="relative z-40 border-b border-ink/10 bg-ivory" style={{ viewTransitionName: "site-header" }} {...bar("m:")}>
        <div className="gutter flex h-9 items-center justify-between border-b border-ink/10">
          <p className="font-script text-[1.375rem] text-emerald md:text-[1.5rem]">Handmade in Lagos</p>
          <div className="flex items-center gap-5">
            <Link href="/account" className="label hidden text-[0.6875rem] text-ink-soft hover:text-ink md:inline">
              Track order
            </Link>
            <Link href="/faqs" className="label hidden text-[0.6875rem] text-ink-soft hover:text-ink md:inline">
              Help
            </Link>
            <div className="-mr-2 [&_select]:text-[0.6875rem]">
              <CurrencySwitcher id="currency-header" />
            </div>
          </div>
        </div>

        <div className="gutter grid grid-cols-[1fr_auto_1fr] items-center gap-4 py-3 md:py-4">
          <div className="flex items-center">{menuButton}</div>
          <Link href="/" aria-label="Ebonímode home" className="block transition-opacity duration-[var(--dur-ui)] hover:opacity-75">
            {/* The brand-system wordmark (vector), drawn with a heavier line as the owner asked. */}
            <Image src={wordmark} alt="" priority unoptimized className="h-9 w-auto sm:h-11 lg:h-14" />
          </Link>
          {utilities("lg")}
        </div>

        <nav aria-label="Departments" className="hidden justify-center pb-1 lg:flex">
          <ul className="flex gap-10 xl:gap-14">{deptLinks("m:", "")}</ul>
        </nav>

        {panelKeys("m:").map((key) => {
          const d = departments.find((x) => `m:${x.label}` === key)!;
          return <EditorialPanel key={key} dept={d} menu={menu} open={openMenu === key} onNavigate={() => setOpenMenu(null)} />;
        })}
      </header>

      {/* ─────────── The compact bar, when scrolling back up ─────────── */}
      <div
        className="compact-bar fixed inset-x-0 top-0 z-40 border-b border-ink/10 bg-ivory/95 backdrop-blur-sm"
        data-shown={compact || menuOpen ? "" : undefined}
        inert={!compact}
        aria-hidden={!compact}
        {...bar("c:")}
      >
        <div className="gutter grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center gap-4">
          <div className="flex items-center gap-6">
            {menuButton}
            <nav aria-label="Departments (compact)" className="hidden xl:block">
              <ul className="flex gap-7">{deptLinks("c:", "text-[0.75rem]")}</ul>
            </nav>
          </div>
          <Link href="/" aria-label="Ebonímode home" className="block">
            {/* The kit's horizontal logo, for where height is limited (never below 32px tall). */}
            <Image src={horizontal} alt="" unoptimized className="h-8 w-auto sm:h-9" />
          </Link>
          {utilities("sm")}
        </div>
        {panelKeys("c:").map((key) => {
          const d = departments.find((x) => `c:${x.label}` === key)!;
          return <EditorialPanel key={key} dept={d} menu={menu} open={openMenu === key} onNavigate={() => setOpenMenu(null)} />;
        })}
      </div>

      {/* Menu drawer for every screen size (native dialog: focus trap and Esc for free) */}
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setMenuOpen(false)}
        className="menu-drawer m-0 h-dvh max-h-none w-[min(26rem,90vw)] max-w-none overflow-y-auto bg-ivory p-0 text-ink backdrop:bg-ink/40"
      >
        <div className="gutter sticky top-0 z-10 flex h-[var(--header-h)] items-center justify-between border-b border-ink/10 bg-ivory">
          <span className="label">Menu</span>
          <button type="button" className={`${iconBtn} -mr-2.5 flex`} aria-label="Close menu" onClick={() => setMenuOpen(false)}>
            <CloseIcon />
          </button>
        </div>
        <nav aria-label="Main menu" className="gutter pt-8 pb-10" onClick={(e) => (e.target as HTMLElement).closest("a") && setMenuOpen(false)}>
          <ul className="space-y-1">
            {DRAWER_SHOP.map((l, i) => (
              <li key={l.href} className="menu-item" style={{ "--i": i } as React.CSSProperties}>
                <Link href={l.href} className="group flex items-baseline justify-between py-2 font-display text-2xl hover:text-emerald">
                  {l.label}
                  <span className="label text-ink-soft opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true">
                    Shop
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          <section className="menu-item mt-10" style={{ "--i": 5 } as React.CSSProperties} aria-labelledby="menu-world">
            <p id="menu-world" className="label text-ink-soft">
              Our world
            </p>
            <ul className="mt-3 divide-y divide-ink/10 border-y border-ink/10">
              {world.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="group block py-4">
                    <span className="block text-lg group-hover:text-emerald">{l.label}</span>
                    <span className="mt-0.5 block text-base text-ink-soft">{l.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="menu-item mt-10" style={{ "--i": 6 } as React.CSSProperties} aria-labelledby="menu-help">
            <p id="menu-help" className="label text-ink-soft">
              Help
            </p>
            <ul className="mt-3 grid grid-cols-2 gap-x-6">
              {DRAWER_HELP.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="block py-2.5 hover:text-emerald">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="menu-item mt-10 flex flex-wrap gap-2" style={{ "--i": 7 } as React.CSSProperties} aria-label="Your shortcuts">
            <Link href="/search" className="label flex h-11 items-center gap-2 border border-ink/20 px-4 hover:border-ink">
              <SearchIcon size={18} /> Search
            </Link>
            <Link href="/account" className="label flex h-11 items-center gap-2 border border-ink/20 px-4 hover:border-ink">
              <AccountIcon size={18} /> Account
            </Link>
            <Link href="/wishlist" className="label flex h-11 items-center gap-2 border border-ink/20 px-4 hover:border-ink">
              <HeartIcon size={18} /> Wishlist
            </Link>
          </section>

          <section className="menu-item mt-10 border-t border-ink/10 pt-6" style={{ "--i": 8 } as React.CSSProperties} aria-label="Get in touch">
            <p className="font-editorial text-lg">Questions about sizing or an order?</p>
            <p className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
              <a href={contact.whatsappHref} target="_blank" rel="noopener" className="text-link">
                WhatsApp us
              </a>
              <a href={`mailto:${contact.email}`} className="text-link">
                Email us
              </a>
            </p>
            {socialLinks.length > 0 && (
              <p className="mt-6 flex gap-6">
                {socialLinks.map((sl) => (
                  <a key={sl.label} href={sl.href} target="_blank" rel="noopener" className="label hover:text-emerald">
                    {sl.label}
                  </a>
                ))}
              </p>
            )}
            <div className="mt-6 -ml-2">
              <CurrencySwitcher id="currency-drawer" />
            </div>
          </section>
        </nav>
      </dialog>
    </>
  );
}

/**
 * Atelier's editorial panel under a department: its name in calligraphy, the categories,
 * the colours, and the collections as photo tiles on their colour.
 */
function EditorialPanel({ dept, menu, open, onNavigate }: { dept: Dept; menu: MenuData; open: boolean; onNavigate: () => void }) {
  const d = dept.panel === "women" || dept.panel === "men" ? dept.panel : null;
  const categories = d ? menu.categories.filter((c) => c.department === d || c.department === null) : [];
  const families = d ? (menu.colours.find((c) => c.department === d)?.families ?? []) : [];
  const tiles = (d === "men" ? [...menu.collections].reverse() : menu.collections).slice(0, d ? 2 : 3);
  const item = "block py-1.5 text-[0.9375rem] hover:text-emerald";

  return (
    <div
      className="mega absolute inset-x-0 top-full hidden border-b border-ink/10 bg-ivory lg:block"
      data-open={open ? "" : undefined}
      inert={!open}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) onNavigate();
      }}
    >
      <div className={`gutter mx-auto grid max-w-[90rem] gap-10 py-10 ${d ? "grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1.6fr)]" : "grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]"}`}>
        <div>
          <p className="font-script text-[3.5rem] text-emerald">{dept.label}</p>
          <ul className="mt-5">
            <li>
              <Link href={dept.href} className={`${item} font-medium`}>
                {d ? `All ${dept.label.toLowerCase()}` : "All collections"}
              </Link>
            </li>
            {d
              ? categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/category/${c.slug}`} className={item}>
                      {c.name}
                    </Link>
                  </li>
                ))
              : menu.collections.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/collections/${c.slug}`} className={item}>
                      {c.name}
                    </Link>
                  </li>
                ))}
            <li>
              <Link href={`/shop?sort=new${d ? `&department=${d}` : ""}`} className={item}>
                New in
              </Link>
            </li>
          </ul>
        </div>
        {d && (
          <div>
            <p className="label mb-4 text-ink-soft">Shop by colour</p>
            <ul className="grid grid-cols-2 gap-x-6">
              {families.map((f) => (
                <li key={f}>
                  <Link href={`/shop?department=${d}&colour=${f}`} className={`${item} flex items-center gap-3 capitalize`}>
                    <span className="h-4 w-4 border border-ink/20" style={{ backgroundColor: colourFamilyToken[f] ?? "transparent" }} aria-hidden="true" />
                    {f}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <ul className={`grid gap-5 ${tiles.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
          {tiles.map((c) => (
            <li key={c.slug}>
              <Link href={`/collections/${c.slug}`} className="group block">
                <span className="relative block aspect-[3/4] overflow-hidden" style={{ backgroundColor: c.themeHex }}>
                  {c.bannerPublicId && cloudinaryEnabled && (
                    <CldImage publicId={c.bannerPublicId} alt="" sizes="16rem" className="object-contain object-bottom transition-transform duration-[var(--dur-section)] group-hover:scale-[1.03]" />
                  )}
                </span>
                <span className="label mt-3 block text-ink-soft">The collection</span>
                <span className="mt-1 block text-[0.9375rem] font-medium group-hover:underline">{c.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
