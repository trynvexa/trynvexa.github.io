# 3D Anime Room Home Hub Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Transform `my-portofolio`'s default Home experience into an interactive full-viewport 3D Anime Room hub (`assets/room/anime-room.glb`) linking to all 10 existing portfolio sections, with a seamless `3D Room | Classic` toggle preserving the Radial Wheel, Buddy, and `html[lang="ja"]` Shōnen Manga Home.

**Architecture:** An offline Python + Pillow pipeline optimizes the raw 144.39 MB Sketchfab GLB into a core-glTF JPEG binary (`assets/room/anime-room.glb`, `<= 8 MB` disk, `<= 96 MiB` VRAM). At runtime, a locally vendored Three.js r149 `GLTFLoader` (`js/gltf-loader.js`), pure data/i18n module (`js/room-data.js`), scoped stylesheet (`css/room.css`), and controller (`js/room.js`) drive an enclosed-interior 3D room on `html[data-home-mode="room"]` while delegating page transitions to `js/carousel.js` via `window.__zkOpenPageFromRoom` and pausing GPU work at 0% whenever Classic mode, `.pg` overlays, or background tabs are active.

**Tech Stack:** Static HTML5, vanilla ES5/ES6 JS (no bundler), CSS3 (logical properties for RTL), Three.js `r149` (`sRGBEncoding`, `ACESFilmicToneMapping`), vendored `THREE.GLTFLoader`, Python 3 + Pillow `10.2` (offline asset optimizer), Playwright (browser verification).

**Spec:** `docs/superpowers/specs/2026-11-30-anime-room-home-design.md`

---

## Global Constraints

- **100% static GitHub Pages architecture:** No npm runtime dependencies, no bundlers, no build step for runtime assets.
- **GitHub 100 MB file limit:** Raw `anime_stylized_room_free.glb` (`144.39 MB`) must be in `.gitignore` and never committed; `assets/room/anime-room.glb` must be `<= 8.0 MB` on disk and `<= 96 MiB` decoded GPU VRAM (with mipmaps).
- **Strict CSP (`index.html` line 9):** `script-src 'self' https://cdn.jsdelivr.net; img-src 'self' data: blob:; connect-src 'self' blob: https://portofolio-notif.zikriganteng2023.workers.dev;`. No external WASM decoders (Draco/KTX2); textures use core glTF 2.0 `image/jpeg`; `GLTFLoader` is vendored locally at `js/gltf-loader.js`.
- **Three.js r149 API floor:** Use `renderer.outputEncoding = THREE.sRGBEncoding` and `tex.encoding = THREE.sRGBEncoding` (never `outputColorSpace` / `colorSpace` which were added in r152+).
- **Zero duplicate DOM IDs:** Reuse existing `#clkT`, `#themeToggle`, `#mascot`, `#langBtn`, `#statsBadge`, `#statViewsVal`, `#statStarsVal`, `#statStarBtn` across both `"room"` and `"classic"` modes.
- **8-language + RTL continuity:** All dynamic room UI nodes carry `data-i18n-own="1"`, translate across `id`, `en`, `zh`, `es`, `ar`, `fr`, `ko`, `ja` on `"zk-lang"`, and support `html[dir="rtl"]`.
- **Zero idle GPU leak:** Pause `requestAnimationFrame` immediately when `body.covered`, `document.hidden`, or `document.documentElement.dataset.homeMode !== "room"`.
- **CC-BY-4.0 attribution:** Visible `ⓘ` credit trigger in `#roomStage` crediting *"Anime stylized room free"* by **CG Lads** (Sketchfab, CC-BY-4.0) with `target="_blank" rel="noopener noreferrer"` links.

## Review Focus

1. **Oversized or raw GLB leaking into git / exceeding mobile VRAM:** Verified in Task 1 (`git check-ignore`, `<= 8 MB` byte budget, `<= 96 MiB` VRAM calculation, 147,219 tris intact).
2. **Vendored `GLTFLoader` r149 incompatibility or CSP block on embedded JPEG blob URLs:** Verified in Task 2 by loading real `assets/room/anime-room.glb` in headless Chromium against `three@0.149.0` under `index.html`'s CSP and checking all 10 section mesh matchers + fan rotor + teapot + glass window.
3. **WebGL context / rAF leaks or blank frames across heavy 3D `.pg` pages (Estate `#8`, Food `#9`) and Light⇄Dark theme toggles:** Verified in Task 5 & Task 6 by opening `.pg.p8` and `.pg.p9` from `"room"`, asserting rAF pause/resume, toggling `#themeToggle`, and verifying non-blank rendered frames + zero console errors.
4. **`Room ⇄ Classic` mode switch breaking `lang="ja"` Manga Home isolation or Buddy glyph geometry:** Verified in Task 3 & Task 6 across `id`, `ja`, and `ar` by toggling modes and checking `.mg-frame`/`.mg-speedlines` visibility, `#buddy` non-zero geometry, and classic card clickability.
5. **Mobile portrait (`390×844`) WebGL boot gating (`hardwareConcurrency <= 4` vs. `saveData` / `reduced-motion`) and touch 2-step preview vs. 1-tap dock:** Verified in Task 5 & Task 6 with mobile viewport, spoofed `hardwareConcurrency: 2` (boots `"room"`), `prefers-reduced-motion: reduce` (boots `"classic"` with 0 GLB requests), and touch tap flow.

