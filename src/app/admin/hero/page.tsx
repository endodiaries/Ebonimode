import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SlideRowControls } from "@/components/admin/SlideEditor";
import { AdminTitle } from "@/components/admin/ui";
import { CldImage } from "@/components/brand/CldImage";
import { HERO_SLOTS, getAdminSlides, type AdminSlideRow } from "@/lib/admin/merch";
import { cloudinaryEnabled } from "@/lib/cloudinary";

export const metadata: Metadata = { title: "Homepage slides" };

const lagosDay = (iso: string) => new Date(iso).toLocaleDateString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric" });

export default function AdminHeroPage({ searchParams }: PageProps<"/admin/hero">) {
  return (
    <>
      <AdminTitle title="Homepage slides" sub={`The big slideshow at the top of the homepage. It shows the first ${HERO_SLOTS} slides that are on, in this order.`} />
      <Suspense fallback={<div className="h-96 animate-pulse bg-sand" aria-hidden="true" />}>
        <List searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** What the admin needs to know about each slide, in one chip. */
function status(s: AdminSlideRow, slot: number | null, photoMode: boolean): { label: string; cls: string } {
  if (!s.on) return { label: "Off", cls: "bg-ink/8 text-ink" };
  if (photoMode && s.photos.length === 0) return { label: "Not shown: the photo slides are in use", cls: "bg-ink/8 text-ink" };
  if (!s.live && s.startsAt && Date.parse(s.startsAt) > Date.now()) return { label: `Starts ${lagosDay(s.startsAt)}`, cls: "bg-gold/15 text-ink" };
  if (!s.live) return { label: "Ended", cls: "bg-ink/8 text-ink" };
  if (slot === null) return { label: `On, but only the first ${HERO_SLOTS} show`, cls: "bg-tangerine/15 text-chestnut" };
  return { label: `On the homepage, ${slot}`, cls: "bg-emerald/12 text-emerald-deep" };
}

async function List({ searchParams }: { searchParams: PageProps<"/admin/hero">["searchParams"] }) {
  const [sp, slides] = await Promise.all([searchParams, getAdminSlides()]);
  // Which homepage position each live slide takes (getHeroSlides shows the first seven).
  // When any slide has photos, the homepage uses the full-screen photo hero with only those slides.
  const photoMode = slides.some((s) => s.on && s.photos.length > 0);
  let n = 0;
  const slots = new Map(slides.map((s) => [s.id, s.live && (!photoMode || s.photos.length > 0) && n < HERO_SLOTS ? ++n : null]));
  const showing = [...slots.values()].filter(Boolean).length;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-ink-soft">
          {showing} of {HERO_SLOTS} places in use. {showing === 0 && "With no slides on, the homepage opens on the new arrivals."}
        </p>
        <Link href="/admin/hero/new" className="btn">
          Add a slide
        </Link>
      </div>
      {sp.deleted && <p className="mt-6 border border-emerald/30 bg-emerald/5 p-4">Slide deleted.</p>}
      <ul className="mt-8 divide-y divide-ink/10 border-y border-ink/10">
        {slides.map((s, i) => {
          const st = status(s, slots.get(s.id) ?? null, photoMode);
          const name = s.pieceName ?? (s.photos.length ? `photo slide ${i + 1}` : s.headline || `slide ${i + 1}`);
          const thumb = s.photos[0] ?? s.image;
          const placeholder = thumb.startsWith("placeholder/") || thumb.startsWith("/");
          return (
            <li key={s.id} className={`flex flex-col gap-4 py-5 md:flex-row md:items-center md:justify-between ${s.on ? "" : "opacity-75"}`}>
              <Link href={`/admin/hero/${s.id}`} className="group flex min-w-0 items-center gap-4">
                <span className="relative block h-24 w-20 shrink-0 overflow-hidden border border-ink/10" style={{ background: s.bgHex }}>
                  {!placeholder && cloudinaryEnabled && <CldImage publicId={thumb} alt="" sizes="5rem" className={s.photos.length ? "object-cover" : "object-contain object-bottom"} />}
                </span>
                <span className="min-w-0">
                  <span className="block font-medium group-hover:underline">{s.pieceName ?? (s.photos.length ? `Photo slide${s.collectionName ? `: ${s.collectionName}` : ""}` : "No piece chosen")}</span>
                  {s.headline && <span className="block text-base text-ink-soft">“{s.headline}”</span>}
                  <span className="mt-1 flex flex-wrap items-center gap-2">
                    <span className={`px-2 py-0.5 text-sm font-medium ${st.cls}`}>{st.label}</span>
                    {s.pieceName && !s.pieceShown && <span className="text-sm text-chestnut">Piece hidden from the shop</span>}
                    {!s.pieceName && s.photos.length === 0 && <span className="text-sm text-chestnut">{s.image.startsWith("placeholder/photo") ? "Add photos" : "Choose a piece"}</span>}
                  </span>
                </span>
              </Link>
              <div className="flex flex-wrap items-center gap-3">
                <SlideRowControls id={s.id} name={name} on={s.on} first={i === 0} last={i === slides.length - 1} />
                <Link href={`/admin/hero/${s.id}`} className="btn btn-outline h-11 min-h-0">
                  Edit
                </Link>
              </div>
            </li>
          );
        })}
        {slides.length === 0 && <li className="py-10 text-center">No slides yet.</li>}
      </ul>
    </>
  );
}
