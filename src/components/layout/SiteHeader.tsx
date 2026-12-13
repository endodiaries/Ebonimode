"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import wordmark from "@/assets/brand/ebonimode-wordmark-bold.svg";
import wordmarkReversed from "@/assets/brand/ebonimode-wordmark-bold-reversed.svg";
import { AccountIcon, BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon } from "@/components/icons";
import { colourFamilyToken } from "@/lib/colour";
import type { ExplorePages, MenuData } from "@/lib/data/home";
import { openBag, useBagCount } from "@/lib/bag";
import type { SiteContact } from "@/lib/contact";
import { primaryNav } from "@/lib/site";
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

/**
 * Sticky header with the handwritten wordmark in the centre. Hides on scroll down, returns on
 * scroll up. A menu button (every screen size) opens a drawer with the shop, our world (about,
 * impact, contact), help pages and shortcuts; on desktop each department also opens a mega-menu.
 */
export function SiteHeader({ menu, explore, contact }: { menu: MenuData; explore: ExplorePages; contact: SiteContact }) {
  const socialLinks = contact.social;
  const world = [...DRAWER_WORLD, ...DRAWER_OPTIONAL.filter((l) => explore[l.key])];
  const bagCount = useBagCount();
  const [hidden, setHidden] = useState(false);
  // At the very top of the page (over the photo hero, if there is one) the header can sit see-through.
  const [atTop, setAtTop] = useState(true);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  // The mega-menus and drawer are built the first time they could be needed (pointer or focus
  // in the header, or the menu button), so the page has less to load and wake up.
  const [armed, setArmed] = useState(false);
  const [drawerReady, setDrawerReady] = useState(false);
  const lastY = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        setAtTop(y < 8);
        const delta = y - lastY.current;
        if (Math.abs(delta) > 6) {
          setHidden(delta > 0 && y > 120);
          lastY.current = y;
        }
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    // A page opened part-way down (back button, reload) starts with the solid header.
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  return (
    <header
      className="site-header sticky top-0 z-40 border-b border-ink/10 bg-ivory will-change-transform"
      data-top={atTop && !openMenu && !menuOpen ? "" : undefined}
      style={{
        transform: hidden && !menuOpen && !openMenu ? "translateY(-100%)" : "translateY(0)",
        viewTransitionName: "site-header",
      }}
      onFocusCapture={() => {
        setHidden(false);
        setArmed(true);
      }}
      onMouseEnter={() => setArmed(true)}
      onTouchStart={() => setArmed(true)}
      onMouseLeave={() => setOpenMenu(null)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") setOpenMenu(null);
      }}
    >
      <div className="gutter grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* Left: department nav (desktop) / menu button (mobile) */}
        <div className="flex items-center">
          <button
            type="button"
            className={`${iconBtn} -ml-2.5 flex xl:mr-6`}
            aria-label="Open menu"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            onClick={() => {
              setDrawerReady(true);
              setMenuOpen(true);
            }}
          >
            <MenuIcon />
          </button>
          <nav aria-label="Departments" className="hidden xl:block">
            <ul className="flex gap-8">
              {primaryNav.map((l) => (
                <li key={l.href} onMouseEnter={() => setOpenMenu(l.label)}>
                  <Link
                    href={l.href}
                    className="label-caps inline-flex h-11 items-center hover:text-emerald aria-expanded:text-emerald"
                    aria-haspopup="true"
                    aria-expanded={openMenu === l.label}
                    onFocus={() => setOpenMenu(l.label)}
                    onClick={() => setOpenMenu(null)}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Centre: the handwritten wordmark from the logo */}
        <Link href="/" aria-label="Ebonímode home" className="tap block transition-opacity duration-[var(--dur-ui)] hover:opacity-70">
          {/* The brand-system wordmark (vector), drawn with a heavier line as the owner asked. */}
          <Image src={wordmark} alt="" priority unoptimized className="wordmark-ink h-8 w-auto sm:h-10 lg:h-11" />
          {/* Over the photo hero: the same wordmark in the brand system's reversed ivory. */}
          <Image src={wordmarkReversed} alt="" unoptimized className="wordmark-ivory h-8 w-auto sm:h-10 lg:h-11" />
        </Link>

        {/* Right: utilities */}
        <div className="flex items-center justify-end gap-0.5 sm:gap-2">
          <Link href="/search" className={`${iconBtn} hidden sm:flex`} aria-label="Search">
            <SearchIcon />
          </Link>
          <Link href="/account" className={`${iconBtn} hidden md:flex`} aria-label="Account">
            <AccountIcon />
          </Link>
          <Link href="/wishlist" className={`${iconBtn} hidden md:flex`} aria-label="Wishlist">
            <HeartIcon />
          </Link>
          <Link
            href="/cart"
            className={`${iconBtn} -mr-2.5 flex sm:mr-0`}
            aria-label={`Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`}
            onClick={(e) => {
              // Opens the bag drawer; a new-tab click or no drawer (bag page) follows the link.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              if (openBag()) e.preventDefault();
            }}
          >
            <BagIcon />
            <span className="label-caps tabular-nums" aria-hidden="true">
              {bagCount}
            </span>
          </Link>
          <div className="hidden lg:block">
            <CurrencySwitcher id="currency-header" />
          </div>
        </div>
      </div>

      {/* Desktop mega-menu: one panel per department, shown on hover or keyboard focus */}
      {armed &&
        primaryNav.map((l) => (
          <MegaPanel key={l.label} label={l.label} href={l.href} menu={menu} open={openMenu === l.label} onNavigate={() => setOpenMenu(null)} />
        ))}

      {/* Menu drawer for every screen size (native dialog: focus trap and Esc for free) */}
      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => e.target === e.currentTarget && setMenuOpen(false)}
        className="menu-drawer m-0 h-dvh max-h-none w-[min(26rem,90vw)] max-w-none overflow-y-auto bg-ivory p-0 text-ink backdrop:bg-ink/40"
      >
        {drawerReady && (
        <>
        <div className="gutter sticky top-0 z-10 flex h-[var(--header-h)] items-center justify-between border-b border-ink/10 bg-ivory">
          <span className="label-caps">Menu</span>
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
        </>
        )}
      </dialog>
    </header>
  );
}

