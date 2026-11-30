# Design Spec — 3D Anime Room Home Hub (Dual-Mode Home)

**Date:** 2026-11-30  
**Scope:** Home page (`index.html`) + optimized 3D room asset (`assets/room/anime-room.glb`) in `my-portofolio`.  
**Selected Approach:** **Option 2 — 3D Anime Room Primary Hub + Switchable Classic / Manga Home**.

---

## 1. Intent & Why

- **Intent:** Transform the default landing experience of `my-portofolio` (after the existing SVG intro) into an interactive, full-viewport **3D Anime Room** powered by the newly added model (`anime_stylized_room_free.glb`). Visitors step directly inside a stylized Japanese-inspired room where real furniture and props act as portals to all 10 existing portfolio sections (`Story`, `Music`, `Me`, `Frame`, `Skill`, `Proyek`, `Kontak`, `Fashion`, `Rumah`, `Food`), paired with a fast 10-item bottom dock so navigation stays effortless.
- **Why:**
  - The user wants a dramatic, memorable transformation of the Home page using the 3D anime room model.
  - Because the portfolio already contains substantial existing Home craft — the 10-card 3D Radial Wheel (`js/carousel.js`), interactive Buddy mascot (`js/buddy.js`), and the dedicated Japanese Shōnen Tankōbon Manga Home (`css/manga-ja.css`, `js/manga-ja.js`) — keeping Classic/Manga behind an instant `3D Room | Classic` toggle preserves all prior work AND serves as a zero-regression automatic fallback for low-end mobile devices, disabled WebGL, offline failures, or `prefers-reduced-motion: reduce`.
  - All 10 inner detail pages (`.pg.p0` through `.pg.p9`) remain untouched in layout and behavior; the 3D Room simply acts as a new spatial launcher into them.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Production-Safe 3D Asset Pipeline:** Optimize `anime_stylized_room_free.glb` from **144.39 MB / 37× 4K PNGs (~3.08 GiB GPU VRAM with mipmaps)** down to a self-hosted `assets/room/anime-room.glb` targeting **≤ 8 MB on disk** and **≤ 96 MiB GPU VRAM** while preserving full room geometry and anime aesthetic, ensuring it passes GitHub's 100 MB file limit and loads reliably on mobile and desktop browsers.
2. **Full-Viewport Interactive Interior 3D Room:** Present an enclosed-interior camera with smooth clamped look-around (mouse parallax + pointer/touch drag), 10 clickable object hotspots mapped to the 10 portfolio sections, hover highlighting + floating labels, smooth camera glide transitions on selection, and a persistent 10-item quick dock at the bottom.
3. **Living Day / Night Atmosphere:** Sync the 3D room lighting and exterior sky directly with `#themeToggle` (`light` = sunlit anime daytime streaming through transparent window glass with subtle dust motes; `dark` = cozy night interior with warm lamp lighting and starry/twilight exterior), plus living micro-animations (spinning standing fan blades and gentle steam rising from the teapot).
4. **Seamless Dual-Mode Toggle & Safe Fallback:**
   - Default Home mode is `"room"` on WebGL-capable devices (using a dedicated raw WebGL probe + explicit low-RAM/Save-Data guard so iPhones and modern Android phones get `"room"` by default), persisted in `localStorage` (`zk-home-mode`) once the user manually toggles.
   - Instant header switch (`3D Room` ⇄ `Classic`) restores the full original Radial Wheel + Buddy + Japanese Manga Home cleanly with zero style bleed.
   - Automatic fallback to `"classic"` when `prefers-reduced-motion: reduce` (unless user manually opts in), WebGL is unavailable, `deviceMemory <= 2` / `saveData`, or GLB download/parse fails.
5. **Zero Idle GPU Waste:** Pause the 3D room's `requestAnimationFrame` loop immediately whenever a detail page `.pg` is open (`body.covered`), the user switches to `"classic"`, or the browser tab is hidden (`document.hidden`).
6. **Full Continuity of Existing Features:** Preserve Intro (`#intro`), Medan WIB clock (`#clkT`), Views & Stars badge (`#statsBadge`), Theme toggle (`#themeToggle`, keeping circular View Transition wipe in Classic/inner pages while letting `"room"` cross-fade Day⇄Night lighting seamlessly), 8-language switcher (`#langBtn`, including `ar` RTL and `ja` translations), and all 10 inner detail pages (`.pg.p0`–`.pg.p9`) without duplicating DOM IDs.
7. **License Compliance:** Include clean, unobtrusive **CC-BY-4.0** attribution for *"Anime stylized room free"* by **CG Lads** (Sketchfab).

