/* Battle arena depth layers (Unit 3): far painting drift, middle light/water/atmosphere,
   weather integration, near painted foreground pieces, parallax camera moves, and hit reactions.
   One data table (REGIONS) holds everything that differs per region. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var TAU = Math.PI * 2;
  var STAGE_W = 1280, BAND_H = 412;
  var CV_W = 640, CV_H = 206; // half-res detail canvas for glints/ripples/smoke/dust (<= 24 fps)
  var CV_STEP = 1000 / 24;

  function depthOff() {
    try {
      return /[?&]depth=0(?:&|$)/.test(window.location && window.location.search ? window.location.search : '');
    } catch (e) { return false; }
  }
  function still() { return document.documentElement.classList.contains('still'); }
  function fast() { return !!G.fast; }
  function fxLite() {
    return (G.fx && G.fx.level <= 1) || document.documentElement.classList.contains('fx-lite');
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  /* ---------- Per-region tuning table ----------
     Every region's drift, near pieces (cut sizes from picks.md; never drawn larger than file),
     middle sprites, small-canvas ambient details, and super-hit event live here. */
  var REGIONS = {
    bay: {
      far: { dx: 6, dy: 2.5, dur: 24 },
      near: {
        top: { file: 'bay-top.webp', natW: 664, natH: 160, x: 466, y: -2, w: 436, h: 105, swayDeg: 1.4, swayDur: 8.6, fadeEdges: true },
        side: { file: 'bay-side.webp', natW: 220, natH: 422, x: -6, bottom: 416, w: 96, h: 184, swayDeg: 1.7, swayDur: 6.4 },
        ground: { file: 'bay-ground.webp', natW: 1869, natH: 80, y: 370, tileW: 1075, h: 46, swayPx: 2.5, swayDur: 13.5 }
      },
      mid: {
        sprites: [
          { kind: 'foam', x: 200, y: 220, w: 880, h: 28, col: 'rgba(235,252,255,0.85)', col2: 'rgba(130,228,245,0.45)',
            anim: 'bt-mid-foam', dur: 5.4, delay: -1.1, dx: 6, dy: 4, a0: 0.42, a1: 0.80 },
          { kind: 'foam', x: 220, y: 228, w: 840, h: 22, col: 'rgba(255,255,255,0.78)', col2: 'rgba(165,240,255,0.35)',
            anim: 'bt-mid-foam', dur: 7.2, delay: -4.2, dx: -5, dy: 3, a0: 0.30, a1: 0.66 },
          { kind: 'plume', x: 700, y: 70, w: 130, h: 158, col: 'rgba(225,252,255,0.92)', col2: 'rgba(120,222,248,0.42)',
            tag: 'spray' }
        ],
        canvas: {
          glints: [
            { x: 275, y: 216, r: 11, col: '#fffdf2', period: 2.5, phase: 0.2, peak: 0.82 },
            { x: 365, y: 194, r: 13, col: '#ffffff', period: 3.1, phase: 1.7, peak: 0.78 },
            { x: 455, y: 204, r: 10, col: '#fff9e0', period: 3.7, phase: 3.1, peak: 0.76 },
            { x: 520, y: 214, r: 14, col: '#ffffff', period: 2.8, phase: 4.5, peak: 0.85 },
            { x: 605, y: 218, r: 12, col: '#fffdf2', period: 4.1, phase: 0.9, peak: 0.80 },
            { x: 675, y: 206, r: 15, col: '#ffffff', period: 2.4, phase: 2.3, peak: 0.84 },
            { x: 745, y: 208, r: 10, col: '#fff9e0', period: 3.5, phase: 5.2, peak: 0.76 },
            { x: 825, y: 190, r: 13, col: '#ffffff', period: 2.9, phase: 1.2, peak: 0.82 },
            { x: 905, y: 214, r: 11, col: '#fffdf2', period: 4.3, phase: 3.8, peak: 0.78 },
            { x: 985, y: 196, r: 12, col: '#ffffff', period: 3.3, phase: 5.7, peak: 0.76 },
            { x: 570, y: 182, r: 9, col: '#fffbe6', period: 3.9, phase: 2.8, peak: 0.72 }
          ]
        }
      },
      superEvent: { type: 'spray', x: 765, y: 224, col: '#bcefff', col2: '#ffffff', count: 24 }
    },

    forest: {
      far: { dx: 6, dy: 2.5, dur: 25 },
      near: {
        top: { file: 'forest-top.webp', natW: 796, natH: 160, x: 382, y: -2, w: 522, h: 105, swayDeg: 1.5, swayDur: 7.8, fadeEdges: true },
        side: { file: 'forest-side.webp', natW: 220, natH: 428, x: -6, bottom: 416, w: 96, h: 187, swayDeg: 1.8, swayDur: 5.9 },
        ground: { file: 'forest-ground.webp', natW: 1580, natH: 80, y: 370, tileW: 909, h: 46, swayPx: 2.5, swayDur: 12.8 }
      },
      mid: {
        sprites: [
          { kind: 'shaft', x: 310, y: -24, w: 220, h: 430, col: 'rgba(255,244,186,0.44)', col2: 'rgba(210,248,162,0.14)',
            anim: 'bt-mid-shaft', dur: 9.2, delay: -1.4, angle: -17, rotDeg: 2.8, a0: 0.28, a1: 0.56 },
          { kind: 'shaft', x: 520, y: -28, w: 250, h: 440, col: 'rgba(255,248,200,0.46)', col2: 'rgba(220,252,175,0.15)',
            anim: 'bt-mid-shaft', dur: 11.8, delay: -5.3, angle: -15, rotDeg: -2.4, a0: 0.30, a1: 0.58 },
          { kind: 'shaft', x: 735, y: -22, w: 210, h: 425, col: 'rgba(255,242,182,0.40)', col2: 'rgba(205,245,155,0.12)',
            anim: 'bt-mid-shaft', dur: 14.1, delay: -8.7, angle: -19, rotDeg: 3.0, a0: 0.24, a1: 0.50 }
        ],
        canvas: {
          dust: [
            { x0: 390, y0: 95, r: 4.5, vx: 6, vy: 8, sway: 16, col: '#fff4c2', period: 5.2, phase: 0.4 },
            { x0: 470, y0: 210, r: 5.0, vx: -5, vy: 6, sway: 18, col: '#e8ffb8', period: 6.4, phase: 1.9 },
            { x0: 575, y0: 135, r: 4.0, vx: 7, vy: 7, sway: 14, col: '#fff7d4', period: 5.8, phase: 3.1 },
            { x0: 660, y0: 245, r: 5.2, vx: -6, vy: 5, sway: 20, col: '#fff2b8', period: 7.1, phase: 4.4 },
            { x0: 765, y0: 160, r: 4.5, vx: 5, vy: 8, sway: 15, col: '#e8ffb8', period: 6.0, phase: 2.3 },
            { x0: 830, y0: 265, r: 4.2, vx: -4, vy: 6, sway: 16, col: '#fff5c8', period: 5.5, phase: 5.2 }
          ]
        }
      },
      superEvent: { type: 'leaves', xs: [460, 640, 820], y: 82, cols: ['#7fd36a', '#b8de5a', '#f2c94c'], count: 22 }
    },

    volcano: {
      far: { dx: 5, dy: 2, dur: 26 },
      near: {
        top: { file: 'volcano-top.webp', natW: 900, natH: 153, x: 378, y: -2, w: 600, h: 102, swayDeg: 0.7, swayDur: 11.2, fadeEdges: true },
        side: { file: 'volcano-side.webp', natW: 220, natH: 393, x: -6, bottom: 416, w: 100, h: 179, swayDeg: 0.9, swayDur: 9.4 },
        ground: { file: 'volcano-ground.webp', natW: 1920, natH: 78, y: 370, tileW: 1132, h: 46, swayPx: 1.5, swayDur: 16.0 }
      },
      mid: {
        sprites: [
          { kind: 'glow', x: 640, y: 110, w: 290, h: 100, col: 'rgba(255,126,34,0.68)', col2: 'rgba(255,58,18,0.22)',
            anim: 'bt-mid-glow', dur: 6.4, delay: -1.5, sc0: 0.94, sc1: 1.07, a0: 0.34, a1: 0.72, tag: 'lava' },
          { kind: 'glow', x: 620, y: 160, w: 180, h: 55, col: 'rgba(255,152,48,0.56)', col2: 'rgba(235,64,20,0.18)',
            anim: 'bt-mid-glow', dur: 8.6, delay: -4.8, sc0: 0.95, sc1: 1.06, a0: 0.26, a1: 0.58, tag: 'lava' }
        ],
        canvas: {
          smoke: [
            { x0: 650, y0: 186, y1: 22, r0: 13, r1: 36, dur: 6.2, phase: 0.1, drift: 16, peak: 0.34 },
            { x0: 695, y0: 180, y1: 18, r0: 15, r1: 40, dur: 7.4, phase: 0.32, drift: -14, peak: 0.32 },
            { x0: 740, y0: 174, y1: 16, r0: 14, r1: 38, dur: 5.8, phase: 0.54, drift: 18, peak: 0.36 },
            { x0: 785, y0: 168, y1: 20, r0: 13, r1: 34, dur: 6.9, phase: 0.73, drift: -14, peak: 0.32 },
            { x0: 830, y0: 158, y1: 16, r0: 14, r1: 36, dur: 8.1, phase: 0.88, drift: 15, peak: 0.30 },
            { x0: 875, y0: 154, y1: 24, r0: 12, r1: 32, dur: 5.4, phase: 0.44, drift: -12, peak: 0.28 },
            { x0: 720, y0: 188, y1: 26, r0: 12, r1: 34, dur: 7.7, phase: 0.19, drift: 14, peak: 0.30 }
          ]
        }
      },
      superEvent: { type: 'embers', xs: [690, 790, 880], y: 266, cols: ['#ffb347', '#ff6828', '#ffe07a'], count: 28 }
    },

    snow: {
      far: { dx: 6, dy: 2, dur: 25 },
      near: {
        top: { file: 'snow-top.webp', natW: 727, natH: 160, x: 444, y: -2, w: 477, h: 105, swayDeg: 1.4, swayDur: 7.4, fadeEdges: true },
        side: { file: 'snow-side.webp', natW: 220, natH: 379, x: -6, bottom: 416, w: 100, h: 172, swayDeg: 1.6, swayDur: 6.2 },
        ground: { file: 'snow-ground.webp', natW: 1920, natH: 72, y: 370, tileW: 1227, h: 46, swayPx: 2.0, swayDur: 14.2 }
      },
      mid: {
        sprites: [
          { kind: 'mist', x: -120, y: 172, w: 1520, h: 108, col: 'rgba(224,244,255,0.52)', col2: 'rgba(182,222,250,0.16)',
            anim: 'bt-mid-drift', dur: 18.0, delay: -3.2, dx: 92, dy: 4, a0: 0.30, a1: 0.54 },
          { kind: 'mist', x: -120, y: 238, w: 1520, h: 96, col: 'rgba(235,248,255,0.46)', col2: 'rgba(195,232,255,0.14)',
            anim: 'bt-mid-drift', dur: 24.5, delay: -11.4, dx: -76, dy: -3, a0: 0.24, a1: 0.46 }
        ],
        canvas: {
          waterfall: { x: 832, y0: 104, y1: 152, w: 46, count: 4, col: '#e6faff' },
          glints: [
            { x: 270, y: 284, r: 9, col: '#ffffff', period: 2.7, phase: 0.3, peak: 0.80 },
            { x: 355, y: 328, r: 11, col: '#e2f7ff', period: 3.4, phase: 1.8, peak: 0.78 },
            { x: 445, y: 298, r: 10, col: '#ffffff', period: 4.1, phase: 3.3, peak: 0.82 },
            { x: 530, y: 342, r: 9, col: '#d8f4ff', period: 2.9, phase: 4.9, peak: 0.76 },
            { x: 645, y: 312, r: 12, col: '#ffffff', period: 3.6, phase: 0.9, peak: 0.84 },
            { x: 740, y: 346, r: 10, col: '#e6f9ff', period: 4.4, phase: 2.5, peak: 0.78 },
            { x: 835, y: 294, r: 11, col: '#ffffff', period: 2.6, phase: 4.0, peak: 0.82 },
            { x: 925, y: 332, r: 9, col: '#d8f4ff', period: 3.9, phase: 5.5, peak: 0.76 },
            { x: 1010, y: 288, r: 10, col: '#ffffff', period: 3.1, phase: 1.4, peak: 0.80 }
          ]
        }
      },
      superEvent: { type: 'snowgust', xs: [450, 640, 820], y: 86, col: '#e8f8ff', count: 22, gustX: -360, gustY: 45 }
    },

    swamp: {
      far: { dx: 5.5, dy: 2.5, dur: 26 },
      near: {
        top: { file: 'swamp-top.webp', natW: 763, natH: 160, x: 432, y: -2, w: 501, h: 105, swayDeg: 1.6, swayDur: 8.2, fadeEdges: true },
        side: { file: 'swamp-side.webp', natW: 220, natH: 394, x: -6, bottom: 416, w: 100, h: 179, swayDeg: 1.8, swayDur: 6.8 },
        ground: { file: 'swamp-ground.webp', natW: 1570, natH: 80, y: 370, tileW: 903, h: 46, swayPx: 2.5, swayDur: 13.0 }
      },
      mid: {
        sprites: [
          { kind: 'mist', x: -120, y: 228, w: 1520, h: 104, col: 'rgba(132,235,212,0.40)', col2: 'rgba(72,186,168,0.14)',
            anim: 'bt-mid-drift', dur: 20.5, delay: -4.0, dx: 78, dy: 3, a0: 0.30, a1: 0.54 },
          { kind: 'mist', x: -120, y: 270, w: 1520, h: 92, col: 'rgba(176,246,220,0.36)', col2: 'rgba(92,202,176,0.12)',
            anim: 'bt-mid-drift', dur: 27.0, delay: -13.5, dx: -68, dy: -3, a0: 0.24, a1: 0.48 }
        ],
        canvas: {
          glints: [
            { x: 435, y: 184, r: 9, col: '#b8fff0', period: 2.8, phase: 0.5, peak: 0.74 },
            { x: 520, y: 204, r: 10, col: '#d8ffea', period: 3.7, phase: 2.0, peak: 0.72 },
            { x: 600, y: 180, r: 9, col: '#a8ffe8', period: 4.5, phase: 3.4, peak: 0.70 },
            { x: 680, y: 208, r: 11, col: '#e2fff2', period: 3.1, phase: 4.8, peak: 0.76 },
            { x: 760, y: 186, r: 10, col: '#b8fff0', period: 4.1, phase: 1.2, peak: 0.74 },
            { x: 845, y: 202, r: 9, col: '#d8ffea', period: 2.9, phase: 2.7, peak: 0.72 },
            { x: 915, y: 190, r: 9, col: '#a8ffe8', period: 4.7, phase: 5.4, peak: 0.70 }
          ],
          ripples: [
            { x: 475, y: 192, rMax: 30, dur: 3.6, phase: 0.12, col: '#a6ffe8' },
            { x: 615, y: 188, rMax: 34, dur: 4.3, phase: 0.41, col: '#c2fff0' },
            { x: 745, y: 202, rMax: 32, dur: 3.9, phase: 0.68, col: '#a6ffe8' },
            { x: 865, y: 196, rMax: 28, dur: 4.7, phase: 0.89, col: '#c2fff0' }
          ]
        }
      },
      superEvent: { type: 'ripples', x: 760, y: 200, col: '#7fffe0', col2: '#e6ff7a', count: 16, rings: 4, pushSpeed: 320 }
    },

    cave: {
      far: { dx: 5, dy: 2, dur: 27 },
      near: {
        top: { file: 'cave-top.webp', natW: 867, natH: 160, x: 398, y: -2, w: 569, h: 105, swayDeg: 0.7, swayDur: 11.8, fadeEdges: true },
        side: { file: 'cave-side.webp', natW: 220, natH: 442, x: -6, bottom: 416, w: 96, h: 193, swayDeg: 0.8, swayDur: 10.2 },
        ground: { file: 'cave-ground.webp', natW: 1540, natH: 80, y: 370, tileW: 886, h: 46, swayPx: 1.5, swayDur: 16.5 }
      },
      mid: {
        sprites: [
          { kind: 'shaft', x: 470, y: -24, w: 320, h: 420, col: 'rgba(176,220,255,0.36)', col2: 'rgba(174,142,255,0.14)',
            anim: 'bt-mid-shaft', dur: 11.4, delay: -2.2, angle: -8, rotDeg: 1.8, a0: 0.26, a1: 0.48 }
        ],
        canvas: {
          glints: [
            { x: 210, y: 165, r: 10, col: '#c9a6ff', period: 3.1, phase: 0.3, peak: 0.78 },
            { x: 310, y: 225, r: 11, col: '#8fe3ff', period: 4.3, phase: 1.9, peak: 0.76 },
            { x: 495, y: 185, r: 10, col: '#ff9fd8', period: 3.6, phase: 3.5, peak: 0.74 },
            { x: 590, y: 150, r: 12, col: '#a7d8ff', period: 4.8, phase: 5.0, peak: 0.80 },
            { x: 685, y: 195, r: 11, col: '#c9a6ff', period: 2.9, phase: 1.1, peak: 0.76 },
            { x: 785, y: 165, r: 10, col: '#8fe3ff', period: 4.1, phase: 2.7, peak: 0.78 },
            { x: 935, y: 175, r: 11, col: '#ff9fd8', period: 3.4, phase: 4.3, peak: 0.74 },
            { x: 1040, y: 210, r: 12, col: '#a7d8ff', period: 5.1, phase: 0.8, peak: 0.78 },
            { x: 1125, y: 155, r: 9, col: '#c9a6ff', period: 3.8, phase: 2.2, peak: 0.74 }
          ],
          dust: [
            { x0: 525, y0: 70, r: 3.8, vx: 4, vy: 10, sway: 14, col: '#d8f0ff', period: 6.2, phase: 0.2 },
            { x0: 565, y0: 155, r: 4.4, vx: -5, vy: 8, sway: 16, col: '#e6d8ff', period: 7.4, phase: 1.5 },
            { x0: 610, y0: 95, r: 3.6, vx: 5, vy: 9, sway: 12, col: '#c8ecff', period: 5.9, phase: 2.8 },
            { x0: 650, y0: 215, r: 4.6, vx: -4, vy: 7, sway: 18, col: '#f0e2ff', period: 6.8, phase: 4.1 },
            { x0: 690, y0: 125, r: 4.0, vx: 6, vy: 8, sway: 15, col: '#d8f0ff', period: 7.1, phase: 5.3 },
            { x0: 730, y0: 245, r: 4.2, vx: -5, vy: 9, sway: 14, col: '#c8ecff', period: 6.5, phase: 0.9 },
            { x0: 590, y0: 280, r: 3.8, vx: 4, vy: 7, sway: 16, col: '#e6d8ff', period: 5.6, phase: 3.4 },
            { x0: 675, y0: 305, r: 4.0, vx: -3, vy: 8, sway: 14, col: '#d8f0ff', period: 6.9, phase: 2.1 },
            { x0: 545, y0: 225, r: 3.6, vx: 5, vy: 9, sway: 12, col: '#f0e2ff', period: 6.0, phase: 4.7 }
          ]
        }
      },
      superEvent: {
        type: 'crystals',
        pts: [[210, 165], [495, 185], [590, 150], [685, 195], [785, 165], [1040, 210]],
        cols: ['#a7d8ff', '#c9a6ff', '#8fe3ff', '#ff9fd8'],
        stepMs: 340, fadeInMs: 450, fadeOutMs: 650, r: 22, sparkCount: 10
      }
    },

    sky: {
      far: { dx: 7, dy: 3, dur: 23 },
      near: {
        top: { file: 'sky-top.webp', natW: 848, natH: 160, x: 408, y: -2, w: 551, h: 104, swayDeg: 1.3, swayDur: 8.8, fadeEdges: false },
        side: { file: 'sky-side.webp', natW: 220, natH: 352, x: -6, bottom: 416, w: 104, h: 166, swayDeg: 1.6, swayDur: 6.6 },
        ground: { file: 'sky-ground.webp', natW: 1475, natH: 80, y: 370, tileW: 848, h: 46, swayPx: 3.0, swayDur: 12.2 }
      },
      mid: {
        sprites: [
          { kind: 'shaft', x: 350, y: -32, w: 280, h: 420, col: 'rgba(255,244,196,0.42)', col2: 'rgba(255,222,148,0.14)',
            anim: 'bt-mid-shaft', dur: 11.6, delay: -2.0, angle: -18, rotDeg: 2.2, a0: 0.26, a1: 0.50 },
          { kind: 'shaft', x: 640, y: -32, w: 280, h: 420, col: 'rgba(255,246,204,0.40)', col2: 'rgba(255,224,152,0.14)',
            anim: 'bt-mid-shaft', dur: 14.4, delay: -6.8, angle: 16, rotDeg: -2.2, a0: 0.24, a1: 0.48 },
          { kind: 'cloud', x: -110, y: 58, w: 1500, h: 116, col: 'rgba(255,252,245,0.58)', col2: 'rgba(218,238,255,0.22)',
            anim: 'bt-mid-drift', dur: 27.0, delay: -5.0, dx: 96, dy: 4, a0: 0.42, a1: 0.62, seed: 1 },
          { kind: 'cloud', x: -60, y: 110, w: 800, h: 80, col: 'rgba(255,254,250,0.68)', col2: 'rgba(225,240,255,0.26)',
            anim: 'bt-mid-drift', dur: 16.5, delay: -2.5, dx: 56, dy: -4, a0: 0.32, a1: 0.52, seed: 2, part: 'l' },
          { kind: 'cloud', x: 540, y: 110, w: 800, h: 80, col: 'rgba(255,254,250,0.68)', col2: 'rgba(225,240,255,0.26)',
            anim: 'bt-mid-drift', dur: 17.8, delay: -9.0, dx: 58, dy: 4, a0: 0.32, a1: 0.52, seed: 3, part: 'r' }
        ]
      },
      superEvent: { type: 'cloudpart', shiftPx: 96, outMs: 360, backMs: 1400, pushSpeed: 280, count: 16, col: '#fff3b0' }
    }
  };

  /* ---------- Pre-rendered offscreen sprites (rendered once, never per-frame blur) ---------- */
  var SPRITES = {};
  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

  function spriteFor(spec) {
    var key = [spec.kind, spec.col || '', spec.col2 || '', spec.seed || 0].join('|');
    if (SPRITES[key]) return SPRITES[key];
    var c, x, g, i;
    if (spec.kind === 'foam') {
      c = mkCanvas(320, 48); x = c.getContext('2d');
      // Soft undulating shore foam ribbon, tapered gently at both ends
      for (i = 0; i < 11; i++) {
        var fx = 34 + i * 25.2, fy = 24 + Math.sin(i * 0.62) * 5;
        var edge = Math.sin(((i + 0.5) / 11) * Math.PI);
        x.save();
        x.globalAlpha = 0.35 + 0.65 * edge;
        var rg = x.createRadialGradient(fx, fy, 2, fx, fy, 28);
        rg.addColorStop(0, spec.col);
        rg.addColorStop(0.45, spec.col2);
        rg.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = rg;
        x.beginPath(); x.ellipse(fx, fy, 30, 11, 0, 0, TAU); x.fill();
        x.restore();
      }
    } else if (spec.kind === 'shaft') {
      c = mkCanvas(160, 256); x = c.getContext('2d');
      x.save();
      x.beginPath();
      x.moveTo(46, 0); x.lineTo(114, 0); x.lineTo(156, 256); x.lineTo(4, 256);
      x.closePath(); x.clip();
      var hg = x.createLinearGradient(0, 0, 160, 0);
      hg.addColorStop(0, 'rgba(255,255,255,0)');
      hg.addColorStop(0.28, spec.col2);
      hg.addColorStop(0.5, spec.col);
      hg.addColorStop(0.72, spec.col2);
      hg.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = hg; x.fillRect(0, 0, 160, 256);
      x.globalCompositeOperation = 'destination-in';
      var vg = x.createLinearGradient(0, 0, 0, 256);
      vg.addColorStop(0, 'rgba(0,0,0,0.05)');
      vg.addColorStop(0.18, 'rgba(0,0,0,0.95)');
      vg.addColorStop(0.70, 'rgba(0,0,0,0.65)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = vg; x.fillRect(0, 0, 160, 256);
      x.restore();
    } else if (spec.kind === 'glow') {
      c = mkCanvas(160, 128); x = c.getContext('2d');
      x.save(); x.scale(1, 0.8);
      g = x.createRadialGradient(80, 80, 4, 80, 80, 78);
      g.addColorStop(0, spec.col);
      g.addColorStop(0.5, spec.col2);
      g.addColorStop(1, 'rgba(255,80,20,0)');
      x.fillStyle = g; x.fillRect(0, 0, 160, 160);
      x.restore();
    } else if (spec.kind === 'mist') {
      c = mkCanvas(320, 80); x = c.getContext('2d');
      var puffs = [[50, 42, 42, 24], [108, 38, 52, 26], [164, 42, 58, 26], [220, 38, 52, 26], [270, 42, 42, 24]];
      for (i = 0; i < puffs.length; i++) {
        var p = puffs[i];
        x.save(); x.translate(p[0], p[1]); x.scale(p[2], p[3]);
        g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, spec.col); g.addColorStop(0.55, spec.col2); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
        x.restore();
      }
    } else if (spec.kind === 'cloud') {
      c = mkCanvas(320, 96); x = c.getContext('2d');
      var r = (spec.seed || 1) * 9301 + 49297;
      function rr() { r = (r * 9301 + 49297) % 233280; return r / 233280; }
      for (i = 0; i < 8; i++) {
        var rx = 30 + rr() * 18, ry = 18 + rr() * 12;
        var cx = clamp(54 + i * 30 + (rr() - 0.5) * 12, rx + 6, 320 - rx - 6);
        var cy = clamp(50 + (rr() - 0.5) * 12, ry + 6, 96 - ry - 6);
        x.save(); x.translate(cx, cy); x.scale(rx, ry);
        g = x.createRadialGradient(0, -0.15, 0, 0, 0, 1);
        g.addColorStop(0, spec.col); g.addColorStop(0.6, spec.col2); g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
        x.restore();
      }
    } else if (spec.kind === 'plume') {
      c = mkCanvas(128, 192); x = c.getContext('2d');
      var blobs = [[64, 152, 42, 34], [58, 114, 34, 36], [70, 76, 30, 34], [60, 44, 24, 26], [76, 134, 28, 28]];
      for (i = 0; i < blobs.length; i++) {
        var b = blobs[i];
        x.save(); x.translate(b[0], b[1]); x.scale(b[2], b[3]);
        g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, spec.col); g.addColorStop(0.52, spec.col2); g.addColorStop(1, 'rgba(200,248,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
        x.restore();
      }
    } else {
      c = mkCanvas(32, 32);
    }
    SPRITES[key] = c;
    return c;
  }

  function glintSprite(col) {
    var key = 'gl|' + col;
    if (SPRITES[key]) return SPRITES[key];
    var c = mkCanvas(48, 48), x = c.getContext('2d');
    var g = x.createRadialGradient(24, 24, 0, 24, 24, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.32, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 48, 48);
    // Soft four-point star flare baked once
    x.fillStyle = 'rgba(255,255,255,0.88)';
    x.beginPath();
    x.moveTo(24, 4); x.quadraticCurveTo(25.5, 22.5, 44, 24);
    x.quadraticCurveTo(25.5, 25.5, 24, 44);
    x.quadraticCurveTo(22.5, 25.5, 4, 24);
    x.quadraticCurveTo(22.5, 22.5, 24, 4);
    x.fill();
    SPRITES[key] = c;
    return c;
  }

  function dotSprite(col) {
    var key = 'dt|' + col;
    if (SPRITES[key]) return SPRITES[key];
    var c = mkCanvas(24, 24), x = c.getContext('2d');
    var g = x.createRadialGradient(12, 12, 0, 12, 12, 11);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, col);
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 24, 24);
    SPRITES[key] = c;
    return c;
  }

  function smokeSprite() {
    if (SPRITES.smoke) return SPRITES.smoke;
    var c = mkCanvas(64, 64), x = c.getContext('2d');
    var g = x.createRadialGradient(32, 32, 3, 32, 32, 30);
    g.addColorStop(0, 'rgba(218,196,178,0.68)');
    g.addColorStop(0.55, 'rgba(150,136,134,0.34)');
    g.addColorStop(1, 'rgba(110,104,112,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    SPRITES.smoke = c;
    return c;
  }

  function streakSprite(col) {
    var key = 'st|' + col;
    if (SPRITES[key]) return SPRITES[key];
    var c = mkCanvas(24, 64), x = c.getContext('2d');
    x.save(); x.translate(12, 32); x.scale(10, 30);
    var g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, col);
    g.addColorStop(1, 'rgba(220,248,255,0)');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
    x.restore();
    SPRITES[key] = c;
    return c;
  }

  function rippleSprite(col) {
    var key = 'rp|' + col;
    if (SPRITES[key]) return SPRITES[key];
    var c = mkCanvas(96, 48), x = c.getContext('2d');
    x.save();
    x.globalAlpha = 0.6;
    x.strokeStyle = col;
    x.lineWidth = 1.6;
    x.beginPath();
    x.ellipse(48, 24, 42, 16, 0, 0, TAU);
    x.stroke();
    x.globalAlpha = 0.28;
    x.strokeStyle = '#ffffff';
    x.lineWidth = 1.0;
    x.beginPath();
    x.ellipse(48, 24, 38, 14, 0, 0, TAU);
    x.stroke();
    x.restore();
    SPRITES[key] = c;
    return c;
  }

  /* ---------- Helper to build a pre-rendered sprite DOM canvas ---------- */
  function makeSpriteEl(spec) {
    var src = spriteFor(spec);
    var cv = document.createElement('canvas');
    cv.width = src.width;
    cv.height = src.height;
    cv.className = 'bt-mid-el';
    var cx = cv.getContext('2d');
    if (cx) cx.drawImage(src, 0, 0);
    cv.style.left = spec.x + 'px';
    cv.style.top = spec.y + 'px';
    cv.style.width = spec.w + 'px';
    cv.style.height = spec.h + 'px';
    if (spec.anim) {
      cv.classList.add(spec.anim);
      cv.style.setProperty('--md-dur', spec.dur + 's');
      cv.style.setProperty('--md-del', (spec.delay || 0) + 's');
      if (spec.dx != null) cv.style.setProperty('--md-dx', spec.dx + 'px');
      if (spec.dy != null) cv.style.setProperty('--md-dy', spec.dy + 'px');
      if (spec.angle != null) cv.style.setProperty('--md-ang', spec.angle + 'deg');
      if (spec.rotDeg != null) cv.style.setProperty('--md-rot', spec.rotDeg + 'deg');
      if (spec.sc0 != null) cv.style.setProperty('--md-sc0', String(spec.sc0));
      if (spec.sc1 != null) cv.style.setProperty('--md-sc1', String(spec.sc1));
      if (spec.a0 != null) cv.style.setProperty('--md-a0', String(spec.a0));
      if (spec.a1 != null) cv.style.setProperty('--md-a1', String(spec.a1));
    }
    if (spec.tag === 'spray') {
      cv.classList.add('bt-mid-spray');
      cv.style.opacity = '0';
    }
    return cv;
  }

  /* ---------- Mount an arena ---------- */
  function mount(opt) {
    opt = opt || {};
    var regId = opt.regionId || 'forest';
    var cfg = REGIONS[regId] || REGIONS.forest;
    var root = opt.root;       // .bt stage element
    var arena = opt.arena;     // .bt-arena container
    var weatherCanvas = opt.weatherCanvas;
    var weather = opt.weather;
    var base = opt.base || '';
    var bgUrl = opt.bgUrl || (base + 'assets/bg/arena-' + regId + '.webp');

    var noop = {
      active: function () { return false; },
      hit: function () {},
      superHit: function () {},
      shake: function () { return false; },
      state: function () {
        return { region: regId, layers: 1, moving: 0, near: [], events: 0 };
      },
      destroy: function () {}
    };
    if (depthOff() || !root || !arena) return noop;

    var dead = false;
    var events = 0;
    var timers = [];
    var anims = [];
    var nearInUse = [];
    var tags = { lava: [], spray: null, partL: [], partR: [] };
    var nearRefs = { top: null, sideL: null, sideR: null, ground: null };

    function later(fn, ms) {
      var id = setTimeout(function () {
        var i = timers.indexOf(id);
        if (i >= 0) timers.splice(i, 1);
        if (!dead) fn();
      }, ms);
      timers.push(id);
      return id;
    }

    function trackAnim(el, frames, opts) {
      if (!el || !el.animate || dead) return null;
      try {
        var an = el.animate(frames, opts);
        anims.push(an);
        an.onfinish = an.oncancel = function () {
          var i = anims.indexOf(an);
          if (i >= 0) anims.splice(i, 1);
        };
        return an;
      } catch (e) { return null; }
    }

    // Mark stage and arena as depth-enabled; move background image onto Layer 1 (.bt-far)
    root.classList.add('has-depth');
    arena.classList.add('has-depth');
    arena.style.backgroundImage = '';

    /* ---- Layer 1: Far (the painting itself, slow drift + smallest camera share) ---- */
    var farCam = document.createElement('div');
    farCam.className = 'bt-far-cam';
    var farEl = document.createElement('div');
    farEl.className = 'bt-far';
    farEl.style.backgroundImage = 'url("' + bgUrl + '")';
    farEl.style.setProperty('--far-dx', (cfg.far.dx || 6) + 'px');
    farEl.style.setProperty('--far-dy', (cfg.far.dy || 2.5) + 'px');
    farEl.style.setProperty('--far-dur', (cfg.far.dur || 24) + 's');
    farCam.appendChild(farEl);
    arena.insertBefore(farCam, weatherCanvas || arena.firstChild);

    /* ---- Layer 2: Middle (pre-rendered soft sprites + small <= 24fps detail canvas) ---- */
    var midEl = document.createElement('div');
    midEl.className = 'bt-mid';
    var spritesCfg = (cfg.mid && cfg.mid.sprites) || [];
    for (var s = 0; s < spritesCfg.length; s++) {
      var sp = spritesCfg[s];
      var el = makeSpriteEl(sp);
      if (sp.part === 'l' || sp.part === 'r') {
        var pw = document.createElement('div');
        pw.className = 'bt-mid-part';
        pw.appendChild(el);
        midEl.appendChild(pw);
        if (sp.part === 'l') tags.partL.push(pw);
        else tags.partR.push(pw);
      } else {
        midEl.appendChild(el);
      }
      if (sp.tag === 'lava') tags.lava.push(el);
      if (sp.tag === 'spray') tags.spray = el;
    }

    var cvCfg = cfg.mid && cfg.mid.canvas ? cfg.mid.canvas : null;
    var detailCv = null, detailCtx = null, rafId = 0, calmWatch = 0;
    var lastTs = 0, lastDrawTs = 0, simT = 0;
    var superRipples = [];
    var superGlints = [];
    var wfItems = [];
    if (cvCfg && cvCfg.waterfall) {
      var wf = cvCfg.waterfall;
      for (var wi = 0; wi < wf.count; wi++) {
        wfItems.push({
          x: wf.x + (wi + 0.5) * (wf.w / wf.count) + ((wi % 2) ? 2 : -2),
          ph: wi / wf.count,
          spd: 0.55 + (wi % 3) * 0.08,
          len: 18 + (wi % 2) * 6
        });
      }
    }

    function drawDetail(dt, calm) {
      if (!detailCtx || !cvCfg) return;
      var x = detailCtx;
      var sx = CV_W / STAGE_W, sy = CV_H / BAND_H;
      if (!calm) simT += dt;
      x.clearRect(0, 0, CV_W, CV_H);

      // Waterfall vertical shimmer streaks (snow)
      if (cvCfg.waterfall && wfItems.length) {
        var wf2 = cvCfg.waterfall;
        var stSpr = streakSprite(wf2.col || '#e6faff');
        for (var i = 0; i < wfItems.length; i++) {
          var w = wfItems[i];
          var u = (w.ph + simT * w.spd) % 1;
          var half = w.len * 0.5;
          var span = Math.max(0, (wf2.y1 - wf2.y0) - w.len);
          var wy = wf2.y0 + half + u * span;
          var env = Math.sin(u * Math.PI);
          x.globalAlpha = 0.62 * env;
          var dw = 8 * sx, dh = w.len * sy;
          x.drawImage(stSpr, w.x * sx - dw * 0.5, wy * sy - dh * 0.5, dw, dh);
        }
      }

      // Thin rising smoke wisps (volcano)
      if (cvCfg.smoke) {
        var smSpr = smokeSprite();
        for (var j = 0; j < cvCfg.smoke.length; j++) {
          var sm = cvCfg.smoke[j];
          var su = (sm.phase + simT / sm.dur) % 1;
          var smx = sm.x0 + Math.sin(su * TAU + j) * sm.drift + su * sm.drift * 0.6;
          var smy = sm.y0 + (sm.y1 - sm.y0) * su;
          var smr = (sm.r0 + (sm.r1 - sm.r0) * su) * sx;
          var sa = su < 0.2 ? su / 0.2 : su > 0.72 ? (1 - su) / 0.28 : 1;
          x.globalAlpha = sm.peak * sa;
          x.drawImage(smSpr, smx * sx - smr, smy * sy - smr, smr * 2, smr * 2);
        }
      }

      // Ambient slow ripple rings (swamp)
      if (cvCfg.ripples) {
        for (var k = 0; k < cvCfg.ripples.length; k++) {
          var rp = cvCfg.ripples[k];
          var ru = (rp.phase + simT / rp.dur) % 1;
          var rr = (8 + (rp.rMax - 8) * ru) * sx;
          var ra = ru < 0.22 ? ru / 0.22 : (1 - ru) / 0.78;
          x.globalAlpha = 0.42 * ra;
          x.drawImage(rippleSprite(rp.col), rp.x * sx - rr, rp.y * sy - rr * 0.45, rr * 2, rr * 0.9);
        }
      }

      // Super-hit spreading ripple rings (swamp)
      for (var sr = superRipples.length - 1; sr >= 0; sr--) {
        var srp = superRipples[sr];
        if (!calm) srp.age += dt;
        var st2 = srp.age - srp.delay;
        if (st2 < 0) continue;
        var sru = st2 / srp.dur;
        if (sru >= 1) { superRipples.splice(sr, 1); continue; }
        var srr = (srp.r0 + (srp.r1 - srp.r0) * Math.pow(sru, 0.75)) * sx;
        var sra = sru < 0.18 ? sru / 0.18 : Math.pow(1 - sru, 1.1);
        x.globalAlpha = 0.78 * sra;
        x.drawImage(rippleSprite(srp.col), srp.x * sx - srr, srp.y * sy - srr * 0.42, srr * 2, srr * 0.84);
      }

      // Drifting dust / pollen motes (forest, cave)
      if (cvCfg.dust) {
        var spanY = BAND_H - 60;
        for (var d = 0; d < cvCfg.dust.length; d++) {
          var du = cvCfg.dust[d];
          var dx = du.x0 + Math.sin(simT * 0.48 + du.phase) * du.sway + Math.cos(simT * 0.21 + du.phase * 1.6) * (du.vx * 1.4);
          var vy = (du.y0 - 30 + simT * du.vy) % spanY;
          if (vy < 0) vy += spanY;
          var dy = vy + 30;
          var vFade = Math.sin((vy / spanY) * Math.PI);
          var da = (0.24 + 0.36 * (0.5 + 0.5 * Math.sin(simT * TAU / du.period + du.phase))) * vFade;
          var dr = du.r * sx;
          x.globalAlpha = da;
          x.drawImage(dotSprite(du.col), dx * sx - dr, dy * sy - dr, dr * 2, dr * 2);
        }
      }

      // Small flash-safe ambient glints (bay, snow, swamp, cave; fade >= 1.1s, < 0.05% screen each)
      if (cvCfg.glints) {
        for (var g = 0; g < cvCfg.glints.length; g++) {
          var gl = cvCfg.glints[g];
          var wave = calm ? 0.45 : 0.5 - 0.5 * Math.cos(simT * TAU / gl.period + gl.phase);
          var ga = gl.peak * wave * wave;
          if (ga < 0.03) continue;
          var gr = gl.r * (0.65 + 0.35 * wave) * sx;
          x.globalAlpha = ga;
          x.drawImage(glintSprite(gl.col), gl.x * sx - gr, gl.y * sy - gr, gr * 2, gr * 2);
        }
      }

      // Super-hit slow sequential crystal glints (cave; <= 2.9/sec, 1100ms soft envelope, < 0.15% screen)
      for (var sg = superGlints.length - 1; sg >= 0; sg--) {
        var sgl = superGlints[sg];
        if (!calm) sgl.age += dt;
        var gt = sgl.age - sgl.delay;
        if (gt < 0) continue;
        var tot = sgl.fadeIn + sgl.fadeOut;
        if (gt >= tot) { superGlints.splice(sg, 1); continue; }
        var env2 = gt < sgl.fadeIn
          ? 0.5 - 0.5 * Math.cos(Math.PI * (gt / sgl.fadeIn))
          : 0.5 + 0.5 * Math.cos(Math.PI * ((gt - sgl.fadeIn) / sgl.fadeOut));
        var sgr = sgl.r * (0.72 + 0.36 * env2) * sx;
        x.globalAlpha = 0.72 * env2;
        x.drawImage(glintSprite(sgl.col), sgl.x * sx - sgr, sgl.y * sy - sgr, sgr * 2, sgr * 2);
      }

      x.globalAlpha = 1;
    }

    function stopLoop() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      lastTs = 0;
    }

    function tick(ts) {
      rafId = 0;
      if (dead || !detailCv || !detailCv.isConnected || document.hidden || fast() || still() || fxLite()) {
        if (!dead && detailCtx && fxLite()) detailCtx.clearRect(0, 0, CV_W, CV_H);
        lastTs = 0;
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
      if (dead || !detailCv || rafId) return;
      if (fxLite()) { if (detailCtx) detailCtx.clearRect(0, 0, CV_W, CV_H); return; }
      if (still()) { drawDetail(0, true); return; }
      if (fast() || document.hidden) return;
      lastTs = 0; lastDrawTs = 0;
      rafId = requestAnimationFrame(tick);
    }

    function onVis() {
      if (dead) return;
      if (document.hidden) stopLoop();
      else startLoop();
    }

    if (cvCfg) {
      detailCv = document.createElement('canvas');
      detailCv.className = 'bt-mid-cv';
      detailCv.width = CV_W;
      detailCv.height = CV_H;
      detailCtx = detailCv.getContext('2d');
      midEl.appendChild(detailCv);
      document.addEventListener('visibilitychange', onVis);
      startLoop();
      calmWatch = setInterval(function () {
        if (dead) return;
        if (!rafId && !document.hidden && !fast() && !still() && !fxLite()) startLoop();
      }, 1000);
    }

    arena.insertBefore(midEl, weatherCanvas || null);

    /* ---- Layer 4: Near (painted foreground cutouts, in front of fighters, under HUD & panel) ---- */
    var nearEl = document.createElement('div');
    nearEl.className = 'bt-near';
    var nearCfg = cfg.near || {};

    if (nearCfg.top && nearCfg.top.file) {
      var ts2 = nearCfg.top;
      var tw = Math.min(ts2.w, ts2.natW), th = Math.min(ts2.h, ts2.natH);
      var tKick = document.createElement('div');
      tKick.className = 'bt-near-piece bt-near-top';
      tKick.style.left = ts2.x + 'px';
      tKick.style.top = ts2.y + 'px';
      tKick.style.width = tw + 'px';
      tKick.style.height = th + 'px';
      var tSway = document.createElement('div');
      tSway.className = 'bt-near-sway bt-near-sway-top' + (ts2.fadeEdges ? ' has-fade' : '');
      tSway.style.setProperty('--sw-deg', (ts2.swayDeg || 1.2) + 'deg');
      tSway.style.setProperty('--sw-dur', (ts2.swayDur || 8.5) + 's');
      var tImg = document.createElement('img');
      tImg.src = base + 'assets/bg/near/' + ts2.file;
      tImg.alt = '';
      tImg.decoding = 'async';
      tImg.width = tw; tImg.height = th;
      tSway.appendChild(tImg);
      tKick.appendChild(tSway);
      nearEl.appendChild(tKick);
      nearRefs.top = tKick;
      nearInUse.push('top');
    }

    if (nearCfg.side && nearCfg.side.file) {
      var ss = nearCfg.side;
      var sw = Math.min(ss.w, ss.natW), sh = Math.min(ss.h, ss.natH);
      var stop = (ss.bottom || 416) - sh;
      ['l', 'r'].forEach(function (edge) {
        var sKick = document.createElement('div');
        sKick.className = 'bt-near-piece bt-near-side bt-near-side-' + edge;
        if (edge === 'l') sKick.style.left = ss.x + 'px';
        else sKick.style.right = ss.x + 'px';
        sKick.style.top = stop + 'px';
        sKick.style.width = sw + 'px';
        sKick.style.height = sh + 'px';
        var sSway = document.createElement('div');
        sSway.className = 'bt-near-sway bt-near-sway-side';
        sSway.style.setProperty('--sw-deg', (edge === 'l' ? (ss.swayDeg || 1.5) : -(ss.swayDeg || 1.5)) + 'deg');
        sSway.style.setProperty('--sw-dur', ((ss.swayDur || 6.5) + (edge === 'r' ? 0.9 : 0)) + 's');
        var sImg = document.createElement('img');
        sImg.src = base + 'assets/bg/near/' + ss.file;
        sImg.alt = '';
        sImg.decoding = 'async';
        sImg.width = sw; sImg.height = sh;
        if (edge === 'r') sImg.className = 'is-flip';
        sSway.appendChild(sImg);
        sKick.appendChild(sSway);
        nearEl.appendChild(sKick);
        if (edge === 'l') nearRefs.sideL = sKick;
        else nearRefs.sideR = sKick;
      });
      nearInUse.push('side');
    }

    var groundEl = null;
    if (nearCfg.ground && nearCfg.ground.file) {
      var gs = nearCfg.ground;
      var gw = Math.min(gs.tileW, gs.natW), gh = Math.min(gs.h, gs.natH);
      groundEl = document.createElement('div');
      groundEl.className = 'bt-ground';
      groundEl.style.top = gs.y + 'px';
      groundEl.style.height = gh + 'px';
      var gStrip = document.createElement('div');
      gStrip.className = 'bt-near-sway bt-near-sway-ground';
      gStrip.style.backgroundImage = 'url("' + base + 'assets/bg/near/' + gs.file + '")';
      gStrip.style.backgroundSize = gw + 'px ' + gh + 'px';
      gStrip.style.setProperty('--sw-px', (gs.swayPx || 2) + 'px');
      gStrip.style.setProperty('--sw-dur', (gs.swayDur || 13.5) + 's');
      groundEl.appendChild(gStrip);
      var firstMon = root.querySelector('.bt-mon');
      root.insertBefore(groundEl, firstMon || arena.nextSibling);
      nearRefs.ground = groundEl;
      nearInUse.push('ground');
    }

    // Mount near layer (top & sides) in stage R right after arena (z-index 4: in front of fighters z-3, under HUD z-6 & panel z-7)
    root.insertBefore(nearEl, arena.nextSibling);

    /* ---- Hit & camera reactions ---- */
    function rustle(side, strong) {
      if (dead || still() || fast() || fxLite()) return;
      var dir = side === 'p' ? -1 : 1;
      var dur = strong ? 540 : 400;
      var sideEl = side === 'p' ? nearRefs.sideL : nearRefs.sideR;
      if (sideEl) {
        var ang = (strong ? 6.2 : 4.0) * dir;
        var px = (strong ? 10 : 6) * dir;
        trackAnim(sideEl, [
          { transform: 'translate3d(0,0,0) rotate(0deg)' },
          { transform: 'translate3d(' + px + 'px,2px,0) rotate(' + ang + 'deg)', offset: 0.24 },
          { transform: 'translate3d(' + (-px * 0.35).toFixed(1) + 'px,-1px,0) rotate(' + (-ang * 0.35).toFixed(2) + 'deg)', offset: 0.62 },
          { transform: 'translate3d(0,0,0) rotate(0deg)' }
        ], { duration: dur, easing: 'ease-out' });
      }
      if (nearRefs.top) {
        var tang = (strong ? 3.2 : 1.6) * dir;
        var tpy = strong ? 6 : 2.5;
        trackAnim(nearRefs.top, [
          { transform: 'translate3d(0,0,0) rotate(0deg)' },
          { transform: 'translate3d(' + (dir * (strong ? 7 : 3)) + 'px,' + tpy + 'px,0) rotate(' + tang + 'deg)', offset: 0.25 },
          { transform: 'translate3d(' + (-dir * (strong ? 3 : 1)) + 'px,-1px,0) rotate(' + (-tang * 0.4).toFixed(2) + 'deg)', offset: 0.62 },
          { transform: 'translate3d(0,0,0) rotate(0deg)' }
        ], { duration: dur + 60, easing: 'ease-out' });
      }
    }

    function shake(stageEl, strength) {
      if (dead || still() || fast() || document.hidden || !stageEl || !stageEl.animate) return false;
      var s = clamp(+strength || 0.5, 0, 1);
      if (!s) return false;
      var amp = 3 + s * 13, k = 9, dur = 260 + s * 240;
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
      // Net on-screen displacement: far 0.45x (least), mid 0.80x, stage/fighters 1.0x, near 1.65x (most)
      trackAnim(stageEl, framesFor(1.0), animOpt);
      if (!fxLite()) {
        trackAnim(farCam, framesFor(-0.55), animOpt);
        trackAnim(midEl, framesFor(-0.20), animOpt);
        trackAnim(nearEl, framesFor(0.65), animOpt);
      }
      return true;
    }

    function hit(side, pos, opt) {
      if (dead) return;
      opt = opt || {};
      var ox = pos && pos.x != null ? pos.x : (side === 'p' ? 232 : 1034);
      var oy = pos && pos.y != null ? pos.y : 270;
      rustle(side, !!opt.strong);
      if (weather && weather.push) {
        weather.push(ox, oy, opt.strong ? 1.5 : 1.0);
      }
    }

    function playSuperEvent(side, pos) {
      if (dead || fast()) return;
      events++;
      if (still()) return;
      var ev = cfg.superEvent;
      if (!ev) return;
      var ox = pos && pos.x != null ? pos.x : 1034;
      var oy = pos && pos.y != null ? pos.y : 270;
      var burst = G.fx && G.fx.burst ? G.fx.burst : function () {};

      if (ev.type === 'spray') {
        if (tags.spray && !fxLite()) {
          trackAnim(tags.spray, [
            { transform: 'translate3d(0,16px,0) scale(0.72,0.28)', opacity: 0 },
            { transform: 'translate3d(0,-4px,0) scale(1.06,1.06)', opacity: 0.92, offset: 0.28 },
            { transform: 'translate3d(0,-18px,0) scale(1.16,1.08)', opacity: 0.72, offset: 0.58 },
            { transform: 'translate3d(0,-32px,0) scale(1.24,1.04)', opacity: 0 }
          ], { duration: 920, easing: 'cubic-bezier(0.22,0.8,0.3,1)' });
        }
        burst(ev.x, ev.y, { kind: 'drop', count: Math.round(ev.count * 0.45), color: ev.col, maxLife: 0.85 });
        later(function () { burst(ev.x + 16, ev.y - 48, { kind: 'drop', count: Math.round(ev.count * 0.35), color: ev.col2, maxLife: 0.82 }); }, 80);
        later(function () { burst(ev.x - 10, ev.y - 98, { kind: 'drop', count: Math.round(ev.count * 0.30), color: ev.col, maxLife: 0.78 }); }, 165);
        if (weather && weather.push) weather.push(ox, oy, 1.7);
      } else if (ev.type === 'leaves') {
        var per = Math.max(4, Math.round(ev.count / ev.xs.length));
        ev.xs.forEach(function (lx, idx) {
          later(function () {
            burst(lx, ev.y, { kind: 'leaf', count: per, color: ev.cols[idx % ev.cols.length], maxLife: 1.25 });
          }, idx * 75);
        });
        if (weather && weather.push) weather.push(ox, oy, 1.6);
      } else if (ev.type === 'embers') {
        if (tags.lava.length && !fxLite()) {
          tags.lava.forEach(function (lv) {
            trackAnim(lv, [
              { opacity: 0.55 },
              { opacity: 0.88, offset: 0.32 },
              { opacity: 0.55 }
            ], { duration: 1050, easing: 'ease-in-out' });
          });
        }
        var perE = Math.max(5, Math.round(ev.count / ev.xs.length));
        ev.xs.forEach(function (ex, idx) {
          later(function () {
            burst(ex, ev.y, { kind: 'ember', count: perE, color: ev.cols[idx % ev.cols.length], maxLife: 1.1 });
          }, idx * 80);
        });
        if (weather && weather.push) weather.push(ox, oy, 1.7);
      } else if (ev.type === 'snowgust') {
        var perS = Math.max(5, Math.round(ev.count / ev.xs.length));
        ev.xs.forEach(function (sx, idx) {
          later(function () {
            burst(sx, ev.y, { kind: 'snow', count: perS, color: ev.col, maxLife: 1.15 });
          }, idx * 70);
        });
        if (weather && weather.push) {
          weather.push(ox, oy, 1.8, { gx: ev.gustX, gy: ev.gustY, radius: 1150, speed: 260 });
        }
      } else if (ev.type === 'ripples') {
        if (detailCv && !fxLite()) {
          for (var r = 0; r < ev.rings; r++) {
            superRipples.push({
              x: ev.x + (r % 2 ? -14 : 10), y: ev.y + (r % 2 ? 4 : -4),
              r0: 12, r1: 84 + r * 12,
              delay: r * 0.14, age: 0, dur: 1.25,
              col: r % 2 ? ev.col2 : ev.col
            });
          }
          startLoop();
        }
        burst(ev.x, ev.y - 14, { kind: 'drop', count: Math.round(ev.count * 0.55), color: ev.col, maxLife: 0.72 });
        burst(ox, oy, { kind: 'spark', count: Math.round(ev.count * 0.45), color: ev.col2, maxLife: 0.65 });
        if (weather && weather.push) {
          weather.push(ox, oy, 2.2, { radius: 1200, speed: ev.pushSpeed || 320 });
        }
      } else if (ev.type === 'crystals') {
        if (detailCv && !fxLite()) {
          ev.pts.forEach(function (pt, idx) {
            superGlints.push({
              x: pt[0], y: pt[1], r: ev.r,
              col: ev.cols[idx % ev.cols.length],
              delay: (idx * ev.stepMs) / 1000,
              age: 0,
              fadeIn: ev.fadeInMs / 1000,
              fadeOut: ev.fadeOutMs / 1000
            });
          });
          startLoop();
        }
        burst(ox, oy, { kind: 'star', count: ev.sparkCount || 10, color: ev.cols[0], maxLife: 0.72 });
        if (weather && weather.push) weather.push(ox, oy, 1.4);
      } else if (ev.type === 'cloudpart') {
        if (!fxLite()) {
          var sh = ev.shiftPx || 96;
          var tot = (ev.outMs || 360) + (ev.backMs || 1400);
          var off = (ev.outMs || 360) / tot;
          tags.partL.forEach(function (pw) {
            trackAnim(pw, [
              { transform: 'translate3d(0,0,0)' },
              { transform: 'translate3d(' + (-sh) + 'px,0,0)', offset: off },
              { transform: 'translate3d(0,0,0)' }
            ], { duration: tot, easing: 'ease-in-out' });
          });
          tags.partR.forEach(function (pw) {
            trackAnim(pw, [
              { transform: 'translate3d(0,0,0)' },
              { transform: 'translate3d(' + sh + 'px,0,0)', offset: off },
              { transform: 'translate3d(0,0,0)' }
            ], { duration: tot, easing: 'ease-in-out' });
          });
        }
        burst(ox, oy, { kind: 'star', count: Math.round(ev.count * 0.55), color: ev.col, maxLife: 0.78 });
        burst(ox, oy, { kind: 'spark', count: Math.round(ev.count * 0.45), color: '#9ee8ff', maxLife: 0.65 });
        if (weather && weather.push) {
          weather.push(ox, oy, 2.2, { radius: 1250, speed: ev.pushSpeed || 280 });
        }
      }
    }

    function superHit(side, pos) {
      if (dead) return;
      rustle(side, true);
      playSuperEvent(side, pos);
    }

    var totalLayers = 1 + 1 + (weather ? 1 : 0) + (nearInUse.length ? 1 : 0);

    function state() {
      var mov = 0;
      if (!dead && !document.hidden && !still() && !fast()) {
        if (fxLite()) mov = weather ? 1 : 0;
        else mov = totalLayers;
      }
      return {
        region: regId,
        layers: totalLayers,
        moving: mov,
        near: nearInUse.slice(),
        events: events
      };
    }

    function destroy() {
      if (dead) return;
      dead = true;
      stopLoop();
      if (calmWatch) { clearInterval(calmWatch); calmWatch = 0; }
      document.removeEventListener('visibilitychange', onVis);
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(function (a) { try { a.cancel(); } catch (e) { /* ignore */ } }); anims = [];
      if (detailCv) { detailCv.width = 0; detailCv.height = 0; detailCv = null; detailCtx = null; }
      if (farCam && farCam.parentNode) farCam.remove();
      if (midEl && midEl.parentNode) midEl.remove();
      if (groundEl && groundEl.parentNode) groundEl.remove();
      if (nearEl && nearEl.parentNode) nearEl.remove();
      root.classList.remove('has-depth');
      arena.classList.remove('has-depth');
    }

    return {
      active: function () { return !dead; },
      hit: hit,
      superHit: superHit,
      shake: shake,
      state: state,
      destroy: destroy
    };
  }

  G.Arena = {
    REGIONS: REGIONS,
    off: depthOff,
    mount: mount
  };
})();