---

## File Map

| Action | File | Responsibility |
|---|---|---|
| Modify | `.gitignore` | Ignore raw `anime_stylized_room_free.glb` |
| Create | `scripts/optimize-room-glb.py` | Repeatable GLB optimizer (Lanczos JPEG resize, flat-map folding, UV strip, name/node cleanup, glass patch) |
| Create | `assets/room/anime-room.glb` | Optimized `<= 8 MB` / `<= 96 MiB` VRAM room binary |
| Create | `js/gltf-loader.js` | Locally vendored `THREE.GLTFLoader` compatible with `three@0.149.0` (`'self'`) |
| Create | `js/room-data.js` | `window.ZK_ROOM_DATA`: bounds, 10 hotspot mappings & camera presets, mesh matchers, Day/Night tokens, 8-language strings, credit metadata |
| Modify | `css/manga-ja.css` | Hide Manga frame/speedlines/halftones when `html[data-home-mode="room"]` |
| Modify | `js/intro.js` | Guard WAAPI morph with `br && br.width > 0 && br.height > 0` for clean `"room"` exit |
| Modify | `js/theme.js` | Bypass `startViewTransition` only when `homeMode === "room" && !body.covered` |
| Modify | `js/buddy.js` | Pause rAF in `"room"` mode; refresh glyph geometry on switch to `"classic"` |
| Modify | `js/carousel.js` | Add `window.__zkOpenPageFromRoom(i, originXY)`, origin-aware `rectClip`, room-aware `closePage`/`closeCore`, and `"zk-home-mode"` sync |
| Modify | `index.html` | Link `css/room.css`, add `#homeModeToggle`, `#roomStage` scaffold, and defer scripts for `gltf-loader.js`, `room-data.js`, `room.js` |
| Create | `css/room.css` | Full dual-mode Home HUD, `#roomStage`, 3D pins, `#roomDock`, loading veil, credit popover, Light/Dark, RTL, mobile portrait, reduced-motion |
| Create | `js/room.js` | 3D Anime Room runtime engine, boot gating, camera, Day/Night cross-fade, living animations, raycast/pins/dock, GPU lifecycle |

---

### Task 1: GLB Optimization Pipeline & Git Ignore Guard

**Files:**
- Modify: `.gitignore`
- Create: `scripts/optimize-room-glb.py`
- Create: `assets/room/anime-room.glb`

**Interfaces:**
- Consumes: `anime_stylized_room_free.glb` (local untracked source in repo root)
- Produces:
  - `assets/room/anime-room.glb`: glTF 2.0 binary (`<= 8.0 MB` disk, `<= 96 MiB` decoded RGBA+mipmap VRAM, `147,219` tris preserved, zero `TEXCOORD_1`/`TEXCOORD_2`, zero non-ASCII names, zero `Area.001`/`Hops_Cam_Empty` leaves, `Glass-windows` with `alphaMode: "BLEND"`, preserved `asset.extras` for CG Lads CC-BY-4.0)
  - `.gitignore` ignoring `anime_stylized_room_free.glb`

- [ ] **Step 1: Add raw source GLB to `.gitignore` and verify**

Append `anime_stylized_room_free.glb` under the source/backups section in `.gitignore`.
Run: `git check-ignore -v anime_stylized_room_free.glb`
Expected: Matches `.gitignore` rule for `anime_stylized_room_free.glb`.

- [ ] **Step 2: Write verification script assertions (failing before optimizer runs)**

Run an inline Python verification command asserting `assets/room/anime-room.glb` exists and satisfies all spec budgets (valid glTF 2.0 header, `size <= 8 * 1024 * 1024`, decoded texture VRAM with `4/3` mipmap factor `<= 96 * 1024 * 1024`, all image `mimeType == "image/jpeg"`, `0` primitives with `TEXCOORD_1` or `TEXCOORD_2`, `0` non-ASCII node/mesh names, `0` nodes named `Area.001` or `Hops_Cam_Empty`, `Glass-windows` `alphaMode == "BLEND"` and `baseColorFactor[3] < 0.35`, `total_tris == 147219`, and `asset.extras.license` contains `"CC-BY-4.0"`).
Expected: FAIL (`FileNotFoundError: assets/room/anime-room.glb`).

- [ ] **Step 3: Implement `scripts/optimize-room-glb.py`**

Implement a CLI script `optimize_glb(src_path: str, dst_path: str, max_bytes: int = 8_000_000) -> dict` using Python stdlib (`struct`, `json`, `hashlib`, `io`, `os`) + Pillow (`PIL.Image`):
1. Parse GLB header, JSON chunk, and BIN chunk.
2. Classify each of the 37 images by its material slot (`baseColorTexture`, `normalTexture`, `metallicRoughnessTexture`).
3. Detect constant/near-constant maps (pixel channel range `max - min <= 3` across RGB — catches the 5 tiny 4K maps `Doors-1.mr`, `Music-player.mr`, `Paints.mr`, `Paints.normal`, `Glass-windows.mr`):
   - For flat `metallicRoughnessTexture`: fold average `G/255` into `roughnessFactor` (multiplied by existing factor) and `B/255` into `metallicFactor`, then delete `metallicRoughnessTexture`.
   - For flat `normalTexture`: delete `normalTexture`.
