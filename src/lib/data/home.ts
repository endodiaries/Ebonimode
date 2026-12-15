import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

/* Cached reads for the homepage and header. Every function fails soft: if the database
   cannot be reached the page still renders, just without that section's data. */

export type HeroSlide = {
  id: string;
  bgHex: string;
  printKey: "a" | "b" | "c";
  model: string;
  modelAlt: string;
  tagline: string;
  storyName: string;
  /** The piece the model wears, when set: "Worn here" links to it. */
  productId: string | null;
  productSlug: string | null;
  /** The slide's real collection name, or the piece's department ("Women" / "Men"). */
  context: string;
  /** Pieces shown together on the slide: the piece's colourways, or companions from its collection or department. */
  group: HeroFigure[];
  /** Full-screen hero: up to three portrait photos (the first fills phones), an optional wide photo for larger screens, and a short text. */
  photos: string[];
  widePhoto: string | null;
  blurb: string;
  /** Where "Discover…" leads: the slide's collection, or the department. */
  discoverHref: string | null;
  discoverLabel: string;
};

export type HeroFigure = {
  publicId: string;
  alt: string;
  slug: string;
  name: string;
  /** The piece's own colour, for the arch tint and the caption dot. */
  hex: string | null;
};

export type CollectionSummary = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  themeHex: string;
  bannerPublicId: string | null;
  /** Campaign film (Cloudinary video id): shown on the homepage instead of the banner. */
  filmPublicId: string | null;
  /** Optional line over the film, after the description. */
  filmNote: string | null;
  /** The collection's story for the Journal (blank lines separate paragraphs). */
  story: string | null;
  productCount: number;
};

export type ProductCardData = {
  id: string;
  name: string;
  slug: string;
  department: "women" | "men" | "unisex";
  priceNgn: number;
  tags: string[];
  colourHex: string | null;
  image: { publicId: string; alt: string } | null;
  /** A second view, shown when a card is hovered. */
  altImage: { publicId: string; alt: string } | null;
  sizes: { size: string; stock: number }[];
  category: { name: string; slug: string } | null;
  colourFamily: string | null;
  sleeve: string | null;
  /** Slugs of the collections this piece belongs to. */
  collections: string[];
  createdAt: string;
  /** Same style in other colours (includes this one), for the swatches. */
  colourways: { slug: string; colour: string; hex: string | null }[];
};

export type LookData = {
  title: string;
  slug: string;
  description: string | null;
  image: string;
  themeHex: string | null;
  hotspots: { id: string; x: number; y: number; product: ProductCardData }[];
};

export type MenuData = {
  categories: { name: string; slug: string; department: "women" | "men" | "unisex" | null }[];
  colours: { department: "women" | "men"; families: string[] }[];
  collections: { name: string; slug: string; themeHex: string }[];
};

type VariantRow = { size: string | null; stock: number; colour: string | null; colour_hex: string | null };
type ProductRow = {
  id: string;
  name: string;
  slug: string;
  department: ProductCardData["department"];
  price_ngn: number;
  tags: string[];
  is_featured: boolean;
  colour_family: string | null;
  colourway_group_id: string | null;
  created_at: string;
  sleeve_length: string | null;
  artisan_id: string | null;
  categories: { name: string; slug: string } | null;
  product_collections: { collections: { slug: string } | null }[];
  product_variants: VariantRow[];
  product_images: { cloudinary_public_id: string; alt: string | null; sort_order: number }[];
};

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
const bySize = (a: { size: string }, b: { size: string }) => {
  const [i, j] = [SIZE_ORDER.indexOf(a.size), SIZE_ORDER.indexOf(b.size)];
  // Numbered sizes (8, 10, 12...) sort by value, so 8 comes before 10.
  return (i < 0 ? 99 : i) - (j < 0 ? 99 : j) || a.size.localeCompare(b.size, undefined, { numeric: true });
};

async function fetchProducts(): Promise<ProductRow[]> {
  const { data, error } = await createPublicClient()
    .from("products")
    .select(
      "id,name,slug,department,price_ngn,tags,is_featured,colour_family,colourway_group_id,created_at,sleeve_length,artisan_id," +
        "categories(name,slug),product_collections(collections(slug))," +
        "product_variants(size,stock,colour,colour_hex),product_images(cloudinary_public_id,alt,sort_order)",
    )
    .eq("status", "published")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as unknown as ProductRow[];
}

