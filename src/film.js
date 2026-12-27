/* Painted film-style arena look, on by default since 2026-12-27; ?look=plain turns it off. Data-driven per region (bay, forest, and future regions as data);
   the installed game opens without any switch in its address, so the default is what the boys see.
   Returns the same control shape as G.Arena.mount ({ shake, hit, superHit, state, destroy })
   plus setDusk(v) for Unit 2's close-up transition. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var TAU = Math.PI * 2;
  var STAGE_W = 1280, STAGE_H = 800;
  var CV_W = 640, CV_H = 400; // half-res overlay canvas for water glitter & air specks (<= 24 fps)
  var CV_STEP = 1000 / 24;
  var DUSK_WINDOW_MS = 1000;
  var DUSK_MAX_FLIPS = 3;

  // Task kinds fitted for the borderless close-up canvas; unfitted kinds open on today's panel over the dusk.
  var FITTED = [
    'choice', 'fill', 'build',
    'spell', 'shapes', 'match', 'secret', 'beats', 'give', 'place', 'test', 'steps', 'strings', 'breathe'
  ];
  var activeCtl = null;

  // Read the URL switch once and keep it for the page's life so SPA navigation preserves it.
  var LOOK_ON = (function () {
    try {
      return !/[?&]look=plain(?:&|$)/.test(window.location && window.location.search ? window.location.search : '');
    } catch (e) { return false; }
  })();

  var mqlReduce = null;
  try {
    if (window.matchMedia) mqlReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch (e) { mqlReduce = null; }

  function still() {
    return document.documentElement.classList.contains('still') || !!(mqlReduce && mqlReduce.matches);
  }
  function fast() { return !!G.fast; }
  function fxLite() {
    return (G.fx && G.fx.level <= 1) || document.documentElement.classList.contains('fx-lite');
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  function isFitted(ui) {
    if (ui === true) return true;
    if (!ui) return false;
    var name = typeof ui === 'object' ? ui.ui : ui;
    return !!name && FITTED.indexOf(String(name)) >= 0;
  }

  function isEmojiSeq(s) {
    return /[←-⯿☀-➿\uD83C-\uDBFF]/.test(String(s)) && !/^[\w\s?+\-−=.,:]+$/.test(String(s));
  }

  function isGrowSeq(task) {
    var v = task && task.visual, items = v && v.type === 'seq' && task.ui === 'choice' ? (v.items || []) : [];
    var pics = items.filter(function (x) { return String(x) !== '?' && isEmojiSeq(x); });
    if (!pics.length) return false;
    return pics.some(function (x) {
      var s = String(x), parts;
      try { parts = Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s), function (q) { return q.segment; }); }
      catch (e) { parts = Array.from(s.replace(/\uFE0F/g, '')); }
      if (parts.length < 2) return false;
      for (var i = 1; i < parts.length; i++) if (parts[i] !== parts[0]) return false;
      return true;
    });
  }

  // Stacked (question above, answers below) for small visuals; side-by-side for large visuals or long choice rows with a visual.
  function shouldStack(task) {
    if (!task || typeof task !== 'object') return false;
    var u = task.ui, v = task.visual, vt = v && v.type ? v.type : '';
    if (u === 'choice') {
      var c = task.choice || {}, opts = c.options || [];
      var rows = (c.speak || opts.some(function (o) { return o.label != null && String(o.label).length > 14; })) && !opts.some(function (o) { return o.visual; });
      if (rows) return !vt;
      if (!vt || vt === 'big' || vt === 'emoji') return true;
      if (vt === 'seq') return !isGrowSeq(task);
      return false;
    }
    if (u === 'fill' || u === 'build') {
      return !vt || vt === 'big';
    }
    if (u === 'spell' || u === 'match' || u === 'secret' || u === 'give') {
      return true;
    }
    if (u === 'test') {
      return !!(task.test && task.test.scene !== 'ramp');
    }
    return false;
  }

  /* ---------- Per-region painted film table ----------
     Water layer boxes are in the 1920 x 1280 source frame (divided by `scale` = 1.5,
     minus `cropTop` = 53 in y for the 1280 x 800 stage). */
  var REGIONS = {
    bay: {
      dir: 'assets/bg/film/',
      day: 'bay-day.webp',
      dusk: 'bay-dusk.webp',
      fallbackBg: 'assets/bg/arena-bay.webp',
      bg: '#7c7ea8',
      duskPatch: 'radial-gradient(ellipse 52% 46% at 50% 42%, rgba(26, 10, 32, .20) 0%, rgba(26, 10, 32, .12) 52%, rgba(26, 10, 32, 0) 86%)',
      promptPatch: 'radial-gradient(ellipse 88% 92% at 50% 50%, rgba(24, 10, 30, .20) 0%, rgba(24, 10, 30, .10) 56%, rgba(24, 10, 30, 0) 94%)',
      artW: 1280,
      artH: 853,
      scale: 1.5,
      cropTop: 53,
      stage: {
        p: { x: 300, feetY: 412, size: 484 },
        w: { x: 1030, feetY: 436, size: 480, knockRefX: 1010 },
        lungePX: 205,
        lungeWX: -195,
        superLungeX: 105,
        feetRatio: 0.826,
        winX: 640,
        winFeetY: 715,
        camOrigin: [320, 320]
      },
      waterShadow: {
        p: [215, 62],
        w: [-195, 46],
        superP: [108, 10]
      },
      far: { dx: 4.5, dy: 2, dur: 26 },
      sun: {
        x: 805, y: 235, r: 290, dur: 9.6, minOp: 0.02, maxOp: 0.23,
        grad: 'radial-gradient(circle at 50% 50%, rgba(255, 240, 196, .95) 0%, rgba(255, 212, 146, .48) 36%, rgba(255, 190, 126, 0) 72%)'
      },
      waves: [
        {
          id: 'wave',
          role: 'super',
          file: 'bay-wave.webp',
          box: { x: 1305, y: 219, w: 615, h: 466 },
          origin: '84% 94%',
          crest: true,
          dx: 1.5, dy: 5.5, dur: 6.8, delay: -1.4
        },
        {
          id: 'surf',
          role: 'hit',
          file: 'bay-surf.webp',
          box: { x: 729, y: 601, w: 652, h: 228 },
          origin: '50% 88%',
          dx: 3, dy: 5.5, dur: 5.1, delay: -3.1
        }
      ],
      near: {
        left: { file: 'near-left.webp', w: 352, h: 196, x: -6, bottom: 0, swayDeg: 0.65, swayDur: 7.4 },
        right: { file: 'near-right.webp', w: 340, h: 180, right: -20, bottom: -26, swayDeg: 0.7, swayDur: 9.2 },
        top: null
      },
      // Screen-space directions from each rock toward the sunset sun (x 805, y 235).
      // Flipped creatures mirror X in lightFor() because .cr-box.flip applies scaleX(-1).
      light: {
        strength: 0.42,
        rim: 2.35,
        warm: '#ffe094',
        cool: '#3b2b6e',
        pDir: [0.85, -0.53],
        wDir: [-0.84, -0.54],
        mirrorFlip: true,
        shadow: {
          p: { left: '-54%', rot: '-7deg' },
          w: { left: '8%', rot: '7deg' }
        }
      },
      // Sun glitter on the sea light path (y 290..420, x 760..850) and shallow water (y 560..700, x 700..900)
      glints: [
        // Sea light path below the sun
        { x: 804, y: 296, rx: 14, ry: 2.2, period: 3.1, phase: 0.2, peak: 0.72, drift: 2.0 },
        { x: 788, y: 304, rx: 11, ry: 2.0, period: 4.2, phase: 1.5, peak: 0.64, drift: 2.2 },
        { x: 818, y: 312, rx: 15, ry: 2.3, period: 3.6, phase: 2.9, peak: 0.68, drift: 2.4 },
        { x: 798, y: 320, rx: 18, ry: 2.6, period: 2.8, phase: 4.1, peak: 0.76, drift: 2.6 },
        { x: 778, y: 328, rx: 13, ry: 2.4, period: 4.7, phase: 0.8, peak: 0.58, drift: 2.4 },
        { x: 826, y: 336, rx: 16, ry: 2.5, period: 3.4, phase: 2.2, peak: 0.66, drift: 2.8 },
        { x: 802, y: 344, rx: 20, ry: 2.8, period: 3.9, phase: 5.0, peak: 0.74, drift: 3.0 },
        { x: 782, y: 354, rx: 16, ry: 2.7, period: 4.5, phase: 1.1, peak: 0.62, drift: 2.8 },
        { x: 816, y: 362, rx: 21, ry: 3.0, period: 3.2, phase: 3.4, peak: 0.72, drift: 3.2 },
        { x: 794, y: 372, rx: 19, ry: 2.9, period: 5.0, phase: 0.5, peak: 0.65, drift: 3.0 },
        { x: 834, y: 380, rx: 17, ry: 2.8, period: 3.8, phase: 2.6, peak: 0.60, drift: 3.2 },
        { x: 772, y: 388, rx: 18, ry: 3.0, period: 4.4, phase: 4.6, peak: 0.58, drift: 3.0 },
        { x: 808, y: 396, rx: 24, ry: 3.2, period: 3.0, phase: 1.8, peak: 0.74, drift: 3.4 },
        { x: 786, y: 406, rx: 22, ry: 3.2, period: 4.1, phase: 3.9, peak: 0.64, drift: 3.4 },
        { x: 824, y: 414, rx: 20, ry: 3.1, period: 3.5, phase: 5.5, peak: 0.62, drift: 3.2 },
        { x: 798, y: 420, rx: 24, ry: 3.3, period: 4.8, phase: 2.4, peak: 0.66, drift: 3.6 },
        // Shallow water shimmer in front (y 560..700, x 700..900)
        { x: 760, y: 572, rx: 24, ry: 3.6, period: 4.2, phase: 0.4, peak: 0.54, drift: 4.0 },
        { x: 830, y: 584, rx: 28, ry: 3.8, period: 3.6, phase: 2.1, peak: 0.58, drift: 4.2 },
        { x: 726, y: 602, rx: 22, ry: 3.6, period: 5.1, phase: 3.7, peak: 0.48, drift: 3.8 },
        { x: 796, y: 616, rx: 32, ry: 4.2, period: 3.9, phase: 1.2, peak: 0.60, drift: 4.6 },
        { x: 868, y: 626, rx: 26, ry: 3.8, period: 4.6, phase: 4.8, peak: 0.50, drift: 4.2 },
        { x: 752, y: 642, rx: 28, ry: 4.0, period: 4.0, phase: 2.8, peak: 0.54, drift: 4.4 },
        { x: 824, y: 658, rx: 34, ry: 4.4, period: 5.4, phase: 0.9, peak: 0.58, drift: 4.8 },
        { x: 716, y: 672, rx: 24, ry: 3.8, period: 4.5, phase: 3.3, peak: 0.46, drift: 4.0 },
        { x: 878, y: 682, rx: 26, ry: 4.0, period: 3.8, phase: 5.2, peak: 0.48, drift: 4.2 },
        { x: 790, y: 694, rx: 32, ry: 4.2, period: 4.9, phase: 1.7, peak: 0.52, drift: 4.6 }
      ],
      // Up to 14 slow, tiny specks of warm golden dust or sea spray (12 here)
      specks: [
        { x0: 495, y0: 295, r: 2.4, vx: 3.2, vy: -3.0, sway: 12, period: 7.4, phase: 0.3, peak: 0.46, kind: 'dust' },
        { x0: 575, y0: 240, r: 2.0, vx: -2.4, vy: -2.5, sway: 10, period: 8.6, phase: 1.8, peak: 0.42, kind: 'dust' },
        { x0: 660, y0: 325, r: 2.6, vx: 2.6, vy: -3.2, sway: 14, period: 6.9, phase: 3.1, peak: 0.48, kind: 'dust' },
        { x0: 745, y0: 215, r: 2.2, vx: -2.0, vy: -2.2, sway: 11, period: 9.2, phase: 4.5, peak: 0.44, kind: 'dust' },
        { x0: 845, y0: 270, r: 2.5, vx: 2.8, vy: -2.8, sway: 13, period: 7.8, phase: 0.9, peak: 0.48, kind: 'dust' },
        { x0: 935, y0: 310, r: 2.1, vx: -3.0, vy: -3.4, sway: 10, period: 6.5, phase: 2.4, peak: 0.44, kind: 'mist' },
        { x0: 1045, y0: 280, r: 2.4, vx: -3.5, vy: -3.8, sway: 12, period: 5.9, phase: 3.9, peak: 0.48, kind: 'mist' },
        { x0: 1125, y0: 235, r: 2.2, vx: -4.0, vy: -3.2, sway: 11, period: 6.4, phase: 5.1, peak: 0.44, kind: 'mist' },
        { x0: 620, y0: 410, r: 2.3, vx: 3.4, vy: -3.6, sway: 13, period: 6.2, phase: 1.2, peak: 0.46, kind: 'mist' },
        { x0: 715, y0: 425, r: 2.1, vx: -2.8, vy: -3.4, sway: 12, period: 7.1, phase: 4.2, peak: 0.44, kind: 'mist' },
        { x0: 385, y0: 255, r: 2.0, vx: 2.2, vy: -2.4, sway: 10, period: 8.8, phase: 2.7, peak: 0.40, kind: 'dust' },
        { x0: 880, y0: 385, r: 2.4, vx: -2.5, vy: -2.8, sway: 13, period: 7.5, phase: 5.6, peak: 0.44, kind: 'dust' }
      ],
      hit: {
        lift: { dx: 5, dy: -11, sx: 1.03, sy: 1.09, midDx: 2, midDy: -3, midSx: 1.01, midSy: 1.02, dur: 420 },
        spray: {
          count: 10, strongCount: 12,
          x0: 560, x1: 820, y0: 368, y1: 430,
          vxIn: 15, vxOut: 190,
          vy0: -210, vy1: -95,
          size0: 5, size1: 11, life0: 0.32, life1: 0.44,
          g: 560, drag: 1.1, alpha: 0.86
        }
      },
      super: {
        swell: {
          reactPeak: 'translate3d(-10px,-14px,0) scale(1.045,1.06) rotate(-1.6deg)',
          reactHold: 'translate3d(-7px,-10px,0) scale(1.03,1.04) rotate(-1.1deg)',
          crestStart: 'translate3d(-3px,-3px,0) scale(1.015,1.02) rotate(-0.6deg)',
          crestPeak: 'translate3d(-24px,-28px,0) scale(1.10,1.16) rotate(-3.4deg)',
          crestHold: 'translate3d(-20px,-22px,0) scale(1.08,1.12) rotate(-2.8deg)',
          crestEnd: 'translate3d(-2px,4px,0) scale(1,0.99) rotate(0deg)',
          crestOp: 0.82,
          crestHoldOp: 0.72
        },
        spray: {
          count: 36,
          x0: 930, x1: 1235, y0: 118, y1: 255,
          vx0: -430, vx1: -75, vy0: -240, vy1: -35,
          size0: 6, size1: 15, life0: 0.46, life1: 0.84,
          g: 520, drag: 1.0, stagger: 0.08, alpha: 0.92
        }
      }
    },

    forest: {
      dir: 'assets/bg/film/',
      day: 'forest-day.webp',
      dusk: 'forest-dusk.webp',
      fallbackBg: 'assets/bg/arena-forest.webp',
      bg: '#2c3d35',
      duskPatch: 'radial-gradient(ellipse 52% 46% at 54% 40%, rgba(24, 12, 32, .20) 0%, rgba(24, 12, 32, .12) 52%, rgba(24, 12, 32, 0) 86%)',
      promptPatch: 'radial-gradient(ellipse 88% 92% at 50% 50%, rgba(22, 12, 30, .20) 0%, rgba(22, 12, 30, .10) 56%, rgba(22, 12, 30, 0) 94%)',
      artW: 1280,
      artH: 853,
      scale: 1.5,
      cropTop: 53,
      // Left rock top: x 122..467, y 463..527; right rock top: x 838..1158, y 506..570; winner pool feet y 715.
      stage: {
        p: { x: 300, feetY: 496, size: 484 },
        w: { x: 1000, feetY: 540, size: 480, knockRefX: 1000 },
        lungePX: 205,
        lungeWX: -195,
        superLungeX: 110,
        feetRatio: 0.826,
        winX: 640,
        winFeetY: 715,
        camOrigin: [320, 380]
      },
      attackColors: {
        leaf: '#f4d83a',
        leafAlt: '#e0e43e'
      },
      waterShadow: {
        p: [215, 58],
        w: [-195, 36],
        superP: [112, 12]
      },
      far: { dx: 4.5, dy: 2, dur: 28 },
      sun: {
        x: 787, y: 230, r: 260, dur: 10.4, minOp: 0.02, maxOp: 0.22,
        grad: 'radial-gradient(circle at 50% 50%, rgba(255, 248, 206, .95) 0%, rgba(245, 228, 152, .48) 38%, rgba(214, 218, 138, 0) 72%)',
        beams: [
          { ox: -22, oy: -28, w: 168, h: 490, angle: 24, minOp: 0.05, maxOp: 0.17, dur: 11.8, delay: -1.6 },
          { ox: 0, oy: -32, w: 184, h: 550, angle: 6, minOp: 0.06, maxOp: 0.18, dur: 14.2, delay: -5.4 },
          { ox: 18, oy: -24, w: 146, h: 450, angle: -15, minOp: 0.05, maxOp: 0.15, dur: 12.6, delay: -8.7 }
        ]
      },
      waves: [
        {
          id: 'fall',
          role: 'super',
          file: 'forest-fall.webp',
          box: { x: 1447, y: 489, w: 368, h: 372 },
          origin: '54% 86%',
          crest: true,
          fromZero: true,
          dx: 0, dy: 3, dur: 2.8, delay: -0.9,
          streaks: [
            { x: 0.42, y0: 0.16, y1: 0.78, dx: -14, w: 16, h: 64, tilt: 6, dur: 1.55, delay: -0.25, peak: 0.34 },
            { x: 0.55, y0: 0.12, y1: 0.80, dx: -12, w: 20, h: 74, tilt: 5, dur: 1.35, delay: -0.78, peak: 0.38 },
            { x: 0.66, y0: 0.22, y1: 0.82, dx: -5, w: 15, h: 58, tilt: 2, dur: 1.72, delay: -1.28, peak: 0.30 }
          ]
        },
        {
          id: 'brook',
          role: 'hit',
          file: 'forest-brook.webp',
          box: { x: 824, y: 837, w: 453, h: 170 },
          origin: '50% 85%',
          dx: 2, dy: 2.5, dur: 4.4, delay: -2.0
        }
      ],
      near: {
        left: { file: 'forest-near-left.webp', w: 348, h: 204, x: -6, bottom: -4, swayDeg: 0.75, swayDur: 7.2 },
        right: { file: 'forest-near-right.webp', w: 346, h: 184, right: -8, bottom: -6, swayDeg: 0.65, swayDur: 8.8 },
        top: null
      },
      // Warm forest sun at (787, 230), cool violet shade, and subtle green moss bounce from below (<= 0.08).
      light: {
        strength: 0.42,
        rim: 2.30,
        warm: '#ffe69a',
        cool: '#3d306d',
        bounce: 0.08,
        bounceColor: '#66cc5c',
        pDir: [0.88, -0.48],
        wDir: [-0.77, -0.64],
        mirrorFlip: true,
        shadow: {
          p: { left: '-54%', rot: '-7deg' },
          w: { left: '8%', rot: '7deg' }
        }
      },
      // Glitter on sunlit brook (x 589..717, y 400..519) and pool reflection (x 653..858, y 587..715)
      glints: [
        // Sunlit brook
        { x: 648, y: 406, rx: 13, ry: 2.0, period: 3.2, phase: 0.3, peak: 0.68, drift: 2.0 },
        { x: 678, y: 416, rx: 15, ry: 2.2, period: 4.0, phase: 1.7, peak: 0.62, drift: 2.2 },
        { x: 626, y: 428, rx: 14, ry: 2.1, period: 3.5, phase: 3.1, peak: 0.64, drift: 2.4 },
        { x: 664, y: 438, rx: 17, ry: 2.4, period: 2.9, phase: 4.5, peak: 0.72, drift: 2.6 },
        { x: 696, y: 448, rx: 14, ry: 2.2, period: 4.4, phase: 0.9, peak: 0.58, drift: 2.4 },
        { x: 610, y: 458, rx: 15, ry: 2.4, period: 3.7, phase: 2.4, peak: 0.60, drift: 2.6 },
        { x: 652, y: 470, rx: 18, ry: 2.6, period: 3.1, phase: 5.1, peak: 0.70, drift: 2.8 },
        { x: 684, y: 482, rx: 16, ry: 2.5, period: 4.3, phase: 1.3, peak: 0.62, drift: 2.8 },
        { x: 632, y: 494, rx: 17, ry: 2.6, period: 3.6, phase: 3.7, peak: 0.66, drift: 3.0 },
        { x: 668, y: 504, rx: 19, ry: 2.8, period: 4.6, phase: 0.6, peak: 0.64, drift: 3.0 },
        { x: 698, y: 514, rx: 16, ry: 2.6, period: 3.4, phase: 2.8, peak: 0.58, drift: 2.8 },
        // Pool reflection
        { x: 718, y: 594, rx: 24, ry: 3.4, period: 4.1, phase: 0.5, peak: 0.56, drift: 3.6 },
        { x: 786, y: 604, rx: 26, ry: 3.6, period: 3.7, phase: 2.2, peak: 0.58, drift: 4.0 },
        { x: 680, y: 618, rx: 22, ry: 3.5, period: 4.9, phase: 3.8, peak: 0.50, drift: 3.6 },
        { x: 752, y: 628, rx: 30, ry: 4.0, period: 3.8, phase: 1.4, peak: 0.62, drift: 4.2 },
        { x: 826, y: 638, rx: 24, ry: 3.6, period: 4.5, phase: 4.9, peak: 0.50, drift: 3.8 },
        { x: 706, y: 652, rx: 26, ry: 3.8, period: 4.2, phase: 2.7, peak: 0.54, drift: 4.0 },
        { x: 778, y: 664, rx: 32, ry: 4.2, period: 5.2, phase: 1.0, peak: 0.58, drift: 4.4 },
        { x: 840, y: 674, rx: 22, ry: 3.6, period: 4.3, phase: 3.4, peak: 0.46, drift: 3.8 },
        { x: 676, y: 686, rx: 24, ry: 3.8, period: 3.9, phase: 5.3, peak: 0.48, drift: 3.8 },
        { x: 744, y: 696, rx: 30, ry: 4.0, period: 4.8, phase: 1.9, peak: 0.54, drift: 4.2 },
        { x: 808, y: 708, rx: 26, ry: 3.8, period: 4.4, phase: 4.1, peak: 0.48, drift: 4.0 }
      ],
      // 10 slow golden pollen specks drifting inside the sun beams
      specks: [
        { x0: 740, y0: 270, r: 2.2, vx: -1.8, vy: 1.4, sway: 12, period: 9.2, phase: 0.4, peak: 0.48, kind: 'dust' },
        { x0: 792, y0: 295, r: 2.4, vx: 1.6, vy: 1.2, sway: 14, period: 10.4, phase: 1.9, peak: 0.52, kind: 'dust' },
        { x0: 688, y0: 328, r: 2.0, vx: -2.0, vy: 1.6, sway: 11, period: 8.8, phase: 3.2, peak: 0.46, kind: 'dust' },
        { x0: 834, y0: 342, r: 2.3, vx: 1.9, vy: 1.3, sway: 13, period: 9.8, phase: 4.6, peak: 0.50, kind: 'dust' },
        { x0: 758, y0: 374, r: 2.5, vx: -1.4, vy: 1.5, sway: 15, period: 11.0, phase: 1.1, peak: 0.54, kind: 'dust' },
        { x0: 644, y0: 396, r: 2.1, vx: -2.2, vy: 1.4, sway: 12, period: 9.4, phase: 2.7, peak: 0.46, kind: 'dust' },
        { x0: 718, y0: 432, r: 2.3, vx: 1.5, vy: 1.2, sway: 14, period: 10.2, phase: 5.0, peak: 0.48, kind: 'dust' },
        { x0: 806, y0: 448, r: 2.0, vx: -1.6, vy: 1.1, sway: 11, period: 8.6, phase: 0.8, peak: 0.44, kind: 'dust' },
        { x0: 668, y0: 478, r: 2.4, vx: 1.8, vy: 1.4, sway: 13, period: 9.6, phase: 3.9, peak: 0.48, kind: 'dust' },
        { x0: 762, y0: 516, r: 2.2, vx: -1.5, vy: 1.2, sway: 12, period: 10.8, phase: 2.2, peak: 0.44, kind: 'dust' }
      ],
      // Occasional single falling leaf drifting across the glade
      ambientLeaves: {
        firstWait: 2.4,
        minWait: 6.5,
        maxWait: 11.5,
        x0: 260,
        x1: 1020,
        y0: -14,
        y1: 68,
        vx0: -26,
        vx1: 34,
        vy0: 26,
        vy1: 40,
        sway: 30,
        size0: 11,
        size1: 16,
        colors: ['#6ac442', '#9cd44c', '#e0b84a']
      },
      hit: {
        lift: { dx: 3, dy: -7, sx: 1.025, sy: 1.08, midDx: 1, midDy: -2, midSx: 1.01, midSy: 1.02, dur: 400 },
        leaves: {
          mode: 'drop',
          count: 3, strongCount: 4,
          x0: 280, x1: 1000, y0: 48, y1: 175,
          vx0: -38, vx1: 38, vy0: 24, vy1: 68,
          g: 82, drag: 1.25, sway: 52,
          size0: 11, size1: 16, life0: 1.25, life1: 1.95,
          stagger: 0.14, alpha: 0.92,
          colors: ['#5cb83b', '#86cf47', '#b4d94c', '#e4b844']
        }
      },
      super: {
        swell: {
          reactPeak: 'translate3d(-3px,-9px,0) scale(1.05,1.07) rotate(-0.8deg)',
          reactHold: 'translate3d(-2px,-6px,0) scale(1.03,1.045) rotate(-0.5deg)',
          crestStart: 'translate3d(-1px,-2px,0) scale(1.015,1.02) rotate(-0.3deg)',
          crestPeak: 'translate3d(-7px,-15px,0) scale(1.10,1.14) rotate(-1.5deg)',
          crestHold: 'translate3d(-5px,-11px,0) scale(1.07,1.10) rotate(-1.1deg)',
          crestEnd: 'translate3d(0,3px,0) scale(1,0.99) rotate(0deg)',
          crestOp: 0.78,
          crestHoldOp: 0.68
        },
        spray: {
          count: 28,
          x0: 985, x1: 1190, y0: 330, y1: 505,
          vx0: -310, vx1: -45, vy0: -220, vy1: -35,
          size0: 5, size1: 13, life0: 0.42, life1: 0.78,
          g: 530, drag: 1.05, stagger: 0.08, alpha: 0.88
        },
        leaves: {
          mode: 'gust',
          count: 28,
          edgePad: 30, spanX: 250,
          y0: 105, y1: 635,
          speed0: 660, speed1: 1060,
          vy0: -115, vy1: 95,
          g: 88, drag: 0.56, sway: 46,
          size0: 14, size1: 22, life0: 1.05, life1: 1.65,
          stagger: 0.24, alpha: 0.96,
          colors: ['#ffd84d', '#f5a623', '#ffbe3d', '#c8f052', '#d8f56a'],
          edge: '#fff8dc'
        },
        sweepGlow: {
          grad: 'radial-gradient(ellipse 68% 58% at 54% 48%, rgba(255, 240, 178, .62) 0%, rgba(255, 212, 112, .34) 44%, rgba(255, 186, 86, .10) 70%, rgba(255, 186, 86, 0) 92%)',
          peak: 0.78
        }
      }
    }
  };

  function on(regionId) {
    return LOOK_ON && !!(regionId && REGIONS[regionId]);
  }

  function lightFor(regionId, side, flip) {
    var cfg = REGIONS[regionId];
    if (!cfg || !cfg.light) return null;
    var L = cfg.light;
    var baseDir = side === 'p' ? L.pDir : L.wDir;
    // .cr-box.flip applies CSS scaleX(-1), so texture +u points screen-left when flipped.
    var mirror = L.mirrorFlip !== false && !!flip;
    var dx = mirror ? -baseDir[0] : baseDir[0];
    var out = {
      strength: L.strength,
      rim: L.rim,
      warm: L.warm,
      cool: L.cool,
      dir: [dx, baseDir[1]]
    };
    if (L.bounce > 0) {
      out.bounce = clamp(L.bounce, 0, 0.08);
      if (L.bounceColor) out.bounceColor = L.bounceColor;
    }
    return out;
  }

  function staticRigFor(id) {
    var c = G.creatures && G.creatures[id];
    if (c && c.rig && window.STARTER_RIGS && window.STARTER_RIGS[c.rig]) return window.STARTER_RIGS[c.rig];
    if (window.EXTRA_RIGS && window.EXTRA_RIGS[id]) return window.EXTRA_RIGS[id];
    if (c && c.fallbackRig && window.STARTER_RIGS && window.STARTER_RIGS[c.fallbackRig]) return window.STARTER_RIGS[c.fallbackRig];
    return null;
  }

  /* ---------- Per-creature alpha-bounds measurement & scaling (B10) ---------- */
  var alphaCache = {};
  var alphaPending = {};
  var alphaCv = null, alphaCtx = null;
  var ALPHA_S = 96;

  function scanAlpha(im) {
    if (!alphaCv) {
      alphaCv = document.createElement('canvas');
      alphaCv.width = ALPHA_S;
      alphaCv.height = ALPHA_S;
      alphaCtx = alphaCv.getContext('2d', { willReadFrequently: true });
    }
    if (!alphaCtx || !im || !im.naturalWidth || !im.naturalHeight) return null;
    try {
      alphaCtx.clearRect(0, 0, ALPHA_S, ALPHA_S);
      var nw = im.naturalWidth, nh = im.naturalHeight;
      var sc = Math.min(ALPHA_S / nw, ALPHA_S / nh);
      var dw = nw * sc, dh = nh * sc;
      var dx = (ALPHA_S - dw) * 0.5, dy = (ALPHA_S - dh) * 0.5;
      alphaCtx.drawImage(im, dx, dy, dw, dh);
      var data = alphaCtx.getImageData(0, 0, ALPHA_S, ALPHA_S).data;
      var minY = ALPHA_S, maxY = -1, minX = ALPHA_S, maxX = -1;
      for (var y = 0; y < ALPHA_S; y++) {
        var row = y * ALPHA_S * 4;
        for (var x = 0; x < ALPHA_S; x++) {
          if (data[row + x * 4 + 3] > 24) {
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
          }
        }
      }
      if (maxY < minY || maxX < minX) return null;
      return {
        top: minY / ALPHA_S,
        bottom: (maxY + 1) / ALPHA_S,
        left: minX / ALPHA_S,
        right: (maxX + 1) / ALPHA_S
      };
    } catch (e) {
      return null;
    }
  }

  var SUPER_ART = {
    leaf: 'super-leaf.webp',
    water: 'super-water.webp',
    fire: 'super-fire.webp',
    light: 'super-light.webp'
  };
  var superCache = {};

  function superKey(elOrKind) {
    var k = String(elOrKind || '').toLowerCase();
    if (k === 'leaf') return 'leaf';
    if (k === 'water' || k === 'drop') return 'water';
    if (k === 'fire' || k === 'ember') return 'fire';
    return 'light';
  }

  function preloadSuper(elOrKind, basePath) {
    var key = superKey(elOrKind);
    var url = (basePath || '') + 'assets/fx/film/' + SUPER_ART[key];
    var cur = superCache[url];
    if (cur) return cur;
    var im = new Image();
    im.decoding = 'async';
    var entry = { key: key, url: url, img: im, ready: false, failed: false };
    superCache[url] = entry;
    function markReady() {
      if (im.naturalWidth > 0 && im.naturalHeight > 0) entry.ready = true;
      else entry.failed = true;
    }
    im.onload = function () {
      if (im.decode) im.decode().then(markReady, markReady);
      else markReady();
    };
    im.onerror = function () { entry.failed = true; };
    im.src = url;
    return entry;
  }

  function measureAlphaBounds(url, fallbackUrl, cb) {
    if (!url) return;
    if (Object.prototype.hasOwnProperty.call(alphaCache, url)) {
      if (alphaCache[url]) cb(alphaCache[url]);
      return;
    }
    if (alphaPending[url]) {
      alphaPending[url].push(cb);
      return;
    }
    alphaPending[url] = [cb];
    function finish(bounds) {
      alphaCache[url] = bounds || null;
      var list = alphaPending[url] || [];
      delete alphaPending[url];
      if (!bounds) return;
      for (var i = 0; i < list.length; i++) list[i](bounds);
    }
    function tryLoad(src, nextSrc) {
      var im = new Image();
      im.decoding = 'async';
      im.onload = function () { finish(scanAlpha(im)); };
      im.onerror = function () {
        if (nextSrc) tryLoad(nextSrc, null);
        else finish(null);
      };
      im.src = src;
    }
    tryLoad(url, fallbackUrl);
  }

  function hexHue(hex) {
    if (!hex || typeof hex !== 'string') return null;
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    if (h.length !== 6) return null;
    var r = parseInt(h.slice(0, 2), 16) / 255;
    var g = parseInt(h.slice(2, 4), 16) / 255;
    var b = parseInt(h.slice(4, 6), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.01) return null;
    var hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (hh * 60 + 360) % 360;
  }
  function hueDiff(a, b) {
    var ha = hexHue(a), hb = hexHue(b);
    if (ha == null || hb == null) return 180;
    var d = Math.abs(ha - hb) % 360;
    return d > 180 ? 360 - d : d;
  }
  function attackColor(regionId, creature, baseCol, otherCol) {
    var cfg = REGIONS[regionId];
    if (!cfg || !cfg.attackColors || !creature || creature.element !== 'leaf') return baseCol;
    var h = hexHue(baseCol);
    // Shift green leaf glows toward sunlit gold in forest; keep contrasting magenta/orange/red leaf creatures as-is.
    if (h == null || h < 72 || h > 165) return baseCol;
    var gold = cfg.attackColors.leaf || baseCol;
    if (otherCol && hueDiff(gold, otherCol) < 35) return baseCol;
    return gold;
  }

  function syncHopScale(wrap, root) {
    var geo = wrap && wrap._flHopGeo;
    if (!geo) return 1;
    var r = root || (wrap.closest ? wrap.closest('.bt') : null);
    var isStriking = !!(r && r.classList.contains('is-striking'));
    var isCenter = !!wrap.classList.contains('is-center');
    var isClose = !!(r && r.classList.contains('is-close'));
    var H = geo.aboveFeet * geo.s;
    var fullHopBase = 0.26 * geo.jump * geo.size * geo.boxSize * geo.s;
    var effScale = 1;
    var restTop = geo.feetY - H;
    var lift = 0;
    if (isStriking) {
      effScale = 1.07;
      lift = geo.side === 'p'
        ? Math.max(0, (effScale - 1) * (H - 92)) + (2 + 0.01 * H) * effScale
        : Math.max(0, (effScale - 1) * H);
    } else if (isCenter) {
      effScale = 1.16;
      restTop = geo.winFeetY - H * effScale;
    } else if (isClose) {
      restTop = 785 - H * 0.88;
    } else if (geo.side === 'w' && r && r.classList.contains('is-wildturn')) {
      effScale = 1.06;
      restTop = geo.feetY - H * effScale;
    } else if (geo.side === 'p' && r && r.classList.contains('is-stagey')) {
      effScale = 1.03;
      restTop = (geo.feetY + 8) - H * effScale;
    }
    var stretchPad = (H * 0.055 + 6) * effScale;
    var maxHopPx = Math.max(0, (restTop - 104) - lift - stretchPad);
    if (isClose) maxHopPx = Math.min(maxHopPx, 12);
    var fullHopPx = fullHopBase * effScale;
    var hopScale = fullHopPx > 1 ? clamp(maxHopPx / fullHopPx, 0, 1) : 1;
    var actualHopPx = fullHopPx * hopScale;
    wrap._flHopScale = hopScale;
    if (wrap._flHandle && wrap._flHandle.setHopScale) wrap._flHandle.setHopScale(hopScale);
    // Apply the exact same y 104 head limit to the CSS fallback (.cr-fb.fb-hop / .fb-happy) and shadow lift.
    var fbDefaultPx = 0.22 * geo.size * geo.boxSize;
    var fbLocalPx = clamp(maxHopPx / (geo.s * effScale), 0, fbDefaultPx);
    wrap.style.setProperty('--cr-fb-hop-y', (-fbLocalPx).toFixed(1) + 'px');
    wrap.style.setProperty('--cr-hop-lift', clamp(actualHopPx / 100, 0, 1).toFixed(3));
    return hopScale;
  }

  function applyFitScale(wrap, side, id, cfg, bounds) {
    if (!wrap || !bounds) return;
    if (wrap._flCid && wrap._flCid !== id) return;
    var reg = wrap._flRegion ? REGIONS[wrap._flRegion] : null;
    var st = reg && reg.stage ? reg.stage : null;
    var sp = st && (side === 'w' ? st.w : st.p);
    var size = (cfg && cfg.size) || 0.74;
    var g = (cfg && cfg.ground) || [0.5, 0.9];
    var boxSize = (sp && sp.size) || (side === 'w' ? 480 : 484);
    var feetY = (sp && sp.feetY) || (side === 'w' ? 436 : 412);
    var visH = Math.max(0.24, bounds.bottom - bounds.top) * size * boxSize;
    var hoverLift = cfg && cfg.hover ? ((cfg.hover.h || 0.05) + (cfg.hover.amp || 0.025)) * size * boxSize : 0;
    var aboveFeet = Math.max(0.22, g[1] - bounds.top) * size * boxSize + hoverLift;
    var c = G.creatures && G.creatures[id];
    var isStarter = !!(c && c.starter);
    var isGrown = !!(c && c.baseOf);
    var targetH = isStarter ? 272 : isGrown ? 334 : 290;
    var maxScale = isGrown ? 1.12 : 1.20;
    var s = clamp(targetH / visH, 0.72, maxScale);
    var topCap = (feetY - 138) / aboveFeet;
    if (s > topCap) s = topCap;
    s = clamp(s, 0.68, maxScale);
    wrap.style.setProperty('--cr-fit-scale', s.toFixed(3));

    wrap._flHopGeo = {
      side: side,
      feetY: feetY,
      winFeetY: (st && st.winFeetY) || 715,
      boxSize: boxSize,
      size: size,
      aboveFeet: aboveFeet,
      s: s,
      jump: (cfg && cfg.jump) || 1
    };
    syncHopScale(wrap, wrap.closest ? wrap.closest('.bt') : null);

    // Per-creature corner scale & centre from measured horizontal picture bounds so the wild one
    // stays strictly inside x 1036..1272 and the player's fighter inside x 8..244 (with breathing air).
    if (bounds.left != null && bounds.right != null && bounds.right > bounds.left) {
      var flip = !!wrap._flFlip;
      var leftFrac = Math.max(0.05, (flip ? bounds.right - g[0] : g[0] - bounds.left)) * size;
      var rightFrac = Math.max(0.05, (flip ? g[0] - bounds.left : bounds.right - g[0])) * size;
      var pad = 1.04;
      var effL = leftFrac * boxSize * s * pad;
      var effR = rightFrac * boxSize * s * pad;
      var effW = Math.max(60, effL + effR);
      var minX = side === 'w' ? 1036 : 8;
      var maxX = side === 'w' ? 1272 : 244;
      var availW = maxX - minX;
      var midX = (minX + maxX) * 0.5;
      var baseS = side === 'w' ? 0.84 : 0.88;
      var closeS = clamp(Math.min(baseS, availW / effW), 0.40, side === 'w' ? 0.90 : 0.92);
      var closeX = midX - ((effR - effL) * 0.5) * closeS;
      var wtAvailW = side === 'w' ? availW : 204;
      var wtBaseS = side === 'w' ? 0.96 : 0.76;
      var wtS = clamp(Math.min(wtBaseS, wtAvailW / effW), 0.38, side === 'w' ? 0.98 : 0.82);
      var wtX = midX - ((effR - effL) * 0.5) * wtS;
      wrap.style.setProperty('--cr-close-scale', closeS.toFixed(3));
      wrap.style.setProperty('--cr-close-x', closeX.toFixed(1) + 'px');
      wrap.style.setProperty('--cr-close-wt-scale', wtS.toFixed(3));
      wrap.style.setProperty('--cr-close-wt-x', wtX.toFixed(1) + 'px');

      // Side-by-side close-up (:not(.fl-stack)): keep highest opaque pixel >= 14 px below y 592
      // (bottom of tallest upper task/story) while scaling ~20% smaller than stacked corners.
      var sbsFeetY = 792;
      var sbsMaxTop = 606;
      var effAbove = Math.max(60, aboveFeet * s * pad);
      var sbsCap = (sbsFeetY - sbsMaxTop) / effAbove;
      var sbsS = clamp(Math.min(closeS * 0.80, sbsCap), 0.36, closeS * 0.82);
      var sbsX = midX - ((effR - effL) * 0.5) * sbsS;
      var wtSbsS = clamp(Math.min(wtS * 0.80, sbsCap), 0.36, wtS * 0.82);
      var wtSbsX = midX - ((effR - effL) * 0.5) * wtSbsS;
      wrap.style.setProperty('--cr-close-sbs-scale', sbsS.toFixed(3));
      wrap.style.setProperty('--cr-close-sbs-x', sbsX.toFixed(1) + 'px');
      wrap.style.setProperty('--cr-close-wt-sbs-scale', wtSbsS.toFixed(3));
      wrap.style.setProperty('--cr-close-wt-sbs-x', wtSbsX.toFixed(1) + 'px');

      // Soft backing glow centred on the fighter's measured visual body (~1.3x silhouette with feathered edge)
      var off = (cfg && cfg.offset) || [0, 0.03];
      var gx0 = 0.5 + (g[0] - 0.5) * size + off[0];
      var gx = flip ? (1 - gx0) : gx0;
      var gy = 0.5 + (g[1] - 0.5) * size + off[1];
      var hoverMid = cfg && cfg.hover ? (cfg.hover.h || 0.05) * size : 0;
      var bx0 = 0.5 + ((bounds.left + bounds.right) * 0.5 - 0.5) * size + off[0];
      var bx = flip ? (1 - bx0) : bx0;
      var by = 0.5 + ((bounds.top + bounds.bottom) * 0.5 - 0.5) * size + off[1] - hoverMid;
      var cx = gx + (bx - gx) * s;
      var cy = gy + (by - gy) * s;
      var vw = (bounds.right - bounds.left) * size * s;
      var vh = (bounds.bottom - bounds.top) * size * s;
      var gw = clamp(vw * 1.65, 0.56, 1.24);
      var gh = clamp(vh * 1.60, 0.52, 1.18);
      wrap.style.setProperty('--cr-glow-x', (cx * 100).toFixed(2) + '%');
      wrap.style.setProperty('--cr-glow-y', (cy * 100).toFixed(2) + '%');
      wrap.style.setProperty('--cr-glow-w', (gw * 100).toFixed(2) + '%');
      wrap.style.setProperty('--cr-glow-h', (gh * 100).toFixed(2) + '%');

      if (side === 'w') {
        // Keep the wild fighter's full picture strictly inside x <= 1272 during super-hit scale (1.07) + knockback (8 deg).
        var above = aboveFeet * s;
        var reach16 = Math.max(0.832 * effR + 0.095 * above, 0.582 * effR + 0.159 * above);
        var knockRefX = sp && (sp.knockRefX != null ? sp.knockRefX : sp.x);
        var budget = (1264 - (knockRefX != null ? knockRefX : 1010)) / 1.07;
        var kx16 = budget - reach16;
        var kx36 = (budget - 1.08 * effR) / 0.72;
        var kx = clamp(Math.min(34, kx16, kx36), 6, 34);
        wrap.style.setProperty('--cr-knock-super-x', kx.toFixed(1) + 'px');
      }
    }
  }

  function applyRig(wrap, cfg, flip) {
    if (!wrap) return;
    var size = (cfg && cfg.size) || 0.74;
    var off = (cfg && cfg.offset) || [0, 0.03];
    var g = (cfg && cfg.ground) || [0.5, 0.9];
    var gx = 0.5 + (g[0] - 0.5) * size + off[0];
    var gy = 0.5 + (g[1] - 0.5) * size + off[1];
    if (flip) gx = 1 - gx;
    var shScale = clamp(((cfg && cfg.shadow) || 0.27) / 0.28, 0.72, 1.32);
    wrap.style.setProperty('--cr-gx', gx.toFixed(4));
    wrap.style.setProperty('--cr-gy', gy.toFixed(4));
    wrap.style.setProperty('--cr-sh-w', shScale.toFixed(3));
    wrap.classList.toggle('is-hover', !!(cfg && cfg.hover));
    wrap._flCfg = cfg;
    wrap._flFlip = !!flip;
    if (wrap._flBounds && wrap._flCid) {
      applyFitScale(wrap, wrap._flSide || 'p', wrap._flCid, cfg, wrap._flBounds);
    }
  }

  // Returns extra options for battle.js's mount() and applies known rig alignment synchronously.
  function creatureOpts(regionId, side, wrap, flip, id, basePath) {
    var known = staticRigFor(id);
    var c = G.creatures && G.creatures[id];
    var prefix = basePath || '';
    var imgUrl = prefix + ((c && c.img) || ('assets/creatures/' + id + '.webp'));
    var fbUrl = c && c.fallbackImg ? prefix + c.fallbackImg : null;
    if (wrap) {
      wrap._flRegion = regionId;
      wrap._flCid = id;
      wrap._flSide = side;
      wrap._flFlip = !!flip;
      wrap._flCfg = known;
      wrap._flBounds = Object.prototype.hasOwnProperty.call(alphaCache, imgUrl) ? alphaCache[imgUrl] : null;
      wrap._flHopScale = null;
      wrap._flHopGeo = null;
      wrap.style.setProperty('--cr-fit-scale', '1');
      wrap.style.removeProperty('--cr-fb-hop-y');
      wrap.style.removeProperty('--cr-close-scale');
      wrap.style.removeProperty('--cr-close-x');
      wrap.style.removeProperty('--cr-close-wt-scale');
      wrap.style.removeProperty('--cr-close-wt-x');
      wrap.style.removeProperty('--cr-close-sbs-scale');
      wrap.style.removeProperty('--cr-close-sbs-x');
      wrap.style.removeProperty('--cr-close-wt-sbs-scale');
      wrap.style.removeProperty('--cr-close-wt-sbs-x');
      wrap.style.removeProperty('--cr-glow-x');
      wrap.style.removeProperty('--cr-glow-y');
      wrap.style.removeProperty('--cr-glow-w');
      wrap.style.removeProperty('--cr-glow-h');
      wrap.style.removeProperty('--cr-knock-super-x');
    }
    if (known) applyRig(wrap, known, flip);
    if (wrap) {
      measureAlphaBounds(imgUrl, fbUrl, function (bounds) {
        if (wrap._flCid !== id) return;
        wrap._flBounds = bounds;
        applyFitScale(wrap, side, id, wrap._flCfg || known, bounds);
      });
    }
    return {
      light: lightFor(regionId, side, flip),
      noShadow: true,
      hopScale: wrap && wrap._flHopScale != null ? wrap._flHopScale : undefined,
      noHappySpin: true,
      hurtFlash: { color: [1.0, 0.78, 0.56], peak: 0.34, dur: 0.18 },
      onRig: function (cfg) { applyRig(wrap, cfg, flip); }
    };
  }

  /* ---------- Pre-rendered small canvas sprite stamps ---------- */
  function makeGlintSprite() {
    var cv = document.createElement('canvas');
    cv.width = 64; cv.height = 16;
    var cx = cv.getContext('2d');
    cx.save();
    cx.translate(32, 8);
    cx.scale(1, 0.25);
    var gr = cx.createRadialGradient(0, 0, 0, 0, 0, 30);
    gr.addColorStop(0, 'rgba(255,253,242,1)');
    gr.addColorStop(0.35, 'rgba(255,226,162,0.82)');
    gr.addColorStop(0.75, 'rgba(255,196,128,0.22)');
    gr.addColorStop(1, 'rgba(255,196,128,0)');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.arc(0, 0, 30, 0, TAU);
    cx.fill();
    cx.restore();
    return cv;
  }

  function makeSpeckSprite(inner, outer) {
    var cv = document.createElement('canvas');
    cv.width = 24; cv.height = 24;
    var cx = cv.getContext('2d');
    var gr = cx.createRadialGradient(12, 12, 0, 12, 12, 11);
    gr.addColorStop(0, inner);
    gr.addColorStop(0.45, outer);
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.arc(12, 12, 11, 0, TAU);
    cx.fill();
    return cv;
  }

  function makeStreakCanvas() {
    var cv = document.createElement('canvas');
    cv.width = 24; cv.height = 80;
    var cx = cv.getContext('2d');
    cx.save();
    cx.translate(12, 40);
    cx.scale(0.30, 1);
    var gr = cx.createRadialGradient(0, 0, 0, 0, 0, 38);
    gr.addColorStop(0, 'rgba(248,255,254,0.95)');
    gr.addColorStop(0.42, 'rgba(222,248,244,0.58)');
    gr.addColorStop(0.78, 'rgba(200,238,236,0.16)');
    gr.addColorStop(1, 'rgba(200,238,236,0)');
    cx.fillStyle = gr;
    cx.beginPath();
    cx.arc(0, 0, 38, 0, TAU);
    cx.fill();
    cx.restore();
    return cv;
  }

  function makeLeafSprite(col) {
    var cv = document.createElement('canvas');
    cv.width = 28; cv.height = 20;
    var cx = cv.getContext('2d');
    cx.save();
    cx.translate(14, 10);
    cx.beginPath();
    cx.moveTo(-11, 0);
    cx.quadraticCurveTo(0, -8.5, 11, 0);
    cx.quadraticCurveTo(0, 8.5, -11, 0);
    cx.closePath();
    cx.fillStyle = col || '#72c844';
    cx.fill();
    cx.strokeStyle = 'rgba(28, 54, 24, 0.45)';
    cx.lineWidth = 1.2;
    cx.beginPath();
    cx.moveTo(-8, 0);
    cx.lineTo(8, 0);
    cx.stroke();
    cx.restore();
    return cv;
  }

  /* ---------- Mount the painted film look ---------- */
  function mount(opts) {
    opts = opts || {};
    var regId = opts.regionId || 'bay';
    var root = opts.root;
    var arena = opts.arena;
    var base = opts.base || '';
    var cfg = REGIONS[regId];
    if (!root || !arena || !cfg) {
      return {
        active: function () { return false; },
        hit: function () {},
        superHit: function () {},
        shake: function () { return false; },
        setDusk: function () {},
        state: function () { return { look: 'film', region: regId, layers: 0, moving: 0, near: [], events: 0 }; },
        destroy: function () {}
      };
    }

    var dead = false;
    var rafId = 0, lastTs = 0, lastDrawTs = 0, elapsed = 0, calmWatch = 0;
    var timers = [], anims = [];
    var events = 0, duskVal = 0;
    var nearInUse = [];
    var nearRefs = { left: null, right: null, top: null };
    var assetDir = base + cfg.dir;

    function later(fn, ms) {
      var id = setTimeout(function () {
        var i = timers.indexOf(id);
        if (i >= 0) timers.splice(i, 1);
        if (!dead) fn();
      }, ms);
      timers.push(id);
      return id;
    }

    function trackAnim(el, frames, animOpts) {
      if (!el || !el.animate || dead) return null;
      try {
        var an = el.animate(frames, animOpts);
        anims.push(an);
        an.onfinish = an.oncancel = function () {
          var i = anims.indexOf(an);
          if (i >= 0) anims.splice(i, 1);
        };
        return an;
      } catch (e) { return null; }
    }

    // Safely test an image before inserting its DOM element so missing files never break or log errors.
    function loadPiece(url, onOk, onErr) {
      var im = new Image();
      im.decoding = 'async';
      im.alt = '';
      im.onload = function () {
        if (dead) return;
        if (!im.naturalWidth) { if (onErr) onErr(); return; }
        onOk(im);
      };
      im.onerror = function () {
        if (!dead && onErr) onErr();
      };
      im.src = url;
    }

    arena.style.backgroundImage = '';

    // Apply per-region geometry, lighting shadow, and dusk/prompt variables onto root (cleaned up in destroy).
    var rootVars = [];
    function setRootVar(name, val) {
      if (val == null || val === '') return;
      root.style.setProperty(name, String(val));
      rootVars.push(name);
    }
    if (cfg.bg) setRootVar('--film-bg', cfg.bg);
    if (cfg.duskPatch) setRootVar('--film-dusk-patch', cfg.duskPatch);
    if (cfg.promptPatch) setRootVar('--film-prompt-patch', cfg.promptPatch);
    if (cfg.stage) {
      var st = cfg.stage;
      if (st.p) {
        if (st.p.size != null) setRootVar('--film-p-size', st.p.size + 'px');
        if (st.p.x != null) setRootVar('--film-p-x', st.p.x + 'px');
        if (st.p.feetY != null) setRootVar('--film-p-feet-y', st.p.feetY + 'px');
      }
      if (st.w) {
        if (st.w.size != null) setRootVar('--film-w-size', st.w.size + 'px');
        if (st.w.x != null) setRootVar('--film-w-x', st.w.x + 'px');
        if (st.w.feetY != null) setRootVar('--film-w-feet-y', st.w.feetY + 'px');
      }
      if (st.lungePX != null) setRootVar('--film-lunge-p-x', st.lungePX + 'px');
      if (st.lungeWX != null) setRootVar('--film-lunge-w-x', st.lungeWX + 'px');
      if (st.superLungeX != null) setRootVar('--film-lunge-super-x', st.superLungeX + 'px');
      if (st.feetRatio != null) setRootVar('--film-feet-ratio', st.feetRatio);
      if (st.winX != null) setRootVar('--film-win-x', st.winX + 'px');
      if (st.winFeetY != null) setRootVar('--film-win-feet-y', st.winFeetY + 'px');
      if (Array.isArray(st.camOrigin)) {
        setRootVar('--film-cam-ox', st.camOrigin[0] + 'px');
        setRootVar('--film-cam-oy', st.camOrigin[1] + 'px');
      }
    }
    if (cfg.waterShadow) {
      var wsCfg = cfg.waterShadow;
      if (Array.isArray(wsCfg.p)) {
        setRootVar('--film-sh-lunge-p-x', wsCfg.p[0] + 'px');
        setRootVar('--film-sh-lunge-p-y', wsCfg.p[1] + 'px');
      }
      if (Array.isArray(wsCfg.w)) {
        setRootVar('--film-sh-lunge-w-x', wsCfg.w[0] + 'px');
        setRootVar('--film-sh-lunge-w-y', wsCfg.w[1] + 'px');
      }
      if (Array.isArray(wsCfg.superP)) {
        setRootVar('--film-sh-lunge-super-x', wsCfg.superP[0] + 'px');
        setRootVar('--film-sh-lunge-super-y', wsCfg.superP[1] + 'px');
      }
    }
    if (cfg.light && cfg.light.shadow) {
      var ls = cfg.light.shadow;
      if (ls.p) {
        if (ls.p.left != null) setRootVar('--film-sh-p-left', ls.p.left);
        if (ls.p.rot != null) setRootVar('--film-sh-p-rot', ls.p.rot);
      }
      if (ls.w) {
        if (ls.w.left != null) setRootVar('--film-sh-w-left', ls.w.left);
        if (ls.w.rot != null) setRootVar('--film-sh-w-rot', ls.w.rot);
      }
    }

    /* ---- Layer 1: Far camera + slowly drifting painting & sun breath (depth: least) ---- */
    var farCam = document.createElement('div');
    farCam.className = 'fl-far-cam';

    var backdrop = document.createElement('div');
    backdrop.className = 'fl-backdrop';
    backdrop.style.setProperty('--fl-dx', (cfg.far.dx || 4.5) + 'px');
    backdrop.style.setProperty('--fl-dy', (cfg.far.dy || 2) + 'px');
    backdrop.style.setProperty('--fl-dur', (cfg.far.dur || 26) + 's');

    var dayEl = document.createElement('div');
    dayEl.className = 'fl-art fl-day';
    dayEl.style.width = cfg.artW + 'px';
    dayEl.style.height = cfg.artH + 'px';
    backdrop.appendChild(dayEl);
    loadPiece(assetDir + cfg.day, function (im) {
      im.width = cfg.artW; im.height = cfg.artH;
      dayEl.appendChild(im);
    }, function () {
      var fb = cfg.fallbackBg || ('assets/bg/arena-' + regId + '.webp');
      root.classList.add('fl-day-fallback');
      arena.style.backgroundImage = 'url("' + base + fb + '")';
    });

    // One slow warm light that breathes around the sun (opacity 0.0 to 0.25, never a flash)
    var sunGlow = null;
    if (cfg.sun) {
      sunGlow = document.createElement('div');
      sunGlow.className = 'fl-sun-glow';
      var sr = cfg.sun.r || 280;
      sunGlow.style.left = (cfg.sun.x - sr) + 'px';
      sunGlow.style.top = (cfg.sun.y - sr) + 'px';
      sunGlow.style.width = (sr * 2) + 'px';
      sunGlow.style.height = (sr * 2) + 'px';
      sunGlow.style.setProperty('--sun-dur', (cfg.sun.dur || 9.6) + 's');
      if (cfg.sun.minOp != null) sunGlow.style.setProperty('--sun-op-min', String(cfg.sun.minOp));
      if (cfg.sun.maxOp != null) sunGlow.style.setProperty('--sun-op-max', String(cfg.sun.maxOp));
      if (cfg.sun.grad) sunGlow.style.setProperty('--sun-grad', cfg.sun.grad);
      backdrop.appendChild(sunGlow);

      // Optional wide soft light beams radiating from the sun (opacity only, slow breath)
      if (Array.isArray(cfg.sun.beams)) {
        cfg.sun.beams.forEach(function (bm) {
          var beamEl = document.createElement('div');
          beamEl.className = 'fl-sun-beam';
          var bw = bm.w || 160;
          var bh = bm.h || 480;
          var minOp = bm.minOp != null ? bm.minOp : 0.05;
          var maxOp = bm.maxOp != null ? bm.maxOp : 0.18;
          beamEl.style.left = (cfg.sun.x + (bm.ox || 0) - bw * 0.5).toFixed(1) + 'px';
          beamEl.style.top = (cfg.sun.y + (bm.oy || 0)).toFixed(1) + 'px';
          beamEl.style.width = bw + 'px';
          beamEl.style.height = bh + 'px';
          beamEl.style.setProperty('--bm-ang', (bm.angle || 0) + 'deg');
          beamEl.style.setProperty('--bm-min', String(minOp));
          beamEl.style.setProperty('--bm-max', String(maxOp));
          beamEl.style.setProperty('--bm-still', ((minOp + maxOp) * 0.5).toFixed(3));
          beamEl.style.setProperty('--bm-dur', (bm.dur || 12) + 's');
          if (bm.grad) beamEl.style.setProperty('--bm-grad', bm.grad);
          if (bm.delay) beamEl.style.animationDelay = bm.delay + 's';
          backdrop.appendChild(beamEl);
        });
      }
    }

    farCam.appendChild(backdrop);
    arena.insertBefore(farCam, arena.firstChild);

    /* ---- Layer 1b: Water camera layer (moves a little more than painting on super hit) ---- */
    var waveCam = document.createElement('div');
    waveCam.className = 'fl-wave-cam';
    var waveDrift = document.createElement('div');
    waveDrift.className = 'fl-wave-drift';
    waveDrift.style.setProperty('--fl-dx', (cfg.far.dx || 4.5) + 'px');
    waveDrift.style.setProperty('--fl-dy', (cfg.far.dy || 2) + 'px');
    waveDrift.style.setProperty('--fl-dur', (cfg.far.dur || 26) + 's');
    waveCam.appendChild(waveDrift);
    arena.insertBefore(waveCam, farCam.nextSibling);

    // Moving water layers (waves/surf or waterfall/brook) anchored to the painting's exact coordinate frame
    var wavesLoaded = 0;
    var waveRefs = { super: null, hit: null };
    var waveList = [];
    (cfg.waves || []).forEach(function (wv) {
      loadPiece(assetDir + wv.file, function (im) {
        var box = wv.box;
        var sx = box.x / cfg.scale;
        var sy = box.y / cfg.scale - cfg.cropTop;
        var sw = box.w / cfg.scale;
        var sh = box.h / cfg.scale;
        var wrap = document.createElement('div');
        wrap.className = 'fl-wave-wrap fl-wave-' + wv.id;
        wrap.style.left = sx.toFixed(1) + 'px';
        wrap.style.top = sy.toFixed(1) + 'px';
        wrap.style.width = sw.toFixed(1) + 'px';
        wrap.style.height = sh.toFixed(1) + 'px';
        var react = document.createElement('div');
        react.className = 'fl-wave-react';
        if (wv.origin) react.style.transformOrigin = wv.origin;
        var inner = document.createElement('div');
        inner.className = 'fl-wave-move';
        inner.style.setProperty('--wv-dx', (wv.dx != null ? wv.dx : 2) + 'px');
        inner.style.setProperty('--wv-dy', (wv.dy != null ? wv.dy : 6) + 'px');
        if (wv.fromZero) {
          inner.style.setProperty('--wv-x0', '0px');
          inner.style.setProperty('--wv-y0', '0px');
          inner.style.setProperty('--wv-x1', (wv.dx || 0) + 'px');
          inner.style.setProperty('--wv-y1', (wv.dy || 0) + 'px');
        }
        inner.style.setProperty('--wv-dur', (wv.dur || 6) + 's');
        inner.style.animationDelay = (wv.delay || 0) + 's';
        inner.appendChild(im);
        react.appendChild(inner);

        // Optional soft pale streak sprites running down a waterfall layer (transform & opacity only)
        if (Array.isArray(wv.streaks) && wv.streaks.length) {
          wv.streaks.forEach(function (stSpec) {
            var spCv = makeStreakCanvas();
            spCv.className = 'fl-fall-streak';
            var stW = stSpec.w || 18;
            var stH = stSpec.h || 64;
            var y0Px = (stSpec.y0 != null ? stSpec.y0 : 0.14) * sh;
            var y1Px = (stSpec.y1 != null ? stSpec.y1 : 0.80) * sh;
            var travelY = Math.max(24, y1Px - y0Px - stH * 0.5);
            spCv.style.left = ((stSpec.x != null ? stSpec.x : 0.5) * sw - stW * 0.5).toFixed(1) + 'px';
            spCv.style.top = y0Px.toFixed(1) + 'px';
            spCv.style.width = stW + 'px';
            spCv.style.height = stH + 'px';
            spCv.style.setProperty('--st-dx', (stSpec.dx || 0) + 'px');
            spCv.style.setProperty('--st-dy', travelY.toFixed(1) + 'px');
            spCv.style.setProperty('--st-tilt', (stSpec.tilt || 0) + 'deg');
            spCv.style.setProperty('--st-dur', (stSpec.dur || 1.5) + 's');
            spCv.style.setProperty('--st-peak', String(stSpec.peak != null ? stSpec.peak : 0.34));
            if (stSpec.delay) spCv.style.animationDelay = stSpec.delay + 's';
            react.appendChild(spCv);
          });
        }

        wrap.appendChild(react);
        var crest = null;
        var role = wv.role || (wv.id === 'wave' ? 'super' : wv.id === 'surf' ? 'hit' : null);
        if (wv.crest || role === 'super') {
          crest = document.createElement('div');
          crest.className = 'fl-wave-crest';
          if (wv.origin) crest.style.transformOrigin = wv.origin;
          var copy = im.cloneNode(false);
          copy.alt = '';
          crest.appendChild(copy);
          wrap.appendChild(crest);
        }
        waveDrift.appendChild(wrap);
        var ref = { id: wv.id, role: role, wrap: wrap, react: react, crest: crest };
        waveList.push(ref);
        if (role) waveRefs[role] = ref;
        wavesLoaded++;
      });
    });

    /* ---- Layer 1c: Dusk camera layer (covers painting + waves; visibility:hidden while opacity 0) ---- */
    var duskCam = document.createElement('div');
    duskCam.className = 'fl-dusk-cam';
    var duskDrift = document.createElement('div');
    duskDrift.className = 'fl-dusk-drift';
    duskDrift.style.setProperty('--fl-dx', (cfg.far.dx || 4.5) + 'px');
    duskDrift.style.setProperty('--fl-dy', (cfg.far.dy || 2) + 'px');
    duskDrift.style.setProperty('--fl-dur', (cfg.far.dur || 26) + 's');
    var duskEl = document.createElement('div');
    duskEl.className = 'fl-art fl-dusk';
    duskEl.style.width = cfg.artW + 'px';
    duskEl.style.height = cfg.artH + 'px';
    duskEl.style.opacity = '0';
    duskEl.style.visibility = 'hidden';
    duskDrift.appendChild(duskEl);
    duskCam.appendChild(duskDrift);
    arena.insertBefore(duskCam, waveCam.nextSibling);
    if (cfg.dusk) {
      loadPiece(assetDir + cfg.dusk, function (im) {
        im.width = cfg.artW; im.height = cfg.artH;
        duskEl.appendChild(im);
      });
    }

    /* ---- Layer 2: Half-res water glitter, air specks & optional drifting leaf canvas (<= 24 fps) ---- */
    var midCam = document.createElement('div');
    midCam.className = 'fl-mid-cam';
    var detailCv = document.createElement('canvas');
    detailCv.className = 'fl-cv';
    detailCv.width = CV_W;
    detailCv.height = CV_H;
    var detailCtx = detailCv.getContext('2d');
    midCam.appendChild(detailCv);
    arena.appendChild(midCam);

    var glintImg = makeGlintSprite();
    var dustImg = makeSpeckSprite('rgba(255,248,224,0.95)', 'rgba(255,222,158,0.42)');
    var mistImg = makeSpeckSprite('rgba(255,255,255,0.92)', 'rgba(202,240,255,0.40)');
    var glints = cfg.glints || [];
    var specks = (cfg.specks || []).slice(0, 14).map(function (sp) {
      return {
        x0: sp.x0, y0: sp.y0, r: sp.r, vx: sp.vx, vy: sp.vy,
        sway: sp.sway, period: sp.period, phase: sp.phase, peak: sp.peak, kind: sp.kind
      };
    });

    // Optional occasional single falling leaf on the detail canvas (used by forest)
    var leafCfg = cfg.ambientLeaves || null;
    var leafImgs = leafCfg ? (leafCfg.colors || ['#6ac442']).map(makeLeafSprite) : null;
    var ambientLeaf = leafCfg ? { active: false, wait: leafCfg.firstWait != null ? leafCfg.firstWait : 3.0 } : null;

    function spawnAmbientLeaf() {
      var lc = leafCfg;
      ambientLeaf.active = true;
      ambientLeaf.age = 0;
      ambientLeaf.x = lc.x0 + Math.random() * (lc.x1 - lc.x0);
      ambientLeaf.y = lc.y0 + Math.random() * (lc.y1 - lc.y0);
      ambientLeaf.vx = lc.vx0 + Math.random() * (lc.vx1 - lc.vx0);
      ambientLeaf.vy = lc.vy0 + Math.random() * (lc.vy1 - lc.vy0);
      ambientLeaf.sway = (lc.sway || 28) * (0.75 + Math.random() * 0.5);
      ambientLeaf.phase = Math.random() * TAU;
      ambientLeaf.rot = Math.random() * TAU;
      ambientLeaf.vr = (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.65);
      ambientLeaf.flip = Math.random() * TAU;
      ambientLeaf.vf = 1.6 + Math.random() * 1.4;
      ambientLeaf.size = (lc.size0 || 11) + Math.random() * ((lc.size1 || 16) - (lc.size0 || 11));
      ambientLeaf.img = leafImgs[Math.floor(Math.random() * leafImgs.length)];
    }

    function drawDetail(dt, frozen) {
      if (!detailCtx || dead) return;
      if (!frozen) elapsed += dt;
      var t = frozen ? 1.4 : elapsed;
      var cx = detailCtx;
      cx.clearRect(0, 0, CV_W, CV_H);

      var i, g, sp, s, a, x, y, rw, rh;
      // Sun glitter on water
      for (i = 0; i < glints.length; i++) {
        g = glints[i];
        s = 0.5 + 0.5 * Math.sin(t * (TAU / g.period) + g.phase);
        a = g.peak * s * s;
        if (a < 0.025) continue;
        x = (g.x + Math.sin(t * 0.9 + g.phase) * g.drift) * 0.5;
        y = g.y * 0.5;
        rw = g.rx * (0.75 + 0.35 * s) * 0.5;
        rh = g.ry * (0.85 + 0.2 * s) * 0.5;
        cx.globalAlpha = a * (1 - duskVal * 0.75);
        cx.drawImage(glintImg, x - rw, y - rh, rw * 2, rh * 2);
      }

      // Up to 14 slow tiny specks (warm dust / pollen / sea mist)
      for (i = 0; i < specks.length; i++) {
        sp = specks[i];
        var cyc = ((t / sp.period) + sp.phase / TAU) % 1;
        if (cyc < 0) cyc += 1;
        a = sp.peak * Math.sin(cyc * Math.PI);
        if (a < 0.02) continue;
        x = (sp.x0 + sp.vx * sp.period * cyc + Math.sin(t * 0.7 + sp.phase) * sp.sway) * 0.5;
        y = (sp.y0 + sp.vy * sp.period * cyc) * 0.5;
        rw = sp.r * 1.4;
        cx.globalAlpha = a * (1 - duskVal * 0.6);
        cx.drawImage(sp.kind === 'mist' ? mistImg : dustImg, x - rw, y - rw, rw * 2, rw * 2);
      }

      // Occasional single falling leaf drifting across the glade
      if (ambientLeaf && !frozen) {
        if (!ambientLeaf.active) {
          ambientLeaf.wait -= dt;
          if (ambientLeaf.wait <= 0) spawnAmbientLeaf();
        } else {
          ambientLeaf.age += dt;
          ambientLeaf.x += (ambientLeaf.vx + Math.sin(ambientLeaf.age * 1.5 + ambientLeaf.phase) * ambientLeaf.sway) * dt;
          ambientLeaf.y += ambientLeaf.vy * dt;
          ambientLeaf.rot += ambientLeaf.vr * dt;
          ambientLeaf.flip += ambientLeaf.vf * dt;
          if (ambientLeaf.y > 760 || ambientLeaf.x < -30 || ambientLeaf.x > 1310) {
            ambientLeaf.active = false;
            ambientLeaf.wait = leafCfg.minWait + Math.random() * (leafCfg.maxWait - leafCfg.minWait);
          } else {
            var fadeIn = clamp(ambientLeaf.age / 0.6, 0, 1);
            var fadeOut = ambientLeaf.y > 660 ? clamp((760 - ambientLeaf.y) / 100, 0, 1) : 1;
            var la = 0.86 * fadeIn * fadeOut * (1 - duskVal * 0.75);
            if (la > 0.02) {
              var lw = ambientLeaf.size * 0.9;
              var lh = ambientLeaf.size * 0.64 * Math.max(0.28, Math.abs(Math.cos(ambientLeaf.flip)));
              cx.save();
              cx.globalAlpha = la;
              cx.translate(ambientLeaf.x * 0.5, ambientLeaf.y * 0.5);
              cx.rotate(ambientLeaf.rot);
              cx.drawImage(ambientLeaf.img, -lw * 0.5, -lh * 0.5, lw, lh);
              cx.restore();
            }
          }
        }
      }
      cx.globalAlpha = 1;
    }

    var everConnected = !!(root.isConnected && arena.isConnected);

    function checkConnected() {
      var conn = !!(root && root.isConnected && arena && arena.isConnected && (!detailCv || detailCv.isConnected));
      if (conn) { everConnected = true; return true; }
      if (everConnected) destroy();
      else stopLoop();
      return false;
    }

    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      lastTs = 0;
    }

    var duskIn = false;
    var duskSleepTimer = 0;

    function tick(ts) {
      rafId = 0;
      if (dead || !checkConnected()) return;
      if (!detailCv || document.hidden || fast() || still() || fxLite() || duskIn) {
        syncMotion();
        return;
      }
      if (!lastDrawTs || ts - lastDrawTs >= CV_STEP) {
        var dt = lastTs ? Math.min(0.1, (ts - lastTs) / 1000) : 0.04;
        lastTs = ts;
        lastDrawTs = ts;
        drawDetail(dt, false);
      }
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (dead || !detailCv || rafId || !checkConnected()) return;
      if (document.hidden || fast() || still() || fxLite() || duskIn) return;
      lastTs = 0; lastDrawTs = 0;
      rafId = requestAnimationFrame(tick);
    }

    function syncMotion() {
      if (dead || !checkConnected()) return;
      var isFast = fast();
      var pause = document.hidden || isFast || still() || fxLite() || duskIn;
      root.classList.toggle('fl-paused', pause);
      root.classList.toggle('fl-fast', isFast);
      if (document.hidden || isFast || still() || fxLite()) {
        cancelWaveAnims();
      }
      if (pause) {
        stopLoop();
        if (detailCtx) {
          if (still() && !fxLite() && !isFast && !duskIn) drawDetail(0, true);
          else detailCtx.clearRect(0, 0, CV_W, CV_H);
        }
      } else if (!rafId) {
        startLoop();
      }
    }

    function onVis() { syncMotion(); }
    document.addEventListener('visibilitychange', onVis);
    if (mqlReduce && mqlReduce.addEventListener) mqlReduce.addEventListener('change', onVis);
    else if (mqlReduce && mqlReduce.addListener) mqlReduce.addListener(onVis);

    syncMotion();
    calmWatch = setInterval(syncMotion, 500);

    /* ---- Layer 3: Near foreground cutouts in front of fighters (z-index 4) ---- */
    var nearEl = document.createElement('div');
    nearEl.className = 'fl-near';
    var nearCfg = cfg.near || {};

    function addNear(slot, spec) {
      if (!spec || !spec.file) return;
      loadPiece(assetDir + spec.file, function (im) {
        var kick = document.createElement('div');
        kick.className = 'fl-near-piece fl-near-' + slot;
        kick.style.width = spec.w + 'px';
        kick.style.height = spec.h + 'px';
        if (spec.x != null) kick.style.left = spec.x + 'px';
        if (spec.right != null) kick.style.right = spec.right + 'px';
        if (spec.y != null) kick.style.top = spec.y + 'px';
        if (spec.bottom != null) kick.style.bottom = spec.bottom + 'px';
        var sway = document.createElement('div');
        sway.className = 'fl-near-sway fl-near-sway-' + slot;
        sway.style.setProperty('--fl-sway', (spec.swayDeg || 1) + 'deg');
        sway.style.setProperty('--fl-sway-dur', (spec.swayDur || 8) + 's');
        im.width = spec.w; im.height = spec.h;
        sway.appendChild(im);
        kick.appendChild(sway);
        nearEl.appendChild(kick);
        nearRefs[slot] = kick;
        if (nearInUse.indexOf(slot) < 0) nearInUse.push(slot);
      });
    }

    addNear('left', nearCfg.left);
    addNear('right', nearCfg.right);
    addNear('top', nearCfg.top);
    root.insertBefore(nearEl, arena.nextSibling);

    /* ---- Painted super-hit wave layers: main full-size sweep behind both fighters (z 2, in front of bay)
       and a low, brief foreground copy in front (z 4) kept clear of the target's body after impact.
       Dimensions stay fixed at mount; prepareSuper sets src on these very two <img>s and awaits their decode(),
       so at the hit only transform and opacity change. ---- */
    var SUPER_W = 1150, SUPER_H = 780;
    var SUPER_FW = 598, SUPER_FH = 406;

    var superBackEl = document.createElement('div');
    superBackEl.className = 'fl-super-layer fl-super-back';
    var superBackWrap = document.createElement('div');
    superBackWrap.className = 'fl-super-wrap';
    var sweepGlowCfg = cfg.super && cfg.super.sweepGlow ? cfg.super.sweepGlow : null;
    var superGlowEl = null;
    if (sweepGlowCfg && sweepGlowCfg.grad) {
      superGlowEl = document.createElement('div');
      superGlowEl.className = 'fl-super-glow';
      superGlowEl.style.left = '0px';
      superGlowEl.style.top = '0px';
      superGlowEl.style.width = SUPER_W + 'px';
      superGlowEl.style.height = SUPER_H + 'px';
      superGlowEl.style.background = sweepGlowCfg.grad;
      superGlowEl.style.opacity = '0';
      superBackWrap.appendChild(superGlowEl);
    }
    var superBackImg = document.createElement('img');
    superBackImg.className = 'fl-super-img';
    superBackImg.alt = '';
    superBackImg.decoding = 'async';
    superBackImg.style.left = '0px';
    superBackImg.style.top = '0px';
    superBackImg.style.width = SUPER_W + 'px';
    superBackImg.style.height = SUPER_H + 'px';
    superBackImg.style.opacity = '0';
    superBackWrap.appendChild(superBackImg);
    superBackEl.appendChild(superBackWrap);

    var superFrontEl = document.createElement('div');
    superFrontEl.className = 'fl-super-layer fl-super-front';
    var superFrontWrap = document.createElement('div');
    superFrontWrap.className = 'fl-super-wrap';
    var superFrontImg = document.createElement('img');
    superFrontImg.className = 'fl-super-img';
    superFrontImg.alt = '';
    superFrontImg.decoding = 'async';
    superFrontImg.style.left = '0px';
    superFrontImg.style.top = '0px';
    superFrontImg.style.width = SUPER_FW + 'px';
    superFrontImg.style.height = SUPER_FH + 'px';
    superFrontImg.style.opacity = '0';
    superFrontWrap.appendChild(superFrontImg);
    superFrontEl.appendChild(superFrontWrap);

    root.insertBefore(superBackEl, nearEl);
    root.insertBefore(superFrontEl, nearEl);

    function cancelElAnims(el) {
      if (!el || !el.getAnimations) return;
      try {
        el.getAnimations().forEach(function (a) {
          try { a.cancel(); } catch (e) { /* ignore */ }
        });
      } catch (e) { /* ignore */ }
    }

    var superPreparedUrl = '';
    var superPreparedReady = false;
    var superPreparedGen = 0;

    function loadAndDecodeImg(im, url) {
      return new Promise(function (resolve) {
        if (im.decode) {
          im.src = url;
          im.decode().then(
            function () { resolve(!!(im.complete && im.naturalWidth > 0 && im.naturalHeight > 0)); },
            function () { resolve(false); }
          );
          return;
        }
        function done(ok) {
          im.removeEventListener('load', onLoad);
          im.removeEventListener('error', onErr);
          resolve(!!(ok && im.complete && im.naturalWidth > 0 && im.naturalHeight > 0));
        }
        function onLoad() { done(true); }
        function onErr() { done(false); }
        im.addEventListener('load', onLoad);
        im.addEventListener('error', onErr);
        im.src = url;
      });
    }

    function prepareSuper(elOrKind) {
      var key = superKey(elOrKind);
      var url = base + 'assets/fx/film/' + SUPER_ART[key];
      if (superPreparedUrl === url && superPreparedReady &&
          superBackImg.complete && superBackImg.naturalWidth > 0 &&
          superFrontImg.complete && superFrontImg.naturalWidth > 0) {
        return Promise.resolve(true);
      }
      var pGen = ++superPreparedGen;
      superPreparedUrl = url;
      superPreparedReady = false;
      return Promise.all([
        loadAndDecodeImg(superBackImg, url),
        loadAndDecodeImg(superFrontImg, url)
      ]).then(function (ok) {
        if (dead || pGen !== superPreparedGen || superPreparedUrl !== url) return false;
        superPreparedReady = !!(ok[0] && ok[1]);
        return superPreparedReady;
      });
    }

    var superAnims = [];
    var superGen = 0;
    function clearSuperWave() {
      superGen++;
      superAnims.slice().forEach(function (a) {
        try { a.onfinish = a.oncancel = null; a.cancel(); } catch (e) { /* ignore */ }
      });
      superAnims.length = 0;
      cancelElAnims(superBackImg);
      cancelElAnims(superFrontImg);
      if (superGlowEl) {
        cancelElAnims(superGlowEl);
        superGlowEl.style.opacity = '0';
        superGlowEl.style.transform = '';
      }
      superBackImg.style.opacity = '0';
      superBackImg.style.transform = '';
      superFrontImg.style.opacity = '0';
      superFrontImg.style.transform = '';
    }
    clearSuperWave();

    function superWave(from, to, opt) {
      opt = opt || {};
      if (dead || fast() || still() || document.hidden) return false;
      var key = superKey(opt.element || opt.kind);
      var url = base + 'assets/fx/film/' + SUPER_ART[key];
      // Only use the two shown <img>s once both finished their own decode(); otherwise fall back to today's canvas wave.
      if (!superPreparedReady || superPreparedUrl !== url ||
          !superBackImg.complete || !superBackImg.naturalWidth ||
          !superFrontImg.complete || !superFrontImg.naturalWidth) {
        return false;
      }
      clearSuperWave();
      var gen = superGen;

      var ax = from && isFinite(from.x) ? +from.x : 340;
      var ay = from && isFinite(from.y) ? +from.y : 330;
      var bx = to && isFinite(to.x) ? +to.x : 1010;
      var by = to && isFinite(to.y) ? +to.y : 341;
      var mirror = bx < ax;
      var max = mirror ? (1280 - ax) : ax;
      var mbx = mirror ? (1280 - bx) : bx;

      var left = mbx - 940;
      var top = clamp(by - 340, -14, 34);
      var origX = left + SUPER_W * 0.18;
      var origY = top + SUPER_H * 0.72;
      var sx = max - origX;
      var sy = ay - origY;

      var fLeft = mbx - Math.round(940 * (SUPER_FW / SUPER_W));
      var fTop = clamp(by - 92, 160, 290);
      var fOrigX = fLeft + SUPER_FW * 0.18;
      var fOrigY = fTop + SUPER_FH * 0.72;
      var fsx = max - fOrigX;
      var fsy = ay - fOrigY;

      var travelMs = clamp(+opt.travelMs || 270, 180, 420);
      var holdMs = clamp(+opt.holdMs || 110, 60, 200);
      var breakMs = clamp(+opt.breakMs || 350, 220, 500);
      var totalMs = travelMs + holdMs + breakMs;
      var oMid = (travelMs * 0.5) / totalMs;
      var oImp = travelMs / totalMs;
      var oHold = (travelMs + holdMs) / totalMs;
      var oFrontOut = Math.min(0.92, (travelMs + holdMs + 140) / totalMs);

      function t3(x, y, sc, deg) {
        return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) scale(' + sc + ') rotate(' + deg + 'deg)';
      }

      function runAnim(el, frames, animOpts) {
        if (!el || !el.animate) return null;
        try {
          var an = el.animate(frames, animOpts);
          superAnims.push(an);
          an.onfinish = function () {
            an.onfinish = an.oncancel = null;
            var idx = superAnims.indexOf(an);
            if (idx >= 0) superAnims.splice(idx, 1);
            if (gen === superGen) {
              el.style.opacity = '0';
              el.style.transform = '';
            }
            try { an.cancel(); } catch (e) { /* ignore */ }
          };
          an.oncancel = function () {
            an.onfinish = an.oncancel = null;
            var idx = superAnims.indexOf(an);
            if (idx >= 0) superAnims.splice(idx, 1);
          };
          return an;
        } catch (e) {
          return null;
        }
      }

      // At the hit only transform and opacity change on the already-decoded images.
      superBackWrap.style.transform = mirror ? 'scaleX(-1)' : '';
      var backFrames = [
        { transform: t3(left + sx, top + sy, '0.24', '-9'), opacity: 0.20, offset: 0 },
        { transform: t3(left + sx * 0.30, top + sy * 0.28, '0.74', '-5'), opacity: 0.86, offset: oMid },
        { transform: t3(left, top, '1.00', '-3'), opacity: 0.95, offset: oImp },
        { transform: t3(left + 10, top - 4, '1.02', '-2'), opacity: 0.94, offset: oHold },
        { transform: t3(left + 70, top - 14, '1.07', '3'), opacity: 0, offset: 1 }
      ];
      var backAnim = runAnim(superBackImg, backFrames, { duration: totalMs, easing: 'linear', fill: 'both' });
      if (!backAnim) {
        clearSuperWave();
        return false;
      }
      if (superGlowEl && sweepGlowCfg) {
        var pk = sweepGlowCfg.peak != null ? sweepGlowCfg.peak : 0.78;
        var glowFrames = [
          { transform: t3(left + sx, top + sy, '0.28', '-9'), opacity: 0.14, offset: 0 },
          { transform: t3(left + sx * 0.30, top + sy * 0.28, '0.80', '-5'), opacity: +(pk * 0.86).toFixed(3), offset: oMid },
          { transform: t3(left, top, '1.04', '-3'), opacity: pk, offset: oImp },
          { transform: t3(left + 10, top - 4, '1.06', '-2'), opacity: +(pk * 0.90).toFixed(3), offset: oHold },
          { transform: t3(left + 70, top - 14, '1.12', '3'), opacity: 0, offset: 1 }
        ];
        runAnim(superGlowEl, glowFrames, { duration: totalMs, easing: 'linear', fill: 'both' });
      }

      // Low, brief foreground sweep skimming below the wild fighter's body and clearing within 140 ms of impact.
      if (!fxLite()) {
        superFrontWrap.style.transform = mirror ? 'scaleX(-1)' : '';
        var frontFrames = [
          { transform: t3(fLeft + fsx - 16, fTop + fsy + 8, '0.26', '-13'), opacity: 0.05, offset: 0 },
          { transform: t3(fLeft + fsx * 0.28 - 14, fTop + fsy * 0.26 + 10, '0.78', '-8'), opacity: 0.24, offset: oMid },
          { transform: t3(fLeft - 12, fTop + 10, '1.00', '-5'), opacity: 0.26, offset: oImp },
          { transform: t3(fLeft + 10, fTop + 10, '1.03', '-2'), opacity: 0.18, offset: oHold },
          { transform: t3(fLeft + 52, fTop + 6, '1.08', '3'), opacity: 0, offset: oFrontOut },
          { transform: t3(fLeft + 62, fTop + 4, '1.10', '5'), opacity: 0, offset: 1 }
        ];
        runAnim(superFrontImg, frontFrames, { duration: totalMs, easing: 'linear', fill: 'both' });
      }
      events++;
      return true;
    }

    /* ---- Hit & camera reactions (same interface as G.Arena.mount) ---- */
    var waveAnims = [];
    var waveSwelled = false;
    var waveGen = 0;
    var surfGen = 0;

    function resetWaveCrest() {
      if (waveRefs && waveRefs.super && waveRefs.super.crest) {
        waveRefs.super.crest.style.visibility = 'hidden';
        waveRefs.super.crest.style.opacity = '0';
      }
    }

    function cancelWaveEls(role) {
      if (!waveRefs) return;
      var list = role === 'hit' ? [waveRefs.hit] : role === 'super' ? [waveRefs.super] : waveList;
      list.forEach(function (ref) {
        if (!ref) return;
        cancelElAnims(ref.react);
        cancelElAnims(ref.crest);
      });
    }

    function trackWaveAnim(el, frames, animOpts, onDone) {
      var an = trackAnim(el, frames, animOpts);
      if (an) {
        if (waveAnims) waveAnims.push(an);
        var prevFinish = an.onfinish;
        var keepForward = !!(animOpts && (animOpts.fill === 'forwards' || animOpts.fill === 'both'));
        function detach() {
          if (waveAnims) {
            var i = waveAnims.indexOf(an);
            if (i >= 0) waveAnims.splice(i, 1);
          }
          if (prevFinish) prevFinish();
        }
        an.oncancel = detach;
        an.onfinish = function () {
          if (!keepForward) detach();
          if (onDone) onDone();
        };
      }
      return an;
    }

    function cancelWaveAnims(role) {
      if (role === 'super' || role === 'hit') {
        if (role === 'super') { waveGen++; waveSwelled = false; }
        else { surfGen++; }
        if (waveAnims) {
          var ref = waveRefs && waveRefs[role];
          waveAnims.slice().forEach(function (a) {
            var tgt = a && a.effect && a.effect.target;
            if (!ref || !tgt || tgt === ref.react || tgt === ref.crest) {
              try { a.cancel(); } catch (e) { /* ignore */ }
            }
          });
        }
        cancelWaveEls(role);
        if (role === 'super') resetWaveCrest();
        return;
      }
      waveGen++;
      surfGen++;
      if (waveAnims) {
        waveAnims.slice().forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
        waveAnims.length = 0;
      }
      waveSwelled = false;
      cancelWaveEls();
      resetWaveCrest();
    }

    function rustle(side, strong) {
      if (dead || still() || fast() || fxLite() || document.hidden) return;
      var dir = side === 'p' ? -1 : 1;
      var dur = strong ? 520 : 380;
      var corner = side === 'p' ? nearRefs.left : nearRefs.right;
      if (corner) {
        // Cap turn <= 1.4 deg so cut bottom edges never appear; left corner pivots clockwise only so shell stays grounded.
        var maxAng = strong ? 1.4 : 0.85;
        if (side === 'p') {
          var lpx = strong ? 5 : 3;
          trackAnim(corner, [
            { transform: 'translate3d(0,0,0) rotate(0deg)' },
            { transform: 'translate3d(' + lpx + 'px,2px,0) rotate(' + maxAng + 'deg)', offset: 0.28 },
            { transform: 'translate3d(' + (lpx * 0.2).toFixed(1) + 'px,0.5px,0) rotate(' + (maxAng * 0.22).toFixed(2) + 'deg)', offset: 0.65 },
            { transform: 'translate3d(0,0,0) rotate(0deg)' }
          ], { duration: dur, easing: 'ease-out' });
        } else {
          var rpx = strong ? 6 : 3.5;
          trackAnim(corner, [
            { transform: 'translate3d(0,0,0) rotate(0deg)' },
            { transform: 'translate3d(' + rpx + 'px,2px,0) rotate(' + maxAng + 'deg)', offset: 0.25 },
            { transform: 'translate3d(' + (-rpx * 0.3).toFixed(1) + 'px,0px,0) rotate(' + (-maxAng * 0.3).toFixed(2) + 'deg)', offset: 0.62 },
            { transform: 'translate3d(0,0,0) rotate(0deg)' }
          ], { duration: dur, easing: 'ease-out' });
        }
      }
      if (nearRefs.top) {
        var tang = (strong ? 1.5 : 0.9) * dir;
        var tpy = strong ? 4 : 2;
        trackAnim(nearRefs.top, [
          { transform: 'translate3d(0,0,0) rotate(0deg)' },
          { transform: 'translate3d(' + (dir * (strong ? 5 : 2.5)) + 'px,' + tpy + 'px,0) rotate(' + tang + 'deg)', offset: 0.25 },
          { transform: 'translate3d(' + (-dir * (strong ? 2 : 1)) + 'px,0px,0) rotate(' + (-tang * 0.35).toFixed(2) + 'deg)', offset: 0.62 },
          { transform: 'translate3d(0,0,0) rotate(0deg)' }
        ], { duration: dur + 50, easing: 'ease-out' });
      }
    }

    function shake(stageEl, strength) {
      if (dead || still() || fast() || document.hidden || !stageEl || !stageEl.animate) return false;
      var s = clamp(+strength || 0.5, 0, 1);
      if (!s) return false;
      var amp = 3 + s * 12, k = 9, dur = 260 + s * 220;
      var useTranslate = 'translate' in stageEl.style;
      var pts = [];
      for (var i = 0; i <= k; i++) {
        var f = i === k ? 0 : amp * (1 - i / k);
        pts.push([
          (i % 2 ? 1 : -1) * f * (0.6 + Math.random() * 0.4),
          (Math.random() * 1.2 - 0.6) * f
        ]);
      }
      function framesFor(mult) {
        return pts.map(function (p) {
          var x = (p[0] * mult).toFixed(1), y = (p[1] * mult).toFixed(1);
          return useTranslate
            ? { translate: x + 'px ' + y + 'px' }
            : { transform: 'translate(' + x + 'px,' + y + 'px)' };
        });
      }
      var animOpt = useTranslate ? { duration: dur, easing: 'ease-out' } : { duration: dur, easing: 'ease-out', composite: 'add' };
      trackAnim(stageEl, framesFor(1.0), animOpt);
      if (!fxLite()) {
        // Depth-ordered counter-shake: painting least (net 0.40), waves more (0.62), mid (0.78), fighters (1.0), near most (1.65)
        trackAnim(farCam, framesFor(-0.60), animOpt);
        trackAnim(duskCam, framesFor(-0.60), animOpt);
        trackAnim(waveCam, framesFor(-0.38), animOpt);
        trackAnim(midCam, framesFor(-0.22), animOpt);
        trackAnim(nearEl, framesFor(0.65), animOpt);
      }
      return true;
    }

    function fireSpray(spec, dir, strong) {
      if (!spec || !G.fx || !G.fx.spray) return;
      var vx0 = spec.vx0, vx1 = spec.vx1;
      if (spec.vxIn != null && spec.vxOut != null) {
        vx0 = dir > 0 ? spec.vxIn : -spec.vxOut;
        vx1 = dir > 0 ? spec.vxOut : -spec.vxIn;
      }
      G.fx.spray({
        count: (strong && spec.strongCount != null) ? spec.strongCount : spec.count,
        x0: spec.x0, x1: spec.x1, y0: spec.y0, y1: spec.y1,
        vx0: vx0, vx1: vx1, vy0: spec.vy0, vy1: spec.vy1,
        size0: spec.size0, size1: spec.size1,
        life0: spec.life0, life1: spec.life1,
        g: spec.g, drag: spec.drag, stagger: spec.stagger || 0,
        alpha: spec.alpha
      });
    }

    function fireLeaves(spec, dir, strong) {
      if (!spec || !G.fx || !G.fx.leaves) return;
      var count = (strong && spec.strongCount != null) ? spec.strongCount : spec.count;
      if (spec.mode === 'gust') {
        var pad = spec.edgePad != null ? spec.edgePad : 30;
        var span = spec.spanX != null ? spec.spanX : 240;
        var s0 = spec.speed0 != null ? spec.speed0 : 650;
        var s1 = spec.speed1 != null ? spec.speed1 : 1050;
        G.fx.leaves({
          count: count,
          x0: dir > 0 ? -pad : (1280 - span),
          x1: dir > 0 ? span : (1280 + pad),
          y0: spec.y0, y1: spec.y1,
          vx0: dir > 0 ? s0 : -s1,
          vx1: dir > 0 ? s1 : -s0,
          vy0: spec.vy0, vy1: spec.vy1,
          size0: spec.size0, size1: spec.size1,
          life0: spec.life0, life1: spec.life1,
          g: spec.g, drag: spec.drag, sway: spec.sway,
          stagger: spec.stagger || 0, alpha: spec.alpha,
          colors: spec.colors,
          edge: spec.edge || null
        });
      } else {
        G.fx.leaves({
          count: count,
          x0: spec.x0, x1: spec.x1, y0: spec.y0, y1: spec.y1,
          vx0: spec.vx0, vx1: spec.vx1, vy0: spec.vy0, vy1: spec.vy1,
          size0: spec.size0, size1: spec.size1,
          life0: spec.life0, life1: spec.life1,
          g: spec.g, drag: spec.drag, sway: spec.sway,
          stagger: spec.stagger || 0, alpha: spec.alpha,
          colors: spec.colors,
          edge: spec.edge || null
        });
      }
    }

    // Normal hit (and wild strike): region's hit water layer lifts a little plus optional spray or falling leaves.
    function hit(side, pos, hitOpt) {
      cancelWaveAnims('hit');
      if (dead) return;
      hitOpt = hitOpt || {};
      var strong = !!hitOpt.strong;
      rustle(side, strong);
      if (still() || fast() || fxLite() || document.hidden) return;
      var dir = side === 'w' ? 1 : -1;
      var hitCfg = cfg.hit || null;
      var lift = hitCfg && hitCfg.lift;
      if (waveRefs.hit && waveRefs.hit.react && lift) {
        var sGen = ++surfGen;
        var dx = lift.dx != null ? lift.dx : 5;
        var dy = lift.dy != null ? lift.dy : -10;
        var sx = lift.sx != null ? lift.sx : 1.03;
        var sy = lift.sy != null ? lift.sy : 1.09;
        var mdx = lift.midDx != null ? lift.midDx : 2;
        var mdy = lift.midDy != null ? lift.midDy : -3;
        var msx = lift.midSx != null ? lift.midSx : 1.01;
        var msy = lift.midSy != null ? lift.midSy : 1.02;
        trackWaveAnim(waveRefs.hit.react, [
          { transform: 'translate3d(0,0,0) scale(1,1)' },
          { transform: 'translate3d(' + (dir * dx) + 'px,' + dy + 'px,0) scale(' + sx + ',' + sy + ')', offset: 0.30 },
          { transform: 'translate3d(' + (dir * mdx) + 'px,' + mdy + 'px,0) scale(' + msx + ',' + msy + ')', offset: 0.68 },
          { transform: 'translate3d(0,0,0) scale(1,1)' }
        ], { duration: lift.dur || 420, easing: 'ease-out' }, function () {
          if (sGen === surfGen && waveRefs.hit) cancelElAnims(waveRefs.hit.react);
        });
      }
      if (hitCfg && hitCfg.spray) fireSpray(hitCfg.spray, dir, strong);
      if (hitCfg && hitCfg.leaves) fireLeaves(hitCfg.leaves, dir, strong);
    }

    // Super hit build-up: region's super water layer swells over ~500 ms using a cross-faded crest copy (no seam).
    function superCharge() {
      cancelWaveAnims('super');
      if (dead || still() || fast() || fxLite() || document.hidden) return;
      var wv = waveRefs.super;
      var sw = cfg.super && cfg.super.swell;
      if (!wv || !wv.react || !sw) return;
      waveSwelled = true;
      trackWaveAnim(wv.react, [
        { transform: 'translate3d(0,0,0) scale(1,1) rotate(0deg)' },
        { transform: sw.reactPeak }
      ], { duration: 500, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', fill: 'forwards' });
      if (wv.crest) {
        wv.crest.style.visibility = 'visible';
        trackWaveAnim(wv.crest, [
          { transform: sw.crestStart, opacity: 0 },
          { transform: sw.crestPeak, opacity: sw.crestOp != null ? sw.crestOp : 0.82 }
        ], { duration: 500, easing: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)', fill: 'forwards' });
      }
    }

    // Super hit landing: region's super spray and/or leaf gust, and settle the swollen super water layer.
    function superHit(side, pos) {
      var wasSwelled = waveSwelled;
      if (dead) { cancelWaveAnims('super'); return; }
      events++;
      rustle(side, true);
      if (still() || fast() || fxLite() || document.hidden) { cancelWaveAnims('super'); return; }
      // `side` is the hit target ('w' when player attacks from left -> dir = +1; 'p' when wild attacks from right -> dir = -1).
      var dir = side === 'w' ? 1 : -1;
      var supCfg = cfg.super || null;
      if (supCfg && supCfg.spray) fireSpray(supCfg.spray, dir, true);
      if (supCfg && supCfg.leaves) fireLeaves(supCfg.leaves, dir, true);
      var wv = waveRefs.super;
      var sw = supCfg && supCfg.swell;
      cancelWaveAnims('super');
      if (!wv || !wv.react || !sw) return;
      var wGen = ++waveGen;
      var cOp = sw.crestOp != null ? sw.crestOp : 0.82;
      var cHoldOp = sw.crestHoldOp != null ? sw.crestHoldOp : 0.72;
      function finishSettle() {
        if (wGen !== waveGen) return;
        cancelWaveEls('super');
        resetWaveCrest();
      }
      if (wasSwelled) {
        trackWaveAnim(wv.react, [
          { transform: sw.reactPeak },
          { transform: sw.reactHold, offset: 0.18 },
          { transform: 'translate3d(0,0,0) scale(1,1) rotate(0deg)' }
        ], { duration: 900, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }, finishSettle);
        if (wv.crest) {
          wv.crest.style.visibility = 'visible';
          trackWaveAnim(wv.crest, [
            { transform: sw.crestPeak, opacity: cOp },
            { transform: sw.crestHold, opacity: cHoldOp, offset: 0.16 },
            { transform: sw.crestEnd, opacity: 0 }
          ], { duration: 900, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)' }, function () {
            if (wGen === waveGen) resetWaveCrest();
          });
        }
      } else {
        trackWaveAnim(wv.react, [
          { transform: 'translate3d(0,0,0) scale(1,1) rotate(0deg)' },
          { transform: sw.reactPeak, offset: 0.24 },
          { transform: 'translate3d(0,0,0) scale(1,1) rotate(0deg)' }
        ], { duration: 1120, easing: 'ease-out' }, finishSettle);
        if (wv.crest) {
          wv.crest.style.visibility = 'visible';
          trackWaveAnim(wv.crest, [
            { transform: sw.crestStart, opacity: 0 },
            { transform: sw.crestPeak, opacity: cOp, offset: 0.24 },
            { transform: sw.crestEnd, opacity: 0 }
          ], { duration: 1120, easing: 'ease-out' }, function () {
            if (wGen === waveGen) resetWaveCrest();
          });
        }
      }
    }

    function cancelHit() {
      cancelWaveAnims();
      clearSuperWave();
      anims.slice().forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } });
      anims.length = 0;
    }

    var isClose = false;
    var closeSide = null;
    var isFit = false;
    var duskFlips = [];
    var duskTimer = 0;
    var duskHideTimer = 0;
    var openMoveTimer = 0;
    var duskTarget = 0;

    function syncFast() {
      if (dead) return;
      root.classList.toggle('fl-fast', fast());
    }

    function setDuskSleep(on) {
      if (duskSleepTimer) { clearTimeout(duskSleepTimer); duskSleepTimer = 0; }
      if (!on) {
        if (duskIn || root.classList.contains('fl-dusk-in')) {
          duskIn = false;
          root.classList.remove('fl-dusk-in');
          syncMotion();
        }
        return;
      }
      if (duskIn) return;
      if (fast() || still()) {
        duskIn = true;
        root.classList.add('fl-dusk-in');
        syncMotion();
        return;
      }
      duskSleepTimer = setTimeout(function () {
        duskSleepTimer = 0;
        if (dead || duskVal < 1 || !isClose) return;
        duskIn = true;
        root.classList.add('fl-dusk-in');
        syncMotion();
      }, 400);
    }

    function setDusk(v) {
      if (dead) return;
      syncFast();
      duskVal = clamp(+v || 0, 0, 1);
      if (duskHideTimer) { clearTimeout(duskHideTimer); duskHideTimer = 0; }
      if (duskVal > 0) {
        duskEl.style.visibility = 'visible';
        duskEl.style.opacity = duskVal.toFixed(3);
        if (duskVal >= 1 && isClose) setDuskSleep(true);
      } else {
        setDuskSleep(false);
        duskEl.style.opacity = '0';
        if (fast() || still()) {
          duskEl.style.visibility = 'hidden';
        } else {
          duskHideTimer = setTimeout(function () {
            duskHideTimer = 0;
            if (!dead && duskVal <= 0) duskEl.style.visibility = 'hidden';
          }, 460);
        }
      }
    }

    function applyDuskNow(v) {
      if (dead) return;
      var nv = clamp(+v || 0, 0, 1);
      if (nv !== duskVal && !fast()) {
        var now = Date.now();
        duskFlips = duskFlips.filter(function (t) { return now - t < DUSK_WINDOW_MS; });
        duskFlips.push(now);
      }
      setDusk(nv);
    }

    // Soft dusk fades; whenever a task is on screen (target >= 1) dusk comes in immediately (< 0.4 s),
    // whatever came before. Limit brightness changes to <= 3 per second by deferring/skipping openings.
    function requestDusk(target) {
      var nv = clamp(+target || 0, 0, 1);
      duskTarget = nv;
      if (duskTimer) { clearTimeout(duskTimer); duskTimer = 0; }
      if (nv === duskVal) {
        if (nv >= 1 && isClose) setDuskSleep(true);
        else if (nv <= 0) setDuskSleep(false);
        return;
      }
      if (fast() || nv >= 1) {
        applyDuskNow(nv);
        return;
      }
      var now = Date.now();
      duskFlips = duskFlips.filter(function (t) { return now - t < DUSK_WINDOW_MS; });
      if (duskFlips.length < DUSK_MAX_FLIPS - 1) {
        applyDuskNow(nv);
        return;
      }
      var waitMs = Math.max(16, DUSK_WINDOW_MS - (now - duskFlips[0]) + 4);
      duskTimer = setTimeout(function () {
        duskTimer = 0;
        if (!dead) requestDusk(duskTarget);
      }, waitMs);
    }

    function isWideHelpVis(howVis, sv) {
      if (!sv || !howVis) return false;
      var svgEl = howVis.querySelector('svg[viewBox]');
      if (svgEl) {
        var vb = String(svgEl.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
        if (vb.length === 4 && vb[2] > 0 && vb[3] > 0 && (vb[2] / vb[3]) > 1.5) return true;
      }
      var vt = sv.type || '';
      if (vt === 'line' || vt === 'seq' || vt === 'balance') return true;
      if (vt === 'figs' && (sv.items || []).length > 1) return true;
      if (vt === 'orbs' && (sv.vals || []).length > 1) return true;
      if (vt === 'big' && String(sv.text || '').replace(/\s/g, '').length >= 5) return true;
      if (vt === 'grid') {
        var cols = +sv.cols || 0, rows = +sv.rows || 0;
        if (cols > 0 && rows > 0 && (cols / rows) > 1.5) return true;
      }
      return false;
    }

    function setHowVis(howEl, howVisEl, sv) {
      if (dead || !howEl) return;
      howEl.classList.toggle('fl-how-wide', !!sv && isWideHelpVis(howVisEl, sv));
    }

    function applyFit(taskOrUi) {
      var wantFit = taskOrUi === undefined ? true : isFitted(taskOrUi);
      isFit = wantFit;
      root.classList.toggle('is-fit', wantFit);
      if (taskOrUi && typeof taskOrUi === 'object') {
        root.classList.toggle('fl-stack', wantFit && shouldStack(taskOrUi));
      } else if (taskOrUi === true || !wantFit) {
        root.classList.remove('fl-stack');
      }
    }

    function close(side, taskOrUi) {
      if (dead) return;
      syncFast();
      if (openMoveTimer) { clearTimeout(openMoveTimer); openMoveTimer = 0; }
      root.classList.remove('fl-opening');
      var wild = side === 'w' || side === 'wild';
      var wasClose = isClose;
      isClose = true;
      closeSide = wild ? 'w' : 'p';
      applyFit(taskOrUi);
      root.classList.add('is-close');
      root.classList.toggle('is-close-w', wild);
      if (!wasClose || duskTarget !== 1 || duskVal < 1) requestDusk(1);
      else setDuskSleep(true);
    }

    function open() {
      if (dead) return;
      syncFast();
      var wasClose = isClose;
      isClose = false;
      closeSide = null;
      setDuskSleep(false);
      // 0.38 s fighter transition applies only while closing or opening from close-up, never entrance/step-in/win/leave.
      if (openMoveTimer) { clearTimeout(openMoveTimer); openMoveTimer = 0; }
      if (wasClose && !fast() && !still()) {
        root.classList.add('fl-opening');
        openMoveTimer = setTimeout(function () {
          openMoveTimer = 0;
          if (!dead) root.classList.remove('fl-opening');
        }, 420);
      } else {
        root.classList.remove('fl-opening');
      }
      // Keep is-fit and fl-stack while the panel fades out so it never flashes today's dark box or shifts before comet().
      root.classList.remove('is-close', 'is-close-w');
      if (wasClose || duskTarget !== 0) requestDusk(0);
    }

    function setFit(taskOrUi) {
      if (dead) return;
      applyFit(taskOrUi);
    }

    // Target rock centre for a fighter in open-stage coordinates, matching film.css layout math
    // including the super-hit camera push (scale 1.07 about each fighter's rock).
    function home(side) {
      if (dead || !root) return null;
      var isW = side === 'w' || side === 'wild' || (side && side.wrap && side.wrap.classList && side.wrap.classList.contains('bt-w'));
      var key = isW ? 'w' : 'p';
      var wrap = (side && side.wrap) || root.querySelector('.bt-' + key);
      var rs = getComputedStyle(root);
      var ws = wrap ? getComputedStyle(wrap) : null;
      var sp = cfg.stage && (isW ? cfg.stage.w : cfg.stage.p);
      var size = parseFloat(rs.getPropertyValue('--film-' + key + '-size')) || (sp && sp.size) || (isW ? 480 : 484);
      var fx = parseFloat(rs.getPropertyValue('--film-' + key + '-x')) || (sp && sp.x) || (isW ? 1030 : 300);
      var fy = parseFloat(rs.getPropertyValue('--film-' + key + '-feet-y')) || (sp && sp.feetY) || (isW ? 436 : 412);
      var defGy = parseFloat(rs.getPropertyValue('--film-feet-ratio')) || (cfg.stage && cfg.stage.feetRatio) || 0.826;
      var gx = ws ? parseFloat(ws.getPropertyValue('--cr-gx')) : NaN;
      var gy = ws ? parseFloat(ws.getPropertyValue('--cr-gy')) : NaN;
      var sc = ws ? parseFloat(ws.getPropertyValue('--cr-fit-scale')) : NaN;
      if (!isFinite(gx)) gx = 0.5;
      if (!isFinite(gy)) gy = defGy;
      if (!isFinite(sc) || sc <= 0) sc = 1;
      var cx = fx + size * (0.5 - gx) * sc;
      var cy = fy + size * (0.5 - gy) * sc;
      if (isW && root.classList.contains('is-wildturn')) {
        cx += -54 + size * (0.5 - gx) * sc * 0.06;
        cy += size * (0.5 - gy) * sc * 0.06;
      }
      if (root.classList.contains('is-striking') && !still()) {
        var ox = fx;
        var oy = isW ? fy : (fy - 92);
        cx = ox + (cx - ox) * 1.07;
        cy = oy + (cy - oy) * 1.07;
      }
      return { x: cx, y: cy };
    }

    function state() {
      var layers = 2 + (nearInUse.length ? 1 : 0);
      var paused = dead || document.hidden || fast() || still() || fxLite() || duskIn;
      return {
        look: 'film',
        region: regId,
        layers: layers,
        moving: paused ? 0 : layers,
        near: nearInUse.slice(),
        waves: wavesLoaded,
        dusk: duskVal,
        duskIn: duskIn,
        close: isClose,
        side: closeSide,
        fit: isFit,
        events: events
      };
    }

    function destroy() {
      if (dead) return;
      dead = true;
      superPreparedGen++;
      superPreparedReady = false;
      stopLoop();
      if (calmWatch) { clearInterval(calmWatch); calmWatch = 0; }
      if (duskTimer) { clearTimeout(duskTimer); duskTimer = 0; }
      if (duskHideTimer) { clearTimeout(duskHideTimer); duskHideTimer = 0; }
      if (duskSleepTimer) { clearTimeout(duskSleepTimer); duskSleepTimer = 0; }
      if (openMoveTimer) { clearTimeout(openMoveTimer); openMoveTimer = 0; }
      document.removeEventListener('visibilitychange', onVis);
      if (mqlReduce && mqlReduce.removeEventListener) mqlReduce.removeEventListener('change', onVis);
      else if (mqlReduce && mqlReduce.removeListener) mqlReduce.removeListener(onVis);
      timers.forEach(clearTimeout); timers = [];
      cancelHit();
      if (detailCv) { detailCv.width = 0; detailCv.height = 0; detailCv = null; detailCtx = null; }
      if (farCam && farCam.parentNode) farCam.remove();
      if (waveCam && waveCam.parentNode) waveCam.remove();
      if (duskCam && duskCam.parentNode) duskCam.remove();
      if (midCam && midCam.parentNode) midCam.remove();
      if (nearEl && nearEl.parentNode) nearEl.remove();
      if (superBackEl && superBackEl.parentNode) superBackEl.remove();
      if (superFrontEl && superFrontEl.parentNode) superFrontEl.remove();
      arena.style.backgroundImage = '';
      rootVars.forEach(function (v) { root.style.removeProperty(v); });
      rootVars.length = 0;
      root.classList.remove('fl-paused', 'fl-fast', 'fl-dusk-in', 'fl-opening', 'is-close', 'is-close-w', 'is-fit', 'fl-stack', 'fl-day-fallback');
      if (activeCtl === ctl) activeCtl = null;
    }

    var ctl = {
      active: function () { return !dead; },
      isClose: function () { return !dead && isClose; },
      hit: hit,
      superCharge: superCharge,
      superHit: superHit,
      preloadSuper: prepareSuper,
      superWave: superWave,
      cancelHit: cancelHit,
      shake: shake,
      setDusk: setDusk,
      close: close,
      open: open,
      setFit: setFit,
      setHowVis: setHowVis,
      home: home,
      state: state,
      destroy: destroy
    };
    activeCtl = ctl;
    return ctl;
  }

  G.Film = {
    REGIONS: REGIONS,
    FITTED: FITTED,
    on: on,
    lightFor: lightFor,
    attackColor: attackColor,
    syncHopScale: syncHopScale,
    creatureOpts: creatureOpts,
    applyRig: applyRig,
    preloadSuper: function (elOrKind, basePath) {
      return activeCtl && activeCtl.active() && activeCtl.preloadSuper
        ? activeCtl.preloadSuper(elOrKind)
        : preloadSuper(elOrKind, basePath);
    },
    mount: mount,
    close: function (side, taskOrUi) { if (activeCtl && activeCtl.active()) activeCtl.close(side, taskOrUi); },
    open: function () { if (activeCtl && activeCtl.active()) activeCtl.open(); },
    setFit: function (taskOrUi) { if (activeCtl && activeCtl.active()) activeCtl.setFit(taskOrUi); },
    setHowVis: function (howEl, howVisEl, sv) { if (activeCtl && activeCtl.active()) activeCtl.setHowVis(howEl, howVisEl, sv); },
    home: function (side) { return activeCtl && activeCtl.active() ? activeCtl.home(side) : null; },
    isClose: function () { return !!(activeCtl && activeCtl.active() && activeCtl.isClose()); }
  };
})();