4. Resize remaining images with `Image.Resampling.LANCZOS` and convert to `RGB` JPEG (`image/jpeg`):
   - `baseColorTexture`: `1024×1024`, `quality=82`, `optimize=True`, `subsampling=2` (keep `Paints` & `Room` at `1024×1024`; if total output exceeds `max_bytes`, step secondary baseColor maps down to `768×768` / `512×512` automatically).
   - `normalTexture`: `512×512`, `quality=84`, `subsampling=0` (4:4:4 to avoid chroma artifacts in tangent-space normals).
   - `metallicRoughnessTexture`: `512×512`, `quality=78`, `subsampling=2`.
5. Deduplicate encoded image bytes by SHA-256 hash; remap `textures[*].source` and drop unused `images`.
6. Strip `TEXCOORD_1` and `TEXCOORD_2` from every primitive's `attributes`; drop unreferenced `accessors` and rebuild `bufferViews` tightly (4-byte aligned) into a single repacked `BIN` buffer.
7. Sanitize node and mesh names (`"B"` + non-ASCII + `"zierCurve"` → `"BezierCurve"`), prune empty non-mesh leaf branches (`Area.001`, `Hops_Cam_Empty`) cleanly while remapping all remaining `nodes` indices in `scenes[*].nodes` and `nodes[*].children`.
8. Patch `Glass-windows` material: `alphaMode = "BLEND"`, `pbrMetallicRoughness.baseColorFactor = [0.82, 0.91, 1.0, 0.22]`, `roughnessFactor = 0.08`, `metallicFactor = 0.05`.
9. Preserve `asset.extras` verbatim and write valid 4-byte-padded GLB to `assets/room/anime-room.glb`.

- [ ] **Step 4: Run optimizer and pass all structural/budget assertions**

Run: `python3 scripts/optimize-room-glb.py anime_stylized_room_free.glb assets/room/anime-room.glb`
Then re-run the Step 2 verification assertions against `assets/room/anime-room.glb`.
Expected: PASS — prints disk size `<= 8.0 MB`, VRAM `<= 96 MiB`, `147,219` tris, `0` unused UVs, `0` non-ASCII names, `Glass-windows` `BLEND`, `CC-BY-4.0` intact.

- [ ] **Step 5: Commit**

```bash
git add .gitignore scripts/optimize-room-glb.py assets/room/anime-room.glb
git commit -m "feat(room): optimize anime room GLB to web budget and ignore raw source"
```

---

### Task 2: Vendored Three.js r149 `GLTFLoader` & Pure Room Data/i18n Module

**Files:**
- Create: `js/gltf-loader.js`
- Create: `js/room-data.js`

**Interfaces:**
- Consumes: `window.THREE` (`three@0.149.0`), `assets/room/anime-room.glb`
- Produces:
  - `window.THREE.GLTFLoader` (from `js/gltf-loader.js`, global IIFE script, zero ES module `import` syntax so it works via `<script defer src="js/gltf-loader.js">` under CSP `'self'`)
  - `window.ZK_ROOM_DATA` (from `js/room-data.js`) with exact properties:
    - `GLB_URL`: `"assets/room/anime-room.glb"`
    - `BOUNDS`: `{ min: [-1.57, 0.0, -2.19], max: [5.04, 2.34, 2.19], safeCamMin: [-0.75, 0.65, -1.35], safeCamMax: [4.10, 1.85, 1.35] }`
    - `CAMERA`: `{ overview: { pos: [2.75, 1.22, 0.25], lookAt: [-0.18, 0.88, -0.02] }, fovDesktop: 48, fovMobile: 58, minFov: 36, maxFov: 60, pitchMin: -22, pitchMax: 24, parallaxYaw: 4.5, parallaxPitch: 2.5 }`
    - `PROPS`: `{ fanRotorName: "Cube.029_Fan_0", fanAxis: [-0.818, 0, -0.575], teapotName: "Teapot.001_Small-probs_0", teapotPos: [0.58, 0.36, -0.32], glassMatName: "Glass-windows" }`
    - `SECTIONS`: length-10 ordered array (`idx: 0..9`) with `{ idx, key, matMatchers, nameMatchers, anchor: [x,y,z], camPos: [x,y,z], lookAt: [x,y,z] }` matching the exact 10-row table in Spec Section 7.2
    - `LIGHTING`: `{ day: {...}, night: {...} }` matching Spec Section 7.4 colors/intensities
    - `CREDIT`: `{ title: "Anime stylized room free", author: "CG Lads", authorUrl: "https://sketchfab.com/CGlads", sourceUrl: "https://sketchfab.com/3d-models/anime-stylized-room-free-223df82515de41e684720e2eaa02e93d", license: "CC-BY-4.0", licenseUrl: "http://creativecommons.org/licenses/by/4.0/" }`
    - `I18N`: dictionary keyed by all 8 languages (`id`, `en`, `zh`, `es`, `ar`, `fr`, `ko`, `ja`) with keys: `modeRoom`, `modeClassic`, `modeSwitchAria`, `resetView`, `hintDesktop`, `hintTouch`, `openCta`, `loading`, `skipClassic`, `fallbackToast`, `creditBtn`, `creditHeading`, `creditBy`, `creditLicense`, and `sectionSubtitles` (length-10 array per language)
    - `matchSectionIndex(meshName, materialName) -> number` (returns `0..9` or `-1`)

