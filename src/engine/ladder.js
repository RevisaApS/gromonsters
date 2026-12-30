/* LADDER: the staircase rule and gate indices for an ordered list of rungs.
   Pure logic, no screen and no storage. Runs in the browser (G.Engine.ladder) and in Node (module.exports). */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};

  var UP = 8;
  var CLEAN = 6;       // this many right in a row is enough on its own, so a sure child is not kept on what he can do
  var WINDOW = 10;
  var DOWN = 3;
  var BACK = 5;
  var GATE_UPTO = 1;   // children placed from this class or under have a gate

  // Last rung whose grade is at or under k (never below 0).
  function lastOfClass(rungs, k) {
    if (!rungs || !rungs.length) return 0;
    var i = rungs.length - 1;
    while (i > 0 && rungs[i].grade > k) i--;
    return Math.max(0, i);
  }

  // Decide the next move from a rung's recent first-try answers (oldest first, truthy right, falsy not).
  function verdict(history) {
    var h = Array.isArray(history) ? history : [];
    var lastW = h.slice(-WINDOW);
    var rights = 0, i;
    for (i = 0; i < lastW.length; i++) if (lastW[i]) rights++;
    if (rights >= UP) return 'up';
    var run = 0;
    for (i = h.length - 1; i >= 0 && h[i]; i--) run++;
    if (run >= CLEAN) return 'up';
    var lastB = h.slice(-BACK);
    var misses = 0;
    for (i = 0; i < lastB.length; i++) if (!lastB[i]) misses++;
    if (misses >= DOWN) return 'down';
    return 'hold';
  }

  // Index of the last rung of his class, or null when klass > GATE_UPTO.
  function gateIndex(rungs, klass) {
    if (klass > GATE_UPTO) return null;
    return lastOfClass(rungs, klass);
  }

  // The last rung he can reach: the end of the ladder, for every child (Steve, 2026-12-27: no class stops him; he goes on
  // one rung at a time). The gate only marks where his own class ends.
  function topIndex(rungs) { return rungs && rungs.length ? rungs.length - 1 : 0; }

  var api = {
    UP: UP,
    CLEAN: CLEAN,
    WINDOW: WINDOW,
    DOWN: DOWN,
    BACK: BACK,
    GATE_UPTO: GATE_UPTO,
    verdict: verdict,
    gateIndex: gateIndex,
    topIndex: topIndex
  };
  G.Engine = G.Engine || {};
  G.Engine.ladder = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