function toCard(p: ProductRow, all: ProductRow[]): ProductCardData {
  const sorted = [...p.product_images].sort((a, b) => a.sort_order - b.sort_order);
  const image = sorted[0];
  // The next different cut-out, for the hover view (close-up photos with backgrounds are skipped).
  const alt = sorted.find(
    (i) => i.cloudinary_public_id !== image?.cloudinary_public_id && i.cloudinary_public_id.startsWith("site/product-cutouts/"),
  );
  const group = p.colourway_group_id ? all.filter((o) => o.colourway_group_id === p.colourway_group_id) : [p];
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    department: p.department,
    priceNgn: Number(p.price_ngn),
    tags: p.tags,
    colourHex: p.product_variants[0]?.colour_hex ?? null,
    category: p.categories,
    colourFamily: p.colour_family,
    sleeve: p.sleeve_length,
    collections: p.product_collections.flatMap((l) => (l.collections ? [l.collections.slug] : [])),
    createdAt: p.created_at,
    image: image ? { publicId: image.cloudinary_public_id, alt: image.alt ?? p.name } : null,
    altImage: alt ? { publicId: alt.cloudinary_public_id, alt: alt.alt ?? p.name } : null,
    sizes: p.product_variants
      .filter((v): v is VariantRow & { size: string } => Boolean(v.size))
      .map((v) => ({ size: v.size, stock: v.stock }))
      .sort(bySize),
    colourways: group.map((o) => ({
      slug: o.slug,
      colour: o.product_variants[0]?.colour ?? o.name,
      hex: o.product_variants[0]?.colour_hex ?? null,
    })),
  };
}

/** True when a piece has sizes and every one of them is out of stock. */
export const isSoldOut = (p: { sizes: { stock: number }[] }) => p.sizes.length > 0 && p.sizes.every((s) => s.stock < 1);

/** Pieces that can be bought come first; sold-out ones keep their order at the end. */
function availableFirst(cards: ProductCardData[]): ProductCardData[] {
  return [...cards.filter((c) => !isSoldOut(c)), ...cards.filter(isSoldOut)];
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("hero-slides");
  try {
    const { data, error } = await createPublicClient()
      .from("hero_slides")
      .select(
        "id,bg_hex,print_key,model_public_id,model_alt,tagline,story_name,photos,wide_photo,blurb,department,collections(name,slug,is_published,film_note),products(id,slug,status,department,product_collections(collections(name,is_published)))",
      )
      .eq("is_active", true)
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    type Row = {
      id: string;
      bg_hex: string;
      print_key: HeroSlide["printKey"];
      model_public_id: string;
      model_alt: string | null;
      tagline: string | null;
      story_name: string | null;
      photos: string[] | null;
      wide_photo: string | null;
      blurb: string | null;
      department: "women" | "men" | null;
      collections: { name: string; slug: string; is_published: boolean; film_note: string | null } | null;
      products: {
        id: string;
        slug: string;
        status: string;
        department: string;
        product_collections: { collections: { name: string; is_published: boolean } | null }[];
      } | null;
    };
    const departmentName: Record<string, string> = { women: "Women", men: "Men", unisex: "Unisex" };
    return ((data ?? []) as unknown as Row[]).map((r) => {
      // Only link to a piece shoppers can actually open.
      const product = r.products?.status === "published" ? r.products : null;
      const productCollection = product?.product_collections.find((l) => l.collections?.is_published)?.collections?.name;
      const slideCollection = r.collections?.is_published ? r.collections.name : undefined;
      const dept = r.department ?? (product?.department === "women" || product?.department === "men" ? product.department : null);
      const discover = r.collections?.is_published
        ? { href: `/collections/${r.collections.slug}`, label: "Discover the collection" }
        : dept
          ? { href: `/${dept}`, label: dept === "women" ? "Discover women's pieces" : "Discover men's pieces" }
          : null;
      return {
        id: r.id,
        bgHex: r.bg_hex,
        printKey: r.print_key,
        model: r.model_public_id,
        modelAlt: r.model_alt ?? "",
        tagline: r.tagline ?? "",
        storyName: r.story_name ?? slideCollection ?? "",
        productId: product?.id ?? null,
        productSlug: product?.slug ?? null,
        context: slideCollection ?? productCollection ?? (dept ? departmentName[dept] : product ? departmentName[product.department] ?? "" : ""),
        group: [],
        photos: (r.photos ?? []).filter(Boolean).slice(0, 3),
        widePhoto: r.wide_photo,
        // The owner's own words; the collection's film note fills in until she writes some.
        blurb: r.blurb?.trim() || (r.collections?.is_published ? r.collections.film_note ?? "" : ""),
        discoverHref: discover?.href ?? null,
        discoverLabel: discover?.label ?? "",
      };
    });
  } catch (e) {
    console.error("getHeroSlides failed", e);
    return [];
  }
}