function MegaPanel({
  label,
  href,
  menu,
  open,
  onNavigate,
}: {
  label: string;
  href: string;
  menu: MenuData;
  open: boolean;
  onNavigate: () => void;
}) {
  const dept = label === "Women" ? "women" : label === "Men" ? "men" : null;
  const categories = dept ? menu.categories.filter((c) => c.department === dept || c.department === null) : [];
  const families = dept ? (menu.colours.find((c) => c.department === dept)?.families ?? []) : [];
  const featured = menu.collections[dept === "men" ? 1 : 0] ?? menu.collections[0];
  const item = "block py-1.5 hover:text-emerald hover:underline";

  return (
    <div
      className="mega absolute inset-x-0 top-full hidden border-b border-ink/10 bg-ivory xl:block"
      data-open={open ? "" : undefined}
      inert={!open}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) onNavigate();
      }}
    >
      <div className="gutter mx-auto grid max-w-[90rem] grid-cols-[1fr_1fr_minmax(0,20rem)] gap-12 py-10">
        {dept ? (
          <>
            <div>
              <p className="label mb-4 text-ink-soft">Shop {label.toLowerCase()}</p>
              <ul>
                <li>
                  <Link href={href} className={item}>
                    All {label.toLowerCase()}
                  </Link>
                </li>
                {categories.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/category/${c.slug}`} className={item}>
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label mb-4 text-ink-soft">Shop by colour</p>
              <ul className="grid grid-cols-2 gap-x-6">
                {families.map((f) => (
                  <li key={f}>
                    <Link href={`/shop?department=${dept}&colour=${f}`} className={`${item} flex items-center gap-3 capitalize`}>
                      <span
                        className="h-4 w-4 border border-ink/20"
                        style={{ backgroundColor: colourFamilyToken[f] ?? "transparent" }}
                        aria-hidden="true"
                      />
                      {f}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : (
          <div className="col-span-2">
            <p className="label mb-4 text-ink-soft">Colour stories</p>
            <ul className="grid grid-cols-2 gap-x-12">
              {menu.collections.map((c) => (
                <li key={c.slug}>
                  <Link href={`/collections/${c.slug}`} className={`${item} flex items-center gap-3 font-display text-2xl`}>
                    <span className="h-5 w-5 border border-ink/20" style={{ backgroundColor: c.themeHex }} aria-hidden="true" />
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={href} className={`${item} mt-3`}>
                  All collections
                </Link>
              </li>
            </ul>
          </div>
        )}
        {featured && (
          /* Featured colour story. A colour field until its banner photo is uploaded. */
          <Link href={`/collections/${featured.slug}`} className="group block">
            <span className="block aspect-[4/3]" style={{ backgroundColor: featured.themeHex }} aria-hidden="true" />
            <span className="label mt-3 block text-ink-soft">Featured story</span>
            <span className="mt-1 block font-display text-2xl group-hover:underline">{featured.name}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
