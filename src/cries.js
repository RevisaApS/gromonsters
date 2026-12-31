/* Every GroMonster has its own cry: a short sound made here from a few numbers, so nothing is downloaded. The family gives the
   kind of animal (a chirp, a roar, a croak), the GroMonster's id gives its own pitch, length and tune, and a higher tier is
   deeper and longer. Heard when he taps it, and when a wild one steps into a battle. G.cry(id) plays it; src/audio.js sets the
   level and keeps it to one at a time. Check: node test/cries.cjs. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  // f: pitch in Hz. d: seconds of one call. n, gap: how many, and the time between. bend: pitch over the call, as shares of f.
  // form: the mouth, two resonances from and to (Hz). growl: a rough flutter [times a second, depth]. air: breath. hard: a firm start. q: a wider, less nasal mouth. vib: [Hz, share]
  var FAM = {
    squeak: { w: 'triangle', f: 620, d: 0.13, n: 2, gap: 0.17, bend: [0.8, 1.25, 1.05], form: [900, 1500, 2400, 2700], air: 0.05 },
    bird: { w: 'sine', f: 1500, d: 0.09, n: 3, gap: 0.12, bend: [0.85, 1.3, 0.95], air: 0.02 },
    screech: { w: 'triangle', f: 640, d: 0.22, n: 2, gap: 0.25, bend: [0.75, 1.3, 0.85], form: [1000, 1300, 1800, 1600], q: 1.6, growl: [26, 0.25], air: 0.08 },
    cat: { w: 'sawtooth', f: 235, d: 0.55, n: 1, gap: 0, bend: [0.8, 1.25, 0.7], form: [500, 850, 1700, 1200], growl: [26, 0.45], air: 0.1 },
    roar: { w: 'sawtooth', f: 98, d: 0.8, n: 1, gap: 0, bend: [0.85, 1.2, 0.7], form: [420, 640, 1250, 900], growl: [23, 0.6], air: 0.22 },
    bark: { w: 'sawtooth', f: 330, d: 0.13, n: 2, gap: 0.19, bend: [1.1, 1.2, 0.7], form: [750, 550, 1600, 1200], growl: [30, 0.2], air: 0.12 },
    moo: { w: 'sawtooth', f: 165, d: 0.34, n: 2, gap: 0.36, bend: [0.8, 1.3, 0.95], form: [380, 760, 1000, 1500], q: 1.6, growl: [19, 0.25], air: 0.06, hard: true },
    baa: { w: 'triangle', f: 330, d: 0.4, n: 1, gap: 0, bend: [0.85, 1.25, 1.0], form: [650, 900, 1500, 1700], q: 2, growl: [11, 0.4], air: 0.04, vib: [11, 0.02] },
    neigh: { w: 'sawtooth', f: 620, d: 0.75, n: 1, gap: 0, bend: [0.9, 1.25, 0.55], form: [900, 700, 2000, 1500], growl: [13, 0.5], air: 0.1, vib: [13, 0.05] },
    whale: { w: 'sine', f: 420, d: 0.85, n: 1, gap: 0, bend: [0.7, 1.35, 0.95], vib: [5, 0.015], twin: 1.5 },
    bubble: { w: 'triangle', f: 340, d: 0.1, n: 4, gap: 0.13, bend: [0.65, 1.15, 1.7], twin: 2.01 },
    croak: { w: 'sawtooth', f: 135, d: 0.2, n: 2, gap: 0.27, bend: [0.85, 1.05, 1.3], form: [520, 760, 1300, 1700], growl: [44, 0.7], air: 0.05 },
    click: { w: 'triangle', f: 900, d: 0.03, n: 5, gap: 0.065, bend: [1.2, 0.9, 0.7], form: [1500, 1200, 3000, 2600], air: 0.35 },
    hiss: { w: 'triangle', f: 300, d: 0.2, n: 2, gap: 0.24, bend: [0.75, 1.45, 1.1], form: [700, 1300, 2000, 2600], q: 1.8, growl: [27, 0.35], air: 0.16, hiss: true },
    stone: { w: 'sawtooth', f: 92, d: 0.27, n: 2, gap: 0.31, bend: [1.45, 1, 0.7], form: [340, 230, 900, 520], growl: [27, 0.5], air: 0.2, hard: true },
    magic: { w: 'triangle', f: 470, d: 0.6, n: 1, gap: 0, bend: [0.85, 1.12, 1], vib: [6, 0.02], twin: 1.498 },
    snort: { w: 'sawtooth', f: 118, d: 0.17, n: 2, gap: 0.22, bend: [1.1, 0.9, 0.75], form: [380, 480, 1000, 800], growl: [36, 0.7], air: 0.4 }
  };
  var WHO = {
    squeak: 'kvisti lovi gnisti rimo glimra spirri vasko skunk platy dovni pandi aggo popko solsi blinko lampo caterp myro kogli papiro hamster',
    bird: 'lunni maagi glidi tukano spurvo regni',
    screech: 'eagle raven griffin phoenix aurelo ptero tordi raptor',
    cat: 'mosli mosli2 sabre lyno obsi',
    roar: 'trex kluppo anky croc isbo karlo ildrak mammoth gorro ankro bearcub wolverine skydrag icedrag trikko hydri plesio treant yeti',
    bark: 'husky kobbi hyena walrus', moo: 'elko bull boffo hippo', baa: 'kulli kulli2 halmo', neigh: 'kelpie unicorn',
    whale: 'orca narli narli2 ondi ondi2 svaerdo turtle eel', bubble: 'boblo pusto gopla octo korallon glodi krysto cham lygti',
    croak: 'paddo snappo', click: 'crabbi crabking lobster boksi mantis skarabo trilox tandro batspider', hiss: 'snake lindworm lavaslug huslo',
    stone: 'golem stenni borgo iglo mudmon magnox jokulo ispi snowman smeddi mimic', magic: 'vaetto skyggo', snort: 'boar rhino'
  };
  var OF = {};
  Object.keys(WHO).forEach(function (k) { WHO[k].split(' ').forEach(function (id) { OF[id] = k; }); });
  // the same id always gives the same numbers
  function rand(id) {
    var h = 2166136261, i;
    for (i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); }
    return function () { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; };
  }
  function spec(id) {
    id = String(id || '');
    var b = FAM[OF[id] || 'squeak'], r = rand(id), c = (G.creatures && G.creatures[id]) || {}, t = Math.max(1, c.tier || 1), s = {}, k;
    for (k in b) s[k] = b[k];
    s.f = b.f * (0.84 + r() * 0.36) * (1.1 - t * 0.05);
    s.d = b.d * (0.85 + r() * 0.3) * (0.92 + t * 0.05);
    s.gap = b.gap * (0.9 + r() * 0.3);
    s.n = b.d > 0.25 ? b.n : b.n > 1 ? Math.max(2, b.n + Math.floor(r() * 3) - 1) : 1;
    var tune = Math.floor(r() * 3), a = b.bend; // three tunes: as it is, turned round, or a call that ends high
    s.bend = tune === 0 ? a : tune === 1 ? [a[1], a[0], a[1] * 0.92] : [a[0], a[2], a[1]];
    s.step = [1, 1.12, 0.89][Math.floor(r() * 3)]; // each call of a row a little higher or lower than the one before
    if (b.form) { var m = 0.88 + r() * 0.26; s.form = b.form.map(function (x) { return x * m; }); }
    return s;
  }
  var noise = null;
  function breath(ctx) {
    if (noise && noise.sampleRate === ctx.sampleRate) return noise;
    var n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0), r = rand('air');
    for (var i = 0; i < n; i++) d[i] = r() * 2 - 1;
    return (noise = b);
  }
  function gain(ctx, v) { var g = ctx.createGain(); g.gain.value = v; return g; }
  function filter(ctx, type, hz, q) { var b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = hz; if (q) b.Q.value = q; return b; }
  // one call at time t: a voice (with its growl) through a mouth, shaped by loud
  function call(ctx, dest, t, s, i) {
    var d = s.d, f = s.f * Math.pow(s.step, i), stop = t + d + 0.06, loud = gain(ctx, 0), mouth = gain(ctx, 1), src = gain(ctx, 0.5);
    loud.gain.setValueAtTime(0.0001, t); loud.gain.linearRampToValueAtTime(1, t + (s.hard ? 0.012 : Math.min(0.04, d * 0.22)));
    loud.gain.setValueAtTime(1, t + d * 0.55); loud.gain.exponentialRampToValueAtTime(0.0008, t + d);
    loud.connect(dest); src.connect(mouth);
    if (s.form) {
      [0, 2].forEach(function (k) {
        var b = filter(ctx, 'bandpass', s.form[k], (k ? 5 : 3.2) / (s.q || 1)), g = gain(ctx, k ? 0.9 : 1.9);
        b.frequency.setValueAtTime(s.form[k], t); b.frequency.linearRampToValueAtTime(s.form[k + 1], t + d * 0.6);
        mouth.connect(b); b.connect(g); g.connect(loud);
      });
      var chest = filter(ctx, 'lowpass', Math.max(260, s.f * 1.6)), cg = gain(ctx, 0.45);
      mouth.connect(chest); chest.connect(cg); cg.connect(loud);
    } else mouth.connect(loud);
    if (s.growl) {
      var l = ctx.createOscillator(), lg = gain(ctx, 0.25 * s.growl[1]);
      l.frequency.setValueAtTime(s.growl[0], t); l.frequency.linearRampToValueAtTime(s.growl[0] * 0.8, stop);
      src.gain.value = 0.5 * (1 - s.growl[1] * 0.5); l.connect(lg); lg.connect(src.gain); l.start(t); l.stop(stop);
    }
    (s.twin ? [1, s.twin] : [1]).forEach(function (m, k) {
      var o = ctx.createOscillator(), og = gain(ctx, k ? 0.35 : 1); o.type = s.w;
      o.frequency.setValueAtTime(f * m * s.bend[0], t);
      o.frequency.exponentialRampToValueAtTime(f * m * s.bend[1], t + d * 0.4);
      o.frequency.exponentialRampToValueAtTime(f * m * s.bend[2], t + d);
      if (s.vib) { var v = ctx.createOscillator(), vg = gain(ctx, f * m * s.vib[1]); v.frequency.value = s.vib[0]; v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(stop); }
      o.connect(og); og.connect(src); o.start(t); o.stop(stop);
      if (!k) o.onended = function () { try { loud.disconnect(); mouth.disconnect(); src.disconnect(); } catch (e) { /* gone */ } }; // a call that is over costs nothing
    });
    if (s.air) {
      var n = ctx.createBufferSource(), ng = gain(ctx, s.air * 0.5); n.buffer = breath(ctx);
      if (s.hiss) { var hp = filter(ctx, 'bandpass', 4200, 0.8); n.connect(hp); hp.connect(ng); ng.connect(loud); } else { n.connect(ng); ng.connect(mouth); }
      n.loop = true; n.start(t, (i * 0.13) % 0.3); n.stop(stop);
    }
    return stop;
  }
  // a whole cry into dest from time t; gives back when it ends
  function make(ctx, dest, t, s) { var end = t; for (var i = 0; i < s.n; i++) end = call(ctx, dest, t + i * s.gap, s, i); return end; }
  // set so all families sound about equally loud (test/cries.cjs measures them)
  var TRIM = { cat: 1.58, baa: 1.12, whale: 0.5, click: 1.12, bubble: 0.8, squeak: 1.73, moo: 1.25, bark: 1.61, bird: 0.86, screech: 1.1, croak: 2.2, hiss: 1.61, stone: 1.48, snort: 1.91, roar: 1.84, magic: 0.61, neigh: 0.57 };
  G.cries = {
    trim: function (id) { return TRIM[OF[id]] || 1; },
    length: function (id) { var s = spec(id); return (s.n - 1) * s.gap + s.d; }, // seconds
    spec: spec, make: make, family: function (id) { return OF[id] || null; } };
  G.cry = function (id) { try { if (id && G.audio && G.audio.cry) G.audio.cry(id); } catch (e) { console.error(e); } };
})();