export async function getCollections(): Promise<CollectionSummary[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("collections");
  try {
    const { data, error } = await createPublicClient()
      .from("collections")
      .select("id,name,slug,description,story,theme_hex,banner_public_id,banner_video_public_id,film_note,product_collections(products(status))")
      .eq("is_published", true)
      .order("sort_order")
      .order("created_at");
    if (error) throw error;
    type Row = {
      id: string;
      name: string;
      slug: string;
      description: string | null;
      theme_hex: string | null;
      banner_public_id: string | null;
      banner_video_public_id: string | null;
      film_note: string | null;
      story: string | null;
      product_collections: { products: { status: string } | null }[];
    };
    return ((data ?? []) as unknown as Row[]).map((r) => ({
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description,
      themeHex: r.theme_hex ?? "#EFE6D8",
      bannerPublicId: r.banner_public_id,
      filmPublicId: r.banner_video_public_id,
      filmNote: r.film_note,
      story: r.story,
      // Only published pieces count; drafts stay hidden from shoppers.
      productCount: r.product_collections.filter((l) => l.products?.status === "published").length,
    }));
  } catch (e) {
    console.error("getCollections failed", e);
    return [];
  }
}

/** Featured products first, topped up with the newest, for the "Best of" grid. */
export async function getBestOf(limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("minutes"); // stock changes with every sale: keep it fresh
  cacheTag("products");
  try {
    const all = await fetchProducts();
    const picked = [...all.filter((p) => p.is_featured), ...all.filter((p) => !p.is_featured)];
    return availableFirst(picked.map((p) => toCard(p, all))).slice(0, limit);
  } catch (e) {
    console.error("getBestOf failed", e);
    return [];
  }
}

/** Every published product as a card, newest first. Shared by product and listing pages. */
export async function getCatalogueCards(): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("minutes"); // stock changes with every sale: keep it fresh
  cacheTag("products");
  try {
    const all = await fetchProducts();
    return availableFirst(all.map((p) => toCard(p, all)));
  } catch (e) {
    console.error("getCatalogueCards failed", e);
    return [];
  }
}

export async function getDepartmentCounts(): Promise<{ women: number; men: number; total: number }> {
  "use cache";
  cacheLife("minutes"); // stock changes with every sale: keep it fresh
  cacheTag("products");
  try {
    const all = await fetchProducts();
    return {
      women: all.filter((p) => p.department !== "men").length,
      men: all.filter((p) => p.department !== "women").length,
      total: all.length,
    };
  } catch {
    return { women: 0, men: 0, total: 0 };
  }
}

type LookRow = {
  title: string;
  slug: string;
  description: string | null;
  image_public_id: string;
  collections: { theme_hex: string | null } | null;
  look_hotspots: { id: string; x_pct: number; y_pct: number; sort_order: number; product_id: string }[];
};

const LOOK_SELECT = "title,slug,description,image_public_id,collections(theme_hex),look_hotspots(id,x_pct,y_pct,sort_order,product_id)";

/** A look with its tags turned into product cards; tags on pieces that are not in the shop are left out. */
function toLookData(look: LookRow, all: Awaited<ReturnType<typeof fetchProducts>>): LookData {
  return {
    title: look.title,
    slug: look.slug,
    description: look.description,
    image: look.image_public_id,
    themeHex: look.collections?.theme_hex ?? null,
    hotspots: [...look.look_hotspots]
      .sort((a, b) => a.sort_order - b.sort_order)
      .flatMap((h) => {
        const p = all.find((o) => o.id === h.product_id);
        return p ? [{ id: h.id, x: Number(h.x_pct), y: Number(h.y_pct), product: toCard(p, all) }] : [];
      }),
  };
}

/** Product cards with the artisan who made each piece (used inside the cached Artisans loader). */
export async function fetchCatalogueForArtisans(): Promise<(ProductCardData & { artisanId: string | null })[]> {
  const all = await fetchProducts();
  return all.map((p) => ({ ...toCard(p, all), artisanId: p.artisan_id }));
}

/** The first shown look, for the homepage. */
export async function getFeaturedLook(): Promise<LookData | null> {
  return (await getLooks())[0] ?? null;
}

/** Every shown look, in the admin's order, for the Lookbook page. */
export async function getLooks(): Promise<LookData[]> {
  "use cache";
  cacheLife("minutes"); // stock changes with every sale: keep it fresh
  cacheTag("looks", "products");
  try {
    const { data, error } = await createPublicClient().from("looks").select(LOOK_SELECT).eq("is_published", true).order("sort_order").order("created_at");
    if (error) throw error;
    const all = await fetchProducts();
    return ((data ?? []) as unknown as LookRow[]).map((l) => toLookData(l, all)).filter((l) => l.hotspots.length > 0);
  } catch (e) {
    console.error("getLooks failed", e);
    return [];
  }
}

