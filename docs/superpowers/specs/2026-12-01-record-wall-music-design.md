# Record Wall — Music Section (`p1`) Complete Overhaul Design

**Date:** 2026-12-01
**Target:** Portfolio Card #1 (`p1` — Music) in `/home/zikripacaryuha/my-portofolio`
**Status:** Approved

---

## 1. Intent & Why

Completely replace the legacy Music page (`p1` — K-pop MP3 playlist, guitar cutout, and sunlit rosette visualizer) with **Record Wall**: a tactile, full-viewport interactive white living-room scene where a smart-home music interface is projected onto the blank back wall and 44 vinyl record spines stand along the low white ledge beneath it.

The user explicitly requested **100% fidelity to the Record Wall specification** — recreating every value, string, coordinate, timing, album entry, visual motif, interactive state, and Web Audio synthesizer behavior exactly, integrated seamlessly as page `p1` inside the existing zero-dependency portfolio.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Exact visual & spatial fidelity** to the Record Wall specification on a fixed `1600 × 893` design canvas scaled uniformly (`cover`, centered) so all UI elements remain pixel-locked to the living-room photograph at any viewport aspect ratio.
2. **Always-white wall**: no ambient color tinting or dark-mode color shift when pulling records or when the portfolio's global dark theme (`data-theme="dark"`) is active.
3. **Complete 44-record catalog**: all 12 illustrated albums (with vendored local WebP covers) and 32 plain albums (with procedurally generated square sleeves cycling 5 geometric motifs), interleaved in exact order across the shelf.
4. **Fluid pull-out choreography**: sleeve rises and unfolds directly from the clicked spine's exact position/size (`0.82s`), vinyl slides out (`0.8s`), tonearm fades in at `-8°` and swings to `+27°` on play (`0.9s`), and putting the record back reverses cleanly (`0.22s` delay + `0.52s` fold).
5. **Pure Web Audio API synthesis**: unique per-shelf-position groove (soft vinyl crackle + 3-note triangle pad + 6-note plucked sine arpeggio) with `1.2s` fade-in and `0.25s` fade-out, zero audio files.
6. **Seamless portfolio integration**: opens from both the Home radial card wheel (`Music`, card index `1`) and the 3D Anime Room (`_Music-player_` hotspot), exits cleanly via `"⇥  Logout"` or `Escape` (when already in Wall view), and tears down audio/timers/listeners deterministically on exit.
7. **Full accessibility & reduced-motion support**: semantic `<button>` controls, exact ARIA labels, keyboard navigation (`ArrowLeft`, `ArrowRight`, `Space`, `Escape`), and instant transitions under `prefers-reduced-motion: reduce`.

### Non-Goals
- Personalizing strings/identity away from the prompt (the header stays `"Michael"`, `"⇥  Logout"`, `"18°C"`, `"Little bit cloudy"`, etc., per explicit user instruction).
- Translating Record Wall UI text through `js/i18n.js` (the container sets `data-i18n-own="1"` and `dir="ltr"` so Arabic RTL or other locales never alter strings or mirror room-locked coordinates).
- Keeping or mixing the legacy 6 K-pop MP3 files (`assets/audio/lagu-1.mp3`..`lagu-6.mp3`) into the new player.
- Redesigning the Home wheel `Music` card thumbnail (`assets/images/music-portrait.webp` remains untouched — *builder/designer call, user may override*).
- Adding external JS/CSS libraries or a build step.

### Anti-Goals (What Would Make This a Failure)
- Any tinting, dark-mode inversion, or background color shift on the living-room wall when a record is pulled or when the site is in dark mode.
- Portfolio chrome (`.bk`, `.pnav`, `#zkBar`, legacy `.bg` rosette/cutout) appearing over the living-room scene or breaking full-viewport `overflow: hidden`.
- External image links blocked by `index.html`'s strict Content-Security-Policy (`img-src 'self' data: blob:`).
- Leaking Web Audio sound, `setInterval`, `requestAnimationFrame`, or global `keydown` listeners after exiting `p1`.
- Page scrolling, text selection, or portfolio touch-swipe hijacking drag gestures on the cover row.

---

## 3. Constraints

- **Zero dependencies & no build step**: plain HTML, CSS, and vanilla ES5/ES6 JavaScript matching the rest of `/home/zikripacaryuha/my-portofolio` (static GitHub Pages hosting).
- **Strict Content-Security-Policy** in `index.html`:
  `img-src 'self' data: blob:` and `default-src 'none'` (no external image hosts, no `frame-src`). All 14 spec images MUST be stored locally under `assets/music/`.
- **Exact Google Fonts**: `Manrope` (400, 500, 600, 800) and `JetBrains Mono` (400, 500) loaded via the existing `https://fonts.googleapis.com` `<link>` in `index.html` (already permitted by CSP `style-src` and `font-src`).
- **Coexistence with 9 other portfolio cards**: all Record Wall CSS must be strictly scoped under `.pg.p1` and `body.rw-music-active` with zero bleed into cards `#0`, `#2`–`#9`, the Home card wheel, or the 3D Anime Room.
- **No scroll / no text selection**: while `p1` is open, `.pg.p1`, `.pg.p1 > .pgb`, and `body.rw-music-active` enforce `overflow: hidden` and `user-select: none`.

---

## 4. Approaches Considered & Chosen Approach

We evaluated three concrete architectural options grounded in this repository:

