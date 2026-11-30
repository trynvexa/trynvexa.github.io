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

  // Exact Spec Section 6.1 Boot Precedence
  function resolveInitialMode() {
    if (!webglSupported) return "classic";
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
  var glassMaterial = null;
  var fanPivot = null;
  var fanAxisVec = null;
  var daySkyMat = null;
  var nightSkyMat = null;
  var lanternGlowMat = null;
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
  var cDayAmb, cNightAmb, cDayLamp, cNightLamp, cDayMus, cNightMus, cDayTbl, cNightTbl;
  var cDayGlass, cNightGlass, cDayDust, cNightDust;

  /* ------------------------------------------------------------
     Toast & Progress Helpers
     ------------------------------------------------------------ */
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      if (toastEl) toastEl.hidden = true;
    }, 4500);
  }

  function setProgress(pct) {
    var p = Math.round(clamp(pct, 0, 100));
    if (progressBar) progressBar.style.width = p + "%";
    if (progressPct) progressPct.textContent = p + "%";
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
            setHovered(idx);
          });
          btn.addEventListener("blur", function () {
            if (hoveredIdx === idx) setHovered(-1);
          });
          btn.addEventListener("click", function () {
            dismissHint();
            clearSelection();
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
          pin.innerHTML =
            '<span class="room-pin-beacon" aria-hidden="true"></span>' +
            '<span class="room-pin-card">' +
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
              handleTouchSectionTap(idx, lastPinPtrTarget || ev.target);
            } else {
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

  function resetCameraOverview(durMs) {
    clearSelection();
    var ov = DATA.CAMERA.overview;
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
     Procedural Anime Day / Night Landscape & Soft Particle Sprites
     ------------------------------------------------------------ */
  function createDaySkyTexture(THREE) {
    var c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    var ctx = c.getContext("2d");

    // Rich Makoto-Shinkai afternoon sky gradient
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0, "#2f78d8");
    g.addColorStop(0.32, "#5ca5ee");
    g.addColorStop(0.62, "#a9d8fc");
    g.addColorStop(0.84, "#e8f4ff");
    g.addColorStop(1, "#ffebd0");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Warm golden afternoon sun flare
    var sg = ctx.createRadialGradient(690, 165, 10, 690, 165, 240);
    sg.addColorStop(0, "rgba(255, 253, 236, 0.98)");
    sg.addColorStop(0.22, "rgba(255, 242, 200, 0.62)");
    sg.addColorStop(0.55, "rgba(255, 224, 170, 0.18)");
    sg.addColorStop(1, "rgba(255, 224, 170, 0)");
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, 1024, 512);

    // Layered painterly cumulus cloud banks (shadow base + crisp sunlit crown)
    function cloudCluster(cx, cy, sc) {
      var bumps = [
        [-68, 12, 46, 26],
        [-28, -4, 52, 34],
        [24, -14, 58, 38],
        [74, 4, 48, 28],
        [10, 14, 86, 26],
      ];
      ctx.fillStyle = "rgba(182, 208, 238, 0.68)";
      for (var i = 0; i < bumps.length; i++) {
        ctx.beginPath();
        ctx.ellipse(
          cx + bumps[i][0] * sc,
          cy + (bumps[i][1] + 9) * sc,
          bumps[i][2] * sc,
          bumps[i][3] * sc * 0.85,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.fillStyle = "rgba(255, 252, 247, 0.92)";
      for (var j = 0; j < bumps.length; j++) {
        ctx.beginPath();
        ctx.ellipse(
          cx + bumps[j][0] * sc,
          cy + bumps[j][1] * sc,
          bumps[j][2] * sc * 0.94,
          bumps[j][3] * sc * 0.86,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    cloudCluster(250, 238, 1.25);
    cloudCluster(760, 250, 1.15);
    cloudCluster(510, 290, 0.95);
    cloudCluster(110, 295, 0.85);

    // Distant misty blue-violet Japanese mountain range
    ctx.fillStyle = "rgba(116, 152, 196, 0.62)";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 385);
    ctx.quadraticCurveTo(150, 320, 310, 365);
    ctx.quadraticCurveTo(490, 305, 670, 355);
    ctx.quadraticCurveTo(840, 310, 1024, 360);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Mid-distance lush sunlit green hills & treeline silhouette
    var hg = ctx.createLinearGradient(0, 360, 0, 512);
    hg.addColorStop(0, "#6c9e82");
    hg.addColorStop(1, "#446e5a");
    ctx.fillStyle = hg;
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 418);
    ctx.quadraticCurveTo(220, 378, 430, 414);
    ctx.quadraticCurveTo(680, 372, 1024, 412);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit foreground garden treetops at lower edge
    ctx.fillStyle = "#3a6148";
    for (var t = 0; t < 24; t++) {
      var tx = t * 46 + ((t * 17) % 24);
      var ty = 456 + ((t * 13) % 26);
      var tr = 24 + ((t * 11) % 20);
      ctx.beginPath();
      ctx.arc(tx, ty, tr, 0, Math.PI * 2);
      ctx.fill();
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
    g.addColorStop(0, "#050918");
    g.addColorStop(0.45, "#0d1633");
    g.addColorStop(0.78, "#18254f");
    g.addColorStop(1, "#262f58");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 512);

    // Soft moon halo + crisp crescent moon
    var mg = ctx.createRadialGradient(690, 148, 8, 690, 148, 175);
    mg.addColorStop(0, "rgba(232, 242, 255, 0.55)");
    mg.addColorStop(0.32, "rgba(154, 188, 250, 0.22)");
    mg.addColorStop(1, "rgba(110, 150, 230, 0)");
    ctx.fillStyle = mg;
    ctx.fillRect(0, 0, 1024, 512);

    ctx.fillStyle = "#f4f8ff";
    ctx.beginPath();
    ctx.arc(690, 148, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0e1735";
    ctx.beginPath();
    ctx.arc(701, 142, 21, 0, Math.PI * 2);
    ctx.fill();

    // Rich crisp anime starfield
    for (var i = 0; i < 190; i++) {
      var sx = ((i * 137 + 41) % 1004) + 10;
      var sy = ((i * 79 + 23) % 330) + 10;
      var sr = i % 13 === 0 ? 2.2 : i % 4 === 0 ? 1.4 : 0.9;
      var sa = i % 5 === 0 ? 0.94 : 0.56;
      ctx.fillStyle =
        i % 7 === 0 ? "rgba(255, 236, 200, " + sa + ")" : "rgba(225, 240, 255, " + sa + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }

    // Night mountain silhouettes
    ctx.fillStyle = "#101833";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 388);
    ctx.quadraticCurveTo(150, 322, 310, 368);
    ctx.quadraticCurveTo(490, 308, 670, 358);
    ctx.quadraticCurveTo(840, 312, 1024, 362);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#090f22";
    ctx.beginPath();
    ctx.moveTo(0, 512);
    ctx.lineTo(0, 422);
    ctx.quadraticCurveTo(220, 384, 430, 418);
    ctx.quadraticCurveTo(680, 378, 1024, 416);
    ctx.lineTo(1024, 512);
    ctx.closePath();
    ctx.fill();

    // Warm distant Japanese town window lights along the foothills
    for (var l = 0; l < 42; l++) {
      var lx = ((l * 97 + 19) % 980) + 22;
      var ly = 428 + ((l * 31) % 38);
      ctx.fillStyle = l % 3 === 0 ? "rgba(255, 210, 130, 0.85)" : "rgba(255, 178, 104, 0.65)";
      ctx.fillRect(lx, ly, 3.2, 2.4);
    }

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
    if (lanternGlowMat) {
      lanternGlowMat.opacity = lerp(day.lanternOpacity, night.lanternOpacity, m);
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

  function degradeToClassicWithToast() {
    hideLoader();
    setHomeMode("classic", false);
    showToast(getDict().fallbackToast);
  }

  function initThreeRoom() {
    if (initStarted) return;
    initStarted = true;
    setProgress(5);

    waitForThreeAndLoader(4500, function (THREE) {
      if (!THREE) {
        initStarted = false;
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
        if (currentMode === "room") degradeToClassicWithToast();
        return;
      }

      var isMob = window.innerWidth <= 700;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 1.75));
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

      var ov = DATA.CAMERA.overview;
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
      sunLight.position.set(1.45, 2.35, 4.3);
      sunLight.target.position.set(-0.15, 0.35, -0.45);
      if (!isMob) {
        sunLight.castShadow = true;
        sunLight.shadow.mapSize.set(1024, 1024);
        sunLight.shadow.camera.left = -3.2;
        sunLight.shadow.camera.right = 3.2;
        sunLight.shadow.camera.top = 2.6;
        sunLight.shadow.camera.bottom = -2.6;
        sunLight.shadow.camera.near = 0.5;
        sunLight.shadow.camera.far = 10.5;
        sunLight.shadow.bias = -0.0006;
        sunLight.shadow.normalBias = 0.02;
        sunLight.shadow.radius = 3;
      }
      scene.add(sunLight);
      scene.add(sunLight.target);

      var lp = DATA.PROPS.ceilingLampPos;
      lampLight = new THREE.PointLight(day.lampColor, day.lampIntensity, 9.5, 1.45);
      lampLight.position.set(lp[0], lp[1] - 0.1, lp[2]);
      if (!isMob) {
        lampLight.castShadow = true;
        lampLight.shadow.mapSize.set(512, 512);
        lampLight.shadow.bias = -0.0012;
        lampLight.shadow.normalBias = 0.025;
      }
      scene.add(lampLight);

      // Warm glowing paper-lantern core inside the wooden Japanese ceiling lamp
      var lanternGeo = new THREE.BoxGeometry(0.24, 0.14, 0.34);
      lanternGlowMat = new THREE.MeshBasicMaterial({
        color: 0xffdea8,
        transparent: true,
        opacity: isDarkTheme() ? night.lanternOpacity : day.lanternOpacity,
        depthWrite: false,
      });
      var lanternCore = new THREE.Mesh(lanternGeo, lanternGlowMat);
      lanternCore.position.set(lp[0], lp[1] + 0.03, lp[2]);
      scene.add(lanternCore);

      accentMusicLight = new THREE.PointLight(
        day.accentMusicColor,
        day.accentMusicIntensity,
        3.2,
        1.6
      );
      accentMusicLight.position.set(-0.78, 1.04, -1.05);
      scene.add(accentMusicLight);

      accentTableLight = new THREE.PointLight(
        day.accentTableColor,
        day.accentTableIntensity,
        3.2,
        1.6
      );
      accentTableLight.position.set(0.55, 0.72, -0.18);
      scene.add(accentTableLight);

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

            if (obj.material && typeof obj.material.envMapIntensity === "number") {
              obj.material.envMapIntensity = 0.42;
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
                obj.material.envMapIntensity = 0.45;
              }
              obj.userData.roomSectionIdx = secIdx;
              interactiveMeshes.push(obj);
              sectionMeshes[secIdx].push(obj);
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
        function () {
          initStarted = false;
          if (currentMode === "room") degradeToClassicWithToast();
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
            handleTouchSectionTap(hitIdx, null);
          } else {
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

  function handleResize() {
    if (!renderer || !camera) return;
    var w = window.innerWidth;
    var h = Math.max(1, window.innerHeight);
    var isMob = w <= 700;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 1.75));
    renderer.setSize(w, h);
    camera.aspect = w / h;
    if (!dragging && !glide) {
      targetFov = camFov = isMob ? DATA.CAMERA.fovMobile : DATA.CAMERA.fovDesktop;
      camera.fov = camFov;
    }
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
      modeToggleBtn.addEventListener("click", function () {
        setHomeMode(currentMode === "room" ? "classic" : "room", true);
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
          if (closedIdx >= 0 && dockBtns[closedIdx]) {
            dockBtns[closedIdx].focus({ preventScroll: true });
          }
        }, 120);
      }
    });

    document.addEventListener("visibilitychange", syncLoop);

    document.addEventListener("introdone", function () {
      if (currentMode === "room" && sceneReady && !isReduced()) {
        // Subtle cinematic settle into Hero Overview on intro completion
        var ov = DATA.CAMERA.overview;
        camPos.set(ov.pos[0] + 0.35, ov.pos[1] + 0.08, ov.pos[2] + 0.12);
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
