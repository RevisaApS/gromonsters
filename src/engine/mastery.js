/* MASTERY: what a child has shown he can do, per skill, and when a class counts as passed.
   Pure logic, no screen and no storage. Runs in the browser (G.Engine.mastery) and in Node (module.exports). */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};

  var LAST = 5;           // answers kept per skill for the state below
  var DAYS = 2;           // right on the first try on this many different days, to count as proved
  var MIN = 3;            // ... with at least this many answers
  var REST = 14;          // days a question he solved stays away
  var PASS = 0.8;         // share of a class's skills that must be proved, with every must-have among them

  // The state of one skill. r: { last: [1, 0, ...] oldest first, days: number of days right, proved: proved before }
  //   'new'     no answer yet
  //   'hard'    two misses in his last five answers, or half of the few he has given
  //   'proved'  right on the first try on two different days, his latest answer right and at most one miss in the last five
  //   'close'   everything else: on his way
  function state(r) {
    r = r || {};
    var last = (Array.isArray(r.last) ? r.last : []).slice(-LAST), n = last.length, misses = 0;
    for (var i = 0; i < n; i++) if (!last[i]) misses++;
    if (!n) return r.proved ? 'proved' : r.days > 0 ? 'close' : 'new';
    if (misses >= 2 || misses * 2 >= n) return 'hard';
    if (last[n - 1] && (r.proved || (r.days >= DAYS && n >= MIN))) return 'proved';
    return 'close';
  }

  // A class is passed when every must-have is proved and at least PASS of all its skills are.
  // skills: [{ proved: bool, must: bool }]
  function klass(skills) {
    var n = (skills || []).length, proved = 0, must = 0, mustProved = 0;
    (skills || []).forEach(function (s) {
      if (s.proved) proved++;
      if (s.must) { must++; if (s.proved) mustProved++; }
    });
    return { of: n, proved: proved, need: Math.ceil(PASS * n), must: must, mustProved: mustProved, passed: n > 0 && proved >= Math.ceil(PASS * n) && mustProved === must };
  }

  // a short key for a question, so a save can remember many of them
  function key(id) {
    var a = 5381, b = 52711, s = String(id);
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; }
    return a.toString(36) + (b % 46656).toString(36);
  }

  var api = { LAST: LAST, DAYS: DAYS, MIN: MIN, REST: REST, PASS: PASS, state: state, klass: klass, key: key };
  G.Engine = G.Engine || {};
  G.Engine.mastery = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
