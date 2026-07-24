You are given the task of building a complete, production-ready website from scratch in
the current (empty) directory. Build it **exactly** as specified — do not redesign,
restyle, simplify, or "improve" anything. Reproduce all file paths, class names, copy
(including accented characters and HTML entities like `45.97° N · 7.65° E` and
`· above the clouds ·`), and animation logic verbatim.

The site is **"Aerie"** — a single-page cinematic landing page for a private mountain
residence. Three scroll-driven pinned sections: a canvas frame-scrub hero that shrinks
into a card, a chapter "descent" with clip-path expansion and an altitude gauge, and a
manifesto outro whose words sharpen out of fog before a giant wordmark rises.

## Tech stack (pin these exactly)
- Next.js **16.2.11** — App Router, TypeScript. NOTE: this is Next 16 — APIs and
  conventions may differ from older training data; copy the files below verbatim and
  they will work.
- React **19.2.4** / react-dom **19.2.4**
- Tailwind CSS **v4.3.3** — CSS-first config: NO `tailwind.config` file. Config lives in
  `app/globals.css` via `@import "tailwindcss"` + `@theme inline`. PostCSS plugin is
  `@tailwindcss/postcss` **4.3.3**.
- lenis **1.3.25** (smooth scroll — the only animation library; everything else is
  hand-rolled rAF lerp + IntersectionObserver)
- TypeScript **5.9.3**
- Fonts via `next/font/google`: Geist, Geist Mono, Cormorant Garamond (no local font files)
- This is NOT a shadcn project. No component library, no framer-motion, no GSAP.

## Asset hosting
The source assets are hosted on a public Cloudflare R2 bucket. Use this base URL as-is:
```
ASSETS_BASE_URL = "https://pub-09161d97187d4f07b5277400ff2130d7.r2.dev"
```
Files live under that base (sub-paths preserved):
```
{ASSETS_BASE_URL}/hero/mountainLayer.png
{ASSETS_BASE_URL}/hero/frames/clouds/frame_001.jpg … frame_149.jpg        (149 files, 3-digit zero-padded)
{ASSETS_BASE_URL}/hero/frames/sequence09v2/frame_001.jpg … frame_288.jpg  (288 files, 3-digit zero-padded)
{ASSETS_BASE_URL}/favicon.ico
```
> These are public, static assets — no auth or keys needed to download them. Do NOT
> download the frame sequences locally; the components load them straight from these
> URLs at runtime (plain `<img>` / `new Image()` + canvas — no `next/image`, so no
> `remotePatterns` config is needed).

---

# BUILD STEPS

## Step 0 — Scaffold the project files
Create each file below with the **exact** contents.

### `package.json`
```json
{
  "name": "my-app",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint"
  },
  "dependencies": {
    "lenis": "1.3.25",
    "next": "16.2.11",
    "react": "19.2.4",
    "react-dom": "19.2.4"
  },
  "devDependencies": {
    "@tailwindcss/postcss": "4.3.3",
    "@types/node": "20.19.43",
    "@types/react": "19.2.17",
    "@types/react-dom": "19.2.3",
    "eslint": "9.39.5",
    "eslint-config-next": "16.2.11",
    "tailwindcss": "4.3.3",
    "typescript": "5.9.3"
  }
}
```

### `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2017",
    "lib": ["dom", "dom.iterable", "esnext"],
    "allowJs": true,
    "skipLibCheck": true,
    "strict": true,
    "noEmit": true,
    "esModuleInterop": true,
    "module": "esnext",
    "moduleResolution": "bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "jsx": "react-jsx",
    "incremental": true,
    "plugins": [
      {
        "name": "next"
      }
    ],
    "paths": {
      "@/*": ["./*"]
    }
  },
  "include": [
    "next-env.d.ts",
    "**/*.ts",
    "**/*.tsx",
    ".next/types/**/*.ts",
    ".next/dev/types/**/*.ts",
    "**/*.mts"
  ],
  "exclude": ["node_modules"]
}
```

### `next.config.ts`
```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
};

export default nextConfig;
```

### `postcss.config.mjs`
```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

### `eslint.config.mjs`
```js
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
```

### `.gitignore`
```
# See https://help.github.com/articles/ignoring-files/ for more about ignoring files.

# dependencies
/node_modules
/.pnp
.pnp.*
.yarn/*
!.yarn/patches
!.yarn/plugins
!.yarn/releases
!.yarn/versions

# testing
/coverage

# next.js
/.next/
/out/

# production
/build

# misc
.DS_Store
*.pem

# debug
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.pnpm-debug.log*

# env files (can opt-in for committing if needed)
.env*

# vercel
.vercel

# typescript
*.tsbuildinfo
next-env.d.ts
```

