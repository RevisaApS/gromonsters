/* The chest with three locks (2026-12-28). A number on the chest, six number cards, three locks: cards that together make
   the number open a lock, and every lock needs a new way. Many right answers, no clock, nothing to lose. Class 0: 5 to 8,
   with dots to count. Class 1: 10 to 20. Class 2: 50 and 100. Class 3: times. Opened, it gives a thing that hangs
   in the trophy tent (src/data/tree-things.js), always the next one he does not have. One chest a day; half done, it waits.
   Open it with G.go('chest'). G.Chest.ready() says if today's is still locked. It stands at the top of the cards page (levels.js) until today's is open. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null;
  G.i18n.add({
    da: { 'ch.head': 'Kisten med tre låse', 'ch.make': 'Lav {n} på tre måder.', 'ch.times': 'Find tre gangestykker, der giver {n}.', 'ch.used': 'Den måde har du allerede brugt.', 'ch.open': 'Kisten er åben!', 'ch.help': 'Hjælp', 'ch.lock': 'Lås {n}', 'ch.again': 'Hør igen' },
    en: { 'ch.head': 'The chest with three locks', 'ch.make': 'Make {n} in three ways.', 'ch.times': 'Find three times sums that make {n}.', 'ch.used': 'You have used that way.', 'ch.open': 'The chest is open!', 'ch.help': 'Help', 'ch.lock': 'Lock {n}', 'ch.again': 'Hear it again' }
  });
  // per class: the numbers a chest can have, and the cards it draws from
  var KINDS = [
    { op: '+', n: [5, 6, 7, 8], from: function (n) { return span(1, n - 1, 1); } },
    { op: '+', n: [10, 12, 15, 20], from: function (n) { return span(1, Math.min(n - 1, 15), 1); } },
    { op: '+', n: [50, 100], from: function (n) { return n === 50 ? span(5, 45, 5) : span(10, 90, 10).concat([25, 75, 15, 85]); } },
    { op: '×', n: [24, 30, 36, 40], from: function (n) { return span(2, n / 2, 1).filter(function (x) { return n % x === 0; }); } }
  ];
  function span(a, b, by) { var o = []; for (var i = a; i <= b; i += by) o.push(i); return o; }
  function total(op, a) { return a.reduce(function (x, y) { return op === '+' ? x + y : x * y; }, op === '+' ? 0 : 1); }
  function key(a) { return a.slice().sort(function (x, y) { return x - y; }).join(' '); }
  // every way two or more of the cards make n
  function waysOf(op, n, cards) {
    var out = {};
    for (var m = 1; m < 1 << cards.length; m++) {
      var a = cards.filter(function (c, i) { return m >> i & 1; });
      if (a.length > 1 && total(op, a) === n) out[key(a)] = 1;
    }
    return Object.keys(out);
  }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function make(cls, not) {
    var k = KINDS[Math.max(0, Math.min(3, cls | 0))], ns = k.n.filter(function (x) { return x !== not; }), n = ns[Math.floor(Math.random() * ns.length)], pool = k.from(n), best = null;
    for (var i = 0; i < 400; i++) {
      var cards = shuffle(k.op === '+' && pool.length < 7 ? pool.concat(pool) : pool).slice(0, 6), w = waysOf(k.op, n, cards);
      if (w.length >= 3 && w.length <= 8 && (!best || w.some(function (x) { return x.split(' ').length > 2; }))) { best = cards; if (w.length > 3) break; }
    }
    return best ? { n: n, op: k.op, cards: best, dots: (cls | 0) === 0, done: [] } : make(cls, null);
  }
  // the class of the maths step he stands on, so the chest follows him as he grows
  function classOf() {
    try {
      var id = G.brain.summary().tal.stepId, s = G.Content.tal.steps.filter(function (x) { return x.id === id; })[0];
      return Math.max(0, Math.min(3, s.grade | 0));
    } catch (e) { return G.profile ? G.profile.grade | 0 : 1; }
  }
  function mine() { var p = G.profile; if (!Array.isArray(p.treeThings)) p.treeThings = []; return p.treeThings; }
  function has(id) { return mine().some(function (x) { return x && x.id === id; }); }
  function today() {
    var p = G.profile, d = G.today(), c = p.chest;
    if (!c || c.day !== d || !Array.isArray(c.cards)) { p.chest = Object.assign({ day: d, open: false }, make(classOf(), c && c.n)); G.save(); }
    return p.chest;
  }
  G.Chest = { make: make, waysOf: waysOf, KINDS: KINDS, ready: function () { var c = G.profile && G.profile.chest; return !(c && c.day === G.today() && c.open); } };
  (G.smallGames = G.smallGames || []).push({ id: 'chest', cls: 'gs-open is-chest', icon: '<i></i>', label: 'ch.head', ready: function () { return G.Chest.ready(); } });

  var LOCK = '<svg viewBox="0 0 60 66" aria-hidden="true"><path class="bow" d="M15 32V20a15 15 0 0 1 30 0v12"/><rect x="7" y="30" width="46" height="33" rx="9"/><circle cx="30" cy="44" r="5"/><path class="hole" d="M30 46v8"/></svg>';
  var DOTS = { 1: [[1, 1]], 2: [[0, 1], [2, 1]], 3: [[0, 1], [1, 1], [2, 1]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [1, 0], [2, 0], [0, 2], [1, 2], [2, 2]], 7: [[0, 0], [1, 0], [2, 0], [1, 1], [0, 2], [1, 2], [2, 2]] };
  function dots(n) { return '<span class="ch-dots" aria-hidden="true">' + (DOTS[n] || []).map(function (d) { return '<i style="left:' + (18 + d[0] * 32) + '%;top:' + (18 + d[1] * 32) + '%"></i>'; }).join('') + '</span>'; }

  function sumHtml(a, op) { return a.map(function (v) { return '<b class="num">' + v + '</b>'; }).join('<i>' + op + '</i>'); }
  function drawLocks() {
    var c = S.c;
    S.rows.forEach(function (r, i) {
      var way = c.done[i], now = !way && i === c.done.length && !c.open;
      r.className = 'cs-row' + (way ? ' is-open' : now ? ' is-now' : '');
      var s = r.querySelector('.cs-sum'), len = way ? way.length : S.picked.length + 1; s.className = 'cs-sum' + (len > 4 ? ' is-tiny is-five' : len > 3 ? ' is-tiny' : len > 2 ? ' is-tight' : '');
      // an empty row shows what goes there: a card, the sign, a card
      s.innerHTML = way ? sumHtml(way, c.op) + '<i>=</i><b class="num is-n">' + c.n + '</b>' : now ? (S.picked.length ? sumHtml(S.picked.map(function (k) { return c.cards[k]; }), c.op) : '<em></em><i>' + c.op + '</i><em></em>') : '';
    });
    S.cards.forEach(function (b, i) { var on = S.picked.indexOf(i) >= 0; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); b.classList.remove('is-hint'); });
  }
  function tapCard(i) {
    if (!S || S.busy || S.c.open || S.c.done.length >= 3) return;
    var c = S.c, at = S.picked.indexOf(i);
    if (at >= 0) S.picked.splice(at, 1); else S.picked.push(i);
    drawLocks();
    var vals = S.picked.map(function (k) { return c.cards[k]; }), sum = total(c.op, vals);
    if (sum < c.n || vals.length < 2) { if (sum >= c.n) return tooMuch(sum); return; }
    if (sum > c.n) return tooMuch(sum);
    var old = c.done.map(key).indexOf(key(vals));
    if (old >= 0) return usedBefore(old);
    c.done.push(vals); S.picked = []; S.misses = 0;
    var lockSlips = S.lockSlips | 0, lockHinted = !!S.lockHinted;
    if (G.brain && G.brain.recordGame) {
      var cls = classOf();
      G.brain.recordGame({
        game: 'chest', topic: 'tal', maxTier: 3, anchor: cls,
        clean: !lockSlips && !lockHinted, slips: lockSlips, hinted: lockHinted, upAfter: 2,
        today: G.today()
      });
    }
    G.save();
    if (S.log) S.log.round({ grade: S.cls, step: S.cls, step_after: S.cls, slips: lockSlips, hinted: lockHinted });
    S.lockSlips = 0; S.lockHinted = false;
    S.busy = true; drawLocks();
    G.sfx('snap'); setTimeout(function () { G.sfx('right'); }, 160);
    if (S.pal) S.pal.hop();
    var my = S;
    G.wait(700).then(function () { if (S !== my) return; S.busy = false; if (c.done.length >= 3) openUp(); else drawLocks(); });
  }
  // over the number: the sum shows what it came to, and the cards go back. No word, no loss.
  function tooMuch(sum) {
    var my = S, row = S.rows[S.c.done.length];
    S.busy = true; S.misses++; S.lockSlips = (S.lockSlips | 0) + 1;
    row.querySelector('.cs-sum').innerHTML += '<i>=</i><b class="num is-over">' + sum + '</b>';
    row.classList.add('is-shake'); G.sfx('miss');
    G.wait(1100).then(function () { if (S !== my) return; S.busy = false; S.picked = []; drawLocks(); if (S.misses >= 3) hint(); });
  }
  function usedBefore(i) {
    var my = S; S.busy = true; S.lockSlips = (S.lockSlips | 0) + 1;
    S.rows[i].classList.add('is-again'); G.sfx('locked'); G.say(G.t('ch.used'));
    G.wait(1100).then(function () { if (S !== my) return; S.busy = false; S.picked = []; drawLocks(); });
  }
  // his GroMonster lights the next card of a way he has not used
  function hint() {
    if (!S || S.busy || S.c.open || S.c.done.length >= 3) return;
    S.lockHinted = true;
    var c = S.c, done = c.done.map(key), ways = waysOf(c.op, c.n, c.cards).filter(function (w) { return done.indexOf(w) < 0; }).sort(function (a, b) { return a.length - b.length; });
    var have = S.picked.map(function (k) { return c.cards[k]; });
    function rest(w) { var a = w.split(' ').map(Number); return have.every(function (v) { var i = a.indexOf(v); if (i < 0) return false; a.splice(i, 1); return true; }) ? a : null; }
    var left = ways.map(rest).filter(Boolean)[0];
    if (!left) { S.picked = []; have = []; left = ways[0] ? ways[0].split(' ').map(Number) : []; drawLocks(); }
    var i = c.cards.findIndex(function (v, k) { return v === left[left.length - 1] && S.picked.indexOf(k) < 0; });
    S.misses = 0;
    if (i >= 0) S.cards[i].classList.add('is-hint');
    if (S.pal) S.pal.hop(); G.sfx('ready');
  }
  function shelf(fresh) {
    S.shelf.innerHTML = '';
    G.TREE_THINGS.forEach(function (id) { var got = has(id), im = G.el('span', 'cs-thing' + (got ? ' is-got' : '') + (id === fresh ? ' is-fresh' : '')); im.style.setProperty('--pic', 'url(../assets/tree/' + id + '.webp)'); S.shelf.appendChild(im); });
  }
  function openUp(quiet) {
    var c = S.c, my = S, id = c.gave || null;
    if (!c.open) {
      id = G.TREE_THINGS.filter(function (x) { return !has(x); })[0] || null;
      if (id) mine().push({ id: id, from: 'chest', at: G.today() });
      c.open = true; c.gave = id; G.save();
      if (S.log) S.log.end(true);
    }
    S.root.classList.add('is-opening'); S.busy = true;
    if (!quiet) G.sfx('open');
    G.wait(quiet ? 0 : 700).then(function () {
      if (S !== my) return;
      S.root.classList.remove('is-opening'); S.root.classList.add('is-opened');
      if (id) { S.prize.src = 'assets/tree/' + id + '.webp'; S.prize.classList.add('is-out'); }
      shelf(quiet ? null : id);
      if (quiet) return;
      G.sfx('win'); G.fxCall('confetti', 1800); if (S.pal) S.pal.happy();
      G.say(G.t('ch.open'));
    });
  }

  G.screens.chest = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var c = today(), team = (G.profile.team || []).filter(Boolean), cls = classOf(), back = (params && params.back) || 'camp';
      var active = !c.open && c.done.length < 3;
      S = { root: root, c: c, cls: cls, picked: [], misses: 0, lockSlips: 0, lockHinted: false, busy: false, rows: [], cards: [], pal: null, log: active && G.miniLog ? G.miniLog('chest', { back: back, grade: cls, step: cls }) : null };
      root.classList.add('cs-screen');
      G.music('camp');
      root.appendChild(G.el('div', 'bg cs-bg'));
      var box = G.el('div', 'cs-chest', '<img class="cs-shut" alt="" src="assets/tree/chest-closed.webp"><img class="cs-ajar" alt="" src="assets/tree/chest-open.webp"><b class="cs-n num">' + c.n + '</b>');
      S.prize = G.el('img', 'cs-prize'); S.prize.alt = ''; box.appendChild(S.prize); root.appendChild(box);
      var locks = G.el('div', 'cs-locks');
      [0, 1, 2].forEach(function (i) { var r = G.el('div', 'cs-row', '<span class="cs-lock">' + LOCK + '</span><span class="cs-sum"></span>'); r.setAttribute('aria-label', G.t('ch.lock', { n: i + 1 })); locks.appendChild(r); S.rows.push(r); });
      root.appendChild(locks);
      var tray = G.el('div', 'cs-tray');
      c.cards.forEach(function (v, i) {
        var b = G.el('button', 'cs-card' + (c.dots ? ' has-dots' : ''), '<b class="num">' + v + '</b>' + (c.dots ? dots(v) : '')); b.type = 'button'; b.dataset.act = 'card-' + i;
        G.tap(b, function () { tapCard(i); }, 'pick'); tray.appendChild(b); S.cards.push(b);
      });
      root.appendChild(tray);
      S.shelf = G.el('div', 'cs-shelf'); root.appendChild(S.shelf);
      var pal = G.el('button', 'cs-pal'); pal.type = 'button'; pal.dataset.act = 'chest-help'; pal.setAttribute('aria-label', G.t('ch.help'));
      var host = G.el('div', 'cs-host'); pal.appendChild(host); pal.appendChild(G.el('span', 'cs-q h', '?'));
      G.tap(pal, hint, 'none'); root.appendChild(pal);
      try { S.pal = G.Creature.mount(host, G.formId(G.profile, team[0] || G.profile.starter), {}); } catch (e) { console.error(e); }
      G.homeButton(root, function () { G.go(params && params.back || 'camp'); });
      drawLocks();
      if (c.open || c.done.length >= 3) { openUp(c.open); return; }   // left just as the third lock opened: it opens now
      var ask = function (cut) { G.say(c.op === '+' ? G.t('ch.make', { n: c.n }) : G.t('ch.times', { n: c.n }), cut ? { cut: true } : undefined); };
      var sp = G.el('button', 'btn btn-round cs-speak', G.icon('speaker')); sp.type = 'button'; sp.dataset.act = 'chest-speak'; sp.setAttribute('aria-label', G.t('ch.again'));
      G.tap(sp, function () { ask(true); }, 'none'); root.appendChild(sp);
      ask();
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); if (S.pal && S.pal.destroy) S.pal.destroy(); } S = null; }
  };
})();
