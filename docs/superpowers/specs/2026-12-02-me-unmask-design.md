# ZIKRI — Unmask Trail Hero (`p2` — Me Section Overhaul Design)

**Date:** 2026-12-02
**Target:** Portfolio Card #2 (`p2` — Me) in `/home/zikripacaryuha/my-portofolio`
**Status:** Approved

---

## 1. Intent & Why

Completely replace the legacy **Me (`p2`)** page (the emerald-green "Laptop Dive" studio with lanyard card and 4-project laptop video transition) with **ZIKRI — Unmask Trail Hero**: a full-viewport, zero-scroll editorial techwear interactive portrait experience recreated from the MONS Unmask Trail brief and fully personalized as M. Zikri Al-Bukhori's signature profile stage.

A hooded portrait of Zikri wearing a smoked visor, black face mask, off-white technical rain shell, and black crossbody sling bag stands in front of a monumental black **`ZIKRI`** wordmark on a cool fog-grey topographic canvas. Moving the cursor (or dragging a finger on touch) over the figure paints a soft, wobbling WebGL "unmask" trail edged with a glowing cherry-red and pink-white rim that reveals Zikri's unmasked face beneath and decays smoothly back to masked in ~0.8 s. Every non-model layer drifts away from the pointer via magnetic repel parallax, opening with a 10-strip black pixel-font loader and horizontal slice-glitch wipe, and revealing dark chamfered HUD profile spec cards when hovering/clicking 5 regions on the figure or the two red kit tags.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **High-craft fidelity to the Unmask Trail brief** — exact color palette (`#E6E8EA`, `#CBD7D7`, `#4D4A4E`, `#111012`, `#E0313F`, `#1B1C1F`), 3-tier `1440×900` frame & HUD scaling system, marching-squares topographic contours, chamfered glass & HUD surfaces, 7-layer magnetic repel parallax, WebGL fragment shader with animated noise and spatial gradient cherry rim, and the complete choreographed opening loader + slice-glitch wipe + 6-slice wordmark reveal.
2. **Authentic Zikri identity** — powered by Zikri's real pixel-locked RGBA portrait pair extracted from `assets/me/d355e1ba-e7a6-4981-97d4-893a99dd40aa.png`, with monumental `ZIKRI` wordmark, Zikri profile/stack copy across all 5 interactive hotspots and 2 kit tags, live portfolio navigation (`Story`, `Proyek`, `Kontak`, plus Logo/`Esc` back to Home), and full 8-language support (`id`, `en`, `zh`, `es`, `ar`, `fr`, `ja`, `ko`).
3. **Polished silhouette & figure separation** — clean, identical extension/rounding of the slightly split-cropped lower outer sleeve corners on both `zikri-masked.webp` and `zikri-open.webp` so zero straight vertical crop edges appear on wide viewports, plus subtle studio depth shadow so the bone-white shell pops crisply against `#E6E8EA`.
4. **Crisp typography & motion** — exact four typefaces (`Archivo` 125% wide 900, `Sora` 500–600, `JetBrains Mono` 500–700, `Silkscreen` 400) loaded cleanly through `index.html` Google Fonts with `document.fonts.load` readiness gating during the loader so there is zero FOUT.
5. **Bulletproof responsiveness, fallback & accessibility** — zero overflow from `320×568` to `2560×1080`, tags never under `11px` on screen, every interactive target `>= 24px`, graceful non-WebGL `<img>` fallback, full `prefers-reduced-motion: reduce` mode, keyboard access to hotspots and `Esc` closing, and deterministic cleanup of WebGL context, rAF loops, timers, and listeners on page exit.
6. **Complete legacy removal** — delete all unused `me-dive` code and media assets (`css/me-dive.css`, `js/me-dive.js`, `assets/me/plate.png`, `assets/me/cut.png`, `assets/me/case-plate.png`, `assets/me/trans.mp4`, `assets/me/trans-rev.mp4`, `assets/images/me-studio-plate.webp`).