- [ ] **Step 1: Vendor Three.js r149-compatible UMD `GLTFLoader` into `js/gltf-loader.js`**

Fetch the official Three.js r149 `examples/jsm/loaders/GLTFLoader.js` (or r147 UMD `examples/js/loaders/GLTFLoader.js` verified against r149 API) and wrap cleanly in a global IIFE attaching `window.THREE.GLTFLoader` (retaining Three.js MIT license header, ensuring zero `import`/`export` tokens, zero `outputColorSpace` calls, and full `KHR_materials_specular` + `image/jpeg` support).

- [ ] **Step 2: Create `js/room-data.js`**

Implement `window.ZK_ROOM_DATA` with all exact spec coordinates (Section 7.1, 7.2, 7.4), all 8 language dictionaries (`id`, `en`, `zh`, `es`, `ar`, `fr`, `ko`, `ja`), and deterministic `matchSectionIndex(meshName, materialName)`:
- `9` (Food): `materialName === "Table"` or mesh name matches `/^(Teapot\.001|Cylinder\.01[6-9])/`
- `0` (Story): `materialName === "Sheets"`
- `1` (Music): `materialName === "Music-player"`
- `2` (Me): `materialName === "Chair"`
- `3` (Frame): `materialName === "Paints"`
- `4` (Skill): `materialName === "material"` or mesh name contains `_Fan_`
- `5` (Proyek): `materialName === "material_0"` or mesh name contains `_Closet-02_`
- `6` (Kontak): `materialName === "Doors-1"`
- `7` (Fashion): `materialName === "Closet-1"`
- `8` (Rumah): `materialName === "Glass-windows"`

- [ ] **Step 3: Verify `js/room-data.js` schema & real GLB loading via Three.js r149 + `js/gltf-loader.js` in Chromium**

Run a Node check on `js/room-data.js` verifying:
- All 8 languages exist with non-empty strings for every required key and 10 `sectionSubtitles`.
- Every `SECTIONS[i].camPos` lies strictly inside `BOUNDS.safeCamMin..safeCamMax`.
- Run a quick Playwright check against a local static server loading `three@0.149.0` + `js/gltf-loader.js` + `js/room-data.js` under `index.html`'s CSP header, parsing `assets/room/anime-room.glb`, and asserting:
  - `0` console/CSP errors
  - Every section index `0..9` matches `>= 1` mesh in the loaded scene
  - `Cube.029_Fan_0`, `Teapot.001_Small-probs_0`, and material `Glass-windows` (`transparent === true`) are all found in the parsed `gltf.scene`.

- [ ] **Step 4: Commit**

```bash
git add js/gltf-loader.js js/room-data.js
git commit -m "feat(room): add vendored Three r149 GLTFLoader and room data/i18n module"
```

---

### Task 3: Dual-Mode Home Integration Hooks (`manga-ja.css`, `intro.js`, `theme.js`, `buddy.js`, `carousel.js`)

**Files:**
- Modify: `css/manga-ja.css:10-29`
- Modify: `js/intro.js:360-380`
- Modify: `js/theme.js:45-75`
- Modify: `js/buddy.js:275-290, 545-580`
- Modify: `js/carousel.js:1468-1492, 1834-1934, 2595-2629`

**Interfaces:**
- Consumes: `document.documentElement.dataset.homeMode` (`"room"` | `"classic"`), custom window events `"zk-home-mode"` (`detail: { mode }`)
- Produces:
  - `window.__zkOpenPageFromRoom(idx: number, originXY?: { x: number, y: number }) -> void` (opens `.pg.p{idx}` via radial iris from `originXY` without card-shard burst; dispatches `window` `"zk-room-page-open"` with `{ detail: { idx } }`)
  - Room-aware `closePage()` / `closeCore()` in `js/carousel.js`: when `document.documentElement.dataset.homeMode === "room"`, skips `fxShards`, `triggerRiffleWave`, hidden-card `c.focus()`, and dispatches `window` `"zk-room-page-close"` with `{ detail: { idx } }`
  - `css/manga-ja.css` suppresses `.mg-frame`, `.mg-speedlines`, `.mg-page-num`, `.mg-hanko-txt`, `.mg-ch`, `.mg-ch-mk`, `.mg-sfx` whenever `html[data-home-mode="room"]`

- [ ] **Step 1: Add `"room"` isolation guard to `css/manga-ja.css`**

In `css/manga-ja.css` Section 1 (`lines 10–29`), add `html[data-home-mode="room"]` selectors hiding `.mg-frame`, `.mg-hanko-txt`, `.mg-speedlines`, `.mg-page-num`, `.mg-ch`, `.mg-ch-mk`, and `.mg-sfx` (`display: none !important`), and guard body/root halftone pseudo-elements (`html[lang="ja"]:not([data-home-mode="room"])`) so Japanese Manga paper/dots never bleed onto `#roomStage`.

