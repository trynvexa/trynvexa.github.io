/* ==========================================================================
   js/music-data.js — Record Wall 44-Album Catalog, Interleaver & Sleeve SVGs
   Zero-dependency ES5/ES6 IIFE exporting window.ZKMusicData
   ========================================================================== */
(function () {
  var ASSETS = {
    room: "assets/music/room.webp",
    avatar: "assets/music/avatar.webp",
  };

  var ILLUSTRATED_RAW = [
    {
      title: "Golden Roots",
      artist: "M. Zikri",
      year: 2016,
      color: "#f2d312",
      grade: "VG+",
      price: 450,
      firstTrack: "Kota Medan Dawn",
      coverSrc: "assets/music/cover-01.webp",
    },
    {
      title: "Deep Dive UI",
      artist: "Trynvexa",
      year: 2025,
      color: "#d8ccb0",
      grade: "NM",
      price: 420,
      firstTrack: "Laptop Screen Portal",
      coverSrc: "assets/music/cover-02.webp",
    },
    {
      title: "Grand Estate",
      artist: "Zikri Studio",
      year: 2026,
      color: "#2c8c84",
      grade: "NM",
      price: 460,
      firstTrack: "Double-Height Sun",
      coverSrc: "assets/music/cover-03.webp",
    },
    {
      title: "RUDE!",
      artist: "Hearts2Hearts",
      year: 2025,
      color: "#e7c2c3",
      grade: "M",
      price: 520,
      firstTrack: "Midnight Encore",
      coverSrc: "assets/music/cover-04.webp",
    },
    {
      title: "Morning Commute",
      artist: "SMK Mandiri · RPL",
      year: 2025,
      color: "#ee4f4d",
      grade: "VG+",
      price: 390,
      firstTrack: "Blue Jacket Ride",
      coverSrc: "assets/music/cover-05.webp",
    },
    {
      title: "Profile in Code",
      artist: "M. Zikri Al-Bukhori",
      year: 2026,
      color: "#18181a",
      grade: "NM",
      price: 540,
      firstTrack: "Medan · Front-End",
      coverSrc: "assets/music/cover-06.webp",
    },
    {
      title: "Cardistry No. 08",
      artist: "Trynvexa Lab",
      year: 2026,
      color: "#d65f2a",
      grade: "VG",
      price: 360,
      firstTrack: "Radial Wheel Spin",
      coverSrc: "assets/music/cover-07.webp",
    },
    {
      title: "DigitalCODE Shift",
      artist: "Zikri · PKL",
      year: 2026,
      color: "#222a6c",
      grade: "M",
      price: 560,
      firstTrack: "After-Hours Deploy",
      coverSrc: "assets/music/cover-08.webp",
    },
    {
      title: "Runway Spectrum",
      artist: "Zikri Lookbook",
      year: 2026,
      color: "#d61f5b",
      grade: "NM",
      price: 440,
      firstTrack: "Editorial Motion",
      coverSrc: "assets/music/cover-09.webp",
    },
    {
      title: "Frame Gallery",
      artist: "Medan Analog",
      year: 2024,
      color: "#b6995c",
      grade: "VG+",
      price: 380,
      firstTrack: "35mm Viewfinder",
      coverSrc: "assets/music/cover-10.webp",
    },
    {
      title: "BAD / Drip",
      artist: "ATEEZ · Zikri Pick",
      year: 2025,
      color: "#c5141d",
      grade: "NM",
      price: 490,
      firstTrack: "Red Stage Pulse",
      coverSrc: "assets/music/cover-11.webp",
    },
    {
      title: "Skill Orbit",
      artist: "WebGL & CSS3",
      year: 2026,
      color: "#0d0d0f",
      grade: "VG+",
      price: 410,
      firstTrack: "Carrier Sine Wave",
      coverSrc: "assets/music/cover-12.webp",
    },
  ];

  var PLAIN_RAW = [
    { title: "BANG BANG BANG", artist: "BIGBANG", color: "#3d6b8e", firstTrack: "Electro Anthem" },
    { title: "Mono Living", artist: "Zikri & CSS", color: "#8a9a5b", firstTrack: "Modular Grid" },
    { title: "REDRED", artist: "CORTIS", color: "#e08a2e", firstTrack: "Alt Hip-Hop Loop" },
    { title: "Kopi Susu Malam", artist: "Medan Late", color: "#5c4a3d", firstTrack: "WIB 01:40" },
    { title: "Bloody Paradise", artist: "ENHYPEN", color: "#1f4e5f", firstTrack: "Dark Synth Cut" },
    { title: "Sweet Heaven", artist: "Trynvexa UI", color: "#d9a441", firstTrack: "Artisan Glaze" },
    { title: "Red Thread", artist: "Six Chapters", color: "#b23a48", firstTrack: "Akar Medan" },
    { title: "Zero Build Step", artist: "Vanilla JS", color: "#6c757d", firstTrack: "Native DOM" },
    { title: "Compute AI", artist: "Zikri Builds", color: "#6a3d9a", firstTrack: "Agent Console" },
    {
      title: "Sumatra Breeze",
      artist: "Utara Sound",
      color: "#3a5a40",
      firstTrack: "Rain on Zinc",
    },
    {
      title: "Three.js Shaders",
      artist: "WebGL Bench",
      color: "#7fb7be",
      firstTrack: "Vertex Drift",
    },
    { title: "Clean Commits", artist: "trynvexa", color: "#e9e2d0", firstTrack: "Main Branch" },
    {
      title: "Zikri's Depot",
      artist: "Gantry 122",
      color: "#c1440e",
      firstTrack: "Cargo Container",
    },
    { title: "GiGi Energy", artist: "Gen-Z Pop", color: "#f0a6ca", firstTrack: "Citrus Spark" },
    {
      title: "WIB Midnight",
      artist: "Medan Studio",
      color: "#14213d",
      firstTrack: "Quiet Keyboard",
    },
    { title: "Anime Room", artist: "Lo-Fi Desk", color: "#2a9d8f", firstTrack: "Ceiling Lantern" },
    { title: "Ramen Midnight", artist: "Taste Lab", color: "#9c6644", firstTrack: "Rich Broth" },
    { title: "RPL Bench", artist: "SMK Mandiri", color: "#577590", firstTrack: "Lab Bell" },
    { title: "Taste Lab", artist: "Zikri Kitchen", color: "#f3722c", firstTrack: "Lazy Susan" },
    {
      title: "Tailwind Tokens",
      artist: "Design System",
      color: "#a7c957",
      firstTrack: "Spacing Scale",
    },
    {
      title: "Holographic ID",
      artist: "Contact Card",
      color: "#4a4e69",
      firstTrack: "Prismatic Foil",
    },
    { title: "GSAP Motion", artist: "Easing Lab", color: "#e63946", firstTrack: "Spring Settle" },
    { title: "Soft Focus", artist: "Medan Dusk", color: "#cdb4db", firstTrack: "Lilac Sky" },
    {
      title: "Mascot Buddy",
      artist: "Zikri Companion",
      color: "#ffb703",
      firstTrack: "Hop & Wave",
    },
    {
      title: "DigitalCODE Desk",
      artist: "PKL Sessions",
      color: "#264653",
      firstTrack: "Morning Standup",
    },
    { title: "Manga Home", artist: "JP Edition", color: "#ff8fab", firstTrack: "Ink Halftone" },
    {
      title: "Sunset Ringroad",
      artist: "Medan West",
      color: "#606c38",
      firstTrack: "Orange Clouds",
    },
    {
      title: "ATEEZ Encore",
      artist: "Performance Tape",
      color: "#22223b",
      firstTrack: "Stage Lights",
    },
    { title: "Pixel & Ink", artist: "UI Sketchbook", color: "#bc6c25", firstTrack: "Wireframe 01" },
    {
      title: "View Transition",
      artist: "Browser API",
      color: "#48cae4",
      firstTrack: "Glass Shatter",
    },
    {
      title: "Aisyiyah Roots",
      artist: "Early Notes",
      color: "#7f5539",
      firstTrack: "First Trophy",
    },
    { title: "White Wall", artist: "M. Zikri", color: "#e5e5e5", firstTrack: "Living Room" },
  ];

  var GRADES = ["VG+", "NM", "VG", "M"];

  function parseHex(hex) {
    var h = String(hex || "#17181c")
      .replace("#", "")
      .trim();
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return [23, 24, 28];
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function isLightColor(hex) {
    var rgb = parseHex(hex);
    var lum = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
    return lum > 0.58;
  }

  function shadeColor(hex, delta) {
    var rgb = parseHex(hex);
    var out = rgb.map(function (c) {
      var v = delta >= 0 ? c + (255 - c) * delta : c * (1 + delta);
      return Math.max(0, Math.min(255, Math.round(v)));
    });
    return (
      "#" +
      out
        .map(function (c) {
          return ("0" + c.toString(16)).slice(-2);
        })
        .join("")
    );
  }

  function escXml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function seeded01(seed) {
    var x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  function spineMetrics(shelfIndex) {
    var h = 101 + Math.round(seeded01(shelfIndex * 3 + 11) * 10);
    var lean = Number(((seeded01(shelfIndex * 7 + 29) * 2 - 1) * 0.85).toFixed(2));
    return { height: h, leanDeg: lean };
  }

  function buildMotifSvg(motifIndex, shade) {
    var parts = [];
    if (motifIndex === 0) {
      // Concentric rings
      parts.push('<g data-motif="rings" fill="none" stroke="' + shade + '" stroke-width="2">');
      var radii = [22, 42, 62, 82, 102, 122];
      for (var r = 0; r < radii.length; r++) {
        parts.push('<circle cx="130" cy="134" r="' + radii[r] + '"/>');
      }
      parts.push("</g>");
    } else if (motifIndex === 1) {
      // Diagonal stripes
      parts.push('<g data-motif="stripes" stroke="' + shade + '" stroke-width="11">');
      for (var x = -120; x <= 320; x += 28) {
        parts.push('<line x1="' + x + '" y1="280" x2="' + (x + 220) + '" y2="-20"/>');
      }
      parts.push("</g>");
    } else if (motifIndex === 2) {
      // Sun disc over a horizon band
      parts.push('<g data-motif="sun-horizon" fill="' + shade + '">');
      parts.push('<circle cx="130" cy="126" r="46"/>');
      parts.push('<rect x="0" y="164" width="260" height="44"/>');
      parts.push('<rect x="0" y="214" width="260" height="8" opacity="0.65"/>');
      parts.push("</g>");
    } else if (motifIndex === 3) {
      // Grid of dots of varying size
      parts.push('<g data-motif="dot-grid" fill="' + shade + '">');
      for (var row = 0; row < 5; row++) {
        for (var col = 0; col < 5; col++) {
          var cx = 42 + col * 44;
          var cy = 62 + row * 34;
          var dist = Math.abs(col - 2) + Math.abs(row - 2);
          var rad = Math.max(3, 11 - dist * 1.8).toFixed(1);
          parts.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + rad + '"/>');
        }
      }
      parts.push("</g>");
    } else {
      // Row of rounded waveform bars
      var heights = [28, 54, 86, 48, 104, 72, 118, 64, 92, 46, 76, 36];
      parts.push('<g data-motif="waveform" fill="' + shade + '">');
      for (var b = 0; b < heights.length; b++) {
        var bh = heights[b];
        var bx = 26 + b * 18;
        var by = Math.round(134 - bh / 2);
        parts.push('<rect x="' + bx + '" y="' + by + '" width="10" height="' + bh + '" rx="5"/>');
      }
      parts.push("</g>");
    }
    return parts.join("");
  }

  function buildPlainSleeveDataUri(album) {
    var light = isLightColor(album.color);
    var fg = light ? "#17181c" : "#f6f3ec";
    var motifShade = shadeColor(album.color, light ? -0.14 : 0.16);
    var artistUp = escXml(album.artist.toUpperCase());
    var yearStr = escXml(String(album.year));
    var titleStr = escXml(album.title);
    var titleSize = album.title.length > 16 ? 19 : 22;

    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 260" width="260" height="260">' +
      '<rect width="260" height="260" fill="' +
      album.color +
      '"/>' +
      buildMotifSvg(album.motifIndex, motifShade) +
      '<text x="18" y="30" fill="' +
      fg +
      '" font-family="Manrope, Helvetica Neue, Arial, sans-serif" font-size="11" font-weight="800" letter-spacing="0.08em">' +
      artistUp +
      "</text>" +
      '<text x="242" y="30" text-anchor="end" fill="' +
      fg +
      '" opacity="0.72" font-family="JetBrains Mono, ui-monospace, Menlo, monospace" font-size="10" font-weight="500">' +
      yearStr +
      "</text>" +
      '<text x="18" y="238" fill="' +
      fg +
      '" font-family="Manrope, Helvetica Neue, Arial, sans-serif" font-size="' +
      titleSize +
      '" font-weight="800" letter-spacing="-0.03em">' +
      titleStr +
      "</text>" +
      "</svg>";

    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  // Warm root MIDI notes (C3..B3) and 6-note hexatonic scales (semitones from root)
  var ROOT_MIDIS = [48, 50, 52, 53, 55, 57, 58, 49, 51, 54, 56, 59];
  var SCALES = [
    [0, 2, 4, 7, 9, 12], // Major hexatonic
    [0, 3, 5, 7, 10, 12], // Minor hexatonic
    [0, 2, 5, 7, 9, 14], // Suspended warm 9th
    [0, 3, 7, 9, 10, 14], // Dorian color
  ];
  var ORDERS = [
    [0, 2, 4, 5, 3, 1],
    [0, 1, 3, 5, 4, 2],
    [0, 3, 2, 5, 1, 4],
    [0, 4, 2, 1, 5, 3],
    [2, 0, 3, 4, 5, 1],
    [1, 3, 0, 4, 2, 5],
    [0, 2, 5, 3, 4, 1],
    [3, 1, 4, 0, 5, 2],
    [0, 5, 3, 2, 4, 1],
    [4, 2, 0, 3, 1, 5],
    [0, 1, 4, 2, 5, 3],
  ];

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function deriveAudioRecipe(shelfIndex) {
    var idx = ((shelfIndex % 44) + 44) % 44;
    var rootMidi = ROOT_MIDIS[idx % ROOT_MIDIS.length];
    var scale = SCALES[Math.floor(idx / 11) % SCALES.length];
    var order = ORDERS[idx % ORDERS.length].slice();
    var rootHz = midiToHz(rootMidi);
    var padFreqs = [
      midiToHz(rootMidi),
      midiToHz(rootMidi + scale[2]),
      midiToHz(rootMidi + scale[3]),
    ];
    var scaleFreqs = scale.map(function (st) {
      return midiToHz(rootMidi + 12 + st);
    });
    var stepMs = 240 + ((idx * 19 + 13) % 210);
    return {
      rootHz: Number(rootHz.toFixed(2)),
      padFreqs: padFreqs,
      scaleFreqs: scaleFreqs,
      order: order,
      stepMs: stepMs,
    };
  }

  var ILLUSTRATED = ILLUSTRATED_RAW.map(function (item, idx) {
    var light = isLightColor(item.color);
    return {
      id: "ill-" + (idx + 1),
      kind: "illustrated",
      illustratedIndex: idx,
      plainIndex: -1,
      motifIndex: -1,
      shelfIndex: -1,
      title: item.title,
      artist: item.artist,
      year: item.year,
      color: item.color,
      labelColor: shadeColor(item.color, light ? -0.1 : 0.08),
      grade: item.grade,
      price: item.price,
      priceLabel: "Rp " + item.price + "K",
      firstTrack: item.firstTrack,
      coverSrc: item.coverSrc,
      isLight: light,
      textColor: light ? "#17181c" : "#f6f3ec",
      height: 106,
      leanDeg: 0,
      audio: null,
    };
  });

  var PLAIN = PLAIN_RAW.map(function (item, p) {
    var light = isLightColor(item.color);
    var rec = {
      id: "pln-" + (p + 1),
      kind: "plain",
      illustratedIndex: -1,
      plainIndex: p,
      motifIndex: p % 5,
      shelfIndex: -1,
      title: item.title,
      artist: item.artist,
      year: 2010 + (p % 17),
      color: item.color,
      labelColor: shadeColor(item.color, light ? -0.1 : 0.08),
      grade: GRADES[p % GRADES.length],
      price: 260 + ((p * 30 + 20) % 300),
      priceLabel: "Rp " + (260 + ((p * 30 + 20) % 300)) + "K",
      firstTrack: item.firstTrack,
      coverSrc: "",
      isLight: light,
      textColor: light ? "#17181c" : "#f6f3ec",
      height: 106,
      leanDeg: 0,
      audio: null,
    };
    rec.coverSrc = buildPlainSleeveDataUri(rec);
    return rec;
  });

  // Interleave 12 illustrated + 32 plain:
  // Each illustrated album followed by 3 plain albums, every 3rd one by 2 (8*3 + 4*2 = 32)
  var SHELF = [];
  var plainCursor = 0;
  for (var i = 0; i < ILLUSTRATED.length; i++) {
    SHELF.push(ILLUSTRATED[i]);
    var followCount = i % 3 === 2 ? 2 : 3;
    for (var f = 0; f < followCount; f++) {
      if (plainCursor < PLAIN.length) {
        SHELF.push(PLAIN[plainCursor++]);
      }
    }
  }

  for (var s = 0; s < SHELF.length; s++) {
    var m = spineMetrics(s);
    SHELF[s].shelfIndex = s;
    SHELF[s].height = m.height;
    SHELF[s].leanDeg = m.leanDeg;
    SHELF[s].audio = deriveAudioRecipe(s);
  }

  window.ZKMusicData = {
    ASSETS: ASSETS,
    ILLUSTRATED: ILLUSTRATED,
    PLAIN: PLAIN,
    SHELF: SHELF,
    isLightColor: isLightColor,
    shadeColor: shadeColor,
    buildPlainSleeveDataUri: buildPlainSleeveDataUri,
    deriveAudioRecipe: deriveAudioRecipe,
  };
})();
