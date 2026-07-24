"use client";

import { useEffect, useRef, useState } from "react";

const TRACK_VH = 380; // total pinned track height
const SMOOTH = 0.14;
const WORDS_END = 0.42; // last word fully lit here
const EXIT_START = 0.52; // statement starts leaving
const FINALE_START = 0.6; // wordmark starts rising
const BG_SRC = "/hero/frames/clouds/frame_100.jpg";
const MOUNTAIN_SRC = "/hero/mountainLayer.png";

// Gold-italic accent lands on the closing beat.
const WORDS: { text: string; accent?: boolean }[] = [
  { text: "Above" },
  { text: "the" },
  { text: "weather," },
  { text: "behind" },
  { text: "a" },
  { text: "metre" },
  { text: "of" },
  { text: "granite," },
  { text: "the" },
  { text: "loudest" },
  { text: "thing" },
  { text: "left" },
  { text: "is" },
  { text: "the", accent: true },
  { text: "fire.", accent: true },
];

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smoothstep = (t: number) => t * t * (3 - 2 * t);

export default function ManifestoOutro() {
  const trackRef = useRef<HTMLDivElement>(null);
  const bgRef = useRef<HTMLImageElement>(null);
  const statementRef = useRef<HTMLDivElement>(null);
  const wordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const ruleRef = useRef<HTMLDivElement>(null);
  const footerRowRef = useRef<HTMLDivElement>(null);
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const mountainRef = useRef<HTMLImageElement>(null);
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

      if (bgRef.current) {
        bgRef.current.style.transform = `scale(${1.18 - 0.16 * cur})`;
      }

      // ---- Statement: words sharpen out of the fog one by one ----
      const lit = clamp01(cur / WORDS_END) * WORDS.length;
      wordRefs.current.forEach((el, j) => {
        if (!el) return;
        const t = smoothstep(clamp01(lit - j));
        el.style.opacity = String(0.08 + 0.92 * t);
        el.style.filter = `blur(${(1 - t) * 7}px)`;
        el.style.transform = `translateY(${(1 - t) * 0.35}em)`;
      });

      // Statement drifts up and out before the finale.
      const exitT = smoothstep(clamp01((cur - EXIT_START) / 0.16));
      if (statementRef.current) {
        statementRef.current.style.opacity = String(1 - exitT);
        statementRef.current.style.transform = `translateY(${-exitT * 9}vh)`;
      }

      // ---- Finale: hairline, contact row, wordmark, ridge ----
      const finT = smoothstep(clamp01((cur - FINALE_START) / 0.3));
      if (ruleRef.current) {
        ruleRef.current.style.transform = `scaleX(${finT})`;
      }
      if (footerRowRef.current) {
        const t = smoothstep(clamp01((cur - FINALE_START - 0.06) / 0.18));
        footerRowRef.current.style.opacity = String(t);
        footerRowRef.current.style.transform = `translateY(${(1 - t) * 18}px)`;
        footerRowRef.current.style.pointerEvents = t > 0.5 ? "auto" : "none";
      }
      if (wordmarkRef.current) {
        wordmarkRef.current.style.transform = `translateY(${(1 - finT) * 102}%)`;
      }
      if (mountainRef.current) {
        const t = smoothstep(clamp01((cur - FINALE_START) / 0.4));
        mountainRef.current.style.transform = `translate(-50%, ${100 - 46 * t}%)`;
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

  // Mobile / reduced-motion: statement and enquiry, no pinning.
  if (isStatic) {
    return (
      <section
        id="contact"
        className="relative overflow-hidden bg-zinc-950 px-6 pb-16 pt-28"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BG_SRC}
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="relative">
          <p
            className="max-w-xl text-3xl font-light leading-snug"
            style={{ fontFamily: "var(--font-display, serif)", color: "#e8e0d0" }}
          >
            {WORDS.map((w, j) => (
              <span
                key={j}
                className={w.accent ? "italic" : undefined}
                style={w.accent ? { color: "#e6c987" } : undefined}
              >
                {w.text}
                {j < WORDS.length - 1 ? " " : ""}
              </span>
            ))}
          </p>
          <div className="mt-10 h-px w-16" style={{ background: "#e6c987" }} />
          <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.4em] text-zinc-500">
            Private viewings · by arrangement
          </p>
          <a
            href="mailto:enquiries@aerie.example"
            className="mt-4 inline-block text-2xl font-light"
            style={{ fontFamily: "var(--font-display, serif)", color: "#e6c987" }}
          >
            Enquire
          </a>
          <p
            className="mt-16 text-[22vw] font-light leading-none"
            style={{ fontFamily: "var(--font-display, serif)", color: "#e8e0d0" }}
          >
            Aerie
          </p>
        </div>
      </section>
    );
  }

  return (
    <div
      id="contact"
      ref={trackRef}
      className="relative bg-zinc-950"
      style={{ height: `${TRACK_VH}vh` }}
    >
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {/* Storm backdrop */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={bgRef}
          src={BG_SRC}
          alt=""
          className="absolute inset-0 h-full w-full object-cover will-change-transform"
          style={{ transform: "scale(1.18)" }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ background: "rgba(9,9,11,0.6)" }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[20vh]"
          style={{ background: "linear-gradient(to bottom, #09090b, transparent)" }}
        />

        {/* Statement — sharpens out of the fog, then drifts away */}
        <div
          ref={statementRef}
          className="absolute inset-0 z-10 flex items-center justify-center px-10 will-change-transform"
        >
          <p
            className="max-w-4xl text-center text-5xl font-light leading-[1.22] md:text-6xl"
            style={{ fontFamily: "var(--font-display, serif)", color: "#e8e0d0" }}
          >
            {WORDS.map((w, j) => (
              <span
                key={j}
                ref={(el) => {
                  wordRefs.current[j] = el;
                }}
                className={`inline-block will-change-transform${w.accent ? " italic" : ""}`}
                style={{
                  opacity: 0.08,
                  marginRight: j < WORDS.length - 1 ? "0.28em" : 0,
                  color: w.accent ? "#e6c987" : undefined,
                }}
              >
                {w.text}
              </span>
            ))}
          </p>
        </div>

        {/* Finale — contact row above the rising wordmark */}
        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center">
          <div
            ref={ruleRef}
            className="h-px w-[62vw] will-change-transform"
            style={{ background: "rgba(232,224,208,0.22)", transform: "scaleX(0)" }}
          />
          <div
            ref={footerRowRef}
            className="mt-7 flex w-[62vw] items-center justify-between will-change-transform"
            style={{ opacity: 0, pointerEvents: "none" }}
          >
            <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-zinc-500">
              45.97° N · 7.65° E
            </span>
            <a
              href="mailto:enquiries@aerie.example"
              className="text-xl font-light transition-opacity duration-300 hover:opacity-70"
              style={{ fontFamily: "var(--font-display, serif)", color: "#e6c987" }}
            >
              Enquire
            </a>
            <span className="text-[10px] font-medium uppercase tracking-[0.3em] text-zinc-500">
              Private viewings · by arrangement
            </span>
          </div>
          {/* Wordmark — rises out of the bottom mask, cut by the viewport edge */}
          <div className="mt-2 w-full overflow-hidden" style={{ height: "26vw" }}>
            <span
              ref={wordmarkRef}
              className="block select-none text-center font-light leading-[0.85] will-change-transform"
              style={{
                fontFamily: "var(--font-display, serif)",
                fontSize: "30vw",
                color: "#e8e0d0",
                transform: "translateY(102%)",
              }}
            >
              Aerie
            </span>
          </div>
        </div>

        {/* Foreground ridge — closes the page in front of the wordmark base */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={mountainRef}
          src={MOUNTAIN_SRC}
          alt=""
          className="pointer-events-none absolute bottom-0 left-1/2 z-30 w-[130%] max-w-none will-change-transform"
          style={{ transform: "translate(-50%, 100%)", filter: "brightness(0.4)" }}
        />
      </div>
    </div>
  );
}