### `app/globals.css`
```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #171717;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #0a0a0a;
    --foreground: #ededed;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: Arial, Helvetica, sans-serif;
}
```

### `app/favicon.ico`
Download it from the asset bucket:
```bash
curl -L -o app/favicon.ico "https://pub-09161d97187d4f07b5277400ff2130d7.r2.dev/favicon.ico"
```

Then install dependencies:
```bash
pnpm install   # or npm install
```

## Step 1 — Layout & providers

### `app/components/LenisProvider.tsx`
```tsx
"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

export default function LenisProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
```

### `app/components/Navbar.tsx`
```tsx
export default function Navbar() {
  const links = [
    { label: "Home", href: "#" },
    { label: "Projects", href: "#projects" },
    { label: "Residences", href: "#residences" },
    { label: "Contact", href: "#contact" },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 mix-blend-difference">
      <nav className="relative flex items-center px-6 py-5 md:px-10">
        <a
          href="#"
          className="text-lg tracking-wide text-white"
          style={{ fontFamily: "var(--font-display, serif)" }}
        >
          Aerie
        </a>
        <ul className="absolute left-1/2 flex -translate-x-1/2 items-center gap-6 md:gap-10">
          {links.map((link) => (
            <li key={link.label}>
              <a
                href={link.href}
                className="text-[11px] font-medium uppercase tracking-[0.22em] text-white/60 transition-colors duration-300 hover:text-white"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
```

### `app/layout.tsx`
```tsx
import type { Metadata } from "next";
import { Cormorant_Garamond, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import LenisProvider from "./components/LenisProvider";
import Navbar from "./components/Navbar";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const displaySerif = Cormorant_Garamond({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["300", "400"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Aerie",
  description: "A private retreat above the clouds",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${displaySerif.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LenisProvider>
          <Navbar />
          {children}
        </LenisProvider>
      </body>
    </html>
  );
}
```

## Step 2 — Hero section (canvas frame scrub → shrinking card)

### `app/components/ScrollScrubHero.tsx`
```tsx
"use client";

import { useEffect, useRef, useState } from "react";

const ASSETS_BASE_URL = "https://pub-09161d97187d4f07b5277400ff2130d7.r2.dev";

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
  `${ASSETS_BASE_URL}/hero/frames/sequence09v2/frame_${String(i + 1).padStart(3, "0")}.jpg`;
const bgFramePath = (i: number) =>
  `${ASSETS_BASE_URL}/hero/frames/clouds/frame_${String(i + 1).padStart(3, "0")}.jpg`;

const smoothstep = (t: number) => t * t * (3 - 2 * t);

// Parallax mountain layers, back to front. startY/endY are % of the layer's
// own height — they rise from below the frame at different speeds as the
// video card shrinks, which is what creates the depth.
const MOUNTAIN_SRC = `${ASSETS_BASE_URL}/hero/mountainLayer.png`;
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
```

## Step 3 — Chapter descent section (clip-path expand + crossfading chapters + altitude gauge)

### `app/components/ChapterDescent.tsx`
```tsx
"use client";

import { useEffect, useRef, useState } from "react";

const ASSETS_BASE_URL = "https://pub-09161d97187d4f07b5277400ff2130d7.r2.dev";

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
    src: `${ASSETS_BASE_URL}/hero/frames/sequence09v2/frame_001.jpg`,
    alt: "Storm clouds pouring over the granite cliff face",
    index: "01",
    title: "The Approach",
    body: "There is no road. Arrival is by air, over a valley that has never been fenced.",
  },
  {
    src: `${ASSETS_BASE_URL}/hero/frames/sequence09v2/frame_165.jpg`,
    alt: "The residence cantilevered from the cliff, windows lit at dusk",
    index: "02",
    title: "The Residence",
    body: "Five suites cantilevered from the cliff face, each window set flush with the rock that shields it.",
  },
  {
    src: `${ASSETS_BASE_URL}/hero/frames/sequence09v2/frame_288.jpg`,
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
```

## Step 4 — Manifesto outro section (fog-reveal statement + rising wordmark)