- [ ] **Step 2: Fix `js/intro.js` WAAPI morph guard for hidden `.hd .block`**

In `js/intro.js` line 376, change `if (br && introEl.animate && ...)` to `if (br && br.width > 0 && br.height > 0 && introEl.animate && ...)` so when `.hd .block` is hidden in `"room"` mode, `#intro` performs a clean opacity fade-out instead of morphing into `0×0`.

- [ ] **Step 3: Skip View Transition wipe in `js/theme.js` while `"room"` is visible**

In `js/theme.js` line 50, compute `var isRoomActive = document.documentElement.dataset.homeMode === "room" && !document.body.classList.contains("covered");` and gate `document.startViewTransition` with `!reduce && !isRoomActive && typeof document.startViewTransition === "function"`.

- [ ] **Step 4: Pause `js/buddy.js` in `"room"` mode & re-sync on `"classic"` switch**

In `js/buddy.js`:
- Add `root.dataset.homeMode === "room"` to the rAF pause guard (line ~280) and visibility resume check (line ~552).
- Listen to `window.addEventListener("zk-home-mode", ...)` — when `e.detail && e.detail.mode === "classic"`, wait one animation frame, call `refreshBuddyGeom()`, and wake Buddy cleanly.

- [ ] **Step 5: Expose `window.__zkOpenPageFromRoom` & room-aware close/sync in `js/carousel.js`**

In `js/carousel.js`:
1. Update `rectClip(c)` (line 1470): when `irisC` is set, return `"circle(22px at " + Math.round(irisC.x) + "px " + Math.round(irisC.y) + "px)"` (falling back to `50% 50%` if `x`/`y` absent).
2. Add `window.__zkOpenPageFromRoom = function (i, originXY)`: validates `0 <= i < cards.length`, ignores if `FX.busy`, sets `irisC = originXY && typeof originXY.x === "number" ? originXY : { x: innerWidth / 2, y: innerHeight / 2 }`, dispatches `CustomEvent("zk-room-page-open", { detail: { idx: i } })`, calls `openCore(i)`, and resets `irisC = null` after capturing `from` (remembering `lastRoomOrigin` for close reversal).
3. Update `closePage()` & `closeCore()`: when `document.documentElement.dataset.homeMode === "room"`, skip `fxShards`/`fxHide`/`triggerRiffleWave`/`__zkBuddyBounce`/hidden `c.focus()`, pass `irisC = lastRoomOrigin || { x: innerWidth / 2, y: innerHeight / 2 }` to `closeCore()`, and dispatch `CustomEvent("zk-room-page-close", { detail: { idx: closedIdx } })`.
4. Update the bottom SVG warp-filter `sync()` IIFE (line ~2605) to also pause `#warpdefs` when `document.documentElement.dataset.homeMode === "room"`, and listen to `window.addEventListener("zk-home-mode", ...)` so switching to `"classic"` calls `sync()`, `window.__zkFitHeroTitle()`, and recalculates wheel layout cleanly.

- [ ] **Step 6: Verify zero regressions on Classic & `ja` Manga Home**

Check syntax via `node --check js/intro.js js/theme.js js/buddy.js js/carousel.js`. Verify in Playwright that Classic mode (`id`, `ja`, `ar`) still opens/closes cards, runs Buddy, and toggles View Transition theme cleanly, AND setting `document.documentElement.dataset.homeMode = "room"` + calling `window.__zkOpenPageFromRoom(9, { x: 500, y: 400 })` opens `.pg.p9` cleanly and closes back without errors.

- [ ] **Step 7: Commit**

```bash
git add css/manga-ja.css js/intro.js js/theme.js js/buddy.js js/carousel.js
git commit -m "feat(home): add dual-mode room bridges across intro, theme, buddy, carousel, and manga-ja"
```

---

### Task 4: Dual-Mode Home Markup (`index.html`) & Scoped Room Stylesheet (`css/room.css`)

**Files:**
- Modify: `index.html:90-97, 865-905, 1185-1202, 1385-1405`
- Create: `css/room.css`

**Interfaces:**
- Consumes: `html[data-home-mode="room" | "classic"]`, `html[data-theme="light" | "dark"]`, `html[dir="rtl"]`, existing `.hd`, `.top-row`, `.mark-wrap`, `.meta`, `#statsBadge`
- Produces: Exact DOM IDs & classes consumed by `js/room.js`:
  - `#homeModeToggle` (segmented `<button>` inside `.mark-wrap`, `data-i18n-own="1"`, `[hidden]` until `js/room.js` confirms WebGL support)
  - `#roomStage` (`<section class="room-stage" id="roomStage" aria-label="3D Anime Room" data-i18n-own="1">`) containing:
    - `#roomCanvasWrap` (canvas mount target)
    - `#roomLoader` (loading veil with `#roomProgressBar`, `#roomProgressPct`, `#roomLoaderLabel`, `#roomSkipClassic`)
    - `#roomPins` (projected 3D pin container)
    - `#roomHint` (subtle fade-out interaction hint)
    - `#roomControls` (`#roomResetBtn` + `#roomCreditBtn` + `#roomCreditPopover` with CC-BY-4.0 links to CG Lads / Sketchfab / CC-BY-4.0)
    - `#roomDock` (`<nav class="room-dock" id="roomDock">` populated with 10 `<button class="room-dock-btn" data-idx="0..9">` pills)
    - `#roomToast` (non-blocking fallback status toast, `role="status" aria-live="polite"`)

