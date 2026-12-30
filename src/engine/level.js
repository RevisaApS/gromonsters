/* LEVEL: where on a topic's ladder a child is now, worked out from his own answers.
   Pure logic, no screen and no storage. Runs in the browser (G.Engine.level) and in Node (module.exports).
   Every step has a place, measured in classes: the first step of class 1 is just over 1, the last just under 2. The child
   has a level on the same scale. The chance that he is right on the first try falls as a step lies further over his level
   (chance). Before his first answer the guess is the middle of his class, and wide. Every answer moves the guess: right
   on something hard moves it up a lot, right on something easy hardly at all, and the other way round for a miss. Old
   answers fade, so a child who learns is not held back by last week. target() is the hardest step he can be expected to
   get right AIM of the time: hard enough to be worth doing, with most of it going well. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};

  var AIM = 0.8;       // right on the first try this often on his own step
  var KEEP = 30;        // answers kept for each topic
  var FADE = 0.94;      // what one answer is worth after each newer one
  var GUESS = 0.2, SURE = 0.93, SLOPE = 0.27;   // right by luck; a slip on something he knows; how fast the chance falls, in classes
  var WIDE = 1.2, MID = 0.45;                  // the guess before the first answer: his class + MID, this wide
  var LET = 24, LEFT = 0.15;                   // after this many answers his class says only this much, his own answers the rest
  var LOW = -0.6, HIGH = 6.6, GRID = 0.1;

  // a step's place: its class, and how far into that class's steps it stands
  function places(steps) {
    var n = {}, k = {};
    steps.forEach(function (s) { n[s.grade] = (n[s.grade] || 0) + 1; });
    return steps.map(function (s) { k[s.grade] = (k[s.grade] || 0) + 1; return s.grade + (k[s.grade] - 0.5) / n[s.grade]; });
  }
  function chance(over) { return GUESS + (SURE - GUESS) / (1 + Math.exp(-over / SLOPE)); }

  // log: [[step id, 1 right on the first try | 0], ...] oldest first. Returns the chance of a right answer on every step.
  function chances(steps, klass, log) {
    var at = places(steps), byId = {}, w = [], th = [], sum = 0, top = -Infinity, i, j;
    steps.forEach(function (s, x) { byId[s.id] = at[x]; });
    var use = (log || []).slice(-KEEP), says = Math.max(LEFT, 1 - use.length / LET);   // his class counts less with every answer of his own
    for (var t = LOW; t <= HIGH + 1e-9; t += GRID) { th.push(t); var z = (t - klass - MID) / WIDE; w.push(-z * z / 2 * says); }
    for (i = 0; i < use.length; i++) {
      var x = byId[use[i][0]]; if (x == null) continue;
      var worth = Math.pow(FADE, use.length - 1 - i);
      for (j = 0; j < th.length; j++) { var p = chance(th[j] - x); w[j] += worth * Math.log(use[i][1] ? p : 1 - p); }
    }
    for (j = 0; j < w.length; j++) top = Math.max(top, w[j]);
    for (j = 0; j < w.length; j++) { w[j] = Math.exp(w[j] - top); sum += w[j]; }
    return at.map(function (x) { var c = 0; for (var q = 0; q < th.length; q++) c += w[q] * chance(th[q] - x); return c / sum; });
  }
  // the hardest step he can be expected to get right AIM of the time (the first one when there is none)
  function target(steps, klass, log) {
    var c = chances(steps, klass, log), at = 0;
    for (var i = 0; i < c.length; i++) if (c[i] >= AIM) at = i;
    return at;
  }
  // keep an answer
  function note(log, id, right) { var l = Array.isArray(log) ? log : []; l.push([id, right ? 1 : 0]); if (l.length > KEEP) l.splice(0, l.length - KEEP); return l; }

  var api = { AIM: AIM, KEEP: KEEP, places: places, chances: chances, target: target, note: note };
  G.Engine = G.Engine || {};
  G.Engine.level = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