| Approach | Summary | Trade-Offs |
|---|---|---|
| **1. Native Isolated Module + Local Vendored Assets *(Chosen)*** | Dedicated `css/music.css`, `js/music-data.js`, and rewritten `js/music.js` registered via `ZK3D.registerPage(1, ...)`, following the exact pattern of `p7` Runway, `p8` Estate, and `p9` Food. Download all 14 verified WebP images locally into `assets/music/`. | **Pros:** Instant open during portfolio card-flip transition (no iframe flash), unified keyboard/Escape/audio cleanup lifecycle, zero CSP relaxation, immune to external link rot or offline failures (~1.24 MB total). **Cons:** Requires strict CSS scoping under `.pg.p1` and removal of legacy `.p1` rules from global stylesheets. |
| **2. Standalone Single HTML via Full-Viewport `<iframe>`** | Create standalone `music-wall.html` and mount inside `.pg.p1` via `<iframe>`, using `postMessage` for exit/Escape. | **Pros:** Automatic CSS/RTL/dark-mode isolation; usable as a standalone page. **Cons:** Requires weakening `index.html` CSP to add `frame-src 'self'`, adds mount delay/white flash on card open, complicates keyboard focus & audio lifecycle handoff across frames, breaks repo conventions. |
| **3. Native Module Keeping External `images.higgs.ai` URLs** | Same code structure as Approach 1, but reference external `https://images.higgs.ai/...` URLs directly and relax CSP `img-src`. | **Pros:** Adds 0 bytes to git repo. **Cons:** Weakens CSP `img-src`, breaks offline, permanently dependent on third-party URL availability/rate limits. |

**Decision:** User approved **Approach 1** (Native Isolated Module + Local Vendored Assets in `assets/music/`).

---

## 5. Exact Functional & Visual Specification (User-Decided)

Every value, string, coordinate, timing, and asset below is locked to the user's specification.

### 5.1 Fonts, Colors & Motion Tokens
- **UI Font:** `"Manrope", "Helvetica Neue", Arial, sans-serif` (weights: `400`, `500`, `600`, `800`).
- **Mono Font:** `"JetBrains Mono", ui-monospace, Menlo, monospace` (weights: `400`, `500`).
- **Colors:**
  - `--rw-ink: #17181c`
  - `--rw-soft: rgba(23, 24, 28, 0.46)` (ink at 46% opacity)
  - `--rw-bg: #e9e9ec` (page fallback background)
  - `--rw-tooltip-bg: #17181c`; `--rw-tooltip-fg: #ffffff`
- **Main easing:** `--rw-ease: cubic-bezier(.2, .8, .2, 1)`
- **Sleeve unfold easing:** `cubic-bezier(.3, .7, .2, 1)`
- **Overflow / Selection:** No scrolling (`overflow: hidden`), text non-selectable (`user-select: none; -webkit-user-select: none`).

### 5.2 Scene & Coordinate System (`1600 × 893` Canvas)
- **Room photo:** 2752×1536 (16:9), vendored locally at `assets/music/room.webp` from:
  `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090202_4d0fafbd-23da-4c57-9c79-70ab572912b6.png&w=2400&q=88`
- **Design canvas:** Fixed `1600px × 893px` container centered inside the full viewport (`100vw × 100dvh`), scaled uniformly via:
  ```js
  scale = Math.max(vw / 1600, vh / 893);
  ```
  Positioned via `left: 50%; top: 50%; transform: translate(-50%, -50%) scale(scale)`. All scene elements use canvas pixels inside this `1600 × 893` coordinate space so they stay permanently locked to the room photograph.
