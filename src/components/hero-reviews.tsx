"use client";

import { useEffect, useState, useCallback } from "react";
import { TESTIMONIALS } from "@/lib/testimonials";
import { BUSINESS } from "@/lib/business";

const AUTOPLAY_MS = 5000;

export function HeroReviews() {
  const count = TESTIMONIALS.length;
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const go = useCallback(
    (dir: number) => setIndex((i) => (i + dir + count) % count),
    [count],
  );

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), AUTOPLAY_MS);
    return () => clearTimeout(t);
  }, [index, paused, count]);

  const current = TESTIMONIALS[index];

  return (
    <div
      className="mt-12 max-w-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center gap-3">
        <span className="text-accent text-base tracking-wide" aria-label="5 étoiles">
          ★★★★★
        </span>
        <a
          href={BUSINESS.googleReviewUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm text-white/60 hover:text-white/90 transition"
        >
          5,0 / 5 · 70+ avis Google
        </a>
      </div>

      <div className="mt-3 min-h-[92px]">
        <blockquote
          key={index}
          className="text-white/90 text-[15px] sm:text-base leading-relaxed animate-[fadeIn_0.5s_ease]"
        >
          « {current.text} »
        </blockquote>
        <div className="mt-3 flex items-center justify-between gap-4">
          <span className="text-sm text-white/55">
            — {current.name}
            {current.vehicle ? ` · ${current.vehicle}` : ""}
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label="Avis précédent"
              className="w-8 h-8 rounded-full border border-white/25 text-white/70 flex items-center justify-center hover:bg-white/10 hover:text-white transition"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label="Avis suivant"
              className="w-8 h-8 rounded-full border border-white/25 text-white/70 flex items-center justify-center hover:bg-white/10 hover:text-white transition"
            >
              ›
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
