/* ==========================================================================
   js/music.js — Record Wall Interactive Living-Room Vinyl Scene (Card #1 / p1)
   Fixed 1600x893 cover-scaled canvas, projected white-wall UI, 12-cover Wall
   carousel, 44-spine pull-out shelf, WAAPI sleeve unfold/fold, sliding vinyl,
   animated tonearm, and pure Web Audio API vinyl groove synthesizer.
   Registers via window.ZK3D.registerPage(1, mountRecordWall).
   ========================================================================== */
(function () {
  var CANVAS_W = 1600;
  var CANVAS_H = 893;
  var WALL_X0 = 240;
  var WALL_X1 = 1265;
  var WALL_Y0 = 62;
  var WALL_Y1 = 640;
  var LEDGE_X0 = 420;
  var LEDGE_X1 = 1226;
  var SPINE_PITCH = 18.3; // 17.4px width + 0.9px gap
  var COVER_STEP = 129; // 120px cover + 9px gap
  var TOTAL_SPINES = 44;

  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var MONTHS = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  var ICONS = {
    weather:
      '<svg class="rw-weather-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<circle cx="15.5" cy="8.5" r="3"/>' +
      '<path d="M15.5 3.2v1.2M20.8 8.5h-1.2M19.2 4.8l-.8.8M11.8 4.8l.8.8"/>' +
      '<path d="M7 18h9.2a3.3 3.3 0 0 0 .3-6.58A4.6 4.6 0 0 0 7.6 10.6 3.7 3.7 0 0 0 7 18Z"/>' +
      "</svg>",
    bell:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/>' +
      '<path d="M13.73 21a2 2 0 0 1-3.46 0"/>' +
      "</svg>",
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6L18 18V6z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 6h2v12h-2zM6 18l8.5-6L6 6z"/></svg>',
    play: '<svg class="rw-ico-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L18.5 12z"/></svg>',
    pause:
      '<svg class="rw-ico-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5.5h3.5v13H7zm6.5 0H17v13h-3.5z"/></svg>',
  };

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function computeLayout(vw, vh) {
    var w = Math.max(240, vw || 1280);
    var h = Math.max(240, vh || 720);
    var scale = Math.max(w / CANVAS_W, h / CANVAS_H);

    var visL = CANVAS_W / 2 - w / (2 * scale);
    var visR = CANVAS_W / 2 + w / (2 * scale);
    var visT = CANVAS_H / 2 - h / (2 * scale);
    var visB = CANVAS_H / 2 + h / (2 * scale);

    var wallL = Math.max(WALL_X0, visL + 8);
    var wallR = Math.min(WALL_X1, visR - 8);
    var wallT = Math.max(WALL_Y0, visT + 8);
    var wallB = Math.min(WALL_Y1, visB - 8);
    var wallW = Math.max(200, wallR - wallL);
    var wallH = Math.max(200, wallB - wallT);

    var ledgeL = Math.max(LEDGE_X0, visL + 8);
    var ledgeR = Math.min(LEDGE_X1, visR - 8);
    var ledgeW = Math.max(SPINE_PITCH, ledgeR - ledgeL);
    var visibleCount = clamp(Math.floor((ledgeW + 0.9) / SPINE_PITCH), 1, TOTAL_SPINES);

    var isCompact = wallW < 700;
    var isNarrow = wallW < 460;

    // Keep Wall hint above resting spine tops (y=558) and Shelf title/player above raised spines (y=524)
    var spineClear = Math.max(16, Math.round(wallB - 544));
    var pulledClear = Math.max(20, Math.round(wallB - 514));
    var rowTop =
      wallH < 520 ? clamp(Math.round(wallH - spineClear - 252), isNarrow ? 94 : 62, 158) : 158;

    var assemblyScale = 1;
    var assemblyTop = 143;
    var assemblyShiftX = 0;

    if (wallW < 700 || wallH < 520) {
      var scaleW = wallW < 580 ? clamp((wallW - 36) / 470, 0.45, 1) : isCompact ? 0.88 : 1;
      var availH = Math.max(120, wallH - pulledClear - (isNarrow ? 112 : 84));
      var scaleH = wallH < 520 ? clamp(availH / 260, 0.45, 1) : 1;
      assemblyScale = Number(Math.min(scaleW, scaleH).toFixed(3));
      if (wallH < 520) {
        var topBase = isNarrow ? 98 : 68;
        assemblyTop = Math.max(
          topBase,
          Math.round(topBase + (wallH - pulledClear - topBase - 260 * assemblyScale) * 0.45)
        );
      } else if (isNarrow) {
        assemblyTop = 118;
      } else if (isCompact) {
        assemblyTop = 104;
      }
      if (wallW < 580) {
        assemblyShiftX = -34;
      }
    }

    return {
      scale: scale,
      wallL: wallL,
      wallR: wallR,
      wallT: wallT,
      wallB: wallB,
      wallW: wallW,
      wallH: wallH,
      ledgeL: ledgeL,
      ledgeR: ledgeR,
      ledgeW: ledgeW,
      visibleCount: visibleCount,
      isCompact: isCompact,
      isNarrow: isNarrow,
      spineClear: spineClear,
      pulledClear: pulledClear,
      rowTop: rowTop,
      assemblyScale: assemblyScale,
      assemblyTop: assemblyTop,
      assemblyShiftX: assemblyShiftX,
    };
  }

  function computeWindowStart(visibleCount, targetIdx, currentStart) {
    if (visibleCount >= TOTAL_SPINES) return 0;
    var maxStart = TOTAL_SPINES - visibleCount;
    if (typeof targetIdx === "number" && targetIdx >= 0) {
      if (
        typeof currentStart === "number" &&
        targetIdx >= currentStart &&
        targetIdx < currentStart + visibleCount
      ) {
        return clamp(currentStart, 0, maxStart);
      }
      return clamp(targetIdx - Math.floor(visibleCount / 2), 0, maxStart);
    }
    return clamp(Math.floor((TOTAL_SPINES - visibleCount) / 2), 0, maxStart);
  }

  function formatClock(date) {
    var d = date instanceof Date ? date : new Date();
    var hh = ("0" + d.getHours()).slice(-2);
    var mm = ("0" + d.getMinutes()).slice(-2);
    return {
      time: hh + ":" + mm,
      date: WEEKDAYS[d.getDay()] + " " + d.getDate() + " " + MONTHS[d.getMonth()],
    };
  }

  /* ---------- Web Audio API Vinyl Groove Synthesizer (Zero Audio Files) ---------- */
  function createSynthEngine() {
    var ctx = null;
    var masterGain = null;
    var crackleSrc = null;
    var padOscs = [];
    var arpInterval = 0;
    var arpStartTimeout = 0;
    var stopCleanupTimeout = 0;
    var playing = false;

    function ensureContext() {
      var Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        if (!ctx || ctx.state === "closed") ctx = new Ctor();
        if (ctx.state === "suspended" && typeof ctx.resume === "function") {
          var p = ctx.resume();
          if (p && p.catch) p.catch(function () {});
        }
        return ctx;
      } catch (e) {
        return null;
      }
    }

    function clearPlaybackNodes() {
      if (arpInterval) {
        clearInterval(arpInterval);
        arpInterval = 0;
      }
      if (arpStartTimeout) {
        clearTimeout(arpStartTimeout);
        arpStartTimeout = 0;
      }
      if (crackleSrc) {
        try {
          crackleSrc.stop();
          crackleSrc.disconnect();
        } catch (e) {}
        crackleSrc = null;
      }
      for (var i = 0; i < padOscs.length; i++) {
        try {
          padOscs[i].stop();
          padOscs[i].disconnect();
        } catch (e) {}
      }
      padOscs = [];
      if (masterGain) {
        try {
          masterGain.disconnect();
        } catch (e) {}
        masterGain = null;
      }
    }

    function buildCrackleBuffer(ac) {
      var sr = ac.sampleRate || 44100;
      var len = Math.floor(sr * 3.5);
      var buf = ac.createBuffer(1, len, sr);
      var ch = buf.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var hiss = (Math.random() * 2 - 1) * 0.015;
        var click = Math.random() < 0.00055 ? (Math.random() * 2 - 1) * 0.55 : 0;
        ch[i] = hiss + click;
      }
      return buf;
    }

    function pluckNote(ac, dest, freq) {
      try {
        var now = ac.currentTime;
        var osc = ac.createOscillator();
        var gain = ac.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.052, now + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.76);
      } catch (e) {}
    }

    function start(recipe) {
      stop(true);
      var ac = ensureContext();
      if (!ac || !recipe) return false;
      try {
        var now = ac.currentTime;
        masterGain = ac.createGain();
        masterGain.gain.setValueAtTime(0.0001, now);
        masterGain.gain.linearRampToValueAtTime(0.85, now + 1.2);
        masterGain.connect(ac.destination);

        // Layer 1: Soft vinyl crackle (sparse clicks in filtered noise)
        var crackleBuf = buildCrackleBuffer(ac);
        crackleSrc = ac.createBufferSource();
        crackleSrc.buffer = crackleBuf;
        crackleSrc.loop = true;
        var hp = ac.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(1100, now);
        var bp = ac.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(3200, now);
        bp.Q.setValueAtTime(0.7, now);
        var cGain = ac.createGain();
        cGain.gain.setValueAtTime(0.065, now);
        crackleSrc.connect(hp);
        hp.connect(bp);
        bp.connect(cGain);
        cGain.connect(masterGain);
        crackleSrc.start(now);

        // Layer 2: Quiet three-note triangle pad
        var padFilter = ac.createBiquadFilter();
        padFilter.type = "lowpass";
        padFilter.frequency.setValueAtTime(640, now);
        var padGain = ac.createGain();
        padGain.gain.setValueAtTime(0.022, now);
        padFilter.connect(padGain);
        padGain.connect(masterGain);

        for (var i = 0; i < recipe.padFreqs.length; i++) {
          var osc = ac.createOscillator();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(recipe.padFreqs[i], now);
          osc.connect(padFilter);
          osc.start(now);
          padOscs.push(osc);
        }

        // Layer 3: Gentle plucked sine arpeggio on a six-note scale
        var arpStep = 0;
        var currentMaster = masterGain;
        function fireStep() {
          if (!playing || !ctx || masterGain !== currentMaster) return;
          var scaleIdx = recipe.order[arpStep % recipe.order.length];
          var freq = recipe.scaleFreqs[scaleIdx % recipe.scaleFreqs.length];
          pluckNote(ac, currentMaster, freq);
          arpStep++;
        }

        playing = true;
        arpStartTimeout = setTimeout(function () {
          arpStartTimeout = 0;
          fireStep();
          arpInterval = setInterval(fireStep, recipe.stepMs);
        }, 120);
        return true;
      } catch (e) {
        clearPlaybackNodes();
        playing = false;
        return false;
      }
    }

    function stop(immediate) {
      playing = false;
      if (stopCleanupTimeout) {
        clearTimeout(stopCleanupTimeout);
        stopCleanupTimeout = 0;
      }
      if (arpInterval) {
        clearInterval(arpInterval);
        arpInterval = 0;
      }
      if (arpStartTimeout) {
        clearTimeout(arpStartTimeout);
        arpStartTimeout = 0;
      }
      if (!ctx || !masterGain) {
        clearPlaybackNodes();
        return;
      }
      var fadeSec = immediate ? 0.02 : 0.25;
      try {
        var now = ctx.currentTime;
        var curGain = Math.max(0.0001, masterGain.gain.value || 0.0001);
        if (typeof masterGain.gain.cancelAndHoldAtTime === "function") {
          masterGain.gain.cancelAndHoldAtTime(now);
        } else {
          masterGain.gain.cancelScheduledValues(now);
          masterGain.gain.setValueAtTime(curGain, now);
        }
        masterGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      } catch (e) {}
      if (immediate) {
        clearPlaybackNodes();
      } else {
        stopCleanupTimeout = setTimeout(
          function () {
            stopCleanupTimeout = 0;
            clearPlaybackNodes();
          },
          Math.round(fadeSec * 1000) + 30
        );
      }
    }

    function destroy() {
      stop(true);
      if (ctx) {
        try {
          if (typeof ctx.close === "function") ctx.close();
        } catch (e) {}
        ctx = null;
      }
    }

    return {
      start: start,
      stop: stop,
      destroy: destroy,
      isPlaying: function () {
        return playing;
      },
    };
  }

  /* ---------- Element Helper ---------- */
  function el(tag, className, attrs) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], attrs[keys[i]]);
      }
    }
    return node;
  }

  /* ---------- Main Mount Function (Registered on ZK3D Page 1) ---------- */
  function mountRecordWall(pg, pgb) {
    var DATA = window.ZKMusicData;
    if (!DATA || !pgb) return function () {};
    var host = pgb.querySelector(".rw-host");
    if (!host) return function () {};

    var reduceMq = window.matchMedia
      ? window.matchMedia("(prefers-reduced-motion: reduce)")
      : { matches: false };
    function isReduced() {
      return !!(reduceMq && reduceMq.matches);
    }

    document.body.classList.add("rw-music-active");

    var synth = createSynthEngine();
    var state = {
      focusIdx: 5, // Starts focused on 6th illustrated cover (Profile in Grey)
      pulledIdx: -1, // Shelf index 0..43, or -1 in Wall view
      closing: false, // True during put-back 0.22s + 0.52s sequence
      playing: false,
      windowStart: 0,
      layout: computeLayout(window.innerWidth, window.innerHeight),
      opId: 0,
      activeAnim: null,
      timers: new Set(),
      wheelAccum: 0,
      wheelStepped: false,
      lastWheelAt: 0,
    };
    state.windowStart = computeWindowStart(state.layout.visibleCount, -1, 0);

    function schedule(fn, ms) {
      var id = setTimeout(function () {
        state.timers.delete(id);
        fn();
      }, ms);
      state.timers.add(id);
      return id;
    }

    function clearPendingOps() {
      state.opId++;
      state.timers.forEach(function (id) {
        clearTimeout(id);
      });
      state.timers.clear();
      if (state.activeAnim) {
        try {
          state.activeAnim.onfinish = null;
          state.activeAnim.cancel();
        } catch (e) {}
        state.activeAnim = null;
      }
    }

    /* ----- Build DOM Tree ----- */
    host.innerHTML = "";
    var stage = el("div", "rw-stage");
    var canvas = el("div", "rw-canvas");

    var roomImg = el("img", "rw-room", {
      src: DATA.ASSETS.room,
      alt: "",
      draggable: "false",
      decoding: "async",
    });
    canvas.appendChild(roomImg);

    var wall = el("div", "rw-wall");

    // 1. Header
    var header = el("header", "rw-header");
    var userWrap = el("div", "rw-user");
    var avatar = el("img", "rw-avatar", {
      src: DATA.ASSETS.avatar,
      alt: "M. Zikri Al-Bukhori",
      draggable: "false",
      decoding: "async",
    });
    var userText = el("div", "rw-user-text");
    var userName = el("span", "rw-name");
    userName.textContent = "M. Zikri";
    var logoutBtn = el("button", "rw-logout", {
      type: "button",
      "aria-label": "Back to portfolio",
    });
    logoutBtn.textContent = "⇥  Back Home";
    userText.appendChild(userName);
    userText.appendChild(logoutBtn);
    userWrap.appendChild(avatar);
    userWrap.appendChild(userText);

    var metaWrap = el("div", "rw-meta");
    var weatherWrap = el("div", "rw-weather");
    var weatherIconHolder = el("span", "rw-weather-ico-wrap");
    weatherIconHolder.innerHTML = ICONS.weather;
    var weatherText = el("div", "rw-weather-text");
    var tempEl = el("span", "rw-temp");
    tempEl.textContent = "29°C";
    var condEl = el("span", "rw-cond");
    condEl.textContent = "Medan · Partly cloudy";
    weatherText.appendChild(tempEl);
    weatherText.appendChild(condEl);
    weatherWrap.appendChild(weatherIconHolder);
    weatherWrap.appendChild(weatherText);

    var clockWrap = el("div", "rw-clock");
    var timeEl = el("span", "rw-time");
    var dateEl = el("span", "rw-date");
    clockWrap.appendChild(timeEl);
    clockWrap.appendChild(dateEl);

    var bellWrap = el("div", "rw-bell-wrap");
    var divider = el("span", "rw-divider", { "aria-hidden": "true" });
    var bellBtn = el("button", "rw-bell", { type: "button", "aria-label": "Notifications" });
    bellBtn.innerHTML = ICONS.bell;
    bellWrap.appendChild(divider);
    bellWrap.appendChild(bellBtn);

    metaWrap.appendChild(weatherWrap);
    metaWrap.appendChild(clockWrap);
    metaWrap.appendChild(bellWrap);

    header.appendChild(userWrap);
    header.appendChild(metaWrap);
    wall.appendChild(header);

    // 2. Centered View Toggle
    var toggleWrap = el("div", "rw-toggle", { role: "group", "aria-label": "View mode" });
    var wallToggleBtn = el("button", "rw-toggle-btn", {
      type: "button",
      "data-view": "wall",
      "aria-pressed": "true",
    });
    wallToggleBtn.textContent = "Wall";
    var shelfToggleBtn = el("button", "rw-toggle-btn", {
      type: "button",
      "data-view": "shelf",
      "aria-pressed": "false",
    });
    shelfToggleBtn.textContent = "Shelf";
    toggleWrap.appendChild(wallToggleBtn);
    toggleWrap.appendChild(shelfToggleBtn);
    wall.appendChild(toggleWrap);

    // 3. Wall View: Cover Row
    var rowClip = el("div", "rw-row-clip");
    var rowTrack = el("div", "rw-row-track");
    var coverBtns = [];
    for (var ci = 0; ci < DATA.ILLUSTRATED.length; ci++) {
      var cAlbum = DATA.ILLUSTRATED[ci];
      var cBtn = el("button", "rw-cover", {
        type: "button",
        "data-cover": String(ci),
        "aria-label": cAlbum.title + " by " + cAlbum.artist,
      });
      var cImg = el("img", "rw-cover-img", {
        src: cAlbum.coverSrc,
        alt: "",
        draggable: "false",
        decoding: "async",
      });
      cBtn.appendChild(cImg);
      rowTrack.appendChild(cBtn);
      coverBtns.push(cBtn);
    }
    var coverCap = el("div", "rw-cover-cap", { "aria-live": "polite" });
    var capArtist = el("span", "rw-cap-artist");
    var capTitle = el("span", "rw-cap-title");
    var capYear = el("span", "rw-cap-year");
    coverCap.appendChild(capArtist);
    coverCap.appendChild(capTitle);
    coverCap.appendChild(capYear);

    rowClip.appendChild(rowTrack);
    rowClip.appendChild(coverCap);
    wall.appendChild(rowClip);

    // 4. Bottom Hint
    var hintEl = el("p", "rw-hint");
    hintEl.textContent = "Pull a record from Zikri's shelf";
    wall.appendChild(hintEl);

    // 5. Shelf View: Assembly (Vinyl + Sleeve + Tonearm)
    var assembly = el("div", "rw-assembly");

    var vinylWrap = el("div", "rw-vinyl-wrap");
    var vinylBtn = el("button", "rw-vinyl", {
      type: "button",
      "aria-label": "Play record",
      "aria-pressed": "false",
    });
    var vinylSheen = el("span", "rw-vinyl-sheen", { "aria-hidden": "true" });
    var vinylLabel = el("span", "rw-vinyl-label", { "aria-hidden": "true" });
    vinylBtn.appendChild(vinylSheen);
    vinylBtn.appendChild(vinylLabel);
    vinylWrap.appendChild(vinylBtn);

    var sleeveBtn = el("button", "rw-sleeve", {
      type: "button",
      "aria-label": "Put the record back",
    });
    var sleeveImg = el("img", "", {
      src: DATA.ILLUSTRATED[5].coverSrc,
      alt: "",
      draggable: "false",
    });
    sleeveBtn.appendChild(sleeveImg);

    var tonearm = el("div", "rw-tonearm", { "aria-hidden": "true" });
    var tonearmPivot = el("span", "rw-tonearm-pivot");
    var tonearmArm = el("span", "rw-tonearm-arm");
    var tonearmRod = el("span", "rw-tonearm-rod");
    var tonearmHead = el("span", "rw-tonearm-head");
    tonearmArm.appendChild(tonearmRod);
    tonearmArm.appendChild(tonearmHead);
    tonearm.appendChild(tonearmArm);
    tonearm.appendChild(tonearmPivot);

    assembly.appendChild(vinylWrap);
    assembly.appendChild(sleeveBtn);
    assembly.appendChild(tonearm);
    wall.appendChild(assembly);

    // 6. Shelf View: Title Block (bottom-left)
    var titleBlock = el("div", "rw-title-block");
    var titleArtist = el("p", "rw-title-artist");
    var titleName = el("h2", "rw-title-name");
    var titleMeta = el("p", "rw-title-meta");
    titleBlock.appendChild(titleArtist);
    titleBlock.appendChild(titleName);
    titleBlock.appendChild(titleMeta);
    wall.appendChild(titleBlock);

    // 7. Shelf View: Player Card (bottom-right)
    var playerCard = el("div", "rw-player", { role: "group", "aria-label": "Record player" });
    var playerTop = el("div", "rw-player-top");
    var playerThumb = el("img", "rw-player-thumb", {
      src: DATA.ILLUSTRATED[5].coverSrc,
      alt: "",
      draggable: "false",
    });
    var playerInfo = el("div", "rw-player-info");
    var playerSub = el("span", "rw-player-sub");
    var playerTrack = el("span", "rw-player-track");
    playerInfo.appendChild(playerSub);
    playerInfo.appendChild(playerTrack);
    var eqWrap = el("span", "rw-eq", { "aria-hidden": "true" });
    for (var eb = 0; eb < 4; eb++) eqWrap.appendChild(el("i"));
    playerTop.appendChild(playerThumb);
    playerTop.appendChild(playerInfo);
    playerTop.appendChild(eqWrap);

    var playerBtns = el("div", "rw-player-btns");
    var prevBtn = el("button", "rw-btn rw-btn-prev", {
      type: "button",
      "aria-label": "Previous record",
    });
    prevBtn.innerHTML = ICONS.prev;
    var playBtn = el("button", "rw-btn rw-btn-play", {
      type: "button",
      "aria-label": "Play",
      "aria-pressed": "false",
    });
    playBtn.innerHTML = ICONS.play + ICONS.pause;
    var nextBtn = el("button", "rw-btn rw-btn-next", {
      type: "button",
      "aria-label": "Next record",
    });
    nextBtn.innerHTML = ICONS.next;
    playerBtns.appendChild(prevBtn);
    playerBtns.appendChild(playBtn);
    playerBtns.appendChild(nextBtn);

    playerCard.appendChild(playerTop);
    playerCard.appendChild(playerBtns);
    wall.appendChild(playerCard);

    canvas.appendChild(wall);

    // 8. The Shelf (44 spines standing on the ledge)
    var shelfWrap = el("div", "rw-shelf-wrap");
    var shelfShadow = el("div", "rw-shelf-shadow", { "aria-hidden": "true" });
    var shelfEl = el("div", "rw-shelf", { role: "group", "aria-label": "Vinyl record shelf" });
    var spineBtns = [];

    for (var si = 0; si < DATA.SHELF.length; si++) {
      var rec = DATA.SHELF[si];
      var sp = el("button", "rw-spine", {
        type: "button",
        "data-shelf": String(si),
        "aria-label": rec.title + " by " + rec.artist,
      });
      sp.style.setProperty("--sp-bg", rec.color);
      sp.style.setProperty("--sp-fg", rec.textColor);
      sp.style.setProperty("--sp-h", rec.height + "px");
      sp.style.setProperty("--sp-lean", rec.leanDeg + "deg");

      var spText = el("span", "rw-spine-text", { "aria-hidden": "true" });
      var spTitle = el("span", "rw-spine-title");
      spTitle.textContent = rec.title;
      var spArtist = el("span", "rw-spine-artist");
      spArtist.textContent = rec.artist;
      spText.appendChild(spTitle);
      spText.appendChild(spArtist);

      var spGlyph = el("span", "rw-spine-glyph", { "aria-hidden": "true" });

      var spTip = el("span", "rw-spine-tip", { "aria-hidden": "true" });
      var tipTitle = el("span", "rw-tip-title");
      tipTitle.textContent = rec.title;
      var tipArtist = el("span", "rw-tip-artist");
      tipArtist.textContent = rec.artist;
      spTip.appendChild(tipTitle);
      spTip.appendChild(tipArtist);

      sp.appendChild(spText);
      sp.appendChild(spGlyph);
      sp.appendChild(spTip);
      shelfEl.appendChild(sp);
      spineBtns.push(sp);
    }

    shelfWrap.appendChild(shelfShadow);
    shelfWrap.appendChild(shelfEl);
    canvas.appendChild(shelfWrap);

    stage.appendChild(canvas);
    host.appendChild(stage);

    /* ----- UI Updaters ----- */
    function updateClock() {
      var c = formatClock(new Date());
      timeEl.textContent = c.time;
      dateEl.textContent = c.date;
    }

    function applyShelfWindow() {
      var vc = state.layout.visibleCount;
      var start = state.windowStart;
      var end = start + vc - 1;
      for (var i = 0; i < spineBtns.length; i++) {
        var visible = i >= start && i <= end;
        spineBtns[i].hidden = !visible;
        if (visible) spineBtns[i].removeAttribute("hidden");
        else spineBtns[i].setAttribute("hidden", "");
      }
    }

    function updateCoverRow(dragPx) {
      var idx = state.focusIdx;
      var extra = dragPx || 0;
      for (var i = 0; i < coverBtns.length; i++) {
        coverBtns[i].classList.toggle("is-focus", i === idx);
      }
      var focusCenter = idx * COVER_STEP + 22 + 60;
      var tx = state.layout.wallW / 2 - focusCenter + extra;
      rowTrack.style.transform = "translate3d(" + tx.toFixed(2) + "px, 0, 0)";
      var active = DATA.ILLUSTRATED[idx];
      if (active) {
        capArtist.textContent = active.artist;
        capTitle.textContent = active.title;
        capYear.textContent = String(active.year);
      }
    }

    function applyLayout() {
      var L = computeLayout(window.innerWidth, window.innerHeight);
      var prevCount = state.layout.visibleCount;
      state.layout = L;

      canvas.style.setProperty("--rw-scale", L.scale.toFixed(5));
      wall.style.setProperty("--rw-wall-l", L.wallL.toFixed(2) + "px");
      wall.style.setProperty("--rw-wall-t", L.wallT.toFixed(2) + "px");
      wall.style.setProperty("--rw-wall-w", L.wallW.toFixed(2) + "px");
      wall.style.setProperty("--rw-wall-h", L.wallH.toFixed(2) + "px");
      wall.style.setProperty("--rw-spine-clear", L.spineClear + "px");
      wall.style.setProperty("--rw-pulled-clear", L.pulledClear + "px");
      wall.style.setProperty("--rw-row-top", L.rowTop + "px");
      wall.style.setProperty("--rw-assembly-scale", String(L.assemblyScale));
      wall.style.setProperty("--rw-assembly-top", L.assemblyTop + "px");
      wall.style.setProperty("--rw-assembly-shift-x", L.assemblyShiftX + "px");
      wall.classList.toggle("is-compact", L.isCompact);
      wall.classList.toggle("is-narrow", L.isNarrow);

      shelfWrap.style.setProperty("--rw-ledge-l", L.ledgeL.toFixed(2) + "px");
      shelfWrap.style.setProperty("--rw-ledge-w", L.ledgeW.toFixed(2) + "px");

      if (L.visibleCount !== prevCount) {
        state.windowStart = computeWindowStart(
          L.visibleCount,
          state.pulledIdx >= 0 ? state.pulledIdx : -1,
          state.windowStart
        );
      } else {
        state.windowStart = clamp(state.windowStart, 0, Math.max(0, TOTAL_SPINES - L.visibleCount));
      }
      applyShelfWindow();
      updateCoverRow(0);
    }

    var shelfControlBtns = [vinylBtn, sleeveBtn, prevBtn, playBtn, nextBtn];

    function syncTabOrder(shelfActive) {
      for (var i = 0; i < coverBtns.length; i++) {
        if (shelfActive) coverBtns[i].setAttribute("tabindex", "-1");
        else coverBtns[i].removeAttribute("tabindex");
      }
      for (var j = 0; j < shelfControlBtns.length; j++) {
        if (shelfActive) shelfControlBtns[j].removeAttribute("tabindex");
        else shelfControlBtns[j].setAttribute("tabindex", "-1");
      }
      if (document.activeElement && typeof document.activeElement.blur === "function") {
        var inactive = shelfActive ? coverBtns : shelfControlBtns;
        if (inactive.indexOf(document.activeElement) !== -1) {
          document.activeElement.blur();
        }
      }
    }

    function syncToggleButtons(isShelf) {
      wallToggleBtn.setAttribute("aria-pressed", isShelf ? "false" : "true");
      shelfToggleBtn.setAttribute("aria-pressed", isShelf ? "true" : "false");
    }

    function setPlayingUI(on) {
      state.playing = !!on;
      wall.classList.toggle("is-playing", state.playing);
      playBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
      playBtn.setAttribute("aria-label", state.playing ? "Pause" : "Play");
      vinylBtn.setAttribute("aria-pressed", state.playing ? "true" : "false");
    }

    function stopPlayback(immediate) {
      synth.stop(!!immediate);
      setPlayingUI(false);
    }

    function togglePlay() {
      if (state.pulledIdx < 0 || state.closing) return;
      if (state.playing) {
        stopPlayback(false);
      } else {
        var rec = DATA.SHELF[state.pulledIdx];
        if (!rec) return;
        synth.start(rec.audio);
        setPlayingUI(true);
      }
    }

    function populatePulledRecord(rec) {
      sleeveImg.src = rec.coverSrc;
      sleeveImg.alt = rec.title + " by " + rec.artist;
      vinylLabel.style.setProperty("--rw-label-color", rec.labelColor || rec.color);
      titleArtist.textContent = rec.artist;
      titleName.textContent = rec.title;
      titleMeta.textContent = rec.grade + " · LP · €" + rec.price + " · " + rec.year;
      playerThumb.src = rec.coverSrc;
      playerSub.textContent = rec.title + " · " + rec.artist;
      playerTrack.textContent = rec.firstTrack;
    }

    function computeSleeveDelta(spineEl) {
      var sr = spineEl.getBoundingClientRect();
      var tr = sleeveBtn.getBoundingClientRect();
      var effScale = Math.max(0.1, (tr.width || 260) / 260);
      var dx = (sr.left + sr.width / 2 - (tr.left + tr.width / 2)) / effScale;
      var dy = (sr.top + sr.height / 2 - (tr.top + tr.height / 2)) / effScale;
      var sx = clamp((sr.width || 17.4) / Math.max(1, tr.width || 260), 0.04, 1);
      var sy = clamp((sr.height || 106) / Math.max(1, tr.height || 260), 0.1, 1);
      return { dx: dx, dy: dy, sx: sx, sy: sy };
    }

    function markPulledSpine(idx) {
      for (var i = 0; i < spineBtns.length; i++) {
        spineBtns[i].classList.toggle("is-pulled", i === idx);
      }
    }

    function pullRecord(shelfIdx) {
      var target = clamp(shelfIdx, 0, DATA.SHELF.length - 1);
      var rec = DATA.SHELF[target];
      if (!rec) return;

      clearPendingOps();
      var myOp = state.opId;
      state.closing = false;
      stopPlayback(false);

      // Synchronously ensure target spine is inside visible shelf window
      state.windowStart = computeWindowStart(state.layout.visibleCount, target, state.windowStart);
      applyShelfWindow();

      state.pulledIdx = target;
      if (rec.kind === "illustrated" && rec.illustratedIndex >= 0) {
        state.focusIdx = rec.illustratedIndex;
        updateCoverRow(0);
      }

      markPulledSpine(target);
      syncToggleButtons(true);
      syncTabOrder(true);
      populatePulledRecord(rec);

      wall.classList.add("is-shelf");
      wall.classList.remove("is-vinyl-out", "is-details-in");
      wall.classList.add("is-sleeve-visible");

      var spineEl = spineBtns[target];
      var reduced = isReduced();

      if (reduced || typeof sleeveBtn.animate !== "function") {
        wall.classList.add("is-vinyl-out", "is-details-in");
        return;
      }

      var delta = computeSleeveDelta(spineEl);
      var keyframes = [
        {
          offset: 0,
          transform:
            "translate(" +
            delta.dx.toFixed(1) +
            "px, " +
            delta.dy.toFixed(1) +
            "px) scale(" +
            delta.sx.toFixed(4) +
            ", " +
            delta.sy.toFixed(4) +
            ")",
          filter: "brightness(0.7)",
        },
        {
          offset: 0.48,
          transform:
            "translate(" +
            (delta.dx * 0.22).toFixed(1) +
            "px, " +
            (delta.dy * 0.18).toFixed(1) +
            "px) scale(0.25, 0.88)",
          filter: "brightness(0.88)",
        },
        {
          offset: 1,
          transform: "translate(0px, 0px) scale(1, 1)",
          filter: "brightness(1)",
        },
      ];

      var anim = sleeveBtn.animate(keyframes, {
        duration: 820,
        easing: "cubic-bezier(0.3, 0.7, 0.2, 1)",
        fill: "none",
      });
      state.activeAnim = anim;
      anim.onfinish = function () {
        if (state.opId !== myOp) return;
        state.activeAnim = null;
        wall.classList.add("is-vinyl-out", "is-details-in");
      };
    }

    function finishPutBackNow() {
      clearPendingOps();
      state.closing = false;
      state.pulledIdx = -1;
      stopPlayback(true);
      wall.classList.remove("is-vinyl-out", "is-details-in", "is-sleeve-visible", "is-shelf");
      markPulledSpine(-1);
      syncToggleButtons(false);
      syncTabOrder(false);
    }

    function putBackRecord() {
      if (state.pulledIdx < 0 || state.closing) return false;
      var closingIdx = state.pulledIdx;
      clearPendingOps();
      var myOp = state.opId;
      state.closing = true;
      stopPlayback(false);

      wall.classList.remove("is-vinyl-out", "is-details-in");
      syncToggleButtons(false);
      syncTabOrder(false);

      function finishPutBack() {
        if (state.opId !== myOp) return;
        state.activeAnim = null;
        state.closing = false;
        state.pulledIdx = -1;
        stopPlayback(true);
        wall.classList.remove("is-sleeve-visible", "is-shelf");
        markPulledSpine(-1);
      }

      if (isReduced() || typeof sleeveBtn.animate !== "function") {
        finishPutBack();
        return true;
      }

      schedule(function () {
        if (state.opId !== myOp) return;
        var spineEl = spineBtns[closingIdx];
        if (!spineEl || spineEl.hidden) {
          finishPutBack();
          return;
        }
        var delta = computeSleeveDelta(spineEl);
        var keyframes = [
          {
            offset: 0,
            transform: "translate(0px, 0px) scale(1, 1)",
            filter: "brightness(1)",
          },
          {
            offset: 0.48,
            transform:
              "translate(" +
              (delta.dx * 0.24).toFixed(1) +
              "px, " +
              (delta.dy * 0.2).toFixed(1) +
              "px) scale(0.25, 0.86)",
            filter: "brightness(0.86)",
          },
          {
            offset: 1,
            transform:
              "translate(" +
              delta.dx.toFixed(1) +
              "px, " +
              delta.dy.toFixed(1) +
              "px) scale(" +
              delta.sx.toFixed(4) +
              ", " +
              delta.sy.toFixed(4) +
              ")",
            filter: "brightness(0.7)",
          },
        ];
        var anim = sleeveBtn.animate(keyframes, {
          duration: 520,
          easing: "cubic-bezier(0.3, 0.7, 0.2, 1)",
          fill: "none",
        });
        state.activeAnim = anim;
        anim.onfinish = finishPutBack;
      }, 220);

      return true;
    }

    function stepVisibleShelf(dir) {
      if (state.pulledIdx < 0 || state.closing) return;
      var vc = state.layout.visibleCount;
      var start = state.windowStart;
      var offset = state.pulledIdx - start;
      if (offset < 0 || offset >= vc) offset = 0;
      var nextOffset = (((offset + dir) % vc) + vc) % vc;
      pullRecord(start + nextOffset);
    }

    function setFocus(nextIdx) {
      var clamped = clamp(nextIdx, 0, DATA.ILLUSTRATED.length - 1);
      if (clamped === state.focusIdx) return;
      state.focusIdx = clamped;
      updateCoverRow(0);
    }

    /* ----- Event Wiring ----- */
    function onLogoutClick() {
      stopPlayback(true);
      if (typeof window.zkClosePage === "function") window.zkClosePage();
    }

    function onWallToggleClick() {
      if (state.pulledIdx >= 0 && !state.closing) putBackRecord();
    }

    function onShelfToggleClick() {
      if (state.pulledIdx < 0 || state.closing) {
        var focused = DATA.ILLUSTRATED[state.focusIdx];
        if (focused) pullRecord(focused.shelfIndex);
      }
    }

    // Cover Row drag (129px per step) + click focus/pull
    var drag = {
      active: false,
      pointerId: null,
      startX: 0,
      startFocus: 5,
      moved: false,
      lastEvent: null,
      suppressClickUntil: 0,
    };

    function onRowPointerDown(e) {
      if (state.pulledIdx >= 0) return;
      if (e.button !== undefined && e.button !== 0) return;
      drag.active = true;
      drag.pointerId = e.pointerId;
      drag.startX = e.clientX;
      drag.startFocus = state.focusIdx;
      drag.moved = false;
      drag.lastEvent = null;
      drag.suppressClickUntil = 0;
      rowClip.classList.add("is-dragging");
      try {
        if (typeof rowClip.setPointerCapture === "function" && e.pointerId !== undefined) {
          rowClip.setPointerCapture(e.pointerId);
        }
      } catch (err) {}
    }

    function onRowPointerMove(e) {
      if (!drag.active || e === drag.lastEvent) return;
      if (
        e.pointerId !== undefined &&
        drag.pointerId !== undefined &&
        e.pointerId !== drag.pointerId
      )
        return;
      drag.lastEvent = e;
      var scale = state.layout.scale || 1;
      var dxCanvas = (e.clientX - drag.startX) / scale;
      if (Math.abs(dxCanvas) > 6) drag.moved = true;
      if (!drag.moved) return;
      var maxIdx = DATA.ILLUSTRATED.length - 1;
      var rawPos = drag.startFocus - dxCanvas / COVER_STEP;
      if (rawPos < 0) {
        state.focusIdx = 0;
        var overL = Math.min(28, -rawPos * 24);
        updateCoverRow(overL);
      } else if (rawPos > maxIdx) {
        state.focusIdx = maxIdx;
        var overR = Math.min(28, (rawPos - maxIdx) * 24);
        updateCoverRow(-overR);
      } else {
        var nextFocus = clamp(Math.round(rawPos), 0, maxIdx);
        var remainder = (nextFocus - rawPos) * COVER_STEP;
        state.focusIdx = nextFocus;
        updateCoverRow(clamp(remainder, -COVER_STEP * 0.45, COVER_STEP * 0.45));
      }
    }

    function endDrag(e) {
      if (!drag.active) return;
      if (
        e &&
        e.pointerId !== undefined &&
        drag.pointerId !== undefined &&
        e.pointerId !== drag.pointerId
      )
        return;
      drag.active = false;
      drag.lastEvent = null;
      rowClip.classList.remove("is-dragging");
      if (drag.moved) {
        drag.suppressClickUntil = performance.now() + 60;
      }
      updateCoverRow(0);
    }

    function onRowClick(e) {
      if (state.pulledIdx >= 0) return;
      if (performance.now() < drag.suppressClickUntil) return;
      var btn = e.target && e.target.closest ? e.target.closest(".rw-cover") : null;
      if (!btn) return;
      var idx = parseInt(btn.dataset.cover, 10);
      if (isNaN(idx)) return;
      if (idx === state.focusIdx) {
        pullRecord(DATA.ILLUSTRATED[idx].shelfIndex);
      } else {
        setFocus(idx);
      }
    }

    function onRowWheel(e) {
      if (state.pulledIdx >= 0) return;
      var dx = e.deltaX || 0;
      var dy = e.deltaY || 0;
      var primary = Math.abs(dx) >= Math.abs(dy) ? dx : dy;
      if (primary === 0) return;
      if (typeof e.preventDefault === "function") e.preventDefault();
      var now = performance.now();
      if (now - state.lastWheelAt > 160) {
        state.wheelAccum = 0;
        state.wheelStepped = false;
      }
      state.lastWheelAt = now;
      if (state.wheelStepped) return;
      state.wheelAccum += primary;
      if (Math.abs(state.wheelAccum) >= 18) {
        setFocus(state.focusIdx + (state.wheelAccum > 0 ? 1 : -1));
        state.wheelStepped = true;
      }
    }

    function onShelfClick(e) {
      var sp = e.target && e.target.closest ? e.target.closest(".rw-spine") : null;
      if (!sp) return;
      var idx = parseInt(sp.dataset.shelf, 10);
      if (isNaN(idx)) return;
      if (idx === state.pulledIdx) {
        putBackRecord();
      } else {
        pullRecord(idx);
      }
    }

    function onSleeveClick() {
      putBackRecord();
    }

    function onVinylClick() {
      togglePlay();
    }

    function onPlayClick() {
      togglePlay();
    }

    function onPrevClick() {
      stepVisibleShelf(-1);
    }

    function onNextClick() {
      stepVisibleShelf(1);
    }

    function onKeyDown(e) {
      if (pg.hidden || !pg.classList.contains("open")) return;
      var key = e.key;
      if (key === "ArrowLeft") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        if (state.pulledIdx >= 0 && !state.closing) stepVisibleShelf(-1);
        else setFocus(state.focusIdx - 1);
      } else if (key === "ArrowRight") {
        if (typeof e.preventDefault === "function") e.preventDefault();
        if (state.pulledIdx >= 0 && !state.closing) stepVisibleShelf(1);
        else setFocus(state.focusIdx + 1);
      } else if (key === " " || e.code === "Space") {
        if (e.repeat || state.pulledIdx < 0 || state.closing) return;
        // Avoid double-toggle when keyboard focus is on a button that natively activates on Space
        var tgt = e.target;
        if (tgt && tgt.tagName === "BUTTON") return;
        if (typeof e.preventDefault === "function") e.preventDefault();
        togglePlay();
      }
    }

    logoutBtn.addEventListener("click", onLogoutClick);
    wallToggleBtn.addEventListener("click", onWallToggleClick);
    shelfToggleBtn.addEventListener("click", onShelfToggleClick);
    rowClip.addEventListener("pointerdown", onRowPointerDown);
    rowClip.addEventListener("pointermove", onRowPointerMove);
    rowClip.addEventListener("pointerup", endDrag);
    rowClip.addEventListener("pointercancel", endDrag);
    window.addEventListener("pointermove", onRowPointerMove, { passive: true });
    window.addEventListener("pointerup", endDrag, { passive: true });
    window.addEventListener("pointercancel", endDrag, { passive: true });
    rowClip.addEventListener("click", onRowClick);
    rowClip.addEventListener("wheel", onRowWheel, { passive: false });
    shelfEl.addEventListener("click", onShelfClick);
    sleeveBtn.addEventListener("click", onSleeveClick);
    vinylBtn.addEventListener("click", onVinylClick);
    playBtn.addEventListener("click", onPlayClick);
    prevBtn.addEventListener("click", onPrevClick);
    nextBtn.addEventListener("click", onNextClick);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", applyLayout, { passive: true });

    var ro = null;
    if (typeof window.ResizeObserver === "function") {
      ro = new window.ResizeObserver(applyLayout);
      ro.observe(stage);
    }

    // Two-stage Escape & immediate switchPage mute hooks consumed by js/carousel.js
    window.__zkMusicStop = function () {
      stopPlayback(true);
    };
    window.__zkMusicEscape = function () {
      if (state.closing) {
        finishPutBackNow();
        return true;
      }
      if (state.pulledIdx >= 0) {
        putBackRecord();
        return true;
      }
      return false;
    };

    // Initial render + 15s live clock
    syncTabOrder(false);
    updateClock();
    var clockInterval = setInterval(updateClock, 15000);
    applyLayout();

    /* ----- Deterministic Teardown Cleanup ----- */
    return function cleanup() {
      clearPendingOps();
      clearInterval(clockInterval);
      synth.destroy();
      if (ro) {
        try {
          ro.disconnect();
        } catch (e) {}
      }
      logoutBtn.removeEventListener("click", onLogoutClick);
      wallToggleBtn.removeEventListener("click", onWallToggleClick);
      shelfToggleBtn.removeEventListener("click", onShelfToggleClick);
      rowClip.removeEventListener("pointerdown", onRowPointerDown);
      rowClip.removeEventListener("pointermove", onRowPointerMove);
      rowClip.removeEventListener("pointerup", endDrag);
      rowClip.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("pointermove", onRowPointerMove);
      window.removeEventListener("pointerup", endDrag);
      window.removeEventListener("pointercancel", endDrag);
      rowClip.removeEventListener("click", onRowClick);
      rowClip.removeEventListener("wheel", onRowWheel);
      shelfEl.removeEventListener("click", onShelfClick);
      sleeveBtn.removeEventListener("click", onSleeveClick);
      vinylBtn.removeEventListener("click", onVinylClick);
      playBtn.removeEventListener("click", onPlayClick);
      prevBtn.removeEventListener("click", onPrevClick);
      nextBtn.removeEventListener("click", onNextClick);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", applyLayout);
      document.body.classList.remove("rw-music-active");
      delete window.__zkMusicStop;
      delete window.__zkMusicEscape;
      host.innerHTML = "";
    };
  }

  window.__zkMusicTestHooks = {
    computeLayout: computeLayout,
    computeWindowStart: computeWindowStart,
    formatClock: formatClock,
  };

  if (window.ZK3D && typeof window.ZK3D.registerPage === "function") {
    window.ZK3D.registerPage(1, mountRecordWall);
  } else {
    document.addEventListener("DOMContentLoaded", function () {
      if (window.ZK3D && typeof window.ZK3D.registerPage === "function") {
        window.ZK3D.registerPage(1, mountRecordWall);
      }
    });
  }
})();