export type ExplorePages = { lookbook: boolean; reviews: boolean; journal: boolean; artisans: boolean };

/**
 * Which optional pages have something to show. The menu and footer link to Lookbook, Reviews,
 * Journal and Artisans only when they do: no empty pages, no placeholders.
 */
export async function getExplorePages(): Promise<ExplorePages> {
  "use cache";
  cacheLife("hours");
  cacheTag("looks", "reviews", "journal", "artisans");
  try {
    const db = createPublicClient();
    const has = async (q: PromiseLike<{ count: number | null }>) => ((await q).count ?? 0) > 0;
    const [lookbook, reviews, journal, artisans] = await Promise.all([
      has(db.from("looks").select("id", { count: "exact", head: true }).eq("is_published", true)),
      has(db.from("reviews").select("id", { count: "exact", head: true }).eq("status", "approved")),
      has(db.from("collections").select("id", { count: "exact", head: true }).eq("is_published", true)),
      has(db.from("artisans").select("id", { count: "exact", head: true }).eq("is_published", true)),
    ]);
    return { lookbook, reviews, journal, artisans };
  } catch {
    return { lookbook: false, reviews: false, journal: false, artisans: false };
  }
}

export type ReviewCard = { id: string; rating: number; title: string | null; body: string | null };

export async function getReviews(): Promise<{ count: number; latest: ReviewCard[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag("reviews");
  try {
    const { data, count, error } = await createPublicClient()
      .from("reviews")
      .select("id,rating,title,body", { count: "exact" })
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(3);
    if (error) throw error;
    return { count: count ?? 0, latest: (data ?? []) as ReviewCard[] };
  } catch {
    return { count: 0, latest: [] };
  }
}

export type JournalCard = { title: string; slug: string; excerpt: string | null; cover: string | null };

export async function getJournal(): Promise<JournalCard[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("journal");
  try {
    const { data, error } = await createPublicClient()
      .from("blog_posts")
      .select("title,slug,excerpt,cover_public_id")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(3);
    if (error) throw error;
    type Row = { title: string; slug: string; excerpt: string | null; cover_public_id: string | null };
    return ((data ?? []) as Row[]).map((r) => ({ title: r.title, slug: r.slug, excerpt: r.excerpt, cover: r.cover_public_id }));
  } catch {
    return [];
  }
}

export async function getMenuData(): Promise<MenuData> {
  "use cache";
  cacheLife("hours");
  cacheTag("menu", "products", "collections");
  try {
    const db = createPublicClient();
    const [cats, all, collections] = await Promise.all([
      db.from("categories").select("name,slug,department").eq("show_in_menu", true).order("sort_order"),
      fetchProducts(),
      getCollections(),
    ]);
    if (cats.error) throw cats.error;
    const families = (dept: "women" | "men") => [
      ...new Set(
        all
          .filter((p) => p.department === dept || p.department === "unisex")
          .map((p) => p.colour_family)
          .filter((f): f is string => Boolean(f)),
      ),
    ];
    return {
      categories: (cats.data ?? []) as MenuData["categories"],
      colours: [
        { department: "women", families: families("women") },
        { department: "men", families: families("men") },
      ],
      collections: collections.map((c) => ({ name: c.name, slug: c.slug, themeHex: c.themeHex })),
    };
  } catch (e) {
    console.error("getMenuData failed", e);
    return { categories: [], colours: [], collections: [] };
  }
}

export type Currency = { code: string; symbol: string; decimals: number; ratePerNgn: number; roundingStep: number };
const NGN: Currency = { code: "NGN", symbol: "₦", decimals: 0, ratePerNgn: 1, roundingStep: 1 };

/** Currencies the admin has switched on for display. Naira is always first and always present. */
export async function getDisplayCurrencies(): Promise<Currency[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("currencies");
  try {
    const { data, error } = await createPublicClient()
      .from("currencies")
      .select("code,symbol,decimals,rate_per_ngn,rounding_step")
      .eq("display_enabled", true)
      .order("sort_order");
    if (error) throw error;
    type Row = { code: string; symbol: string; decimals: number; rate_per_ngn: number; rounding_step: number };
    const others = ((data ?? []) as Row[])
      .filter((r) => r.code !== "NGN")
      .map((r) => ({ code: r.code, symbol: r.symbol, decimals: r.decimals, ratePerNgn: Number(r.rate_per_ngn), roundingStep: Number(r.rounding_step) }));
    return [NGN, ...others];
  } catch {
    return [NGN];
  }
}
