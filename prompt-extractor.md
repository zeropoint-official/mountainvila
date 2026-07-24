# Prompt Extractor — turn a finished build into a paste-ready recreation prompt

Give this file to an AI coding agent that is **working inside a project you already
built** (a whole website, or a single section/component). The agent's job is to
produce **one self-contained prompt** that, when pasted into a fresh coding agent,
**recreates that build faithfully** in an empty project — with all images/video/fonts
hosted on **Cloudflare R2** and referenced by public URL.

The output must match one of the two library formats:
- **Section / component** → the *"integrate this existing component"* format.
- **Full website** → the *"build this complete website from scratch, exact files"* format.

> Golden rule: **reproduce, don't reinvent.** Copy real file paths, class names, copy
> text (including accented characters & HTML entities), and animation logic **verbatim**.
> Pin exact dependency versions. Never redesign, restyle, simplify, or "improve".

---

## Step 0 — Ask the user two things first

Before doing anything, ask:

1. **Scope** — "Do you want a prompt for a **single section/component**, or the **entire website**?"
2. **Cloudflare R2 credentials** — needed to host the assets. Ask for exactly these
   (do not print secret values back):

   ```
   CLOUDFLARE_ACCOUNT_ID       # your Cloudflare account id (R2 lives here)
   R2_ACCESS_KEY_ID            # R2 API token → Access Key ID
   R2_SECRET_ACCESS_KEY        # R2 API token → Secret Access Key
   R2_BUCKET_NAME              # existing bucket to use, or a name to create
   R2_PUBLIC_BASE_URL          # the bucket's public URL (see Step 2) — optional if not enabled yet
   ```

   If the user doesn't have an R2 API token yet, point them to: Cloudflare dashboard →
   **R2 → Manage R2 API Tokens → Create API Token** (Object Read & Write).

Wait for the answers before continuing.

---

## Step 1 — Inventory the source project

Read the project and note everything the recreation depends on:

- **Framework + exact versions** — read `package.json`; pin *every* relevant dependency
  to the exact version installed (`next`, `react`, `react-dom`, `tailwindcss`,
  `framer-motion`, `gsap`, `lenis`, `lucide-react`, etc.). Note App Router vs Pages.
- **Styling system** — Tailwind v3 (has `tailwind.config`) vs v4 (`@import "tailwindcss"`,
  `@theme inline` tokens in `globals.css`), CSS Modules, global CSS, fonts (`next/font`).
- **The exact files** involved (component file(s), their CSS modules, any shared
  layout/providers like a smooth-scroll wrapper, `globals.css`, config files).
- **Every local asset** referenced — images, video, fonts — under `public/` or imported.
  List each path. These all move to R2 in Step 2.
- **Animation/interaction libraries** and how they're initialized (GSAP ScrollTrigger /
  CustomEase, framer-motion, Lenis frame callback, IntersectionObserver, etc.). The
  recreation prompt must reproduce this logic exactly.

---

## Step 2 — Host all assets on Cloudflare R2

Assets must be public URLs so the recreation prompt is self-contained. Use the R2
**S3-compatible** API with the credentials from Step 0.

```bash
# From the values the user gave:
export CLOUDFLARE_ACCOUNT_ID=...   R2_ACCESS_KEY_ID=...   R2_SECRET_ACCESS_KEY=...
export R2_BUCKET_NAME=my-site-assets
export R2_ENDPOINT="https://${CLOUDFLARE_ACCOUNT_ID}.r2.cloudflarestorage.com"

# Configure a throwaway aws-cli profile for R2:
aws configure set aws_access_key_id "$R2_ACCESS_KEY_ID" --profile r2
aws configure set aws_secret_access_key "$R2_SECRET_ACCESS_KEY" --profile r2
aws configure set region auto --profile r2

# Create the bucket (ignore error if it already exists):
aws s3api create-bucket --bucket "$R2_BUCKET_NAME" \
  --endpoint-url "$R2_ENDPOINT" --profile r2 || true

# Upload assets, PRESERVING sub-paths (so URLs stay tidy, e.g. /new-images/villa.png):
aws s3 cp ./public/ "s3://$R2_BUCKET_NAME/" --recursive \
  --endpoint-url "$R2_ENDPOINT" --profile r2 \
  --exclude "*" \
  --include "*.png" --include "*.jpg" --include "*.jpeg" --include "*.webp" \
  --include "*.svg" --include "*.gif" --include "*.mp4" --include "*.webm" \
  --include "*.woff" --include "*.woff2"
```

> Alternative: Cloudflare **Wrangler** (uses `CLOUDFLARE_API_TOKEN`):
> `wrangler r2 bucket create my-site-assets` then
> `wrangler r2 object put my-site-assets/<key> --file ./public/<key>` per file.

**Make the bucket public** and get the base URL:
- Dashboard → your bucket → **Settings → Public Development URL → Enable**. Cloudflare
  gives you a URL like `https://pub-<hash>.r2.dev`. (Or attach a custom domain.)
- That value is your **`ASSETS_BASE_URL`**. If the user hasn't enabled it, ask them to
  do so now and paste the URL.

**Verify** a couple of uploads are reachable:
```bash
curl -s -o /dev/null -w "%{http_code}\n" "$R2_PUBLIC_BASE_URL/<some-uploaded-file>"
```
Each should return `200`.

Now **rewrite every local asset reference** in the code you're about to embed so it
points at `${ASSETS_BASE_URL}/<original-subpath>`. No local `public/...` paths may
remain in the generated prompt.

---

## Step 3a — Output format: SECTION / COMPONENT

