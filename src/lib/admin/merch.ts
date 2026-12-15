import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/**
 * Admin reads for collections and homepage slides. Like the other admin reads, each checks for
 * an admin itself and is never cached, so the admin always sees the live state.
 */

/** How many slides the homepage shows (getHeroSlides takes the first seven that are on). */
export const HERO_SLOTS = 7;

type PieceRow = {
  id: string;
  name: string;
  status: string;
  department: string;
  product_images: { cloudinary_public_id: string; sort_order: number }[];
};

export type PieceOption = { id: string; name: string; shown: boolean; department: string; image: string | null };

const mainImage = (imgs: { cloudinary_public_id: string; sort_order: number }[]) =>
  [...imgs].sort((a, b) => a.sort_order - b.sort_order)[0]?.cloudinary_public_id ?? null;

const toPiece = (p: PieceRow): PieceOption => ({
  id: p.id,
  name: p.name,
  shown: p.status === "published",
  department: p.department,
  image: mainImage(p.product_images),
});

async function allPieces(db: Awaited<ReturnType<typeof createClient>>): Promise<PieceOption[]> {
  const { data } = await db
    .from("products")
    .select("id,name,status,department,product_images(cloudinary_public_id,sort_order)")
    .neq("status", "archived")
    .order("name");
  return ((data ?? []) as unknown as PieceRow[]).map(toPiece);
}

/* ─────────────────────────── Collections ─────────────────────────── */

export type AdminCollectionRow = {
  id: string;
  name: string;
  slug: string;
  shown: boolean;
  themeHex: string | null;
  banner: string | null;
  hasFilm: boolean;
  pieces: number;
  shownPieces: number;
};

export async function getAdminCollections(): Promise<AdminCollectionRow[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("collections")
    .select("id,name,slug,is_published,theme_hex,banner_public_id,banner_video_public_id,product_collections(products(status))")
    .order("sort_order")
    .order("created_at");
  type Row = {
    id: string;
    name: string;
    slug: string;
    is_published: boolean;
    theme_hex: string | null;
    banner_public_id: string | null;
    banner_video_public_id: string | null;
    product_collections: { products: { status: string } | null }[];
  };
  return ((data ?? []) as unknown as Row[]).map((c) => ({
    id: c.id,
    name: c.name,
    slug: c.slug,
    shown: c.is_published,
    themeHex: c.theme_hex,
    banner: c.banner_public_id,
    hasFilm: Boolean(c.banner_video_public_id),
    pieces: c.product_collections.filter((l) => l.products && l.products.status !== "archived").length,
    shownPieces: c.product_collections.filter((l) => l.products?.status === "published").length,
  }));
}

export type EditableCollection = {
  id: string;
  name: string;
  slug: string;
  description: string;
  filmNote: string;
  story: string;
  themeHex: string;
  shown: boolean;
  banner: string | null;
  film: string | null;
  pieceIds: string[];
};

export async function getCollectionForEdit(id: string): Promise<{ collection: EditableCollection; pieces: PieceOption[] } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: c }, pieces] = await Promise.all([
    db
      .from("collections")
      .select("id,name,slug,description,story,film_note,theme_hex,is_published,banner_public_id,banner_video_public_id,product_collections(product_id,sort_order)")
      .eq("id", id)
      .maybeSingle(),
    allPieces(db),
  ]);
  if (!c) return null;
  type Row = {
    id: string;
    name: string;
    slug: string;
    description: string | null;
    film_note: string | null;
    story: string | null;
    theme_hex: string | null;
    is_published: boolean;
    banner_public_id: string | null;
    banner_video_public_id: string | null;
    product_collections: { product_id: string; sort_order: number }[];
  };
  const r = c as unknown as Row;
  return {
    collection: {
      id: r.id,
      name: r.name,
      slug: r.slug,
      description: r.description ?? "",
      filmNote: r.film_note ?? "",
      story: r.story ?? "",
      themeHex: r.theme_hex ?? "#EFE6D8",
      shown: r.is_published,
      banner: r.banner_public_id,
      film: r.banner_video_public_id,
      pieceIds: [...r.product_collections].sort((a, b) => a.sort_order - b.sort_order).map((l) => l.product_id),
    },
    pieces,
  };
}

/* ─────────────────────────── Homepage slides ─────────────────────────── */

