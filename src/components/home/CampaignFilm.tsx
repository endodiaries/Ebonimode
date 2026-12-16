"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "@/components/icons";

const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;

/**
 * A collection's campaign film (owner, 16 Dec 2026, after neimil.com): the upright film in a
 * rounded frame beside a dark tile with a short line and a link, like the collection mosaic. The collection's name is
 * not repeated here; the row of pieces beneath carries it. The film plays muted and looped only
 * while it is on screen; it never autoplays with reduced motion or Save-Data on, and a round
 * button pauses it (anything moving longer than five seconds needs one).
 */
export function CampaignFilm({
  publicId,
  title,
  line,
  href,
  linkLabel,
}: {
  publicId: string;
  title: string;
  line?: string;
  href: string;
  linkLabel: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const saveData =
      (navigator as Navigator & { connection?: { saveData?: boolean } })
        .connection?.saveData === true;
    if (reduce || saveData) return; // the poster shows; the play button still works
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.35 },
    );
    io.observe(video);
    return () => io.disconnect();
  }, []);

  if (!cloud) return null;
  const base = `https://res.cloudinary.com/${cloud}/video/upload`;
  const toggle = () => {
    const v = ref.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  return (
    <section className="gutter pt-[clamp(4rem,2.75rem+4vw,7rem)]" aria-label={`${title}: the campaign film`}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="relative aspect-[4/5] overflow-hidden rounded-card bg-night" data-zoom>
          <video
            ref={ref}
            className="absolute inset-0 h-full w-full object-cover"
            poster={`${base}/so_18,w_1000,q_auto,f_auto/${publicId}.jpg`}
            muted
            loop
            playsInline
            preload="none"
            aria-label={`Campaign film: ${title}`}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
          >
            <source src={`${base}/w_900,q_auto,vc_auto/${publicId}.mp4`} type="video/mp4" />
          </video>
          <button
            type="button"
            onClick={toggle}
            className="absolute right-4 bottom-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-ivory/90 text-ink transition-opacity duration-150 hover:opacity-80"
            aria-label={playing ? "Pause film" : "Play film"}
          >
            {playing ? <PauseIcon size={16} /> : <PlayIcon size={16} />}
          </button>
        </div>
        <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-card bg-night px-8 py-12 text-center text-ivory md:px-16" data-reveal>
          {line && <p className="max-w-md font-display text-2xl leading-snug text-balance md:text-3xl md:leading-tight">{line}</p>}
          <Link href={href} className="text-link label mt-8 inline-block hover:text-ivory hover:opacity-80">
            {linkLabel}
          </Link>
        </div>
      </div>
    </section>
  );
}
