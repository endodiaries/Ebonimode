"use client";

import { useEffect, useRef, useState } from "react";

type Value = { title: string; body: string };

/**
 * About page values, one at a time with arrows (after neimil.com, owner 15 Dec 2026).
 * A snap rail, so touch swipes work without any script; the arrows step one value.
 */
export function ValuesSlider({
  values,
  labelledBy,
}: {
  values: readonly Value[];
  labelledBy: string;
}) {
  const rail = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const measure = () =>
      setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", measure, { passive: true });
    return () => el.removeEventListener("scroll", measure);
  }, []);

  const go = (step: number) => {
    const el = rail.current;
    if (!el) return;
    const next = Math.min(values.length - 1, Math.max(0, index + step));
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    el.scrollTo({
      left: next * el.clientWidth,
      behavior: reduce ? "auto" : "smooth",
    });
    setIndex(next);
  };

  const arrow =
    "tap grid size-11 place-items-center rounded-full cursor-pointer border border-ink/20 transition-colors hover:border-ink disabled:cursor-default disabled:opacity-35 disabled:hover:border-ink/20";

  return (
    <div className="md:max-w-[calc(50%-1.5rem)]">
      <div className="flex items-center justify-between gap-4">
        <p className="text-ink-soft tabular-nums" aria-live="polite">
          {index + 1} / {values.length}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={arrow}
            onClick={() => go(-1)}
            disabled={index === 0}
            aria-label="Previous value"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            className={arrow}
            onClick={() => go(1)}
            disabled={index === values.length - 1}
            aria-label="Next value"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
      <ol
        ref={rail}
        aria-labelledby={labelledBy}
        className="mt-6 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {values.map((v, i) => (
          <li
            key={v.title}
            className="w-full shrink-0 snap-start"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${values.length}`}
          >
            <h3 className="font-display text-2xl text-balance md:text-3xl">
              {v.title}
            </h3>
            <p className="mt-4 max-w-xl text-pretty">{v.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
