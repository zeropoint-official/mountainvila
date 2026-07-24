"use client";

import { useEffect, useRef, useState } from "react";

const TRACK_VH = 560; // total pinned track height
const SMOOTH = 0.14; // rAF lerp — same cinematic lag family as the hero
const EXPAND_END = 0.22; // the clipped frame reaches full-bleed here
const FADE_W = 0.4; // chapter crossfade width, in segment units

// The hero ends on a small shrunken card — this section answers it by
// opening on a small clipped frame that expands to full-bleed.
const CLIP_Y = 32; // initial clip inset, % vertical
const CLIP_X = 35; // initial clip inset, % horizontal

const CHAPTERS = [
  {
    src: "/hero/frames/sequence09v2/frame_001.jpg",
    alt: "Storm clouds pouring over the granite cliff face",
    index: "01",
    title: "The Approach",
    body: "There is no road. Arrival is by air, over a valley that has never been fenced.",
  },
  {
    src: "/hero/frames/sequence09v2/frame_165.jpg",
    alt: "The residence cantilevered from the cliff, windows lit at dusk",
    index: "02",
    title: "The Residence",
    body: "Five suites cantilevered from the cliff face, each window set flush with the rock that shields it.",
  },
  {
    src: "/hero/frames/sequence09v2/frame_288.jpg",
    alt: "The hearth room carved into raw stone, fire lit",
    index: "03",
    title: "The Hearth",
    body: "The deepest room in the house — carved, not built. A fire burns where the drill stopped.",
  },
];