### `app/components/ManifestoOutro.tsx`
```tsx
"use client";

import { useEffect, useRef, useState } from "react";

const ASSETS_BASE_URL = "https://pub-09161d97187d4f07b5277400ff2130d7.r2.dev";

const TRACK_VH = 380; // total pinned track height
const SMOOTH = 0.14;
const WORDS_END = 0.42; // last word fully lit here
const EXIT_START = 0.52; // statement starts leaving
const FINALE_START = 0.6; // wordmark starts rising
const BG_SRC = `${ASSETS_BASE_URL}/hero/frames/clouds/frame_100.jpg`;
const MOUNTAIN_SRC = `${ASSETS_BASE_URL}/hero/mountainLayer.png`;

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
```

## Step 5 — Page

### `app/page.tsx`
```tsx
import ScrollScrubHero from "./components/ScrollScrubHero";
import ChapterDescent from "./components/ChapterDescent";
import ManifestoOutro from "./components/ManifestoOutro";

export default function Home() {
  return (
    <>
      <ScrollScrubHero />
      <ChapterDescent />
      <ManifestoOutro />
    </>
  );
}
```

## Step 6 — Run & verify
```bash
pnpm dev   # or npm run dev
```
Open http://localhost:3000 on a desktop-width viewport (≥ 768px) and verify:
1. Hero: scrolling scrubs the 288-frame canvas sequence; after ~60% of the track the
   full-bleed canvas shrinks into a centred card while a cloud sequence scrubs behind
   it, three mountain cutouts rise at different speeds, the giant "RESIDENCES" ghost
   word and the italic "· above the clouds ·" echo drift in opposite directions, and a
   gold signature draws itself over the settled card.
2. Chapter descent: a small clipped frame with "Chapter one — the approach" captions
   expands to full-bleed, then three chapters ("The Approach", "The Residence",
   "The Hearth") crossfade with masked title reveals; the altitude gauge on the right
   falls from 3,120 and holds at 2,740, its label flipping to "inside the mountain"
   in chapter 03.
3. Manifesto outro: the statement's words sharpen out of blur one by one, gold-italic
   accent on "the fire."; then a hairline rule scales in, the contact row fades up, the
   giant "Aerie" wordmark rises cut by the viewport bottom, and a dark ridge slides up
   in front of it.
4. Narrow the window below 768px (or enable reduced motion) and reload: every section
   renders its static fallback — no pinning, no canvas scrub.

Implementation Guidelines
 1. All motion is hand-rolled: each pinned section is a tall track div
    (`height: <N>vh`) with a `sticky top-0 h-svh` stage inside. Progress is
    `-rect.top / (rect.height - innerHeight)`, eased every rAF frame with
    `cur += (target - cur) * SMOOTH` (SMOOTH 0.16 hero / 0.14 others) and snapped when
    within 0.0004. IntersectionObserver (rootMargin 100px) starts/stops each loop.
 2. Every component gates on `matchMedia("(max-width: 767px), (prefers-reduced-motion:
    reduce)")` with tri-state `isStatic: boolean | null` — `null` renders nothing
    (hero) / the animated shell, and the heavy image preload only starts when
    `isStatic === false`.
 3. The hero draws two image-sequence layers onto `<canvas>` (context `{ alpha:
    false }`, DPR capped at 2) with cover-fit math, cross-fading adjacent frames by
    fractional position and falling back to the nearest loaded frame.
 4. Lenis runs globally from `LenisProvider` (lerp 0.1, touchMultiplier 1.5, its own
    rAF loop, `lenis/dist/lenis.css` imported); it is skipped entirely under
    prefers-reduced-motion.
 5. Palette: near-black `#09090b`/zinc-950 backgrounds, bone `#e8e0d0` display text,
    gold `#e6c987` accents, Cormorant Garamond via `var(--font-display, serif)`.
 6. Questions to ask the user: none — build exactly as specified.

Critical rules — do not violate these or the site breaks:
 - Use plain `<img>` / `new Image()` — never `next/image` (the eslint-disable comments
   must stay).
 - Keep `pathLength={1}` + `strokeDasharray="1"` on the signature paths — the
   draw-on effect depends on it.
 - Keep the tri-state `isStatic` checks exactly (`isStatic !== false` guards, `if
   (isStatic)` fallbacks): they prevent a 26 MB preload on mobile.
 - Keep `mix-blend-difference` on the navbar header.
 - Do not introduce scroll-snap, CSS scroll-timeline, GSAP, or framer-motion — the
   lerp-based rAF loops ARE the aesthetic (cinematic lag).
 - Do not change track heights (550/560/380 vh) or any phase constants — the sections
   are timed to hand off seamlessly (hero's bottom gradient → zinc-950, chapter dim →
   outro's top gradient).
 - Keep all inline `style` objects and z-index layering exactly as written.