- **Canonical wall bounds on canvas:** `x: 240..1265` (1025 px wide), `y: 62..640` (578 px tall).
- **Canonical ledge bounds on canvas:** spine feet sit at `y = 669`, spanning `x: 420..1226` (806 px wide; 44 spines × `17.4 px` + 43 gaps × `0.9 px` = `804.3 px`).
- **Responsive visible-wall & visible-ledge clipping:**
  Compute the visible canvas rectangle in canvas coordinates on mount and on `resize` / `ResizeObserver`:
  ```js
  visL = 800 - vw / (2 * scale);
  visR = 800 + vw / (2 * scale);
  visT = 446.5 - vh / (2 * scale);
  visB = 446.5 + vh / (2 * scale);

  wallL = Math.max(240, visL + 8);
  wallR = Math.min(1265, visR - 8);
  wallT = Math.max(62, visT + 8);
  wallB = Math.min(640, visB - 8);
  wallW = Math.max(200, wallR - wallL);
  wallH = Math.max(200, wallB - wallT);
  ```
  - The wall interface container (`.rw-wall`) is positioned directly at `(left: wallL, top: wallT, width: wallW, height: wallH)`.
  - **Visible shelf rule & DOM windowing *(Designer call)*:** Compute the visible horizontal ledge span:
    ```js
    ledgeL = Math.max(420, visL + 8);
    ledgeR = Math.min(1226, visR - 8);
    ledgeW = Math.max(18.3, ledgeR - ledgeL);
    visibleCount = Math.min(44, Math.max(1, Math.floor((ledgeW + 0.9) / 18.3)));
    ```
    - All 44 spine `<button>` elements exist in `.rw-shelf`, with spines outside the active contiguous window `[windowStart, windowStart + visibleCount - 1]` marked with the HTML `hidden` attribute (removed from layout and keyboard tab order; the visible spines are centered inside `[ledgeL, ledgeR]`).
    - When `visibleCount === 44` (standard desktop), `windowStart = 0` and all 44 spines (`0..43`) stand centered across `[420, 1226]`.
    - When `visibleCount < 44`, initial `windowStart = Math.floor((44 - visibleCount) / 2)` (centered on the shelf midpoint near index `19`–`21`, which includes the initial 6th illustrated cover *Profile in Grey*).
    - If the user pulls a cover from the Wall row whose `shelfIdx` falls outside `[windowStart, windowStart + visibleCount - 1]`, `windowStart` shifts synchronously before measuring `spineRect` (`clamp(shelfIdx - Math.floor(visibleCount / 2), 0, 44 - visibleCount)`) so the WAAPI unfold always rises directly out of its real spine with zero animation race conditions.
    - While in Shelf view, `Previous` / `Next` and `ArrowLeft` / `ArrowRight` step and wrap strictly within the currently visible slice `[windowStart .. windowStart + visibleCount - 1]`.
    - Putting a record back keeps the current `windowStart` (no sudden visual jump); `windowStart` re-centers only when `visibleCount` changes on resize while idle in Wall view.
  - **Compact breakpoint (`wallW < 700` canvas px):** toggle `.is-compact` on `.rw-wall`:
    - Hide the weather block, vertical rule, and bell icon.
    - Shrink the Shelf view album title from `44px` to `27px`.
    - Limit the title block max-width to `58%` of `.rw-wall`.
    - Reduce the player card to only its three icon buttons (`prev`, `play/pause`, `next`), hiding the thumbnail, title/track stack, and equaliser.
  - **Narrow-portrait & short-viewport overflow guard *(Designer call)*:**
    - Whenever `wallW >= 580 && wallH >= 520` (all desktop & landscape tablet sizes), the Shelf centerpiece (`260×260` sleeve at `top: 143px`, `236×236` vinyl sliding `+128px`, tonearm right of disc) renders at **100% verbatim `1.0` scale** and the header stays at exact `28px` side inset with the `Wall | Shelf` toggle at `top: 26px`.
    - On narrow portrait screens (`wallW < 580`, e.g. `390×844` where `wallW ≈ 397`) or short ultra-wide screens (`wallH < 520`), wrap the Shelf centerpiece (sleeve + vinyl + tonearm) in a `.rw-assembly` container scaled proportionally via `--rw-assembly-scale: Math.min(1, (wallW - 36) / 470, (wallH - 210) / 280)` around its top-center anchor (and clamp assembly `top` on short viewports so it never overlaps the bottom title/player). WAAPI unfold/fold computes its `from` transform directly from `spineEl.getBoundingClientRect()` and `sleeveEl.getBoundingClientRect()` (which already accounts for both canvas `scale` and `--rw-assembly-scale`), keeping spine-to-sleeve trajectories pixel-accurate at every viewport size.
    - When `wallW < 460` (very narrow mobile portrait like `360–390px`), tighten header horizontal inset from `28px` to `16px` and drop the centered `Wall | Shelf` toggle to `top: 66px` so `"Michael"`, `"Wall | Shelf"`, and long date strings like `"Wednesday 28 September"` never collide.

### 5.3 Wall Interface (Always Visible)
All positioned inside `.rw-wall`:
1. **Header** (`left: 28px; right: 28px; top: 22px`, `display: flex; justify-content: space-between; align-items: center`):
   - **Left:**
     - Round `34 × 34 px` avatar image (`border-radius: 50%; object-fit: cover`), vendored at `assets/music/avatar.webp` from:
       `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091142_4df1dac5-3f19-4814-8d95-b9e4deee83cf.png&w=160&q=88`
     - Name: **`Michael`** (`16px`, Manrope `500`, `#17181c`).
     - Below name: button **`⇥  Logout`** (`10px`, soft ink `46%` opacity, exact two spaces after `⇥`). Clicking `"⇥  Logout"` stops any playing audio and calls `window.zkClosePage()` to return to the portfolio Home wheel / 3D Room.
   - **Right** (items spaced `34px` apart, `align-items: center`):
     - **Weather block** (hidden when `wallW < 700`): thin outline cloud-and-sun SVG icon beside **`18°C`** over **`Little bit cloudy`**.
     - **Live clock** (text-aligned center): current local time in 24-hour **`HH:MM`** over the date formatted as **`Weekday D Month`** (e.g. `"Monday 30 November"` — English weekday names Sunday..Saturday, day integer without leading zero, English month names January..December), refreshed every `15000 ms` (15 s).
     - **Divider + Bell** (hidden when `wallW < 700`): `1px` vertical rule separated from a small thin outline bell SVG icon. *(Designer call: bell is a quiet decorative/status button with subtle hover feedback and `aria-label="Notifications"`, no modal popup so it never clutters the scene.)*
2. **View Toggle** (horizontally centered inside `.rw-wall`, `top: 26px`):
   - Two-segment outlined control (`1px solid rgba(23,24,28,0.22)`), `9px` uppercase `JetBrains Mono`:
     - **`Wall`** — clicking puts the currently pulled record back (no-op if already in Wall view).
     - **`Shelf`** — clicking pulls the cover currently in focus in the Wall row (no-op if already in Shelf view).
   - Active segment has background `#17181c` and `#ffffff` text; inactive segment is transparent with `#17181c` text.
3. **Hint** (horizontally centered near bottom of `.rw-wall`, just above the spines):
   - Text: **`Pull a record from the shelf`** in `9px` uppercase `JetBrains Mono`, soft (`46%` ink).
   - Hidden (`opacity: 0; pointer-events: none`) whenever a record is out (Shelf view).

