/* NERVE: how hard a wild one hits, by how many battles the child has won in a row.
   Pure logic, no screen and no storage. Runs in the browser (G.Nerve) and in Node (module.exports).
   Steve, 2026-12-27: a battle may be lost now and then. The first battles are as they were. From then on every win where
   he got most tasks right himself makes the next wild one hit a little harder, and he sees it as a bigger number. A win
   with a lot of help leaves it as it is, one with no miss at all eases it a step (the best answers must not meet the hardest hits), and a lost battle puts it back, so the try again is kinder. The wild one's life, his own hits and what he keeps are the same: only right answers win, and nothing is taken away. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  var CALM = 2;           // wins before it grows
  var GROW = 7;           // ... and how many more until his whole team only just lasts the battle
  var OVER = 1.4;         // it goes on growing until this much past that
  var LASTS = 1.2;        // how much harder it must hit for a team as deep as one fighter to only just last
  var MOSTLY = 0.7;       // right with no help this often: a win he mostly made himself
  var MOST = Math.ceil(CALM + GROW * OVER);   // it grows no more past this, so more wins are not counted either
  // wins: battles he mostly won himself since the last one lost, less one for each with no miss
  // deep: his whole team's life, as a share of the life of the one that fights first (1 when it is alone, 3 for three alike).
  // A deep team can take more, so it grows more: a loss comes about as often for every team
  function of(wins, deep) {
    var end = Math.max(1, Math.min(3, +deep || 1) * LASTS);
    return 1 + (end - 1) * Math.min(OVER, Math.max(0, (wins | 0) - CALM) / GROW);
  }
  // team: the life of each one on his team, the fighter first
  function deep(team) { var all = (team || []).reduce(function (a, b) { return a + b; }, 0); return team && team[0] > 0 ? all / team[0] : 1; }
  // right, of: his own tasks right with no help in the battle, of how many
  // records: the battle's own list of tasks (battle.js). What the wild one worked, a super hit and heart do not count
  function good(r) { return !!r.firstTry || !!(r.ok && !r.helped); }   // right with no help; a question that comes again counts too
  function mine(records) {
    var own = (records || []).filter(function (r) { return r && !r.stretch && r.kind !== 'watch' && r.power !== 'hjerte'; });
    return { right: own.filter(good).length, of: own.length };
  }
  // He can only lose after a miss: while he answered every one of his own tasks in this battle right with no help (a question
  // that comes again counts too), the last one
  // on his team keeps 1 life, whatever hits it (the robot that is always right lost its tenth battle, 2026-12-28).
  function hit(damage, life, last, records) {
    var own = mine(records);
    return last && own.right === own.of ? Math.min(damage, Math.max(0, life - 1)) : damage;
  }
  function next(wins, won, right, of) {
    if (!won) return 0;
    var w = Math.max(0, Math.min(MOST, wins | 0));
    if (of > 0 && right === of) return Math.max(0, w - 1);   // no miss: it eases one step, and his next task is what gets harder
    return Math.min(MOST, w + (of > 0 && right / of >= MOSTLY ? 1 : 0));
  }
  var api = { CALM: CALM, GROW: GROW, MOSTLY: MOSTLY, of: of, deep: deep, next: next, mine: mine, hit: hit };
  G.Nerve = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