### Non-Goals
- Changing the Home radial carousel `Me` card cover thumbnail (`assets/images/profile-portrait.webp`) or the 3D Anime Room `Closet-3` anchor (`js/room-data.js`) — *Designer call: leave Home entry points untouched*.
- Adding a scrollable multi-section page below the hero (this is strictly a zero-scroll, one-screen full-viewport stage inside `.pg.p2`).
- Adapting the scene palette to dark mode when `html[data-theme="dark"]` is active (like `Record Wall` `p1`, the editorial cool fog-grey lighting `#E6E8EA` is locked to match the daylight studio photography on Zikri's jacket).
- Introducing a build tool, bundler, or external runtime dependency.

### Anti-Goals (Failure Conditions)
- Visible hard vertical crop seams on Zikri's lower sleeves at `1440×900` or `2560×1080`.
- Pixel misalignment or silhouette jump between Layer A (masked) and Layer B (unmasked) when brushing across the face/hood.
- Red rim filling the entire fading trail flat red instead of appearing strictly along the spatial gradient edge of the trail.
- External image hosts or `<iframe>` violating `index.html`'s strict CSP (`default-src 'none'; img-src 'self' data: blob:`).
- Leaking WebGL contexts, `requestAnimationFrame` loops, `ResizeObserver`, `pointermove` listeners, or `keydown` handlers after leaving `p2`.
- Portfolio modal swipe-to-close or text selection hijacking mouse/touch unmask strokes.
- Global CSS rules (`theme.css`, `pages.css`, `base.css`) tinting, scrolling, or shrinking `.pg.p2`, or `.pg.p2` styles leaking to any other card (`p0`, `p1`, `p3`–`p9`).

---

## 3. Constraints

- **Zero dependencies / static GitHub Pages**: plain HTML, CSS, and vanilla JS matching the repository conventions (`IIFE`, `window.ZK3D.registerPage(2, ...)`).
- **Strict Content-Security-Policy** in `index.html`:
  `default-src 'none'; script-src 'self' https://cdn.jsdelivr.net; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' blob: ...; object-src 'none'; base-uri 'self'; form-action 'none';`
  - All images and SVG textures MUST be served from `'self'` (`assets/me/...`) or `data:` URI.
  - All fonts MUST come from `https://fonts.googleapis.com` / `https://fonts.gstatic.com`.
- **Portfolio Lifecycle & Hooks**:
  - `js/motion3d.js` calls the registered mount function on `.pg.p2` open and invokes its returned cleanup function on close/switch.
  - `js/carousel.js` routes `Escape` on `cur === 2` through `window.__zkMeExitHome` when defined, calls `window.zkClosePage()` to return Home, calls `window.zkJumpPage(idx)` to jump directly to another card (`0`: Story, `5`: Proyek, `6`: Kontak), and ignores swipe gestures inside elements matching the exclusion selector at line 2548.
  - `js/i18n.js` skips DOM auto-translation inside `[data-i18n-own="1"]` and dispatches `window` event `zk-lang` when the user switches languages (`window.ZK.lang`).

---

## 4. Approaches Considered & Chosen Approach

| Approach | Summary | Trade-Offs |
|---|---|---|
| **1. Native Isolated Module + Cleaned Local WebP Pair *(Chosen)*** | Dedicated `css/me-unmask.css`, `js/me-unmask-data.js`, and `js/me-unmask.js` registered via `ZK3D.registerPage(2, ...)`. Split `d355e1ba...png` into pixel-locked `2048×1360` WebP alpha pair (`zikri-masked.webp`, `zikri-open.webp`) with identically rounded/extended lower sleeve outer edges; pre-bake marching-squares `assets/me/contour.svg`; load all 4 fonts via `index.html` Google Fonts; delete all legacy `me-dive` assets & code. | **Pros:** Instant mount inside card-flip & 3D Room transitions, zero CSP relaxation, full native integration (`Esc`, `zkJumpPage`, 8 languages), 0 ms contour generation lag, full sling bag visible without sleeve crop edges. **Cons:** Requires strict `.pg.p2` CSS scoping and careful one-time image preparation of the lower sleeve edges. |
| **2. Standalone `me.html` via `<iframe>`** | Single-file HTML with base64 fonts mounted via full-viewport `<iframe>` inside `.pg.p2`, bridged via `postMessage`. | **Pros:** Automatic CSS isolation; independently openable URL. **Cons:** Requires weakening CSP (`frame-src 'self'`), mount flash/delay, bloated base64 fonts, brittle `Esc`/focus/WebGL cleanup across frames. |
| **3. Native Module + Zoom Crop Without Sleeve Cleanup** | Same code architecture as Approach 1, but crops out the split sleeve edges purely by zooming the portrait larger so `y >= 709` falls below frame bottom `y = 900`. | **Pros:** Zero pixel edits to the source sleeves. **Cons:** Crops off much of the black crossbody sling bag and crowds the `1440×900` hero composition. |

**Decision:** User selected **Approach 1** and asked for high visual, typographic, and animation polish across the board.

---

## 5. Exact Asset, Visual & Functional Specification

### 5.1 Image Asset Pipeline (Source → Local `2048×1360` WebP Alpha Pair)
- **Source file:** `assets/me/d355e1ba-e7a6-4981-97d4-893a99dd40aa.png` (`1536 × 1024` RGBA side-by-side diptych; verified `dx = 0, dy = 0`, `0.03%` alpha diff, `<1.1%` torso/hood RGB diff).
  - Left half (`x: 0..768`): **Layer B — Unmasked** (Zikri's face visible, hood up).
  - Right half (`x: 768..1536`): **Layer A — Masked** (smoked visor + matte black face mask, hood up).
- **Pixel-locked framing onto `2048 × 1360` transparent RGBA canvas:**
  - Source hood top (`src_y = 64`) maps to `img_y = 140` → frame `y = 70` (exact match to brief).
  - Source bottom (`src_y = 1024`) maps to `img_y = 1360` → frame `y = 928` (cleanly cropped at frame bottom `y = 900`).
  - Scale factor `S_img = 1220 / 960 = 1.270833` (resized with Lanczos resampling).
  - Source hood horizontal center (`src_x = 405`) maps to `img_x = 1003` → frame `x = 705` (exact match to brief).
  - Shared silhouette & visor retouch *(Designer call)*:
    - Retouch out the AI-garbled `"OHIMI"` lettering at the top-center of the smoked visor (`src_x: 360..432, src_y: 225..264` in right half) and the tiny blurry bottom-right lens mark cleanly into the surrounding glossy smoked glass so the visor is spotless and unbranded (avoids repeating `"ZIKRI"` right in front of the monumental `ZIKRI` wordmark and lets the glowing cherry-red unmask trail sweep cleanly across pure dark glass).
    - To eliminate the straight vertical crop along the outer lower sleeves (`src_y = 709..1023` on right edge `x=767`, `src_y = 789..1023` on left edge `x=0`), smoothly extend and organically curve the outer lower sleeve silhouette (~45–65 px outward following the existing shoulder slope with matching off-white matte fabric lighting/fold shading) **identically on both Layer A and Layer B**, and apply a single shared alpha mask (`alpha = min(alphaA, alphaB)` outside the face/visor cavity, unified smooth anti-aliased edge) so brushing anywhere on the jacket/hood/sleeves never shifts a single boundary pixel.
    - Outside the visor/mask reveal zone (`src_x: 200..615, src_y: 150..490`, feathered smoothly over 12 px), blend/lock Layer B's jacket/hood/sling pixels to Layer A so the torso/hood/sling remain 100% static when unmasking (only the face, visor, and mask transition, eliminating even the 1% AI compression micro-flicker!).
- **Final outputs:**
  - `assets/me/zikri-masked.webp` (`2048 × 1360`, lossless/high-quality `q=88` RGBA WebP — Layer A default view + `<img>` fallback).
  - `assets/me/zikri-open.webp` (`2048 × 1360`, `q=88` RGBA WebP — Layer B unmasked reveal).
  - Delete raw `assets/me/d355e1ba-e7a6-4981-97d4-893a99dd40aa.png` after generating and visually inspecting both WebP outputs.

### 5.2 Topographic Contour Texture (`assets/me/contour.svg`)
- Generated offline via a deterministic Python script implementing the exact brief specification:
  - `viewBox="0 0 1440 900"`, `preserveAspectRatio="none"`.
  - Marching squares over a seeded 3-octave 2D value-noise field:
    - Scales: `260 px`, `120 px`, `55 px`; weights: `0.65`, `0.25`, `0.10`.
    - Grid step: `12 px`; iso levels: `0.30` to `0.80` in steps of `0.03`.
  - Edge weight filter at segment midpoint:
    `dx = (x - 720) / 720`, `dy = (y - 450) / 450`,
    `w = clamp((max(|dx| * 1.05, |dy| * 0.6) - 0.35) / 0.5, 0, 1)`.
    Keep only segments with `w > 0.05`.
  - Partition kept segments into 4 SVG `<g>` groups by `w` quartile with `stroke="#9AA0A6"`, `stroke-width="1"`, `stroke-linecap="round"`, `fill="none"`, and `stroke-opacity` of `0.18`, `0.36`, `0.55`, `0.75` (polylines chained where endpoints match to keep SVG compact and crisp).
- Saved locally as `assets/me/contour.svg` (rendered inside `.mu-tex` with `background: url("../assets/me/contour.svg") center/100% 100% no-repeat` — 0 ms runtime CPU cost, CSP `'self'` compliant).

### 5.3 Fonts & Colour Tokens
- **`index.html` Google Fonts stylesheet** updated to include:
  - `Archivo:wdth,wght@100,500;100,600;100,700;125,900` (used as `font-family: "Archivo", sans-serif; font-weight: 900; font-stretch: 125%; font-variation-settings: "wdth" 125, "wght" 900;` for the monumental wordmark; preserves existing `500;600;700` at width 100% for other portfolio cards).
  - `Sora:wght@500..600` (headlines & body inside `.pg.p2`).
  - `JetBrains+Mono:wght@400..700` (micro labels, nav, tags, spec panels, tooltips).
  - `Silkscreen:wght@400` (loader wordmark).
- **Scoped CSS custom properties on `.pg.p2`** (immune to global `[data-theme="dark"]`):
  - `--mu-bg: #E6E8EA`
  - `--mu-soft: #CBD7D7`
  - `--mu-mid: #4D4A4E`
  - `--mu-ink: #111012`
  - `--mu-red: #E0313F`
  - `--mu-panel: #1B1C1F`
  - `--mu-panel-fg: #E9EAEC`
- **Page Lock & Open Transition Reconciliation *(Designer call)*:**
  - `position: fixed !important; inset: 0 !important; width: 100% !important; height: 100dvh !important; overflow: hidden !important; background: var(--mu-bg) !important; color: var(--mu-ink) !important;`
  - Hide legacy portfolio chrome inside `.pg.p2`: `> .pgb > .bg, > .pgb > .bk, > .pgb > .pnav, #zkBar { display: none !important; }`.
  - **Bypass `#veil` and `#pgb` `0.32s` fade delay on `.pg.p2`**: In `css/base.css`, `.veil` (`z-index: 5`) stays opaque for `140 ms` (fading until `740 ms`) and `.pgb` waits `320 ms` before fading in — which would hide `#muLd`'s entire `0–510 ms` Silkscreen flicker and progress bar. Therefore `css/me-unmask.css` sets `.pg.p2 > .veil { display: none !important; }` and `.pg.p2 > .pgb { opacity: 1 !important; transition: none !important; }`, AND `PAGES[2]` in `js/carousel.js` pre-renders the `#09090A` `#muLd` curtain directly in the initial HTML shell (eliminating any `40 ms` `#E6E8EA` flash before `motion3d.js` mounts). Under `prefers-reduced-motion: reduce`, CSS hides `#muLd` immediately (`display: none !important;`).
  - `.me-unmask` sets `touch-action: none; user-select: none; -webkit-user-select: none; cursor: crosshair; font-family: "Sora", system-ui, sans-serif; -webkit-font-smoothing: antialiased;`.

### 5.4 Scaling System (`1440 × 900` Frame + Viewport HUD Unit `k`)
Recomputed on mount, `resize`, and `ResizeObserver` over the stage (`vw`, `vh`):

| Tier | Condition | Frame (`#muFrame`: `translate(var(--fx), var(--fy)) scale(var(--s))`) | UI Unit `k` & Special Layout |
|---|---|---|---|
| **L** (Landscape) | `vw / vh >= 1.05 && vh >= 560` | `s = vw / 1440`; `fx = 0`; `fy = (vw / vh > 1.6) ? 0 : vh - 900 * s` | `k = Math.min(vw / 1440, vh / 900)` |
| **S** (Short landscape) | `vw / vh >= 1.05 && vh < 560` | `s = vh / 900`; `fx = 0.64 * vw - 700 * s`; `fy = 0` | `k = s`. Left HUD column `--colw = clamp(190, fx + 300 * s - 32, 330)` px holds `.mu-card` (`top: 56px`) and `.mu-hint` (`bottom: 14px`). Headline size `16px`. |
| **P** (Portrait) | `vw / vh < 1.05` | HUD stacks at top: `.mu-card` at `top: 64px`, `.mu-hint` `10px` below it. Measure rendered `cardH`, `hintH`; `stackBottom = 64 + cardH + 10 + hintH + 12`. Then `s = Math.min(vw / 420, Math.max(0.28, (vh - stackBottom) / 780), (vw / 900) * 1.9)`, `fx = vw / 2 - 705 * s`, `fy = vh - 900 * s`. | `k = Math.min(1, vw / 900)`. Nav pill shifts to top-right (`right: 16px`, `border-radius: 8px`, `gap: 16px`). |

- **S & P Frame Refit Rules:**
  - Visible frame window: `winL = Math.max(0, (colR - fx) / s)` (where `colR = (tier === 'S') ? (16 + colw) : 0`), `winR = Math.min(1440, (vw - fx) / s)`, `avail = Math.max(220, winR - winL - 40 / s)`.
  - Wordmark font size scales proportionally to fit `avail` inside `winL..winR` centered horizontally, top anchored to `131 - 0.107 * font`.
  - Chevrons shift to viewport edges: `--clx = -fx / s`, `--crx = (vw - fx) / s - 1440`; `#muChevTR` clips above frame top (`clip-path: inset(0 -2000px -2000px -2000px)`).
  - Tags shift right by `--tagx = Math.max(0, (colR - fx) / s + 16 / s - 255)` (leader lines and brackets shift by the same `--tagx`).
  - Tags, brackets, and tag leader lines are hidden when `(tier === 'P' && vw < 640)` or `(tier === 'S' && vw < 700)`.
- **Text & Touch Minimums:**
  - All HUD text uses `max(11px, calc(Npx * var(--k)))`.
  - Frame tags use `font-size: max(11px, calc(11px / var(--s)))`, `height: max(21px, calc(22px / var(--s)))`, and invisible tap padding or `min-height: max(24px, calc(24px / var(--s)))` so screen touch targets are always `>= 24px`.
  - Logo chip, nav links, and spec close button (`28×28`) all guarantee `>= 24px` interactive height/width on every viewport.

### 5.5 Layers & DOM Order (Back to Front, Desktop `1440×900` Frame Coords)
1. **Contour Texture (`.mu-tex`)** — viewport layer inside `.me-unmask`, `inset: -24px`, `assets/me/contour.svg` at `100% 100%`, `opacity: 0.6`, masked by `radial-gradient(ellipse 48% 58% at 50% 46%, transparent 35%, #000 80%)`.
2. **Design Frame (`#muFrame`, `1440×900`)**:
   - **Chevrons (`#muChevTR`, `#muChevL`)**: full-frame `<svg viewBox="0 0 1440 900" overflow="visible">`, `fill: var(--mu-red)`.
     - `#muChevTR`: `polygon points="560,-400 723,-400 1515,195 1352,195"`.
     - `#muChevL`: `polygon points="-54,462 101,462 281,642 281,660 -60,926 -60,792 134,636"`.
   - **Wordmark (`#muWm`)**: text **`ZIKRI`** in `Archivo` width `125%`, weight `900`, `line-height: 1`, `color: var(--mu-ink)`. Sized and tracked (`~348px`, calibrated in browser to fill exact `x 95–1375`, `y 131–363` ink box on `1440×900`). Built with 1 solid copy (`.mu-band`) + 6 horizontal clipped copies (`.mu-slice`, `clip-path: inset(...)`) removed at `T + 520 ms`. Contains two em-sized frosted glass panels (`rgba(232,234,236,.34)`, `backdrop-filter: blur(11px) saturate(110%)`, `1px solid rgba(255,255,255,.75)`):
     - `.mu-g1` (lower bar of `Z`): positioned over lower `Z`, no right border, `mask-image: linear-gradient(90deg, #000 80%, transparent)`.
     - `.mu-g2` (over `RI`): chamfered top-left corner (`clip-path: polygon(.11em 0, 100% 0, 100% 100%, 0 100%, 0 .11em)` with matching 1 px white chamfer border via SVG/pseudo-edge) + right vertical diagonal hatch strip (`repeating-linear-gradient(-45deg, rgba(255,255,255,.95) 0 2px, transparent 2px 6px)`).
   - **Model (`#muModel`)**: `left: 0; top: -28px; width: 1440px; height: 956px;`. Contains `<img class="mu-img" src="assets/me/zikri-masked.webp" ...>` and `<canvas class="mu-gl">`. Once WebGL initializes, `#muModel` gains `.gl` (canvas fades in smoothly, `<img>` hides). Subtle studio depth `drop-shadow(0 22px 42px rgba(17, 16, 18, 0.14))` on `#muModel` separates Zikri's bone-white shell cleanly from `#E6E8EA`.
   - **Decorative SVG (`#muDeco`)**: full-frame `<svg viewBox="0 0 1440 900">`, `stroke="#4D4A4E"`, `stroke-width="1"`, `vector-effect="non-scaling-stroke"`:
     - Tag leader lines (inside a `<g class="mu-tag-lines">` translating by `--tagx`): `M403 411 H447 L527 448` and `M430 465 H462 L498 486` (`stroke-opacity: 0.75`).
     - Hairline `282,626 → 462,497` (`stroke-opacity: 0.55`).
     - Three crosshairs (circle `r="7"` + cross `±13`, `stroke-width="1.2"`, `opacity="0.8"`) at `(265, 83)`, `(980, 433)`, `(1188, 578)`.
   - **Kit Tags (`#muTags`)**:
     - Tag 1 (`left: 288px, top: 401px`): **`ZKR 01 / PROFILE`** (clicking opens the `IDENTITY` spec card directly).
     - Tag 2 (`left: 262px, top: 455px`): **`ZKR 02 / STACK + WORK`** (clicking opens the `DAILY STACK` spec card directly).
     - Style: `--mu-red` fill, `#FFFFFF` JetBrains Mono `700`, `letter-spacing: 0.02em`, uppercase, `padding: 0 0.64em`, 5 px opposite diagonal chamfer (`clip-path: polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 5px 100%, 0 calc(100% - 5px))`).
     - Four 10 px L-shaped slate brackets (`1px solid var(--mu-mid)`, `opacity: 0.7`) at `(281,393)`, `(255,447)` (top-left) and bottom-right matched to tag bounds.
3. **Viewport HUD (Pinned above frame, scaled by `k`)**:
   - **Header**:
     - **Logo chip** (`<button type="button" class="mu-logo">`): `left: max(16px, 38k)`, `top: max(14px, 22k)`, `width: max(44px, 62k)`, `height: max(24px, 24k)`, `--mu-panel` background, 5 px cut corners, three `5×9` `--mu-red` bars skewed `-20deg` with `3px` gap. Clicking closes `p2` back to Home (`window.zkClosePage()`).
     - **Nav pill** (`<nav class="mu-nav">`): centered at `top: max(12px, 18k)` (`right: 16px` in Tier P), `height: max(28px, 32k)`, `gap: max(18px, 44k)`, `padding: 0 max(14px, 22k)`, `border: 1px solid rgba(17,16,18,.16)`, `border-radius: 0 0 8px 8px` (`8px` in P), `background: rgba(240,241,242,.55)`, `backdrop-filter: blur(8px)`. Three `<button type="button">` items in JetBrains Mono `500`, `max(11px, 10k)`, `letter-spacing: 0.12em`, uppercase, hover `--mu-red`:
       - **Story** → `window.zkJumpPage(0)`
       - **Proyek** → `window.zkJumpPage(5)`
       - **Kontak** → `window.zkJumpPage(6)`
   - **Copy Card (`.mu-card`, bottom-right)**:
     - Desktop: `right: max(16px, 42k)`, `bottom: max(16px, 67k)`, `width: min(calc(100vw - 32px), max(250px, 435k))`, padding `max(14px, 31k) max(14px, 24k) max(16px, 55k) max(16px, 37k)` (spans `x 963–1398, y 652–833` at `1440×900`).
     - Surface: `rgba(236,238,240,.5)`, `backdrop-filter: blur(16px) saturate(120%)`, `1px solid rgba(255,255,255,.85)`, top-left & bottom-right corners cut `14px`.
     - Crosshair SVG (`max(16px, 24k)`) at top-right.
     - Eyebrow (JetBrains Mono `500`, `max(11px, 10.5k)`, uppercase, `--mu-mid`): e.g. ID: `Medan · Front-End & UI` / EN: `Medan · Front-End & UI`.
     - Headline (Sora `600`, `max(17px, 33k)`, `line-height: 1.09`, `letter-spacing: -0.025em`, `--mu-ink`): e.g. ID: `Merancang web tajam.<br>Dibangun setiap hari.` / EN: `Built for sharp web.<br>Crafted every day.`
   - **Hint Panel (`.mu-hint`, bottom-left)**:
     - Desktop: `left: max(16px, 40k)`, `bottom: max(16px, 55k)`, `width: max-content`, `min-width: min(calc(100vw - 32px), 418k)`, `--mu-panel` fill, `#E9EAEC` text, top-left & bottom-right cut `12px`, padding `max(10px, 20k) max(14px, 20k) max(10px, 20k) max(34px, 56k)`.
     - Left hatched strip (`width: max(8px, 12k)`, `top/bottom: 8px`, `repeating-linear-gradient(-45deg, #E9EAEC 0 2px, transparent 2px 5px)`).
     - Line 1: `Arahkan kursor untuk unmask / klik bagian untuk spek` (EN: `Hover to unmask / click a piece to view`).
     - Line 2: `ESC / Logo ← Beranda` (EN: `ESC / Logo ← Home`).
4. **Floating Overlays (`#muTip`, `#muSpec`, fixed above HUD, `z-index: 30 / 35`)**:
   - **Hover Tip (`#muTip`)**: red badge (piece title, JetBrains Mono `700`, `11px`, `5px 8px` padding) stacked over dark bar `CLICK TO VIEW [SPECS]` (`[SPECS]` in `--mu-red`, localized). Tracks pointer at `+18/+16`, flips near right/bottom edges, `160ms` opacity fade.
   - **Spec Card (`#muSpec`)**: `260px` wide dark `--mu-panel`, top-left & bottom-right corners cut `12px`, `16px 18px` padding, `8px` red square + title (JetBrains Mono `700`, `12px`, `letter-spacing: 0.12em`), 3 uppercase `11px` spec rows separated by `1px solid rgba(255,255,255,.12)`, and `28×28` `×` close button. Opens `20px` right of click (or centered at bottom when `vw < 640`), clamped inside viewport, animating `opacity` (`0.2s`) and `translateY(6px -> 0)` (`0.3s cubic-bezier(.2,.7,.2,1)`). Closes on `×`, `Esc`, or click on empty stage.
5. **Accessible Keyboard Hotspot Controls**:
   - Screen-reader/keyboard-focusable button list (`class="mu-sr-pieces"`) for all 5 interactive pieces so keyboard-only users can Tab through and open each spec card without needing a mouse.
6. **Opening Loader (`#muLd`, fixed `z-index: 50`)**:
   - 10 `#09090A` horizontal strips (`10%` height each), centered **`ZIKRI`** in Silkscreen `clamp(34px, 6vw, 72px)` cherry red (`letter-spacing: 0.06em`), first letter `Z` with ghost copy (`rgba(224,49,63,.35)`, offset `-0.32em / -0.18em`) jumping `(-6, -4)px` for `120ms` at `300ms`, and `3px` red progress bar along bottom edge.

### 5.6 Interactions

#### 5.6.1 WebGL Unmask Trail
- **Offscreen trail buffer:** `360 × 239` 2D canvas cleared to `#000000`.
- **Coordinate mapping** from frame coordinates `(fx, fy)`:
  `tx = (fx / 1440) * 360`, `ty = ((fy + 28) / 956) * 239`.
- **Brush stamping:** on `pointermove` (always for `mouse`; while pressed for `touch`/`pen`, plus tap-start stamp on `pointerdown` for immediate touch feedback), stamp radial blobs along the segment from previous point with `r = 24 + 10 * min(1, d / 18)`, step `0.25 * r`, radial gradient (`rgba(255,255,255,.9)` at 0, `.55` at 0.6, `0` at 1), `globalCompositeOperation = "lighter"`. Reset stroke if jump `d > 70` trail px.
- **Exponential decay:** per frame fill with `rgba(0,0,0, 1 - Math.pow(0.05, dt / 850))` (~0.85 s time constant). Energy resets to `1` on input, decays `energy *= Math.pow(0.05, dt / 900)`, stops loop and clears canvas once `energy <= 0.004`.
- **Exact Fragment Shader** (`uA`, `uB`, `uT`, `uTime`, `uTexel = vec2(1.0/360.0, 1.0/239.0)`, premultiplied output):
  - `nz = vnoise(uv * vec2(14.0, 9.3) + uTime * vec2(0.35, -0.2)) * 0.55 + vnoise(uv * vec2(34.0, 22.0) - uTime * 0.5) * 0.45;`
  - `tr = texture2D(uT, uv).r + (nz - 0.5) * 0.16;`
  - `m = smoothstep(0.40, 0.47, tr);`
  - `vec4 ca = texture2D(uA, uv); vec4 cb = texture2D(uB, uv);`
  - `float a = mix(ca.a, cb.a, m); vec3 rgb = mix(ca.rgb, cb.rgb, m);`
  - Spatial gradient edge detector (`dx = 1.6 * uTexel.x`, `dy = 1.6 * uTexel.y`):
    `gx = texture2D(uT, uv + vec2(dx, 0.0)).r - texture2D(uT, uv - vec2(dx, 0.0)).r;`
    `gy = texture2D(uT, uv + vec2(0.0, dy)).r - texture2D(uT, uv - vec2(0.0, dy)).r;`
    `edge = smoothstep(0.012, 0.07, length(vec2(gx, gy)));`
  - `glow = edge * (1.0 - smoothstep(0.0, 0.2, abs(tr - 0.43)));`
  - `line = edge * smoothstep(0.405, 0.43, tr) * (1.0 - smoothstep(0.43, 0.455, tr));`
  - `vec3 red = vec3(0.878, 0.192, 0.247);`
  - `rgb = mix(rgb, red, glow * 0.78);`
  - `rgb = mix(rgb, vec3(1.0, 0.86, 0.87), line * 0.9);`
  - `rgb += red * glow * glow * 0.25;`
  - `gl_FragColor = vec4(rgb * a, a);`
- **Backing store:** `width = min(2048, round(1440 * s * min(dpr, 2)))`, height proportional (`width * 956 / 1440`).
- **Fallback:** if WebGL context creation fails or `prefers-reduced-motion: reduce`, the masked `<img>` (`zikri-masked.webp`) stays visible cleanly and all hotspots/spec cards work normally.

#### 5.6.2 Five Interactive Profile Hotspots (Calibrated to Zikri's Mapped Portrait, First-Match Wins)
Coordinates in `1440 × 900` frame space:

| Priority | ID & Title (EN / ID) | Hit Area (Frame px) | Spec Lines (EN — localized in all 8 languages) |
|---|---|---|---|
| 1 | `visor` — **VISUAL EYE** / **VISI VISUAL** | Rect `x: 580..830, y: 214..321` | `Interface & UI design` · `Editorial typography & motion` · `Pixel-sharp visual craft` |
| 2 | `mask` — **IDENTITY** / **IDENTITAS** | Rect `x: 589..821, y: 312..437` | `M. Zikri Al-Bukhori` · `Medan, North Sumatra` · `SMK Swasta Mandiri · RPL` |
| 3 | `hood` — **MINDSET** / **POLA PIKIR** | Ellipse center `(705, 268)`, radii `188 × 200` | `Fast & clean semantic code` · `Mobile to 2560px responsive` · `Detail-obsessed execution` |
| 4 | `sling` — **DAILY STACK** / **STACK HARIAN** | Bag rect `x: 647..902, y: 625..928` OR strap rect `x: 504..665, y: 464..656` | `HTML5 · CSS3 · Tailwind · JS` · `GSAP · Anime.js · WebGL` · `React · Vue · AI workflows` |
| 5 | `shell` — **CURRENT ROLE** / **PERAN SAAT INI** | `y > 437 && x >= 270 && x <= 1125` inside ellipse center `(705, 920)`, radii `430 × 510` | `Front-End & UI Designer` · `Intern at DigitalCODE` · `Open for freelance & collab` |

#### 5.6.3 Magnetic Repel Parallax
- Normalized pointer target `tx, ty ∈ [-1, 1]`, resets to `(0, 0)` on `pointerleave` and touch release (`pointerup` / `pointercancel`).
- Exponential follow per frame: `c += (target - c) * (1 - Math.exp(-dt / 220))`; rAF stops once `|target - c| < 0.0008`.
- Applied via CSS `translate` property (`translate: (-cx * d)px (-cy * d * 0.7)px`) so it never collides with `transform`:
  - Chevrons (`#muChevTR`, `#muChevL`): `d = 24` frame px
  - Tags group (`#muTags`): `d = 20` frame px
  - Deco SVG (`#muDeco`): `d = 18` frame px
  - Wordmark (`#muWm`): `d = 14` frame px
  - Frosted glass panels (`.mu-g1`, `.mu-g2`, stacked inside `#muWm`): extra `d = 9` frame px
  - Contour texture (`.mu-tex`): `d = 8 * k` viewport px
  - Copy card & Hint panel (`.mu-card`, `.mu-hint`): `d = 7 * k` viewport px
  - Model (`#muModel`), Logo chip (`.mu-logo`), Nav pill (`.mu-nav`): stationary (`d = 0`).

### 5.7 Opening Sequence (Plays on Mount of `p2`)
Exact choreography from the brief:
- `0 ms`: `#muLd` active (10 `#09090A` horizontal strips), Silkscreen `ZIKRI` centered, `3px` red progress bar scales `0 -> 0.8` over `420 ms` (`cubic-bezier(.3,.6,.3,1)`).
- `40 + i*70 ms`: each letter of `ZIKRI` flickers in (`opacity 0 -> 1 [30%] -> .2 [50%] -> 1`, `200 ms`, `steps(4)`). First letter `Z` ghost jumps `(-6, -4)px` for `120 ms` at `300 ms`.
- Wait for `Promise.all([maskedImgLoaded, openImgLoaded, fontsLoaded, min420ms])` (with `5000 ms` failsafe).
- Initialize WebGL renderer & textures; scale progress bar `0.8 -> 1` in `90 ms`.
- `T = ready + 90 ms`: loader word & bar fade out (`60–80 ms`); 10 horizontal strips slide sideways (even left `-104%`, odd right `+104%`, `260 ms`, `cubic-bezier(.7,0,.3,1)`, random `0–170 ms` delay).
- `T + 60 ms`: 6 wordmark slices enter from `±40–130 px` (`opacity 0 -> 1`, `-25%` overshoot at 60%, `360 ms`, `steps(5)`); solid wordmark appears at `T + 440 ms`, slices removed at `T + 520 ms`.
- `T + 120 ms`: `#muModel` fades in from `brightness(1.9) contrast(0.6)` to normal (`420 ms`, `cubic-bezier(.2,.7,.2,1)`).
- `T + 180 / T + 240 ms`: `#muChevL` slides from `-420 px` and `#muChevTR` from `+420 px` (`520 ms`, `cubic-bezier(.2,.8,.2,1)`).
- `T + 360 + i*55 ms`: HUD settles in exact order (`logo`, `nav`, `deco`, `g1`, `g2`, `tag 1`, `tag 2`, `brackets`, `card`, `hint`): `opacity 0 -> 1` + `translateY(8px -> 0)` (`14px -> 0` for card & hint), `900 ms`, `cubic-bezier(.16,.84,.24,1)` (nav fades only).
- `T + 700 ms`: `#muLd` removed from DOM.

### 5.8 Reduced Motion, 8-Language Support & Esc Behavior
- **`prefers-reduced-motion: reduce`**: skip loader completely, show all elements immediately, skip WebGL trail (keep static `zikri-masked.webp`), disable parallax, show hover tip and spec card without transitions; clicking hotspots & tags still opens spec cards.
- **8 Languages (`id, en, zh, es, ar, fr, ja, ko`)**: full localized dictionary in `js/me-unmask-data.js` reacting live to `zk-lang`. Outer `.me-unmask` keeps `dir="ltr"` so pixel coordinates never mirror; localized text containers (`.mu-card`, `.mu-hint`, `#muTip`, `#muSpec`) toggle `dir="rtl"` when `lang === "ar"`.
- **`Escape` key (`window.__zkMeExitHome`)**: if `#muSpec` is open, close `#muSpec` and consume the `Escape`; if `#muSpec` is already closed, invoke `window.zkClosePage()` cleanly.

### 5.9 Files to Create, Update & Delete
- **Create:**
  - `assets/me/zikri-masked.webp` & `assets/me/zikri-open.webp` (`2048 × 1360` RGBA WebP)
  - `assets/me/contour.svg` (pre-baked marching-squares topographic contour SVG)
  - `css/me-unmask.css`
  - `js/me-unmask-data.js` (hotspot hitboxes, 8-language copy, asset paths)
  - `js/me-unmask.js` (WebGL unmask shader, 3-tier scaling, opening slice-glitch sequence, magnetic repel parallax, HUD & spec cards, deterministic cleanup)
- **Update:**
  - `index.html` (Google Fonts link, replace `css/me-dive.css` with `css/me-unmask.css`, replace `js/me-dive.js` with `js/me-unmask-data.js` + `js/me-unmask.js`)
  - `js/carousel.js` (`PAGES[2]` host container `<div class="me-unmask" data-i18n-own="1" dir="ltr" role="region" aria-label="Profil M. Zikri Al-Bukhori">` pre-rendering the `#09090A` `#muLd` loader curtain so opening card `Me` shows zero flash before `motion3d.js` mounts; replace `.me-dive` with `.me-unmask` in swipe-ignore selector at line 2548)
  - `css/pages.css` (remove `.pg.p2` from legacy `user-select: text` rule at line 3476)
  - `js/page-enhancers.js` (update `p2` comment)
- **Delete:**
  - `css/me-dive.css`, `js/me-dive.js`
  - `assets/me/plate.png`, `assets/me/cut.png`, `assets/me/case-plate.png`, `assets/me/trans.mp4`, `assets/me/trans-rev.mp4`, `assets/images/me-studio-plate.webp`, and source `assets/me/d355e1ba-e7a6-4981-97d4-893a99dd40aa.png` (only after WebP pair is verified).

---

## 6. What's Left to the Builder

- Exact Python script implementation for splitting `d355e1ba-e7a6-4981-97d4-893a99dd40aa.png`, organically extending/rounding the lower outer sleeves identically on both layers, and generating `assets/me/contour.svg` (script can live as a scratch script or under `scripts/`, verified visually via Playwright & image inspection).
- Fine-tuning exact `font-size`, `letter-spacing`, and `g1`/`g2` em offsets of `"ZIKRI"` in Playwright at `1440×900` so its ink box lands precisely at `x 95–1375, y 131–363` and `g1`/`g2` sit cleanly over `Z` and `RI`.
- Fine-tuning subtle model drop-shadow and sleeve edge feathering visually at `320×568`, `568×320`, `768×1024`, `1024×768`, `1440×900`, and `2560×1080`.
- Browser verification of WebGL unmask rendering, spatial-gradient-only cherry rim, parallax settle, opening loader glitch wipe, reduced motion, non-WebGL fallback, 8-language switching, and zero console errors / memory leaks on repeated open/close cycles.
