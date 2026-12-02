/* ==========================================================================
   me-unmask-data.js — Pure Data, Hotspot Hit-Testing, 3-Tier Layout Math
   & 8-Language Copy for ZIKRI — Unmask Trail Hero (Page p2)
   No DOM mutations, no WebGL dependency.
   ========================================================================== */
(function () {
  "use strict";

  var ASSETS = {
    masked: "assets/me/zikri-masked.webp",
    open: "assets/me/zikri-open.webp",
    contour: "assets/me/contour.svg",
  };

  var FRAME = {
    width: 1440,
    height: 900,
    modelTop: -28,
    modelHeight: 956,
  };

  var PARALLAX_DEPTHS = {
    chev: 24,
    tags: 20,
    deco: 18,
    wm: 14,
    glass: 9,
    tex: 8,
    hud: 7,
  };

  var WORDMARK_BASE = {
    font: 356,
    left: 70,
    top: 94,
    inkSpan: 1280,
  };

  // Ordered priority list matching calibrated Zikri portrait in 1440x900 frame coords
  var PIECES = [
    {
      id: "visor",
      anchor: { x: 705, y: 268 },
      test: function (x, y) {
        return x >= 580 && x <= 830 && y >= 214 && y <= 321;
      },
    },
    {
      id: "mask",
      anchor: { x: 705, y: 374 },
      test: function (x, y) {
        return x >= 589 && x <= 821 && y >= 312 && y <= 437;
      },
    },
    {
      id: "hood",
      anchor: { x: 705, y: 155 },
      test: function (x, y) {
        var dx = (x - 705) / 188;
        var dy = (y - 268) / 200;
        return dx * dx + dy * dy <= 1;
      },
    },
    {
      id: "sling",
      anchor: { x: 760, y: 745 },
      test: function (x, y) {
        var inBag = x >= 647 && x <= 902 && y >= 625 && y <= 928;
        var inStrap = x >= 504 && x <= 665 && y >= 464 && y <= 656;
        return inBag || inStrap;
      },
    },
    {
      id: "shell",
      anchor: { x: 465, y: 690 },
      test: function (x, y) {
        if (y <= 437 || x < 270 || x > 1125) return false;
        var dx = (x - 705) / 430;
        var dy = (y - 920) / 510;
        return dx * dx + dy * dy <= 1;
      },
    },
  ];

  function hitTest(fx, fy) {
    if (typeof fx !== "number" || typeof fy !== "number" || isNaN(fx) || isNaN(fy)) {
      return null;
    }
    for (var i = 0; i < PIECES.length; i++) {
      if (PIECES[i].test(fx, fy)) return PIECES[i].id;
    }
    return null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function computeLayout(vw, vh, cardH, hintH) {
    var W = Math.max(240, vw || 1440);
    var H = Math.max(240, vh || 900);
    var ar = W / H;
    var tier = ar < 1.05 ? "P" : H < 560 ? "S" : "L";

    var s = 1;
    var fx = 0;
    var fy = 0;
    var k = 1;
    var colw = 0;
    var showTags = true;
    var wmFont = WORDMARK_BASE.font;
    var wmLeft = WORDMARK_BASE.left;
    var wmTop = WORDMARK_BASE.top;
    var clx = 0;
    var crx = 0;
    var tagx = 0;

    if (tier === "L") {
      if (ar > 1.85) {
        s = Math.min(W / 1440, (H / 900) * 1.15);
        fx = (W - 1440 * s) * 0.5;
        fy = 0;
        clx = -fx / s;
        crx = (W - fx) / s - 1440;
      } else {
        s = W / 1440;
        fx = 0;
        fy = ar > 1.6 ? 0 : H - 900 * s;
      }
      k = Math.min(W / 1440, H / 900);
      showTags = W >= 960;
    } else if (tier === "S") {
      s = H / 900;
      fx = 0.64 * W - 700 * s;
      fy = 0;
      k = s;
      colw = clamp(fx + 300 * s - 32, 190, 330);
      showTags = W >= 700;

      var colR = 16 + colw;
      var winL = Math.max(0, (colR - fx) / s);
      var winR = (W - fx) / s;
      var avail = Math.max(220, winR - winL - 40 / s);
      var ratio = Math.min(1, avail / WORDMARK_BASE.inkSpan);
      wmFont = WORDMARK_BASE.font * ratio;
      var span = WORDMARK_BASE.inkSpan * ratio;
      wmLeft = winL + (winR - winL - span) * 0.5 - 0.04 * wmFont;
      wmTop = 131 - 0.107 * wmFont;
      clx = -fx / s;
      crx = winR - 1440;
      tagx = Math.max(0, (colR - fx) / s + 16 / s - 255);
    } else {
      // Tier P (Portrait)
      k = Math.min(1, W / 900);
      var cH = cardH > 0 ? cardH : 136;
      var hH = hintH > 0 ? hintH : 66;
      var stackBottom = W >= 600 ? 68 + Math.max(cH, hH) + 14 : 64 + cH + 10 + hH + 12;
      var remainH = Math.max(220, H - stackBottom);
      s = Math.min(W / 420, remainH / 835, (W / 900) * 1.9);
      s = Math.max(0.28, s);
      fx = W * 0.5 - 705 * s;
      fy = H - 900 * s;
      showTags = W >= 640;

      var pWinL = -fx / s;
      var pWinR = (W - fx) / s;
      var pAvail = Math.max(220, pWinR - pWinL - 40 / s);
      var pRatio = Math.min(1, pAvail / WORDMARK_BASE.inkSpan);
      wmFont = WORDMARK_BASE.font * pRatio;
      var pSpan = WORDMARK_BASE.inkSpan * pRatio;
      wmLeft = pWinL + (pWinR - pWinL - pSpan) * 0.5 - 0.04 * wmFont;
      wmTop = 131 - 0.107 * wmFont;
      clx = pWinL;
      crx = pWinR - 1440;
      tagx = Math.max(0, pWinL + 16 / s - 255);
    }

    return {
      tier: tier,
      s: s,
      fx: fx,
      fy: fy,
      k: k,
      colw: colw,
      showTags: showTags,
      wmFont: wmFont,
      wmLeft: wmLeft,
      wmTop: wmTop,
      clx: clx,
      crx: crx,
      tagx: tagx,
    };
  }

  var COPY = {
    id: {
      dir: "ltr",
      regionAria: "Profil M. Zikri Al-Bukhori — Unmask Trail Hero",
      imgAlt:
        "M. Zikri Al-Bukhori mengenakan jaket hoodie techwear, visor gelap, masker wajah, dan tas sling hitam",
      logoAria: "Kembali ke beranda Zikri",
      navAria: "Navigasi bagian portofolio",
      piecesNavAria: "Daftar bagian profil interaktif",
      closeAria: "Tutup kartu spesifikasi",
      nav: { story: "Cerita", projects: "Proyek", contact: "Kontak" },
      tags: [
        { label: "ZKR 01 / PROFIL", pieceId: "mask" },
        { label: "ZKR 02 / STACK + KERJA", pieceId: "sling" },
      ],
      card: {
        eyebrow: "Medan · Front-End & UI",
        headline: "Merancang web tajam.<br>Dibangun setiap hari.",
      },
      hint: {
        line1: "Arahkan kursor untuk unmask / klik bagian untuk spek",
        line2: "ESC / Logo ← Beranda",
      },
      tip: { click: "KLIK UNTUK LIHAT", specs: "[SPEK]" },
      pieces: {
        visor: {
          title: "VISI VISUAL",
          specs: [
            "Desain antarmuka & sistem UI",
            "Tipografi editorial & gerak halus",
            "Ketajaman visual presisi piksel",
          ],
        },
        mask: {
          title: "IDENTITAS",
          specs: ["M. Zikri Al-Bukhori", "Medan, Sumatera Utara", "SMK Swasta Mandiri · RPL"],
          cta: { label: "Baca Cerita ↗", jump: 0 },
        },
        hood: {
          title: "POLA PIKIR",
          specs: [
            "Kode semantik cepat & bersih",
            "Responsif 320px hingga 2560px",
            "Eksekusi teliti sampai detail kecil",
          ],
        },
        sling: {
          title: "STACK HARIAN",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · Alur kerja AI",
          ],
          cta: { label: "Lihat Proyek ↗", jump: 5 },
        },
        shell: {
          title: "PERAN SAAT INI",
          specs: [
            "Front-End Dev & UI Designer",
            "PKL di perusahaan DigitalCODE",
            "Terbuka untuk freelance & kolaborasi",
          ],
          cta: { label: "Hubungi Saya ↗", jump: 6 },
        },
      },
    },
    en: {
      dir: "ltr",
      regionAria: "M. Zikri Al-Bukhori Profile — Unmask Trail Hero",
      imgAlt:
        "M. Zikri Al-Bukhori in a hooded technical rain shell, smoked visor, face mask, and black sling bag",
      logoAria: "Back to Zikri home",
      navAria: "Portfolio sections navigation",
      piecesNavAria: "Interactive profile hotspot list",
      closeAria: "Close spec card",
      nav: { story: "Story", projects: "Projects", contact: "Contact" },
      tags: [
        { label: "ZKR 01 / PROFILE", pieceId: "mask" },
        { label: "ZKR 02 / STACK + WORK", pieceId: "sling" },
      ],
      card: {
        eyebrow: "Medan · Front-End & UI",
        headline: "Built for sharp web.<br>Crafted every day.",
      },
      hint: {
        line1: "Hover to unmask / click a piece to view",
        line2: "ESC / Logo ← Home",
      },
      tip: { click: "CLICK TO VIEW", specs: "[SPECS]" },
      pieces: {
        visor: {
          title: "VISUAL EYE",
          specs: [
            "Interface & UI design systems",
            "Editorial typography & motion",
            "Pixel-sharp visual craft",
          ],
        },
        mask: {
          title: "IDENTITY",
          specs: [
            "M. Zikri Al-Bukhori",
            "Medan, North Sumatra",
            "SMK Swasta Mandiri · Software Eng",
          ],
          cta: { label: "Read Story ↗", jump: 0 },
        },
        hood: {
          title: "MINDSET",
          specs: [
            "Fast & clean semantic code",
            "Responsive from 320px to 2560px",
            "Detail-obsessed execution",
          ],
        },
        sling: {
          title: "DAILY STACK",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · AI workflows",
          ],
          cta: { label: "View Projects ↗", jump: 5 },
        },
        shell: {
          title: "CURRENT ROLE",
          specs: [
            "Front-End & UI Designer",
            "Intern at DigitalCODE",
            "Open for freelance & collab",
          ],
          cta: { label: "Get in Touch ↗", jump: 6 },
        },
      },
    },
    zh: {
      dir: "ltr",
      regionAria: "M. Zikri Al-Bukhori 个人档案 — 交互式揭面展示",
      imgAlt: "M. Zikri Al-Bukhori 身穿机能连帽冲锋衣、深色护目镜、面罩与黑色斜挎包",
      logoAria: "返回首页",
      navAria: "作品集导航",
      piecesNavAria: "交互式个人档案热点",
      closeAria: "关闭规格卡片",
      nav: { story: "故事", projects: "项目", contact: "联系" },
      tags: [
        { label: "ZKR 01 / 个人档案", pieceId: "mask" },
        { label: "ZKR 02 / 技术栈与工作", pieceId: "sling" },
      ],
      card: {
        eyebrow: "棉兰 · 前端与界面设计",
        headline: "打造锐利网页。<br>日复一日打磨。",
      },
      hint: {
        line1: "悬停揭开面罩 / 点击部位查看详情",
        line2: "ESC / 标志 ← 返回首页",
      },
      tip: { click: "点击查看", specs: "[规格]" },
      pieces: {
        visor: {
          title: "视觉敏锐度",
          specs: ["现代界面与 UI 设计系统", "杂志级排版与动效编排", "像素级视觉质感打磨"],
        },
        mask: {
          title: "个人身份",
          specs: ["M. Zikri Al-Bukhori", "印尼北苏门答腊 · 棉兰", "SMK Swasta Mandiri · 软件工程"],
          cta: { label: "阅读故事 ↗", jump: 0 },
        },
        hood: {
          title: "工程思维",
          specs: ["语义清晰的高性能代码", "320px 至 2560px 全屏响应", "专注细节的极致落地"],
        },
        sling: {
          title: "日常技术栈",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · AI 辅助开发",
          ],
          cta: { label: "浏览项目 ↗", jump: 5 },
        },
        shell: {
          title: "当前角色",
          specs: ["前端开发与 UI 设计师", "DigitalCODE 实习工程师", "开放自由职业与创意合作"],
          cta: { label: "联系我 ↗", jump: 6 },
        },
      },
    },
    es: {
      dir: "ltr",
      regionAria: "Perfil de M. Zikri Al-Bukhori — Héroe Interactivo",
      imgAlt:
        "M. Zikri Al-Bukhori con chaqueta técnica con capucha, visor ahumado, máscara facial y bandolera negra",
      logoAria: "Volver al inicio",
      navAria: "Navegación del portafolio",
      piecesNavAria: "Puntos interactivos del perfil",
      closeAria: "Cerrar ficha técnica",
      nav: { story: "Historia", projects: "Proyectos", contact: "Contacto" },
      tags: [
        { label: "ZKR 01 / PERFIL", pieceId: "mask" },
        { label: "ZKR 02 / STACK + LAB", pieceId: "sling" },
      ],
      card: {
        eyebrow: "Medan · Front-End y UI",
        headline: "Web precisa y viva.<br>Forjada cada día.",
      },
      hint: {
        line1: "Pasa el cursor para revelar / clic para ver ficha",
        line2: "ESC / Logo ← Inicio",
      },
      tip: { click: "CLIC PARA VER", specs: "[FICHA]" },
      pieces: {
        visor: {
          title: "OJO VISUAL",
          specs: [
            "Diseño de interfaces y sistemas UI",
            "Tipografía editorial y movimiento",
            "Precisión visual al píxel",
          ],
        },
        mask: {
          title: "IDENTIDAD",
          specs: [
            "M. Zikri Al-Bukhori",
            "Medan, Sumatra Septentrional",
            "SMK Swasta Mandiri · Software",
          ],
          cta: { label: "Leer Historia ↗", jump: 0 },
        },
        hood: {
          title: "MENTALIDAD",
          specs: [
            "Código semántico limpio y rápido",
            "Fluido de 320px a 2560px",
            "Obsesión por cada detalle",
          ],
        },
        sling: {
          title: "STACK DIARIO",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · Flujos con IA",
          ],
          cta: { label: "Ver Proyectos ↗", jump: 5 },
        },
        shell: {
          title: "ROL ACTUAL",
          specs: [
            "Desarrollador Front-End y UI",
            "Prácticas en DigitalCODE",
            "Disponible para freelance y colab",
          ],
          cta: { label: "Contactar ↗", jump: 6 },
        },
      },
    },
    ar: {
      dir: "rtl",
      regionAria: "ملف M. Zikri Al-Bukhori — تجربة كشف تفاعلية",
      imgAlt: "M. Zikri Al-Bukhori يرتدي سترة تقنية بقبعة ونظارة داكنة وقناع وجه وحقيبة سوداء",
      logoAria: "العودة إلى الرئيسية",
      navAria: "التنقل بين أقسام المعرض",
      piecesNavAria: "نقاط الملف الشخصي التفاعلية",
      closeAria: "إغلاق بطاقة المواصفات",
      nav: { story: "قصتي", projects: "المشاريع", contact: "تواصل" },
      tags: [
        { label: "ZKR 01 / الملف الشخصي", pieceId: "mask" },
        { label: "ZKR 02 / الأدوات والعمل", pieceId: "sling" },
      ],
      card: {
        eyebrow: "ميدان · واجهات أمامية وUI",
        headline: "نصمم الويب بدقة.<br>ونطوره كل يوم.",
      },
      hint: {
        line1: "مرّر للكشف عن الوجه / انقر لعرض التفاصيل",
        line2: "ESC / الشعار ← الرئيسية",
      },
      tip: { click: "انقر للعرض", specs: "[التفاصيل]" },
      pieces: {
        visor: {
          title: "الرؤية البصرية",
          specs: [
            "تصميم واجهات وأنظمة UI حديثة",
            "طباعة تحريرية وحركة متقنة",
            "حرفية بصرية دقيقة بالبكسل",
          ],
        },
        mask: {
          title: "الهوية",
          specs: [
            "M. Zikri Al-Bukhori",
            "ميدان، سومطرة الشمالية",
            "SMK Swasta Mandiri · هندسة البرمجيات",
          ],
          cta: { label: "اقرأ قصتي ↗", jump: 0 },
        },
        hood: {
          title: "العقلية",
          specs: [
            "كود دلالي نظيف وسريع",
            "استجابة كاملة من 320px إلى 2560px",
            "تنفيذ متقن لأدق التفاصيل",
          ],
        },
        sling: {
          title: "الأدوات اليومية",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · تدفقات الذكاء الاصطناعي",
          ],
          cta: { label: "استعرض المشاريع ↗", jump: 5 },
        },
        shell: {
          title: "الدور الحالي",
          specs: [
            "مطور واجهات أمامية ومصمم UI",
            "متدرب في شركة DigitalCODE",
            "متاح للمشاريع الحرة والتعاون",
          ],
          cta: { label: "تواصل معي ↗", jump: 6 },
        },
      },
    },
    fr: {
      dir: "ltr",
      regionAria: "Profil de M. Zikri Al-Bukhori — Héros Interactif",
      imgAlt:
        "M. Zikri Al-Bukhori en veste technique à capuche, visière fumée, masque facial et sacoche noire",
      logoAria: "Retour à l’accueil",
      navAria: "Navigation du portfolio",
      piecesNavAria: "Zones interactives du profil",
      closeAria: "Fermer la fiche",
      nav: { story: "Histoire", projects: "Projets", contact: "Contact" },
      tags: [
        { label: "ZKR 01 / PROFIL", pieceId: "mask" },
        { label: "ZKR 02 / STACK + TAF", pieceId: "sling" },
      ],
      card: {
        eyebrow: "Medan · Front-End & UI",
        headline: "Taillé pour le web.<br>Façonné chaque jour.",
      },
      hint: {
        line1: "Survoler pour dévoiler / cliquer une zone",
        line2: "ESC / Logo ← Accueil",
      },
      tip: { click: "CLIQUER POUR VOIR", specs: "[FICHE]" },
      pieces: {
        visor: {
          title: "ŒIL VISUEL",
          specs: [
            "Design d’interfaces & systèmes UI",
            "Typographie éditoriale & motion",
            "Exigence visuelle au pixel près",
          ],
        },
        mask: {
          title: "IDENTITÉ",
          specs: [
            "M. Zikri Al-Bukhori",
            "Medan, Sumatra du Nord",
            "SMK Swasta Mandiri · Génie logiciel",
          ],
          cta: { label: "Lire l’Histoire ↗", jump: 0 },
        },
        hood: {
          title: "ÉTAT D’ESPRIT",
          specs: [
            "Code sémantique rapide et propre",
            "Fluide de 320px à 2560px",
            "Exécution soignée dans le détail",
          ],
        },
        sling: {
          title: "STACK QUOTIDIEN",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · Workflows IA",
          ],
          cta: { label: "Voir les Projets ↗", jump: 5 },
        },
        shell: {
          title: "RÔLE ACTUEL",
          specs: [
            "Développeur Front-End & UI",
            "Stagiaire chez DigitalCODE",
            "Ouvert au freelance & aux collabs",
          ],
          cta: { label: "Me Contacter ↗", jump: 6 },
        },
      },
    },
    ja: {
      dir: "ltr",
      regionAria: "M. Zikri Al-Bukhori プロフィール — アンマスクヒーロー",
      imgAlt:
        "フード付きテックジャケット、スモークバイザー、フェイスマスク、黒のスリングバッグを着用した M. Zikri Al-Bukhori",
      logoAria: "ホームに戻る",
      navAria: "ポートフォリオナビゲーション",
      piecesNavAria: "プロフィールインタラクティブ項目",
      closeAria: "スペックカードを閉じる",
      nav: { story: "経歴", projects: "作品", contact: "連絡先" },
      tags: [
        { label: "ZKR 01 / プロフィール", pieceId: "mask" },
        { label: "ZKR 02 / 技術と実務", pieceId: "sling" },
      ],
      card: {
        eyebrow: "メダン · フロントエンド & UI",
        headline: "鋭いWebを設計。<br>毎日を磨き上げる。",
      },
      hint: {
        line1: "カーソルで素顔を露わに / クリックで詳細表示",
        line2: "ESC / ロゴ ← ホーム",
      },
      tip: { click: "クリックで表示", specs: "[詳細]" },
      pieces: {
        visor: {
          title: "ビジュアル視点",
          specs: [
            "モダンUI設計とデザインシステム",
            "タイポグラフィと緻密なモーション",
            "ピクセル単位の視覚クラフト",
          ],
        },
        mask: {
          title: "アイデンティティ",
          specs: [
            "M. Zikri Al-Bukhori",
            "インドネシア・北スマトラ州メダン",
            "SMK Swasta Mandiri・ソフトウェア科",
          ],
          cta: { label: "経歴を読む ↗", jump: 0 },
        },
        hood: {
          title: "マインドセット",
          specs: [
            "高速で整ったセマンティックコード",
            "320px〜2560px完全レスポンシブ",
            "細部まで妥協しない実装力",
          ],
        },
        sling: {
          title: "主力スタック",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · AI活用ワークフロー",
          ],
          cta: { label: "作品を見る ↗", jump: 5 },
        },
        shell: {
          title: "現在の活動",
          specs: [
            "フロントエンド開発 & UIデザイナー",
            "DigitalCODEにて実務実習中",
            "案件相談・コラボ随時受付中",
          ],
          cta: { label: "お問い合わせ ↗", jump: 6 },
        },
      },
    },
    ko: {
      dir: "ltr",
      regionAria: "M. Zikri Al-Bukhori 프로필 — 언마스크 트레일 히어로",
      imgAlt:
        "후드 테크 재킷, 스모크 바이저, 페이스 마스크, 블랙 슬링백을 착용한 M. Zikri Al-Bukhori",
      logoAria: "홈으로 돌아가기",
      navAria: "포트폴리오 내비게이션",
      piecesNavAria: "인터랙티브 프로필 항목",
      closeAria: "스펙 카드 닫기",
      nav: { story: "스토리", projects: "프로젝트", contact: "연락처" },
      tags: [
        { label: "ZKR 01 / 프로필", pieceId: "mask" },
        { label: "ZKR 02 / 스택 + 실무", pieceId: "sling" },
      ],
      card: {
        eyebrow: "메단 · 프론트엔드 & UI",
        headline: "선명한 웹 설계.<br>매일 다듬는 완성도.",
      },
      hint: {
        line1: "커서로 마스크 해제 / 부위 클릭해 스펙 보기",
        line2: "ESC / 로고 ← 홈",
      },
      tip: { click: "클릭해서 보기", specs: "[스펙]" },
      pieces: {
        visor: {
          title: "비주얼 감각",
          specs: [
            "인터페이스 및 UI 디자인 시스템",
            "에디토리얼 타이포와 정교한 모션",
            "픽셀 단위의 선명한 완성도",
          ],
        },
        mask: {
          title: "아이덴티티",
          specs: [
            "M. Zikri Al-Bukhori",
            "인도네시아 북수마트라 메단",
            "SMK Swasta Mandiri · 소프트웨어",
          ],
          cta: { label: "스토리 보기 ↗", jump: 0 },
        },
        hood: {
          title: "마인드셋",
          specs: [
            "빠르고 깔끔한 시맨틱 코드",
            "320px~2560px 전 화면 반응형",
            "디테일에 집착하는 실행력",
          ],
        },
        sling: {
          title: "데일리 스택",
          specs: [
            "HTML5 · CSS3 · Tailwind · JS",
            "GSAP · Anime.js · WebGL",
            "React · Vue · AI 워크플로",
          ],
          cta: { label: "프로젝트 보기 ↗", jump: 5 },
        },
        shell: {
          title: "현재 역할",
          specs: [
            "프론트엔드 개발자 & UI 디자이너",
            "DigitalCODE 실무 인턴십 진행",
            "프리랜서 및 협업 프로젝트 환영",
          ],
          cta: { label: "연락하기 ↗", jump: 6 },
        },
      },
    },
  };

  function getCopy(lang) {
    return COPY[lang] || COPY.id;
  }

  window.ZKMeUnmaskData = {
    ASSETS: ASSETS,
    FRAME: FRAME,
    PARALLAX_DEPTHS: PARALLAX_DEPTHS,
    WORDMARK_BASE: WORDMARK_BASE,
    PIECES: PIECES,
    hitTest: hitTest,
    computeLayout: computeLayout,
    getCopy: getCopy,
  };
})();