Produce the prompt in this shape (this is the library's component format):

````md
You are given a task to integrate an existing React component in the codebase.

The codebase should support:
- Next.js (App Router or Pages)   ← state what the source actually uses
- Tailwind CSS                    ← or "shadcn project structure" if it is one
- TypeScript

If it doesn't, provide instructions on how to install Tailwind / TypeScript.

Determine the default path for components. If it is not `/components`, explain why to
create it.

Copy-paste this component to `/components/<Name>.tsx`:
```tsx
<THE COMPLETE COMPONENT CODE — VERBATIM — with every asset URL swapped to ${ASSETS_BASE_URL}/...>
```

<If the component has a CSS module or needs globals/tailwind additions, include those
files in full too, each in its own labelled code block.>

demo.tsx (how to use it):
```tsx
<a minimal usage example with the real props/sample data>
```

Install NPM dependencies:
```bash
<exact deps + versions, e.g. gsap@3.12.5 framer-motion@12.40.0 lenis@1.3.23>
```

<Any CSS variables / tailwind.config keyframes the component relies on, verbatim.>

Implementation Guidelines
 1. <libraries used and how they're wired (e.g. matchMedia gating, gsap.context cleanup)>
 2. <responsive behaviour: what changes on mobile>
 3. Questions to ask the user: <props / data / brand colours to swap>

Critical rules — do not violate these or the component breaks:
 - <e.g. keep the outer wrapper div; don't animate clip-path on mobile; don't add scroll-snap>
````

---

## Step 3b — Output format: FULL WEBSITE

Produce the prompt in this shape (the library's whole-site format):

````md
You are given the task of building a complete, production-ready website from scratch in
the current (empty) directory. Build it **exactly** as specified — do not redesign,
restyle, simplify, or "improve" anything. Reproduce all file paths, class names, copy
(including accented characters and HTML entities), and animation logic verbatim.

## Tech stack (pin these exactly)
- Next.js <x.y.z> — App Router, TypeScript
- React <x.y.z> / react-dom <x.y.z>
- Tailwind CSS <v3 or v4 — say which; for v4 note the CSS-first config, no tailwind.config>
- <framer-motion / gsap / lenis / lucide-react … with exact ^versions>
<Note whether it's a shadcn project or not.>

## Asset hosting
The source assets are hosted on a public Cloudflare R2 bucket. Use this base URL as-is:
```
ASSETS_BASE_URL = "<R2_PUBLIC_BASE_URL>"
```
Files live under that base (sub-paths preserved):
```
{ASSETS_BASE_URL}/hero-video.mp4
{ASSETS_BASE_URL}/new-images/villa.png
... (list every uploaded file)
```
> These are public, static assets — no auth or keys needed to download them.

---

# BUILD STEPS

## Step 0 — Scaffold the project files
Create each file below with the **exact** contents.

### `package.json`
```json
<exact contents>
```
### `tsconfig.json`
```json
<exact contents>
```
### `next.config.ts`, `postcss.config.mjs`, `app/globals.css`, etc.
<each config file, exact contents>

## Step 1 — Layout & providers
### `app/layout.tsx`, smooth-scroll wrapper, header, etc.
<each file, exact contents, asset URLs → ${ASSETS_BASE_URL}/...>

## Step 2 … N — Each page & section, in order
### `app/components/<Section>.tsx`
```tsx
<exact contents, verbatim, assets swapped to R2 URLs>
```
<Repeat for every component/page/util until the site is complete.>
````

Order the build steps so the site compiles incrementally (config → layout/providers →
shared components → sections → pages).

---

## Step 4 — Faithfulness checklist

Before handing the prompt over, confirm:
- [ ] Every dependency is pinned to the **exact** installed version.
- [ ] Styling system is stated correctly (Tailwind v3 vs v4, CSS Modules, fonts).
- [ ] **No local `public/...` asset paths remain** — all are `${ASSETS_BASE_URL}/...`
      and each URL returns `200`.
- [ ] Component/file code is **verbatim** (copy, class names, accented chars, entities).
- [ ] Animation/interaction logic (GSAP/framer/Lenis/etc.) is reproduced exactly,
      including init, cleanup, and any `matchMedia`/reduced-motion gating.
- [ ] For a full site: the steps build **incrementally** and cover *every* file.

---

## Step 5 — Deliver

Output the finished prompt as a **single fenced code block** the user can copy in one go,
and also save it to `./<slug>-prompt.md` in the project. Tell the user which R2 files were
uploaded and the `ASSETS_BASE_URL` used, so they can reuse or re-host later.

---

## Step 6 — Library card assets (done in the library repo, not here)

Once the prompt is delivered, it becomes a card in the prompt library. Full playbook:
`docs/adding-prompts.md` (§3b for websites). The short version, so this doc stays in
sync with that flow:

1. **Full website** → deploy the source site (its own Vercel project). The deployed URL
   becomes the card's `previewUrl` (must be iframe-able — no `X-Frame-Options` /
   `frame-ancestors`).
2. In the library repo, capture the card video from the live site:
   ```bash
   node scripts/capture-site.mjs <deployed-url> <slug>
   ```
   The capture scrolls the **entire site, top to bottom, at a constant playback speed**
   (`SPEED`, default 800 px/sec ≈ one viewport-height per second) — the video is as long
   as the site is tall. It stops when it reaches the last section (with a `MAX_FRAMES`
   safety cap for infinite-scroll pages). Output is **mp4 only** (`gif: null` on the
   record; pass `GIF=1` if you really need a gif).
3. **Sites whose hero needs an interaction** (e.g. SOLIS's light switch): don't use the
   generic script. Clone `scripts/capture-solis.mjs` — it performs the hero
   interaction(s) first (lights on → lights off), then runs the same constant-speed
   scroll to the bottom.
4. **Single section/component** → no deploy; build the standalone preview HTML and
   capture with `scripts/capture-preview.mjs` per `docs/adding-prompts.md` §2–3.
