/* "Tallinjen": the number line as a mini-game, for every class, open from day 1. The rules and the line: src/numdown.js.
   The first time a friend shows it. Then three rounds: pick a throw, tap the stone where the wild GroMonster lands, bring
   it down to 0. Four levels, kept by brain.js: two clean rounds in a row go one up, two wrong or a lost round one down.
   Each round gives Maths (tal) XP. Check: node test/numline-game.cjs. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 3;
  G.i18n.add({
    da: { 'numline.head': 'Tallinjen' },
    en: { 'numline.head': 'The number line' }
  });

  // Four levels (G.NumDown.RULES.SETS): 0 to 10 with small throws, 0 to 10, 0 to 20, and whole tens from 0 to 100.
  // The numbers are saved with the child, so they keep their meaning: a new, harder level goes last.
  var TIERS = G.NumDown ? G.NumDown.RULES.SETS : [];

  var WILDS = ['crabbi', 'elko', 'boblo', 'rimo', 'glodi', 'paddo', 'kobbi', 'lovi'];

  function anchorTier() {
    var reach = G.numbersTo ? G.numbersTo() : 10;
    var g = G.mathsAt ? G.mathsAt() : ((G.profile && G.profile.grade) | 0);
    if (reach >= 100 || g >= 2) return 3;
    if (reach >= 20) return 2;
    return g <= 0 ? 0 : 1;
  }

  function currentTier() {
    var anc = anchorTier();
    if (G.brain && G.brain.gameLevel) return G.brain.gameLevel('numline', { maxTier: TIERS.length - 1, anchor: anc });
    return anc;
  }

  function fightersList() {
    var ids = G.smallFriends ? G.smallFriends(3) : [(G.profile && G.profile.starter) || 'mosli', 'kobbi', 'elko'];
    return ids.slice(0, 3).map(function (baseId) {
      var id = G.formId ? G.formId(G.profile, baseId) : baseId;
      return { id: id, baseId: baseId };
    });
  }

  function pickWild(done) {
    var pool = WILDS.filter(function (id) { return G.creatures && G.creatures[id] && done.indexOf(id) < 0; });
    if (!pool.length) pool = WILDS.filter(function (id) { return G.creatures && G.creatures[id]; });
    return pool[Math.floor(Math.random() * pool.length)] || 'crabbi';
  }

  G.numlineGame = {
    tiers: TIERS,
    anchorTier: anchorTier,
    ready: function () { return !!G.NumDown; },
    state: function () { return S && S.line ? Object.assign({ round: S.done, tier: S.tier, over: !!S.over }, S.line.state()) : null; }
  };

  (G.smallGames = G.smallGames || []).push({
    id: 'numline', cls: 'gs-open is-numline', icon: '<i></i>', label: 'numline.head', ready: G.numlineGame.ready
  });

  function anim(el, frames, opts) {
    if (!el || !el.animate || G.isStill()) return;
    try { el.animate(frames, opts); } catch (e) { /* ignore */ }
  }

  async function playRound(v) {
    if (S !== v || v.dead) return;
    if (v.done >= ROUNDS) {
      v.over = true;
      if (v.log) v.log.end(true);
      if (v.line) { v.line.destroy(); v.line = null; }
      v.stage.remove();
      var b = v.back;
      G.playEnd(v.root, v.fighters.map(function (f) { return f.baseId; }).concat(v.met).slice(0, 5), function () {
        G.go('numline', { back: b, again: true });
      });
      return;
    }

    var wildId = pickWild(v.met);
    v.met.push(wildId);
    v.roundSlips = 0;
    v.roundHelped = false;

    // Update fighter and wild portraits on the mini-stage
    v.heroImg.src = G.creatureImg(v.fighters[0].id);
    v.wildImg.src = G.creatureImg(wildId);
    v.fi = 0;
    v.heartsHost.innerHTML = '';

    var waitResolve = null;
    var DEAD = new Error('numline-exit');
    function check() { if (S !== v || v.dead) throw DEAD; }
    function w(ms) { return G.wait(ms).then(function () { check(); }); }
    function waitInput() {
      return new Promise(function (res) {
        waitResolve = res;
        v.cancelWait = function () { waitResolve = null; res(null); };
      });
    }
    function input(a) {
      if (waitResolve) { var f = waitResolve; waitResolve = null; f(a); }
    }

    var kit = {
      R: v.stage, wildId: wildId, fighters: v.fighters, heartsIn: v.heartsHost, told: v.told,
      w: w, check: check, waitInput: waitInput, input: input,
      sfx: function (n) { G.sfx(n); },
      fx: function () { G.fxCall.apply(G, arguments); },
      calm: function () { return G.isStill(); },
      pluck: function (m) { try { if (G.audio && G.audio.pluck) G.audio.pluck(m); } catch (e) { /* quiet */ } },
      say: function (s) { G.say(s); },
      quiet: function (ms) { return Promise.resolve(G.voice && G.voice.idle ? G.voice.idle(ms) : null).then(check); },
      banner: function (s) {
        v.banner.textContent = s;
        v.banner.classList.add('is-on');
        setTimeout(function () { if (S === v) v.banner.classList.remove('is-on'); }, G.fast ? 40 : 1200);
      },
      // the friend on the card he picked runs in
      hero: function (i) {
        i = i % v.fighters.length;
        if (i === v.fi) return;
        v.fi = i;
        v.heroImg.src = G.creatureImg(v.fighters[i].id);
        anim(v.heroWrap, [{ transform: 'translateX(-40px) scale(.86)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: G.fast ? 20 : 220, easing: 'ease-out' });
      },
      strike: async function () {
        anim(v.heroWrap, [{ transform: 'none' }, { transform: 'translate(90px,-28px) scale(1.08)', offset: .45 }, { transform: 'none' }], { duration: G.fast ? 30 : 420, easing: 'ease-in-out' });
        await w(180);
        G.sfx('hit');
        anim(v.wildWrap, [{ transform: 'none' }, { transform: 'translateX(24px) rotate(6deg)', offset: .4 }, { transform: 'none' }], { duration: G.fast ? 30 : 340 });
        await w(220);
      },
      wildStrike: async function (hurt) {
        anim(v.wildWrap, [{ transform: 'none' }, { transform: 'translate(-80px,-20px) scale(1.06)', offset: .45 }, { transform: 'none' }], { duration: G.fast ? 30 : 420, easing: 'ease-in-out' });
        await w(240);
        G.sfx('hit');
        hurt();
        anim(v.heroWrap, [{ transform: 'none' }, { transform: 'translateX(-20px) rotate(-6deg)', offset: .4 }, { transform: 'none' }], { duration: G.fast ? 30 : 320 });
        await w(200);
      },
      record: function (ok, helped) {
        if (!ok) v.roundSlips++;
        if (helped) v.roundHelped = true;
      }
    };

    var shape = Math.max(0, Math.min(TIERS.length - 1, v.tier));
    v.line = G.NumDown.make(kit, shape, v.last);
    try {
      // the first time ever a friend shows it; seen to the end once, it is not shown again by itself
      if (!G.profile.lineShown) { await v.line.first(); check(); G.profile.lineShown = 1; G.save(); kit.told.goal = kit.told.land = true; }
      if (v.log) v.log.ask(); // the time of a round starts with the round, not with the showing
      var won = await v.line.play();
      check();
      v.line.destroy();
      v.line = null;
      var prevTier = v.tier;
      var cleanRound = won && v.roundSlips === 0 && !v.roundHelped;
      if (G.brain && G.brain.recordGame) {
        var res = G.brain.recordGame({
          game: 'numline', topic: 'tal', maxTier: TIERS.length - 1, anchor: anchorTier(),
          clean: cleanRound, slips: v.roundSlips, hinted: v.roundHelped, upAfter: 2,
          today: G.today()
        });
        v.tier = res.tierAfter;
        G.save();
      } else {
        if (cleanRound) v.tier = Math.min(TIERS.length - 1, v.tier + 1);
        else if (!won || v.roundSlips >= 2) v.tier = Math.max(0, v.tier - 1);
      }
      if (v.log) v.log.round({ grade: v.grade, step: prevTier, step_after: v.tier, slips: v.roundSlips, hinted: v.roundHelped });
      if (won) {
        v.stars.children[v.done].classList.add('on');
        v.done++;
      }
      await w(500);
      playRound(v);
    } catch (e) {
      if (e !== DEAD) console.error('numline-game', e);
    }
  }

  G.screens.numline = {
    enter: function (root, params) {
      if (!G.profile || !G.NumDown) { G.go('title'); return; }
      var back = (params && params.back) || 'camp';
      var g = Math.max(0, Math.min(3, G.profile.grade | 0)), t0 = currentTier();
      var v = S = {
        root: root, back: back, grade: g, tier: t0, done: 0, met: [], fighters: fightersList(),
        dead: false, line: null, cancelWait: null, last: {}, told: {}, fi: 0,
        log: G.miniLog ? G.miniLog('numline', { back: back, grade: g, step: t0, again: !!(params && params.again) }) : null
      };
      G.music('camp');
      root.appendChild(G.el('div', 'bg nlg-bg'));
      root.appendChild(G.el('div', 'gs-shade'));

      v.stage = G.el('div', 'nlg-stage'); root.appendChild(v.stage);
      v.heroWrap = G.el('div', 'nlg-hero'); v.heroImg = document.createElement('img'); v.heroImg.alt = ''; v.heroImg.draggable = false; v.heroWrap.appendChild(v.heroImg); v.stage.appendChild(v.heroWrap);
      v.wildWrap = G.el('div', 'nlg-wild'); v.wildImg = document.createElement('img'); v.wildImg.alt = ''; v.wildImg.draggable = false; v.wildWrap.appendChild(v.wildImg); v.stage.appendChild(v.wildWrap);
      v.heartsHost = G.el('div', 'nlg-hearts'); v.stage.appendChild(v.heartsHost);
      v.banner = G.el('div', 'nlg-banner title'); v.stage.appendChild(v.banner);

      v.stars = G.playStars(root, ROUNDS);
      G.homeButton(root, function () { G.go(back); });
      playRound(v);
    },
    exit: function () {
      if (!S) return;
      S.dead = true;
      if (S.log) S.log.end(false);
      if (S.cancelWait) S.cancelWait();
      if (S.line) { try { S.line.destroy(); } catch (e) { /* ignore */ } S.line = null; }
      if (G.voice && G.voice.stop) G.voice.stop();
      S = null;
    }
  };
})();
