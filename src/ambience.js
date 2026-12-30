/* Soft background sounds for the camp and the map: birds and a small fire at camp, waves, leaves, wind and drops on the map.
   Off by default. The switch is G.settings.ambience (grown-ups' page, "Naturlyde") and it also follows the music button.
   Everything is made by code with Web Audio, like the music in audio.js: no files, nothing to fetch, nothing to license.

   Camp and map start their sound by themselves when the screen opens, and every other screen is quiet. A screen can say more:
     G.Ambience.set('camp', { light: 'morning' })    morning, day or evening (left out: the clock decides)
     G.Ambience.set('map', { region: 'forest' })     a key of G.regions (left out: bay)
     G.Ambience.set(null)                            quiet
   Asking for the sound that already plays does nothing, so it is safe to call on every step of a walk. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var LEVEL = 0.8, UNDER_VOICE = 0.18, FADE = 1.6, AHEAD = 1.2, TICK = 300;

  // ---------- small building blocks: c = context, o = where to send it, t = when, r = random 0..1 ----------
  var noiseOf = new WeakMap();
  function noise(c) {
    var b = noiseOf.get(c); if (b) return b;
    var n = Math.floor(c.sampleRate * 5), f = Math.floor(c.sampleRate * 0.5), raw = new Float32Array(n + f), b0 = 0, b1 = 0, b2 = 0, i;
    for (i = 0; i < n + f; i++) { // pink noise: as much deep as light, closer to wind and water than plain noise
      var w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913;
      raw[i] = (b0 + b1 + b2 + w * 0.1848) * 0.16;
    }
    b = c.createBuffer(1, n, c.sampleRate); var d = b.getChannelData(0);
    for (i = 0; i < n; i++) d[i] = raw[i];
    for (i = 0; i < f; i++) { var k = i / f; d[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); } // the seam is folded over
    noiseOf.set(c, b); return b;
  }
  // a steady layer: noise through a filter, rising and falling slowly (sway: seconds for one swell, deep: 0..1)
  function bed(s, o) {
    var c = s.c, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = noise(c); src.loop = true; src.playbackRate.value = o.rate || 1;
    f.type = o.type || 'lowpass'; f.frequency.value = o.f; f.Q.value = o.q || 0.5; g.gain.value = o.v;
    src.connect(f); f.connect(g); g.connect(s.out); src.start(s.t0, Math.random() * 4); s.live.push(src);
    (o.sway || []).forEach(function (w) {
      var l = c.createOscillator(), a = c.createGain();
      l.frequency.value = 1 / w.s; a.gain.value = w.f ? w.f : o.v * w.deep;
      l.connect(a); a.connect(w.f ? f.frequency : g.gain); l.start(s.t0); s.live.push(l);
    });
  }
  function env(c, o, t, v, a, d) {
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(o); return g;
  }
  function note(c, o, t, f1, f2, v, a, d, type) {
    var x = c.createOscillator(); x.type = type || 'sine';
    x.frequency.setValueAtTime(f1, t); x.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    var g = env(c, o, t, v, a, d); x.connect(g); x.start(t); x.stop(t + a + d + 0.05);
    x.onended = function () { g.disconnect(); };
  }
  function puff(c, o, t, f, q, v, a, d) {
    var s = c.createBufferSource(), b = c.createBiquadFilter(), g = env(c, o, t, v, a, d);
    s.buffer = noise(c); s.loop = true; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
    s.connect(b); b.connect(g); s.start(t, Math.random() * 4); s.stop(t + a + d + 0.05);
    s.onended = function () { b.disconnect(); g.disconnect(); };
  }
  function pick(r, a, b) { return a + r() * (b - a); }

  // ---------- the living things ----------
  // three kinds of small song, each note a little different, with a faint echo from the trees so it sounds far off
  function bird(c, o, t, r, v) {
    var base = pick(r, 2500, 4300), kind = Math.floor(r() * 3), n = kind === 1 ? 6 + Math.floor(r() * 5) : 2 + Math.floor(r() * 3), at = t;
    for (var i = 0; i < n; i++) {
      var f = base * pick(r, 0.92, 1.1), k = v * pick(r, 0.5, 1), a = 0.02, d = 0.09, f1 = f, f2 = f * 0.8;
      if (kind === 1) { f = base * (i % 2 ? 1.12 : 1); f1 = f; f2 = f * 0.94; d = 0.045; }             // a trill
      if (kind === 2) { d = pick(r, 0.12, 0.22); f1 = f * (r() < 0.5 ? 0.78 : 1.2); f2 = f; }        // slow whistles
      note(c, o, at, f1, f2, k, a, d); note(c, o, at, f1 * 2, f2 * 2, k * 0.12, a, d * 0.7);
      note(c, o, at + 0.13, f1, f2, k * 0.22, a, d * 1.4);
      at += a + d + (kind === 1 ? 0.012 : pick(r, 0.04, 0.16));
    }
  }
  // one small wave: it comes in, breaks softly and runs back
  function wave(c, o, t, r, v) {
    var up = pick(r, 1.1, 1.9), k = v * pick(r, 0.55, 1);
    puff(c, o, t, pick(r, 480, 700), 0.5, k, up, 2.2); puff(c, o, t + up * 0.7, pick(r, 2600, 3800), 0.4, k * 0.5, 0.6, 2.4);
  }
  // a gust through the leaves: many tiny rustles close together
  function rustle(c, o, t, r, v) {
    var n = 9 + Math.floor(r() * 12), len = pick(r, 1.1, 2.4);
    for (var i = 0; i < n; i++) { var x = r(); puff(c, o, t + x * len, pick(r, 2600, 5600), 0.9, v * Math.sin(Math.PI * x) * pick(r, 0.4, 1) + 0.0002, 0.03, pick(r, 0.06, 0.2)); }
  }
  function crackle(c, o, t, r, v) {
    var n = 1 + Math.floor(r() * 4);
    for (var i = 0; i < n; i++) puff(c, o, t + r() * 0.25, pick(r, 900, 3200), 2.5, v * pick(r, 0.4, 1), 0.002, pick(r, 0.012, 0.05));
  }
  function cricket(c, o, t, r, v) {
    var f = pick(r, 3900, 4400), n = 3 + Math.floor(r() * 2);
    for (var i = 0; i < n; i++) note(c, o, t + i * 0.055, f, f * 1.01, v, 0.012, 0.03);
  }
  function drop(c, o, t, r, v) {
    var f = pick(r, 900, 1700);
    [1, 0.4, 0.17].forEach(function (k, i) { note(c, o, t + i * 0.31, f, f * 1.35, v * k, 0.004, 0.09 + i * 0.03); }); // with its echoes
  }
  function bubble(c, o, t, r, v) { var f = pick(r, 130, 260); note(c, o, t, f, f * 2.1, v, 0.02, 0.09); }
  function frog(c, o, t, r, v) { // a soft croak: short pulses, one deep and one an octave up
    var f = pick(r, 260, 340), n = 5 + Math.floor(r() * 4), twice = r() < 0.6 ? 2 : 1;
    for (var j = 0; j < twice; j++) for (var i = 0; i < n; i++) {
      var k = v * Math.sin(Math.PI * (i + 0.7) / (n + 0.4)), at = t + j * 0.42 + i * 0.028;
      note(c, o, at, f, f * 1.08, k, 0.006, 0.022); note(c, o, at, f * 3, f * 3.1, k * 0.35, 0.005, 0.018);
    }
  }
  function twinkle(c, o, t, r, v) { var f = [1047, 1175, 1319, 1568, 1760][Math.floor(r() * 5)]; note(c, o, t, f, f, v, 0.25, 1.3); }

  // beds: the steady layers. now and then: [what, softest wait, longest wait, loudness]
  var AIR = { type: 'bandpass', f: 700, q: 0.4, v: 0.035, sway: [{ s: 11, deep: 0.5 }] }; // open air, hardly there
  var FIRE = { type: 'bandpass', f: 320, q: 0.8, v: 0.09, sway: [{ s: 3.1, deep: 0.35 }] };
  var SCENES = {
    'camp-morning': { beds: [AIR], now: [[bird, 1, 4, 0.06], [bird, 2.5, 8, 0.025]] },
    'camp-day': { beds: [AIR, FIRE], now: [[crackle, 0.12, 0.9, 0.35], [bird, 9, 22, 0.022]] },
    'camp-evening': { beds: [AIR, FIRE], now: [[cricket, 0.7, 1.5, 0.018], [cricket, 1.6, 4, 0.009], [crackle, 0.3, 1.6, 0.24]] },
    bay: { beds: [{ type: 'bandpass', f: 600, q: 0.4, v: 0.05 }], now: [[wave, 2.8, 5, 0.34], [wave, 4, 9, 0.15]] },
    forest: { beds: [AIR], now: [[rustle, 1.6, 4.2, 0.16], [rustle, 3, 8, 0.08], [bird, 3, 8, 0.035]] },
    volcano: { beds: [{ f: 190, q: 0.7, v: 0.13, rate: 0.6, sway: [{ s: 9, deep: 0.35 }] }], now: [[bubble, 0.5, 1.8, 0.09], [bubble, 1.2, 4, 0.05], [crackle, 1.5, 5, 0.14]] },
    snow: { beds: [{ type: 'bandpass', f: 640, q: 1.6, v: 0.16, sway: [{ s: 10.5, deep: 0.55 }, { s: 15, f: 170 }] }], now: [[twinkle, 5, 13, 0.012]] },
    cave: { beds: [{ f: 260, v: 0.09, sway: [{ s: 16, deep: 0.4 }] }], now: [[drop, 1.4, 4.6, 0.055], [twinkle, 6, 15, 0.014]] },
    sky: { beds: [{ type: 'bandpass', f: 900, q: 1.1, v: 0.09, sway: [{ s: 12.5, deep: 0.6 }, { s: 7.7, f: 260 }] }], now: [[bird, 6, 15, 0.015]] },
    swamp: { beds: [AIR], now: [[frog, 2, 5.5, 0.07], [bubble, 1.8, 5, 0.05], [cricket, 1.2, 3, 0.012], [cricket, 2, 5, 0.006]] }
  };

  // ---------- one scene playing ----------
  function build(c, dest, name, t0) {
    var s = { name: name, c: c, t0: t0, out: c.createGain(), live: [], next: [] };
    s.out.gain.value = 0; s.out.gain.setTargetAtTime(1, t0, FADE / 3); s.out.connect(dest);
    SCENES[name].beds.forEach(function (o) { bed(s, o); });
    s.next = SCENES[name].now.map(function (e) { return t0 + 0.4 + Math.random() * e[1]; });
    return s;
  }
  function plan(s, from, until) {
    SCENES[s.name].now.forEach(function (e, i) {
      if (s.next[i] < from) s.next[i] = from; // the clock ran on without us: never catch up in one burst
      while (s.next[i] < until) { e[0](s.c, s.out, s.next[i] + 0.02, Math.random, e[3]); s.next[i] += pick(Math.random, e[1], e[2]); }
    });
  }
  function end(s, t) {
    s.out.gain.setTargetAtTime(0, Math.max(t, s.t0 + 0.01), FADE / 5); // from wherever the fade-in had come
    s.live.forEach(function (n) { try { n.stop(t + FADE + 0.1); } catch (e) { /* already stopped */ } });
    if (s.live[0]) s.live[0].onended = function () { s.out.disconnect(); };
  }

  // ---------- which one plays now ----------
  var want = null, cur = null, bus = null, busCtx = null, timer = null, lastLevel = -1;
  function allowed() { var s = G.settings || {}; return G.isOn('ambience') && s.musicOn !== false && !G.fast; }
  function level() {
    var m = G.settings && G.settings.music, busy = !!(G.voice && G.voice.busy);
    if (typeof m !== 'number') m = 0.6;
    return LEVEL * m * (busy ? UNDER_VOICE : 1);
  }
  function tick() {
    var c = G.audio && G.audio.context ? G.audio.context() : null; // null until the child's first tap
    if (cur && !(want && allowed()) && (!c || c.state !== 'running')) { // turned off while the sound sleeps: nothing of it may wake up
      cur.live.forEach(function (n) { try { n.stop(); } catch (e) { /* already stopped */ } }); cur.out.disconnect(); cur = null;
    }
    if (!cur && !(want && allowed())) { clearInterval(timer); timer = null; return; } // off: no timer left, asleep or not
    if (!c || c.state !== 'running') return;
    var t = c.currentTime, go = allowed() ? want : null;
    if (busCtx !== c) { bus = c.createGain(); bus.gain.value = 0; bus.connect(c.destination); busCtx = c; cur = null; lastLevel = -1; }
    var l = level();
    if (l !== lastLevel) { bus.gain.setTargetAtTime(l, t, l < lastLevel ? 0.08 : 0.5); lastLevel = l; }
    if ((cur && cur.name) !== go) {
      if (cur) { end(cur, t); cur = null; }
      if (go) cur = build(c, bus, go, t + 0.05);
    }
    if (cur) plan(cur, t, t + AHEAD);
  }
  function wake() {
    if (timer || (!cur && !(want && allowed()))) return;
    timer = setInterval(function () { try { tick(); } catch (e) {
      clearInterval(timer); timer = null; console.warn('ambience', e);
      try { if (cur) end(cur, cur.c.currentTime); } catch (x) { /* nothing more to stop */ }
      cur = null;
    } }, TICK);
  }
  function hour() { var h = new Date().getHours(); return h >= 5 && h < 9 ? 'morning' : h >= 9 && h < 17 ? 'day' : 'evening'; }
  function set(place, o) {
    o = o || {};
    var name = place === 'camp' ? 'camp-' + (o.light || hour()) : place === 'map' ? (o.region || 'bay') : null;
    want = name && SCENES.hasOwnProperty(name) ? name : null;
    wake();
  }
  function setOn(on) { if (!G.settings) return; G.setOn('ambience', on); wake(); }

  // camp and map start by themselves, every other screen is quiet; the music button is felt at once
  var go = G.go, music = G.setMusicOn;
  if (go) G.go = function (name) {
    var out = go.apply(this, arguments), now = G.current ? G.current() : name;
    if (now !== 'camp' && now !== 'map') set(null);
    else if (now === name && lastBy !== G.screenId) set(now); // unless the screen said what it wants while it opened
    return out;
  };
  if (music) G.setMusicOn = function () { var out = music.apply(this, arguments); wake(); return out; };
  var lastBy = null;

  G.Ambience = {
    set: function (place, o) { lastBy = G.screenId; set(place, o); },
    setOn: setOn,
    on: function () { return G.isOn('ambience'); },
    names: Object.keys(SCENES),
    // for the tests: what plays, and a scene as an AudioBuffer made faster than it plays
    _state: function () { return { want: want, playing: cur && cur.name, level: bus ? +bus.gain.value.toFixed(3) : 0, timer: !!timer }; },
    _render: function (name, seconds) {
      var O = window.OfflineAudioContext, c = new O(1, Math.ceil(seconds * 32000), 32000), g = c.createGain();
      g.gain.value = LEVEL * 0.6; g.connect(c.destination);
      plan(build(c, g, name, 0), 0, seconds - 1.5);
      return c.startRendering();
    }
  };
})();
