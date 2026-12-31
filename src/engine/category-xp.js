/* CATEGORY-XP: transparent per-category experience/mastery (Tal, Ord, Mønstre, Trivsel) and unified persistent
   adaptive difficulty for mini-games, anchored to brain.js.
   Pure logic, no DOM and no storage. Runs in the browser (G.Engine.catXp) and in Node (module.exports).
   Rules (PRODUCT.md Principle 4): XP never decreases; mistakes are safe and still earn effort XP while difficulty
   adapts gently around ~80% success. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};

  var CATS = ['tal', 'ord', 'logik', 'hjerte'];
  var XP_CLEAN = 10;    // first-try / clean round without slips or hints
  var XP_EFFORT = 5;    // completed after a retry or hint (effort always counts)
  var BASE_NEED = 30;   // XP from Level 1 to Level 2
  var STEP_NEED = 15;   // additional XP needed per subsequent level
  var MAX_NEED = 150;   // cap per-level requirement so higher levels stay rewarding

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function needFor(level) {
    var lv = Math.max(1, level | 0);
    return Math.min(MAX_NEED, BASE_NEED + (lv - 1) * STEP_NEED);
  }

  function levelOf(xp) {
    var total = Math.max(0, Math.floor(Number(xp) || 0));
    var lv = 1, rem = total, need = needFor(lv);
    while (rem >= need) {
      rem -= need;
      lv++;
      need = needFor(lv);
    }
    return { xp: total, level: lv, into: rem, need: need, pct: need > 0 ? rem / need : 1 };
  }

  // Deterministically backfill per-category XP for existing saves so children keep all progress already earned.
  function seedFromState(st) {
    var out = { tal: 0, ord: 0, logik: 0, hjerte: 0 };
    if (!st || typeof st !== 'object') return out;
    ['tal', 'ord', 'logik'].forEach(function (c) {
      var P = st.p && st.p[c];
      if (!P) return;
      var a = Math.max(0, P.a | 0);
      var pr = Array.isArray(P.pr) ? P.pr.length : 0;
      out[c] = a * 6 + pr * 15;
    });
    if (st.hj && st.hj.m > 0) out.hjerte = (st.hj.m | 0) * XP_CLEAN;
    return out;
  }

  function ensure(st) {
    if (!st || typeof st !== 'object') return;
    if (!st.cxp || typeof st.cxp !== 'object' || Array.isArray(st.cxp)) {
      st.cxp = seedFromState(st);
    } else {
      CATS.forEach(function (c) {
        st.cxp[c] = Math.max(0, Math.floor(Number(st.cxp[c]) || 0));
      });
    }
    if (!st.mg || typeof st.mg !== 'object' || Array.isArray(st.mg)) st.mg = {};
  }

  function award(st, topic, clean) {
    ensure(st);
    if (CATS.indexOf(topic) < 0) return null;
    var before = levelOf(st.cxp[topic]);
    var added = clean ? XP_CLEAN : XP_EFFORT;
    st.cxp[topic] = before.xp + added;
    var after = levelOf(st.cxp[topic]);
    return { topic: topic, added: added, before: before, after: after, leveledUp: after.level > before.level };
  }

  // Read (and sync against brain anchor) the child's persisted adaptive tier for a mini-game.
  // If brain's own level climbs past the previous anchor, the mini-game tier rises with it; if the anchor dips,
  // only the game's ceiling clamp (maxTier) applies, while struggled rounds step the tier down gently.
  function syncGame(st, game, maxTier, anchor) {
    ensure(st);
    var hi = Math.max(0, maxTier | 0);
    var anc = clamp(anchor | 0, 0, hi);
    var e = st.mg[game];
    if (!e || typeof e !== 'object') {
      e = st.mg[game] = { tier: anc, anchor: anc, cleanRun: 0, missRun: 0, rounds: 0 };
      return e;
    }
    e.tier = clamp(e.tier | 0, 0, hi);
    var prevAnc = e.anchor != null ? clamp(e.anchor | 0, 0, hi) : anc;
    if (anc > prevAnc) e.tier = Math.max(e.tier, anc);
    e.anchor = anc;
    return e;
  }

  function getTier(st, game, maxTier, anchor) {
    return syncGame(st, game, maxTier, anchor).tier;
  }

  function stepGame(st, game, opts) {
    opts = opts || {};
    var hi = Math.max(0, opts.maxTier | 0);
    var e = syncGame(st, game, hi, opts.anchor);
    var tierBefore = e.tier;
    var clean = !!opts.clean;
    var slips = Math.max(0, opts.slips | 0);
    var hinted = !!opts.hinted;
    var upAfter = Math.max(1, opts.upAfter | 0);
    var loBound = opts.floorTier != null ? clamp(opts.floorTier | 0, 0, hi) : 0;
    var hiBound = opts.capTier != null ? clamp(opts.capTier | 0, loBound, hi) : hi;
    e.rounds = (e.rounds | 0) + 1;

    if (clean && !hinted && slips === 0) {
      e.cleanRun = (e.cleanRun | 0) + 1;
      e.missRun = 0;
      if (e.cleanRun >= upAfter && e.tier < hiBound) {
        e.tier++;
        e.cleanRun = 0;
      }
    } else if (hinted || slips >= 2) {
      e.cleanRun = 0;
      e.missRun = (e.missRun | 0) + 1;
      if (e.tier > loBound) {
        e.tier--;
        e.missRun = 0;
      }
    } else {
      // One minor slip holds the current tier steady (no punishment for a single slip)
      e.cleanRun = 0;
    }
    return { tierBefore: tierBefore, tierAfter: e.tier, rounds: e.rounds };
  }

  function snapshot(st) {
    ensure(st);
    var out = {};
    CATS.forEach(function (c) {
      out[c] = Object.assign({ id: c }, levelOf(st.cxp[c]));
    });
    return out;
  }

  var api = {
    CATS: CATS,
    XP_CLEAN: XP_CLEAN,
    XP_EFFORT: XP_EFFORT,
    needFor: needFor,
    levelOf: levelOf,
    seedFromState: seedFromState,
    ensure: ensure,
    award: award,
    getTier: getTier,
    stepGame: stepGame,
    snapshot: snapshot
  };
  G.Engine = G.Engine || {};
  G.Engine.catXp = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
