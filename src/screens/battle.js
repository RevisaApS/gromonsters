/* Battle screen: a thin wrapper around G.Battle.start. It applies the outcome, saves, then goes to camp to celebrate. SPEC.md 7, screen 7. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var ctl = null;
  // the class his maths is at now, which decides the cards he makes sums from (src/ask.js)
  // the class of the maths step he stands on, for the small games too
  G.mathsAt = function () { return mathsClass(); };
  // how far the numbers go at the step his maths has come to (school-levels.md): 10 in class 0 and early in class 1, 20 from the
  // first step with numbers to 20 (t45), 100 in class 2, 1000 from class 3. The small games pick their numbers by it
  G.numbersTo = function () {
    var at = mathsClass(); if (at !== 1) return at < 1 ? 10 : at < 3 ? 100 : 1000;
    try { var ids = G.Content.tal.steps.map(function (x) { return x.id; }), i = ids.indexOf(G.brain.summary().tal.stepId), at20 = ids.indexOf('t45'); return at20 >= 0 && i >= at20 ? 20 : 10; } catch (e) { return 10; }
  };
  function mathsClass() {
    try { var tal = G.brain.summary().tal, id = tal && tal.stepId, s = G.Content.tal.steps.filter(function (x) { return x.id === id; })[0]; if (s) return s.grade; } catch (e) { console.error('mathsClass', e); }
    return G.profile.grade | 0;
  }
  G.screens.battle = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var mode = params.mode || 'catch', wildId = params.wildId, regionId = params.regionId || (G.creatures[wildId] || {}).region || 'bay';
      if (!G.Battle || !G.Battle.start || !G.creatures[wildId]) { console.error('Battle missing'); G.go('camp'); return; }
      // the one gate every battle passes: after the daily limit, camp shows the kind stop
      if (mode !== 'intro' && G.limitReached()) { G.go('camp'); return; }
      var done = false, my = G.screenId, pr = G.profile, fighters = G.fighters(pr);
      // training with a friend is an even match: the friend fights at its own power or the fighter's, whichever is more,
      // so training never turns into free wins as the team grows
      var wk = G.wildKraft(wildId);
      if (mode === 'train' && fighters.length) wk = params.even ? fighters[0].kraft : Math.max(wk, fighters[0].kraft); // even: one from the map
      // slice 10: a wild one meets him near his fighter's power, and the meeting is noted so the map offers another next
      if (mode === 'catch') { wk = G.metKraft(wildId, pr); G.noteMet(wildId, pr); G.save(); }
      if (mode === 'train') { G.noteMet(wildId, pr); G.save(); } // the friends on the map take turns (G.mapWild)
      try {
        ctl = G.Battle.start(root, {
          wildId: wildId, partnerId: G.partnerId(), fighters: fighters, wildKraft: wk, comeback: mode === 'catch' && pr.lostTo === wildId, nerve: G.Nerve.of(pr.nerve, G.Nerve.deep(fighters.map(function (f) { return G.Battle.lifeOf(f.kraft); }))), regionId: regionId, mode: mode, streak: params.streak, wildFirst: params.wildFirst, friendFirst: params.friendFirst, line: mode === 'intro' ? 0 : G.lineLength(pr), lineTurns: G.isOn('lineTurns'), brain: G.brain, today: G.today(),
          // the steps of the ladder he has watched the wild one think through (play notes 4): the next watch is faster
          slips: G.isOn('slips') && (G.slips || true), finish: G.isOn('finish') && (G.finish || true), ask: G.isOn('ask') && !(G.askOff && G.settings.ask == null) /* a try link of something else (src/try.js) */ && (G.ask === 'always' || G.askReady(pr)) && (G.ask || true), askKind: G.askKind != null ? G.askKind : Math.min(3, mathsClass()), watched: pr.watched, onWatched: function () { G.save(); },
          // today's friend before this battle (play notes 4): the card after a win shows whether today's friend is still to come
          friendToday: G.friendToday(),
          // whether a win can make this one today's friend: not a visitor (G.visitorOf) or a legendary one before its last day, and as the camp's pick will be
          canBeFriend: mode === 'catch' && G.canJoin(wildId),
          onDone: function (o) {
            if (done || my !== G.screenId) return;
            done = true;
            if (G.Tree) G.Tree.after(regionId);   // what he proved here gets this region's kind of thing
            var cel = G.applyOutcome(o, { mode: mode, wildId: wildId });
            // a lost battle's "try again": the same wild one, at once (the first battle has nothing else on its card)
            if (o && o.again && o.result === 'slipped') G.go('battle', { wildId: wildId, regionId: regionId, mode: mode });
            // an intro left before the catch: back to the title; opening the player starts the intro again
            else if (mode === 'intro' && !G.profile.introDone) G.go('title');
            else G.go('camp', { celebrate: cel });
          }
        });
      } catch (e) { console.error('Battle.start failed', e); G.go('camp'); }
    },
    exit: function () {
      if (ctl && typeof ctl.destroy === 'function') { try { ctl.destroy(); } catch (e) { console.error(e); } }
      ctl = null;
    }
  };
})();