### 5.4 Wall View: Cover Row
- Horizontal strip positioned `158px` below `.rw-wall`'s top, `250px` tall, spanning `.rw-wall`'s full width, `overflow: hidden` (clipped to the wall).
- Holds the **12 illustrated album covers** as `120 × 120 px` square items, `9px` gap between adjacent covers, `border-radius: 4px`, soft violet-tinted drop shadow (`0 14px 26px -14px rgba(48, 38, 84, 0.36)`).
- **Focused cover:**
  - Starts on the **6th cover** (0-based index `5`: **Profile in Grey — Imani Rhodes, 2014**).
  - Scaled `1.3×`, receives `22px` extra horizontal margin on each side (`margin-left: 22px; margin-right: 22px`), and is centered **exactly at `wallW / 2`**.
  - Centered caption directly underneath (`10px` Manrope): **Artist** (`weight 600`, ink), **Album Title** (`weight 400/500`, ink), **Year** (soft `46%` ink).
- **Transitions:**
  - Row horizontal slide: `0.7s cubic-bezier(.2, .8, .2, 1)`.
  - Cover scale & margin transitions: `0.6s cubic-bezier(.2, .8, .2, 1)`.
- **Interactions (in Wall view):**
  - **Drag left/right** on the cover strip: `cursor: grab` idle, `cursor: grabbing` while dragging; steps 1 cover per `129px` of horizontal drag (`120 + 9`), clamping to `0..11`. Must distinguish click from drag (e.g. `> 6px` movement cancels click).
  - **Mouse wheel / trackpad:** `wheel` event steps 1 cover per gesture (accumulates dominant delta X/Y with a gesture cooldown of ~`260ms` / threshold so momentum scrolling doesn't blast through multiple covers in one flick).
  - **Keyboard:** `ArrowLeft` focuses previous cover (`idx - 1`), `ArrowRight` focuses next cover (`idx + 1`).
  - **Click:** clicking any unfocused cover moves focus to it; clicking the already-focused cover pulls that record (enters Shelf view).
- **Hide on Pull:** when any record is pulled, the cover row fades out (`opacity: 0`) and drops `18px` (`transform: translateY(18px)`), `pointer-events: none`.

### 5.5 The Shelf (44 Vinyl Spines)
- **Layout:** Spines stand with their feet at canvas `y = 669` along `x: 420..1226`, each `17.4px` wide with `0.9px` gap (`18.3px` pitch). A soft blurred contact shadow runs along the foot beneath the row.
- **Per-spine deterministic geometry:**
  - Height varies deterministically between `101px` and `111px` (e.g. seeded pseudo-random function of shelf index `0..43`).
  - Lean angle varies deterministically within `±0.85°` around its foot (`transform-origin: center bottom`).
- **Spine styling:**
  - Flat album color background; left edge light highlight (`inset 1px 0 0 rgba(255,255,255,0.24)`); right edge dark inner shadow (`inset -2px 0 3px rgba(0,0,0,0.24)`); tiny rounded top corners (`border-radius: 2px 2px 0 0`).
  - Text runs **bottom-to-top**:
    - Album title: `6.6px`, Manrope `800`, uppercase.
    - Artist: `5.2px`, JetBrains Mono, `75%` opacity.
    - Foot glyph: small ring with center dot (vinyl record glyph).
  - Text/glyph color chosen automatically by relative luminance of the spine background hex: cream `#f6f3ec` on dark spines, ink `#17181c` on light spines.
- **Hover / Focus state:**
  - Hover or `:focus-visible` lifts the spine `12px` (`translateY(-12px)`) and displays a floating dark ink tooltip (`#17181c` background, `#ffffff` text) centered above it showing **Title** (`weight 600`) and **Artist** (`60%` white opacity).
- **Pulled state:**
  - The currently pulled spine stays raised `34px` (`translateY(-34px)`) and slightly darkened (`filter: brightness(0.74)`) until put back or swapped.
- **Exact Interleaving Order (44 total):**
  The 12 illustrated albums (`I0..I11`) are spread evenly through the shelf, each followed by **3** plain albums, except every **3rd** illustrated album (`I2, I5, I8, I11`) is followed by **2** plain albums:
  - `8 × 3 + 4 × 2 = 32` plain albums + `12` illustrated albums = **44 spines** (`0..43`).
  - Illustrated shelf positions: `0, 4, 8, 11, 15, 19, 22, 26, 30, 33, 37, 41`. (Note: the 6th illustrated album, *Profile in Grey*, sits at shelf index `19` — right at the heart of the shelf!)

#### 5.5.1 Twelve Illustrated Albums (Exact Metadata & Local Asset Mapping)
All 14 remote assets (room photo, avatar, and all 12 covers below) were verified live (`HTTP 200 OK`, WebP, ~1.24 MB total) on 2026-12-01. During implementation, download every asset into `assets/music/` with a **fail-fast policy** (verify HTTP 200 and non-empty valid WebP bytes for every single file; abort and report immediately if any fetch fails):

| # | Title | Artist | Year | Spine Colour | Grade | Price | First Track | Local Asset | Full Source URL |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Cautionary Bloom | Odessa Vale | 2017 | `#f2d312` | VG+ | €30 | Moth Season | `assets/music/cover-01.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090400_76b6c330-8f70-4c36-835d-34f2bb31b76c.png&w=800&q=85` |
| 2 | Salt Arcade | The Paper Moths | 2011 | `#d8ccb0` | NM | €26 | Low Tide Hymn | `assets/music/cover-02.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091108_3bedfa0b-da92-44d1-88ea-c2f3a8693981.png&w=800&q=85` |
| 3 | Mesa Hours | Lumen Kato | 2019 | `#2c8c84` | NM | €28 | Dry Lightning | `assets/music/cover-03.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090438_64a26b3b-b0ef-47e6-90e6-d972bca28c84.png&w=800&q=85` |
| 4 | Slow Orbit | Wren Halloway | 2021 | `#e7c2c3` | M | €34 | Apogee | `assets/music/cover-04.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090504_0e399c06-9148-4e0c-bbd5-5535103f5ca0.png&w=800&q=85` |
| 5 | Third Summer | Kid Meridian | 2016 | `#ee4f4d` | VG+ | €24 | Blue Jacket | `assets/music/cover-05.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090544_acb269ad-4031-4c64-8d4b-ab755b86cec1.png&w=800&q=85` |
| 6 | Profile in Grey | Imani Rhodes | 2014 | `#18181a` | NM | €32 | Upturned | `assets/music/cover-06.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091343_6b4e429d-c76b-47ba-b24a-32e075a56f13.png&w=800&q=85` |
| 7 | Kaleido | Sable Arcade | 2009 | `#d65f2a` | VG | €19 | Diamond Eyes | `assets/music/cover-07.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090724_281119a3-bfb3-43e1-b1d9-115c6464875b.png&w=800&q=85` |
| 8 | Night Swim | Nova Tern | 2022 | `#222a6c` | M | €36 | Portal | `assets/music/cover-08.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090751_d9ffd9d8-0b0c-4024-b6a5-b6eb642138a0.png&w=800&q=85` |
| 9 | Soft Machines | Halcyon Dept | 2018 | `#d61f5b` | NM | €27 | Bloomfilter | `assets/music/cover-09.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_090846_980d0c2a-fb8e-4042-b673-c450a322bbbd.png&w=800&q=85` |
| 10 | Field Recordings | Marlo Finch | 2013 | `#b6995c` | VG+ | €22 | Bare Tree | `assets/music/cover-10.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091235_e3b77c94-f495-40b5-b2bb-949a99ba064a.png&w=800&q=85` |
| 11 | Red Room | Ottoline | 2020 | `#c5141d` | NM | €29 | Eyes Closed | `assets/music/cover-11.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091006_ee5809cd-2a07-4a43-b98a-09c8250bb061.png&w=800&q=85` |
| 12 | Static Bloom | Glass Canyon | 2015 | `#0d0d0f` | VG+ | €25 | Carrier Wave | `assets/music/cover-12.webp` | `https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_091037_9f5d0ca4-8c4a-4348-85da-85a2153b2c61.png&w=800&q=85` |

#### 5.5.2 Thirty-Two Plain Albums (Exact List & Procedural Sleeves)
Exact list in order (`p = 0..31`):
1. Harbour Lights — Tessa Quill (`#3d6b8e`)
2. Paper Planets — Moss & Ivory (`#8a9a5b`)
3. Good Static — Rue Calder (`#e08a2e`)
4. Lowlands — The Fennel Club (`#5c4a3d`)
5. Undertow — Mira Sol (`#1f4e5f`)
6. Golden Hour Tapes — Bo Lindqvist (`#d9a441`)
7. After the Parade — June Okafor (`#b23a48`)
8. Small Engines — Pilot Year (`#6c757d`)
9. Velvet Static — Anouk Vey (`#6a3d9a`)
10. Northern Rooms — Hollis Park (`#3a5a40`)
11. Saltwater Hymns — Dune Choir (`#7fb7be`)
12. Plain Language — Ada Brandt (`#e9e2d0`)
13. Long Division — Kestrel Hours (`#c1440e`)
14. Second Light — Yuki Marrow (`#f0a6ca`)
15. Night Buses — Tom Ferrant (`#14213d`)
16. Green Room — Sunday Static (`#2a9d8f`)
17. Loose Change — Petra Vale (`#9c6644`)
18. Halfway Houses — The Quiet Sea (`#577590`)
19. Tangerine Sky — Lola Beck (`#f3722c`)
20. Open Windows — Arlo Senn (`#a7c957`)
21. Minor Planets — Odd Numbers (`#4a4e69`)
22. Paper Tigers — Ines Roux (`#e63946`)
23. Slow Dissolve — Hana Whit (`#cdb4db`)
24. Bright Corners — Field Day (`#ffb703`)
25. Cold Harbour — Elias Rook (`#264653`)
26. Sugar Glass — Mono Lake (`#ff8fab`)
27. The Long Way — Cass Arden (`#606c38`)
28. Quiet Riot Act — Vera Lune (`#22223b`)
29. Tin Roof — Delta Fold (`#bc6c25`)
30. Swimmers — Oslo Fern (`#48cae4`)
31. Homecoming — Nell Travers (`#7f5539`)
32. Parallels — Atlas Minor (`#e5e5e5`)

- **Drawn square sleeve** (generated as an inline SVG / SVG data URL for both the `260×260` unfolded sleeve and the `40×40` player thumbnail — crisp at every DPI, zero CSP issues since `img-src` allows `data:`):
  - Solid background in the album's hex colour.
  - Artist name in bold uppercase (`Manrope`) top-left.
  - Year in monospace (`JetBrains Mono`) top-right.
  - Title in bold (`Manrope`) bottom-left.
  - Text contrast (cream `#f6f3ec` vs ink `#17181c`) determined by luminance.
  - **Motif** in a slightly lighter or darker shade, cycling in order `p % 5`:
    - `0`: concentric rings
    - `1`: diagonal stripes
    - `2`: sun disc over a horizon band
    - `3`: grid of dots of varying size
    - `4`: row of rounded waveform bars
- **Derived metadata per plain album (`p = 0..31`):**
  - Years: run `1998` onward deterministically (`1998 + (p % 28)`, spanning `1998..2025`). *(Designer call)*
  - Grades: cycle `["VG+", "NM", "VG", "M"][p % 4]`.
  - Prices: deterministic between `€14` and `€36` (e.g. `14 + ((p * 7 + 5) % 23)`). *(Designer call)*
  - First track: deterministic curated Side-A track title for each of the 32 plain albums (or `"Side A — " + title` / evocative single track titles) so the player card always displays a real track name under `"Title · Artist"`. *(Designer call: assign 32 concise, fitting Side-A track titles in `js/music-data.js`.)*

### 5.6 Pulling a Record (Shelf View)
Triggered by clicking any spine, clicking the focused cover in Wall view, or clicking `"Shelf"` in the view toggle.
1. **Sleeve (`260 × 260 px`, deep soft shadow):**
   - Resting coordinates inside `.rw-wall`: `top = 143px`, horizontally centered `30px` left of `.rw-wall` center (`left = wallW / 2 - 30 - 130`).
   - **Unfold animation (`0.82s`, `cubic-bezier(.3, .7, .2, 1)`):**
     - Computed in canvas pixels directly from the clicked spine's current position (`spineRect` relative to the sleeve's resting rect):
     - `0%`: positioned directly over the clicked spine, scaled to `spineWidth / 260` (`≈ 0.067`) horizontally and `spineHeight / 260` (`≈ 0.40`) vertically, `filter: brightness(0.7)`.
     - `~50%` midpoint: risen roughly 70–80% of the vertical travel toward target, `scaleX ≈ 0.25`, `scaleY ≈ 0.88`, `filter: brightness(0.88)`.
     - `100%`: `translate(0, 0) scale(1, 1)`, `filter: brightness(1)`.
