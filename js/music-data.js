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
      title: "Cautionary Bloom",
      artist: "Odessa Vale",
      year: 2017,
      color: "#f2d312",
      grade: "VG+",
      price: 30,
      firstTrack: "Moth Season",
      coverSrc: "assets/music/cover-01.webp",
    },
    {
      title: "Salt Arcade",
      artist: "The Paper Moths",
      year: 2011,
      color: "#d8ccb0",
      grade: "NM",
      price: 26,
      firstTrack: "Low Tide Hymn",
      coverSrc: "assets/music/cover-02.webp",
    },
    {
      title: "Mesa Hours",
      artist: "Lumen Kato",
      year: 2019,
      color: "#2c8c84",
      grade: "NM",
      price: 28,
      firstTrack: "Dry Lightning",
      coverSrc: "assets/music/cover-03.webp",
    },
    {
      title: "Slow Orbit",
      artist: "Wren Halloway",
      year: 2021,
      color: "#e7c2c3",
      grade: "M",
      price: 34,
      firstTrack: "Apogee",
      coverSrc: "assets/music/cover-04.webp",
    },
    {
      title: "Third Summer",
      artist: "Kid Meridian",
      year: 2016,
      color: "#ee4f4d",
      grade: "VG+",
      price: 24,
      firstTrack: "Blue Jacket",
      coverSrc: "assets/music/cover-05.webp",
    },
    {
      title: "Profile in Grey",
      artist: "Imani Rhodes",
      year: 2014,
      color: "#18181a",
      grade: "NM",
      price: 32,
      firstTrack: "Upturned",
      coverSrc: "assets/music/cover-06.webp",
    },
    {
      title: "Kaleido",
      artist: "Sable Arcade",
      year: 2009,
      color: "#d65f2a",
      grade: "VG",
      price: 19,
      firstTrack: "Diamond Eyes",
      coverSrc: "assets/music/cover-07.webp",
    },
    {
      title: "Night Swim",
      artist: "Nova Tern",
      year: 2022,
      color: "#222a6c",
      grade: "M",
      price: 36,
      firstTrack: "Portal",
      coverSrc: "assets/music/cover-08.webp",
    },
    {
      title: "Soft Machines",
      artist: "Halcyon Dept",
      year: 2018,
      color: "#d61f5b",
      grade: "NM",
      price: 27,
      firstTrack: "Bloomfilter",
      coverSrc: "assets/music/cover-09.webp",
    },
    {
      title: "Field Recordings",
      artist: "Marlo Finch",
      year: 2013,
      color: "#b6995c",
      grade: "VG+",
      price: 22,
      firstTrack: "Bare Tree",
      coverSrc: "assets/music/cover-10.webp",
    },
    {
      title: "Red Room",
      artist: "Ottoline",
      year: 2020,
      color: "#c5141d",
      grade: "NM",
      price: 29,
      firstTrack: "Eyes Closed",
      coverSrc: "assets/music/cover-11.webp",
    },
    {
      title: "Static Bloom",
      artist: "Glass Canyon",
      year: 2015,
      color: "#0d0d0f",
      grade: "VG+",
      price: 25,
      firstTrack: "Carrier Wave",
      coverSrc: "assets/music/cover-12.webp",
    },
  ];

  var PLAIN_RAW = [
    { title: "Harbour Lights", artist: "Tessa Quill", color: "#3d6b8e", firstTrack: "Breakwater" },
    {
      title: "Paper Planets",
      artist: "Moss & Ivory",
      color: "#8a9a5b",
      firstTrack: "Orchard Orbit",
    },
    { title: "Good Static", artist: "Rue Calder", color: "#e08a2e", firstTrack: "Warm Bias" },
    { title: "Lowlands", artist: "The Fennel Club", color: "#5c4a3d", firstTrack: "Peat Smoke" },
    { title: "Undertow", artist: "Mira Sol", color: "#1f4e5f", firstTrack: "Deep Shelf" },
    {
      title: "Golden Hour Tapes",
      artist: "Bo Lindqvist",
      color: "#d9a441",
      firstTrack: "Reel Four",
    },
    { title: "After the Parade", artist: "June Okafor", color: "#b23a48", firstTrack: "Confetti" },
    { title: "Small Engines", artist: "Pilot Year", color: "#6c757d", firstTrack: "Idle Hum" },
    { title: "Velvet Static", artist: "Anouk Vey", color: "#6a3d9a", firstTrack: "Plush Signal" },
    { title: "Northern Rooms", artist: "Hollis Park", color: "#3a5a40", firstTrack: "Pine Window" },
    { title: "Saltwater Hymns", artist: "Dune Choir", color: "#7fb7be", firstTrack: "Whitecaps" },
    { title: "Plain Language", artist: "Ada Brandt", color: "#e9e2d0", firstTrack: "Short Vowel" },
    { title: "Long Division", artist: "Kestrel Hours", color: "#c1440e", firstTrack: "Remainder" },
    { title: "Second Light", artist: "Yuki Marrow", color: "#f0a6ca", firstTrack: "Pink Hour" },
    { title: "Night Buses", artist: "Tom Ferrant", color: "#14213d", firstTrack: "Last Stop" },
    { title: "Green Room", artist: "Sunday Static", color: "#2a9d8f", firstTrack: "Before Cue" },
    { title: "Loose Change", artist: "Petra Vale", color: "#9c6644", firstTrack: "Copper Coins" },
    {
      title: "Halfway Houses",
      artist: "The Quiet Sea",
      color: "#577590",
      firstTrack: "Midchannel",
    },
    { title: "Tangerine Sky", artist: "Lola Beck", color: "#f3722c", firstTrack: "Citrus Dusk" },
    { title: "Open Windows", artist: "Arlo Senn", color: "#a7c957", firstTrack: "Crossbreeze" },
    { title: "Minor Planets", artist: "Odd Numbers", color: "#4a4e69", firstTrack: "Ceres Drift" },
    { title: "Paper Tigers", artist: "Ines Roux", color: "#e63946", firstTrack: "Folded Claw" },
    { title: "Slow Dissolve", artist: "Hana Whit", color: "#cdb4db", firstTrack: "Soft Focus" },
    { title: "Bright Corners", artist: "Field Day", color: "#ffb703", firstTrack: "Sunlit Step" },
    { title: "Cold Harbour", artist: "Elias Rook", color: "#264653", firstTrack: "Iron Pier" },
    { title: "Sugar Glass", artist: "Mono Lake", color: "#ff8fab", firstTrack: "Spun Pane" },
    { title: "The Long Way", artist: "Cass Arden", color: "#606c38", firstTrack: "Ridge Road" },
    { title: "Quiet Riot Act", artist: "Vera Lune", color: "#22223b", firstTrack: "Whisper Rule" },
    { title: "Tin Roof", artist: "Delta Fold", color: "#bc6c25", firstTrack: "First Rain" },
    { title: "Swimmers", artist: "Oslo Fern", color: "#48cae4", firstTrack: "Fjord Wake" },
    { title: "Homecoming", artist: "Nell Travers", color: "#7f5539", firstTrack: "Porch Lamp" },
    { title: "Parallels", artist: "Atlas Minor", color: "#e5e5e5", firstTrack: "Twin Lines" },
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

  function relLuminance(rgb) {
    var lin = rgb.map(function (c) {
      var v = c / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
  }

  var LUM_INK = relLuminance([23, 24, 28]);
  var LUM_CREAM = relLuminance([246, 243, 236]);
  var LUM_CUTOFF = Math.sqrt((LUM_INK + 0.05) * (LUM_CREAM + 0.05)) - 0.05;

  function isLightColor(hex) {
    return relLuminance(parseHex(hex)) > LUM_CUTOFF;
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
      year: 1998 + (p % 28),
      color: item.color,
      labelColor: shadeColor(item.color, light ? -0.1 : 0.08),
      grade: GRADES[p % GRADES.length],
      price: 14 + ((p * 7 + 5) % 23),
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
