# Record Wall — Music Section (`p1`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completely replace portfolio Card #1 (`p1` — Music) with **Record Wall**, a full-viewport living-room wall and 44-spine pull-out vinyl shelf built with plain HTML, CSS, and vanilla JavaScript matching every coordinate, string, album entry, animation, and Web Audio groove in the approved spec.

**Architecture:** Vendor all 14 verified WebP images locally into `assets/music/` so `index.html`'s strict CSP (`img-src 'self' data: blob:`) remains intact. Split the implementation into a pure deterministic data/SVG-sleeve module (`js/music-data.js`), a strictly `.pg.p1`-scoped stylesheet (`css/music.css`), and a lifecycle-managed interactive + Web Audio engine (`js/music.js` registered via `ZK3D.registerPage(1, ...)`), matching the repository's existing fullscreen scene architecture (`p7` Runway, `p8` Estate, `p9` Food), while removing legacy `p1` code and unused MP3 assets.

**Tech Stack:** Vanilla HTML5, CSS3, ES5/ES6 IIFE JavaScript, Web Animations API (WAAPI), Web Audio API, SVG data URIs, Node.js (`node --test` for unit/contract tests in scratch dir), Prettier, Playwright MCP.

**Spec:** [docs/superpowers/specs/2026-12-01-record-wall-music-design.md](file:///home/zikripacaryuha/my-portofolio/docs/superpowers/specs/2026-12-01-record-wall-music-design.md)

## Global Constraints
- Zero runtime dependencies, zero frameworks, zero build step; plain static HTML/CSS/vanilla JS compatible with GitHub Pages.
- Content-Security-Policy in `index.html` (`img-src 'self' data: blob:`, `default-src 'none'`, no `frame-src`) MUST remain strictly unchanged.
- Exact fonts: `Manrope` (`400, 500, 600, 800`, fallbacks `"Helvetica Neue", Arial, sans-serif`) and `JetBrains Mono` (`400, 500`, fallbacks `ui-monospace, Menlo, monospace`).
- Exact color & motion tokens: ink `#17181c`, soft text `rgba(23, 24, 28, 0.46)`, fallback background `#e9e9ec`, tooltip `#17181c` bg / `#ffffff` fg, main easing `cubic-bezier(.2, .8, .2, 1)`, unfold easing `cubic-bezier(.3, .7, .2, 1)`.
- Always-white wall: zero wall color change on record pull and full immunity to global `data-theme="dark"` and `lang="ar"` (`data-rtl="1"`).
- No scroll (`overflow: hidden`) and non-selectable text (`user-select: none`) while `p1` is active; zero CSS bleed outside `.pg.p1` and `body.rw-music-active`.
- Exact verbatim strings from the spec: `"Michael"`, `"⇥  Logout"` (two spaces), `"18°C"`, `"Little bit cloudy"`, `"Wall"`, `"Shelf"`, `"Pull a record from the shelf"`, 24h `HH:MM` + `"Monday 30 November"` date format (15 s refresh), all 12 illustrated albums + 32 plain albums verbatim, and exact ARIA labels (`"<Title> by <Artist>"`, `"Play record"`, `"Put the record back"`).
- Deterministic teardown on page exit: stop Web Audio, clear all timers/intervals/WAAPI animations, disconnect `ResizeObserver`, unbind global listeners, and delete `window.__zkMusicEscape`.

## Review Focus
1. **Mid-flight animation & rapid swap race conditions:** Clicking another spine, clicking `Wall`/`Shelf`, or pressing `Escape` during the `0.82s` unfold or `0.22s + 0.52s` put-back must cancel every in-flight WAAPI animation and timer cleanly so stale callbacks never hide the newly pulled sleeve, strand two spines raised at `34px`, or leak audio. *(Pinned in Task 4 unit tests & Task 6 Playwright check.)*
2. **Web Audio autoplay resume & exit teardown:** Toggling Play must resume a suspended `AudioContext` (and fail softly if audio is blocked/unavailable), and exiting `p1` via `"⇥  Logout"`, `Escape`, or `zkJumpPage` mid-play or mid-fade-in must immediately silence playback and release oscillators/timers. *(Pinned in Task 4 unit tests & Task 6 Playwright check.)*
3. **Portfolio Dark Mode + Arabic RTL + legacy CSS bleed:** Opening `p1` when `data-theme="dark"` and `lang="ar"` (`data-rtl="1"`) are active must preserve the white living-room wall, exact English strings, LTR canvas coordinates, `0px` scroll, and zero legacy `.bk`/`.pnav`/`#zkBar` chrome. *(Pinned in Task 3 CSS test & Task 6 Playwright check.)*
4. **Narrow portrait (`390×844`, `360×740`) & short ultra-wide (`1920×600`) Shelf layout + out-of-window Wall pull:** Below `wallW < 580` or `wallH < 520`, the Shelf centerpiece scales proportionally (`--rw-assembly-scale`) so vinyl and tonearm never clip off-screen; below `wallW < 460`, header inset tightens to `16px` and `Wall | Shelf` sits at `top: 66px`; and pulling an out-of-slice Wall cover shifts `windowStart` synchronously before measuring `spineRect`. *(Pinned in Task 4 layout/windowing tests & Task 6 Playwright check.)*
5. **Spacebar button-focus double-toggle & trackpad wheel inertia:** Pressing `Space` while keyboard focus is on the Play/Pause or vinyl `<button>` must toggle playback exactly once; and a burst of inertial `wheel` events on the Wall cover row must step exactly one cover per gesture. *(Pinned in Task 4 interaction tests & Task 6 Playwright check.)*

---

## File Structure Map

| File | Action | Responsibility |
|---|---|---|
| `assets/music/room.webp`, `avatar.webp`, `cover-01.webp`..`cover-12.webp` | Create | 14 vendored WebP assets from exact spec URLs (~1.24 MB total) |
| `js/music-data.js` | Create | `window.ZKMusicData`: 12 illustrated + 32 plain albums, 44-spine interleaver, luminance contrast, deterministic height/lean/year/grade/price/firstTrack/synth recipe, 5-motif procedural SVG sleeve data-URI generator |
| `css/music.css` | Create | Strictly scoped `.pg.p1` + `body.rw-music-active` styles for `1600×893` canvas, wall header, view toggle, cover row, 44 spines & tooltips, sleeve/vinyl/tonearm assembly, title block, frosted player card, `<700px`/`<580px`/`<460px` responsive rules, reduced motion |
| `js/music.js` | Rewrite | Record Wall interactive controller & Web Audio synthesizer registered via `ZK3D.registerPage(1, mountRecordWall)`, exposing `window.__zkMusicEscape` and full teardown |
| `index.html` | Modify | Add `Manrope` + `JetBrains Mono` to Google Fonts, load `css/music.css` and `js/music-data.js`, bump modified asset query versions; keep CSP untouched |
| `js/carousel.js` | Modify | Replace `PAGES[1]` with `.rw-host`, wire `cur === 1` Escape/Arrow/touch-swipe guards, drop unused `MUSIC_CUT` |
| `js/page-enhancers.js` | Modify | Remove legacy `Z.registerPage(1, ...)` sunlit rosette enhancer (lines 147–301) |
| `js/webgl-scenes.js` | Modify | Remove dead `mountMusicVisualizer` + helpers (lines 28–303, 482) |
| `css/pages.css`, `css/layout.css`, `css/motion3d.css`, `css/theme.css` | Modify | Remove obsolete legacy `.pg.p1` / `.p1` Music rules (preserve `.card.musicphoto` and `.p4 .sk-pt.p1`) |
| `assets/audio/*`, `assets/images/music-cut.webp` | Delete | Remove obsolete ~16.5 MB MP3 playlist & guitar cutout; keep `assets/images/music-portrait.webp` |

*(Unit test scripts live in the session scratch directory `/home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/` so the static GitHub Pages repo stays clean.)*

---

### Task 1: Vendor & Verify the 14 Record Wall WebP Assets (`assets/music/`)

**Files:**
- Create: `assets/music/room.webp`
- Create: `assets/music/avatar.webp`
- Create: `assets/music/cover-01.webp` .. `assets/music/cover-12.webp`
- Test (scratch): `scratch/test-music-assets.mjs`

**Interfaces:**
- Consumes: 14 full verbatim URLs in Spec Sections 5.2, 5.3, and 5.5.1.
- Produces: 14 verified local WebP files at `assets/music/room.webp`, `assets/music/avatar.webp`, and `assets/music/cover-01.webp`..`assets/music/cover-12.webp`.

- [ ] **Step 1: Write the failing asset verification test in `scratch/test-music-assets.mjs`**

```js
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve("/home/zikripacaryuha/my-portofolio/assets/music");
const EXPECTED = [
  "room.webp",
  "avatar.webp",
  ...Array.from({ length: 12 }, (_, i) => `cover-${String(i + 1).padStart(2, "0")}.webp`),
];

test("all 14 vendored assets exist and are valid non-empty WebP files", () => {
  for (const name of EXPECTED) {
    const file = path.join(DIR, name);
    assert.ok(fs.existsSync(file), `missing ${name}`);
    const buf = fs.readFileSync(file);
    assert.ok(buf.length > 2000, `${name} too small (${buf.length} bytes)`);
    assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF", `${name} missing RIFF header`);
    assert.equal(buf.subarray(8, 12).toString("ascii"), "WEBP", `${name} missing WEBP signature`);
  }
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-assets.mjs`
Expected: FAIL with `missing room.webp`.

- [ ] **Step 3: Download all 14 WebP assets fail-fast from the exact spec URLs into `assets/music/`**

Download each URL from Spec Sections 5.2, 5.3, and 5.5.1 using `curl -fsSL` into `assets/music/room.webp`, `assets/music/avatar.webp`, and `assets/music/cover-01.webp`..`assets/music/cover-12.webp`. Abort immediately if any URL fails HTTP 200.

- [ ] **Step 4: Run the asset test to verify it passes**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-assets.mjs`
Expected: PASS (14/14 valid RIFF/WEBP files, total ~1.24 MB).

- [ ] **Step 5: Commit**

```bash
git add assets/music/
git commit -m "feat(music): vendor 14 Record Wall WebP assets locally"
```

---

### Task 2: Build Data, Interleaver & 5-Motif SVG Sleeve Module (`js/music-data.js`)

**Files:**
- Create: `js/music-data.js`
- Test (scratch): `scratch/test-music-data.mjs`

**Interfaces:**
- Consumes: local paths `assets/music/room.webp`, `assets/music/avatar.webp`, `assets/music/cover-01.webp`..`cover-12.webp` from Task 1.
- Produces: `window.ZKMusicData` with exact exports:
  - `ASSETS`: `{ room: "assets/music/room.webp", avatar: "assets/music/avatar.webp" }`
  - `ILLUSTRATED`: `Array<AlbumRecord>` (length 12, exact spec order, each with `id`, `kind: "illustrated"`, `illustratedIndex`, `shelfIndex`, `title`, `artist`, `year`, `color`, `grade`, `price`, `firstTrack`, `coverSrc`, `isLight`, `textColor`, `height`, `leanDeg`, `audio`)
  - `PLAIN`: `Array<AlbumRecord>` (length 32, exact spec order, each with `kind: "plain"`, `plainIndex`, `motifIndex: p % 5`, `shelfIndex`, `title`, `artist`, `year`, `color`, `grade`, `price`, `firstTrack`, `coverSrc` [SVG data URI], `isLight`, `textColor`, `height`, `leanDeg`, `audio`)
  - `SHELF`: `Array<AlbumRecord>` (length 44, interleaved per spec, `SHELF[i].shelfIndex === i`)
  - `isLightColor(hex: string) -> boolean`
  - `buildPlainSleeveDataUri(album: AlbumRecord) -> string` (`"data:image/svg+xml;charset=utf-8,..."`)
  - `deriveAudioRecipe(shelfIndex: number) -> { rootHz: number, padFreqs: [number, number, number], scaleFreqs: number[6], order: number[6], stepMs: number }`

- [ ] **Step 1: Write the failing data & generator test in `scratch/test-music-data.mjs`**

Assert all spec invariants by evaluating `js/music-data.js` in a `node:vm` window sandbox:
- `ILLUSTRATED.length === 12`, `PLAIN.length === 32`, `SHELF.length === 44`.
- Illustrated albums sit at exact shelf indices `[0, 4, 8, 11, 15, 19, 22, 26, 30, 33, 37, 41]`, with index `19` being `"Profile in Grey"` by `"Imani Rhodes"` (`2014`, `#18181a`, `"NM"`, `32`, `"Upturned"`).
- Spot-check exact metadata of all 12 illustrated albums (titles, artists, years, hex colors, grades, prices, first tracks, `cover-01.webp`..`cover-12.webp`) and all 32 plain albums (titles, artists, hex colors).
- Every spine has deterministic `101 <= height <= 111` and `-0.85 <= leanDeg <= 0.85` (not all identical; deterministic across re-evaluation).
- Luminance contrast: `#f2d312` and `#e5e5e5` yield `isLight === true` (`textColor === "#17181c"`); `#18181a`, `#0d0d0f`, `#222a6c` yield `isLight === false` (`textColor === "#f6f3ec"`).
- Plain albums: `year >= 1998`, grades cycle strictly `["VG+", "NM", "VG", "M"][p % 4]`, `14 <= price <= 36`, non-empty `firstTrack`, and `motifIndex === p % 5`.
- `buildPlainSleeveDataUri` returns valid `data:image/svg+xml;charset=utf-8,` containing escaped artist, year, title, background color, and distinct geometry markers across all 5 motifs (`0..4`).
- `deriveAudioRecipe(0..43)`: every slot returns 3 finite `padFreqs`, 6 finite `scaleFreqs`, a 6-element `order` permutation, positive `stepMs`, and all 44 shelf positions produce unique `(rootHz, order.join(','), stepMs)` signatures.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-data.mjs`
Expected: FAIL with `ENOENT: no such file or directory, open '.../js/music-data.js'`.

- [ ] **Step 3: Implement `js/music-data.js`**

Write an IIFE assigning `window.ZKMusicData`:
- Hardcode the exact 12 illustrated records and 32 plain records verbatim from Spec Sections 5.5.1 & 5.5.2 (including 32 evocative Side-A `firstTrack` titles for the plain albums).
- Implement `isLightColor(hex)` using BT.601 / sRGB relative luminance (`(0.299*r + 0.587*g + 0.114*b) / 255 > 0.58` so light yellows/creams/pastels get `#17181c` and rich/dark tones get `#f6f3ec`).
- Implement deterministic `spineMetrics(shelfIndex)` returning `{ height: 101..111, leanDeg: -0.85..+0.85 }` via a simple seeded hash.
- Implement `buildPlainSleeveDataUri(album)` generating a clean `260×260` SVG with the album's hex fill, a lighter/darker motif shade (`shadeColor(hex, isLight ? -0.14 : 0.16)`), the 5 cycling motifs (`0` concentric rings, `1` diagonal stripes, `2` sun disc over horizon band, `3` dot grid of varying radii, `4` row of rounded waveform bars), bold uppercase artist top-left (`Manrope`), mono year top-right (`JetBrains Mono`), and bold title bottom-left (`Manrope`).
- Interleave `SHELF` (after each illustrated album `i`, push `i % 3 === 2 ? 2 : 3` plain albums), populate `shelfIndex`, `height`, `leanDeg`, and `audio = deriveAudioRecipe(shelfIndex)`.
- Implement `deriveAudioRecipe(shelfIndex)` deriving root pitch across 12 warm pentatonic/major/minor keys, 3-note triad pad frequencies in octave 3–4, a 6-note hexatonic scale in octave 4–5, a deterministic 6-step arpeggio order, and tempo (`stepMs` ~`240–460ms`) so all 44 slots are musical and distinct.

- [ ] **Step 4: Run syntax check and unit test**

Run: `node --check js/music-data.js && node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-data.mjs`
Expected: PASS (0 syntax errors, all assertions green).

- [ ] **Step 5: Commit**

```bash
git add js/music-data.js
git commit -m "feat(music): add Record Wall 44-album catalog, interleaver, and 5-motif SVG sleeves"
```

---

### Task 3: Author Scoped Record Wall Stylesheet (`css/music.css`) & Clean Legacy `p1` CSS

**Files:**
- Create: `css/music.css`
- Modify: `css/pages.css:1578-1755,2073-2088,4615-4619`
- Modify: `css/layout.css:2902-2965,3565-3975` *(exact legacy `.p1` Music rules only; preserve `.card.musicphoto` and `.p4 .sk-pt.p1`!)*
- Modify: `css/motion3d.css:190-280`
- Modify: `css/theme.css:939-972`
- Test (scratch): `scratch/test-music-css.mjs`

**Interfaces:**
- Consumes: HTML structure mounted by Task 4 under `.pg.p1 .rw-host`:
  - `.rw-stage` (100vw × 100dvh viewport clipper)
  - `.rw-canvas` (`1600px × 893px`, centered & scaled via `--rw-scale`)
  - `.rw-room` (room photo `<img>`, 1600×893)
  - `.rw-wall` (`.is-compact` when `wallW < 700`, `.is-narrow` when `wallW < 460`, `.is-shelf` when a record is pulled, `.is-playing` when playing)
  - `.rw-header`, `.rw-user`, `.rw-avatar`, `.rw-name`, `.rw-logout`, `.rw-meta`, `.rw-weather`, `.rw-clock`, `.rw-divider`, `.rw-bell`
  - `.rw-toggle`, `.rw-toggle-btn[aria-pressed="true"]`
  - `.rw-row-clip`, `.rw-row-track`, `.rw-cover`, `.rw-cover.is-focus`, `.rw-cover-cap`
  - `.rw-hint`
  - `.rw-assembly` (scaled via `--rw-assembly-scale`), `.rw-vinyl-wrap`, `.rw-vinyl`, `.rw-vinyl-sheen`, `.rw-vinyl-label`, `.rw-sleeve`, `.rw-tonearm`, `.rw-tonearm-pivot`, `.rw-tonearm-rod`, `.rw-tonearm-head`
  - `.rw-title-block`, `.rw-title-artist`, `.rw-title-name`, `.rw-title-meta`
  - `.rw-player`, `.rw-player-thumb`, `.rw-player-info`, `.rw-player-sub`, `.rw-player-track`, `.rw-eq`, `.rw-player-btns`, `.rw-btn`
  - `.rw-shelf-wrap`, `.rw-shelf-shadow`, `.rw-shelf`, `.rw-spine`, `.rw-spine.is-pulled`, `.rw-spine-tip`
- Produces: Complete visual design & responsive isolation for `.pg.p1`, immune to `[data-theme="dark"]` and `[data-rtl="1"]`.

- [ ] **Step 1: Write the failing CSS contract test in `scratch/test-music-css.mjs`**

Assert against `css/music.css` and modified legacy stylesheets:
- `css/music.css` exists and every top-level selector (excluding `@keyframes` / `@media` wrappers) is scoped to `.pg.p1` or `body.rw-music-active` (zero global element bleed).
- Contains exact tokens: `#17181c`, `#e9e9ec`, `0.46`, `cubic-bezier(0.2, 0.8, 0.2, 1)` (or `.2, .8, .2, 1`), `Manrope`, `JetBrains Mono`, `1600px`, `893px`, `user-select: none`, `overflow: hidden`.
- Hides `.pg.p1 > .pgb > .bg`, `.bk`, `.pnav`, `#zkBar`, and enforces `padding: 0 !important` on `.pg.p1 > .pgb`.
- Locks light/white color tokens even under `[data-theme="dark"] .pg.p1` (Review Focus #3).
- Defines `.rw-cover` (`120px`, `4px` radius, `scale(1.3)`, `22px` horizontal focus margin, `0.7s` slide / `0.6s` scale), `.rw-spine` (`17.4px`, `0.9px` gap, `-12px` hover lift, `-34px` pulled lift), `.rw-sleeve` (`260px`), `.rw-vinyl` (`236px`, `128px` slide, `0.8s`, `1.8s` spin), `.rw-tonearm` (`112px` rod, `-8deg` rest, `27deg` play, `0.9s`), `.rw-title-name` (`44px`, `800`, `0.92`, `-0.04em`), `.rw-player` (`236px`, `rgba(255, 255, 255, 0.55)`, `blur(10px)`, `9px` radius), `.is-compact` (`27px` title, `58%` title block, hides weather/bell, 3-button player), `.is-narrow` (`16px` inset, `top: 66px` toggle), and `@media (prefers-reduced-motion: reduce)`.
- Legacy `css/motion3d.css` no longer has `.music-aura-stage`; `css/pages.css` no longer has `.pg.p1.started` or `padding-bottom: max(180px`; `css/layout.css` still preserves `.card.musicphoto` (or `.musicphoto .portrait-img`) and `.p4 .sk-pt.p1`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-css.mjs`
Expected: FAIL with missing `css/music.css` and legacy selectors present.

- [ ] **Step 3: Create `css/music.css` and remove obsolete legacy `.p1` rules**

Write `css/music.css` strictly scoped under `.pg.p1` and `body.rw-music-active` covering every token, pixel dimension, transition, tooltip, frosted surface, dark-mode override (`[data-theme="dark"] .pg.p1`), RTL lock (`direction: ltr`), `.is-compact` (`<700px`), `.is-narrow` (`<460px`), `--rw-assembly-scale`, and `@media (prefers-reduced-motion: reduce)`.
Then carefully remove only the obsolete legacy `.p1` Music rules from `css/pages.css`, `css/layout.css`, `css/motion3d.css`, and `css/theme.css` (leaving `.musicphoto .portrait-img` and `.p4 .sk-pt.p1` intact!).

- [ ] **Step 4: Run CSS contract test**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-css.mjs`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add css/music.css css/pages.css css/layout.css css/motion3d.css css/theme.css
git commit -m "feat(music): add scoped Record Wall stylesheet and remove legacy p1 CSS"
```

---

### Task 4: Build Record Wall Interactive Engine & Web Audio Synthesizer (`js/music.js`)

**Files:**
- Rewrite: `js/music.js`
- Test (scratch): `scratch/test-music-engine.mjs`

**Interfaces:**
- Consumes:
  - `window.ZKMusicData` (`ASSETS`, `ILLUSTRATED`, `PLAIN`, `SHELF`, `deriveAudioRecipe`) from Task 2.
  - `window.ZK3D.registerPage(1, mountRecordWall)` from `js/motion3d.js`.
  - `window.zkClosePage()` from `js/carousel.js`.
  - CSS class hooks defined in Task 3 (`css/music.css`).
- Produces:
  - Registers `mountRecordWall(pg, pgb) -> cleanupFn` on `window.ZK3D.registerPage(1, ...)`.
  - Exports `window.__zkMusicEscape() -> boolean` (returns `true` after initiating put-back if a record is currently pulled; returns `false` in Wall view so `carousel.js` closes `p1`).
  - Exposes `window.__zkMusicTestHooks` (read-only pure math & controller helpers for deterministic verification: `computeLayout(vw, vh)`, `formatClock(date)`, `computeWindowStart(visibleCount, targetIdx, currentStart)`).

- [ ] **Step 1: Write the failing unit & interaction test suite in `scratch/test-music-engine.mjs`**

Test pure layout math, clock formatting, and full DOM + mocked Web Audio / WAAPI lifecycle (covering Review Focus #1, #2, #4, #5):
- `computeLayout(1600, 893)`: `scale === 1`, `wallL === 240`, `wallR === 1265`, `wallT === 62`, `wallB === 640`, `visibleCount === 44`, `isCompact === false`, `isNarrow === false`, `assemblyScale === 1`.
- `computeLayout(390, 844)` (Review Focus #4): `scale ≈ 844/893`, `wallW < 700` (`isCompact === true`), `wallW < 460` (`isNarrow === true`), `visibleCount < 44`, `0.5 < assemblyScale < 1` so vinyl + tonearm fit inside `wallW`.
- `computeLayout(1920, 600)` (short ultra-wide, Review Focus #4): `assemblyScale < 1` and clamped `assemblyTop` prevents overlap with bottom controls.
- `formatClock(new Date(2026, 10, 30, 9, 5))` returns `{ time: "09:05", date: "Monday 30 November" }`.
- Initial mount: focused cover index is `5` (`Profile in Grey`), view toggle `Wall` has `aria-pressed="true"`, 44 spine buttons exist with exact `aria-label="<Title> by <Artist>"`, vinyl button has `aria-label="Play record"`, sleeve button has `aria-label="Put the record back"`, `"⇥  Logout"` click calls `window.zkClosePage()`.
- Wall interaction: dragging `129px` left advances focus by 1; wheel burst of 5 events in 50ms steps exactly **1** cover (Review Focus #5); clicking unfocused cover focuses it; clicking focused cover pulls that record.
- Out-of-window Wall pull on `390×844` (Review Focus #4): focusing album #0 (*Cautionary Bloom*, shelf `0`) and pulling it synchronously shifts `windowStart` to include `0` before unfolding; `Prev`/`Next` wraps strictly within `[windowStart .. windowStart + visibleCount - 1]`.
- Mid-flight rapid swap & Escape cancellation (Review Focus #1): pulling spine `0`, immediately pulling spine `4` before `0.82s` finishes cancels spine `0`'s animation/timers, leaves only spine `4` with `.is-pulled`, and never hides spine `4`'s sleeve when earlier timers would have fired.
- Web Audio & Spacebar (Review Focus #2 & #5): clicking play resumes suspended `AudioContext`, ramps master gain over `1.2s`, creates crackle buffer + 3 triangle oscillators + plucked sine scheduler; pressing `Space` when focus is on Play `<button>` does NOT double-toggle; pressing `Escape` puts record back (`__zkMusicEscape() === true`) and fades audio out over `0.25s`; second `__zkMusicEscape()` returns `false`; calling `cleanup()` silences audio immediately and removes `window.__zkMusicEscape` and `body.rw-music-active`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-engine.mjs`
Expected: FAIL (legacy `js/music.js` has no `ZK3D.registerPage(1)` or Record Wall hooks).

- [ ] **Step 3: Rewrite `js/music.js`**

Implement the complete Record Wall controller inside an IIFE:
- **Layout & Resize (`computeLayout` + `applyLayout`):** `1600×893` cover scaling, `wallL/R/T/B`, `ledgeL/R`, `visibleCount = clamp(1..44, floor((ledgeW + 0.9) / 18.3))`, `[hidden]` windowing on `.rw-spine` buttons, `.is-compact` (`wallW < 700`), `.is-narrow` (`wallW < 460`), `--rw-assembly-scale`, and `ResizeObserver` + `window.resize` listener.
- **Header & Clock:** exact `"Michael"`, `"⇥  Logout"` button calling `stopAudio(true); if (window.zkClosePage) window.zkClosePage();`, thin outline cloud-and-sun SVG + `"18°C"` / `"Little bit cloudy"`, live clock updated immediately and every `15000ms` (`HH:MM` + `Weekday D Month`), vertical rule + thin outline bell SVG, centered `"Wall"` / `"Shelf"` toggle, and bottom `"Pull a record from the shelf"` hint.
- **Wall Cover Row:** renders all 12 `ILLUSTRATED` covers starting at `focusIdx = 5`; exact horizontal centering formula so the focused `120×120` cover (with `22px` extra side margin and `scale(1.3)`) sits at `wallW / 2`; pointer drag (`129px`/cover, `6px` click-vs-drag threshold, `grab`/`grabbing`), gesture-gated `wheel` (1 step per gesture via cooldown + direction lock), click-to-focus vs click-focused-to-pull, and `ArrowLeft`/`ArrowRight`.
- **Shelf & Unfold/Put-Back Choreography:** renders all 44 `SHELF` spines with deterministic height/lean/luminance text & record foot glyph + hover/focus tooltip (`title` 600 + `artist` 60%). Single generation token (`opId`) + tracked `activeAnim` & `timers` Set so any mid-flight swap, `Wall` click, or `Escape` cancels prior WAAPI animations and timers atomically (Review Focus #1).
  - Pull (`pullRecord(shelfIdx)`): stops audio, ensures `shelfIdx` is inside visible window (`shiftWindowToInclude` synchronously), clears old `.is-pulled`, marks new `.is-pulled`, syncs Wall focus if illustrated, hides Wall row & hint, updates sleeve/vinyl label/title block/player card, measures `spineEl.getBoundingClientRect()` vs resting `sleeveEl.getBoundingClientRect()`, runs 3-keyframe WAAPI unfold (`0.82s`, `cubic-bezier(.3, .7, .2, 1)`, `0%` spine rect + `brightness(0.7)` → `50%` quarter-width & ~88% height risen → `100%` resting full size + `brightness(1)`), then reveals vinyl slide (`+128px`, `0.8s`), tonearm fade-in (`-8°`), title rise (`14px`), and player card. Instant (`0ms`) under `prefers-reduced-motion: reduce`.
  - Put back (`putBackRecord()`): stops audio (`0.25s` fade-out), retracts vinyl & fades tonearm/title/player; after `220ms` (`0ms` if reduced-motion), runs reverse WAAPI fold (`0.52s`) back to spine rect + `brightness(0.7)`; on finish hides assembly, clears `.is-pulled`, and restores Wall row & hint.
- **Web Audio API Synthesizer (`createSynthEngine()`):** lazy `AudioContext`, resumes if `"suspended"`, builds looped 3.5 s soft vinyl crackle buffer (gentle hiss + sparse high-passed micro-clicks), 3 warm lowpassed `triangle` oscillators from `album.audio.padFreqs`, and a scheduled gentle plucked `sine` arpeggio cycling `album.audio.order` over `album.audio.scaleFreqs` at `album.audio.stepMs`. Master gain ramps `0.0001 → 1` over `1.2s` on play, and ramps down over `0.25s` on pause/stop (`0.02s` immediate mute on unmount teardown).
- **Keyboard & Lifecycle:** `ArrowLeft`/`ArrowRight` (Wall focus or Shelf visible-slice stepping), `Space` (prevent default scroll & skip if `e.target` is a `<button>` that natively fires click on Space, avoiding double-toggle), `window.__zkMusicEscape()`, and full deterministic `cleanup()` returned to `ZK3D.registerPage(1, mountRecordWall)`.

- [ ] **Step 4: Run syntax check and unit/interaction tests**

Run: `node --check js/music.js && node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-engine.mjs`
Expected: PASS (0 syntax errors, all unit & Review Focus assertions green).

- [ ] **Step 5: Commit**

```bash
git add js/music.js
git commit -m "feat(music): implement Record Wall interactive engine and Web Audio vinyl synth"
```

---

### Task 5: Wire Portfolio Integration (`index.html`, `js/carousel.js`, Legacy Cleanup)

**Files:**
- Modify: `index.html:57-61,84-97,1549-1561`
- Modify: `js/carousel.js:14-16,908-915,2081-2119,2548-2550`
- Modify: `js/page-enhancers.js:1-6,147-302`
- Modify: `js/webgl-scenes.js:1-6,28-303,481-484`
- Delete: `assets/audio/lagu-1.mp3`, `assets/audio/lagu-2.mp3`, `assets/audio/lagu-3.mp3`, `assets/audio/lagu-4.mp3`, `assets/audio/lagu-5.mp3`, `assets/audio/lagu-6.mp3`, `assets/audio/README.md`, `assets/images/music-cut.webp`
- Test (scratch): `scratch/test-music-integration.mjs`

**Interfaces:**
- Consumes: `assets/music/*` (Task 1), `js/music-data.js` (Task 2), `css/music.css` (Task 3), `js/music.js` + `window.__zkMusicEscape` (Task 4).
- Produces: Fully wired portfolio card `p1` reachable from both Home wheel card `1` and 3D Anime Room `_Music-player_` hotspot, with zero dead legacy `p1` code or unused MP3s.

- [ ] **Step 1: Write the failing integration contract test in `scratch/test-music-integration.mjs`**

Assert:
- `index.html` keeps `<meta http-equiv="Content-Security-Policy">` with exact `img-src 'self' data: blob:` and `default-src 'none'` (no `images.higgs.ai`, no `frame-src`).
- `index.html` Google Fonts link includes `Manrope:wght@400;500;600;800` and `JetBrains+Mono:wght@400;500`.
- `index.html` loads `css/music.css` after `css/room.css`, and loads `js/music-data.js` before `js/music.js`.
- `js/carousel.js` `PAGES[1]` renders `.rw-host` with `data-i18n-own="1"` and `dir="ltr"`, handles `cur === 1 && window.__zkMusicEscape`, skips card-switch arrows when `cur === 1`, includes `.rw-host` in `BLOCK`, and has no `MUSIC_CUT` reference.
- `js/page-enhancers.js` has no `Z.registerPage(1,` block; `js/webgl-scenes.js` has no `mountMusicVisualizer` (while keeping `mountSkillWebgl`).
- `assets/audio/` and `assets/images/music-cut.webp` are deleted; `assets/images/music-portrait.webp` still exists.

- [ ] **Step 2: Run the integration test to verify it fails**

Run: `node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-integration.mjs`
Expected: FAIL on missing font/CSS/script entries and legacy hooks.

- [ ] **Step 3: Update `index.html`, `js/carousel.js`, `js/page-enhancers.js`, `js/webgl-scenes.js`, and delete obsolete legacy files**

Apply the exact targeted edits listed in **Files**, bump `?v=` cache-bust query strings on modified CSS/JS links in `index.html`, and remove `assets/audio/` and `assets/images/music-cut.webp`.

- [ ] **Step 4: Run integration test, syntax checks across all modified JS files, and Prettier check**

Run:
```bash
node --check js/music-data.js js/music.js js/carousel.js js/page-enhancers.js js/webgl-scenes.js && \
node --test /home/zikripacaryuha/.gemini/antigravity-cli/brain/aab5f58c-9fa0-4031-af80-709f5d89760a/scratch/test-music-integration.mjs && \
npx prettier --write index.html css/music.css css/pages.css css/layout.css css/motion3d.css css/theme.css js/music-data.js js/music.js js/carousel.js js/page-enhancers.js js/webgl-scenes.js
```
Expected: PASS with zero syntax errors and cleanly formatted files.

- [ ] **Step 5: Commit**

```bash
git rm -r assets/audio assets/images/music-cut.webp
git add index.html css/ js/
git commit -m "feat(music): wire Record Wall into portfolio p1 and clean up legacy Music assets"
```

---

### Task 6: Full Multi-Viewport Browser Verification (Playwright MCP) & Polish

**Files:**
- Verify live in browser (no new repo files; apply targeted fixes only if QA uncovers issues).

**Interfaces:**
- Consumes: Complete integrated portfolio from Tasks 1–5 served over local HTTP (`http://127.0.0.1:4173`).
- Produces: Verified multi-viewport screenshots, zero console/CSP errors, and clean git working tree.

- [ ] **Step 1: Start local static HTTP server (`python3 -m http.server 4173`) and open portfolio in Playwright MCP**

Verify Home wheel opens `p1` (Music card) AND 3D Anime Room `_Music-player_` hotspot opens `p1`.

- [ ] **Step 2: Desktop `1600×893` & `1440×900` full spec audit**

Verify in Playwright + inspect screenshots:
- Zero console errors, zero failed network requests, zero CSP violations, 14/14 images loaded (`naturalWidth > 0`).
- Wall stays white before and after pulling records; `0px` page scroll; text unselectable.
- Header shows `"Michael"`, `"⇥  Logout"`, `"18°C"` / `"Little bit cloudy"`, live `HH:MM` + `"Weekday D Month"`, bell, centered `"Wall" | "Shelf"` toggle, bottom `"Pull a record from the shelf"` hint.
- Wall starts focused on 6th cover (*Profile in Grey — Imani Rhodes, 2014*) centered horizontally; test drag, wheel single-step, arrows, click focus, and click focused cover to pull.
- Shelf shows 44 spines with tooltips on hover/focus; pull an illustrated album AND plain albums spanning all 5 motifs (`0..4`); test rapid mid-flight spine swap (Review Focus #1).
- Test playback via vinyl click, Play button, and `Space` (verifying tonearm `+27°`, vinyl spin `1.8s`, equaliser bounce, and no Spacebar double-toggle — Review Focus #5); test `Prev`/`Next` & arrows; test put-back via click sleeve, `Wall`, and `Escape`; test exit via `"⇥  Logout"` and second `Escape` (verifying Web Audio silenced and cleanup complete — Review Focus #2).

- [ ] **Step 3: Responsive, Dark Mode + Arabic RTL, and Reduced Motion audit**

Verify in Playwright + inspect screenshots:
- `390×844` & `360×740` portrait mobile (Review Focus #4): weather & bell hidden, title `27px` max `58%` width, 3-button player card, no header overlap, vinyl + tonearm fully visible inside wall via `--rw-assembly-scale`, out-of-window Wall cover pull shifts shelf window cleanly.
- `768×1024` tablet & `1920×600` short ultra-wide: zero clipping or vertical overlap.
- Toggle portfolio Dark Mode (`data-theme="dark"`) + Arabic (`lang="ar"`, `data-rtl="1"`) and open `p1` (Review Focus #3): wall stays pure white, strings stay verbatim English, coordinates stay LTR.
- Emulate `prefers-reduced-motion: reduce`: verify instant unfold/fold/transitions and no continuous vinyl spin.

- [ ] **Step 4: Fix any issues found (RED → GREEN), re-verify all unit tests + Prettier, stop HTTP server, and commit any polish**

Run all 5 scratch unit tests (`test-music-assets.mjs`, `test-music-data.mjs`, `test-music-css.mjs`, `test-music-engine.mjs`, `test-music-integration.mjs`) + `npx prettier --check` on all modified files, confirm `git status` is clean, and stop the temporary HTTP server.