// Altitude readout: falls during the approach, then holds when the story
// moves inside the rock — the number stops, the mountain takes over.
const ALT_START = 3120;
const ALT_HOLD = 2740;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export default function ChapterDescent() {
  const trackRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const frameLabelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const endDimRef = useRef<HTMLDivElement>(null);
  const gaugeRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const textRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const markerRef = useRef<HTMLDivElement>(null);
  const altValRef = useRef<HTMLSpanElement>(null);
  const altLabelRef = useRef<HTMLSpanElement>(null);
  const [isStatic, setIsStatic] = useState<boolean | null>(null);

  useEffect(() => {
    const mq = window.matchMedia(
      "(max-width: 767px), (prefers-reduced-motion: reduce)"
    );
    const update = () => setIsStatic(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (isStatic !== false) return;
    const track = trackRef.current;
    if (!track) return;

    let rafId = 0;
    let running = false;
    let cur = 0;
    let lastAlt = -1;
    let insideRock = false;

    const rawProgress = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      if (scrollable <= 0) return 0;
      return clamp01(-rect.top / scrollable);
    };

    const loop = () => {
      const raw = rawProgress();
      cur += (raw - cur) * SMOOTH;
      if (Math.abs(raw - cur) < 0.0004) cur = raw;

      // ---- Phase 1: the clipped frame expands to full-bleed ----
      const expandT = smoothstep(clamp01(cur / EXPAND_END));
      if (clipRef.current) {
        const iy = CLIP_Y * (1 - expandT);
        const ix = CLIP_X * (1 - expandT);
        clipRef.current.style.clipPath = `inset(${iy}% ${ix}% ${iy}% ${ix}%)`;
      }
      if (frameLabelRef.current) {
        // The caption around the small frame retreats as it grows.
        const o = 1 - clamp01((cur - 0.06) / 0.1);
        frameLabelRef.current.style.opacity = String(o);
        frameLabelRef.current.style.letterSpacing = `${0.34 + 0.2 * expandT}em`;
      }
      if (scrimRef.current) {
        scrimRef.current.style.opacity = String(expandT);
      }
      if (gaugeRef.current) {
        gaugeRef.current.style.opacity = String(expandT);
      }

      // ---- Phase 2: chapters ----
      const cp = clamp01((cur - EXPAND_END) / (1 - EXPAND_END));
      const seg = cp * CHAPTERS.length; // [0, 3]

      CHAPTERS.forEach((_, i) => {
        const img = imgRefs.current[i];
        if (img) {
          const o = i === 0 ? 1 : clamp01((seg - (i - FADE_W / 2)) / FADE_W);
          // Slow vertical drift through each chapter keeps the still alive.
          const local = clamp01(seg - i + (i === 0 ? 1 : 0));
          const drift = (0.5 - clamp01(local)) * 4;
          const scale = i === 0 ? 1.18 - 0.1 * expandT : 1.08;
          img.style.opacity = String(o);
          img.style.transform = `translateY(${drift}%) scale(${scale})`;
        }
        const text = textRefs.current[i];
        const title = titleRefs.current[i];
        const d = Math.abs(seg - (i + 0.5));
        let presence = clamp01(1 - (d - 0.22) / 0.28);
        if (i === 0) presence *= expandT; // don't show chapter I mid-expand
        if (text) {
          text.style.opacity = String(presence);
          text.style.transform = `translateY(${(1 - presence) * 30}px)`;
        }
        if (title) {
          title.style.transform = `translateY(${(1 - smoothstep(presence)) * 112}%)`;
        }
      });

      // ---- Altitude gauge ----
      if (markerRef.current) {
        markerRef.current.style.top = `${8 + 84 * cp}%`;
      }
      const alt = Math.round(
        ALT_START + (ALT_HOLD - ALT_START) * smoothstep(clamp01(cp / 0.6))
      );
      if (altValRef.current && alt !== lastAlt) {
        lastAlt = alt;
        altValRef.current.textContent = alt.toLocaleString("en-US");
      }
      const nowInside = seg > 2;
      if (altLabelRef.current && nowInside !== insideRock) {
        insideRock = nowInside;
        altLabelRef.current.textContent = nowInside
          ? "inside the mountain"
          : "metres above sea level";
      }

      // Dim the hearth toward the end so the next section takes over softly.
      if (endDimRef.current) {
        endDimRef.current.style.opacity = String(
          0.55 * smoothstep(clamp01((cur - 0.88) / 0.12))
        );
      }

      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!running) {
        running = true;
        rafId = requestAnimationFrame(loop);
      }
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    const io = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { rootMargin: "100px" }
    );
    io.observe(track);
    return () => {
      stop();
      io.disconnect();
    };
  }, [isStatic]);

  // Mobile / reduced-motion: plain stacked chapters, no pinning.
  if (isStatic) {
    return (
      <section id="residences" className="bg-zinc-950">
        {CHAPTERS.map((ch) => (
          <div key={ch.index} className="pb-20">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={ch.src}
              alt={ch.alt}
              className="h-[60svh] w-full object-cover"
            />
            <div className="px-6 pt-10">
              <p className="text-[11px] font-medium uppercase tracking-[0.4em] text-zinc-500">
                {ch.index}
              </p>
              <h2
                className="mt-3 text-4xl font-light text-zinc-50"
                style={{ fontFamily: "var(--font-display, serif)" }}
              >
                {ch.title}
              </h2>
              <p className="mt-4 max-w-md text-base leading-7 text-zinc-400">
                {ch.body}
              </p>
            </div>
          </div>
        ))}
      </section>
    );
  }

  return (
    <div
      id="residences"
      ref={trackRef}
      className="relative bg-zinc-950"
      style={{ height: `${TRACK_VH}vh` }}
    >
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-zinc-950">
        {/* Caption around the small frame — retreats as the frame grows */}
        <div
          ref={frameLabelRef}
          className="pointer-events-none absolute inset-0 z-30 flex select-none flex-col items-center justify-between py-[24vh]"
        >
          <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-zinc-500">
            Chapter one — the approach
          </p>
          <p className="text-[10px] font-medium uppercase tracking-[0.34em] text-zinc-600">
            45.97° N · 7.65° E
          </p>
        </div>

        {/* Clipped frame — everything cinematic lives inside */}
        <div
          ref={clipRef}
          className="absolute inset-0 will-change-[clip-path]"
          style={{
            clipPath: `inset(${CLIP_Y}% ${CLIP_X}% ${CLIP_Y}% ${CLIP_X}%)`,
          }}
        >
          {CHAPTERS.map((ch, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={ch.index}
              ref={(el) => {
                imgRefs.current[i] = el;
              }}
              src={ch.src}
              alt={ch.alt}
              className="absolute inset-0 h-full w-full object-cover will-change-transform"
              style={{
                opacity: i === 0 ? 1 : 0,
                transform: "scale(1.18)",
                zIndex: i,
              }}
            />
          ))}
          {/* Legibility scrim — only once the frame is full-bleed */}
          <div
            ref={scrimRef}
            className="pointer-events-none absolute inset-0 opacity-0"
            style={{
              zIndex: 10,
              background:
                "linear-gradient(to top, rgba(9,9,11,0.85) 0%, rgba(9,9,11,0.25) 34%, transparent 55%), linear-gradient(to bottom, rgba(9,9,11,0.5) 0%, transparent 22%)",
            }}
          />
          <div
            ref={endDimRef}
            className="pointer-events-none absolute inset-0 bg-zinc-950 opacity-0"
            style={{ zIndex: 11 }}
          />
        </div>

        {/* Chapter text — bottom left, masked title reveals */}
        {CHAPTERS.map((ch, i) => (
          <div
            key={ch.index}
            ref={(el) => {
              textRefs.current[i] = el;
            }}
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-10 pb-[10vh] will-change-transform md:px-20"
            style={{ opacity: 0 }}
          >
            <div className="flex items-baseline gap-5">
              <span
                className="text-xs font-medium tabular-nums tracking-[0.3em]"
                style={{ color: "#e6c987" }}
              >
                {ch.index}
              </span>
              <span className="h-px w-12 self-center bg-zinc-600" />
              <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-zinc-500">
                {ch.index === "03" ? "carved into rock" : "aerie · valais"}
              </span>
            </div>
            <div className="mt-4 overflow-hidden">
              <span
                ref={(el) => {
                  titleRefs.current[i] = el;
                }}
                className="block text-6xl font-light leading-[1.08] will-change-transform md:text-8xl"
                style={{
                  fontFamily: "var(--font-display, serif)",
                  color: "#e8e0d0",
                  transform: "translateY(112%)",
                }}
              >
                {ch.title}
              </span>
            </div>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-zinc-400">
              {ch.body}
            </p>
          </div>
        ))}

        {/* Altitude gauge — the readout falls with the descent, then holds */}
        <div
          ref={gaugeRef}
          className="pointer-events-none absolute inset-y-[14%] right-10 z-20 hidden w-px opacity-0 md:block"
          style={{ background: "rgba(232,224,208,0.16)" }}
        >
          {Array.from({ length: 9 }).map((_, i) => (
            <div
              key={i}
              className="absolute right-0 h-px w-2"
              style={{
                top: `${(i / 8) * 100}%`,
                background: "rgba(232,224,208,0.26)",
              }}
            />
          ))}
          <div
            ref={markerRef}
            className="absolute right-0 flex translate-x-1/2 items-center will-change-[top]"
            style={{ top: "8%" }}
          >
            <div className="absolute right-4 flex -translate-y-1/2 flex-col items-end whitespace-nowrap">
              <span
                ref={altValRef}
                className="text-2xl font-light tabular-nums"
                style={{
                  fontFamily: "var(--font-display, serif)",
                  color: "#e6c987",
                }}
              >
                3,120
              </span>
              <span
                ref={altLabelRef}
                className="mt-1 text-[9px] font-medium uppercase tracking-[0.3em] text-zinc-500"
              >
                metres above sea level
              </span>
            </div>
            <div
              className="h-2 w-2 -translate-y-1/2 rounded-full"
              style={{
                background: "#e6c987",
                boxShadow: "0 0 8px rgba(230,201,135,0.6)",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