2. **Vinyl disc (`236 × 236 px`):**
   - Centered vertically behind the sleeve (`top: 143 + 12 = 155px`), starting tucked directly behind the sleeve (`translateX(0)`).
   - Black disc with fine concentric grooves, subtle rotating light sheen, and center label tinted from the album colour (with spindle hole).
   - When the sleeve finishes landing (`0.82s` — or seamlessly triggered at arrival), slides `128px` to the right over `0.8s cubic-bezier(.2, .8, .2, 1)` so slightly over half of the disc peeks out.
3. **Tonearm:**
   - Positioned to the right of the emerged disc; fades in with the vinyl reveal.
   - Composed of a round pivot, a thin `112px` rod, and a small angled headshell, all in ink (`#17181c`).
   - Resting angle: `-8°` (pivoting around the round pivot center).
4. **Title block** (bottom-left of `.rw-wall`, above the spines):
   - Rises `14px` (`translateY(14px) → 0`) while fading in.
   - Line 1 (Artist): `9px` uppercase `JetBrains Mono`.
   - Line 2 (Album Title): `Manrope 800`, `44px` (`27px` when `wallW < 700`), uppercase, `line-height: 0.92`, `letter-spacing: -0.04em`.
   - Line 3 (Meta): `"GRADE · LP · €PRICE · YEAR"` in `9px` `JetBrains Mono`, soft (`46%` ink).
   - When `wallW < 700`: `max-width: 58%`.
