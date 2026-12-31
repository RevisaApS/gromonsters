/* Shared helpers for the small games (extracted from screens/guess.js): registration, round play buttons,
   progress stars, friend fallback for Day-1 players, and the shared end-of-game celebration (G.playEnd).
   camp-home.js wraps G.playEnd to count completed rounds for camp chests and tent trophies. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'play.again': 'Igen', 'xp.lv': 'Lv. {n}', 'xp.level': 'level {n}' },
    en: { 'play.again': 'Again', 'xp.lv': 'Lv. {n}', 'xp.level': 'level {n}' }
  });

  G.smallGames = G.smallGames || [];

  // The small games that can be opened from anywhere: G.smallButton('vippe', 'camp') is the button of one, ready to place,
  // or null when it is not ready right now (e.g. today's chest is already open); its home button leads back to `back`.
  G.smallButton = function (id, back, can) {
    var g = G.smallGames.filter(function (x) { return x.id === id; })[0];
    if (!g || !g.ready()) return null;
    var b = G.el('button', g.cls, g.icon);
    b.type = 'button';
    b.dataset.act = 'play-' + id;
    b.setAttribute('aria-label', G.t(g.label));
    G.tap(b, function () { if (!can || can()) G.go(id, { back: back }); }, 'open');
    return b;
  };

  // Friendly fallback GroMonsters so a Day-1 child (with only a starter) still gets lively companions in every mini-game.
  var FALLBACK_FRIENDS = ['mosli', 'kobbi', 'elko', 'rimo', 'crabbi', 'lovi', 'paddo'];
  G.smallFriends = function (count) {
    var n = count || 5, out = [], p = G.profile;
    function add(id) {
      if (id && G.creatures && G.creatures[id] && out.indexOf(id) < 0) out.push(id);
    }
    if (p) {
      (p.team || []).forEach(add);
      add(p.starter);
      (G.DEX_ORDER || []).forEach(function (id) { if (out.length < n && G.isCaught(id)) add(id); });
    }
    FALLBACK_FRIENDS.forEach(function (id) { if (out.length < n) add(id); });
    return out.slice(0, n);
  };

  // A subject's sign, name, level and bar: on the cards of his level page (screens/levels.js) and at the end of a small game.
  // lv: { level, into, need, pct } (engine/category-xp.js)
  G.xpBar = function (topic, lv) {
    var p = G.powers[topic], name = G.tx(p.name), e = G.el('div', 'xp-bar pow-' + topic);
    e.setAttribute('role', 'img');
    e.innerHTML = '<span class="xp-sign">' + p.icon + '</span><div class="xp-main"><div class="xp-top"><span class="xp-name h">' + name + '</span><span class="xp-lv num"></span><span class="xp-num num"></span></div><div class="xp-track"><i></i></div></div>';
    e.set = function (v) {
      e.setAttribute('aria-label', name + ', ' + G.t('xp.level', { n: v.level }) + ', ' + v.into + ' / ' + v.need);
      e.querySelector('.xp-lv').textContent = G.t('xp.lv', { n: v.level });
      e.querySelector('.xp-num').textContent = v.into + ' / ' + v.need;
      e.querySelector('.xp-track i').style.transform = 'scaleX(' + Math.max(0, Math.min(1, v.pct)) + ')';
    };
    e.set(lv);
    return e;
  };
  // What this game gave, one bar for its subject: it fills from where it stood, and past a new level it starts again
  function xpCards(root) {
    var got = G.brain && G.brain.xpGained ? G.brain.xpGained() : [];
    if (!got.length) return;
    var g = got.sort(function (a, b) { return b.added - a.added; })[0];
    var card = G.el('div', 'xp-got panel pop-in pow-' + g.topic), bar = G.xpBar(g.topic, g.before), up = g.after.level > g.before.level;
    card.appendChild(bar); card.appendChild(G.el('span', 'xp-plus num', '+' + g.added + ' XP'));
    root.classList.add('has-xp'); root.appendChild(card);
    if (G.isStill()) { bar.classList.add('is-jump'); bar.set(g.after); if (up) G.sfx('spark'); return; }
    var steps = [function () {
      if (!up) { bar.set(g.after); return 0; }
      bar.querySelector('.xp-track i').style.transform = 'scaleX(1)'; return 750;
    }, function () {
      if (!up) return 0;
      bar.classList.add('is-jump'); bar.set(Object.assign({}, g.after, { pct: 0 })); void bar.offsetWidth;
      bar.classList.remove('is-jump'); bar.classList.add('is-up'); G.sfx('spark'); return 60;
    }, function () { if (up) bar.set(g.after); return 0; }];
    (function run(i, ms) { if (i < steps.length) setTimeout(function () { if (card.isConnected) run(i + 1, steps[i]()); }, G.fast ? 0 : ms); })(0, 650);
  }

  // The end of a small game: the friends he played with hop and can be tapped, the stars stay, and one button for again.
  G.playEnd = function (root, ids, again) {
    root.classList.add('gs-done');
    var list = Array.isArray(ids) && ids.length ? ids : G.smallFriends(5);
    var row = G.el('div', 'gs-row');
    list.forEach(function (id, i) {
      var form = G.formId(G.profile, id), c = G.creatures[form] || G.creatures[id];
      if (!c) return;
      var w = G.el('button', 'gs-hop');
      w.type = 'button';
      w.dataset.act = 'play-friend-' + id;
      w.style.animationDelay = i * 0.12 + 's';
      w.setAttribute('aria-label', c.name);
      w.appendChild(G.picture(form));
      w.appendChild(G.el('span', 'gs-name', c.name));
      row.appendChild(w);
      // a tap: its name comes up and is said, and then its cry. One at a time
      G.tap(w, function () {
        [].forEach.call(row.children, function (x) { x.classList.remove('is-up'); });
        void w.offsetWidth;
        w.classList.add('is-up');
        G.say(c.name + '.', { cut: true });
        clearTimeout(row._cry);
        row._cry = setTimeout(function () { if (row.isConnected) G.cry(form); }, G.fast ? 10 : 850);
      }, 'none');
    });
    root.appendChild(row);
    xpCards(root);
    var b = G.el('button', 'gs-open gs-again', G.icon('again'));
    b.type = 'button';
    b.dataset.act = 'play-again';
    b.setAttribute('aria-label', G.t('play.again'));
    G.tap(b, again);
    root.appendChild(b);
    G.sfx('win');
  };

  G.playStars = function (root, n) {
    var s = G.el('div', 'gs-stars');
    for (var i = 0; i < n; i++) s.appendChild(G.el('i', '', G.icon('star')));
    root.appendChild(s);
    return s;
  };
})();
