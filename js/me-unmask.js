/* ==========================================================================
   me-unmask.js — ZIKRI Unmask Trail Hero Controller (Page p2)
   Registers via window.ZK3D.registerPage(2, ...) with deterministic teardown.
   Implements WebGL cursor-unmask trail with spatial-gradient cherry rim,
   7-layer magnetic repel parallax, 3-tier 1440x900 responsive scaling,
   10-strip Silkscreen slice-glitch loader, 5 profile spec hotspots,
   8-language i18n, non-WebGL fallback, and prefers-reduced-motion support.
   ========================================================================== */
(function () {
  "use strict";

  var Z = window.ZK3D;
  var D = window.ZKMeUnmaskData;
  if (!Z || !D) return;

  var VERT_SRC = [
    "attribute vec2 aPos;",
    "varying vec2 vUv;",
    "void main() {",
    "  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);",
    "  gl_Position = vec4(aPos, 0.0, 1.0);",
    "}",
  ].join("\n");

  var FRAG_SRC = [
    "precision highp float;",
    "uniform sampler2D uA;",
    "uniform sampler2D uB;",
    "uniform sampler2D uT;",
    "uniform float uTime;",
    "uniform vec2 uTexel;",
    "varying vec2 vUv;",
    "",
    "float hash21(vec2 p) {",
    "  p = fract(p * vec2(123.34, 456.21));",
    "  p += dot(p, p + 45.32);",
    "  return fract(p.x * p.y);",
    "}",
    "",
    "float vnoise(vec2 p) {",
    "  vec2 i = floor(p);",
    "  vec2 f = fract(p);",
    "  f = f * f * (3.0 - 2.0 * f);",
    "  float a = hash21(i);",
    "  float b = hash21(i + vec2(1.0, 0.0));",
    "  float c = hash21(i + vec2(0.0, 1.0));",
    "  float d = hash21(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);",
    "}",
    "",
    "void main() {",
    "  float nz = vnoise(vUv * vec2(14.0, 9.3) + uTime * vec2(0.35, -0.2)) * 0.55",
    "           + vnoise(vUv * vec2(34.0, 22.0) - uTime * 0.5) * 0.45;",
    "  float t0 = texture2D(uT, vUv).r;",
    "  float tr = t0 + (nz - 0.5) * 0.16;",
    "  float m = smoothstep(0.40, 0.47, tr);",
    "",
    "  vec4 ca = texture2D(uA, vUv);",
    "  vec4 cb = texture2D(uB, vUv);",
    "  float a = mix(ca.a, cb.a, m);",
    "  vec3 rgb = mix(ca.rgb, cb.rgb, m);",
    "",
    "  float dx = 1.6 * uTexel.x;",
    "  float dy = 1.6 * uTexel.y;",
    "  float gx = texture2D(uT, vUv + vec2(dx, 0.0)).r - texture2D(uT, vUv - vec2(dx, 0.0)).r;",
    "  float gy = texture2D(uT, vUv + vec2(0.0, dy)).r - texture2D(uT, vUv - vec2(0.0, dy)).r;",
    "  float grad = length(vec2(gx, gy));",
    "  float edge = smoothstep(0.012, 0.07, grad);",
    "",
    "  float glow = edge * (1.0 - smoothstep(0.0, 0.2, abs(tr - 0.43)));",
    "  float line = edge * smoothstep(0.405, 0.43, tr) * (1.0 - smoothstep(0.43, 0.455, tr));",
    "  vec3 red = vec3(0.878, 0.192, 0.247);",
    "",
    "  rgb = mix(rgb, red, glow * 0.78);",
    "  rgb = mix(rgb, vec3(1.0, 0.86, 0.87), line * 0.9);",
    "  rgb += red * glow * glow * 0.25;",
    "",
    "  gl_FragColor = vec4(rgb * a, a);",
    "}",
  ].join("\n");

  var SLICE_OFFSETS = [-118, 92, -74, 128, -58, 84];
  var STRIP_DELAYS = [18, 94, 42, 136, 8, 162, 66, 118, 30, 148];

  function getLang() {
    return (window.ZK && window.ZK.lang) || "id";
  }

  function buildLoaderHtml() {
    var strips = "";
    for (var i = 0; i < 10; i++) {
      var dir = i % 2 === 0 ? "-104%" : "104%";
      strips +=
        '<div class="mu-strip" style="--i:' +
        i +
        ";--dir:" +
        dir +
        ";transition-delay:" +
        STRIP_DELAYS[i] +
        'ms"></div>';
    }
    var word = "ZIKRI";
    var letters = "";
    for (var j = 0; j < word.length; j++) {
      var ch = word.charAt(j);
      letters +=
        '<span class="mu-ld-ch' +
        (j === 0 ? " is-first" : "") +
        '" data-ch="' +
        ch +
        '" style="--d:' +
        (40 + j * 70) +
        'ms">' +
        ch +
        "</span>";
    }
    return (
      '<div class="mu-ld" id="muLd" aria-hidden="true">' +
      strips +
      '<div class="mu-ld-word">' +
      letters +
      "</div>" +
      '<div class="mu-ld-bar"></div>' +
      "</div>"
    );
  }

  function buildSceneHtml(copy) {
    var slices = "";
    for (var j = 0; j < 6; j++) {
      slices +=
        '<span class="mu-slice" aria-hidden="true" style="--j:' +
        j +
        ";--dx:" +
        SLICE_OFFSETS[j] +
        'px">ZIKRI</span>';
    }
    var srBtns = "";
    for (var p = 0; p < D.PIECES.length; p++) {
      var pid = D.PIECES[p].id;
      var pCopy = copy.pieces[pid];
      srBtns +=
        '<button type="button" class="mu-sr-btn" data-piece="' +
        pid +
        '">' +
        (pCopy ? pCopy.title : pid) +
        "</button>";
    }

    return (
      '<div class="mu-tex" aria-hidden="true"></div>' +
      '<div class="mu-frame" id="muFrame">' +
      '<svg class="mu-chev mu-chev-tr" id="muChevTR" viewBox="0 0 1440 900" aria-hidden="true">' +
      '<polygon points="560,-400 723,-400 1515,195 1352,195"/>' +
      "</svg>" +
      '<svg class="mu-chev mu-chev-l" id="muChevL" viewBox="0 0 1440 900" aria-hidden="true">' +
      '<polygon points="-54,462 101,462 281,642 281,660 -60,926 -60,792 134,636"/>' +
      "</svg>" +
      '<div class="mu-wm" id="muWm" aria-hidden="true">' +
      '<span class="mu-band">ZIKRI</span>' +
      slices +
      '<div class="mu-glass mu-g1 mu-rv" data-rv="g1"></div>' +
      '<div class="mu-glass mu-g2 mu-rv" data-rv="g2">' +
      '<svg class="mu-g2-edge" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<polyline points="0.5,100 0.5,24.4 12.8,0.5 100,0.5" fill="none" stroke="rgba(255,255,255,0.82)" stroke-width="1.2" vector-effect="non-scaling-stroke"/>' +
      "</svg>" +
      '<span class="mu-g2-hatch" aria-hidden="true"></span>' +
      "</div>" +
      "</div>" +
      '<div class="mu-model" id="muModel">' +
      '<img class="mu-img" src="' +
      D.ASSETS.masked +
      '" alt="' +
      copy.imgAlt +
      '" draggable="false" decoding="async">' +
      '<img class="mu-img-open" src="' +
      D.ASSETS.open +
      '" alt="" draggable="false" decoding="async" aria-hidden="true">' +
      '<div class="mu-fb-rim" aria-hidden="true"></div>' +
      '<canvas class="mu-gl" aria-hidden="true"></canvas>' +
      "</div>" +
      '<svg class="mu-deco mu-rv" id="muDeco" data-rv="deco" viewBox="0 0 1440 900" fill="none" aria-hidden="true">' +
      '<g class="mu-tag-lines" stroke="#4D4A4E" stroke-width="1" stroke-opacity="0.75">' +
      '<path d="M403 411 H447 L527 448"/>' +
      '<path d="M430 465 H462 L498 486"/>' +
      "</g>" +
      '<line x1="282" y1="626" x2="462" y2="497" stroke="#4D4A4E" stroke-width="1" stroke-opacity="0.55"/>' +
      '<g stroke="#4D4A4E" stroke-width="1.2" stroke-opacity="0.8">' +
      '<circle cx="265" cy="83" r="7"/><path d="M265 70 V96 M252 83 H278"/>' +
      '<circle cx="980" cy="433" r="7"/><path d="M980 420 V446 M967 433 H993"/>' +
      '<circle cx="1188" cy="578" r="7"/><path d="M1188 565 V591 M1175 578 H1201"/>' +
      "</g>" +
      "</svg>" +
      '<div class="mu-tags" id="muTags">' +
      '<div class="mu-tags-shift">' +
      '<button type="button" class="mu-tag mu-tag-1 mu-rv" data-rv="tag1" data-piece="' +
      copy.tags[0].pieceId +
      '">' +
      copy.tags[0].label +
      "</button>" +
      '<button type="button" class="mu-tag mu-tag-2 mu-rv" data-rv="tag2" data-piece="' +
      copy.tags[1].pieceId +
      '">' +
      copy.tags[1].label +
      "</button>" +
      '<div class="mu-brackets mu-rv" data-rv="brackets" aria-hidden="true">' +
      '<i class="mu-br mu-br-tl mu-br-1a"></i>' +
      '<i class="mu-br mu-br-br mu-br-1b"></i>' +
      '<i class="mu-br mu-br-tl mu-br-2a"></i>' +
      '<i class="mu-br mu-br-br mu-br-2b"></i>' +
      "</div>" +
      "</div>" +
      "</div>" +
      "</div>" +
      '<div class="mu-grain" aria-hidden="true"></div>' +
      '<div class="mu-hud">' +
      '<button type="button" class="mu-logo mu-rv" data-rv="logo" aria-label="' +
      copy.logoAria +
      '"><i></i><i></i><i></i></button>' +
      '<nav class="mu-nav mu-rv" data-rv="nav" aria-label="' +
      copy.navAria +
      '">' +
      '<button type="button" class="mu-nav-btn" data-jump-idx="0">' +
      copy.nav.story +
      "</button>" +
      '<button type="button" class="mu-nav-btn" data-jump-idx="5">' +
      copy.nav.projects +
      "</button>" +
      '<button type="button" class="mu-nav-btn" data-jump-idx="6">' +
      copy.nav.contact +
      "</button>" +
      "</nav>" +
      '<section class="mu-card mu-rv mu-rv-card" data-rv="card" dir="' +
      copy.dir +
      '">' +
      '<svg class="mu-card-ch" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">' +
      '<circle cx="12" cy="12" r="5.5"/><path d="M12 2 V22 M2 12 H22"/>' +
      "</svg>" +
      '<p class="mu-eyebrow"><i class="mu-eyebrow-dot" aria-hidden="true"></i><span class="mu-eyebrow-txt">' +
      copy.card.eyebrow +
      "</span></p>" +
      '<h2 class="mu-headline">' +
      copy.card.headline +
      "</h2>" +
      "</section>" +
      '<div class="mu-hint mu-rv mu-rv-hint" data-rv="hint" dir="' +
      copy.dir +
      '">' +
      '<span class="mu-hint-hatch" aria-hidden="true"></span>' +
      '<span class="mu-hint-line mu-hint-l1">' +
      copy.hint.line1 +
      "</span>" +
      '<span class="mu-hint-line mu-hint-l2">' +
      copy.hint.line2 +
      "</span>" +
      "</div>" +
      "</div>" +
      '<nav class="mu-sr-pieces" aria-label="' +
      copy.piecesNavAria +
      '">' +
      srBtns +
      "</nav>" +
      '<div class="mu-tip" id="muTip" dir="' +
      copy.dir +
      '" aria-hidden="true">' +
      '<div class="mu-tip-name"></div>' +
      '<div class="mu-tip-sub"><span>' +
      copy.tip.click +
      "</span><em>" +
      copy.tip.specs +
      "</em></div>" +
      "</div>" +
      '<svg class="mu-conn" aria-hidden="true">' +
      '<line class="mu-conn-line" x1="0" y1="0" x2="0" y2="0"/>' +
      '<circle class="mu-conn-ring" cx="0" cy="0" r="6"/>' +
      '<circle class="mu-conn-dot" cx="0" cy="0" r="3"/>' +
      "</svg>" +
      '<div class="mu-cursor" aria-hidden="true"></div>' +
      '<aside class="mu-spec" id="muSpec" dir="' +
      copy.dir +
      '" role="dialog" aria-modal="false" aria-hidden="true">' +
      '<div class="mu-spec-hd">' +
      '<h3 class="mu-spec-title"><i class="mu-spec-dot" aria-hidden="true"></i><span class="mu-spec-name"></span></h3>' +
      '<button type="button" class="mu-spec-close" tabindex="-1" aria-label="' +
      copy.closeAria +
      '">&times;</button>' +
      "</div>" +
      '<ul class="mu-spec-list"></ul>' +
      '<button type="button" class="mu-spec-link" tabindex="-1" hidden></button>' +
      "</aside>"
    );
  }

  Z.registerPage(2, function mountMeUnmask(pg, pgb) {
    var root = pgb.querySelector(".me-unmask");
    if (!root || (pg && !pg.classList.contains("open"))) return function () {};

    var RM = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    var alive = true;
    var timers = [];
    var cleanups = [];
    var trailRaf = 0;
    var paraRaf = 0;
    var resizeRaf = 0;
    var bootRaf = 0;

    function later(fn, ms) {
      var id = setTimeout(function () {
        if (!alive) return;
        fn();
      }, ms);
      timers.push(id);
      return id;
    }

    function bind(el, ev, fn, opts) {
      if (!el) return;
      el.addEventListener(ev, fn, opts);
      cleanups.push(function () {
        el.removeEventListener(ev, fn, opts);
      });
    }

    document.body.classList.add("mu-active");

    // Preserve pre-rendered loader curtain if present; build scene layers underneath it
    var existingLd = root.querySelector(".mu-ld");
    var copy = D.getCopy(getLang());
    root.setAttribute("dir", "ltr");
    root.setAttribute("aria-label", copy.regionAria);

    var sceneFrag = document.createElement("div");
    sceneFrag.innerHTML = buildSceneHtml(copy) + (RM || existingLd ? "" : buildLoaderHtml());

    if (existingLd) {
      if (RM) {
        existingLd.remove();
        existingLd = null;
      } else {
        existingLd.remove();
      }
    }
    root.innerHTML = "";
    while (sceneFrag.firstElementChild) {
      root.appendChild(sceneFrag.firstElementChild);
    }
    if (existingLd && !RM) {
      root.appendChild(existingLd);
    }

    // Grab DOM refs
    var ld = root.querySelector(".mu-ld");
    var ldBar = ld ? ld.querySelector(".mu-ld-bar") : null;
    var chevL = root.querySelector(".mu-chev-l");
    var chevTR = root.querySelector(".mu-chev-tr");
    var bandEl = root.querySelector(".mu-band");
    var slices = [].slice.call(root.querySelectorAll(".mu-slice"));
    var modelEl = root.querySelector(".mu-model");
    var imgEl = root.querySelector(".mu-img");
    var glCanvas = root.querySelector(".mu-gl");
    var logoBtn = root.querySelector(".mu-logo");
    var navEl = root.querySelector(".mu-nav");
    var navBtns = [].slice.call(root.querySelectorAll(".mu-nav-btn"));
    var tag1 = root.querySelector(".mu-tag-1");
    var tag2 = root.querySelector(".mu-tag-2");
    var br1b = root.querySelector(".mu-br-1b");
    var br2b = root.querySelector(".mu-br-2b");
    var cardEl = root.querySelector(".mu-card");
    var eyebrowTxt = root.querySelector(".mu-eyebrow-txt");
    var headlineEl = root.querySelector(".mu-headline");
    var hintEl = root.querySelector(".mu-hint");
    var hintL1 = root.querySelector(".mu-hint-l1");
    var hintL2 = root.querySelector(".mu-hint-l2");
    var srNav = root.querySelector(".mu-sr-pieces");
    var srBtns = [].slice.call(root.querySelectorAll(".mu-sr-btn"));
    var tipEl = root.querySelector(".mu-tip");
    var tipName = tipEl ? tipEl.querySelector(".mu-tip-name") : null;
    var tipSubSpan = tipEl ? tipEl.querySelector(".mu-tip-sub span") : null;
    var tipSubEm = tipEl ? tipEl.querySelector(".mu-tip-sub em") : null;
    var connEl = root.querySelector(".mu-conn");
    var connLine = connEl ? connEl.querySelector(".mu-conn-line") : null;
    var connRing = connEl ? connEl.querySelector(".mu-conn-ring") : null;
    var connDot = connEl ? connEl.querySelector(".mu-conn-dot") : null;
    var cursorEl = root.querySelector(".mu-cursor");
    var specEl = root.querySelector(".mu-spec");
    var specName = specEl ? specEl.querySelector(".mu-spec-name") : null;
    var specList = specEl ? specEl.querySelector(".mu-spec-list") : null;
    var specClose = specEl ? specEl.querySelector(".mu-spec-close") : null;
    var specLink = specEl ? specEl.querySelector(".mu-spec-link") : null;

    var rvOrder = [
      "logo",
      "nav",
      "deco",
      "g1",
      "g2",
      "tag1",
      "tag2",
      "brackets",
      "card",
      "hint",
    ].map(function (key) {
      return root.querySelector('[data-rv="' + key + '"]');
    });

    // State
    var layout = D.computeLayout(window.innerWidth || 1440, window.innerHeight || 900, 140, 66);
    var openSpecId = null;
    var hoverPieceId = null;
    var glReady = false;
    var gl = null;
    var glProg = null;
    var glBuf = null;
    var texA = null;
    var texB = null;
    var texT = null;
    var uTimeLoc = null;
    var uTexelLoc = null;
    var trailCanvas = null;
    var trailCtx = null;
    var trailEnergy = 0;
    var lastTrailTs = 0;
    var prevTrail = null;
    var tStart = performance.now();

    // Parallax state
    var pTargetX = 0;
    var pTargetY = 0;
    var pCurX = 0;
    var pCurY = 0;
    var lastParaTs = 0;

    // Pointer gesture state
    var downInfo = null;

    function syncBrackets() {
      if (tag1 && br1b && tag1.offsetWidth > 0) {
        br1b.style.left = Math.round(288 + tag1.offsetWidth - 3) + "px";
        br1b.style.top = Math.round(400 + tag1.offsetHeight - 3) + "px";
      }
      if (tag2 && br2b && tag2.offsetWidth > 0) {
        br2b.style.left = Math.round(262 + tag2.offsetWidth - 3) + "px";
        br2b.style.top = Math.round(454 + tag2.offsetHeight - 3) + "px";
      }
    }

    function applyLayout() {
      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;
      var isP = vw / vh < 1.05;

      // Apply tier class first so card & hint measure their real Tier P / S heights
      root.classList.remove("tier-L", "tier-S", "tier-P");
      var preTier = isP ? "P" : vh < 560 ? "S" : "L";
      root.classList.add("tier-" + preTier);

      var cardH = cardEl && cardEl.offsetHeight ? cardEl.offsetHeight : 136;
      var hintH = hintEl && hintEl.offsetHeight ? hintEl.offsetHeight : 66;
      layout = D.computeLayout(vw, vh, cardH, hintH);

      root.classList.toggle("no-tags", !layout.showTags);
      root.style.setProperty("--s", layout.s.toFixed(5));
      root.style.setProperty("--fx", layout.fx.toFixed(2) + "px");
      root.style.setProperty("--fy", layout.fy.toFixed(2) + "px");
      root.style.setProperty("--k", layout.k.toFixed(5));
      root.style.setProperty("--colw", Math.round(layout.colw) + "px");
      root.style.setProperty("--clx", layout.clx.toFixed(2) + "px");
      root.style.setProperty("--crx", layout.crx.toFixed(2) + "px");
      root.style.setProperty("--tagx", layout.tagx.toFixed(2) + "px");
      root.style.setProperty("--wm-fs", layout.wmFont.toFixed(2) + "px");
      root.style.setProperty("--wm-l", layout.wmLeft.toFixed(2) + "px");
      root.style.setProperty("--wm-t", layout.wmTop.toFixed(2) + "px");

      if (layout.tier === "P") {
        var realCardH = cardEl && cardEl.offsetHeight ? cardEl.offsetHeight : cardH;
        root.style.setProperty("--hint-top", Math.round(64 + realCardH + 10) + "px");
      }

      syncBrackets();
      resizeWebGL();
      if (openSpecId) {
        positionSpec(layout.fx + specAnchorFx * layout.s, layout.fy + specAnchorFy * layout.s);
      }
    }

    function clientToFrame(clientX, clientY) {
      return {
        x: (clientX - layout.fx) / layout.s,
        y: (clientY - layout.fy) / layout.s,
      };
    }

    /* ======================================================================
       WebGL Unmask Shader + Offscreen 360x239 Trail Canvas
       ====================================================================== */
    function compileShader(ctx, type, src) {
      var sh = ctx.createShader(type);
      if (!sh) return null;
      ctx.shaderSource(sh, src);
      ctx.compileShader(sh);
      if (!ctx.getShaderParameter(sh, ctx.COMPILE_STATUS)) {
        ctx.deleteShader(sh);
        return null;
      }
      return sh;
    }

    function makeTexture(ctx, unit, source) {
      var tex = ctx.createTexture();
      ctx.activeTexture(unit);
      ctx.bindTexture(ctx.TEXTURE_2D, tex);
      ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE);
      ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE);
      ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, ctx.LINEAR);
      ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, ctx.LINEAR);
      ctx.texImage2D(ctx.TEXTURE_2D, 0, ctx.RGBA, ctx.RGBA, ctx.UNSIGNED_BYTE, source);
      return tex;
    }

    function resizeWebGL() {
      if (!glReady || !gl || !glCanvas) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.min(2048, Math.max(320, Math.round(1440 * layout.s * dpr)));
      var h = Math.round((w * 956) / 1440);
      if (glCanvas.width !== w || glCanvas.height !== h) {
        glCanvas.width = w;
        glCanvas.height = h;
        gl.viewport(0, 0, w, h);
        renderGL(performance.now());
      }
    }

    function renderGL(ts) {
      if (!glReady || !gl || !trailCanvas) return;
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, texT);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trailCanvas);
      gl.uniform1f(uTimeLoc, (ts - tStart) * 0.001);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function disposeWebGL() {
      if (!gl) return;
      try {
        if (texA) gl.deleteTexture(texA);
        if (texB) gl.deleteTexture(texB);
        if (texT) gl.deleteTexture(texT);
        if (glBuf) gl.deleteBuffer(glBuf);
        if (glProg) gl.deleteProgram(glProg);
      } catch (_) {}
      texA = null;
      texB = null;
      texT = null;
      glBuf = null;
      glProg = null;
    }

    function initWebGL(imgA, imgB) {
      if (RM || !glCanvas || !imgA || !imgB) return false;
      if (imgA.naturalWidth === 0 || imgB.naturalWidth === 0) return false;
      try {
        var ctxOpts = {
          alpha: true,
          premultipliedAlpha: true,
          antialias: false,
          preserveDrawingBuffer: true,
        };
        gl =
          glCanvas.getContext("webgl", ctxOpts) ||
          glCanvas.getContext("experimental-webgl", ctxOpts);
      } catch (_) {
        gl = null;
      }
      if (!gl) return false;

      var vs = null;
      var fs = null;
      try {
        vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (!vs || !fs) {
          if (vs) gl.deleteShader(vs);
          if (fs) gl.deleteShader(fs);
          gl = null;
          return false;
        }

        glProg = gl.createProgram();
        gl.attachShader(glProg, vs);
        gl.attachShader(glProg, fs);
        gl.linkProgram(glProg);
        gl.deleteShader(vs);
        gl.deleteShader(fs);
        vs = null;
        fs = null;
        if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
          disposeWebGL();
          gl = null;
          return false;
        }

        gl.useProgram(glProg);
        glBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuf);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW
        );
        var posLoc = gl.getAttribLocation(glProg, "aPos");
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

        trailCanvas = document.createElement("canvas");
        trailCanvas.width = 360;
        trailCanvas.height = 239;
        trailCtx = trailCanvas.getContext("2d");
        if (!trailCtx) {
          disposeWebGL();
          gl = null;
          return false;
        }
        trailCtx.fillStyle = "#000000";
        trailCtx.fillRect(0, 0, 360, 239);

        texA = makeTexture(gl, gl.TEXTURE0, imgA);
        texB = makeTexture(gl, gl.TEXTURE1, imgB);
        texT = makeTexture(gl, gl.TEXTURE2, trailCanvas);

        gl.uniform1i(gl.getUniformLocation(glProg, "uA"), 0);
        gl.uniform1i(gl.getUniformLocation(glProg, "uB"), 1);
        gl.uniform1i(gl.getUniformLocation(glProg, "uT"), 2);
        uTimeLoc = gl.getUniformLocation(glProg, "uTime");
        uTexelLoc = gl.getUniformLocation(glProg, "uTexel");
        gl.uniform2f(uTexelLoc, 1 / 360, 1 / 239);

        if (typeof gl.getError === "function" && gl.getError() !== gl.NO_ERROR) {
          disposeWebGL();
          gl = null;
          trailCanvas = null;
          trailCtx = null;
          return false;
        }

        glReady = true;
        resizeWebGL();
        renderGL(performance.now());
        if (modelEl) modelEl.classList.add("gl");
        return true;
      } catch (_) {
        if (vs) {
          try {
            gl.deleteShader(vs);
          } catch (__) {}
        }
        if (fs) {
          try {
            gl.deleteShader(fs);
          } catch (__) {}
        }
        disposeWebGL();
        gl = null;
        glReady = false;
        trailCanvas = null;
        trailCtx = null;
        if (modelEl) modelEl.classList.remove("gl");
        return false;
      }
    }

    function stampBlob(x, y, r) {
      if (!trailCtx) return;
      trailCtx.globalCompositeOperation = "lighter";
      var g = trailCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.6, "rgba(255,255,255,0.55)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      trailCtx.fillStyle = g;
      trailCtx.beginPath();
      trailCtx.arc(x, y, r, 0, Math.PI * 2);
      trailCtx.fill();
    }

    function wakeTrail() {
      if (trailRaf || !glReady || RM) return;
      lastTrailTs = performance.now();
      trailRaf = requestAnimationFrame(stepTrail);
    }

    function stepTrail(ts) {
      trailRaf = 0;
      if (!alive || !glReady || !trailCtx) return;
      var dt = Math.min(64, Math.max(4, ts - lastTrailTs));
      lastTrailTs = ts;

      var decayAlpha = 1 - Math.pow(0.05, dt / 920);
      trailCtx.globalCompositeOperation = "source-over";
      trailCtx.fillStyle = "rgba(0,0,0," + decayAlpha.toFixed(4) + ")";
      trailCtx.fillRect(0, 0, 360, 239);

      trailEnergy *= Math.pow(0.05, dt / 960);

      if (trailEnergy <= 0.004) {
        trailEnergy = 0;
        trailCtx.fillStyle = "#000000";
        trailCtx.fillRect(0, 0, 360, 239);
        renderGL(ts);
        return;
      }

      renderGL(ts);
      trailRaf = requestAnimationFrame(stepTrail);
    }

    // CSS-mask fallback reveal when WebGL is unavailable (e.g. file:// SecurityError)
    var fbRaf = 0;
    var fbLastTs = 0;
    var fbAlpha = 0;
    var fbX = 705;
    var fbY = 290;

    function updateFallbackMask() {
      if (!modelEl) return;
      modelEl.style.setProperty("--fb-x", fbX.toFixed(1) + "px");
      modelEl.style.setProperty("--fb-y", (fbY + 28).toFixed(1) + "px");
      modelEl.style.setProperty("--fb-a", fbAlpha.toFixed(3));
    }

    function stepFallback(ts) {
      fbRaf = 0;
      if (!alive || glReady || RM) return;
      var dt = Math.min(64, Math.max(4, ts - fbLastTs));
      fbLastTs = ts;
      fbAlpha *= Math.pow(0.05, dt / 850);
      if (fbAlpha <= 0.01) {
        fbAlpha = 0;
        updateFallbackMask();
        return;
      }
      updateFallbackMask();
      fbRaf = requestAnimationFrame(stepFallback);
    }

    function paintAtFrame(fx, fy) {
      if (RM) return;
      if (!glReady || !trailCtx) {
        if (fx >= 220 && fx <= 1180 && fy >= 40 && fy <= 920) {
          fbX = fx;
          fbY = fy;
          fbAlpha = 1;
          updateFallbackMask();
          if (!fbRaf) {
            fbLastTs = performance.now();
            fbRaf = requestAnimationFrame(stepFallback);
          }
        }
        return;
      }
      var tx = (fx / 1440) * 360;
      var ty = ((fy + 28) / 956) * 239;
      if (tx < -24 || tx > 384 || ty < -24 || ty > 263) {
        prevTrail = null;
        return;
      }
      if (!prevTrail) {
        stampBlob(tx, ty, 24);
        prevTrail = { x: tx, y: ty };
      } else {
        var dx = tx - prevTrail.x;
        var dy = ty - prevTrail.y;
        var d = Math.hypot(dx, dy);
        if (d > 70) {
          stampBlob(tx, ty, 24);
          prevTrail = { x: tx, y: ty };
        } else {
          var r = 24 + 10 * Math.min(1, d / 18);
          var step = Math.max(2, r * 0.25);
          var count = Math.max(1, Math.ceil(d / step));
          for (var i = 1; i <= count; i++) {
            var frac = i / count;
            stampBlob(prevTrail.x + dx * frac, prevTrail.y + dy * frac, r);
          }
          prevTrail = { x: tx, y: ty };
        }
      }
      trailEnergy = 1;
      wakeTrail();
    }

    /* ======================================================================
       7-Layer Magnetic Repel Parallax (CSS `translate` property)
       ====================================================================== */
    function applyParallaxVars() {
      var P = D.PARALLAX_DEPTHS;
      var k = layout.k;
      function setPair(name, depth) {
        var x = (-pCurX * depth).toFixed(2) + "px";
        var y = (-pCurY * depth * 0.7).toFixed(2) + "px";
        root.style.setProperty("--px-" + name, x);
        root.style.setProperty("--py-" + name, y);
      }
      setPair("chev", P.chev);
      setPair("tags", P.tags);
      setPair("deco", P.deco);
      setPair("wm", P.wm);
      setPair("glass", P.glass);
      setPair("tex", P.tex * k);
      setPair("hud", P.hud * k);
    }

    function stepParallax(ts) {
      paraRaf = 0;
      if (!alive || RM) return;
      var dt = Math.min(64, Math.max(4, ts - lastParaTs));
      lastParaTs = ts;
      var factor = 1 - Math.exp(-dt / 220);
      pCurX += (pTargetX - pCurX) * factor;
      pCurY += (pTargetY - pCurY) * factor;

      if (Math.hypot(pTargetX - pCurX, pTargetY - pCurY) < 0.0008) {
        pCurX = pTargetX;
        pCurY = pTargetY;
        applyParallaxVars();
        return;
      }
      applyParallaxVars();
      paraRaf = requestAnimationFrame(stepParallax);
    }

    function setParallaxTarget(tx, ty) {
      if (RM) return;
      pTargetX = Math.max(-1, Math.min(1, tx));
      pTargetY = Math.max(-1, Math.min(1, ty));
      if (!paraRaf) {
        lastParaTs = performance.now();
        paraRaf = requestAnimationFrame(stepParallax);
      }
    }

    // Minimalist silk reticle cursor (desktop fine pointer only, skipped under reduced motion)
    var isFinePtr = !!(
      !RM &&
      window.matchMedia &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
    var curRaf = 0;
    var curLastTs = 0;
    var curTX = -100;
    var curTY = -100;
    var curX = -100;
    var curY = -100;
    var curVisible = false;
    var userInteracted = false;

    if (isFinePtr) {
      root.classList.add("has-cursor");
    }

    function stepCursor(ts) {
      curRaf = 0;
      if (!alive || !cursorEl || !isFinePtr) return;
      var dt = Math.min(48, Math.max(4, ts - curLastTs));
      curLastTs = ts;
      var ease = 1 - Math.exp(-dt / 42);
      curX += (curTX - curX) * ease;
      curY += (curTY - curY) * ease;
      cursorEl.style.transform =
        "translate3d(" + curX.toFixed(1) + "px," + curY.toFixed(1) + "px,0)";
      if (Math.hypot(curTX - curX, curTY - curY) > 0.35) {
        curRaf = requestAnimationFrame(stepCursor);
      }
    }

    function moveCursor(clientX, clientY, isHot, isOverUi) {
      if (!isFinePtr || !cursorEl) return;
      curTX = clientX;
      curTY = clientY;
      if (!curVisible) {
        curVisible = true;
        curX = clientX;
        curY = clientY;
        cursorEl.style.transform =
          "translate3d(" + curX.toFixed(1) + "px," + curY.toFixed(1) + "px,0)";
        cursorEl.classList.add("on");
      }
      cursorEl.classList.toggle("is-hot", !!isHot && !isOverUi);
      cursorEl.classList.toggle("is-ui", !!isOverUi);
      if (!curRaf) {
        curLastTs = performance.now();
        curRaf = requestAnimationFrame(stepCursor);
      }
    }

    function hideCursor() {
      curVisible = false;
      if (cursorEl) {
        cursorEl.classList.remove("on", "is-hot", "is-ui");
      }
    }

    // Gentle opening auto-unmask breath across visor (teaches interaction effortlessly)
    function runIntroGlimpse() {
      if (RM || userInteracted || !isPageActive()) return;
      var steps = [
        [618, 268],
        [652, 266],
        [688, 266],
        [724, 268],
        [760, 271],
        [792, 274],
      ];
      prevTrail = null;
      steps.forEach(function (pt, idx) {
        if (idx === 0) {
          paintAtFrame(pt[0], pt[1]);
          return;
        }
        later(function () {
          if (!isPageActive() || userInteracted) return;
          paintAtFrame(pt[0], pt[1]);
          if (idx === steps.length - 1) prevTrail = null;
        }, idx * 55);
      });
    }

    /* ======================================================================
       Hover Tooltip, Connecting Line & Spec Card Overlay
       ====================================================================== */
    var specAnchorFx = 720;
    var specAnchorFy = 320;

    function updateConnector(ax, ay, cardX, cardY, cardW, cardH) {
      if (!connEl || !connLine || !connRing || !connDot) return;
      var tx = cardX + cardW * 0.5 < ax ? cardX + cardW : cardX;
      var ty = Math.max(cardY + 18, Math.min(cardY + cardH - 18, ay));
      connLine.setAttribute("x1", Math.round(ax));
      connLine.setAttribute("y1", Math.round(ay));
      connLine.setAttribute("x2", Math.round(tx));
      connLine.setAttribute("y2", Math.round(ty));
      connRing.setAttribute("cx", Math.round(ax));
      connRing.setAttribute("cy", Math.round(ay));
      connDot.setAttribute("cx", Math.round(ax));
      connDot.setAttribute("cy", Math.round(ay));
    }

    function hideTip() {
      hoverPieceId = null;
      root.classList.remove("is-hover-piece");
      if (tipEl) {
        tipEl.classList.remove("on");
        tipEl.setAttribute("aria-hidden", "true");
      }
    }

    function showTip(pieceId, clientX, clientY) {
      if (!tipEl) return;
      var c = D.getCopy(getLang());
      var pCopy = c.pieces[pieceId];
      if (!pCopy) return;
      hoverPieceId = pieceId;
      root.classList.add("is-hover-piece");
      if (tipName) tipName.textContent = pCopy.title;
      tipEl.classList.add("on");
      tipEl.setAttribute("aria-hidden", "false");

      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;
      var tw = tipEl.offsetWidth || 156;
      var th = tipEl.offsetHeight || 48;
      var x = clientX + 18;
      var y = clientY + 16;
      if (x + tw > vw - 12) x = clientX - tw - 18;
      if (y + th > vh - 12) y = clientY - th - 16;
      x = Math.max(8, x);
      y = Math.max(8, y);
      tipEl.style.transform = "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
    }

    function fillSpecContent(pieceId) {
      if (!specEl) return;
      var c = D.getCopy(getLang());
      var pCopy = c.pieces[pieceId];
      if (!pCopy) return;
      specEl.setAttribute("dir", c.dir);
      if (specName) specName.textContent = pCopy.title;
      if (specClose) specClose.setAttribute("aria-label", c.closeAria);
      if (specList) {
        specList.innerHTML = pCopy.specs
          .map(function (line) {
            return "<li>" + line + "</li>";
          })
          .join("");
      }
      if (specLink) {
        if (pCopy.cta && pCopy.cta.label) {
          specLink.textContent = pCopy.cta.label;
          specLink.setAttribute("data-jump-idx", String(pCopy.cta.jump));
          specLink.hidden = false;
          specLink.removeAttribute("hidden");
        } else {
          specLink.textContent = "";
          specLink.removeAttribute("data-jump-idx");
          specLink.hidden = true;
          specLink.setAttribute("hidden", "");
        }
      }
    }

    function positionSpec(anchorX, anchorY) {
      if (!specEl) return;
      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;
      var sw = specEl.offsetWidth || 260;
      var sh = specEl.offsetHeight || 165;
      var x;
      var y;
      if (vw < 640) {
        x = Math.round((vw - sw) * 0.5);
        y = Math.round(vh - sh - 16);
      } else {
        x = anchorX + 34;
        if (x + sw > vw - 16) x = anchorX - sw - 34;
        y = anchorY - sh * 0.5;
      }
      x = Math.max(12, Math.min(vw - sw - 12, Math.round(x)));
      y = Math.max(12, Math.min(vh - sh - 12, Math.round(y)));
      specEl.style.left = x + "px";
      specEl.style.top = y + "px";
      updateConnector(anchorX, anchorY, x, y, sw, sh);
    }

    function openSpec(pieceId, clientX, clientY) {
      if (!specEl || !pieceId) return;
      var fp = clientToFrame(clientX, clientY);
      openSpecId = pieceId;
      specAnchorFx = fp.x;
      specAnchorFy = fp.y;
      fillSpecContent(pieceId);
      hideTip();
      positionSpec(clientX, clientY);
      specEl.classList.add("on");
      specEl.setAttribute("aria-hidden", "false");
      if (specClose) specClose.removeAttribute("tabindex");
      if (specLink && !specLink.hidden) specLink.removeAttribute("tabindex");
      if (connEl) connEl.classList.add("on");
    }

    function closeSpec() {
      if (!specEl || !openSpecId) return false;
      openSpecId = null;
      specEl.classList.remove("on");
      specEl.setAttribute("aria-hidden", "true");
      if (specClose) specClose.setAttribute("tabindex", "-1");
      if (specLink) specLink.setAttribute("tabindex", "-1");
      if (connEl) connEl.classList.remove("on");
      return true;
    }

    function openPieceByAnchor(pieceId) {
      var found = null;
      for (var i = 0; i < D.PIECES.length; i++) {
        if (D.PIECES[i].id === pieceId) {
          found = D.PIECES[i];
          break;
        }
      }
      var cx = found ? layout.fx + found.anchor.x * layout.s : (window.innerWidth || 1440) * 0.5;
      var cy = found ? layout.fy + found.anchor.y * layout.s : (window.innerHeight || 900) * 0.5;
      openSpec(pieceId, cx, cy);
    }

    /* ======================================================================
       8-Language Sync
       ====================================================================== */
    function syncLanguage() {
      var c = D.getCopy(getLang());
      root.setAttribute("dir", "ltr");
      root.setAttribute("aria-label", c.regionAria);
      if (imgEl) imgEl.setAttribute("alt", c.imgAlt);
      if (logoBtn) logoBtn.setAttribute("aria-label", c.logoAria);
      if (navEl) navEl.setAttribute("aria-label", c.navAria);
      if (navBtns[0]) navBtns[0].textContent = c.nav.story;
      if (navBtns[1]) navBtns[1].textContent = c.nav.projects;
      if (navBtns[2]) navBtns[2].textContent = c.nav.contact;
      if (tag1) tag1.textContent = c.tags[0].label;
      if (tag2) tag2.textContent = c.tags[1].label;
      if (cardEl) cardEl.setAttribute("dir", c.dir);
      if (eyebrowTxt) eyebrowTxt.textContent = c.card.eyebrow;
      if (headlineEl) headlineEl.innerHTML = c.card.headline;
      if (hintEl) hintEl.setAttribute("dir", c.dir);
      if (hintL1) hintL1.textContent = c.hint.line1;
      if (hintL2) hintL2.textContent = c.hint.line2;
      if (tipEl) tipEl.setAttribute("dir", c.dir);
      if (tipSubSpan) tipSubSpan.textContent = c.tip.click;
      if (tipSubEm) tipSubEm.textContent = c.tip.specs;
      if (srNav) srNav.setAttribute("aria-label", c.piecesNavAria);
      srBtns.forEach(function (b) {
        var pid = b.getAttribute("data-piece");
        if (pid && c.pieces[pid]) b.textContent = c.pieces[pid].title;
      });
      if (openSpecId) fillSpecContent(openSpecId);
      if (hoverPieceId && tipName && c.pieces[hoverPieceId]) {
        tipName.textContent = c.pieces[hoverPieceId].title;
      }
      applyLayout();
    }

    /* ======================================================================
       Opening Sequence (Loader -> Slice-Glitch Wipe -> Wordmark -> HUD)
       ====================================================================== */
    var openingStarted = false;

    function finishImmediately() {
      if (openingStarted) return;
      openingStarted = true;
      root.classList.remove("mu-anim");
      root.classList.add("is-done");
      slices.forEach(function (s) {
        s.remove();
      });
      if (ld) {
        ld.remove();
        ld = null;
      }
      applyLayout();
    }

    function isPageActive() {
      return alive && (!pg || pg.classList.contains("open")) && root.isConnected !== false;
    }

    function runOpening(imgA, imgB) {
      if (openingStarted || !isPageActive()) return;
      openingStarted = true;

      if (imgA && imgB) {
        initWebGL(imgA, imgB);
      }

      if (ldBar) ldBar.classList.add("is-full");

      // T = ready + 90ms: loader fades & 10-strip slice-glitch wipe opens
      later(function () {
        if (ld) {
          ld.classList.add("is-fade");
          ld.classList.add("is-wipe");
        }

        // T + 60ms: 6 wordmark slices glitch in
        later(function () {
          slices.forEach(function (sl, idx) {
            sl.style.animationDelay = idx * 18 + "ms";
            sl.classList.add("is-go");
          });
        }, 60);

        // T + 120ms: model fades in from brightness(1.9) contrast(0.6)
        later(function () {
          if (modelEl) modelEl.classList.add("is-in");
          if (glReady) renderGL(performance.now());
        }, 120);

        // T + 180ms & T + 240ms: chevrons slide in
        later(function () {
          if (chevL) chevL.classList.add("is-in");
        }, 180);
        later(function () {
          if (chevTR) chevTR.classList.add("is-in");
        }, 240);

        // T + 360 + i*55ms: HUD & chrome settle in exact order
        rvOrder.forEach(function (el, idx) {
          if (!el) return;
          later(
            function () {
              el.classList.add("is-in");
            },
            360 + idx * 55
          );
        });

        // T + 440ms: solid wordmark appears
        later(function () {
          if (bandEl) bandEl.classList.add("is-on");
        }, 440);

        // T + 520ms: remove 6 glitch slices
        later(function () {
          slices.forEach(function (s) {
            s.remove();
          });
        }, 520);

        // T + 700ms: remove loader from DOM
        later(function () {
          if (ld) {
            ld.remove();
            ld = null;
          }
        }, 700);

        // T + 780ms: gentle editorial auto-unmask breath across visor
        later(function () {
          runIntroGlimpse();
        }, 780);

        // Settle done state after last HUD element completes
        later(function () {
          root.classList.add("is-done");
          root.classList.remove("mu-anim");
          applyLayout();
        }, 1450);
      }, 90);
    }

    function loadImage(src) {
      return new Promise(function (resolve) {
        var im = new Image();
        if (/^https?:\/\//i.test(src)) {
          im.crossOrigin = "anonymous";
        }
        var settled = false;
        function done(ok) {
          if (settled) return;
          settled = true;
          resolve(ok ? im : null);
        }
        im.onload = function () {
          done(true);
        };
        im.onerror = function () {
          done(false);
        };
        cleanups.push(function () {
          im.onload = null;
          im.onerror = null;
        });
        im.src = src;
        if (im.complete && im.naturalWidth > 0) {
          done(true);
        }
      });
    }

    function loadFonts() {
      if (!document.fonts || typeof document.fonts.load !== "function") {
        return Promise.resolve();
      }
      var loads = [];
      var specs = [
        '400 48px "Silkscreen"',
        '900 expanded 120px "Archivo"',
        '600 32px "Sora"',
        '700 12px "JetBrains Mono"',
      ];
      for (var i = 0; i < specs.length; i++) {
        try {
          loads.push(document.fonts.load(specs[i]).catch(function () {}));
        } catch (_) {}
      }
      var cap = new Promise(function (res) {
        later(res, 900);
      });
      return Promise.race([Promise.all(loads), cap]);
    }

    /* ======================================================================
       Event Bindings
       ====================================================================== */
    bind(root, "pointerdown", function (e) {
      if (
        e.target &&
        e.target.closest &&
        e.target.closest(".mu-logo, .mu-nav, .mu-spec, .mu-tag, .mu-sr-pieces")
      ) {
        return;
      }
      var pType = e.pointerType || "mouse";
      downInfo = {
        x: e.clientX,
        y: e.clientY,
        pointerType: pType,
        dragged: false,
      };
      if (pType !== "mouse") {
        prevTrail = null;
        var f = clientToFrame(e.clientX, e.clientY);
        paintAtFrame(f.x, f.y);
        var vw = window.innerWidth || 1440;
        var vh = window.innerHeight || 900;
        setParallaxTarget((e.clientX / vw) * 2 - 1, (e.clientY / vh) * 2 - 1);
      }
    });

    bind(root, "pointermove", function (e) {
      var pType = e.pointerType || "mouse";
      var vw = window.innerWidth || 1440;
      var vh = window.innerHeight || 900;

      if (downInfo && Math.hypot(e.clientX - downInfo.x, e.clientY - downInfo.y) > 10) {
        downInfo.dragged = true;
      }

      if (pType === "mouse" || downInfo) {
        setParallaxTarget((e.clientX / vw) * 2 - 1, (e.clientY / vh) * 2 - 1);
      }

      var overUi =
        e.target &&
        e.target.closest &&
        e.target.closest(".mu-logo, .mu-nav, .mu-card, .mu-hint, .mu-spec, .mu-tag, .mu-sr-pieces");

      var f = clientToFrame(e.clientX, e.clientY);
      if (pType === "mouse" || downInfo) {
        paintAtFrame(f.x, f.y);
      }

      if (pType === "mouse") {
        userInteracted = true;
        if (overUi) {
          hideTip();
          moveCursor(e.clientX, e.clientY, false, true);
        } else {
          var hit = D.hitTest(f.x, f.y);
          moveCursor(e.clientX, e.clientY, !!hit, false);
          if (hit && !openSpecId) showTip(hit, e.clientX, e.clientY);
          else hideTip();
        }
      } else if (downInfo) {
        userInteracted = true;
      }
    });

    bind(root, "pointerup", function (e) {
      var info = downInfo;
      downInfo = null;
      var pType = (info && info.pointerType) || e.pointerType || "mouse";
      if (pType !== "mouse") {
        prevTrail = null;
        setParallaxTarget(0, 0);
      }

      if (
        e.target &&
        e.target.closest &&
        e.target.closest(".mu-logo, .mu-nav, .mu-card, .mu-hint, .mu-spec, .mu-tag, .mu-sr-pieces")
      ) {
        return;
      }

      if (info && info.dragged) return;

      var f = clientToFrame(e.clientX, e.clientY);
      var hit = D.hitTest(f.x, f.y);
      if (hit) {
        openSpec(hit, e.clientX, e.clientY);
      } else {
        closeSpec();
      }
    });

    bind(root, "pointercancel", function () {
      downInfo = null;
      prevTrail = null;
      setParallaxTarget(0, 0);
    });

    bind(root, "pointerleave", function () {
      prevTrail = null;
      hideTip();
      hideCursor();
      setParallaxTarget(0, 0);
    });

    // Logo -> Home
    bind(logoBtn, "click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (typeof window.zkClosePage === "function") window.zkClosePage();
    });

    // Top Nav -> Portfolio pages
    navBtns.forEach(function (btn) {
      bind(btn, "click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var target = parseInt(btn.getAttribute("data-jump-idx"), 10);
        if (!isNaN(target) && typeof window.zkJumpPage === "function") {
          window.zkJumpPage(target);
        }
      });
    });

    // Kit Tags -> Direct Spec Card
    [tag1, tag2].forEach(function (tagEl) {
      bind(tagEl, "click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var pid = tagEl.getAttribute("data-piece");
        if (pid) openPieceByAnchor(pid);
      });
    });

    // Keyboard-accessible SR Hotspot buttons
    srBtns.forEach(function (btn) {
      bind(btn, "click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        var pid = btn.getAttribute("data-piece");
        if (pid) openPieceByAnchor(pid);
      });
    });

    // Spec close & CTA action buttons
    bind(specClose, "click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      closeSpec();
    });
    bind(specLink, "click", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var target = parseInt(specLink.getAttribute("data-jump-idx"), 10);
      if (!isNaN(target) && typeof window.zkJumpPage === "function") {
        window.zkJumpPage(target);
      }
    });

    // Live 8-language switch
    bind(window, "zk-lang", syncLanguage);

    // Recover gracefully if GPU loses WebGL context or tab resumes
    bind(glCanvas, "webglcontextlost", function (e) {
      if (e && typeof e.preventDefault === "function") e.preventDefault();
      glReady = false;
      if (modelEl) modelEl.classList.remove("gl");
    });
    bind(document, "visibilitychange", function () {
      if (alive && glReady && document.visibilityState === "visible") {
        renderGL(performance.now());
      }
    });

    // Resize & ResizeObserver
    function scheduleResize() {
      if (resizeRaf || !alive) return;
      resizeRaf = requestAnimationFrame(function () {
        resizeRaf = 0;
        if (!alive) return;
        applyLayout();
      });
    }
    bind(window, "resize", scheduleResize, { passive: true });
    var ro = null;
    if (typeof window.ResizeObserver === "function") {
      ro = new window.ResizeObserver(scheduleResize);
      ro.observe(root);
      cleanups.push(function () {
        try {
          ro.disconnect();
        } catch (_) {}
      });
    }

    // Escape key hook used by js/carousel.js on cur === 2
    function handleMeEscape() {
      if (closeSpec()) return;
      if (typeof window.zkClosePage === "function") window.zkClosePage();
    }
    window.__zkMeExitHome = handleMeEscape;

    // Debug/inspection read-only helper
    window.__zkMeUnmaskDebug = function () {
      return {
        isWebGL: glReady,
        tier: layout.tier,
        s: layout.s,
        k: layout.k,
        openSpecId: openSpecId,
        energy: trailEnergy,
      };
    };

    /* ======================================================================
       Boot Sequence
       ====================================================================== */
    applyLayout();

    if (RM) {
      finishImmediately();
    } else {
      root.classList.add("mu-anim");
      // Kick 0 -> 0.8 progress bar on next frame
      bootRaf = requestAnimationFrame(function () {
        bootRaf = 0;
        if (!alive) return;
        if (ldBar) ldBar.classList.add("is-mid");
      });

      var minWait = new Promise(function (res) {
        later(res, 420);
      });

      Promise.all([
        loadImage(D.ASSETS.masked),
        loadImage(D.ASSETS.open),
        loadFonts(),
        minWait,
      ]).then(function (results) {
        if (!isPageActive()) return;
        runOpening(results[0], results[1]);
      });

      // 5s failsafe forces reveal & removes loader if anything stalls
      later(function () {
        if (!openingStarted) {
          finishImmediately();
        }
      }, 5000);
    }

    /* ======================================================================
       Deterministic Teardown on Page Exit
       ====================================================================== */
    return function cleanupMeUnmask() {
      alive = false;
      document.body.classList.remove("mu-active");
      if (window.__zkMeExitHome === handleMeEscape) window.__zkMeExitHome = null;
      if (window.__zkMeUnmaskDebug) window.__zkMeUnmaskDebug = null;

      timers.forEach(function (id) {
        clearTimeout(id);
      });
      timers.length = 0;

      if (trailRaf) {
        cancelAnimationFrame(trailRaf);
        trailRaf = 0;
      }
      if (paraRaf) {
        cancelAnimationFrame(paraRaf);
        paraRaf = 0;
      }
      if (resizeRaf) {
        cancelAnimationFrame(resizeRaf);
        resizeRaf = 0;
      }
      if (bootRaf) {
        cancelAnimationFrame(bootRaf);
        bootRaf = 0;
      }
      if (fbRaf) {
        cancelAnimationFrame(fbRaf);
        fbRaf = 0;
      }
      if (curRaf) {
        cancelAnimationFrame(curRaf);
        curRaf = 0;
      }

      cleanups.forEach(function (fn) {
        try {
          fn();
        } catch (_) {}
      });
      cleanups.length = 0;

      if (gl) {
        disposeWebGL();
        try {
          var loseExt = gl.getExtension("WEBGL_lose_context");
          if (loseExt) loseExt.loseContext();
        } catch (_) {}
        gl = null;
      }
      glReady = false;
      trailCanvas = null;
      trailCtx = null;
    };
  });
})();