5. **Player card** (bottom-right of `.rw-wall`, above the spines):
   - Width: `236px` (compact auto width when `wallW < 700`, showing only the 3 icon buttons).
   - Surface: frosted white (`rgba(255, 255, 255, 0.55)`), `backdrop-filter: blur(10px)` + `-webkit-backdrop-filter: blur(10px)`, hairline border (`1px solid rgba(23, 24, 28, 0.08)`), soft shadow, `9px` border-radius.
   - Contents: `40 × 40 px` cover thumbnail (rounded subtle corner), ellipsised two-line stack (`"Title · Artist"` over first track name, `10px`), 4-bar equaliser, and `previous` / `play-pause` / `next` icon buttons.
6. **Direct swap & stepping:**
   - Clicking another spine while a record is already out stops playback (`0.25s` fade-out), drops the previous spine back to rest, resets vinyl/tonearm, raises the new spine `34px`, and unfolds the new sleeve directly from its own spine.
   - Clicking `Previous` / `Next` or pressing `ArrowLeft` / `ArrowRight` while in Shelf view steps directly through the **currently visible shelf spines** in order (wrapping cleanly at ends).
   - Pulling an illustrated record also synchronizes the Wall view's focused cover index to that album so returning to Wall view feels continuous. *(Designer call)*
7. **Putting a record back:**
   - Triggered by clicking the sleeve, pressing `Escape`, or clicking `"Wall"` in the view toggle.
   - Sequence: stop playback (`0.25s` fade-out), swing tonearm back to `-8°` & fade out, retract vinyl behind the sleeve, fade out title block & player card.
   - After `0.22s`, animate sleeve folding back down into its spine over `0.52s` (reverse trajectory back to spine rect + `brightness(0.7)`).
   - Once folded, hide sleeve, drop the pulled spine back down, restore the Wall cover row and `"Pull a record from the shelf"` hint.
