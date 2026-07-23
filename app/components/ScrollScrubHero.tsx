"use client";

import { useEffect, useRef, useState } from "react";

const FRAME_COUNT = 288;
const SCRUB_VH = 550; // total pinned track height
const FRAME_END = 0.6; // frames finish here; the rest of the track drives the shrink
const SHRINK_START = 0.62;
const SHRINK_END = 0.96;
const CARD_SCALE = 0.25; // final size of the shrunken video card (fraction of viewport)
const SMOOTH = 0.16; // rAF lerp factor — lower = heavier cinematic lag
const DPR_CAP = 2;

// Cloud background sequence — scrubbed while it's revealed behind the card.
const BG_FRAME_COUNT = 149;
const BG_START = 0.5; // raw track progress where the bg scrub begins

const framePath = (i: number) =>
  `/hero/frames/sequence09v2/frame_${String(i + 1).padStart(3, "0")}.jpg`;
const bgFramePath = (i: number) =>
  `/hero/frames/clouds/frame_${String(i + 1).padStart(3, "0")}.jpg`;

const smoothstep = (t: number) => t * t * (3 - 2 * t);

// Parallax mountain layers, back to front. startY/endY are % of the layer's
// own height — they rise from below the frame at different speeds as the
// video card shrinks, which is what creates the depth.
const MOUNTAIN_SRC = "/hero/mountainLayer.png";
const MOUNTAIN_LAYERS = [
  {
    // left
    width: "68%",
    left: "-20%",
    startY: 110,
    endY: 12,
    flip: false,
    filter: "brightness(0.6)",
  },
  {
    // right (flipped)
    width: "68%",
    left: "52%",
    startY: 110,
    endY: 6,
    flip: true,
    filter: "brightness(0.75)",
  },
  {
    // middle — front, rises the most (biggest so its bottom edge never shows)
    width: "100%",
    left: "0%",
    startY: 110,
    endY: 0,
    flip: false,
    filter: "brightness(0.95)",
  },
];

type FrameLayer = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  images: HTMLImageElement[];
  loaded: boolean[];
  count: number;
};

