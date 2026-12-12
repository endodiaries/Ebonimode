"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";
import { cloudinaryLoader } from "@/lib/cloudinary";
import type { HeroSlide } from "@/lib/data/home";

/**
 * The full-screen photo hero (owner, 12 Dec 2026; references: Balmoral, Neimil). Photos fill the
 * screen edge to edge with the header laid over them in ivory. Phones show the slide's first
 * photo; larger screens show its wide photo, or its portrait photos side by side. Bottom left:
 * where the slide comes from and a link to discover it, then Shop Women and Shop Men; bottom
 * right on larger screens: a short text. Slides crossfade; a pause button stays (WCAG 2.2.2);
 * with reduced motion nothing moves on its own.
 */
export function PhotoHero({ slides }: { slides: HeroSlide[] }) {
  const count = slides.length;
  const [index, setIndex] = useState(0);
  // Photos load for slides shown so far plus the next one, so the first slide loads alone.
  const [seen, setSeen] = useState(() => new Set([0, 1 % count]));
  const [playing, setPlaying] = useState(true);

  const go = (n: number) => {
    const next = ((n % count) + count) % count;
    setIndex(next);
    setSeen((s) => new Set(s).add(next).add((next + 1) % count));
  };
  const active = slides[index];

  return (
    <section aria-roledescription="carousel" aria-label="Featured" className="photo-hero relative isolate h-[100svh] min-h-[32rem] overflow-hidden bg-ink text-ivory">
      {slides.map((s, i) => {
        const load = seen.has(i);
        const first = i === 0;
        const img = (publicId: string, sizes: string, className = "") => (
          <Image
            src={publicId}
            alt=""
            fill
            sizes={sizes}
            loader={cloudinaryLoader}
            className={`object-cover ${className}`}
            // The first photo is the largest thing on the page: it loads first; the rest wait their turn.
            preload={first}
            fetchPriority={first ? "high" : "auto"}
            loading={first ? "eager" : "lazy"}
          />
        );
        return (
          <div key={s.id} className="photo-hero-slide absolute inset-0" data-active={i === index ? "" : undefined} aria-hidden={i !== index}>
            {load && (
              <>
                {/* Phones: the first photo, full screen. */}
                <div className="absolute inset-0 md:hidden">{img(s.photos[0], "100vw", "object-[50%_25%]")}</div>
                {/* Larger screens: the wide photo, or the portraits side by side. */}
                <div className="absolute inset-0 hidden md:flex">
                  {s.widePhoto ? (
                    <div className="relative flex-1">{img(s.widePhoto, "100vw")}</div>
                  ) : (
                    s.photos.map((p) => (
                      <div key={p} className="relative flex-1">
                        {img(p, `${Math.round(100 / s.photos.length)}vw`, "object-[50%_25%]")}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        );
      })}

      {/* Shade at the top for the header and at the bottom for the words. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] bg-[linear-gradient(to_bottom,rgb(20_14_11/0.6),rgb(20_14_11/0.25)_14%,transparent_28%,transparent_45%,rgb(20_14_11/0.7))]" />

      <div className="gutter absolute inset-x-0 bottom-0 z-[2] flex flex-col gap-8 pb-8 md:flex-row md:items-end md:justify-between md:pb-12">
        <div key={active.id} className="photo-hero-copy photo-hero-text max-w-xl">
          {active.context && <p className="font-display text-3xl leading-tight text-balance md:text-5xl">{active.context}</p>}
          {active.discoverHref && (
            <Link href={active.discoverHref} className="mt-3 inline-block text-base underline decoration-1 underline-offset-[6px] hover:decoration-2">
              {active.discoverLabel}
            </Link>
          )}
          <div className="mt-7 flex gap-3">
            <Link href="/women" className="photo-hero-btn photo-hero-btn-solid flex-1 sm:flex-none">
              Shop Women
            </Link>
            <Link href="/men" className="photo-hero-btn flex-1 sm:flex-none">
              Shop Men
            </Link>
          </div>
        </div>

        <div className="md:mb-1 md:max-w-sm">
          {active.blurb && (
            <p key={`b-${active.id}`} className="photo-hero-copy photo-hero-text hidden text-base leading-relaxed text-ivory md:block">
              {active.blurb}
            </p>
          )}
        </div>
      </div>

      {count > 1 && (
        <>
          {/* The pause button sits top right, under the header, clear of the words and buttons. */}
          <button
            type="button"
            className="gutter absolute top-[calc(var(--header-h)+0.75rem)] right-0 z-[2] flex h-11 cursor-pointer items-center justify-center motion-reduce:hidden"
            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </button>
          {/* Invisible timer: its CSS animation sets the pace, so pausing it pauses the slideshow,
              and reduced motion (animation: none) turns autoplay off. */}
          <span
            key={`timer-${index}`}
            className="photo-hero-timer"
            aria-hidden="true"
            style={{ animationPlayState: playing ? "running" : "paused" }}
            onAnimationEnd={() => go(index + 1)}
          />
        </>
      )}

      <p className="sr-only" aria-live="polite">
        {playing ? "" : `Slide ${index + 1} of ${count}${active.context ? `: ${active.context}` : ""}`}
      </p>
    </section>
  );
}