- [ ] **Step 1: Add `#homeModeToggle`, `#roomStage`, stylesheet link, and defer scripts to `index.html`**

1. Add `<link rel="stylesheet" href="css/room.css?v=1" />` right after `css/food.css` in `<head>`.
2. Inside `.hd .mark-wrap` right before `#themeToggle`, add `<button class="mode-btn" id="homeModeToggle" type="button" data-i18n-own="1" hidden aria-label="Switch Home mode">...</button>`.
3. Right before `<main class="stage" id="stage">`, add `<section class="room-stage" id="roomStage" data-i18n-own="1" aria-label="Interactive 3D Anime Room">` with the exact child IDs listed in Interfaces above.
4. Before `</body>` (after `js/carousel.js` and `js/food.js`), add:
   - `<script src="js/gltf-loader.js?v=1" defer></script>`
   - `<script src="js/room-data.js?v=1" defer></script>`
   - `<script src="js/room.js?v=1" defer></script>`

- [ ] **Step 2: Author `css/room.css`**

Implement complete, cleanly scoped styles:
1. **Strict Mode Isolation:**
   - `html:not([data-home-mode="room"]) #roomStage { display: none !important; }`
   - `html[data-home-mode="room"] .bgfx, .grid-marks, .hd .block, .hd #buddy, .hd .title, .hd .arr, main#stage { display: none !important; }`
   - Hide `#roomStage` smoothly when `body.covered` or `html.intro-on` does not block `#intro` (`#roomStage` z-index below `.hd` floating HUD and below `#pg` / `#intro`).
2. **Floating HUD Adaptation (`html[data-home-mode="room"]`):**
   - `.hd` overlays `#roomStage` with `pointer-events: none`; `.hd .top-row` & `.hd .meta` children restore `pointer-events: auto`.
   - Compact frosted editorial styling for `.top-row` pills, `#homeModeToggle` (active highlight for 3D Room vs Classic), and `.hd .meta` floating neatly below top-start edge with `#statsBadge` views & stars fully visible and legible over both sunlit day and dark night scenes (`>= 4.5:1` contrast in both themes!).
   - Subtle CSS transitions (`350ms`) on HUD tokens so HUD glides in sync with the 600ms 3D Day⇄Night transition.
3. **3D Pins, Bottom Dock, Loading Veil & CC-BY-4.0 Popover:**
   - `.room-pin`: anchored via `transform: translate3d(x, y, 0)`, minimalist beacon dot on idle, smooth expanded glass pill on hover (desktop) or `.is-selected` (touch, revealing `.room-pin-open` `"Buka →"` button).
   - `#roomDock`: centered translucent bottom glass rail on desktop; horizontally scrollable snap pill bar on mobile (`<= 700px`) with `min-height: 44px` touch targets and `padding-bottom: env(safe-area-inset-bottom)`.
   - `#roomControls`: bottom-end cluster with `#roomResetBtn` (`↺`) and `#roomCreditBtn` (`ⓘ`) + `#roomCreditPopover` anchored cleanly above it.
   - `#roomLoader`: theme-matched frosted progress veil with smooth bar fill and `"Classic"` skip button.
4. **Dual Theme (`light`, `dark`, and `prefers-color-scheme: dark` fallback), RTL (`html[dir="rtl"]` logical `inset-inline-start/end`), and `prefers-reduced-motion: reduce` support.**

- [ ] **Step 3: Validate HTML & CSS syntax and check both mode layouts**

Verify `index.html` has no duplicate IDs and valid markup; verify with `npx prettier --check css/room.css` (or format cleanly matching repo `.prettierrc`) and inspect in headless Chromium that Classic mode looks 100% identical to before when `data-home-mode` is unset/`"classic"`.

- [ ] **Step 4: Commit**

```bash
git add index.html css/room.css
git commit -m "feat(room): add dual-mode Home markup, HUD toggle, and scoped room stylesheet"
```

---

### Task 5: 3D Anime Room Runtime Engine (`js/room.js`)

**Files:**
- Create: `js/room.js`

**Interfaces:**
- Consumes:
  - `window.THREE`, `window.THREE.GLTFLoader` (polled directly with `3500ms` timeout — **not** `ZK3D.whenThree`)
  - `window.ZK_ROOM_DATA`
  - `window.__zkOpenPageFromRoom(idx, originXY)`
  - DOM IDs from Task 4 (`#homeModeToggle`, `#roomStage`, `#roomCanvasWrap`, `#roomLoader`, `#roomProgressBar`, `#roomProgressPct`, `#roomLoaderLabel`, `#roomSkipClassic`, `#roomPins`, `#roomHint`, `#roomResetBtn`, `#roomCreditBtn`, `#roomCreditPopover`, `#roomDock`, `#roomToast`)
  - Events: `window` `"zk-theme"`, `"zk-lang"`, `"zk-room-page-open"`, `"zk-room-page-close"`; `document` `"introdone"`, `"visibilitychange"`