export type AdminSlideRow = {
  id: string;
  on: boolean;
  /** On, and inside its date range (if it has one). */
  live: boolean;
  bgHex: string;
  headline: string;
  image: string;
  pieceName: string | null;
  pieceShown: boolean;
  collectionName: string | null;
  startsAt: string | null;
  endsAt: string | null;
  /** Photos for the full-screen hero; a slide with none is a cut-out slide. */
  photos: string[];
};

type SlideRow = {
  id: string;
  is_active: boolean;
  bg_hex: string;
  tagline: string | null;
  model_public_id: string;
  starts_at: string | null;
  ends_at: string | null;
  collection_id: string | null;
  product_id: string | null;
  photos: string[] | null;
  wide_photo: string | null;
  blurb: string | null;
  department: "women" | "men" | null;
  collections: { name: string } | null;
  products: { name: string; status: string } | null;
};

export async function getAdminSlides(): Promise<AdminSlideRow[]> {
  await requireAdmin();
  const db = await createClient();
  const { data } = await db
    .from("hero_slides")
    .select("id,is_active,bg_hex,tagline,model_public_id,starts_at,ends_at,collection_id,product_id,photos,collections(name),products(name,status)")
    .order("sort_order")
    .order("created_at");
  const now = Date.now();
  return ((data ?? []) as unknown as SlideRow[]).map((s) => ({
    id: s.id,
    on: s.is_active,
    live: s.is_active && (!s.starts_at || Date.parse(s.starts_at) <= now) && (!s.ends_at || Date.parse(s.ends_at) >= now),
    bgHex: s.bg_hex,
    headline: s.tagline ?? "",
    image: s.model_public_id,
    pieceName: s.products?.name ?? null,
    pieceShown: s.products?.status === "published",
    collectionName: s.collections?.name ?? null,
    startsAt: s.starts_at,
    endsAt: s.ends_at,
    photos: s.photos ?? [],
  }));
}

export type EditableSlide = {
  id: string;
  on: boolean;
  bgHex: string;
  headline: string;
  image: string;
  productId: string | null;
  collectionId: string | null;
  startsAt: string | null;
  endsAt: string | null;
  photos: string[];
  widePhoto: string | null;
  blurb: string;
  department: "women" | "men" | null;
};

export type SlideFormOptions = {
  pieces: PieceOption[];
  collections: { id: string; name: string; shown: boolean }[];
  /** Photos of the chosen piece, so the admin can pick which one stands on the slide. */
  piecePhotos: string[];
};

export async function getSlideForEdit(id: string): Promise<{ slide: EditableSlide; options: SlideFormOptions } | null> {
  await requireAdmin();
  const db = await createClient();
  const [{ data: s }, pieces, { data: cols }] = await Promise.all([
    db.from("hero_slides").select("id,is_active,bg_hex,tagline,model_public_id,starts_at,ends_at,collection_id,product_id,photos,wide_photo,blurb,department").eq("id", id).maybeSingle(),
    allPieces(db),
    db.from("collections").select("id,name,is_published").order("sort_order"),
  ]);
  if (!s) return null;
  const r = s as unknown as Omit<SlideRow, "collections" | "products">;
  let piecePhotos: string[] = [];
  if (r.product_id) {
    const { data: imgs } = await db.from("product_images").select("cloudinary_public_id,sort_order").eq("product_id", r.product_id).order("sort_order");
    piecePhotos = (imgs ?? []).map((i) => i.cloudinary_public_id as string);
  }
  return {
    slide: {
      id: r.id,
      on: r.is_active,
      bgHex: r.bg_hex,
      headline: r.tagline ?? "",
      image: r.model_public_id,
      productId: r.product_id,
      collectionId: r.collection_id,
      startsAt: r.starts_at,
      endsAt: r.ends_at,
      photos: r.photos ?? [],
      widePhoto: r.wide_photo,
      blurb: r.blurb ?? "",
      department: r.department,
    },
    options: {
      pieces,
      collections: (cols ?? []).map((c) => ({ id: c.id as string, name: c.name as string, shown: c.is_published as boolean })),
      piecePhotos,
    },
  };
}

/** Pieces that can stand on a new slide: those with at least one photo. */
export async function getSlidePieceOptions(): Promise<PieceOption[]> {
  await requireAdmin();
  const db = await createClient();
  return (await allPieces(db)).filter((p) => p.image);
}
