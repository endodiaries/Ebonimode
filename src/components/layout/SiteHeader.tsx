"use client";

import dynamic from "next/dynamic";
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
import { CldImage } from "@/components/brand/CldImage";
import { cloudinaryEnabled } from "@/lib/cloudinary";
import { HOME_MEDIA } from "@/lib/home-media";
import { SEARCH_OPEN } from "@/lib/search";
import { CurrencySwitcher } from "./CurrencySwitcher";

/** The search band (after balmoralrunning.com) loads the first time it is opened. */
const SearchPanel = dynamic(() => import("./SearchPanel").then((m) => m.SearchPanel), { ssr: false });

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

/**
 * The top row, after neimil.com: plain links, and a small arrow beside those that open a panel.
 * "Explore" carries the brand's own pages (about, impact, contact), as neimil's Explore does.
 */
type PanelKey = "women" | "men" | "collections" | "explore";
const NAV: { label: string; href: string; panel?: PanelKey }[] = [
  { label: "New in", href: "/shop?sort=new" },
  { label: "Women", href: "/women", panel: "women" },
  { label: "Men", href: "/men", panel: "men" },
  { label: "Collections", href: "/collections", panel: "collections" },
  { label: "Explore", href: "/about", panel: "explore" },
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchReady, setSearchReady] = useState(false);
  const lastY = useRef(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchBtn = useRef<HTMLButtonElement>(null);

  const showSearch = () => {
    setSearchReady(true);
    setOpenMenu(null);
    setMenuOpen(false);
    setSearchOpen(true);
  };
  const closeSearch = (returnFocus = false) => {
    setSearchOpen(false);
    if (returnFocus) searchBtn.current?.focus();
  };

  // The phone tab bar and the menu drawer open the search band through this event.
  useEffect(() => {
    const onOpen = () => showSearch();
    window.addEventListener(SEARCH_OPEN, onOpen);
    return () => window.removeEventListener(SEARCH_OPEN, onOpen);
  }, []);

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
      data-top={atTop && !openMenu && !menuOpen && !searchOpen ? "" : undefined}
      style={{
        transform: hidden && !menuOpen && !openMenu && !searchOpen ? "translateY(-100%)" : "translateY(0)",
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
        if (e.key === "Escape") {
          setOpenMenu(null);
          if (searchOpen) closeSearch(true);
        }
      }}
    >
      <div className="gutter grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center gap-4">
        {/* Left: department nav (desktop) / menu button (mobile) */}
        <div className="flex items-center">
          <button
            type="button"
            className={`${iconBtn} -ml-2.5 flex xl:hidden`}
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
          <nav aria-label="Main" className="hidden xl:block">
            <ul className="flex gap-3 min-[1440px]:gap-5 2xl:gap-7">
              {NAV.map((l) => (
                <li key={l.label} onMouseEnter={() => !searchOpen && setOpenMenu(l.panel ?? null)}>
                  <Link
                    href={l.href}
                    className="nav-link label-caps inline-flex h-11 items-center gap-1.5 whitespace-nowrap"
                    aria-haspopup={l.panel ? "true" : undefined}
                    aria-expanded={l.panel ? openMenu === l.panel : undefined}
                    onFocus={() => {
                      setSearchOpen(false);
                      setOpenMenu(l.panel ?? null);
                    }}
                    onClick={() => setOpenMenu(null)}
                  >
                    {l.label}
                    {l.panel && (
                      <svg viewBox="0 0 12 12" className="nav-chevron h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                        <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
                      </svg>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Centre: the handwritten wordmark from the logo */}
        <Link href="/" aria-label="Ebonímode home" className="tap block transition-opacity duration-[var(--dur-ui)] hover:opacity-70">
          {/* The brand-system wordmark (vector), drawn with a heavier line as the owner asked. */}
          <Image src={wordmark} alt="" priority unoptimized className="wordmark-ink h-8 w-auto sm:h-10 lg:h-11 xl:h-10 min-[1440px]:h-11" />
          {/* Over the photo hero: the same wordmark in the brand system's reversed ivory. */}
          <Image src={wordmarkReversed} alt="" unoptimized className="wordmark-ivory h-8 w-auto sm:h-10 lg:h-11 xl:h-10 min-[1440px]:h-11" />
        </Link>

        {/* Right, as on neimil.com: the currency first, then search, account and bag. */}
        <div className="flex items-center justify-end gap-0.5 sm:gap-1.5">
          <div className="mr-2 hidden lg:block">
            <CurrencySwitcher id="currency-header" />
          </div>
          <button
            ref={searchBtn}
            type="button"
            className={`${iconBtn} hidden cursor-pointer sm:flex`}
            aria-label={searchOpen ? "Close search" : "Search"}
            aria-expanded={searchOpen}
            aria-controls={searchReady ? "search-panel" : undefined}
            onPointerEnter={() => setSearchReady(true)}
            onClick={() => (searchOpen ? closeSearch() : showSearch())}
          >
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
          <Link href="/account" className={`${iconBtn} hidden md:flex`} aria-label="Account">
            <AccountIcon />
          </Link>
          <Link
            href="/cart"
            className={`${iconBtn} relative -mr-2.5 flex`}
            aria-label={`Bag, ${bagCount} ${bagCount === 1 ? "item" : "items"}`}
            onClick={(e) => {
              // Opens the bag drawer; a new-tab click or no drawer (bag page) follows the link.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              if (openBag()) e.preventDefault();
            }}
          >
            <BagIcon />
            {bagCount > 0 && (
              <span className="bag-count tabular-nums" aria-hidden="true">
                {bagCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Desktop mega-menu: one panel per department, shown on hover or keyboard focus */}
      {armed &&
        (["women", "men", "collections", "explore"] as PanelKey[]).map((k) => (
          <MegaPanel key={k} panel={k} menu={menu} world={world} open={openMenu === k} onNavigate={() => setOpenMenu(null)} />
        ))}

      {searchReady && <SearchPanel open={searchOpen} onClose={() => closeSearch()} />}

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
            <button type="button" onClick={showSearch} className="label flex h-11 cursor-pointer items-center gap-2 border border-ink/20 px-4 hover:border-ink">
              <SearchIcon size={18} /> Search
            </button>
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

/** A photo card in a panel: rounded, with "Collection" and the name in the italic accent. */
function PanelCard({ href, publicId, alt, kicker, name, suffix }: { href: string; publicId?: string; alt: string; kicker: string; name: string; suffix?: string }) {
  return (
    <Link href={href} className="panel-card group relative block overflow-hidden rounded-[var(--radius-card)] bg-sand">
      {publicId && cloudinaryEnabled && (
        <CldImage publicId={publicId} alt={alt} sizes="22rem" crop={{ ratio: 4 / 5, gravity: "auto" }} className="object-cover transition-transform duration-700 ease-entrance group-hover:scale-[1.03]" />
      )}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/75 via-night/25 to-transparent px-5 pt-16 pb-5 text-ivory">
        <span className="label block opacity-90">{kicker}</span>
        <span className="mt-1 block text-2xl leading-tight">
          <span className="font-accent text-[1.15em]">{name}</span>
          {suffix && <span className="font-display ml-2 text-[0.8em]">{suffix}</span>}
        </span>
      </span>
    </Link>
  );
}

/**
 * One drop-down panel, after neimil.com: link columns on the left, two large photo cards of
 * the collections (or the department) on the right.
 */
function MegaPanel({
  panel,
  menu,
  world,
  open,
  onNavigate,
}: {
  panel: PanelKey;
  menu: MenuData;
  world: { label: string; href: string; note: string }[];
  open: boolean;
  onNavigate: () => void;
}) {
  const dept = panel === "women" || panel === "men" ? panel : null;
  const categories = dept ? menu.categories.filter((c) => c.department === dept || c.department === null) : [];
  const families = dept ? (menu.colours.find((c) => c.department === dept)?.families ?? []) : [];
  const head = "label-caps mb-5 text-ink";
  const item = "block py-1.5 text-[0.9375rem] tracking-[0.04em] uppercase hover:text-emerald";
  const photo = (slug: string) => HOME_MEDIA.mosaics[slug]?.[0];
  const collectionCards = menu.collections.slice(0, 2).map((c) => ({
    href: `/collections/${c.slug}`,
    publicId: photo(c.slug)?.publicId,
    alt: photo(c.slug)?.alt ?? "",
    kicker: "Collection",
    name: c.name,
    suffix: "Collection",
  }));
  const [women, men] = HOME_MEDIA.pair;
  const cards =
    panel === "men"
      ? [{ href: "/men", publicId: men.publicId, alt: men.alt, kicker: "Menswear", name: "Shop", suffix: "men" }, ...collectionCards.slice(0, 1)]
      : panel === "explore"
        ? [
            { href: "/about", publicId: women.publicId, alt: women.alt, kicker: "Our story", name: "About", suffix: "Ebonímode" },
            ...collectionCards.slice(1, 2),
          ]
        : collectionCards;

  return (
    <div
      className="mega absolute inset-x-0 top-full hidden border-b border-ink/10 bg-ivory xl:block"
      data-open={open ? "" : undefined}
      inert={!open}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a")) onNavigate();
      }}
    >
      <div className="gutter mx-auto grid max-w-[96rem] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-10 py-8">
        <div className="grid grid-cols-2 gap-10 pt-2">
          {dept && (
            <>
              <div>
                <p className={head}>Ready to wear</p>
                <ul>
                  <li>
                    <Link href={`/${dept}`} className={item}>
                      All {dept}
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
                <p className={head}>Shop by colour</p>
                <ul>
                  {families.map((f) => (
                    <li key={f}>
                      <Link href={`/shop?department=${dept}&colour=${f}`} className={`${item} flex items-center gap-3`}>
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-ink/15"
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
          )}
          {panel === "collections" && (
            <div className="col-span-2">
              <ul>
                {menu.collections.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/collections/${c.slug}`} className="block py-2 text-xl tracking-[0.04em] uppercase hover:text-emerald">
                      {c.name}
                    </Link>
                  </li>
                ))}
                <li className="mt-4">
                  <Link href="/collections" className="text-link label">
                    All collections
                  </Link>
                </li>
              </ul>
            </div>
          )}
          {panel === "explore" && (
            <>
              <div>
                <p className={head}>Our world</p>
                <ul>
                  {world.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={item}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className={head}>Help</p>
                <ul>
                  {DRAWER_HELP.slice(0, 3).map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={item}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/wishlist" className={item}>
                      Wishlist
                    </Link>
                  </li>
                </ul>
              </div>
            </>
          )}
        </div>
        <div className="grid grid-cols-2 gap-4">
          {cards.map((c) => (
            <PanelCard key={c.href} {...c} />
          ))}
        </div>
      </div>
    </div>
  );
}
