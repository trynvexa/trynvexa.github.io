/* ============================================================
   room.js — Interactive 3D Anime Room Home Hub (Dual-Mode Home)
   Self-contained Three.js r149 interior scene, clamped camera,
   Day/Night 600ms live lighting cross-fade, living micro-animations,
   desktop/touch 10-hotspot interaction, and strict 0%-idle GPU pause.
   ============================================================ */
(function () {
  "use strict";

  var DATA = window.ZK_ROOM_DATA;
  if (!DATA) return;

  var root = document.documentElement;
  var STORAGE_KEY = "zk-home-mode";

  // DOM Elements
  var modeToggleBtn = document.getElementById("homeModeToggle");
  var roomStage = document.getElementById("roomStage");
  var canvasWrap = document.getElementById("roomCanvasWrap");
  var loaderEl = document.getElementById("roomLoader");
  var progressBar = document.getElementById("roomProgressBar");
  var progressPct = document.getElementById("roomProgressPct");
  var loaderLabel = document.getElementById("roomLoaderLabel");
  var skipClassicBtn = document.getElementById("roomSkipClassic");
  var pinsLayer = document.getElementById("roomPins");
  var hintEl = document.getElementById("roomHint");
  var resetBtn = document.getElementById("roomResetBtn");
  var creditBtn = document.getElementById("roomCreditBtn");
  var creditPopover = document.getElementById("roomCreditPopover");
  var dockEl = document.getElementById("roomDock");
  var toastEl = document.getElementById("roomToast");

  if (!roomStage || !canvasWrap) return;

  var mqDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
  var mqReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqFine = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)");

  function isReduced() {
    return !!(mqReduced && mqReduced.matches);
  }

  function isFinePointer() {
    return !!(mqFine && mqFine.matches);
  }

  function isDarkTheme() {
    var t = root.getAttribute("data-theme");
    return t ? t === "dark" : !!(mqDark && mqDark.matches);
  }

  function getLang() {
    var l = (root.lang || "id").toLowerCase().slice(0, 2);
    return DATA.I18N[l] ? l : "id";
  }

  function getDict() {
    return DATA.I18N[getLang()] || DATA.I18N.id;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function easeOutCubic(t) {
    var u = 1 - clamp(t, 0, 1);
    return 1 - u * u * u;
  }

  function shortestAngleDelta(from, to) {
    var d = ((((to - from + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    return d;
  }

  // Raw WebGL probe (bypasses motion3d.js "lite" heuristic so iPhones/modern Android work)
  function probeWebGL() {
    try {
      var c = document.createElement("canvas");
      var gl =
        c.getContext("webgl2") || c.getContext("webgl") || c.getContext("experimental-webgl");
      if (!gl) return false;
      var ext = gl.getExtension("WEBGL_lose_context");
      if (ext) ext.loseContext();
      return true;
    } catch (e) {
      return false;
    }
  }

  var webglSupported = probeWebGL();

  function isFileProtocol() {
    return location && location.protocol === "file:";
  }

  // Exact Spec Section 6.1 Boot Precedence
  function resolveInitialMode() {
    if (!webglSupported || isFileProtocol()) return "classic";
    var saved = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch (e) {}
    if (saved === "classic") return "classic";
    if (saved === "room") return "room";
    if (isReduced()) return "classic";
    var narrow = window.innerWidth <= 700;
    var lowMem = typeof navigator.deviceMemory === "number" && navigator.deviceMemory <= 2;
    var saveData = !!(navigator.connection && navigator.connection.saveData === true);
    if (narrow && (lowMem || saveData)) return "classic";
    return "room";
  }

  // State
  var currentMode = "classic";
  var initStarted = false;
  var sceneReady = false;
  var isPaused = true;
  var pageOpen = false;
  var contextLost = false;
  var rafId = 0;
  var lastTime = 0;

  var hoveredIdx = -1;
  var selectedHotspotIdx = -1;
  var lastOpenedIdx = -1;
  var lastOpenWasKeyboard = false;
  var hintDismissed = false;
  var toastTimer = null;
  var closeTimer = null;
  var contextLostTimer = null;

  // Built DOM lists
  var dockBtns = [];
  var pinEls = [];

  // Three.js references (initialized lazily when entering "room")
  var THREE_REF = null;
  var renderer = null;
  var scene = null;
  var camera = null;
  var raycaster = null;
  var interactiveMeshes = [];
  var sectionMeshes = [];
  var envControlledMats = [];
  var glassMaterial = null;
  var fanPivot = null;
  var fanAxisVec = null;
  var daySkyMat = null;
  var nightSkyMat = null;
  var lanternGlowMat = null;
  var lanternHaloMat = null;
  var sunbeamMats = [];
  var sunPatchMat = null;
  var contactShadowMeshes = [];
  var dustPoints = null;
  var dustMat = null;
  var dustBasePos = null;
  var steamSprites = [];
  var overviewYaw = 0;

  // Lights
  var sunLight = null;
  var hemiLight = null;
  var ambientLight = null;
  var lampLight = null;
  var moonBounceLight = null;
  var accentMusicLight = null;
  var accentTableLight = null;

  // Theme lighting interpolation (0 = day, 1 = night)
  var themeMix = isDarkTheme() ? 1 : 0;
  var themeTarget = themeMix;
  var themeStart = themeMix;
  var themeAnimStart = 0;
  var themeAnimDur = 0;

  // Camera state
  var camPos = null;
  var camYaw = 0;
  var camPitch = 0;
  var targetYaw = 0;
  var targetPitch = 0;
  var camFov = DATA.CAMERA.fovDesktop;
  var targetFov = DATA.CAMERA.fovDesktop;
  var parTargetX = 0;
  var parTargetY = 0;
  var parCurX = 0;
  var parCurY = 0;

  // Camera glide animation
  var glide = null; // { startTime, dur, fromPos, toPos, fromYaw, toYaw, fromPitch, toPitch, onDone }

  // Drag state
  var dragging = false;
  var dragMoved = 0;
  var dragStartX = 0;
  var dragStartY = 0;
  var dragLastX = 0;
  var dragLastY = 0;
  var dragPointerId = null;
  var lastRaycastTime = 0;
  var tmpVec3 = null;

  // Reusable colors for zero-GC light lerp
  var cDayBg, cNightBg, cTmpBg;
  var cDaySun, cNightSun, cDayHemiSky, cNightHemiSky, cDayHemiGnd, cNightHemiGnd;
  var cDayAmb, cNightAmb, cDayLamp, cNightLamp, cDayMoon, cNightMoon;
  var cDayMus, cNightMus, cDayTbl, cNightTbl;
  var cDayGlass, cNightGlass, cDayDust, cNightDust;

  /* ------------------------------------------------------------
     Toast & Progress Helpers
     ------------------------------------------------------------ */
  function showToast(msg, durMs) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toastEl) toastEl.hidden = true;
    }, durMs || 4500);
  }

  function setProgress(pct) {
    var p = Math.round(clamp(pct, 0, 100));
    if (progressBar) progressBar.style.width = p + "%";
    if (progressPct) progressPct.textContent = p + "%";
  }

  function showLoader() {
    if (loaderEl) loaderEl.classList.remove("is-done");
  }

  function hideLoader() {
    if (loaderEl) loaderEl.classList.add("is-done");
  }

  function dismissHint() {
    if (hintDismissed) return;
    hintDismissed = true;
    if (hintEl) hintEl.classList.add("is-faded");
  }

  /* ------------------------------------------------------------
     Localized Section Titles & Chrome Copy
     ------------------------------------------------------------ */
  function getSectionTitle(idx) {
    var wheelLabels = document.querySelectorAll("#wheel .card .lb");
    if (wheelLabels[idx] && wheelLabels[idx].textContent.trim()) {
      return wheelLabels[idx].textContent.trim();
    }
    var tpl = document.getElementById("cards");
    if (tpl && tpl.content) {
      var tplLabels = tpl.content.querySelectorAll(".card .lb");
      if (tplLabels[idx] && tplLabels[idx].textContent.trim()) {
        return tplLabels[idx].textContent.trim();
      }
    }
    return DATA.SECTIONS[idx] ? DATA.SECTIONS[idx].key : "";
  }

  function syncCopy() {
    var d = getDict();
    if (modeToggleBtn) {
      modeToggleBtn.setAttribute("aria-label", d.modeSwitchAria);
      var lblR = modeToggleBtn.querySelector(".mode-lbl-room");
      var lblC = modeToggleBtn.querySelector(".mode-lbl-classic");
      if (lblR) lblR.textContent = d.modeRoom;
      if (lblC) lblC.textContent = d.modeClassic;
    }
    if (loaderLabel) loaderLabel.textContent = d.loading;
    if (skipClassicBtn) skipClassicBtn.textContent = d.skipClassic;
    if (resetBtn) {
      resetBtn.setAttribute("aria-label", d.resetView);
      resetBtn.title = d.resetView;
    }
    if (creditBtn) {
      creditBtn.setAttribute("aria-label", d.creditBtn);
      creditBtn.title = d.creditBtn;
    }
    if (creditPopover) {
      var h = creditPopover.querySelector(".room-credit-heading");
      var by = creditPopover.querySelector(".room-credit-by");
      var lic = creditPopover.querySelector(".room-credit-lic-lbl");
      if (h) h.textContent = d.creditHeading;
      if (by) by.textContent = d.creditBy;
      if (lic) lic.textContent = d.creditLicense;
      creditPopover.setAttribute("aria-label", d.creditHeading);
    }
    if (hintEl) {
      hintEl.textContent = isFinePointer() ? d.hintDesktop : d.hintTouch;
    }

    for (var i = 0; i < DATA.SECTIONS.length; i++) {
      var title = getSectionTitle(i);
      var sub = (d.sectionSubtitles && d.sectionSubtitles[i]) || "";
      if (dockBtns[i]) {
        var nameSpan = dockBtns[i].querySelector(".room-dock-name");
        if (nameSpan) nameSpan.textContent = title;
        dockBtns[i].setAttribute("aria-label", title + (sub ? " — " + sub : ""));
      }
      if (pinEls[i]) {
        var pTitle = pinEls[i].querySelector(".room-pin-title");
        var pSub = pinEls[i].querySelector(".room-pin-sub");
        var pOpen = pinEls[i].querySelector(".room-pin-open");
        if (pTitle) pTitle.textContent = title;
        if (pSub) pSub.textContent = sub;
        if (pOpen) pOpen.textContent = d.openCta;
        pinEls[i].setAttribute("aria-label", title + (sub ? " — " + sub : ""));
      }
    }
  }

  /* ------------------------------------------------------------
     Build 10 Dock Buttons & 10 Projected 3D Pins
     ------------------------------------------------------------ */
  function buildOverlayControls() {
    if (dockEl && !dockBtns.length) {
      dockEl.innerHTML = "";
      for (var i = 0; i < DATA.SECTIONS.length; i++) {
        (function (idx) {
          var btn = document.createElement("button");
          btn.type = "button";
          btn.className = "room-dock-btn";
          btn.dataset.idx = String(idx);
          btn.innerHTML =
            '<span class="room-dock-idx">' +
            (idx < 9 ? "0" + (idx + 1) : String(idx + 1)) +
            '</span><span class="room-dock-name"></span>';

          btn.addEventListener("mouseenter", function () {
            if (isFinePointer()) setHovered(idx);
          });
          btn.addEventListener("mouseleave", function () {
            if (isFinePointer() && hoveredIdx === idx) setHovered(-1);
          });
          btn.addEventListener("focus", function () {
            var isKeyFocus = true;
            try {
              isKeyFocus = btn.matches(":focus-visible");
            } catch (e) {}
            if (isKeyFocus) setHovered(idx);
          });
          btn.addEventListener("blur", function () {
            if (hoveredIdx === idx) setHovered(-1);
          });
          btn.addEventListener("click", function (ev) {
            dismissHint();
            clearSelection();
            setHovered(-1);
            lastOpenWasKeyboard = ev.detail === 0;
            focusAndOpenSection(idx);
          });

          dockEl.appendChild(btn);
          dockBtns.push(btn);
        })(i);
      }
    }

    if (pinsLayer && !pinEls.length) {
      pinsLayer.innerHTML = "";
      for (var j = 0; j < DATA.SECTIONS.length; j++) {
        (function (idx) {
          var pin = document.createElement("button");
          pin.type = "button";
          pin.className = "room-pin";
          pin.dataset.idx = String(idx);
          var numStr = idx < 9 ? "0" + (idx + 1) : String(idx + 1);
          pin.innerHTML =
            '<span class="room-pin-beacon" aria-hidden="true"></span>' +
            '<span class="room-pin-card">' +
            '<span class="room-pin-idx" aria-hidden="true">' +
            numStr +
            "</span>" +
            '<span class="room-pin-text">' +
            '<span class="room-pin-title"></span>' +
            '<span class="room-pin-sub"></span>' +
            "</span>" +
            '<span class="room-pin-open"></span>' +
            "</span>";

          var lastPinPtrType = "";
          var lastPinPtrTarget = null;
          var lastPinPtrTime = 0;

          pin.addEventListener("pointerenter", function (ev) {
            if (ev.pointerType !== "touch") setHovered(idx);
          });
          pin.addEventListener("pointerleave", function (ev) {
            if (ev.pointerType !== "touch" && hoveredIdx === idx) setHovered(-1);
          });
          pin.addEventListener("pointerdown", function (ev) {
            if (ev.button > 0) return;
            lastPinPtrType = ev.pointerType || "";
            lastPinPtrTarget = ev.target;
            lastPinPtrTime = performance.now();
          });
          pin.addEventListener("pointerup", function (ev) {
            if (ev.button > 0) return;
            ev.stopPropagation();
            lastPinPtrType = ev.pointerType || "";
            lastPinPtrTarget = ev.target;
            lastPinPtrTime = performance.now();
          });
          pin.addEventListener("click", function (ev) {
            ev.stopPropagation();
            dismissHint();
            var isRecentTouch =
              lastPinPtrType === "touch" && performance.now() - lastPinPtrTime < 500;
            if (isRecentTouch) {
              lastOpenWasKeyboard = false;
              handleTouchSectionTap(idx, lastPinPtrTarget || ev.target);
            } else {
              lastOpenWasKeyboard = ev.detail === 0;
              focusAndOpenSection(idx);
            }
          });

          pinsLayer.appendChild(pin);
          pinEls.push(pin);
        })(j);
      }
    }

    syncCopy();
  }

  /* ------------------------------------------------------------
     Hotspot Highlight & Touch 2-Step Selection State
     ------------------------------------------------------------ */
  function updateHighlightVisuals() {
    var activeIdx = selectedHotspotIdx >= 0 ? selectedHotspotIdx : hoveredIdx;

    for (var i = 0; i < pinEls.length; i++) {
      pinEls[i].classList.toggle("is-active", i === hoveredIdx);
      pinEls[i].classList.toggle("is-selected", i === selectedHotspotIdx);
    }
    for (var j = 0; j < dockBtns.length; j++) {
      dockBtns[j].classList.toggle("is-active", j === activeIdx);
    }
    if (canvasWrap) {
      canvasWrap.classList.toggle("is-hovering", hoveredIdx >= 0);
    }

    // Apply subtle emissive highlight to targeted section meshes
    if (sectionMeshes.length && THREE_REF) {
      var dark = isDarkTheme();
      for (var s = 0; s < 10; s++) {
        var list = sectionMeshes[s];
        if (!list) continue;
        var isLit = s === activeIdx;
        for (var m = 0; m < list.length; m++) {
          var mat = list[m].material;
          if (!mat || !mat.emissive) continue;
          if (isLit) {
            mat.emissive.setHex(dark ? 0xffa66b : 0xff9b66);
            mat.emissiveIntensity = dark ? 0.2 : 0.11;
          } else {
            mat.emissive.setHex(0x000000);
            mat.emissiveIntensity = 0;
          }
        }
      }
    }
  }

  function setHovered(idx) {
    if (hoveredIdx === idx) return;
    hoveredIdx = idx;
    updateHighlightVisuals();
  }

  function clearSelection() {
    if (selectedHotspotIdx < 0) return;
    selectedHotspotIdx = -1;
    updateHighlightVisuals();
  }

  function handleTouchSectionTap(idx, targetEl) {
    var tappedOpenCta = !!(targetEl && targetEl.closest && targetEl.closest(".room-pin-open"));
    if (selectedHotspotIdx === idx || tappedOpenCta) {
      selectedHotspotIdx = -1;
      updateHighlightVisuals();
      focusAndOpenSection(idx);
    } else {
      selectedHotspotIdx = idx;
      updateHighlightVisuals();
      glideToSection(idx, null);
    }
  }

  /* ------------------------------------------------------------
     Camera Math & Glides (Zero Wall Clipping)
     ------------------------------------------------------------ */
  function clampCamPosition(vec) {
    var mn = DATA.BOUNDS.safeCamMin;
    var mx = DATA.BOUNDS.safeCamMax;
    vec.x = clamp(vec.x, mn[0], mx[0]);
    vec.y = clamp(vec.y, mn[1], mx[1]);
    vec.z = clamp(vec.z, mn[2], mx[2]);
    return vec;
  }

  function yawPitchFromLook(fromArr, toArr) {
    var dx = toArr[0] - fromArr[0];
    var dy = toArr[1] - fromArr[1];
    var dz = toArr[2] - fromArr[2];
    var dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    var yaw = Math.atan2(-dx, -dz);
    var pitch = Math.asin(clamp(dy / dist, -0.95, 0.95));
    return { yaw: yaw, pitch: pitch };
  }

  function startCameraGlide(toPosArr, toLookArr, durMs, onDone) {
    if (!THREE_REF || !camPos) {
      if (onDone) onDone();
      return;
    }
    var toPos = clampCamPosition(new THREE_REF.Vector3(toPosArr[0], toPosArr[1], toPosArr[2]));
    var yp = yawPitchFromLook([toPos.x, toPos.y, toPos.z], toLookArr);
    var minP = (DATA.CAMERA.pitchMin * Math.PI) / 180;
    var maxP = (DATA.CAMERA.pitchMax * Math.PI) / 180;
    var clampedPitch = clamp(yp.pitch, minP, maxP);

    if (isReduced() || durMs <= 0) {
      camPos.copy(toPos);
      camYaw = targetYaw = yp.yaw;
      camPitch = targetPitch = clampedPitch;
      glide = null;
      if (onDone) onDone();
      return;
    }

    glide = {
      startTime: performance.now(),
      dur: durMs,
      fromPos: camPos.clone(),
      toPos: toPos,
      fromYaw: camYaw,
      toYaw: camYaw + shortestAngleDelta(camYaw, yp.yaw),
      fromPitch: camPitch,
      toPitch: clampedPitch,
      onDone: onDone || null,
    };
  }

  function getOverviewPreset() {
    return window.innerWidth <= 700 && DATA.CAMERA.overviewMobile
      ? DATA.CAMERA.overviewMobile
      : DATA.CAMERA.overview;
  }

  function resetCameraOverview(durMs) {
    clearSelection();
    var ov = getOverviewPreset();
    overviewYaw = yawPitchFromLook(ov.pos, ov.lookAt).yaw;
    targetFov = window.innerWidth <= 700 ? DATA.CAMERA.fovMobile : DATA.CAMERA.fovDesktop;
    startCameraGlide(ov.pos, ov.lookAt, typeof durMs === "number" ? durMs : 520, null);
  }

  function glideToSection(idx, onDone) {
    var sec = DATA.SECTIONS[idx];
    if (!sec) {
      if (onDone) onDone();
      return;
    }
    startCameraGlide(sec.camPos, sec.lookAt, 380, onDone);
  }

  function projectAnchorToScreen(idx) {
    var sec = DATA.SECTIONS[idx];
    if (!sec || !camera || !THREE_REF) {
      return { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    }
    tmpVec3.set(sec.anchor[0], sec.anchor[1], sec.anchor[2]);
    tmpVec3.project(camera);
    return {
      x: (tmpVec3.x * 0.5 + 0.5) * window.innerWidth,
      y: (-tmpVec3.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  function focusAndOpenSection(idx) {
    if (pageOpen) return;
    clearTimeout(closeTimer);
    closeTimer = null;
    lastOpenedIdx = idx;
    var openNow = function () {
      var origin = projectAnchorToScreen(idx);
      if (typeof window.__zkOpenPageFromRoom === "function") {
        window.__zkOpenPageFromRoom(idx, origin);
      }
    };
    if (!sceneReady || isReduced()) {
      openNow();
    } else {
      glideToSection(idx, openNow);
    }
  }

  /* ------------------------------------------------------------
     Procedural Anime Day / Night Landscape & Atmosphere Textures
     ------------------------------------------------------------ */
  function createDaySkyTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    var ctx = c.getContext("2d");

    // Rich Makoto-Shinkai afternoon sky gradient
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#246bce");
    g.addColorStop(0.28, "#4c9ae8");
    g.addColorStop(0.58, "#9fd3fb");
    g.addColorStop(0.8, "#e3f2ff");
    g.addColorStop(1, "#ffebd0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Warm golden afternoon sun bloom + diagonal atmospheric light wash
    var sg = ctx.createRadialGradient(710, 148, 8, 710, 148, 280);
    sg.addColorStop(0, "rgba(255, 254, 240, 0.98)");
    sg.addColorStop(0.18, "rgba(255, 244, 206, 0.68)");
    sg.addColorStop(0.48, "rgba(255, 228, 178, 0.22)");
    sg.addColorStop(1, "rgba(255, 224, 170, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 1024, 512);

    // Painterly feathered billowing cumulus clouds (radial softness, zero hard oval seams)
    function drawCloudPuff(x, y, rx, ry, innerCol, outerCol) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      var cg = ctx.createRadialGradient(0, -rx * 0.14, rx * 0.08, 0, 0, rx);
      cg.addColorStop(0, innerCol);
      cg.addColorStop(0.58, innerCol);
      cg.addColorStop(1, outerCol);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function cloudBank(cx, cy, sc) {
      var puffs = [
        [-84, 16, 56, 32],
        [-42, -6, 66, 44],
        [14, -22, 74, 50],
        [70, -4, 62, 40],
        [108, 16, 48, 28],
        [12, 22, 118, 34],
      ];
      // Soft cool-blue underbelly shadow
      for (var i = 0; i < puffs.length; i++) {
        drawCloudPuff(
          cx + puffs[i][0] * sc,
          cy + (puffs[i][1] + 13) * sc,
          puffs[i][2] * sc,
          puffs[i][3] * sc,
          "rgba(155, 191, 232, 0.52)",
          "rgba(155, 191, 232, 0)"
        );
      }
      // Crisp sunlit cream-white crown
      for (var j = 0; j < puffs.length; j++) {
        drawCloudPuff(
          cx + puffs[j][0] * sc,
          cy + puffs[j][1] * sc,
          puffs[j][2] * sc * 0.96,
          puffs[j][3] * sc * 0.92,
          "rgba(255, 253, 248, 0.88)",
          "rgba(255, 252, 245, 0)"
        );
      }
    }

    cloudBank(250, 212, 1.3);
    cloudBank(780, 235, 1.15);
    cloudBank(525, 282, 0.98);
    cloudBank(96, 280, 0.88);

    // Distant majestic snow-capped Mt. Fuji silhouette
    ctx.save();
    var fujiG = ctx.createLinearGradient(0, 245, 0, 415);
    fujiG.addColorStop(0, "rgba(138, 168, 212, 0.85)");
    fujiG.addColorStop(0.55, "rgba(128, 162, 208, 0.72)");
    fujiG.addColorStop(1, "rgba(176, 204, 232, 0.45)");
    ctx.fillStyle = fujiG;
    ctx.beginPath();
    ctx.moveTo(290, 420);
    ctx.quadraticCurveTo(435, 348, 494, 260);
    ctx.lineTo(540, 260);
    ctx.quadraticCurveTo(598, 348, 748, 420);
    ctx.closePath();
    ctx.fill();

    // Sunlit snow cap on Fuji
    ctx.fillStyle = "rgba(255, 252, 248, 0.88)";
    ctx.beginPath();
    ctx.moveTo(494, 260);
    ctx.lineTo(540, 260);
    ctx.lineTo(568, 298);
    ctx.lineTo(546, 290);
    ctx.lineTo(532, 304);
    ctx.lineTo(516, 288);
    ctx.lineTo(498, 302);
    ctx.lineTo(484, 291);
    ctx.lineTo(466, 298);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Misty blue-lavender distant ridge
    var rg = ctx.createLinearGradient(0, 325, 0, 460);
    rg.addColorStop(0, "rgba(104, 142, 188, 0.68)");
    rg.addColorStop(1, "rgba(136, 174, 206, 0.88)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 378);
    ctx.quadraticCurveTo(170, 330, 345, 376);
    ctx.quadraticCurveTo(545, 342, 740, 366);
    ctx.quadraticCurveTo(890, 326, 1024, 366);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Mid-distance lush sunlit green hills
    var hg = ctx.createLinearGradient(0, 370, 0, 512);
    hg.addColorStop(0, "#689a7e");
    hg.addColorStop(0.55, "#4b7b62");
    hg.addColorStop(1, "#335745");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 418);
    ctx.quadraticCurveTo(230, 382, 460, 414);
    ctx.quadraticCurveTo(710, 376, 1024, 410);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Soft feathered foreground garden foliage & warm sunlit leaves
    for (var t = 0; t < 26; t++) {
      var tx = t * 42 + ((t * 17) % 24);
      var ty = 458 + ((t * 13) % 28);
      var tr = 28 + ((t * 11) % 22);
      drawCloudPuff(tx, ty, tr, tr * 0.85, "rgba(44, 80, 58, 0.92)", "rgba(44, 80, 58, 0)");
    }

    // Delicate sakura blossom branch peeking into upper-left exterior corner
    ctx.strokeStyle = "rgba(86, 54, 48, 0.65)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(160, 0);
    ctx.quadraticCurveTo(220, 72, 315, 112);
    ctx.stroke();
    var blossoms = [
      [212, 54, 24],
      [246, 76, 28],
      [278, 92, 24],
      [310, 106, 22],
      [288, 68, 18],
      [226, 92, 19],
    ];
    for (var b = 0; b < blossoms.length; b++) {
      drawCloudPuff(
        blossoms[b][0],
        blossoms[b][1],
        blossoms[b][2],
        blossoms[b][2] * 0.8,
        "rgba(255, 212, 224, 0.84)",
        "rgba(255, 212, 224, 0)"
      );
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createNightSkyTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    var ctx = c.getContext("2d");

    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#040816");
    g.addColorStop(0.42, "#0b1430");
    g.addColorStop(0.75, "#15234d");
    g.addColorStop(1, "#212b54");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle diagonal Milky Way nebula veil
    ctx.save();
    ctx.translate(420, 175);
    ctx.rotate(-0.34);
    var mw = ctx.createRadialGradient(0, 0, 12, 0, 0, 320);
    mw.addColorStop(0, "rgba(130, 168, 240, 0.14)");
    mw.addColorStop(0.55, "rgba(92, 124, 204, 0.06)");
    mw.addColorStop(1, "rgba(60, 88, 160, 0)");
    ctx.scale(1.6, 0.45);
    ctx.fillStyle = mw;
    ctx.beginPath();
    ctx.arc(0, 0, 320, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Soft moon halo + crisp luminous crescent moon framed inside the South window pane
    var moonX = 468;
    var moonY = 152;
    var mg = ctx.createRadialGradient(moonX, moonY, 4, moonX, moonY, 150);
    mg.addColorStop(0, "rgba(240, 248, 255, 0.56)");
    mg.addColorStop(0.24, "rgba(154, 192, 255, 0.22)");
    mg.addColorStop(0.55, "rgba(104, 148, 232, 0.06)");
    mg.addColorStop(1, "rgba(100, 142, 230, 0)");
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = "#f7fbff";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0a132e";
    ctx.beginPath();
    ctx.arc(moonX + 7, moonY - 4, 13, 0, Math.PI * 2);
    ctx.fill();

    // Delicate pinpoint anime starfield with subtle cross-glints on hero stars
    for (var i = 0; i < 240; i++) {
      var sx = ((i * 137 + 41) % 1004) + 10;
      var sy = ((i * 79 + 23) % 325) + 10;
      if (Math.hypot(sx - moonX, sy - moonY) < 28) continue;
      var sr = i % 23 === 0 ? 1.25 : i % 5 === 0 ? 0.85 : 0.55;
      var sa = i % 5 === 0 ? 0.9 : 0.48;
      ctx.fillStyle =
        i % 7 === 0 ? "rgba(255, 232, 194, " + sa + ")" : "rgba(222, 238, 255, " + sa + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
      if (i % 37 === 0) {
        ctx.fillStyle = "rgba(232, 244, 255, 0.5)";
        ctx.fillRect(sx - 3.5, sy - 0.35, 7, 0.7);
        ctx.fillRect(sx - 0.35, sy - 3.5, 0.7, 7);
      }
    }

    // Night Mt. Fuji & mountain silhouettes
    ctx.fillStyle = "#111a39";
    ctx.beginPath();
    ctx.moveTo(290, 420);
    ctx.quadraticCurveTo(435, 348, 494, 260);
    ctx.lineTo(540, 260);
    ctx.quadraticCurveTo(598, 348, 748, 420);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#0e1630";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 384);
    ctx.quadraticCurveTo(170, 334, 345, 378);
    ctx.quadraticCurveTo(545, 346, 740, 368);
    ctx.quadraticCurveTo(890, 330, 1024, 368);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#080e20";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 422);
    ctx.quadraticCurveTo(230, 386, 460, 418);
    ctx.quadraticCurveTo(710, 380, 1024, 414);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Warm distant Japanese town window lights twinkling along the foothills
    for (var l = 0; l < 56; l++) {
      var lx = ((l * 97 + 19) % 980) + 22;
      var ly = 398 + ((l * 31) % 44);
      ctx.fillStyle = l % 3 === 0 ? "rgba(255, 214, 134, 0.88)" : "rgba(255, 174, 98, 0.62)";
      ctx.fillRect(lx, ly, 2.4, 1.8);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createContactShadowTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 10, 64, 64, 62);
    g.addColorStop(0, "rgba(26, 17, 11, 0.82)");
    g.addColorStop(0.45, "rgba(28, 19, 12, 0.44)");
    g.addColorStop(0.78, "rgba(28, 19, 12, 0.12)");
    g.addColorStop(1, "rgba(28, 19, 12, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function createSunbeamTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext("2d");
    // Vertical fade from window top down into tatami
    var vg = ctx.createLinearGradient(0, 0, 0, 256);
    vg.addColorStop(0, "rgba(255, 241, 204, 0.0)");
    vg.addColorStop(0.14, "rgba(255, 238, 194, 0.65)");
    vg.addColorStop(0.62, "rgba(255, 228, 176, 0.28)");
    vg.addColorStop(1, "rgba(255, 220, 162, 0.0)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle soft streaks mimicking window panes
    ctx.globalCompositeOperation = "destination-in";
    var hg = ctx.createLinearGradient(0, 0, 256, 0);
    hg.addColorStop(0, "rgba(255,255,255,0)");
    hg.addColorStop(0.16, "rgba(255,255,255,0.85)");
    hg.addColorStop(0.46, "rgba(255,255,255,0.55)");
    hg.addColorStop(0.52, "rgba(255,255,255,0.92)");
    hg.addColorStop(0.84, "rgba(255,255,255,0.8)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, 256, 256);

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createSunPatchTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext("2d");
    var rg = ctx.createRadialGradient(128, 128, 14, 128, 128, 120);
    rg.addColorStop(0, "rgba(255, 236, 186, 0.92)");
    rg.addColorStop(0.55, "rgba(255, 224, 166, 0.45)");
    rg.addColorStop(1, "rgba(255, 214, 150, 0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 256, 256);

    // Subtle warm window-mullion shadow cross inside the sunlit floor patch
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.fillRect(120, 0, 14, 256);
    ctx.fillRect(0, 122, 256, 12);

    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createWarmHaloTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = c.height = 128;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    g.addColorStop(0, "rgba(255, 236, 186, 0.95)");
    g.addColorStop(0.28, "rgba(255, 194, 108, 0.52)");
    g.addColorStop(0.62, "rgba(255, 152, 68, 0.16)");
    g.addColorStop(1, "rgba(255, 130, 48, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createRoomEnvTexture(THREE, rendererRef) {
    if (!THREE.PMREMGenerator) return null;
    try {
      var envScene = new THREE.Scene();
      var g = new THREE.SphereGeometry(8, 16, 12);
      var c = document.createElement("canvas");
      c.width = 256;
      c.height = 128;
      var ctx = c.getContext("2d");
      var grad = ctx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, "#fff2dc");
      grad.addColorStop(0.45, "#e6d8c3");
      grad.addColorStop(0.65, "#9c876c");
      grad.addColorStop(1, "#5c4a39");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 128);
      // Bright window bounce patch
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(92, 34, 68, 42);
      var tex = new THREE.CanvasTexture(c);
      tex.encoding = THREE.sRGBEncoding;
      var m = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide });
      envScene.add(new THREE.Mesh(g, m));
      var pmrem = new THREE.PMREMGenerator(rendererRef);
      var rt = pmrem.fromScene(envScene, 0.04);
      pmrem.dispose();
      g.dispose();
      m.dispose();
      tex.dispose();
      return rt.texture;
    } catch (e) {
      return null;
    }
  }

  function createSoftDotTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = c.height = 64;
    var ctx = c.getContext("2d");
    var g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,0.6)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    var tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  /* ------------------------------------------------------------
     Apply Day <-> Night Lighting Mix (0 = Day, 1 = Night)
     ------------------------------------------------------------ */
  function applyLightingMix(m) {
    if (!scene || !renderer) return;
    var day = DATA.LIGHTING.day;
    var night = DATA.LIGHTING.night;

    cTmpBg.copy(cDayBg).lerp(cNightBg, m);
    scene.background = cTmpBg;
    renderer.toneMappingExposure = lerp(day.exposure, night.exposure, m);

    var envInt = lerp(day.envIntensity, night.envIntensity, m);
    for (var em = 0; em < envControlledMats.length; em++) {
      envControlledMats[em].envMapIntensity = envInt;
    }

    if (sunLight) {
      sunLight.color.copy(cDaySun).lerp(cNightSun, m);
      sunLight.intensity = lerp(day.sunIntensity, night.sunIntensity, m);
    }
    if (hemiLight) {
      hemiLight.color.copy(cDayHemiSky).lerp(cNightHemiSky, m);
      hemiLight.groundColor.copy(cDayHemiGnd).lerp(cNightHemiGnd, m);
      hemiLight.intensity = lerp(day.hemiIntensity, night.hemiIntensity, m);
    }
    if (ambientLight) {
      ambientLight.color.copy(cDayAmb).lerp(cNightAmb, m);
      ambientLight.intensity = lerp(day.ambientIntensity, night.ambientIntensity, m);
    }
    if (lampLight) {
      lampLight.color.copy(cDayLamp).lerp(cNightLamp, m);
      lampLight.intensity = lerp(day.lampIntensity, night.lampIntensity, m);
    }
    if (moonBounceLight) {
      moonBounceLight.color.copy(cDayMoon).lerp(cNightMoon, m);
      moonBounceLight.intensity = lerp(day.moonBounceIntensity, night.moonBounceIntensity, m);
    }
    if (lanternGlowMat) {
      lanternGlowMat.opacity = lerp(day.lanternOpacity, night.lanternOpacity, m);
    }
    if (lanternHaloMat) {
      lanternHaloMat.opacity = lerp(day.lanternHaloOpacity, night.lanternHaloOpacity, m);
    }
    if (sunbeamMats.length) {
      var sbOp = lerp(day.sunbeamOpacity, night.sunbeamOpacity, m);
      for (var sb = 0; sb < sunbeamMats.length; sb++) {
        sunbeamMats[sb].opacity = sbOp * (sb === 0 ? 1 : 0.72);
      }
    }
    if (sunPatchMat) {
      sunPatchMat.opacity = lerp(day.sunPatchOpacity, night.sunPatchOpacity, m);
    }
    if (contactShadowMeshes.length) {
      var csBase = lerp(day.contactShadowOpacity, night.contactShadowOpacity, m);
      for (var cs = 0; cs < contactShadowMeshes.length; cs++) {
        var mesh = contactShadowMeshes[cs];
        mesh.material.opacity = csBase * (mesh.userData.strength || 1);
      }
    }
    if (accentMusicLight) {
      accentMusicLight.color.copy(cDayMus).lerp(cNightMus, m);
      accentMusicLight.intensity = lerp(day.accentMusicIntensity, night.accentMusicIntensity, m);
    }
    if (accentTableLight) {
      accentTableLight.color.copy(cDayTbl).lerp(cNightTbl, m);
      accentTableLight.intensity = lerp(day.accentTableIntensity, night.accentTableIntensity, m);
    }
    if (nightSkyMat) {
      nightSkyMat.opacity = clamp(m, 0, 1);
    }
    if (glassMaterial) {
      glassMaterial.color.copy(cDayGlass).lerp(cNightGlass, m);
      glassMaterial.opacity = lerp(day.glassOpacity, night.glassOpacity, m);
      glassMaterial.envMapIntensity = lerp(0.85, 0.35, m);
    }
    if (dustMat) {
      dustMat.color.copy(cDayDust).lerp(cNightDust, m);
      dustMat.opacity = lerp(day.dustOpacity, night.dustOpacity, m);
    }
  }

  function triggerThemeTransition() {
    var nextTarget = isDarkTheme() ? 1 : 0;
    themeStart = themeMix;
    themeTarget = nextTarget;
    if (isReduced() || currentMode !== "room") {
      themeMix = nextTarget;
      themeAnimDur = 0;
      applyLightingMix(themeMix);
    } else {
      themeAnimStart = performance.now();
      themeAnimDur = 600;
    }
    updateHighlightVisuals();
  }

  /* ------------------------------------------------------------
     Three.js Scene Initialization & GLB Load
     ------------------------------------------------------------ */
  function waitForThreeAndLoader(timeoutMs, cb) {
    var start = performance.now();
    (function poll() {
      if (window.THREE && window.THREE.WebGLRenderer && window.THREE.GLTFLoader) {
        cb(window.THREE);
        return;
      }
      if (performance.now() - start > timeoutMs) {
        cb(null);
        return;
      }
      setTimeout(poll, 50);
    })();
  }

  function degradeToClassicWithToast(customMsg) {
    hideLoader();
    setHomeMode("classic", false);
    showToast(customMsg || getDict().fallbackToast, customMsg ? 6500 : 4500);
  }

  function initThreeRoom() {
    if (initStarted) return;
    if (isFileProtocol()) {
      degradeToClassicWithToast(getDict().fileProtocolToast);
      return;
    }
    initStarted = true;
    showLoader();
    setProgress(5);

    waitForThreeAndLoader(9000, function (THREE) {
      if (!THREE) {
        initStarted = false;
        if (window.console && console.warn) {
          console.warn("[room] Three.js / GLTFLoader unavailable");
        }
        if (currentMode === "room") degradeToClassicWithToast();
        return;
      }
      THREE_REF = THREE;
      tmpVec3 = new THREE.Vector3();

      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        });
      } catch (e) {
        initStarted = false;
        if (window.console && console.warn) {
          console.warn("[room] WebGLRenderer init failed", e);
        }
        if (currentMode === "room") degradeToClassicWithToast();
        return;
      }

      var isMob = window.innerWidth <= 700;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.75 : 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputEncoding = THREE.sRGBEncoding;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = !isMob;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMappingExposure = isDarkTheme()
        ? DATA.LIGHTING.night.exposure
        : DATA.LIGHTING.day.exposure;

      canvasWrap.innerHTML = "";
      canvasWrap.appendChild(renderer.domElement);

      // Context loss recovery with bounded fallback to Classic
      renderer.domElement.addEventListener(
        "webglcontextlost",
        function (ev) {
          ev.preventDefault();
          contextLost = true;
          stopLoop();
          clearTimeout(contextLostTimer);
          contextLostTimer = setTimeout(function () {
            if (contextLost && currentMode === "room" && !pageOpen && !document.hidden) {
              degradeToClassicWithToast();
            }
          }, 1500);
        },
        false
      );
      renderer.domElement.addEventListener(
        "webglcontextrestored",
        function () {
          clearTimeout(contextLostTimer);
          contextLostTimer = null;
          contextLost = false;
          syncLoop();
        },
        false
      );

      scene = new THREE.Scene();
      var envTex = createRoomEnvTexture(THREE, renderer);
      if (envTex) scene.environment = envTex;

      var aspect = window.innerWidth / Math.max(1, window.innerHeight);
      camFov = targetFov = isMob ? DATA.CAMERA.fovMobile : DATA.CAMERA.fovDesktop;
      camera = new THREE.PerspectiveCamera(camFov, aspect, 0.08, 45);
      camera.rotation.order = "YXZ";

      var ov = getOverviewPreset();
      camPos = new THREE.Vector3(ov.pos[0], ov.pos[1], ov.pos[2]);
      clampCamPosition(camPos);
      var ovYP = yawPitchFromLook(ov.pos, ov.lookAt);
      overviewYaw = ovYP.yaw;
      camYaw = targetYaw = ovYP.yaw;
      camPitch = targetPitch = ovYP.pitch;
      camera.position.copy(camPos);
      camera.rotation.set(camPitch, camYaw, 0, "YXZ");

      raycaster = new THREE.Raycaster();

      // Reusable theme colors
      var day = DATA.LIGHTING.day;
      var night = DATA.LIGHTING.night;
      cDayBg = new THREE.Color(day.bg);
      cNightBg = new THREE.Color(night.bg);
      cTmpBg = new THREE.Color();
      cDaySun = new THREE.Color(day.sunColor);
      cNightSun = new THREE.Color(night.sunColor);
      cDayHemiSky = new THREE.Color(day.hemiSky);
      cNightHemiSky = new THREE.Color(night.hemiSky);
      cDayHemiGnd = new THREE.Color(day.hemiGround);
      cNightHemiGnd = new THREE.Color(night.hemiGround);
      cDayAmb = new THREE.Color(day.ambientColor);
      cNightAmb = new THREE.Color(night.ambientColor);
      cDayLamp = new THREE.Color(day.lampColor);
      cNightLamp = new THREE.Color(night.lampColor);
      cDayMoon = new THREE.Color(day.moonBounceColor);
      cNightMoon = new THREE.Color(night.moonBounceColor);
      cDayMus = new THREE.Color(day.accentMusicColor);
      cNightMus = new THREE.Color(night.accentMusicColor);
      cDayTbl = new THREE.Color(day.accentTableColor);
      cNightTbl = new THREE.Color(night.accentTableColor);
      cDayGlass = new THREE.Color(day.glassColor);
      cNightGlass = new THREE.Color(night.glassColor);
      cDayDust = new THREE.Color(day.dustColor);
      cNightDust = new THREE.Color(night.dustColor);

      // Lights
      hemiLight = new THREE.HemisphereLight(day.hemiSky, day.hemiGround, day.hemiIntensity);
      scene.add(hemiLight);

      ambientLight = new THREE.AmbientLight(day.ambientColor, day.ambientIntensity);
      scene.add(ambientLight);

      sunLight = new THREE.DirectionalLight(day.sunColor, day.sunIntensity);
      sunLight.position.set(1.55, 2.35, 4.15);
      sunLight.target.position.set(0.05, 0.3, -0.35);
      if (!isMob) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(2048, 2048);
        sunLight.shadow.camera.left = -2.6;
        sunLight.shadow.camera.right = 2.6;
        sunLight.shadow.camera.top = 2.2;
        sunLight.shadow.camera.bottom = -2.2;
        sunLight.shadow.camera.near = 0.6;
        sunLight.shadow.camera.far = 9.0;
        sunLight.shadow.bias = -0.0004;
        sunLight.shadow.normalBias = 0.015;
        sunLight.shadow.radius = 2.5;
      }
      scene.add(sunLight);
      scene.add(sunLight.target);

      var lp = DATA.PROPS.ceilingLampPos;
      lampLight = new THREE.PointLight(day.lampColor, day.lampIntensity, 5.2, 2.0);
      lampLight.position.set(lp[0], lp[1] - 0.18, lp[2]);
      if (!isMob) {
        lampLight.castShadow = true;
        lampLight.shadow.mapSize.set(512, 512);
        lampLight.shadow.bias = -0.001;
        lampLight.shadow.normalBias = 0.02;
      }
      scene.add(lampLight);

      // Cool indigo moonlight bounce entering through the South window at night
      moonBounceLight = new THREE.PointLight(
        day.moonBounceColor,
        day.moonBounceIntensity,
        3.8,
        1.8
      );
      moonBounceLight.position.set(1.06, 1.22, 1.72);
      scene.add(moonBounceLight);

      // Warm glowing paper-lantern core inside the visible wooden lattice of Cube.046
      var lanternGeo = new THREE.BoxGeometry(0.24, 0.22, 0.36);
      lanternGlowMat = new THREE.MeshBasicMaterial({
        color: 0xffdfa0,
        transparent: true,
        opacity: isDarkTheme() ? night.lanternOpacity : day.lanternOpacity,
        depthWrite: false,
      });
      var lanternCore = new THREE.Mesh(lanternGeo, lanternGlowMat);
      lanternCore.position.set(lp[0], lp[1], lp[2]);
      scene.add(lanternCore);

      // Soft warm golden bloom halo around ceiling lantern in Night mode
      lanternHaloMat = new THREE.SpriteMaterial({
        map: createWarmHaloTexture(THREE),
        color: 0xffc26e,
        transparent: true,
        opacity: isDarkTheme() ? night.lanternHaloOpacity : day.lanternHaloOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      var lanternHalo = new THREE.Sprite(lanternHaloMat);
      lanternHalo.position.set(lp[0], lp[1] - 0.04, lp[2]);
      lanternHalo.scale.set(1.15, 0.85, 1);
      scene.add(lanternHalo);

      accentMusicLight = new THREE.PointLight(
        day.accentMusicColor,
        day.accentMusicIntensity,
        2.2,
        1.9
      );
      accentMusicLight.position.set(-0.78, 1.04, -1.05);
      scene.add(accentMusicLight);

      accentTableLight = new THREE.PointLight(
        day.accentTableColor,
        day.accentTableIntensity,
        2.4,
        1.9
      );
      accentTableLight.position.set(0.55, 0.72, -0.18);
      scene.add(accentTableLight);

      // Grounding soft procedural floor contact shadows (desktop + mobile)
      contactShadowMeshes = [];
      var contactTex = createContactShadowTexture(THREE);
      var contactSpecs = DATA.PROPS.contactShadows || [];
      for (var csi = 0; csi < contactSpecs.length; csi++) {
        var spec = contactSpecs[csi];
        var csGeo = new THREE.PlaneGeometry(spec.size[0], spec.size[1]);
        var csMat = new THREE.MeshBasicMaterial({
          map: contactTex,
          transparent: true,
          opacity: day.contactShadowOpacity * (spec.strength || 1),
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
        });
        var csMesh = new THREE.Mesh(csGeo, csMat);
        csMesh.rotation.x = -Math.PI / 2;
        csMesh.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
        csMesh.userData.strength = spec.strength || 1;
        csMesh.renderOrder = 1;
        scene.add(csMesh);
        contactShadowMeshes.push(csMesh);
      }

      // Daytime volumetric afternoon sunbeam shafts streaming from Glass-windows
      sunbeamMats = [];
      var beamTex = createSunbeamTexture(THREE);
      function addSunbeam(startArr, endArr, width, tiltRad) {
        var sV = new THREE.Vector3(startArr[0], startArr[1], startArr[2]);
        var eV = new THREE.Vector3(endArr[0], endArr[1], endArr[2]);
        var len = sV.distanceTo(eV);
        var mid = sV.clone().add(eV).multiplyScalar(0.5);
        var up = sV.clone().sub(eV).normalize();
        var toCam = new THREE.Vector3(ov.pos[0], ov.pos[1], ov.pos[2]).sub(mid).normalize();
        var right = new THREE.Vector3().crossVectors(up, toCam).normalize();
        var forward = new THREE.Vector3().crossVectors(right, up).normalize();
        var mat = new THREE.MeshBasicMaterial({
          map: beamTex,
          transparent: true,
          opacity: day.sunbeamOpacity,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
        });
        var mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
        mesh.position.copy(mid);
        var basis = new THREE.Matrix4().makeBasis(right, up, forward);
        mesh.quaternion.setFromRotationMatrix(basis);
        if (tiltRad) mesh.rotateY(tiltRad);
        mesh.renderOrder = 3;
        scene.add(mesh);
        sunbeamMats.push(mat);
      }
      addSunbeam([1.02, 1.62, 1.94], [0.46, 0.12, 0.28], 1.18, 0);
      addSunbeam([1.28, 1.54, 1.94], [0.74, 0.1, 0.36], 0.92, 0.36);

      // Warm sunlit floor bounce patch with subtle window-mullion grid
      sunPatchMat = new THREE.MeshBasicMaterial({
        map: createSunPatchTexture(THREE),
        transparent: true,
        opacity: day.sunPatchOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      var sunPatchMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.48), sunPatchMat);
      sunPatchMesh.rotation.x = -Math.PI / 2;
      sunPatchMesh.rotation.z = 0.24;
      sunPatchMesh.position.set(0.66, 0.004, 0.82);
      sunPatchMesh.renderOrder = 2;
      scene.add(sunPatchMesh);

      // Exterior Anime Landscape Backdrop visible through Glass-windows (south wall Z = +2.00)
      var skyGeo = new THREE.PlaneGeometry(10.5, 5.4);
      daySkyMat = new THREE.MeshBasicMaterial({
        map: createDaySkyTexture(THREE),
        depthWrite: false,
      });
      var daySkyMesh = new THREE.Mesh(skyGeo, daySkyMat);
      daySkyMesh.position.set(1.1, 1.2, 2.86);
      daySkyMesh.rotation.y = Math.PI;
      scene.add(daySkyMesh);

      nightSkyMat = new THREE.MeshBasicMaterial({
        map: createNightSkyTexture(THREE),
        transparent: true,
        opacity: themeMix,
        depthWrite: false,
      });
      var nightSkyMesh = new THREE.Mesh(skyGeo, nightSkyMat);
      nightSkyMesh.position.set(1.1, 1.2, 2.82);
      nightSkyMesh.rotation.y = Math.PI;
      scene.add(nightSkyMesh);

      // Ambient particles (sunlit dust motes + rising teapot steam)
      var dotTex = createSoftDotTexture(THREE);
      var dustCount = 42;
      var dustPositions = new Float32Array(dustCount * 3);
      dustBasePos = new Float32Array(dustCount * 3);
      for (var d = 0; d < dustCount; d++) {
        var dx = -0.3 + (((d * 37) % 100) / 100) * 2.5;
        var dy = 0.32 + (((d * 53) % 100) / 100) * 1.58;
        var dz = -0.35 + (((d * 29) % 100) / 100) * 2.15;
        dustPositions[d * 3] = dustBasePos[d * 3] = dx;
        dustPositions[d * 3 + 1] = dustBasePos[d * 3 + 1] = dy;
        dustPositions[d * 3 + 2] = dustBasePos[d * 3 + 2] = dz;
      }
      var dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
      dustMat = new THREE.PointsMaterial({
        map: dotTex,
        color: day.dustColor,
        size: 0.024,
        transparent: true,
        opacity: day.dustOpacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      dustPoints = new THREE.Points(dustGeo, dustMat);
      dustPoints.visible = !isReduced();
      scene.add(dustPoints);

      // Teapot steam sprites
      steamSprites = [];
      var tp = DATA.PROPS.teapotPos;
      for (var st = 0; st < 10; st++) {
        var sm = new THREE.SpriteMaterial({
          map: dotTex,
          color: 0xffffff,
          transparent: true,
          opacity: 0.14,
          depthWrite: false,
        });
        var sp = new THREE.Sprite(sm);
        var phase = st / 10;
        sp.position.set(tp[0], tp[1] + phase * 0.28, tp[2]);
        sp.scale.setScalar(0.05 + phase * 0.07);
        sp.userData.phase = phase;
        sp.userData.drift = ((st % 3) - 1) * 0.014;
        sp.visible = !isReduced();
        scene.add(sp);
        steamSprites.push(sp);
      }

      applyLightingMix(themeMix);

      // Load optimized GLB
      var loader = new THREE.GLTFLoader();
      loader.load(
        DATA.GLB_URL,
        function (gltf) {
          var model = gltf.scene;
          scene.add(model);
          model.updateMatrixWorld(true);

          sectionMeshes = [];
          for (var k = 0; k < 10; k++) sectionMeshes.push([]);
          interactiveMeshes = [];
          envControlledMats = [];

          var maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
          function enhanceMatTextures(mat) {
            if (!mat) return;
            var slots = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap"];
            for (var si = 0; si < slots.length; si++) {
              var tx = mat[slots[si]];
              if (tx && tx.isTexture) {
                tx.anisotropy = maxAniso;
                tx.needsUpdate = true;
              }
            }
          }

          var fanMesh = null;
          var fanHubMesh = null;
          var fanFrontMesh = null;
          var fanBackMesh = null;
          var hideMats = DATA.PROPS.hideMatNames || [];

          model.traverse(function (obj) {
            if (!obj.isMesh) return;
            var matName = (obj.material && obj.material.name) || "";

            // Hide stray off-stage props floating outside the tatami floor cutaway
            if (hideMats.indexOf(matName) !== -1) {
              obj.visible = false;
              return;
            }

            var secIdx = DATA.matchSectionIndex(obj.name, matName);
            var isRoomShell = matName === "Room" || matName === "Glass-windows";

            if (!isMob) {
              obj.receiveShadow = matName !== "Glass-windows";
              obj.castShadow = !isRoomShell;
            }

            // Upgrade Glass-windows so Day/Night landscape shines cleanly through
            if (matName === DATA.PROPS.glassMatName) {
              var gMat = obj.material.clone();
              gMat.transparent = true;
              gMat.depthWrite = false;
              gMat.opacity = isDarkTheme()
                ? DATA.LIGHTING.night.glassOpacity
                : DATA.LIGHTING.day.glassOpacity;
              gMat.roughness = 0.08;
              gMat.metalness = 0.08;
              gMat.envMapIntensity = 0.85;
              gMat.side = THREE.DoubleSide;
              obj.material = gMat;
              glassMaterial = gMat;
            }

            if (secIdx >= 0 && secIdx < 10) {
              if (matName !== DATA.PROPS.glassMatName && obj.material && obj.material.clone) {
                obj.material = obj.material.clone();
              }
              obj.userData.roomSectionIdx = secIdx;
              interactiveMeshes.push(obj);
              sectionMeshes[secIdx].push(obj);
            }

            if (obj.material) {
              enhanceMatTextures(obj.material);
              if (
                matName !== DATA.PROPS.glassMatName &&
                typeof obj.material.envMapIntensity === "number" &&
                envControlledMats.indexOf(obj.material) === -1
              ) {
                envControlledMats.push(obj.material);
              }
            }

            if (DATA.PROPS.fanRotorPattern && DATA.PROPS.fanRotorPattern.test(obj.name)) {
              fanMesh = obj;
            } else if (DATA.PROPS.fanHubPattern && DATA.PROPS.fanHubPattern.test(obj.name)) {
              fanHubMesh = obj;
            } else if (DATA.PROPS.fanFrontPattern && DATA.PROPS.fanFrontPattern.test(obj.name)) {
              fanFrontMesh = obj;
            } else if (DATA.PROPS.fanBackPattern && DATA.PROPS.fanBackPattern.test(obj.name)) {
              fanBackMesh = obj;
            }
          });

          // Pivot fan blades on exact motor hub (Cylinder007_Fan_0) so blades never clip the wire cage
          if (fanMesh) {
            var hubSource = fanHubMesh || fanMesh;
            var hubCenter = new THREE.Box3()
              .setFromObject(hubSource)
              .getCenter(new THREE.Vector3());
            fanPivot = new THREE.Group();
            fanPivot.position.copy(hubCenter);
            scene.add(fanPivot);
            fanPivot.attach(fanMesh);
            if (fanFrontMesh && fanBackMesh) {
              var fCtr = new THREE.Box3()
                .setFromObject(fanFrontMesh)
                .getCenter(new THREE.Vector3());
              var bCtr = new THREE.Box3().setFromObject(fanBackMesh).getCenter(new THREE.Vector3());
              fanAxisVec = fCtr.sub(bCtr).normalize();
            } else {
              var fa = DATA.PROPS.fanAxis;
              fanAxisVec = new THREE.Vector3(fa[0], fa[1], fa[2]).normalize();
            }
          }

          applyLightingMix(themeMix);
          setProgress(100);
          sceneReady = true;
          hideLoader();

          // Render initial crisp frame immediately
          renderOneFrame(performance.now(), 0.016);
          syncLoop();

          // Fade hint automatically after 8s
          setTimeout(dismissHint, 8000);
        },
        function (xhr) {
          if (xhr && xhr.total > 0) {
            setProgress(8 + (xhr.loaded / xhr.total) * 88);
          } else {
            setProgress(45);
          }
        },
        function (err) {
          initStarted = false;
          if (window.console && console.warn) {
            console.warn("[room] Failed to load GLB:", err);
          }
          if (currentMode === "room") {
            degradeToClassicWithToast(isFileProtocol() ? getDict().fileProtocolToast : null);
          }
        }
      );
    });
  }

  /* ------------------------------------------------------------
     Pointer, Drag, Wheel & Raycast Input Handlers
     ------------------------------------------------------------ */
  function performRaycast(clientX, clientY) {
    if (!raycaster || !camera || !interactiveMeshes.length) return -1;
    var rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return -1;
    var nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    var ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera({ x: nx, y: ny }, camera);
    var hits = raycaster.intersectObjects(interactiveMeshes, false);
    if (!hits.length) return -1;
    var idx = hits[0].object.userData.roomSectionIdx;
    return typeof idx === "number" ? idx : -1;
  }

  function bindCanvasInputs() {
    canvasWrap.addEventListener("pointerdown", function (ev) {
      if (currentMode !== "room" || !sceneReady || pageOpen) return;
      if (ev.button && ev.button !== 0) return;
      dragging = true;
      dragMoved = 0;
      dragPointerId = ev.pointerId;
      dragStartX = dragLastX = ev.clientX;
      dragStartY = dragLastY = ev.clientY;
      glide = null;
      canvasWrap.classList.add("is-dragging");
      try {
        canvasWrap.setPointerCapture(ev.pointerId);
      } catch (e) {}
    });

    canvasWrap.addEventListener("pointermove", function (ev) {
      if (currentMode !== "room" || !sceneReady || pageOpen) return;

      // Subtle idle parallax on fine pointers
      if (ev.pointerType !== "touch" && !dragging) {
        var nx = (ev.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
        var ny = (ev.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
        parTargetX = -nx * ((DATA.CAMERA.parallaxYaw * Math.PI) / 180);
        parTargetY = -ny * ((DATA.CAMERA.parallaxPitch * Math.PI) / 180);

        var now = performance.now();
        if (now - lastRaycastTime > 48) {
          lastRaycastTime = now;
          setHovered(performRaycast(ev.clientX, ev.clientY));
        }
        return;
      }

      if (!dragging || ev.pointerId !== dragPointerId) return;
      var dx = ev.clientX - dragLastX;
      var dy = ev.clientY - dragLastY;
      dragLastX = ev.clientX;
      dragLastY = ev.clientY;
      dragMoved += Math.hypot(dx, dy);

      if (dragMoved > 8) {
        dismissHint();
        clearSelection();
      }

      var sens = ev.pointerType === "touch" ? 0.0044 : 0.0032;
      var minYaw = overviewYaw + ((DATA.CAMERA.yawMinOffset || -52) * Math.PI) / 180;
      var maxYaw = overviewYaw + ((DATA.CAMERA.yawMaxOffset || 52) * Math.PI) / 180;
      targetYaw = clamp(targetYaw + dx * sens, minYaw, maxYaw);
      var minP = (DATA.CAMERA.pitchMin * Math.PI) / 180;
      var maxP = (DATA.CAMERA.pitchMax * Math.PI) / 180;
      targetPitch = clamp(targetPitch + dy * sens, minP, maxP);
    });

    function endDrag(ev) {
      if (!dragging || ev.pointerId !== dragPointerId) return;
      dragging = false;
      dragPointerId = null;
      canvasWrap.classList.remove("is-dragging");
      try {
        canvasWrap.releasePointerCapture(ev.pointerId);
      } catch (e) {}

      // Treat short tap/click (< 6px drag) as object pick
      if (dragMoved < 6) {
        var hitIdx = performRaycast(ev.clientX, ev.clientY);
        if (hitIdx >= 0) {
          dismissHint();
          if (ev.pointerType === "touch") {
            lastOpenWasKeyboard = false;
            handleTouchSectionTap(hitIdx, null);
          } else {
            lastOpenWasKeyboard = false;
            focusAndOpenSection(hitIdx);
          }
        } else {
          clearSelection();
        }
      }
    }

    canvasWrap.addEventListener("pointerup", endDrag);
    canvasWrap.addEventListener("pointercancel", endDrag);

    canvasWrap.addEventListener("dblclick", function (ev) {
      if (currentMode !== "room" || !sceneReady || pageOpen) return;
      if (performRaycast(ev.clientX, ev.clientY) < 0) {
        resetCameraOverview(480);
      }
    });

    canvasWrap.addEventListener(
      "wheel",
      function (ev) {
        if (currentMode !== "room" || !sceneReady || pageOpen) return;
        ev.preventDefault();
        targetFov = clamp(targetFov + ev.deltaY * 0.025, DATA.CAMERA.minFov, DATA.CAMERA.maxFov);
      },
      { passive: false }
    );
  }

  /* ------------------------------------------------------------
     Projected 3D Pin Positioning
     ------------------------------------------------------------ */
  function syncPinPositions() {
    if (!camera || !THREE_REF || !pinEls.length) return;
    var w = window.innerWidth;
    var h = window.innerHeight;
    var isRtl = root.dir === "rtl" || root.dataset.rtl === "1";
    var hdEl = document.querySelector(".hd");
    var topSafe = hdEl ? Math.max(76, Math.ceil(hdEl.getBoundingClientRect().bottom) + 10) : 84;

    for (var i = 0; i < DATA.SECTIONS.length; i++) {
      var pin = pinEls[i];
      var a = DATA.SECTIONS[i].anchor;
      tmpVec3.set(a[0], a[1], a[2]);
      tmpVec3.project(camera);

      var sx = (tmpVec3.x * 0.5 + 0.5) * w;
      var sy = (-tmpVec3.y * 0.5 + 0.5) * h;

      var behind =
        tmpVec3.z > 1 ||
        tmpVec3.z < -1 ||
        tmpVec3.x < -1.04 ||
        tmpVec3.x > 1.04 ||
        tmpVec3.y < -1.04 ||
        tmpVec3.y > 1.04 ||
        sy < topSafe ||
        sy > h - 76;

      if (behind) {
        pin.classList.add("is-behind");
        pin.tabIndex = -1;
        if (document.activeElement !== pin) {
          pin.setAttribute("aria-hidden", "true");
        }
        continue;
      }

      pin.classList.remove("is-behind");
      pin.tabIndex = 0;
      pin.removeAttribute("aria-hidden");
      pin.style.transform = "translate3d(" + sx.toFixed(1) + "px, " + sy.toFixed(1) + "px, 0)";
      var nearEnd = isRtl ? sx < w * 0.34 : sx > w * 0.66;
      pin.classList.toggle("flip-x", nearEnd);
    }
  }

  /* ------------------------------------------------------------
     Render Loop & Strict GPU Pause/Resume Lifecycle
     ------------------------------------------------------------ */
  function renderOneFrame(now, dt) {
    if (!renderer || !scene || !camera) return;

    // 1. Live 600ms Day <-> Night lighting cross-fade
    if (themeAnimDur > 0) {
      var tp = clamp((now - themeAnimStart) / themeAnimDur, 0, 1);
      themeMix = lerp(themeStart, themeTarget, easeOutCubic(tp));
      applyLightingMix(themeMix);
      if (tp >= 1) themeAnimDur = 0;
    }

    // 2. Camera glide or damped drag/parallax
    if (glide) {
      var gp = clamp((now - glide.startTime) / glide.dur, 0, 1);
      var ge = easeOutCubic(gp);
      camPos.lerpVectors(glide.fromPos, glide.toPos, ge);
      clampCamPosition(camPos);
      camYaw = targetYaw = lerp(glide.fromYaw, glide.toYaw, ge);
      camPitch = targetPitch = lerp(glide.fromPitch, glide.toPitch, ge);
      if (gp >= 1) {
        var doneCb = glide.onDone;
        glide = null;
        if (doneCb) doneCb();
      }
    } else {
      var damp = 1 - Math.exp(-dt * 9.5);
      camYaw += (targetYaw - camYaw) * damp;
      camPitch += (targetPitch - camPitch) * damp;
    }

    var pDamp = 1 - Math.exp(-dt * 5.0);
    if (isReduced() || dragging || glide) {
      parCurX += (0 - parCurX) * pDamp;
      parCurY += (0 - parCurY) * pDamp;
    } else {
      parCurX += (parTargetX - parCurX) * pDamp;
      parCurY += (parTargetY - parCurY) * pDamp;
    }

    if (Math.abs(targetFov - camFov) > 0.02) {
      camFov += (targetFov - camFov) * (1 - Math.exp(-dt * 10));
      camera.fov = camFov;
      camera.updateProjectionMatrix();
    }

    camera.position.copy(camPos);
    camera.rotation.set(camPitch + parCurY, camYaw + parCurX, 0, "YXZ");

    // 3. Living micro-animations (respect reduced-motion)
    var reduced = isReduced();
    if (!reduced) {
      if (fanPivot && fanAxisVec) {
        var spinRate = lerp(6.8, 3.8, themeMix);
        fanPivot.rotateOnWorldAxis(fanAxisVec, dt * spinRate);
      }

      if (dustPoints && dustBasePos) {
        dustPoints.visible = true;
        var posAttr = dustPoints.geometry.attributes.position;
        var tSec = now * 0.00055;
        for (var i = 0; i < posAttr.count; i++) {
          var bx = dustBasePos[i * 3];
          var by = dustBasePos[i * 3 + 1];
          var bz = dustBasePos[i * 3 + 2];
          posAttr.setXYZ(
            i,
            bx + Math.sin(tSec + i * 1.7) * 0.06,
            by + Math.cos(tSec * 0.8 + i * 2.1) * 0.05,
            bz + Math.sin(tSec * 0.6 + i * 1.3) * 0.05
          );
        }
        posAttr.needsUpdate = true;
      }

      if (steamSprites.length) {
        var tp0 = DATA.PROPS.teapotPos;
        for (var s = 0; s < steamSprites.length; s++) {
          var sp = steamSprites[s];
          sp.visible = true;
          sp.userData.phase = (sp.userData.phase + dt * 0.24) % 1;
          var ph = sp.userData.phase;
          sp.position.set(
            tp0[0] + Math.sin(now * 0.0015 + s) * 0.018 + sp.userData.drift * ph,
            tp0[1] + ph * 0.3,
            tp0[2] + Math.cos(now * 0.0012 + s) * 0.016
          );
          sp.scale.setScalar(0.045 + ph * 0.085);
          sp.material.opacity = Math.sin(ph * Math.PI) * 0.16;
        }
      }
    } else {
      if (dustPoints) dustPoints.visible = false;
      for (var k = 0; k < steamSprites.length; k++) steamSprites[k].visible = false;
    }

    renderer.render(scene, camera);
    syncPinPositions();
  }

  function shouldRun() {
    var pgEl = document.getElementById("pg");
    var pgVisible = !!(pgEl && !pgEl.hidden && pgEl.classList.contains("open"));
    return (
      currentMode === "room" &&
      sceneReady &&
      !contextLost &&
      !document.hidden &&
      !document.body.classList.contains("covered") &&
      !pageOpen &&
      !pgVisible
    );
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    isPaused = true;
  }

  function tick(now) {
    if (!shouldRun()) {
      stopLoop();
      return;
    }
    var dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
    lastTime = now;
    renderOneFrame(now, dt);
    rafId = requestAnimationFrame(tick);
  }

  function syncLoop() {
    if (shouldRun()) {
      if (isPaused) {
        isPaused = false;
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
    }
  }

  /* ------------------------------------------------------------
     Mode Switcher API (window.__zkSetHomeMode)
     ------------------------------------------------------------ */
  function setHomeMode(mode, persist) {
    if (mode === "room" && isFileProtocol()) {
      currentMode = "classic";
      root.dataset.homeMode = "classic";
      if (modeToggleBtn) modeToggleBtn.setAttribute("aria-pressed", "false");
      showToast(getDict().fileProtocolToast, 6500);
      try {
        window.dispatchEvent(new CustomEvent("zk-home-mode", { detail: { mode: "classic" } }));
      } catch (e) {}
      return;
    }
    var next = mode === "room" && webglSupported ? "room" : "classic";
    currentMode = next;
    root.dataset.homeMode = next;

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
    }

    if (modeToggleBtn) {
      modeToggleBtn.setAttribute("aria-pressed", next === "room" ? "true" : "false");
    }

    if (next === "room") {
      if (!initStarted) initThreeRoom();
      // Sync theme immediately in case theme changed while in Classic
      themeMix = themeTarget = isDarkTheme() ? 1 : 0;
      themeAnimDur = 0;
      applyLightingMix(themeMix);
      if (sceneReady) {
        handleResize();
        renderOneFrame(performance.now(), 0.016);
      }
      syncLoop();
    } else {
      glide = null;
      clearTimeout(closeTimer);
      closeTimer = null;
      clearTimeout(contextLostTimer);
      contextLostTimer = null;
      closeCreditPopover();
      clearSelection();
      setHovered(-1);
      stopLoop();
    }

    try {
      window.dispatchEvent(new CustomEvent("zk-home-mode", { detail: { mode: next } }));
    } catch (e) {}
  }

  window.__zkSetHomeMode = setHomeMode;

  /* ------------------------------------------------------------
     Credit Popover, Resize & Global Event Wiring
     ------------------------------------------------------------ */
  function closeCreditPopover() {
    if (!creditPopover || !creditBtn) return;
    creditPopover.hidden = true;
    creditBtn.setAttribute("aria-expanded", "false");
  }

  var lastIsMob = window.innerWidth <= 700;

  function handleResize() {
    if (!renderer || !camera) return;
    var w = window.innerWidth;
    var h = Math.max(1, window.innerHeight);
    var isMob = w <= 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.75 : 2));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    if (!dragging && !glide) {
      targetFov = camFov = isMob ? DATA.CAMERA.fovMobile : DATA.CAMERA.fovDesktop;
      camera.fov = camFov;
      if (isMob !== lastIsMob) {
        var ov = getOverviewPreset();
        camPos.set(ov.pos[0], ov.pos[1], ov.pos[2]);
        clampCamPosition(camPos);
        var ovYP = yawPitchFromLook(ov.pos, ov.lookAt);
        overviewYaw = ovYP.yaw;
        camYaw = targetYaw = ovYP.yaw;
        camPitch = targetPitch = ovYP.pitch;
      }
    }
    lastIsMob = isMob;
    camera.updateProjectionMatrix();
    if (currentMode === "room" && sceneReady && !isPaused) {
      syncPinPositions();
    } else if (currentMode === "room" && sceneReady) {
      renderOneFrame(performance.now(), 0.016);
    }
  }

  function bindGlobalEvents() {
    if (modeToggleBtn) {
      modeToggleBtn.hidden = !webglSupported;
      modeToggleBtn.addEventListener("click", function (ev) {
        var seg = ev.target && ev.target.closest ? ev.target.closest("[data-mode-seg]") : null;
        var requested = seg ? seg.getAttribute("data-mode-seg") : null;
        if (requested === "room" || requested === "classic") {
          if (requested === currentMode) return;
          setHomeMode(requested, true);
        } else {
          setHomeMode(currentMode === "room" ? "classic" : "room", true);
        }
      });
    }

    if (skipClassicBtn) {
      skipClassicBtn.addEventListener("click", function () {
        setHomeMode("classic", true);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        resetCameraOverview(520);
      });
    }

    if (creditBtn && creditPopover) {
      creditBtn.addEventListener("click", function (ev) {
        ev.stopPropagation();
        var willOpen = creditPopover.hidden;
        creditPopover.hidden = !willOpen;
        creditBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
      });
      document.addEventListener("click", function (ev) {
        if (
          !creditPopover.hidden &&
          !creditPopover.contains(ev.target) &&
          ev.target !== creditBtn &&
          !creditBtn.contains(ev.target)
        ) {
          closeCreditPopover();
        }
      });
    }

    document.addEventListener("keydown", function (ev) {
      if (currentMode !== "room" || pageOpen) return;
      if (ev.key === "Escape") {
        if (creditPopover && !creditPopover.hidden) {
          closeCreditPopover();
          creditBtn && creditBtn.focus();
          return;
        }
        if (selectedHotspotIdx >= 0) {
          clearSelection();
          return;
        }
        resetCameraOverview(450);
      } else if (
        (ev.key === "r" || ev.key === "R") &&
        !(ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName))
      ) {
        resetCameraOverview(480);
      }
    });

    window.addEventListener("resize", handleResize);
    window.addEventListener("zk-theme", triggerThemeTransition);
    window.addEventListener("zk-lang", function () {
      syncCopy();
      requestAnimationFrame(syncCopy);
    });

    window.addEventListener("zk-room-page-open", function () {
      pageOpen = true;
      glide = null;
      clearTimeout(closeTimer);
      closeTimer = null;
      clearTimeout(contextLostTimer);
      contextLostTimer = null;
      closeCreditPopover();
      clearSelection();
      setHovered(-1);
      stopLoop();
    });

    window.addEventListener("zk-room-page-close", function (ev) {
      pageOpen = false;
      var closedIdx =
        ev && ev.detail && typeof ev.detail.idx === "number" ? ev.detail.idx : lastOpenedIdx;
      clearTimeout(closeTimer);
      if (currentMode === "room") {
        // Brief delay aligns camera pull-back cleanly as iris finishes closing
        closeTimer = setTimeout(function () {
          closeTimer = null;
          if (currentMode !== "room" || pageOpen) return;
          syncLoop();
          resetCameraOverview(560);
          if (lastOpenWasKeyboard && closedIdx >= 0 && dockBtns[closedIdx]) {
            dockBtns[closedIdx].focus({ preventScroll: true });
          }
          lastOpenWasKeyboard = false;
        }, 120);
      }
    });

    document.addEventListener("visibilitychange", syncLoop);

    document.addEventListener("introdone", function () {
      if (currentMode === "room" && sceneReady && !isReduced()) {
        // Subtle cinematic settle into Hero Overview on intro completion
        var ov = getOverviewPreset();
        overviewYaw = yawPitchFromLook(ov.pos, ov.lookAt).yaw;
        camPos.set(ov.pos[0] + 0.32, ov.pos[1] + 0.07, ov.pos[2] + 0.1);
        clampCamPosition(camPos);
        startCameraGlide(ov.pos, ov.lookAt, 700, null);
      }
      syncLoop();
    });

    // Guard against programmatic body.covered toggles
    if (window.MutationObserver) {
      new MutationObserver(syncLoop).observe(document.body, {
        attributes: true,
        attributeFilter: ["class"],
      });
    }
  }

  /* ------------------------------------------------------------
     Read-Only Debug Inspector for QA Verification
     ------------------------------------------------------------ */
  window.__zkRoomDebug = {
    getMode: function () {
      return currentMode;
    },
    isLoaded: function () {
      return sceneReady;
    },
    isPaused: function () {
      return isPaused;
    },
    getSelectedHotspot: function () {
      return selectedHotspotIdx;
    },
    getCameraPos: function () {
      return camPos
        ? [Number(camPos.x.toFixed(3)), Number(camPos.y.toFixed(3)), Number(camPos.z.toFixed(3))]
        : null;
    },
    getActiveTheme: function () {
      return isDarkTheme() ? "dark" : "light";
    },
  };

  /* ------------------------------------------------------------
     Boot
     ------------------------------------------------------------ */
  buildOverlayControls();
  bindCanvasInputs();
  bindGlobalEvents();

  var initialMode = resolveInitialMode();
  setHomeMode(initialMode, false);
})();
