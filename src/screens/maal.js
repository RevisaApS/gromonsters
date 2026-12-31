/* "Kort til lang": three to five GroMonsters, each with the length of its real animal on a sign. He taps them in order, the
   shortest first. Then they stand side by side in true size on a measuring tape, and a tap makes one call. Comparing and
   ordering numbers, and a feeling for centimetres and metres (school goal: "anslå og måle længde"). Class 0 stays under 20,
   class 1 under 100, class 2 has centimetres up to 1200, class 3 mixes "160 cm" with "1 m 60 cm".
   One he has not caught is a shadow. A wrong tap only shakes; after two the right one glows. No power.
   Lengths: src/data/sizes.js. Opened from the Gromodex. Check: node test/maal.cjs. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, last = [], CHILD = 125;
  G.i18n.add({ da: { 'maal.head': 'Start med den korteste.', 'maal.next': 'Videre' }, en: { 'maal.head': 'Start with the shortest.', 'maal.next': 'Next' } });
  // three steps for each class. n: how many, max: the highest number, gap: how far apart two numbers are at least.
  // unit: 'one' has whole metres or whole centimetres, 'cm' only centimetres, 'mix' both ways of writing in one row. over: how many are longer than a metre, at least
  var LADDER = [
    [{ n: 3, max: 20, gap: 3, unit: 'one' }, { n: 3, max: 20, gap: 1, unit: 'one' }, { n: 4, max: 20, gap: 1, unit: 'one' }],
    [{ n: 3, max: 100, gap: 5, unit: 'one' }, { n: 4, max: 100, gap: 5, unit: 'one' }, { n: 5, max: 100, gap: 3, unit: 'one' }],
    [{ n: 4, max: 300, gap: 10, unit: 'cm', over: 1 }, { n: 4, max: 1200, gap: 10, unit: 'cm', over: 2 }, { n: 5, max: 1200, gap: 5, unit: 'cm', over: 3 }],
    [{ n: 4, max: 1200, gap: 10, unit: 'mix', over: 3 }, { n: 5, max: 1200, gap: 10, unit: 'mix', over: 3 }, { n: 5, max: 1200, gap: 5, unit: 'mix', over: 4 }]
  ];
  var LINEAR = [].concat.apply([], LADDER);
  function anchorTier() {
    var g = G.mathsAt ? Math.max(0, Math.min(3, G.mathsAt() | 0)) : Math.max(0, Math.min(3, (G.profile && G.profile.grade) | 0));
    return g * 3;
  }
  function maxTier() { return Math.min(LINEAR.length - 1, anchorTier() + 3); }
  function currentTier() {
    var anc = anchorTier();
    return G.brain && G.brain.gameLevel ? G.brain.gameLevel('maal', { maxTier: maxTier(), anchor: anc }) : anc;
  }
  var SPREAD = 12;   // the longest is at most so many times the shortest, or the small one is a dot on the tape
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function all() { return G.DEX_ORDER.filter(function (id) { return G.sizes && G.sizes[id]; }); }
  function friend(id) { return G.isCaught(id); }
  function write(cm, how) {
    if (how === 'm') return cm / 100 + ' m';
    if (how === 'split' && cm > 100 && cm % 100) return Math.floor(cm / 100) + ' m ' + cm % 100 + ' cm';
    if (how === 'split' && cm >= 100 && !(cm % 100)) return cm / 100 + ' m';
    return cm + ' cm';
  }
  // one row: [{id, cm, text}], in the order they are shown; not one of skip when it can be helped
  function make(st, skip) {
    var best = null, score = -1;
    for (var t = 0; t < 80; t++) {
      var m = st.unit === 'one' && Math.random() < 0.5, u = m ? 100 : 1, gap = m ? 1 : st.gap, got = []; // few animals are a whole number of metres, so those may lie close
      var from = mix(all().filter(function (id) { var c = G.sizes[id].cm; return m ? c >= 100 && c % 100 === 0 && c / 100 <= st.max : c <= st.max; }));
      from.sort(function (a, b) { return friend(b) - friend(a) || (skip.indexOf(a) >= 0) - (skip.indexOf(b) >= 0); });
      if (t % 2) from = mix(from);
      from.forEach(function (id) {
        var c = G.sizes[id].cm; if (got.length >= st.n) return;
        if (got.every(function (g) { return Math.abs(g.cm - c) / u >= gap && Math.max(g.cm, c) / Math.min(g.cm, c) <= SPREAD; })) got.push({ id: id, cm: c, how: m ? 'm' : 'cm' });
      });
      if (got.length < st.n || got.filter(function (g) { return g.cm >= 100; }).length < (st.over || 0)) continue;
      var s = got.reduce(function (n, g) { return n + (friend(g.id) ? 2 : 0) + (skip.indexOf(g.id) < 0 ? 3 : 0); }, 0) + Math.random() * 3;
      if (s > score) { score = s; best = got; }
    }
    if (!best) return null;
    if (st.unit === 'mix') {
      // both ways of writing in the row, so he has to turn one into the other
      var long = mix(best.filter(function (g) { return g.cm >= 100; })); long.forEach(function (g, i) { g.how = i % 2 ? 'cm' : 'split'; });
    }
    best.forEach(function (g) { g.text = write(g.cm, g.how); });
    var shown = mix(best); // never already in order
    for (var k = 0; k < 9 && shown.every(function (g, i) { return !i || shown[i - 1].cm < g.cm; }); k++) shown = mix(best);
    return shown;
  }
  G.maal = { make: make, ladder: LADDER, write: write, ready: function () { return all().length >= 5; } };
  (G.smallGames = G.smallGames || []).push({ id: 'maal', cls: 'gs-open is-third', icon: G.icon('ruler'), label: 'maal.head', ready: G.maal.ready });

  function pic(id) { return G.picture(id, friend(id) ? '' : 'shadow', true); }
  function ask() {
    if (S.done.length >= ROUNDS) { last = S.seen.slice(); var b = S.back; if (S.log) S.log.end(true); S.box.remove(); G.playEnd(S.root, S.done, function () { G.go('maal', { back: b, again: true }); }); return; }
    var q = S.q = make(LINEAR[S.tier], S.seen.concat(last)); if (!q) { G.go(S.back); return; }
    if (S.log) S.log.ask();
    S.order = q.slice().sort(function (a, b) { return a.cm - b.cm; }); S.pos = 0; S.slip = 0; S.miss = 0; S.hinted = false; S.busy = false;
    S.box.innerHTML = ''; S.box.className = 'ml-box n' + q.length;
    var row = S.row = G.el('div', 'ml-row'); S.box.appendChild(row);
    q.forEach(function (g, i) {
      var b = G.el('button', 'ml-card pop-in ' + G.tierClass(g.id)); b.type = 'button'; b.style.animationDelay = i * 0.07 + 's'; b.dataset.act = 'maal-' + g.id; b.setAttribute('aria-label', g.text);
      b.appendChild(pic(g.id)); b.appendChild(G.el('span', 'ml-size' + (g.text.length > 6 ? ' is-long' : ''), g.text)); g.el = b;
      G.tap(b, function () { pick(g); }, 'none'); row.appendChild(b);
    });
    if (!S.done.length) head();
  }
  function head() { G.say(G.t('maal.head'), { cut: true }); }
  function pick(g) {
    if (S.busy || g.el.classList.contains('is-set')) return;
    var want = S.order[S.pos]; g.el.style.animationDelay = ''; g.el.classList.remove('pop-in', 'is-no'); void g.el.offsetWidth;
    if (g !== want) { S.slip++; S.miss++; g.el.classList.add('is-no'); G.sfx('miss'); if (S.miss > 1) { S.hinted = true; want.el.classList.add('is-hint'); } return; }
    S.miss = 0; S.pos++; g.el.classList.remove('is-hint'); g.el.classList.add('is-set'); g.el.appendChild(G.el('b', 'ml-no', String(S.pos)));
    if (S.pos < S.order.length) { G.sfx('pick'); return; }
    S.busy = true; G.sfx('right');
    var prevTier = S.tier, clean = S.slip === 0 && !S.hinted, hi = maxTier();
    if (G.brain && G.brain.recordGame) {
      var res = G.brain.recordGame({
        game: 'maal', topic: 'tal', maxTier: hi, anchor: anchorTier(),
        clean: clean, slips: S.slip, hinted: S.hinted, upAfter: 2,
        today: G.today()
      });
      S.tier = res.tierAfter;
      G.save();
    } else {
      if (clean) S.tier = Math.min(hi, S.tier + 1); else if (S.slip > 2 || S.hinted) S.tier = Math.max(0, S.tier - 1);
    }
    if (S.log) S.log.round({ grade: S.grade, step: prevTier, step_after: S.tier, slips: S.slip, hinted: S.hinted });
    var mine = S.order.filter(function (x) { return friend(x.id) && S.done.indexOf(x.id) < 0; });
    S.done.push(mine.length ? mine[mine.length - 1].id : G.profile.starter); S.order.forEach(function (x) { S.seen.push(x.id); });
    S.stars.children[S.done.length - 1].classList.add('on');
    var my = S; S.timer = setTimeout(function () { if (S === my) show(); }, G.fast ? 60 : 900);
  }
  // side by side in true size: one scale for all, each on its own piece of the tape. With big animals a child stands along.
  function show() {
    var q = S.order, top = q[q.length - 1].cm, kid = top >= 100, how = S.grade < 3 ? 'cm' : 'split', W = 1070, H = 430, gap = q.length > 4 ? 14 : 22, kidW = how === 'split' ? 146 : 132, high = kid ? CHILD : 0;
    q.forEach(function (g) {
      var b = G.sizes[g.id].box, w = b[2] - b[0], h = b[3] - b[1], big = Math.max(w, h); g.h = g.cm * h / big; high = Math.max(high, g.h);
    });
    // the scale: as big as the screen allows, with room for every sign
    function sign(g) { return g.text.length > 6 ? 146 : 30 + g.text.length * 17; }
    function wide(k) { return q.reduce(function (n, g) { return n + gap + Math.max(g.cm * k, sign(g)); }, kid ? gap + Math.max(CHILD * 0.5 * k, kidW) : 0); }
    var k = H / high; for (var c2 = 0; c2 < 150 && wide(k) > W; c2++) k *= 0.98;   // five long signs and the child: 960 of the 1070, so there is always room to spare
    var unit = top <= 20 ? 1 : top <= 120 ? 10 : 100;
    S.box.innerHTML = ''; S.box.className = 'ml-box is-line';
    var line = G.el('div', 'ml-line'); line.style.gap = gap + 'px'; S.box.appendChild(line);
    if (kid) {
      var c = G.el('span', 'ml-kid', '<i></i>'); c.style.width = Math.max(CHILD * 0.5 * k, kidW) + 'px'; c.style.height = CHILD * k + 'px';
      c.appendChild(G.el('span', 'ml-size' + (how === 'split' ? ' is-long' : ''), write(CHILD, how))); line.appendChild(c);
    }
    // what one step of the tape is
    var key = G.el('div', 'ml-key', '<i></i><b>' + (unit === 100 ? '1 m' : unit + ' cm') + '</b>'); key.firstChild.style.width = Math.max(3, unit * k) + 'px'; S.box.appendChild(key);
    q.forEach(function (g, i) {
      var z = G.sizes[g.id].box, big = Math.max(z[2] - z[0], z[3] - z[1]), px = g.cm * k, img = px / (big / 1000), b = G.el('button', 'ml-fig'); b.type = 'button';
      b.style.width = Math.max(px, sign(g)) + 'px'; b.style.height = Math.max(g.h * k, 44) + 'px'; b.dataset.act = 'maal-see-' + g.id; b.setAttribute('aria-label', g.text); b.style.animationDelay = i * 0.12 + 's';
      var p = pic(g.id); p.style.width = p.style.height = img + 'px'; p.style.left = 'calc(50% - ' + img * (z[0] + z[2]) / 2000 + 'px)'; p.style.bottom = -img * (1000 - z[3]) / 1000 + 'px'; b.appendChild(p);
      var t = G.el('i', 'ml-tape'); t.style.width = px + 'px'; t.style.backgroundSize = Math.max(3, unit * k) + 'px 100%'; b.appendChild(t);
      b.appendChild(G.el('span', 'ml-size' + (g.text.length > 6 ? ' is-long' : ''), g.text));
      G.tap(b, function () { if (G.cry) G.cry(g.id); b.classList.remove('is-hop'); void b.offsetWidth; b.classList.add('is-hop'); }, 'none'); line.appendChild(b);
    });
    // on to the next one when he has had time to see them all in true size: a fast tap would skip the best part
    var n = G.el('button', 'ml-next pop-in', G.icon('play')); n.type = 'button'; n.dataset.act = 'maal-next'; n.setAttribute('aria-label', G.t('maal.next')); G.tap(n, ask);
    var my = S; S.timer = setTimeout(function () { if (S === my && line.isConnected) S.box.appendChild(n); }, G.fast ? 10 : 1300 + q.length * 200);
    if (G.cry) G.cry(q[q.length - 1].id);
  }
  G.screens.maal = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'dex';
      if (!G.maal.ready()) { G.go(back); return; }
      var g = Math.max(0, Math.min(3, G.profile.grade | 0)), t0 = currentTier();
      S = { root: root, back: back, grade: g, tier: t0, done: [], seen: [], log: G.miniLog ? G.miniLog('maal', { back: back, grade: g, step: t0, again: !!(params && params.again) }) : null };
      G.music('camp');
      root.appendChild(G.el('div', 'bg vp-bg'));
      S.box = G.el('div', 'ml-box'); root.appendChild(S.box);
      S.stars = G.playStars(root, ROUNDS);
      // short to long, shown: he can do without the sound, and a tap says it again
      var hd = G.el('button', 'ml-head', '<i></i><i></i><i></i><i></i>' + G.icon('speaker')); hd.type = 'button'; hd.dataset.act = 'maal-say'; hd.setAttribute('aria-label', G.t('maal.head')); G.tap(hd, head, 'none'); root.appendChild(hd);
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); clearTimeout(S.timer); } S = null; }
  };
})();
