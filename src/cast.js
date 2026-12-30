/* 3D cast battle look: lighting, per-creature colour tuning and foot contact spots.
   Active only when G.cast3d is on and in battle. All numbers live in CAST below. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;

  var CAST = {
    // Painted arena light: film.js supplies base; cast strengthens and warms the key, keeps violet shade and rim.
    painted: {
      strength: 0.54,
      warmShift: [1.02, 0.94, 0.78]
    },
    // Non-painted arenas (game/assets/bg/arena-*.webp): gentle light matching each picture.
    plain: {
      sky: {
        strength: 0.30,
        rim: 1.85,
        warm: '#fff4d4',
        cool: '#5b7db8',
        pDir: [0.32, -0.95],
        wDir: [-0.32, -0.95],
        mirrorFlip: true
      },
      swamp: {
        strength: 0.30,
        rim: 1.75,
        warm: '#a8f0d8',
        cool: '#264254',
        bounce: 0.04,
        bounceColor: '#58cca8',
        pDir: [0.25, -0.97],
        wDir: [-0.25, -0.97],
        mirrorFlip: true
      },
      volcano: {
        strength: 0.34,
        rim: 2.00,
        warm: '#ffb662',
        cool: '#3a2b4c',
        bounce: 0.08,
        bounceColor: '#ff782e',
        pDir: [0.86, 0.50],
        wDir: [-0.86, 0.50],
        mirrorFlip: true
      },
      snow: {
        strength: 0.28,
        rim: 1.75,
        warm: '#e2f2ff',
        cool: '#466494',
        bounce: 0.05,
        bounceColor: '#bfe4ff',
        pDir: [0.48, -0.88],
        wDir: [-0.48, -0.88],
        mirrorFlip: true
      },
      cave: {
        strength: 0.32,
        rim: 1.90,
        warm: '#d8a8ff',
        cool: '#2a2252',
        bounce: 0.05,
        bounceColor: '#9866e8',
        pDir: [0.76, -0.65],
        wDir: [-0.76, -0.65],
        mirrorFlip: true
      },
      bay: {
        strength: 0.30,
        rim: 1.85,
        warm: '#ffe29c',
        cool: '#3e3a6e',
        pDir: [0.78, -0.62],
        wDir: [-0.78, -0.62],
        mirrorFlip: true
      },
      forest: {
        strength: 0.30,
        rim: 1.85,
        warm: '#ffe498',
        cool: '#363b62',
        bounce: 0.05,
        bounceColor: '#66c45c',
        pDir: [0.74, -0.67],
        wDir: [-0.74, -0.67],
        mirrorFlip: true
      }
    },
    // The film-lit ones: their pictures already have the golden edge, the water light and the shade painted in, so the battle only
    // lays a little of the place's light over them. rim and bounce are factors on the place's own. The other numbers stay as above.
    pixar: {
      paintedStrength: 0.16,
      plainStrength: 0.12,
      rim: 0.6,
      bounce: 0.5,
      ids: [
        'mosli', 'kulli', 'narli', 'mosli2', 'kulli2', 'narli2',                              // starters and their next forms
        'crabbi', 'boblo', 'ondi', 'pusto', 'maagi',                                          // Koralbugten
        'lovi', 'elko', 'kvisti', 'spirri', 'huslo', 'aggo', 'vasko', 'caterp', 'myro'        // Gammelskoven
      ]
    },
    // Small shader hint: >0 keeps white highlights neutral to light colour; higher preserves emissive glow lines.
    keepGlowDefault: 0.01,
    // Per-creature factors on strength, rim, warm [r,g,b], cool [r,g,b], and optional keepGlow.
    // A film-lit one (pixar) skips strength, which only tamed the strong light, and takes the lower of the two rim factors.
    creatures: {
      // Coral red: clear and vivid, not pale or muddy.
      crabbi: { strength: 0.88, warm: [1.05, 0.93, 0.84], cool: [1.14, 0.90, 0.94] },
      // White ones: must not turn yellow or grey.
      rimo:   { strength: 0.66, warm: [0.98, 1.05, 1.42], cool: [1.15, 1.24, 1.35] },
      kobbi:  { strength: 0.68, warm: [0.98, 1.05, 1.38], cool: [1.14, 1.22, 1.32] },
      lunni:  { strength: 0.68, warm: [0.98, 1.04, 1.36], cool: [1.14, 1.22, 1.32] },
      // White belly, thin glass fins: cooler light and a faint edge light, a strong one draws a yellow line round him.
      narli2: { strength: 0.68, rim: 0.2, warm: [0.98, 1.04, 1.30], cool: [1.14, 1.22, 1.32] },
      // Dark ones with glow lines: keep basalt/fur shaded while glow veins stay bright.
      glodi:  { strength: 0.76, warm: [1.03, 0.96, 0.88], cool: [1.12, 0.98, 1.05], keepGlow: 0.68 },
      gnisti: { strength: 0.76, warm: [1.03, 0.96, 0.88], cool: [1.12, 0.98, 1.05], keepGlow: 0.68 },
      kulli2: { strength: 0.76, warm: [1.03, 0.96, 0.88], cool: [1.12, 0.98, 1.05], keepGlow: 0.68 },
      glimra: { strength: 0.78, warm: [1.00, 0.96, 1.12], cool: [1.18, 0.96, 1.18], keepGlow: 0.68 }
    },
    // Foot contact shadow spots: soft dark violet-brown, ~0.6 middle, gone at edge, ~1/3 as high as wide.
    feet: {
      rgb: '22,12,30',
      alpha: [0.60, 0.42, 0.14, 0],
      stops: [0, 38, 72, 100],
      aspect: 0.34,
      defaultSize: 0.74,
      defaultOffset: [0, 0.03]
    }
  };

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  function parseRgb(col, def) {
    if (Array.isArray(col) && col.length >= 3) {
      return [clamp(+col[0] || 0, 0, 1), clamp(+col[1] || 0, 0, 1), clamp(+col[2] || 0, 0, 1)];
    }
    if (typeof col === 'string' && col.charAt(0) === '#' && col.length === 7) {
      var n = parseInt(col.slice(1), 16);
      if (!isNaN(n)) return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
    }
    return [def[0], def[1], def[2]];
  }

  function scaleRgb(rgb, fac) {
    if (!fac) return [rgb[0], rgb[1], rgb[2]];
    return [
      clamp(rgb[0] * fac[0], 0, 1),
      clamp(rgb[1] * fac[1], 0, 1),
      clamp(rgb[2] * fac[2], 0, 1)
    ];
  }

  function toHex(rgb) {
    var r = Math.round(clamp(rgb[0], 0, 1) * 255);
    var g = Math.round(clamp(rgb[1], 0, 1) * 255);
    var b = Math.round(clamp(rgb[2], 0, 1) * 255);
    return '#' + (0x1000000 + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function staticRigFor(id) {
    var c = G.creatures && G.creatures[id];
    if (c && c.rig && window.STARTER_RIGS && window.STARTER_RIGS[c.rig]) return window.STARTER_RIGS[c.rig];
    if (window.EXTRA_RIGS && window.EXTRA_RIGS[id]) return window.EXTRA_RIGS[id];
    if (c && c.fallbackRig && window.STARTER_RIGS && window.STARTER_RIGS[c.fallbackRig]) return window.STARTER_RIGS[c.fallbackRig];
    return null;
  }

  function isPixar(id) { return CAST.pixar.ids.indexOf(id) >= 0; }

  // opts.legacy: the light from before the film-lit pictures, for an old picture of one of them (screens/bakeoff.js)
  function light(base, regionId, id, side, flip, painted, opts) {
    if (!G.cast3d) return base || null;
    var P = isPixar(id) && !(opts && opts.legacy) ? CAST.pixar : null;
    var out, warmRgb, coolRgb;
    if (painted && base) {
      warmRgb = scaleRgb(parseRgb(base.warm, [1, 0.85, 0.58]), P ? null : CAST.painted.warmShift);   // the shift turns the edge yellow
      coolRgb = parseRgb(base.cool, [0.23, 0.17, 0.43]);
      out = {
        strength: P ? P.paintedStrength : CAST.painted.strength,
        rim: base.rim,
        warm: warmRgb,
        cool: coolRgb,
        dir: Array.isArray(base.dir) ? [base.dir[0], base.dir[1]] : [0.85, -0.53]
      };
      if (base.bounce > 0) {
        out.bounce = clamp(base.bounce, 0, 0.08);
        if (base.bounceColor) out.bounceColor = base.bounceColor;
      }
    } else {
      var L = CAST.plain[regionId] || CAST.plain.bay;
      var baseDir = side === 'p' ? L.pDir : L.wDir;
      var mirror = L.mirrorFlip !== false && !!flip;
      var dx = mirror ? -baseDir[0] : baseDir[0];
      warmRgb = parseRgb(L.warm, [1, 0.88, 0.62]);
      coolRgb = parseRgb(L.cool, [0.24, 0.22, 0.44]);
      out = {
        strength: P ? P.plainStrength : L.strength,
        rim: L.rim,
        warm: warmRgb,
        cool: coolRgb,
        dir: [dx, baseDir[1]]
      };
      if (L.bounce > 0) {
        out.bounce = clamp(L.bounce, 0, 0.08);
        if (L.bounceColor) out.bounceColor = L.bounceColor;
      }
    }

    var tune = id ? CAST.creatures[id] : null;
    var rim = tune && tune.rim != null ? tune.rim : null;
    if (P) {
      rim = rim != null ? Math.min(rim, P.rim) : P.rim;
      if (out.bounce) out.bounce *= P.bounce;
    }
    if (rim != null) out.rim = (out.rim != null ? out.rim : window.Living.DEFAULT_RIM) * rim;
    if (tune) {
      if (tune.strength != null && !P) out.strength = clamp(out.strength * tune.strength, 0, 1);
      if (tune.warm) out.warm = scaleRgb(out.warm, tune.warm);
      if (tune.cool) out.cool = scaleRgb(out.cool, tune.cool);
    }
    out.warm = toHex(out.warm);
    out.cool = toHex(out.cool);
    out.keepGlow = tune && tune.keepGlow != null ? tune.keepGlow : CAST.keepGlowDefault;
    return out;
  }

  function feet(shadowEl, id, cfg, flip) {
    if (!G.cast3d || !shadowEl) return null;
    var el = shadowEl.querySelector('.cast-feet');
    if (!el) {
      el = document.createElement('div');
      el.className = 'cast-feet';
      el.setAttribute('aria-hidden', 'true');
      shadowEl.appendChild(el);
    }
    var table = window.CAST_FEET;
    var pts = table && id ? table[id] : null;
    if (!Array.isArray(pts) || !pts.length) {
      el.style.backgroundImage = 'none';
      return el;
    }
    var rig = cfg || staticRigFor(id);
    var size = (rig && typeof rig.size === 'number') ? rig.size : CAST.feet.defaultSize;
    var off = (rig && Array.isArray(rig.offset)) ? rig.offset : CAST.feet.defaultOffset;
    var F = CAST.feet;
    var grads = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      if (!Array.isArray(p) || p.length < 3) continue;
      var u = +p[0], v = +p[1], w = +p[2];
      if (!isFinite(u) || !isFinite(v) || !isFinite(w) || w <= 0) continue;
      var x0 = 0.5 + (u - 0.5) * size + (off[0] || 0);
      var x = flip ? (1 - x0) : x0;
      var y = 0.5 + (v - 0.5) * size + (off[1] || 0);
      var rx = w * size * 50;
      var ry = rx * F.aspect;
      grads.push(
        'radial-gradient(ellipse ' + rx.toFixed(2) + '% ' + ry.toFixed(2) + '% at ' +
        (x * 100).toFixed(2) + '% ' + (y * 100).toFixed(2) + '%, ' +
        'rgba(' + F.rgb + ',' + F.alpha[0] + ') ' + F.stops[0] + '%, ' +
        'rgba(' + F.rgb + ',' + F.alpha[1] + ') ' + F.stops[1] + '%, ' +
        'rgba(' + F.rgb + ',' + F.alpha[2] + ') ' + F.stops[2] + '%, ' +
        'rgba(' + F.rgb + ',' + F.alpha[3] + ') ' + F.stops[3] + '%)'
      );
    }
    el.style.backgroundImage = grads.length ? grads.join(', ') : 'none';
    return el;
  }

  G.CastLook = {
    config: CAST,
    isPixar: isPixar,
    light: light,
    feet: feet
  };
})();