8. **Wall background:** NEVER changes color at any stage.

### 5.7 Playback & Web Audio Synthesizer
- **Controls:** clicking the vinyl disc, clicking the Play/Pause button, or pressing `Space` toggles play/pause (when a record is pulled and focus is not on an unrelated button that would double-fire `Space`).
- **Visual playing state:**
  - Tonearm rotates from `-8°` to `+27°` over `0.9s cubic-bezier(.2, .8, .2, 1)`.
  - Vinyl disc spins continuously at `1 turn per 1.8s` (`animation: rwVinylSpin 1.8s linear infinite`; pausing freezes at current angle via `animation-play-state: paused`).
  - Four-bar equaliser animates rhythmically.
  - Play icon swaps to Pause icon.
- **Web Audio API engine (zero external audio files):**
  - Lazily initializes `AudioContext` on first user gesture (play click/Space) to comply with browser autoplay policies.
  - **Master envelope:** fades gain in smoothly over `1.2s` on play, fades out over `0.25s` on pause/stop (disconnecting/stopping oscillators & timers after the fade finishes).
  - **Layer 1 — Soft vinyl crackle:** looped short `AudioBuffer` (~3–4 s) filled with very faint warm low-level hiss plus sparse stochastic micro-clicks (brief high-passed impulses), routed through a bandpass/highpass filter at subtle volume so it feels tactile, never harsh.
  - **Layer 2 — Quiet three-note triangle pad:** 3 `OscillatorNode`s (`type: "triangle"`) playing a warm chord (root, 3rd/4th, 5th/7th in low-mid octave) routed through a gentle lowpass filter (~`600–750 Hz`) at low gain.
  - **Layer 3 — Gentle plucked sine arpeggio (6-note scale):** periodic scheduler plucking soft `sine` notes (`attack ~0.015s`, exponential release `~0.6–0.9s`) across a 6-note scale (e.g. major hexatonic / minor hexatonic / pentatonic+9th).
  - **Deterministic per-record variation:** root pitch, mode/chord voicing, 6-note arpeggio permutation order, and tempo (step interval) are deterministically derived from the record's shelf position `0..43`, ensuring every single spine on the shelf has its own distinct harmonic groove.
  - Switching records, putting a record back, or exiting page `p1` cleanly stops playback and releases audio nodes.

### 5.8 Accessibility & Reduced Motion
- **Semantic controls & exact ARIA labels:**
  - Each spine is a `<button type="button">` with `aria-label="<Title> by <Artist>"`.
  - The vinyl disc is a `<button type="button">` with `aria-label="Play record"` and `aria-pressed="true|false"`.
  - The unfolded sleeve is a `<button type="button">` with `aria-label="Put the record back"`.
  - Cover items in the Wall row are `<button type="button">` with `aria-label="<Title> by <Artist>"`.
  - View toggle buttons (`Wall`, `Shelf`) carry `aria-pressed`.
  - Player controls carry `aria-label="Previous record"`, `aria-label="Play"` / `"Pause"`, `aria-label="Next record"`.
  - `"⇥  Logout"` is a `<button type="button">` with `aria-label="Logout — back to portfolio"`.
- **Keyboard handling (integrated with `carousel.js`):**
  - `ArrowLeft` / `ArrowRight`: browse Wall cover row (in Wall view) or step through visible shelf (in Shelf view). `js/carousel.js` suppresses its own card-switching arrow listener when `cur === 1`.
  - `Space`: toggles playback when a record is pulled (prevents default page scroll; avoids double-toggle when a `<button>` already handles Space via click).
  - `Escape`: registered via `window.__zkMusicEscape()`. Returns `true` and puts the record back if a record is currently out; returns `false` if already in Wall view so `carousel.js` closes page `p1` back to Home/3D Room.
- **Reduced motion (`prefers-reduced-motion: reduce`):**
  - Both CSS (`@media (prefers-reduced-motion: reduce)`) and JS (`window.matchMedia("(prefers-reduced-motion: reduce)")`) make all transitions, the sleeve unfold (`0.82s` → `0ms`), put-back delay/fold (`0.22s`/`0.52s` → `0ms`), vinyl slide, and tonearm swing instant, and stop continuous vinyl rotation & equaliser bounce animations.

---

## 6. Portfolio Integration & Legacy Cleanup Map

### New Files
- `assets/music/room.webp` + `assets/music/avatar.webp` + `assets/music/cover-01.webp`..`cover-12.webp` (14 WebP assets downloaded verbatim from the spec URLs).
- `css/music.css` — complete styles strictly scoped under `.pg.p1` and `body.rw-music-active` (hiding `.pg.p1 > .pgb > .bg`, `.bk`, `.pnav`, `#zkBar`, overriding legacy padding/dark-mode rules, never bleeding outside `p1`).
- `js/music-data.js` — data module (`window.ZKMusicData`) holding the 12 illustrated albums, 32 plain albums, 44-spine interleaver, luminance helper, deterministic spine height/lean/year/grade/price/firstTrack/audio seed tables, and procedural SVG sleeve data-URI generator.