### Non-Goals
- Do **not** redesign or alter any of the 10 inner detail pages (`.pg.p0`–`.pg.p9`).
- Do **not** redesign the SVG Intro (`#intro`) artwork or choreography (only fix its exit fade when `.hd .block` is hidden in `"room"` mode).
- Do **not** remove Classic Radial Wheel, Buddy, or `html[lang="ja"]` Manga Home code.
- Do **not** implement free-roaming WASD walking or physics collision (clamped interior look-around + object focus glides are far better suited to a compact 6.6m × 4.4m room and mobile touchscreens).
- Do **not** introduce npm bundlers or build pipelines; keep the site 100% static HTML/CSS/vanilla JS for GitHub Pages.

### Anti-Goals (Failure Even If Technically Working)
- Pushing the raw 144 MB `.glb` into git history (violates GitHub's 100 MB push limit).
- Mobile Safari / low-RAM browser crashing with `WebGL context lost` due to oversized textures or unpaused background WebGL loops while heavy inner 3D pages (Estate, Runway, Food) are open.
- Camera clipping outside the room's closed walls/ceiling/floor, showing hollow backfaces or void space.
- `Glass-windows` rendering as an opaque grey slab (its raw GLB state) blocking exterior daylight/night sky.
- Visitors feeling lost in the 3D room unable to find a specific portfolio section (mitigated by clear hotspot pins + the always-accessible 10-item bottom dock).
- Broken card-shard animations or hidden-element focus traps when opening/closing `.pg` from `"room"` mode.
- Broken RTL layout in Arabic (`ar`) or `i18n.js` overwriting custom dynamic labels.

---

## 3. Constraints

- **Hosting & Repo Limits:** GitHub Pages (`trynvexa/trynvexa.github.io`, static files only). Hard 100 MB per-file push limit. Add `anime_stylized_room_free.glb` (raw source) to `.gitignore` (and keep `my-portofolio.zip` untracked/ignored if untouched) so only the optimized `assets/room/anime-room.glb` is committed.
- **Content-Security-Policy (`index.html` line 9):**
  - `script-src 'self' https://cdn.jsdelivr.net`
  - `img-src 'self' data: blob:`
  - `connect-src 'self' blob: https://portofolio-notif.zikriganteng2023.workers.dev`
  - **Critical Three.js r149 Constraint:** `index.html` loads `three@0.149.0/build/three.min.js`, and Three.js **removed `examples/js/` UMD loaders after r147** (`three@0.149.0/examples/js/loaders/GLTFLoader.js` returns HTTP 404). Therefore, `GLTFLoader` **must be vendored locally** as `js/gltf-loader.js` (adapted for `window.THREE.GLTFLoader`, compatible with `three@0.149.0`, loaded via `'self'`). Avoid WASM decoders (Draco/KTX2) so zero CSP `wasm-unsafe-eval` or external worker scripts are required.
  - **Texture Format Constraint:** All 37 textures in the source GLB are opaque RGB/palette PNGs (zero RGBA alpha channels). Converting them to **core glTF 2.0 JPEG (`image/jpeg`)** works natively in every `GLTFLoader` and browser with zero glTF extensions.
- **Existing Runtime Contracts:**
  - `js/motion3d.js`: Note that `ZK3D.tier` classifies `innerWidth <= 700 && (navigator.hardwareConcurrency || 4) <= 4` as `"lite"` (catching most iOS Safari devices) and `ZK3D.whenThree(cb)` returns `null` whenever `tier !== "webgl"` (blocking both `"lite"` and `"reduced"`). Therefore, `js/room.js` **must not gate on `ZK3D.whenThree` or modify `motion3d.js`**; instead it runs its own lightweight raw WebGL probe (`webgl2 || webgl`, releasing via `WEBGL_lose_context`) and polls `window.THREE` + `window.THREE.GLTFLoader` directly (matching `js/estate.js`).
  - `js/theme.js`: Manages `data-theme="light" | "dark"` on `<html>`, `<meta name="theme-color" id="themeColor">`, and dispatches `window` `zk-theme`. CSS must support `:root[data-theme="light"]`, `:root[data-theme="dark"]`, and `:root:not([data-theme="light"])` under `prefers-color-scheme: dark`. When `document.documentElement.dataset.homeMode === "room"` and `!document.body.classList.contains("covered")`, `theme.js` skips `document.startViewTransition` and calls `applyTheme(next)` directly so the 3D canvas performs a real-time 600ms Day⇄Night lighting/sky interpolation without WebGL `preserveDrawingBuffer: false` snapshot blanks or circular clip conflict; View Transition wipe remains active for `"classic"` Home and all `.pg` inner pages.
  - `js/i18n.js`: Manages 8 languages (`id`, `en`, `zh`, `es`, `ar`, `fr`, `ko`, `ja`), sets `html[lang]` and `html[dir="rtl"]` for `ar`, dispatches `zk-lang`, injects `#langBtn` into `.mark-wrap`, and skips elements marked `data-i18n-own="1"`.
  - `js/intro.js`: Checks `.hd .block` bounding rect on exit and dispatches `document` `"introdone"`. Must guard WAAPI morph with `br && br.width > 0 && br.height > 0` so `"room"` mode exits with a clean curtain dissolve instead of morphing into a `0×0` rect.
  - `js/carousel.js`: Owns `openPage(i)` / `closePage()` and `body.covered`. Needs a clean room-mode entry/exit bridge (`window.__zkOpenPageFromRoom(i, originXY)` and room-aware `closePage()`) so opening/closing `.pg` from `"room"` mode bypasses classic card-shard bursts and hidden-card focus.

---

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Verdict |
|---|---|---|---|
| **Option 1 — Full 3D Room Hub (Replace Home)** | Completely replaces Home with the interactive 3D anime room, 10 object hotspots, Day/Night lighting, and a 10-item quick dock. | Cleanest single-mode codebase and full transformation, but discards the existing 10-card radial wheel, Buddy mascot, and Japanese Manga Home, and leaves low-end devices without a rich fallback. | Not selected |
| **Option 2 — 3D Anime Room Primary + Switchable Classic / Manga Home** | Launches directly into the full-viewport interactive 3D Anime Room by default, while keeping the existing Radial Wheel + Buddy + `ja` Manga Home reachable via a header `3D Room \| Classic` switcher and serving as automatic fallback for low-end / `reduced-motion` / WebGL-off devices. | Delivers the dramatic Home transformation immediately, preserves every existing Home feature, gives low-end devices a polished fallback, and pauses 3D GPU work at 0% whenever Classic or `.pg` is active. Requires disciplined mode isolation and room-aware page open/close transitions. | **Selected by user** |
| **Option 3 — 3D Room Backdrop Behind Radial Wheel** | Keeps the 10-card radial wheel and Buddy in front while using the 3D room behind them as a dynamic camera backdrop that pans toward objects as cards rotate. | Lowest UX risk, keeps all wheel choreography front-and-center, but feels like a backdrop upgrade rather than a true interactive room transformation. | Not selected |

---

## 5. Asset Optimization Pipeline (`anime_stylized_room_free.glb` → `assets/room/anime-room.glb`)

### Source Model Audit Findings
- **File:** `anime_stylized_room_free.glb` (`144,389,704 bytes` / `137.70 MiB`, valid glTF 2.0 binary).
- **Author & License:** *"Anime stylized room free"* by **CG Lads** (`https://sketchfab.com/CGlads`), **CC-BY-4.0** (`http://creativecommons.org/licenses/by/4.0/`), source `https://sketchfab.com/3d-models/anime-stylized-room-free-223df82515de41e684720e2eaa02e93d`.
- **Enclosure & World Dimensions (meters):** Fully enclosed 4-wall + floor + ceiling interior room:
  - `X: [-1.572, 5.044]` (`6.62 m` wide; main furnished area `X: -1.35..2.2`, spacious east lounge with Chair `X: 2.2..5.04`)
  - `Y: [-0.011, 2.341]` (`2.35 m` ceiling height)
  - `Z: [-2.194, 2.193]` (`4.39 m` deep; `Glass-windows` on south wall `Z = +2.00`)
- **Geometry:** `104` meshes (`104` primitives), `111,581` vertices, `147,219` triangles (`7.82 MiB` / `5.68%` of file).
- **Textures:** `37` embedded images, **all `4096×4096` PNGs** (`129.72 MiB` / `94.20%` of file; `27` RGB + `10` indexed palette, **0 alpha channels**). Uncompressed GPU VRAM: `~2.31 GiB` (`~3.08 GiB` with mipmaps).
- **Defects to Clean:**
  1. `5` constant/near-constant 4K PNGs (`2.1–13.7 KiB` each: `Doors-1.mr`, `Music-player.mr`, `Paints.mr`, `Paints.normal`, `Glass-windows.mr`, including identical duplicate images `[5]` and `[36]`).
  2. Unused vertex attributes: `TEXCOORD_1` (`103` primitives) and `TEXCOORD_2` (`74` primitives) — zero materials reference `texCoord > 0`.
  3. Non-ASCII encoding artifacts in node/mesh names (`BzierCurve`, `BzierCurve_Sheets_0`).
  4. `2` empty Blender leaf nodes (`Area.001`/`Object_5`, `Hops_Cam_Empty`/`Object_196`).
  5. `Glass-windows` material uses `alphaMode: OPAQUE` and solid grey `[0.70, 0.70, 0.70, 1.0]`.

### Optimization Specification *(Assistant's Call — repeatable Python + Pillow script)*
Create a deterministic offline optimization script (e.g., `scripts/optimize-room-glb.py`, run during build and kept clean outside runtime assets) using Python 3 + Pillow 10.2:
1. **Texture Resize & Core JPEG Re-encoding:**
   - `baseColorTexture` (13 maps): resize with Lanczos to max **`1024×1024`** (`Room` and `Paints` may use `1024×1024` for crisp wall art/tatami detail), encode as progressive/baseline **`image/jpeg`** (`quality=82`, `subsampling=0` or `2`).
   - `normalTexture` (10 non-flat maps): resize to **`512×512`**, encode as **`image/jpeg`** (`quality=84`, `subsampling=0` to avoid chroma blockiness in normal vectors).
   - `metallicRoughnessTexture` (non-flat maps): resize to **`512×512`**, encode as **`image/jpeg`** (`quality=78`).
   - **Flat/Constant Map Elimination:** Inspect pixel variance of all 37 images; any image whose pixel range is constant/near-constant (including the 5 known tiny 4K maps):
     - Flat `metallicRoughnessTexture` → fold its sampled green (roughness) & blue (metallic) scalar into the material's `roughnessFactor` / `metallicFactor` and remove the texture reference.
     - Flat `normalTexture` (`Paints.normal`, neutral `(128,128,255)`) → remove `normalTexture` completely.
   - Deduplicate remaining images by content hash.
2. **Geometry & JSON Cleanup:**
   - Remove unused `TEXCOORD_1` and `TEXCOORD_2` attributes from all primitives and strip unreferenced accessors/bufferViews so binary geometry shrinks by ~25–35%.
   - Sanitize `BzierCurve*` names to `BezierCurve*`.
   - Prune empty non-mesh leaf branches (`Area.001`, `Hops_Cam_Empty`).
   - Patch `Glass-windows` material to `alphaMode: "BLEND"`, `baseColorFactor: [0.82, 0.91, 1.0, 0.22]`, `roughnessFactor: 0.08`, `metallicFactor: 0.05`.
   - Preserve `asset.extras` (CG Lads author, CC-BY-4.0 license, Sketchfab source URL).
3. **Hard Budgets:**
   - Output path: `assets/room/anime-room.glb`.
   - Target disk size: **≤ 8.0 MB** (stretch goal **4–6 MB**). If still > 8 MB at 1024/512, step non-focal baseColor maps (`Doors-1`, `Door-02`, `Chair`, `Table`, `Sheets`, `Closet-3`) down to `768×768` or `512×512` until comfortably ≤ 8 MB with clean visual fidelity.
   - Target decoded GPU texture VRAM (with mipmaps): **≤ 96 MiB** (down from `~3,080 MiB`).
   - Add `anime_stylized_room_free.glb` to `.gitignore`.

---

## 6. Dual-Mode Home Architecture & UX

### 6.1 Mode State & Precedence (`data-home-mode`)
State lives on `document.documentElement.dataset.homeMode` (`"room"` | `"classic"`):

1. **Initial Boot Resolution & Precedence** *(Assistant's Call — exact `if/else` contract)*:
   1. **Raw WebGL unavailable (`!webglSupported`):** Always boot `"classic"`, never fetch `anime-room.glb`, and **hide** `#homeModeToggle`.
   2. **Saved explicit user choice (`localStorage.getItem("zk-home-mode")`):**
      - `"classic"` → boot `"classic"`; do **not** preload `anime-room.glb` on boot (lazy-load only if user switches to `"room"`).
      - `"room"` → boot `"room"` (explicit user choice overrides `prefers-reduced-motion` and low-RAM heuristics; reduced-motion still disables continuous ambient particles/bobbing inside `"room"`).
   3. **No saved choice (first visit):**
      - `prefers-reduced-motion: reduce` → boot `"classic"`, do **not** preload GLB, keep `#homeModeToggle` visible so the user may manually opt into `"room"`.
      - Constrained mobile (`innerWidth <= 700` AND (`(navigator.deviceMemory && navigator.deviceMemory <= 2)` OR `(navigator.connection && navigator.connection.saveData === true)`)) → boot `"classic"`, do **not** preload GLB, keep `#homeModeToggle` visible so the user may manually opt in. *(Allows iPhones and modern Android phones with working WebGL to experience `"room"` by default.)*
      - Otherwise → boot `"room"` and begin preloading `assets/room/anime-room.glb` asynchronously as soon as `window.THREE` + `window.THREE.GLTFLoader` are ready (running in parallel while the visitor views `#intro`).
   4. **Runtime Failure Fallback:** If `anime-room.glb` fails to fetch/parse or WebGL context creation fails, automatically degrade to `"classic"` (without persisting `"classic"` as a user override) and show a brief non-blocking status toast.

2. **Japanese Language (`html[lang="ja"]`) Behavior** *(Assistant's Call, aligned with user preference)*:
   - Switching language to `JA` while in `"room"` **stays in `"room"`** and updates all 3D hotspot tooltips, dock labels, header controls, and credit text into Japanese (avoiding an unexpected jarring full-page jump).
   - Switching to `"classic"` while in `JA` (or toggling `JA` while already in `"classic"`) renders the complete **Shōnen Tankōbon Manga Home** (`css/manga-ja.css`, `js/manga-ja.js`) with zero interference from `room.css`!
   - All `manga-ja.css` visual overrides (`.mg-frame`, `.mg-speedlines`, halftone dots, vermilion hanko) must remain strictly hidden whenever `html[data-home-mode="room"]` so they never bleed onto the 3D room canvas.

3. **Shared Header & Zero Duplicate IDs** *(Assistant's Call)*:
   - Rather than duplicating header widgets, keep the existing `.hd .top-row` (`#clkT`, `#themeToggle`, `#mascot`, `#langBtn`) and `.hd .meta` (`M. Zikri Al-Bukhori` + `#statsBadge`) in DOM, and apply clean scoped styling when `html[data-home-mode="room"]`:
     - `.hd .top-row` becomes a sleek translucent floating top HUD bar (`pointer-events: none` container, `pointer-events: auto` controls) containing brand/clock on the start edge and `[Mode Toggle] [Theme] [Lang] [Mascot]` on the end edge.
     - `.hd .meta` compacts into a subtle floating editorial badge beneath the top-start edge (showing author name + live `#statsBadge` views & star button — keeping views/stars 100% interactive with zero duplicate DOM IDs).
     - Classic-only Home elements (`.bgfx`, `.grid-marks`, `.hd .block`, `.hd #buddy`, `.hd .title`, `.hd .arr`, `main#stage`) hide cleanly when `html[data-home-mode="room"]`.
   - Add a compact segmented toggle button (`#homeModeToggle`, `data-i18n-own="1"`) inside `.mark-wrap` (right beside `#themeToggle`) switching cleanly between **`3D Room`** and **`Classic`** (with localized tooltip/label and smooth cross-fade transition).

### 6.2 Visual Layout Sketch (`data-home-mode="room"`)

```text
┌────────────────────────────────────────────────────────────────────┐
│  [Edisi · Medan WIB]             [ 3D Room | Classic ] ☀/🌙 🌐 👁  │
│  M. Zikri Al-Bukhori  [👁 124] [★ 48]                              │
│                                                                    │
│                                                                    │
│             ● Frame (Lukisan)      ● Music (Stereo)                │
│                                                                    │
│       ● Fashion      ● Food (Meja Teh)         ● Skill (Kipas)     │
│        (Lemari)                                                    │
│                       ● Rumah (Jendela)        ● Me (Kursi)        │
│                                                                    │
│                                              [↺ Reset]  [ⓘ Credit] │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ Story · Music · Me · Frame · Skill · Proyek · Kontak · ...   │  │
│  └──────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────┘
```

- **Mobile Portrait (`<= 700px`):**
  - Top HUD tightens cleanly (hides verbose tagline, keeps clock/brand, compact icon+short-label mode toggle, theme, lang; stats badge sits neatly below).
  - Bottom dock becomes a horizontally scrollable snap pill rail (`overflow-x: auto`, `min-height: 44px` touch targets, fade edges) so all 10 sections stay reachable with one thumb without covering the room center.
  - Floating 3D pins scale down cleanly and stay uncluttered (non-active pins render as refined minimalist beacons; active/tapped pin shows its full pill label + "Buka →" cue).

---

## 7. 3D Scene, Camera, Lighting & Interactive Hotspots

### 7.1 Interior Camera & Controls
Because `anime-room.glb` is a **closed 4-wall + ceiling + floor room** (`X: -1.35..5.04`, `Y: 0..2.34`, `Z: -2.00..2.00`):
- **Hero Overview Spawn (Desktop):**
  - Position: `[2.75, 1.22, 0.25]` (standing in the open east side of the room)
  - Look target: `[-0.18, 0.88, -0.02]` (framing the low tea table, teapot, wall paintings, closets, music player, sliding doors, standing fan, and south window in one cohesive anime composition)
  - FOV: `48°` desktop (`58°` on narrow portrait viewports so vertical framing stays spacious).
- **Interactive Look-Around (Zero Wall Clipping):**
  - **Mouse Parallax (fine pointer):** Gentle damped look offset (`±4.5°` yaw, `±2.5°` pitch) following cursor smoothly when idle.
  - **Drag-to-Look (pointer & touch):** Dragging rotates the interior view smoothly around the camera pivot — yaw allows looking from the west wall all the way around toward the east lounge `Chair` (`±110°` from home look direction, or full 360° interior look while camera position remains strictly clamped inside safe interior box `X: [-0.75, 4.10]`, `Y: [0.65, 1.85]`, `Z: [-1.35, 1.35]`), pitch clamped strictly to `[-22°, +24°]`.
  - **Wheel / Pinch Subtle Zoom:** Optional gentle FOV/dolly zoom (`FOV 36°–60°`) without ever pushing the camera through a wall.
  - **Reset View Button:** Compact `↺` button (and `R` key / double-click empty wall) smoothly glides the camera back to Hero Overview.

### 7.2 Exact 10-Object Hotspot Mapping (Aligned to `index.html` Card Indices 0–9)

Every hotspot links directly to existing card index `i` (`0..9`), reusing the localized card names from `js/i18n.js` / `#cards` template:

| Idx | Section | Target GLB Object / Group | Approx World Anchor `[x, y, z]` | Focus Camera Pos `[x, y, z]` | Focus LookAt `[x, y, z]` |
|---|---|---|---|---|---|
| `0` | **Story** | `Sheets` (`BezierCurve_Sheets_0` — futon/sheets) | `[-0.34, 0.30, 1.35]` | `[0.95, 1.05, 0.45]` | `[-0.34, 0.26, 1.35]` |
| `1` | **Music** | `Music-player` (`Cube.039`..`Slice.001`) | `[-1.08, 0.90, -1.15]` | `[0.30, 1.08, -0.45]` | `[-1.08, 0.88, -1.15]` |
| `2` | **Me** | `Chair` (`Cube.025`..`Plane.014_Plate`) | `[3.62, 0.62, 1.18]` | `[2.20, 1.15, 0.20]` | `[3.62, 0.56, 1.18]` |
| `3` | **Frame** | `Paints` (`Plane.010`..`Plane.019` — 4 wall artworks) | `[-1.33, 1.78, 0.32]` | `[0.55, 1.48, 0.25]` | `[-1.33, 1.72, 0.32]` |
| `4` | **Skill** | `Fan` (`Empty.002` — spinning standing fan) | `[1.83, 0.56, 0.72]` | `[0.70, 0.95, -0.25]` | `[1.83, 0.52, 0.72]` |
| `5` | **Proyek** | `Closet-02` (`material_0` — studio cabinet) | `[-1.09, 0.46, -1.30]` | `[0.45, 0.85, -0.55]` | `[-1.09, 0.42, -1.30]` |
| `6` | **Kontak** | `Doors-1` (`Cube.001_Plate_Plate_Doors-1_0`) | `[-1.36, 1.08, 0.00]` | `[0.45, 1.15, 0.00]` | `[-1.36, 1.05, 0.00]` |
| `7` | **Fashion** | `Closet-1` (`Cube.011`..`Plane.009` — tall wardrobe) | `[-1.06, 0.98, 1.45]` | `[0.65, 1.15, 0.75]` | `[-1.06, 0.92, 1.45]` |
| `8` | **Rumah** | `Glass-windows` (`Plane.020_Glass-windows_0`) | `[1.07, 1.08, 2.00]` | `[1.07, 1.18, 0.30]` | `[1.07, 1.06, 2.00]` |
| `9` | **Food** | `Table` + `Teapot.001` & cups (`Cube.038_Table_0`) | `[0.52, 0.34, -0.22]` | `[1.55, 0.92, 0.48]` | `[0.52, 0.28, -0.22]` |

*(Exact camera coordinates may be fine-tuned visually by the builder during verification to ensure zero foreground occlusion when framing each prop.)*

### 7.3 Interaction Flow (Hover, Focus, Open & Return)
- **Raycast & Pin Sync:**
  - Every mesh belonging to one of the 10 mapped objects receives `userData.roomSectionIdx = i` at load time.
  - Hovering a mapped mesh (throttled raycast on fine pointers) OR hovering a 3D pin OR hovering a dock pill highlights the target: subtle emissive glow bump on that object's material clone (or highlight halo on the 3D pin), cursor turns `pointer`, and the corresponding 3D pin expands to show the localized section name + short subtitle.
  - 3D pins project their world anchors to 2D screen coordinates every rendered frame and auto-hide when behind the camera (`z > 1` in NDC) or off-screen.
- **Opening a Page (`0..9`) — Pointer vs. Touch Contract** *(Assistant's Call)*:
  - **Bottom 10-item dock (`#roomDock`):** Always **single-click / single-tap direct open** on every device (labels are already visible on the dock pills) — runs the brisk **380ms smooth camera glide** toward the prop (instant if `prefers-reduced-motion`) and invokes `window.__zkOpenPageFromRoom(idx, projectedScreenXY)`.
  - **Fine pointers (mouse) on 3D props / 3D pins:** Hover previews the expanded pin label + emissive highlight; single click (when pointer drag `< 6px`) glides `380ms` and opens `.pg.p{idx}` immediately.
  - **Coarse/touch pointers (`pointerType === "touch"`) on 3D props / 3D pins (Two-Step Preview):**
    - Unselected 3D pins render as refined minimalist beacons so 10 pins never clutter a 390px mobile screen.
    - **First tap** on a 3D prop or pin sets `selectedHotspotIdx = idx`, smoothly glides the camera to frame that prop, and expands that pin into a full pill showing the localized section name + compact localized `"Buka →"` (`Open →`) action trigger.
    - **Second tap** on the same prop/pin OR tapping its `"Buka →"` action trigger opens `.pg.p{idx}` immediately.
    - Tapping empty room area, starting a camera drag, or pressing `Escape` clears `selectedHotspotIdx` cleanly.
  - Inside `js/carousel.js`, `window.__zkOpenPageFromRoom(i, originXY)` opens `.pg.p{i}` via `openCore(i)` using a smooth radial/fade expansion from `originXY` (skipping hidden-card shard explosions), dispatches `zk-room-page-open`, and pauses the 3D Room rAF loop once `body.covered` is active.
- **Closing a Page (Return to Room):**
  - When `closePage()` runs while `data-home-mode === "room"`, it reverses cleanly without card shards or riffle waves, resumes the 3D Room render loop, glides the camera smoothly back from the focused prop to the Hero Overview, and restores keyboard focus to the corresponding dock button.

### 7.4 Day / Night Dual Lighting & Living Micro-Animations
- **Light Mode — Sunlit Anime Afternoon (`data-theme="light"`):**
  - Exterior sky dome/plane outside `Glass-windows` (`Z > 2.05`): stylized anime gradient sky (cerulean zenith → soft warm cream horizon + gentle procedural painted clouds via lightweight canvas texture).
  - Warm afternoon directional sunlight (`#fff0d6`, intensity `~1.8`) angled inward through the south window (`pos ≈ [1.2, 2.4, 4.2] → target [0.3, 0.5, -0.4]`).
  - Hemisphere sky/tatami bounce light (`#dceeff` sky / `#d9c5a7` warm floor, intensity `~1.1`) + soft interior ambient fill so corners stay readable and stylized (never harsh pitch-black shadows).
  - Subtle floating sunlit dust motes (`~45` soft additive `THREE.Points` drifting lazily in the window sunbeam region `X: [-0.2, 2.0], Y: [0.3, 1.9], Z: [-0.2, 1.8]`).
- **Dark Mode — Cozy Anime Midnight (`data-theme="dark"`):**
  - Exterior sky plane outside `Glass-windows`: deep indigo night gradient (`#0b1124` → `#1b2547`) with subtle twinkling stars & pale crescent moon glow (painted canvas texture).
  - Cool silver-blue moonlight directional rim (`#7fa6e8`, intensity `~0.45`) entering gently from the window.
  - Warm amber interior ceiling lamp `PointLight` (`#ffbe78`, intensity `~1.6`, distance `9`, decay `1.6` centered around `[0.6, 2.05, 0.0]`) + subtle cozy accent fill near `Music-player` (`#ff8e6e`) and `Table` (`#ffd296`).
  - Lower hemisphere fill (`#2a3556` / `#2c1f1a`) for moody anime bedroom contrast while keeping every hotspot legible.
- **Theme Transition:** Listening to `window` `"zk-theme"` smoothly interpolates light colors, intensities, exposure, and Day/Night sky blend over `~600ms` (instant under `prefers-reduced-motion`). As specified in Section 3, `js/theme.js` bypasses `document.startViewTransition` while Home is actively showing `"room"` (`!body.covered`) so the 600ms real-time lighting transition plays cleanly with zero WebGL snapshot flicker.
- **Living Micro-Animations (paused in `reduced-motion`):**
  1. **Spinning Standing Fan:** Isolate `Cube.029_Fan_0` (fan rotor blades inside `Empty.002`), re-pivot to its bounding-box center `[1.79, 0.553, 0.725]`, and rotate continuously around its natural hub axis `normalize(-0.818, 0, -0.575)` (calm steady spin).
  2. **Teapot Steam Wisps:** `~12` tiny soft procedural steam sprites rising and fading gently from `Teapot.001` (`[0.58, 0.36, -0.32]`).
  3. **Glass Window Upgrade:** At runtime, enhance `Glass-windows` material with smooth translucent tint (`opacity: 0.20` day / `0.28` night, subtle specular sheen) so the exterior Day/Night sky shines right through the window frame.

---

## 8. Lifecycle, Performance, Accessibility, i18n & Attribution

- **Loading & Intro Synergy:**
  - Preload `assets/room/anime-room.glb` asynchronously as soon as Three.js + vendored `js/gltf-loader.js` are ready.
  - While loading (if the visitor dismisses `#intro` before the GLB finishes), display a refined, theme-matched translucent loading veil inside `#roomStage` showing real download progress (`0%–100%`) and a `"Classic"` quick-switch button so nobody is ever blocked.
  - On `"introdone"` (once GLB is ready), run a brief 700ms subtle camera settle-in glide into the Hero Overview.
- **Performance & GPU Safety:**
  - Cap renderer DPR at `Math.min(window.devicePixelRatio || 1, 1.75)` on desktop and `1.5` on mobile (`<= 700px`).
  - Use `ACESFilmicToneMapping` + `sRGBEncoding` (Three.js r149 API — note `outputEncoding = THREE.sRGBEncoding` in r149, NOT `outputColorSpace` which was added in r152!).
  - Strict pause/resume: pause `rAF` immediately when `body.covered`, `document.hidden`, or `data-home-mode !== "room"`.
  - Listen for `webglcontextlost` (preventDefault + pause) and `webglcontextrestored` (resume); if context cannot restore or creation fails, fall back cleanly to `"classic"`.
- **Accessibility & Input:**
  - All 10 dock buttons, mode switcher, reset camera button, and credit trigger are native `<button>` elements with localized `aria-label`s and `>= 44px` touch targets on coarse pointers.
  - Canvas and decorative floating pin visuals respect keyboard navigation; pressing `Escape` on Home resets any zoomed-in camera state (while `Escape` inside `.pg` continues closing `.pg`).
  - Respect `prefers-reduced-motion: reduce`.
- **8-Language & RTL (`ar`) Integration:**
  - All new UI chrome (`3D Room`, `Classic`, `Reset view`, `Drag to look · Click objects`, mobile pin `"Buka →"` / `"Open →"` CTA, loading label, fallback toast, credit popover) lives in a localized dictionary synced on `"zk-lang"` across all 8 languages (`id`, `en`, `zh`, `es`, `ar`, `fr`, `ko`, `ja`), with `data-i18n-own="1"` so `i18n.js`'s MutationObserver never fights it.
  - Section names on 3D pins and bottom dock pull directly from the live localized labels of the 10 cards so translations stay 100% consistent.
  - Support `html[dir="rtl"]` cleanly in `css/room.css` using CSS logical properties (`inset-inline-start` / `inset-inline-end`).
- **CC-BY-4.0 Attribution:**
  - Unobtrusive `ⓘ` button in the bottom-end corner of `#roomStage` toggles a small glass popover crediting:
    - **3D Model:** *"Anime stylized room free"* by **CG Lads** (Sketchfab) — licensed under **CC-BY-4.0** (with `target="_blank" rel="noopener noreferrer"` links to author, model, and license).

---

## 9. Decisions Made by Assistant (For User Verification)

Because you invited me to choose the best setup where details were open, I settled these calls in the design — tell me if you want any of them changed:

1. **Japanese (`JA`) language inside 3D Room:** Stays in 3D Room with Japanese labels/dock/tooltips; switching to `Classic` in `JA` shows the full Shōnen Tankōbon Manga Home cleanly.
2. **Default Boot Mode & Mobile WebGL Gating:** Uses a dedicated raw WebGL probe (bypassing `motion3d.js`'s `"lite"` heuristic so iPhones & modern Android phones get `3D Room` by default), respects `localStorage` override, and defaults to `Classic` (without downloading the GLB) for `prefers-reduced-motion`, `<= 2 GB` RAM / `saveData` phones, or missing WebGL — while keeping `#homeModeToggle` available whenever WebGL works.
3. **10-Object Mapping:** Mapped all 10 portfolio sections to the room's actual furniture (`Table+Teapot` → Food, `Music-player` → Music, `Paints` → Frame, `Closet-1` → Fashion, `Fan` → Skill, `Chair` → Me, `Sheets` → Story, `Closet-02` → Proyek, `Glass-windows` → Rumah, `Doors-1` → Kontak).
4. **Touch Tap UX on Mobile:** Bottom dock opens any of the 10 sections in 1 tap; tapping a 3D beacon/prop on touchscreens uses clean 2-step preview (1st tap focuses camera & reveals pill + `"Buka →"`, 2nd tap opens) so users never tap blind dots on a 390px screen.
5. **Day⇄Night Theme Switch in 3D Room:** Uses a smooth 600ms real-time 3D lighting & sky cross-fade (skipping `startViewTransition` circular wipe only while `"room"` is active on Home, keeping the circular wipe intact for `Classic` and all inner `.pg` pages) to avoid WebGL blank-frame artifacts.
6. **Header & Stats Preservation:** Kept the existing top bar (`#clkT`, `#themeToggle`, `#langBtn`, `#mascot`) and compacted `#statsBadge` (views & stars) as a floating corner HUD so no IDs are duplicated and every existing script works in both modes.
7. **Core glTF 2.0 JPEG Optimization + Vendored Local `GLTFLoader`:** Uses core glTF 2.0 JPEG textures (≤ 8 MB target, ≤ 96 MiB VRAM) and a locally vendored `js/gltf-loader.js` compatible with `three@0.149.0` to stay 100% CSP-compliant with zero external WASM decoders or 404 CDN issues.
8. **Raw 144 MB GLB Handling:** Added to `.gitignore` so only the optimized `assets/room/anime-room.glb` is tracked and pushed to GitHub Pages.

---

## 10. Left to the Builder

- Exact visual tuning of texture resize dimensions/JPEG quality per material (within the `≤ 8 MB` disk and `≤ 96 MiB` VRAM budgets) after inspecting rendered output in a real browser.
- Fine-tuning camera spawn coordinates, per-object focus coordinates, light intensities/positions, and shadow-map choice (if any on desktop) after live visual verification in both Light and Dark modes across desktop and mobile viewports.
- Exact micro-styling of the floating HUD, 3D pin beacons, loading progress veil, and bottom dock pills to match the portfolio's editorial polish.
- Verification of fan blade local pivot/axis rotation direction and teapot steam placement in the rendered scene.
