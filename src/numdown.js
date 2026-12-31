/* The number line in the mini-game "Tallinjen" (Steve, 2026-12-31). The wild one stands on a number and is home on 0.
   He picks a throw, then taps the stone where the wild one lands. Right is always safe. Wrong: the right landing is shown,
   the wild one climbs one counted step and takes one heart of three. Every throw fits (never past 0), new numbers come each
   round, and the first time a friend shows it. 0 to 100 is whole tens all the way. The line inside battles is another
   thing with its own rules: src/numline.js. Rules here: test/numdown.mjs. The game: src/screens/numline-game.js. */
(function (root) {
  'use strict';
  var G = root.G = root.G || {};

  /* ---- the rules, without a screen ---- */
  // unit: the size of one hop. vals: the throws that can come up. start: low enough that two climbs (up) still fit under the top
  var HEARTS = 3, SETS = [
    { n: 10, unit: 1, vals: [1, 2, 3, 4], start: [5, 6, 7], up: 1 },
    { n: 10, unit: 1, vals: [1, 2, 3, 4, 5], start: [6, 7, 8], up: 1 },
    { n: 20, unit: 1, vals: [2, 3, 4, 5, 6, 7, 8, 9], start: [12, 13, 14, 15, 16], up: 1 },
    { n: 100, unit: 10, vals: [10, 20, 30, 40, 50], start: [60, 70, 80], up: 10 }
  ];
  function mix(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // can he come to exactly 0 from here with these throws, in one or two?
  function home(x, c) { return c.indexOf(x) >= 0 || c.some(function (a, i) { return c.some(function (b, k) { return k !== i && a + b === x; }); }); }
  // the throws that fit: never past 0, and never down to a number too small for any throw
  function fits(set, x) { var low = Math.min.apply(null, set.vals); return set.vals.filter(function (v) { return x - v === 0 || x - v >= low; }); }
  // the furthest two different throws can bring it
  function reach(set) { var v = set.vals; return v[v.length - 1] + v[v.length - 2]; }
  // up to three different throws. keep: the ones on the table, null where a new one is wanted; old: the one just used.
  // Close to 0 there is always a way home.
  function deal(set, x, keep, old, rnd) {
    rnd = rnd || Math.random;
    var ok = fits(set, x), want = Math.min(3, ok.length), near = x <= reach(set), best = null;
    for (var t = 0; t < 200; t++) {
      var k = (keep || [null, null, null]).map(function (v) { return v != null && ok.indexOf(v) >= 0 && t < 100 ? v : null; });
      var rest = mix(ok.filter(function (v) { return k.indexOf(v) < 0 && (t > 60 || v !== old); }), rnd);
      var c = k.map(function (v) { return v != null ? v : rest.shift(); }).filter(function (v) { return v != null; }).slice(0, want);
      while (c.length < want && rest.length) c.push(rest.shift());
      if (c.length === want) { best = c; if (!near || want < 2 || home(x, c)) return c; }
    }
    return best || ok.slice(0, 3);
  }
  var RULES = { SETS: SETS, HEARTS: HEARTS, deal: deal, home: home, fits: fits, reach: reach };

  var SAY = { goal: 'Få GroMonsteret ned på 0.', land: 'Hvor lander den?', win: 'Præcis!' };
  function sumLine(a, b) { return a + ' minus ' + b + ' er ' + (a - b) + '.'; }
  // every sentence the game can say, for the recordings (tools/voice-lines.mjs)
  function lines() {
    var out = [SAY.goal, SAY.land, SAY.win];
    SETS.forEach(function (s) {
      var top = Math.max.apply(null, s.start) + (HEARTS - 1) * s.up;
      for (var x = s.unit; x <= top; x += s.unit) fits(s, x).forEach(function (v) { var l = sumLine(x, v); if (out.indexOf(l) < 0) out.push(l); });
    });
    return out;
  }

  var HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28C6 20.500 2 15.500 2 9.600 2 5.200 5.300 2 9.300 2c2.800 0 5.300 1.500 6.700 4 1.400-2.500 3.900-4 6.700-4C26.700 2 30 5.200 30 9.600 30 15.500 26 20.500 16 28z" fill="#ff6b7d" stroke="#7a1f3a" stroke-width="2.200"/></svg>';
  var HOP = '<svg viewBox="0 0 18 14" aria-hidden="true"><path d="M2 12Q9 -4 16 12" fill="none" stroke="#c97f12" stroke-width="3.400" stroke-linecap="round"/></svg>';
  var HAND = '<svg viewBox="-45 -8 105 142" width="105" height="142" aria-hidden="true"><path d="M0 0c7 0 11 5 11 11v30l4-1c8-2 13 1 15 6l3-1c7-1 12 2 13 8 8-1 14 4 14 12v18c0 22-14 36-35 36-18 0-27-8-36-22L-36 68c-5-8 3-17 12-12l13 10V11C-11 5-7 0 0 0z" fill="#fff" stroke="#16264d" stroke-width="5" stroke-linejoin="round"/></svg>';
  var L = 84, W = 1112, Y = 604, IMG = 'assets/numline/'; // the line on the 1280 x 800 stage: where 0 stands, its length, the stones' middle

  /* ---- on the stage. k: what screens/numline-game.js lends it. tier: which set. avoid: the starts used in this visit, and the last throws ---- */
  function make(k, tier, avoid) {
    var set = SETS[tier], el = G.el, open = null;
    var st = { on: true, phase: 'start', x: 0, hearts: HEARTS, cards: [], pick: -1, first: false, missed: false };
    avoid = avoid || {}; avoid.xs = avoid.xs || [];
    var pointing = 0;

    var box = el('div', 'nl nd nl-in'); k.R.appendChild(box);
    var sum = el('div', 'nl-sum num'); box.appendChild(sum);
    var lineBox = el('div', 'nl-line'); box.appendChild(lineBox);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'nl-arcs'); svg.setAttribute('viewBox', '0 0 1280 800'); svg.setAttribute('aria-hidden', 'true'); box.appendChild(svg);
    var marks = el('div', 'nl-marks'); box.appendChild(marks);
    function token(cls) {
      var t = el('div', 'nl-tok ' + (cls || '')), b = el('div', 'nl-tok-b'), im = el('img');
      im.alt = ''; im.draggable = false; im.src = G.creatureImg(k.wildId);
      b.appendChild(im); t.appendChild(b); return t;
    }
    var ghost = token('is-ghost'), tok = token(), num = el('div', 'nl-num num'); tok.appendChild(num); box.appendChild(ghost); box.appendChild(tok);
    var tap = el('button', 'nl-tap'); tap.type = 'button'; tap.dataset.act = 'line'; tap.setAttribute('aria-label', 'Tallinje'); box.appendChild(tap);
    var row = el('div', 'nl-row'); box.appendChild(row);
    var help = el('button', 'btn btn-round nl-help', '<span class="h">?</span>'); help.type = 'button'; help.dataset.act = 'line-help'; help.setAttribute('aria-label', 'Vis mig'); box.appendChild(help);
    var hand = el('div', 'nd-hand', HAND); box.appendChild(hand);
    var hearts = el('div', 'nl-hearts'); k.heartsIn.appendChild(hearts);
    for (var h = 0; h < HEARTS; h++) hearts.appendChild(el('span', 'nl-heart', HEART));

    function xOf(v) { return L + v / set.n * W; }
    function stoneAt(v) { return lineBox.querySelector('[data-v="' + v + '"]'); }
    function ms(t) { return (G.fast ? 0 : t) + 'ms'; }
    function place(t, v, dur) { t.style.transitionDuration = ms(dur || 0); t.style.transform = 'translate(' + xOf(v).toFixed(1) + 'px,' + Y + 'px)'; }
    function drawLine() {
      var many = set.n === 20, w = many ? 54 : 84;
      lineBox.innerHTML = '';
      tok.classList.toggle('is-small', many); ghost.classList.toggle('is-small', many);
      for (var v = set.n; v >= 0; v -= set.unit) {
        var s = el('div', 'nl-stone' + (v === 0 ? ' is-home' : '')), im = el('img');
        s.dataset.v = v; s.style.left = xOf(v) + 'px'; s.style.top = Y + 'px'; s.style.width = (v === 0 ? (many ? 78 : 104) : w) + 'px';
        im.alt = ''; im.draggable = false; im.src = IMG + (v === 0 ? 'heart' : 'stone-' + (1 + (v * 7 + 3) % 4)) + '.webp'; s.appendChild(im); lineBox.appendChild(s);
        // on 0 to 20 only every fifth stone says its number: the ones between are his to work out
        if (!many || v % 5 === 0) { var b = el('b', 'nl-lab num', String(v)); b.style.left = xOf(v) + 'px'; b.style.top = (Y + 30) + 'px'; lineBox.appendChild(b); }
      }
    }
    function clearMarks() { marks.innerHTML = ''; svg.innerHTML = ''; }
    function stand(v) { st.x = v; num.textContent = v; place(tok, v); }
    // one counted hop: the arc, its number on top (10, 20, 30 on the long line), and the jump
    function arc(a, b, text) {
      var x1 = xOf(a), x2 = xOf(b), hgt = Math.min(78, 26 + Math.abs(x2 - x1) * 0.4), up = b > a, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', 'M' + x1.toFixed(1) + ' ' + (Y - 14) + 'Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (Y - 14 - hgt * 1.7).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (Y - 14));
      p.setAttribute('pathLength', '1'); if (up) p.setAttribute('class', 'is-up'); svg.appendChild(p);
      var c = el('div', 'nl-count num' + (up ? ' is-up' : ''), text); c.style.left = (x1 + x2) / 2 + 'px'; c.style.top = (Y - 40 - hgt * 0.85) + 'px'; marks.appendChild(c);
    }
    async function hop(t, a, b, dur) {
      place(t, b, dur);
      if (!k.calm() && !G.fast && t.firstChild.animate) {
        var up = Math.min(64, 20 + Math.abs(xOf(b) - xOf(a)) * 0.35);
        t.firstChild.animate([{ transform: 'none' }, { transform: 'translateY(' + -up + 'px)', offset: 0.5 }, { transform: 'scale(1.08,.9)', offset: 0.92 }, { transform: 'none' }], { duration: dur, easing: 'ease-in-out' });
      }
      await k.w(dur); k.pluck(55 + Math.round(b / set.n * 24));
    }
    async function hops(t, from, by, dur) {
      var d = by < 0 ? -1 : 1, v = from, n = 0;
      while (n < Math.abs(by)) {
        var to = v + d * set.unit; n += set.unit;
        arc(v, to, (d > 0 ? '+' : '') + n); await hop(t, v, to, dur);
        v = to; if (t === tok) num.textContent = v;
      }
    }
    function showSum(html, cls) { sum.innerHTML = html; sum.className = 'nl-sum num is-on ' + (cls || ''); }
    function hideSum() { sum.className = 'nl-sum num'; }
    function sumHtml(a, b, done) { return a + ' − ' + b + ' = ' + (done ? '<em>' + (a - b) + '</em>' : '<i>?</i>'); }
    function call(on) { var s = stoneAt(0); if (s) s.classList.toggle('is-call', on); }
    function showHearts() { Array.prototype.forEach.call(hearts.children, function (s, i) { s.classList.toggle('is-gone', i >= st.hearts); }); }

    /* ---- the cards ---- */
    function drawCards(list, turned) {
      st.cards = list; st.pick = -1; row.innerHTML = '';
      list.forEach(function (v, i) {
        var f = k.fighters[i % k.fighters.length], c = el('button', 'nl-card' + (turned && turned.indexOf(i) >= 0 ? ' is-flip' : '')); c.type = 'button'; c.dataset.act = 'jump-' + i;
        c.setAttribute('aria-label', ((G.creatures[f.id] || {}).name || '') + ' minus ' + v);
        var im = el('img'); im.alt = ''; im.draggable = false; im.src = G.creatureImg(f.id); c.appendChild(im);
        c.appendChild(el('b', 'num', '−' + v));
        if (v / set.unit <= 5) c.appendChild(el('span', 'nd-hops', new Array(v / set.unit + 1).join(HOP)));
        c.addEventListener('click', function () { if (open && (st.phase === 'pick' || st.phase === 'land')) { k.sfx('pick'); send({ kind: 'pick', value: i }); } });
        row.appendChild(c);
      });
      if (turned) { void row.offsetWidth; row.querySelectorAll('.is-flip').forEach(function (c) { c.classList.remove('is-flip'); }); }
    }
    function mode(p) {
      st.phase = p;
      var free = p === 'pick' || p === 'land';
      Array.prototype.forEach.call(row.children, function (c, i) { c.classList.toggle('is-on', i === st.pick); });
      row.classList.toggle('is-open', p === 'pick'); row.classList.toggle('is-shut', !free);
      tap.classList.toggle('is-on', p === 'land'); box.classList.toggle('is-land', p === 'land');
      help.classList.toggle('is-on', free && !(st.first && p === 'pick')); help.classList.toggle('is-call', free && st.missed);
    }
    tap.addEventListener('click', function (e) {
      if (!open || st.phase !== 'land' || (!e.clientX && !e.clientY)) return;
      var r = tap.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1280, v = Math.round((x - L) / W * set.n / set.unit) * set.unit;
      k.sfx('tap'); send({ kind: 'land', value: Math.max(0, Math.min(set.n, v)) });
    });
    help.addEventListener('click', function () { if (open) { k.sfx('tap'); send({ kind: 'help' }); } });
    // one answer per question, also when two fingers land at once
    function send(a) { if (!open) return; open = false; k.input(a); }
    async function ask(phase) { mode(phase); open = true; var a = await k.waitInput(); open = false; k.check(); return a; }

    /* ---- what happens ---- */
    async function hush(min) { // at least this long, and until the voice is done, so a sum is never cut
      await k.w(min); await k.quiet(3000);
    }
    // the ghost walks the throw, counted, and the stone it ends on glows
    async function show(b) {
      clearMarks(); place(ghost, st.x); void ghost.offsetWidth; ghost.classList.add('is-on');
      await k.w(120); await hops(ghost, st.x, -b, Math.max(260, Math.min(520, 2400 / (b / set.unit))));
      var g = el('div', 'nl-glow'); g.style.left = xOf(st.x - b) + 'px'; g.style.top = Y + 'px'; marks.appendChild(g);
      await k.w(350); ghost.classList.remove('is-on');
    }
    async function strike(b) {
      var from = st.x; k.sfx('right'); clearMarks(); hideSum();
      await k.strike();
      await hops(tok, from, -b, Math.max(130, Math.min(420, 1500 / (b / set.unit))));
      st.x = from - b; showSum(sumHtml(from, b, true), 'is-done');
      if (st.x) { k.say(sumLine(from, b)); await hush(1100); }
    }
    async function missed(v, b) {
      k.sfx('miss'); var s = stoneAt(v); if (s) s.classList.add('is-no');
      await k.w(500); if (s) s.classList.remove('is-no');
      await show(b); showSum(sumHtml(st.x, b, true), 'is-done'); k.say(sumLine(st.x, b)); await hush(1700);
      if (st.first) return;
      clearMarks(); hideSum(); await k.w(250);
      await k.wildStrike(function () { st.hearts--; showHearts(); });
      if (st.hearts <= 0) { await k.w(500); return; }
      await hops(tok, st.x, set.up, set.unit === 10 ? 520 : 420); st.x += set.up; await k.w(700);
    }
    async function win() {
      var s = stoneAt(0); if (s) s.classList.add('is-won');
      k.fx('burst', xOf(0), Y - 20, { kind: 'heart', count: 26, color: '#ff8fa8' });
      k.banner(SAY.win); k.sfx('catch'); k.say(SAY.win); await hush(1500);
    }

    /* ---- the first time: shown, not explained. "?" before a throw is picked shows it again ---- */
    async function point(x, y) {
      var me = ++pointing; // a quick tap takes the hand away: then it does not press any more
      hand.style.transform = 'translate(' + x + 'px,' + y + 'px)'; hand.classList.add('is-on');
      await k.w(850); if (me !== pointing) return;
      hand.classList.add('is-press'); await k.w(190); if (me !== pointing) return;
      hand.classList.remove('is-press'); await k.w(120);
    }
    function handOff() { pointing++; hand.classList.remove('is-on', 'is-press'); }
    function pointCard() { return point(604, 742); } // the only card, on the friend, so its number stays in sight
    async function first() {
      var u = set.unit; st.first = true; st.missed = false; k.heartsIn.style.visibility = 'hidden';
      drawLine(); clearMarks(); hideSum(); stand(5 * u); k.hero(0); drawCards([2 * u]); mode('show');
      void box.offsetWidth; box.classList.remove('nl-in'); await k.w(700);
      call(true); showSum(SAY.goal, 'is-text'); k.say(SAY.goal); await hush(2000); call(false);
      await pointCard(); st.pick = 0; mode('show'); showSum(sumHtml(5 * u, 2 * u)); k.sfx('pick'); await k.w(900);
      await point(xOf(3 * u), Y); handOff(); await strike(2 * u); await k.w(500);
      // the last throw is his
      drawCards([3 * u], [0]); clearMarks(); call(true); await k.w(400);
      for (;;) {
        var a; hideSum(); st.pick = -1; mode('pick');
        pointCard().catch(function () {}); // it was left; the game itself hears of it in ask()
        do a = await ask('pick'); while (a.kind !== 'pick');
        handOff(); st.pick = 0; showSum(sumHtml(3 * u, 3 * u)); k.say(SAY.land);
        do { a = await ask('land'); if (a.kind === 'help') { mode('busy'); await show(3 * u); } } while (a.kind !== 'land');
        mode('busy');
        if (a.value === 0) { call(false); await strike(3 * u); break; }
        await missed(a.value, 3 * u); clearMarks();
      }
      await win(); clearMarks(); hideSum(); st.first = false; k.heartsIn.style.visibility = '';
    }
    async function replay() { var x = st.x, c = st.cards, m = st.missed; await first(); st.missed = m; drawLine(); stand(x); drawCards(c); }

    /* ---- one throw of his ---- */
    async function turn() {
      var helped = false, seen = {}, a; clearMarks(); hideSum(); st.pick = -1;
      if (!k.told.goal) { k.told.goal = true; call(true); showSum(SAY.goal, 'is-text'); k.say(SAY.goal); }
      a = await ask('pick');
      for (;;) {
        if (a.kind === 'pick') {
          if (st.pick !== a.value) { st.pick = a.value; clearMarks(); call(false); k.hero(a.value); }
          showSum(sumHtml(st.x, st.cards[st.pick]));
          if (!k.told.land) { k.told.land = true; k.say(SAY.land); }
        } else if (a.kind === 'help' && st.pick < 0) { await replay(); clearMarks(); hideSum(); a = await ask('pick'); continue; }
        else if (a.kind === 'help') { mode('busy'); seen[st.pick] = true; await show(st.cards[st.pick]); }
        else break;
        a = await ask('land');
      }
      var i = st.pick, b = st.cards[i]; helped = !!seen[i]; mode('busy');
      var ok = a.value === st.x - b; k.record(ok, helped);
      if (ok) { st.missed = false; await strike(b); return i; }
      st.missed = true; await missed(a.value, b); return -1;
    }
    async function play() {
      var starts = set.start.filter(function (v) { return avoid.xs.indexOf(v) < 0; }), c, t = 0;
      if (!starts.length) { starts = set.start.filter(function (v) { return v !== avoid.xs[avoid.xs.length - 1]; }); avoid.xs = []; }
      if (!box.classList.contains('nl-in')) { box.classList.add('nl-in'); await k.w(300); }
      drawLine(); showHearts(); stand(G.pick(starts)); k.hero(0);
      do c = deal(set, st.x); while (c.join() === avoid.cards && ++t < 20);
      avoid.xs.push(st.x); avoid.cards = c.join();
      drawCards(c); mode('busy'); void box.offsetWidth; box.classList.remove('nl-in'); await k.w(500);
      for (;;) {
        var at = await turn();
        if (st.x === 0) { await win(); await leave(); return true; }
        if (st.hearts <= 0) { await leave(); return false; }
        var old = st.cards, n = deal(set, st.x, old.map(function (v, i) { return i === at ? null : v; }), at >= 0 ? old[at] : null);
        var turned = n.map(function (v, i) { return v !== old[i] ? i : -1; }).filter(function (i) { return i >= 0; });
        Array.prototype.forEach.call(row.children, function (e, i) { if (turned.indexOf(i) >= 0 || i >= n.length) e.classList.add('is-flip'); });
        if (turned.length || n.length < old.length) await k.w(220);
        drawCards(n, turned);
      }
    }
    async function leave() { st.phase = 'done'; box.classList.add('nl-in'); hideSum(); await k.w(350); }
    function destroy() { st.on = false; open = false; k.heartsIn.style.visibility = ''; box.remove(); hearts.remove(); }

    return {
      first: first, play: play, destroy: destroy,
      state: function () { return { on: st.on, phase: st.phase, open: !!open, first: st.first, n: set.n, unit: set.unit, up: set.up, x: st.x, hearts: st.hearts, jumps: st.cards.slice(), pick: st.pick, target: st.pick < 0 ? null : st.x - st.cards[st.pick], left: L, width: W, y: Y }; }
    };
  }

  G.NumDown = { make: make, RULES: RULES, SAY: SAY, lines: lines, sumLine: sumLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.NumDown;
})(typeof window !== 'undefined' ? window : globalThis);