### Modified Files
- `js/music.js` — completely rewritten as the Record Wall interactive controller registered via `window.ZK3D.registerPage(1, mountRecordWall)`, exposing `window.__zkMusicEscape` and returning a full cleanup function (stopping Web Audio, clearing clock interval & transition timeouts, cancelling WAAPI animations, disconnecting `ResizeObserver`, removing window/document listeners, removing `body.rw-music-active`).
- `index.html`:
  - Append `&family=Manrope:wght@400;500;600;800&family=JetBrains+Mono:wght@400;500` to the existing Google Fonts `<link>`.
  - Add `<link rel="stylesheet" href="css/music.css?v=1" />` after `css/room.css` (ensuring highest cascade priority for `.pg.p1` isolation).
  - Add `<script src="js/music-data.js?v=1" defer></script>` before `js/music.js?v=500`.
  - Bump `?v=` query parameters on modified CSS/JS files.
  - Keep `<meta http-equiv="Content-Security-Policy">` strictly untouched!
- `js/carousel.js`:
  - Replace `PAGES[1]` with `["", '<div class="rw-host" data-i18n-own="1" dir="ltr" role="region" aria-label="Record Wall"></div>']`.
  - In `Escape` handler: add `if (cur === 1 && window.__zkMusicEscape && window.__zkMusicEscape()) return;`.
  - In `ArrowLeft`/`ArrowRight` handler: add `cur === 1` to the self-managed pages early-return list (`cur === 1 || cur === 2 || cur === 5 || cur === 7 || cur === 8 || cur === 9`).
  - In touch-swipe `BLOCK` selector: add `.rw-host` so horizontal dragging on the cover row never triggers portfolio card-switch swipes.
  - Remove unused `MUSIC_CUT` constant.
- `js/page-enhancers.js`: remove the legacy `Z.registerPage(1, ...)` sunlit acoustic rosette block.
- `js/webgl-scenes.js`: remove the dead `mountMusicVisualizer` function and export.
- `css/pages.css`, `css/layout.css`, `css/motion3d.css`, `css/theme.css`: remove obsolete legacy `.pg.p1` / `.p1` Music player & rosette rules (carefully preserving `.card.musicphoto` for the Home wheel card and `.p4 .sk-pt.p1` in `css/layout.css`, which belongs to Skills).

### Removed Obsolete Files *(Designer Call — User May Override)*
- `assets/audio/lagu-1.mp3` .. `assets/audio/lagu-6.mp3` and `assets/audio/README.md` (~16.5 MB of unused MP3 files).
- `assets/images/music-cut.webp` (unused cutout image from old `p1`).
- Note: `assets/images/music-portrait.webp` is **kept** because it renders on the Home wheel's `Music` card and `#bgCinema`.

---

## 7. What's Left to the Builder

- Exact SVG path geometry for the thin outline cloud-and-sun icon, bell icon, player control icons (`prev`, `play`, `pause`, `next`), and the 5 plain-album geometric motifs (as long as each matches the visual description cleanly and scales crisply at both `260×260` and `40×40`).
- Exact deterministic hash/PRNG formula for spine heights (`101–111px`), lean angles (`±0.85°`), and the 44-slot musical root/scale/order/tempo mapping (as long as it is deterministic, stays within stated bounds, and sounds warm, musical, and distinct per spine).
- Exact WAAPI animation cancellation and race-condition guards when a user clicks rapidly between spines or spams `Wall`/`Shelf`/`Escape` mid-unfold or mid-retract.
- Exact CSS class naming under `.rw-*` and internal helper organization inside `js/music.js` and `js/music-data.js`.
- Verification matrix (desktop wide `1440×900`, desktop `1600×893`, tablet/narrow `<700px` visible wall, mobile portrait `390×844`, dark mode active, Arabic RTL active, reduced-motion active, 3D Room `_Music-player_` portal entry & exit).

---

## 8. Summary of Designer Calls (For User Review)

1. **Local asset vendoring (`assets/music/`)** instead of external URLs so strict CSP stays intact and assets never break (all 14 WebP URLs verified HTTP 200; fail-fast on download error).
2. **`"⇥  Logout"` closes `p1`** (`window.zkClosePage()`) and **two-stage `Escape`** (first closes pulled record, second exits `p1`) so no extra back button clutters the white living room.
3. **Narrow-viewport shelf windowing**: all 44 spines live in the DOM with `[hidden]` on out-of-window spines so keyboard Tab order and `Previous`/`Next` stepping strictly follow the visible ledge (`visibleCount` centered around midpoint); pulling an out-of-window Wall cover shifts the window synchronously before measuring the spine rect for WAAPI unfold; putting a record back preserves the current slice without jarring jumps.
4. **Narrow-portrait & short-viewport overflow guard**: on normal viewports (`wallW >= 580 && wallH >= 520`), all coordinates and sizes stay 100% verbatim (`260px` sleeve, `236px` vinyl, `+128px` slide, tonearm right of disc, `top: 26px` toggle). Only on narrow portrait phones (`wallW < 580`, e.g. `390×844`) or short ultra-wide screens (`wallH < 520`) does the Shelf centerpiece assembly scale proportionally (`--rw-assembly-scale`) so vinyl and tonearm never clip off-screen, and at `wallW < 460` header inset tightens to `16px` with `Wall | Shelf` at `top: 66px` so header elements never overlap.
5. **Wall focus sync on pull**: pulling an illustrated spine also syncs the Wall view's focused cover index to match.
6. **Plain album metadata**: deterministic years spanning `1998..2025`, deterministic prices `€14..€36`, and 32 curated Side-A first track names so the player card is always populated.
7. **Legacy cleanup**: remove unused `assets/audio/*.mp3` (~16.5 MB) and `assets/images/music-cut.webp`, while preserving `assets/images/music-portrait.webp` for the Home wheel card.