- Produces:
  - `document.documentElement.dataset.homeMode` (`"room"` | `"classic"`)
  - `window` `"zk-home-mode"` (`CustomEvent` with `{ detail: { mode } }`)
  - `window.__zkSetHomeMode(mode: "room" | "classic", persist?: boolean) -> void`
  - `window.__zkRoomDebug` (lightweight read-only inspection getter `{ getMode, isLoaded, isPaused, getSelectedHotspot, getCameraPos, getActiveTheme }` for deterministic QA verification)

- [ ] **Step 1: Implement Boot Gating, Mode Switcher & Localized Chrome in `js/room.js`**

Implement the exact Spec Section 6.1 boot precedence:
1. Raw WebGL probe (`probeWebGL() -> boolean` using temporary canvas `webgl2 || webgl` + `WEBGL_lose_context`).
2. Exact `if/else` resolution:
   - `!webglSupported` → `"classic"`, `#homeModeToggle.hidden = true`, never load GLB.
   - `localStorage.getItem("zk-home-mode")` is `"classic"` → `"classic"` (lazy-load GLB only if user clicks toggle).
   - `localStorage.getItem("zk-home-mode")` is `"room"` → `"room"`.
   - `prefers-reduced-motion: reduce` → `"classic"` (toggle visible, no auto-preload).
   - `innerWidth <= 700 && ((navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.connection && navigator.connection.saveData === true))` → `"classic"` (toggle visible, no auto-preload).
   - Otherwise → `"room"`, start async preload immediately once `THREE && THREE.GLTFLoader` resolve.
3. Build the 10 `#roomDock` buttons and 10 `#roomPins` elements (reading live localized labels from `#wheel .card .lb` / `#cards` template + `ZK_ROOM_DATA.I18N`), wire `#homeModeToggle`, `#roomSkipClassic`, `#roomResetBtn`, `#roomCreditBtn` / outside-click / `Escape`, and sync all localized strings on `"zk-lang"`.

- [ ] **Step 2: Implement Three.js r149 Scene, GLB Loader, Exterior Day/Night Sky & Lighting Interpolation**

1. Create `THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" })`, set `pixelRatio = Math.min(devicePixelRatio || 1, innerWidth <= 700 ? 1.5 : 1.75)`, `outputEncoding = THREE.sRGBEncoding`, `toneMapping = THREE.ACESFilmicToneMapping`.
2. Load `ZK_ROOM_DATA.GLB_URL` via `new THREE.GLTFLoader()`, updating `#roomProgressBar` / `#roomProgressPct` on `onProgress`, and gracefully falling back to `"classic"` + showing `#roomToast` on `onError` or `THREE` timeout (without persisting `"classic"` to `localStorage`).
3. On GLB load:
   - Traverse meshes: tag interactive meshes with `mesh.userData.roomSectionIdx = ZK_ROOM_DATA.matchSectionIndex(mesh.name, matName)` (cloning shared materials for hover emissive highlight when needed), locate `Cube.029_Fan_0` (re-center pivot to its world bounding-box center so rotation spins smoothly in-place around `ZK_ROOM_DATA.PROPS.fanAxis`), locate `Teapot.001_Small-probs_0`, and upgrade `Glass-windows` material (`transparent: true`, `depthWrite: false`, smooth reflective tint) so the exterior sky plane shines through.
   - Build procedural Day & Night sky canvas textures on curved/flat backdrop plane right outside `Glass-windows` (`Z ≈ 2.65`, cross-faded via dual opacity or shader-free dual-layer blend).
   - Set up Day/Night lights (window directional sun/moon, hemisphere bounce, warm interior ceiling PointLight + cozy Music/Table accents) with smooth **600ms real-time interpolation** (`0ms` under `reduced-motion`) on `"zk-theme"`.
   - Create lightweight ambient particles (sunlit dust motes in window beam + ~12 rising teapot steam sprites), disabled when `prefers-reduced-motion`.

- [ ] **Step 3: Implement Interior Clamped Camera, Raycast, Desktop vs. Touch Hotspot Flow & GPU Lifecycle**

1. **Camera controller:**
   - Spawn at `CAMERA.overview` (`fovDesktop` vs `fovMobile` on resize), subtle 700ms entrance settle on `"introdone"`.
   - Damped mouse parallax on fine pointers (`(hover: hover) and (pointer: fine)`).
   - Pointer drag-to-look (yaw + clamped pitch `[-22°, +24°]`), wheel/pinch FOV zoom (`[36°, 60°]`), hard clamp on camera position inside `BOUNDS.safeCamMin..safeCamMax`.
   - Smooth `380ms` cubic ease-out focus glide to `SECTIONS[idx].camPos` / `lookAt` when selecting a prop or dock button, and smooth return glide on `"zk-room-page-close"` or `#roomResetBtn` / `R` / `Escape` / empty double-click.
2. **Interaction contract:**
   - Fine pointer: throttled raycast hover highlights mesh emissive + expands pin + sets `cursor: pointer`; click (drag `< 6px`) glides `380ms` & calls `window.__zkOpenPageFromRoom(idx, projectedXY)`.
   - Touch (`pointerType === "touch"`): 1st tap on 3D prop/pin sets `selectedHotspotIdx = idx`, glides camera to frame prop, expands pin with localized `"Buka →"` trigger; 2nd tap on same prop/pin OR tap on `"Buka →"` opens page immediately; tapping empty space or starting drag clears selection.
   - `#roomDock` buttons: always single-click/single-tap direct open (glide + `window.__zkOpenPageFromRoom`).
