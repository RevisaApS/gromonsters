/* The game's clock, so one tap can stand the whole game still (the feedback button, src/feedback.js) and one tap can let
   it go on exactly where it was. Loaded before everything else.
   The page's setTimeout, setInterval, requestAnimationFrame and performance.now run on game time: while the clock stands
   still no timer fires, no frame is drawn and no time passes, and afterwards every timer has as long left as it had.
   Motion made by the stylesheets, the sound and the device voice stop with it. When the clock is never stopped they
   behave as the browser's own.
     G.clock.pause() / G.clock.resume()   stand still / go on. Asking twice does nothing.
     G.clock.paused                       true while it stands still
     G.clock.real                         the browser's own timers, for what must run meanwhile (the feedback panel)
     G.nowMs()                            the time in ms with the still time taken out: use it to measure how long the
                                          child took. Date.now and new Date stay the real time of day. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, W = window;
  var real = {
    setTimeout: W.setTimeout.bind(W), clearTimeout: W.clearTimeout.bind(W),
    setInterval: W.setInterval.bind(W), clearInterval: W.clearInterval.bind(W),
    requestAnimationFrame: W.requestAnimationFrame.bind(W), cancelAnimationFrame: W.cancelAnimationFrame.bind(W),
    now: performance.now.bind(performance)
  };
  var lost = 0, stoppedAt = null;       // ms stood still so far; when the clock was stopped, or null
  var wall0 = Date.now() - real.now();
  var timers = new Map(), frames = new Map();
  var seq = 1e9;                        // our ids stay clear of the browser's own
  function now() { return (stoppedAt == null ? real.now() : stoppedAt) - lost; }

  function arm(t) {
    t.real = real.setTimeout(function () {
      t.real = null;
      if (stoppedAt != null || timers.get(t.id) !== t) return;
      if (t.every == null) timers.delete(t.id);
      else { t.due += t.every; if (t.due < now()) t.due = now() + t.every; arm(t); }
      t.fn.apply(W, t.args);
    }, Math.max(0, t.due - now()));
  }
  function add(fn, ms, every, args) {
    ms = Math.max(0, +ms || 0);
    var t = { id: ++seq, fn: fn, args: args, due: now() + ms, every: every ? Math.max(4, ms) : null, real: null };
    timers.set(t.id, t);
    if (stoppedAt == null) arm(t);
    return t.id;
  }
  function drop(id) {
    var t = timers.get(+id); // the browser takes an id written as text too
    if (!t) { real.clearTimeout(id); return; }
    if (t.real != null) real.clearTimeout(t.real);
    timers.delete(t.id);
  }
  W.setTimeout = function (fn, ms) { return typeof fn === 'function' ? add(fn, ms, false, [].slice.call(arguments, 2)) : real.setTimeout(fn, ms); };
  W.setInterval = function (fn, ms) { return typeof fn === 'function' ? add(fn, ms, true, [].slice.call(arguments, 2)) : real.setInterval(fn, ms); };
  W.clearTimeout = W.clearInterval = drop;

  function ask(f) {
    f.real = real.requestAnimationFrame(function (ts) {
      f.real = null;
      if (stoppedAt != null || frames.get(f.id) !== f) return;
      frames.delete(f.id);
      f.fn.call(W, ts - lost);
    });
  }
  W.requestAnimationFrame = function (fn) {
    var f = { id: ++seq, fn: fn, real: null };
    frames.set(f.id, f);
    if (stoppedAt == null) ask(f);
    return f.id;
  };
  W.cancelAnimationFrame = function (id) {
    var f = frames.get(+id);
    if (!f) { real.cancelAnimationFrame(id); return; }
    if (f.real != null) real.cancelAnimationFrame(f.real);
    frames.delete(f.id);
  };
  try { performance.now = now; } catch (e) { /* read only here: time measured with it keeps the still time */ }
  G.nowMs = function () { return Math.round(wall0 + now()); };

  var held = [];                        // stylesheet motion that was running when the clock stopped
  function motion(on) {
    if (!on) {
      try {
        held = document.getAnimations().filter(function (a) {
          var el = a.effect && a.effect.target;
          return a.playState === 'running' && !(el && el.closest && el.closest('.fbk-root'));
        });
        held.forEach(function (a) { try { a.pause(); } catch (e) { /* it ended meanwhile */ } });
      } catch (e) { held = []; }
      return;
    }
    held.forEach(function (a) { try { if (a.playState === 'paused') a.play(); } catch (e) { /* its element is gone */ } });
    held = [];
  }
  function sound(on) {
    try { if (G.audio && G.audio.hold) G.audio.hold(!on); } catch (e) { console.error(e); }
    try { if (W.speechSynthesis) { if (on) speechSynthesis.resume(); else speechSynthesis.pause(); } } catch (e) { /* no device voice */ }
  }

  G.clock = {
    real: real,
    now: now,
    get paused() { return stoppedAt != null; },
    pause: function () {
      if (stoppedAt != null) return;
      stoppedAt = real.now();
      timers.forEach(function (t) { if (t.real != null) { real.clearTimeout(t.real); t.real = null; } });
      frames.forEach(function (f) { if (f.real != null) { real.cancelAnimationFrame(f.real); f.real = null; } });
      motion(false); sound(false);
    },
    resume: function () {
      if (stoppedAt == null) return;
      lost += real.now() - stoppedAt; stoppedAt = null;
      motion(true); sound(true);
      timers.forEach(arm);
      frames.forEach(ask);
    }
  };
})();