export default function ScrollScrubHero() {
  const trackRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const dimRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLSpanElement>(null);
  const echoRef = useRef<HTMLSpanElement>(null);
  const sigMainRef = useRef<SVGPathElement>(null);
  const sigDashRef = useRef<SVGPathElement>(null);
  const mountainRefs = useRef<(HTMLImageElement | null)[]>([]);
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
    // Never start the multi-MB preload until we know we're on a capable device.
    if (isStatic !== false) return;

    const track = trackRef.current;
    const mainCanvas = canvasRef.current;
    const bgCanvas = bgCanvasRef.current;
    if (!track || !mainCanvas || !bgCanvas) return;

    let rafId = 0;
    let running = false;
    let disposed = false;
    let current = 0; // eased frame position for the main sequence [0, 1]
    let bgCur = 0; // eased frame position for the cloud background [0, 1]
    let shrinkCur = 0; // eased shrink progress [0, 1]

    const makeLayer = (
      canvas: HTMLCanvasElement,
      count: number,
      path: (i: number) => string
    ): FrameLayer | null => {
      const ctx = canvas.getContext("2d", { alpha: false });
      if (!ctx) return null;
      ctx.imageSmoothingQuality = "high";
      const layer: FrameLayer = {
        canvas,
        ctx,
        images: new Array(count),
        loaded: new Array(count).fill(false),
        count,
      };
      for (let i = 0; i < count; i++) {
        const img = new Image();
        img.decoding = "async";
        img.src = path(i);
        img.onload = () => {
          layer.loaded[i] = true;
          // Paint the first available frame so there's no black flash.
          if (i === 0 && !running && !disposed) {
            resizeLayer(layer);
            drawLayer(layer, 0);
          }
        };
        layer.images[i] = img;
      }
      return layer;
    };

    const resizeLayer = (layer: FrameLayer) => {
      const dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      const w = layer.canvas.clientWidth;
      const h = layer.canvas.clientHeight;
      if (layer.canvas.width !== w * dpr || layer.canvas.height !== h * dpr) {
        layer.canvas.width = w * dpr;
        layer.canvas.height = h * dpr;
        layer.ctx.imageSmoothingQuality = "high";
      }
    };

    const coverDraw = (layer: FrameLayer, img: HTMLImageElement, alpha: number) => {
      const cw = layer.canvas.width;
      const ch = layer.canvas.height;
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const dw = img.naturalWidth * s;
      const dh = img.naturalHeight * s;
      layer.ctx.globalAlpha = alpha;
      layer.ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    };

    const nearestLoaded = (layer: FrameLayer, i: number) => {
      for (let d = 0; d < layer.count; d++) {
        if (layer.loaded[i - d]) return i - d;
        if (layer.loaded[i + d]) return i + d;
      }
      return -1;
    };

    const drawLayer = (layer: FrameLayer, pos: number) => {
      const p = pos * (layer.count - 1);
      let i0 = Math.floor(p);
      const frac = p - i0;
      let i1 = Math.min(i0 + 1, layer.count - 1);
      if (!layer.loaded[i0]) i0 = nearestLoaded(layer, i0);
      if (i0 < 0) return;
      if (!layer.loaded[i1]) i1 = i0;
      coverDraw(layer, layer.images[i0], 1);
      if (i1 !== i0 && frac > 0.001) coverDraw(layer, layer.images[i1], frac);
      layer.ctx.globalAlpha = 1;
    };

    const main = makeLayer(mainCanvas, FRAME_COUNT, framePath);
    const bg = makeLayer(bgCanvas, BG_FRAME_COUNT, bgFramePath);
    if (!main || !bg) return;

    const rawProgress = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = rect.height - window.innerHeight;
      if (scrollable <= 0) return 0;
      return Math.min(1, Math.max(0, -rect.top / scrollable));
    };

    const applyShrink = () => {
      const scale = 1 - (1 - CARD_SCALE) * shrinkCur;
      if (cardRef.current) {
        cardRef.current.style.transform = `scale(${scale})`;
      }
      if (dimRef.current) {
        // Darken the card as it shrinks — but never fully.
        dimRef.current.style.opacity = String(0.45 * shrinkCur);
      }
      if (bgCanvasRef.current) {
        // Subtle settle: background eases from a slight zoom to rest.
        bgCanvasRef.current.style.transform = `scale(${1.12 - 0.12 * shrinkCur})`;
      }
      if (ghostRef.current) {
        // Giant word drifts L → R behind the card, tracking opens slightly.
        ghostRef.current.style.transform = `translateX(${28 - 60 * shrinkCur}%)`;
        ghostRef.current.style.opacity = String(0.28 * shrinkCur);
        ghostRef.current.style.letterSpacing = `${-0.02 + 0.04 * shrinkCur}em`;
      }
      if (echoRef.current) {
        // Smaller italic word counter-drifts R → L, fainter.
        echoRef.current.style.transform = `translateX(${-22 + 46 * shrinkCur}%)`;
        echoRef.current.style.opacity = String(0.18 * shrinkCur);
      }
      // Signature draws itself once the card is mostly settled
      // (paths use pathLength=1, so dashoffset runs 1 → 0).
      if (sigMainRef.current) {
        const t = Math.min(1, Math.max(0, (shrinkCur - 0.45) / 0.5));
        sigMainRef.current.style.strokeDashoffset = String(1 - t);
      }
      if (sigDashRef.current) {
        const t = Math.min(1, Math.max(0, (shrinkCur - 0.92) / 0.08));
        sigDashRef.current.style.strokeDashoffset = String(1 - t);
      }
      MOUNTAIN_LAYERS.forEach((layer, i) => {
        const el = mountainRefs.current[i];
        if (!el) return;
        const y = layer.startY + (layer.endY - layer.startY) * shrinkCur;
        el.style.transform = `translateY(${y}%)${layer.flip ? " scaleX(-1)" : ""}`;
      });
    };

    const loop = () => {
      const raw = rawProgress();

      const frameTarget = Math.min(1, raw / FRAME_END);
      current += (frameTarget - current) * SMOOTH;
      if (Math.abs(frameTarget - current) < 0.0004) current = frameTarget;

      const bgTarget = Math.min(1, Math.max(0, (raw - BG_START) / (1 - BG_START)));
      bgCur += (bgTarget - bgCur) * SMOOTH;
      if (Math.abs(bgTarget - bgCur) < 0.0004) bgCur = bgTarget;

      const shrinkTarget = smoothstep(
        Math.min(1, Math.max(0, (raw - SHRINK_START) / (SHRINK_END - SHRINK_START)))
      );
      shrinkCur += (shrinkTarget - shrinkCur) * SMOOTH;
      if (Math.abs(shrinkTarget - shrinkCur) < 0.0004) shrinkCur = shrinkTarget;

      resizeLayer(main);
      resizeLayer(bg);
      drawLayer(main, current);
      drawLayer(bg, bgCur);
      applyShrink();
      rafId = requestAnimationFrame(loop);
    };

    const start = () => {
      if (!running && !disposed) {
        running = true;
        rafId = requestAnimationFrame(loop);
      }
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    const onResize = () => {
      resizeLayer(main);
      resizeLayer(bg);
    };

    const io = new IntersectionObserver(
      ([entry]) => (entry.isIntersecting ? start() : stop()),
      { rootMargin: "100px" }
    );
    io.observe(track);
    window.addEventListener("resize", onResize);

    return () => {
      disposed = true;
      stop();
      io.disconnect();
      window.removeEventListener("resize", onResize);
    };
  }, [isStatic]);

  // Mobile / reduced-motion: single static frame, no scrub.
  if (isStatic) {
    return (
      <section className="relative h-svh w-full overflow-hidden bg-black">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={framePath(0)}
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
      </section>
    );
  }

  return (
    <div ref={trackRef} className="relative" style={{ height: `${SCRUB_VH}vh` }}>
      <div className="sticky top-0 h-svh w-full overflow-hidden bg-black">
        {/* Cloud background — scrubbed sequence revealed behind the shrinking card */}
        <canvas
          ref={bgCanvasRef}
          className="absolute inset-0 h-full w-full will-change-transform"
          style={{ transform: "scale(1.12)" }}
        />
        {/* Parallax mountain cutouts — rise between the background and the card */}
        {MOUNTAIN_LAYERS.map((layer, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            ref={(el) => {
              mountainRefs.current[i] = el;
            }}
            src={MOUNTAIN_SRC}
            alt=""
            className="pointer-events-none absolute bottom-0 will-change-transform"
            style={{
              width: layer.width,
              left: layer.left,
              maxWidth: "none",
              filter: layer.filter,
              transform: `translateY(${layer.startY}%)${layer.flip ? " scaleX(-1)" : ""}`,
              zIndex: i + 1,
            }}
          />
        ))}
        {/* Ghost word — drifts behind the shrinking card */}
        <div
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
          style={{ zIndex: 5 }}
        >
          <span
            ref={ghostRef}
            className="whitespace-nowrap font-light leading-none opacity-0 will-change-transform"
            style={{
              fontSize: "22vw",
              fontFamily: "var(--font-display, serif)",
              letterSpacing: "-0.05em",
              color: "#e8e0d0",
            }}
          >
            RESIDENCES
          </span>
        </div>
        {/* Echo word — counter-drift, fainter */}
        <div
          className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
          style={{ zIndex: 6 }}
        >
          <span
            ref={echoRef}
            className="whitespace-nowrap font-light italic leading-none opacity-0 will-change-transform"
            style={{
              fontSize: "10vw",
              fontFamily: "var(--font-display, serif)",
              color: "#e8e0d0",
            }}
          >
            · above the clouds ·
          </span>
        </div>
        <div
          ref={cardRef}
          className="absolute inset-0 will-change-transform"
          style={{ transformOrigin: "50% 50%", zIndex: 10 }}
        >
          <canvas ref={canvasRef} className="h-full w-full" />
          <div
            ref={dimRef}
            className="pointer-events-none absolute inset-0 bg-black opacity-0"
          />
        </div>
        {/* Signature — draws itself over the settled card, overflowing its edges */}
        <div
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
          style={{ zIndex: 15 }}
        >
          <svg
            viewBox="0 0 700 300"
            className="w-[44vw]"
            fill="none"
            style={{
              transform: "rotate(-5deg)",
              filter: "drop-shadow(0 0 10px rgba(230,201,135,0.45))",
            }}
          >
            <path
              ref={sigMainRef}
              d="M 40 190
                 C 60 90, 95 70, 105 115
                 C 112 150, 118 185, 135 165
                 C 150 120, 160 95, 175 120
                 C 185 160, 190 185, 210 160
                 C 240 90, 300 70, 360 110
                 C 420 145, 400 220, 340 205
                 C 300 193, 320 150, 380 140
                 C 470 120, 560 120, 655 90"
              stroke="#e6c987"
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
            />
            <path
              ref={sigDashRef}
              d="M 250 238 C 350 218, 480 212, 610 182"
              stroke="#e6c987"
              strokeWidth="4.5"
              strokeLinecap="round"
              opacity="0.8"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset="1"
            />
          </svg>
        </div>
        {/* Fade the mountains into the next section's background — seamless seam */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[30vh]"
          style={{
            zIndex: 20,
            background:
              "linear-gradient(to bottom, transparent 0%, rgba(9,9,11,0.55) 55%, #09090b 100%)",
          }}
        />
      </div>
    </div>
  );
}