3. **GPU lifecycle:**
   - Immediately cancel/pause `rAF` whenever `document.body.classList.contains("covered")`, `document.hidden`, `document.documentElement.dataset.homeMode !== "room"`, or WebGL context is lost.
   - Listen to `webglcontextlost` (`e.preventDefault()`, pause) and `webglcontextrestored` (resume); if context cannot restore or creation throws, fall back to `"classic"` + toast.

- [ ] **Step 4: Syntax & unit smoke check**

Run: `node --check js/room.js`
Expected: Exit code `0` with zero syntax errors.

- [ ] **Step 5: Commit**

```bash
git add js/room.js
git commit -m "feat(room): implement 3D anime room engine, day/night lighting, hotspots, and lifecycle"
```

---

### Task 6: Live Browser Verification, Visual Tuning & Full QA Matrix

**Files:**
- Modify (if visual tuning needed): `js/room-data.js`, `js/room.js`, `css/room.css`

**Interfaces:**
- Consumes: Full portfolio served via local HTTP server (`python3 -m http.server`) and Playwright MCP browser tools.

- [ ] **Step 1: Serve site locally and visually inspect Desktop `1440×900` Day & Night 3D Room**

Start local static server (e.g. `python3 -m http.server 8765`), open in Playwright at `1440×900`, dismiss `#intro`, wait for `assets/room/anime-room.glb` load, verify `0` console errors / `0` CSP violations / `0` failed requests, and take screenshots in:
1. **Light Mode (Daytime)** — verify warm sunlight, transparent `Glass-windows` revealing anime sky, crisp textures, legible HUD/stats/dock, no clipping walls, spinning fan rotor, and clean 3D pin placement.
2. **Dark Mode (Midnight)** — click `#themeToggle`, verify smooth Day⇄Night lighting shift, starry sky through window, warm interior lamp glow, legible HUD/dock contrast (`>= 4.5:1`), and zero white flash.
*(If any camera framing, light intensity, fan pivot, or glass opacity looks off in the screenshots, tune `js/room-data.js` / `js/room.js` / `css/room.css` and re-verify!)*

- [ ] **Step 2: Verify End-to-End 10-Section Launch, GPU Pause/Resume & Heavy Inner 3D Pages**

1. Click a 3D pin (`Food`, idx `9`) → assert `.pg.p9` opens, `window.__zkRoomDebug.isPaused() === true`, then click back (`.bk`) → assert `.pg` closes, `window.__zkRoomDebug.isPaused() === false`, and canvas renders non-blank frame.
2. Click `#roomDock` button for `Rumah` (`idx 8`, Three.js Estate) → verify Estate mounts with zero WebGL errors while Room is paused, then exit back to Room and confirm Room resumes cleanly.
3. Verify `#roomCreditBtn` opens the CC-BY-4.0 popover with working `CG Lads` / `Sketchfab` / `CC-BY-4.0` links and closes on `Escape`.

- [ ] **Step 3: Verify `Room ⇄ Classic`, Japanese Manga (`ja`), and Arabic RTL (`ar`)**

1. Switch language to `JA` while in `"room"` → verify stays in `"room"`, all dock/pin/HUD labels update to Japanese, and `.mg-frame` / `.mg-speedlines` remain `display: none`.
2. Click `#homeModeToggle` to `"classic"` while in `JA` → verify full Shōnen Tankōbon Manga Home appears cleanly, `#buddy` has valid non-zero geometry seated on `ポートフォリオ`, `#roomStage` is `display: none`, and `window.__zkRoomDebug.isPaused() === true`.
3. Switch language to `AR` in `"room"` → verify `dir="rtl"`, mirrored header/controls/popover/dock with zero overflow.
4. Toggle back to `"room"` (`ID`) → verify clean restoration & `localStorage.getItem("zk-home-mode") === "room"`.

- [ ] **Step 4: Verify Mobile Portrait (`390×844`), Boot Gating & Reduced-Motion Fallback**

1. Resize to `390×844` with `hardwareConcurrency` spoofed to `2` (cleared `localStorage`) → verify defaults to `"room"`, `#roomDock` scrolls smoothly with `>= 44px` touch targets, no horizontal page overflow, and take screenshot.
2. Verify touch 2-step preview on a 3D pin (1st tap selects & displays `"Buka →"`, 2nd tap opens `.pg`), and 1-tap direct open from `#roomDock`.
3. Emulate `prefers-reduced-motion: reduce` (cleared `localStorage`) → verify boots `"classic"`, zero network requests to `anime-room.glb`, and `#homeModeToggle` stays visible for manual opt-in.

- [ ] **Step 5: Final Cleanup, Formatting & Commit**

Ensure local HTTP test server is stopped, run `npx prettier --check` on all modified/created JS/CSS/HTML files, verify `git status` has no stray temp files or raw 144 MB GLB staged, and commit any visual-tuning refinements from Step 1–4.
