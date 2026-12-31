/* The number line fight (a prototype, 2026-12-27): maths is the move. The wild one stands on a number and is home on 0.
   He picks which friend strikes (each one throws the wild one its own number of steps), then taps the stone where the
   wild one lands. Exactly 0 wins; a throw past 0 bounces back up. On the star it gets dizzy and skips its turn.
   Off by default. On this Mac: ?fight=line turns it on for every battle but the first, &line=10|20|100 picks the
   length, and the try links 3d-line, 3d-line-10 and 3d-line-100 open it (src/try.js). The battle around it (entrance,
   the friendship moment, the cards) is src/battle.js. It writes nothing to the child's ladder. Rules: test/numline.mjs.
   Turns (Steve, 2026-12-27: "could it be in the normal game, where we have the health bar instead?"): with ?fight=turns
   or the try links 3d-turns*, the line is every other turn of an ordinary battle. A right landing is an ordinary hit on
   the wild one's life bar, exactly 0 is a double hit and a new line, the star makes the wild one skip its turn, a miss is
   shown and hits small. The wild one keeps its place on the line between turns and never climbs. */
(function (root) {
  'use strict';
  var G = root.G = root.G || {};

  /* ---- the rules, without a screen (test/numline.mjs) ---- */
  // jumps: how far each card throws. climbs: what the wild one may do on its turn (0: it sleeps, no hit and no climb).
  // from: the long line starts on 0 to 100 and turns into the short one once the wild one is on 20 or lower.
  var SETS = {
    10: { n: 10, jumps: [2, 3, 4], hearts: 6, climbs: [0, 1, 1], star: 5 },
    20: { n: 20, jumps: [4, 5, 7], hearts: 7, climbs: [0, 1, 2, 2], star: 10 },
    100: { n: 100, jumps: [9, 25, 30], hearts: 7, climbs: [0, 3, 3, 5], star: 50, then: 20 }
  };
  // as a turn in an ordinary battle: where it starts, so that a few good throws bring it home
  var STARTS = { 10: [8, 9, 10], 20: [14, 16, 18], 100: [55, 60, 65] };
  function land(x, j) { return Math.abs(x - j); }
  // where the star can lie: a spot one or two throws away. The long line only shows its tens
  function stars(x, jumps, isLong) {
    var out = [];
    jumps.forEach(function (a) {
      [x - a].concat(isLong ? [] : jumps.filter(function (b) { return b !== a; }).map(function (b) { return x - a - b; })).forEach(function (y) {
        if (y > (isLong ? 20 : 0) && (!isLong || y % 10 === 0) && out.indexOf(y) < 0) out.push(y);
      });
    });
    return out;
  }
  function climb(x, c, n) { return Math.min(n, x + c); }
  // the hops of a throw, in units (1, or 10 on the long line), turning on 0: [{from, to}]
  function hops(x, j, unit) {
    var out = [], cur = x, dir = -1, rem = j;
    while (rem > 0) {
      if (dir < 0 && cur === 0) dir = 1;
      var s = Math.min(rem, unit);
      if (dir < 0) s = Math.min(s, cur);
      out.push({ from: cur, to: cur + dir * s }); cur += dir * s; rem -= s;
    }
    return out;
  }
  // the sums a throw stands for. Past 0 it is two sums, so the screen never says 3 - 5 = 2.
  function sums(x, j) {
    if (j <= x) return [{ a: x, op: '−', b: j, c: x - j }];
    return [{ a: x, op: '−', b: x, c: 0 }, { a: 0, op: '+', b: j - x, c: j - x }];
  }
  // a good pick, for the robot: win now, else set up a win, else the star, else the lowest
  function best(x, set, last, c) {
    var top = -1, score = -1e9;
    set.jumps.forEach(function (j, i) {
      if (i === last) return;
      var y = land(x, j), s;
      if (y === 0) s = 1000;
      else {
        var z = y === set.star ? y : climb(y, c, set.n);
        s = -z / set.n * 10 + (y === set.star ? 1 : 0);
        if (set.jumps.some(function (k, q) { return q !== i && k === z; })) s += 5;
      }
      if (s > score) { score = s; top = i; }
    });
    return top;
  }
  var RULES = { SETS: SETS, land: land, climb: climb, hops: hops, sums: sums, best: best, STARTS: STARTS, stars: stars };

  // every sentence the fight can say, for the recordings (tools/voice-lines.mjs)
  var SAY = { goal: 'Få GroMonsteret ned på 0.', land: 'Hvor lander den?', win: 'Præcis!' };
  function sumLine(s) { return s.a + (s.op === '+' ? ' plus ' : ' minus ') + s.b + ' er ' + s.c + '.'; }
  function lines() {
    var out = [SAY.goal, SAY.land, SAY.win];
    [10, 20].forEach(function (n) {
      SETS[n].jumps.forEach(function (j) { for (var a = j; a <= n; a++) out.push(sumLine(sums(a, j)[0])); });
    });
    return out.filter(function (s, i) { return out.indexOf(s) === i; });
  }

  // which line a child gets when the address does not say: class 0 to 10, class 1 to 20, class 2 and up to 100
  function lengthFor(grade) { return grade <= 0 ? 10 : grade === 1 ? 20 : 100; }

  var HEART = '<svg viewBox="0 0 32 30" aria-hidden="true"><path d="M16 28C6 20.500 2 15.500 2 9.600 2 5.200 5.300 2 9.300 2c2.800 0 5.300 1.500 6.700 4 1.400-2.500 3.900-4 6.700-4C26.700 2 30 5.200 30 9.600 30 15.500 26 20.500 16 28z" fill="#ff6b7d" stroke="#7a1f3a" stroke-width="2.200"/><path d="M7 9.500c0-2 1.300-3.300 3-3.500" fill="none" stroke="#ffd6dc" stroke-width="2.400" stroke-linecap="round"/></svg>';
  var L = 78, W = 1124, Y = 604; // the line on the 1280 x 800 stage: where 0 stands, its length, the stones' middle

  /* ---- on the stage. k: what src/battle.js or screens/numline-game.js lends it ---- */
  function make(k) {
    var N = SETS[k.length] ? k.length : 20, set = k.set ? Object.assign({}, SETS[N], k.set) : SETS[N], el = G.el, IMG = k.base + 'assets/numline/';
    var st = { on: true, phase: 'start', x: set.n, hearts: set.hearts, heartsMax: set.hearts, last: -1, pick: -1, climb: 0, dizzy: false, turn: 0, target: null, sleeps: 0 };
    var view = { from: 0, to: set.n }, swapping = null, want = -1, told = false;

    if (!k.turns) k.R.classList.add('is-line', 'has-line');
    var box = el('div', 'nl nl-in'); k.R.appendChild(box);
    var sum = el('div', 'nl-sum num'); box.appendChild(sum);
    var lineBox = el('div', 'nl-line'); box.appendChild(lineBox);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'nl-arcs'); svg.setAttribute('viewBox', '0 0 1280 800'); svg.setAttribute('aria-hidden', 'true'); box.appendChild(svg);
    var marks = el('div', 'nl-marks'); box.appendChild(marks);
    function token(cls) {
      var t = el('div', 'nl-tok ' + (cls || '')), b = el('div', 'nl-tok-b'), im = el('img');
      im.alt = ''; im.draggable = false; im.src = k.base + G.creatureImg(k.wildId);
      b.appendChild(im); t.appendChild(b); return t;
    }
    var tok = token(), num = el('div', 'nl-num num'), next = el('div', 'nl-next num');
    tok.appendChild(num); tok.appendChild(next); box.appendChild(tok);
    var ghost = token('is-ghost'); box.appendChild(ghost);
    var tap = el('button', 'nl-tap'); tap.type = 'button'; tap.dataset.act = 'line'; tap.setAttribute('aria-label', 'Tallinje'); box.appendChild(tap);
    var row = el('div', 'nl-row'); box.appendChild(row);
    var back = el('button', 'btn btn-round nl-back', k.icon.next); back.type = 'button'; back.dataset.act = 'line-back'; back.setAttribute('aria-label', 'Hele linjen'); box.appendChild(back);
    var help = el('button', 'btn btn-round nl-help', '<span class="h">?</span>'); help.type = 'button'; help.dataset.act = 'line-help'; help.setAttribute('aria-label', 'Vis mig'); box.appendChild(help);
    var hearts = el('div', 'nl-hearts'); if (!k.turns) k.heartsIn.appendChild(hearts); // in a turn the life bars do this
    for (var h = 0; h < set.hearts; h++) hearts.appendChild(el('span', 'nl-heart', HEART));

    function xOf(v) { return L + (v - view.from) / (view.to - view.from) * W; }
    function long() { return view.to - view.from > 20; }
    function place(t, v) { t.style.transform = 'translate(' + xOf(v).toFixed(1) + 'px,' + Y + 'px)'; }
    function shown(v) { return v >= view.from && v <= view.to; }

    /* ---- the stones ---- */
    function drawLine() {
      var step = long() ? 10 : 1, few = view.to - view.from <= 10, w = long() ? 82 : few ? 86 : 58;
      lineBox.innerHTML = '';
      lineBox.classList.toggle('is-long', long());
      for (var v = view.from; v <= view.to; v += step) {
        var kind = v === 0 ? 'heart' : v === set.star ? 'star' : 'stone-' + (1 + (v * 7 + 3) % 4);
        var s = el('div', 'nl-stone' + (v === 0 ? ' is-home' : v === set.star ? ' is-star' : ''));
        s.dataset.v = v; s.style.left = xOf(v) + 'px'; s.style.top = Y + 'px'; s.style.width = (v === 0 || v === set.star ? w * 1.3 : w) + 'px';
        var im = el('img'); im.alt = ''; im.draggable = false; im.src = IMG + kind + '.webp'; s.appendChild(im);
        // only every fifth stone says its number: the ones between are his to work out
        if (v % (long() ? 10 : 5) === 0) { var b = el('b', 'nl-lab num', String(v)); b.style.left = xOf(v) + 'px'; b.style.top = (Y + 29) + 'px'; lineBox.appendChild(b); }
        lineBox.insertBefore(s, lineBox.firstChild);
      }
      tok.classList.toggle('is-away', !shown(st.x));
      tok.classList.toggle('is-small', !few || long()); ghost.classList.toggle('is-small', !few || long());
      place(tok, st.x);
      back.classList.toggle('is-on', set.n === 100 && !long());
    }
    async function setView(from, to) {
      if (view.from === from && view.to === to) return;
      view = { from: from, to: to };
      box.classList.add('is-zoom'); k.sfx('whoosh');
      clearMarks(); await k.w(160);
      tok.classList.add('no-move'); drawLine(); void box.offsetWidth; box.classList.remove('is-zoom');
      glowIfDue(); await k.w(180); tok.classList.remove('no-move');
    }
    function stoneAt(v) { return lineBox.querySelector('[data-v="' + v + '"]'); }
    function clearMarks() { marks.innerHTML = ''; svg.innerHTML = ''; }
    function glowIfDue() {
      marks.querySelectorAll('.nl-glow').forEach(function (n) { n.remove(); });
      if (st.glow == null || !shown(st.glow)) return;
      var g = el('div', 'nl-glow'); g.style.left = xOf(st.glow) + 'px'; g.style.top = Y + 'px'; marks.appendChild(g);
    }
    // a hop back up from 0 goes over the one that came down, in its own colour
    function arcTop(a, b, over) { return Math.min(64, 22 + Math.abs(xOf(b) - xOf(a)) * 0.32) * 0.85 + (over ? 34 : 0); }
    function arc(a, b, over) {
      var x1 = xOf(a), x2 = xOf(b), hgt = arcTop(a, b, over) / 0.85, p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      p.setAttribute('d', 'M' + x1.toFixed(1) + ' ' + (Y - 12) + 'Q' + ((x1 + x2) / 2).toFixed(1) + ' ' + (Y - 12 - hgt * 1.7).toFixed(1) + ' ' + x2.toFixed(1) + ' ' + (Y - 12));
      p.setAttribute('pathLength', '1'); if (b > a) p.setAttribute('class', 'is-up'); svg.appendChild(p);
    }
    // the count sits on top of the hop, not on the stone: a stone's own number is its place on the line
    function count(a, b, text) {
      var c = el('div', 'nl-count num' + (b > a ? ' is-up' : ''), String(text)); c.style.left = (xOf(a) + xOf(b)) / 2 + 'px'; c.style.top = (Y - 30 - arcTop(a, b, b > a)) + 'px'; marks.appendChild(c);
    }
    function pitch(v) { return 55 + Math.round(v / view.to * 24); }
    // one hop: the token slides along and its picture jumps
    async function hop(t, a, b, ms) {
      t.style.transitionDuration = (G.fast ? 0 : ms) + 'ms'; place(t, b);
      var body = t.firstChild;
      if (!k.calm() && !G.fast && body.animate) {
        var up = Math.min(58, 16 + Math.abs(xOf(b) - xOf(a)) * 0.3);
        body.animate([{ transform: 'translateY(0) scale(1.06,.92)' }, { transform: 'translateY(' + -up + 'px) scale(.96,1.05)', offset: 0.5 }, { transform: 'translateY(0) scale(1.08,.9)', offset: 0.92 }, { transform: 'none' }], { duration: ms, easing: 'ease-in-out' });
      }
      await k.w(ms);
      k.pluck(pitch(b));
    }
    async function run(t, x, j, ms, counted) {
      var list = hops(x, j, long() ? 10 : 1), total = 0;
      for (var i = 0; i < list.length; i++) {
        arc(list[i].from, list[i].to, list[i].to > list[i].from);
        await hop(t, list[i].from, list[i].to, ms);
        total += Math.abs(list[i].to - list[i].from);
        if (counted) count(list[i].from, list[i].to, total);
        if (t === tok) { num.textContent = list[i].to; }
      }
    }

    /* ---- the cards: who strikes ---- */
    function owner(i) { var up = k.standing(); return up[i % up.length]; }
    function drawCards() {
      row.innerHTML = ''; row.classList.toggle('is-wide', set.jumps.some(function (j) { return j > 9; }));
      set.jumps.forEach(function (j, i) {
        var f = k.fighters[owner(i)], c = el('button', 'nl-card'); c.type = 'button'; c.dataset.act = 'jump-' + i;
        c.setAttribute('aria-label', (G.creatures[f.id] || {}).name + ' minus ' + j);
        var im = el('img'); im.alt = ''; im.draggable = false; im.src = k.base + G.creatureImg(f.id); c.appendChild(im);
        c.appendChild(el('b', 'num', '−' + j)); c.appendChild(el('span', 'nl-zz', 'z<i>z</i>'));
        c.addEventListener('click', function () {
          if (!st.open || i === st.last) { if (st.open) k.sfx('locked'); return; }
          k.sfx('pick'); send({ kind: 'pick', value: i });
        });
        row.appendChild(c);
      });
    }
    function cards() {
      Array.prototype.forEach.call(row.children, function (c, i) {
        c.classList.toggle('is-rest', i === st.last); c.classList.toggle('is-on', i === st.pick);
        c.setAttribute('aria-disabled', i === st.last ? 'true' : 'false');
      });
      row.classList.toggle('is-open', st.open && st.phase === 'pick');
      row.classList.toggle('is-shut', !st.open);
      help.classList.toggle('is-on', !!st.open && st.phase === 'land' && !st.helped);
      tap.classList.toggle('is-on', !!st.open && st.phase === 'land');
      box.classList.toggle('is-land', !!st.open && st.phase === 'land');
    }
    function mark() { // the number on it, and what it does next
      num.textContent = st.x;
      next.className = 'nl-next num' + (st.dizzy || !st.climb ? ' is-sleep' : '');
      next.innerHTML = st.dizzy ? k.icon.star : st.climb ? '+' + st.climb : 'z<i>z</i>';
      next.classList.toggle('is-on', st.dizzy || st.climb != null);
    }
    function showHearts() { Array.prototype.forEach.call(hearts.children, function (s, i) { s.classList.toggle('is-gone', i >= st.hearts); }); }
    function sumHtml(s, q) { return s.a + ' ' + s.op + ' ' + s.b + ' = ' + (q ? '<i>?</i>' : '<em>' + s.c + '</em>'); }
    function showSum(html, cls) { sum.innerHTML = html; sum.className = 'nl-sum num is-on ' + (cls || ''); }
    function hideSum() { sum.className = 'nl-sum num'; }
    function tapped(cx) {
      var r = tap.getBoundingClientRect(), x = (cx - r.left) / r.width * 1280, v = view.from + (x - L) / W * (view.to - view.from);
      return Math.max(view.from, Math.min(view.to, long() ? v : Math.round(v)));
    }
    tap.addEventListener('click', function (e) {
      if (!st.open || st.phase !== 'land' || (!e.clientX && !e.clientY)) return;
      var v = tapped(e.clientX);
      k.sfx('tap');
      if (long()) send({ kind: 'zoom', value: Math.min(90, Math.floor(v / 10) * 10) });
      else send({ kind: 'land', value: v });
    });
    back.addEventListener('click', function () { if (st.open && st.phase === 'land') { k.sfx('tap'); send({ kind: 'out' }); } });
    help.addEventListener('click', function () { if (st.open && st.phase === 'land' && !st.helped) { k.sfx('tap'); send({ kind: 'help' }); } });

    // one answer per question, also when two fingers land at once
    function send(a) { if (!st.open) return; st.open = false; cards(); k.input(a); }
    async function ask(phase) {
      st.phase = phase; st.open = true; k.setPhase('line'); cards();
      var a = await k.waitInput();
      k.check();
      if (st.open) { st.open = false; cards(); }
      return a;
    }
    function rollClimb() {
      var c = G.pick(set.climbs);
      if (!c && st.sleeps >= 1) c = set.climbs[set.climbs.length - 1]; // it never sleeps two turns running
      st.sleeps = c ? 0 : st.sleeps + 1; st.climb = c;
    }
    // his friend walks the throw, step by step, and the stone it ends on glows
    async function show(j) {
      if (!shown(st.x) || !shown(land(st.x, j))) await setView(0, set.n);
      st.glow = null; clearMarks();
      ghost.classList.add('is-on', 'no-move'); place(ghost, st.x); void ghost.offsetWidth; ghost.classList.remove('no-move');
      var n = hops(st.x, j, long() ? 10 : 1).length;
      await run(ghost, st.x, j, Math.max(230, Math.min(420, 2400 / n)), true);
      st.glow = land(st.x, j); glowIfDue();
      await k.w(450);
      ghost.classList.remove('is-on');
    }

    // only the friend picked last runs in, however many cards he tapped on the way
    async function runIn() {
      for (var at = -1; at !== want;) { at = want; await k.swapTo(at); }
      swapping = null;
    }

    /* ---- one turn of his ---- */
    async function myTurn() {
      st.pick = -1; st.helped = false; st.shown = {}; st.glow = null; st.target = null; clearMarks(); hideSum(); mark(); st.turn++;
      lineBox.querySelectorAll('.is-yes,.is-no').forEach(function (n) { n.classList.remove('is-yes', 'is-no'); });
      if (k.turns && st.turn > 1) { var h0 = stoneAt(0); if (h0) h0.classList.add('is-call'); }
      if (st.turn === 1) { showSum(SAY.goal, 'is-text'); k.say(SAY.goal); var hs = stoneAt(0); if (hs) hs.classList.add('is-call'); }
      var a = await ask('pick');
      for (;;) {
        if (a.kind === 'pick' && a.value !== st.last) {
          if (st.pick !== a.value) {
            st.pick = a.value; st.helped = !!st.shown[a.value]; st.glow = null; clearMarks();
            // the friend he picked runs in while he thinks
            want = owner(st.pick);
            if (!swapping) { swapping = runIn(); swapping.catch(function () {}); } // a battle that was left; awaited below
          }
          var j = set.jumps[st.pick], s = sums(st.x, j);
          st.target = land(st.x, j);
          if (st.helped) { st.glow = st.target; glowIfDue(); } // he was shown this one already
          if (s.length === 1) showSum(sumHtml(s[0], true)); else showSum(SAY.land, 'is-text');
          if (!told) { told = true; k.say(SAY.land); }
        } else if (a.kind === 'zoom') await setView(a.value, a.value + 10);
        else if (a.kind === 'out') await setView(0, 100);
        else if (a.kind === 'help') { st.helped = st.shown[st.pick] = true; cards(); await show(set.jumps[st.pick]); }
        else if (a.kind === 'land') break;
        a = await ask('land');
      }
      st.phase = 'busy'; k.setPhase('busy'); cards();
      var hs2 = stoneAt(0); if (hs2) hs2.classList.remove('is-call');
      await swapping;
      var jump = set.jumps[st.pick], ok = a.value === st.target;
      k.record(ok, st.helped);
      if (ok) await strike(jump); else await missed(a.value, jump);
    }
    async function strike(j) {
      var from = st.x, to = st.target, list = sums(from, j);
      k.sfx('right');
      var hit = stoneAt(to); if (hit) hit.classList.add('is-yes');
      st.glow = null; await k.w(180);
      if (set.n === 100 && !long()) await setView(0, 100); else clearMarks();
      var win = to === 0, n = hops(from, j, long() ? 10 : 1).length, ms = win ? Math.max(150, 900 / n) : Math.max(90, Math.min(260, 760 / n));
      next.classList.remove('is-on'); hideSum(); // the stage is clear for the strike; the whole sum comes back with the landing
      if (!win) {
        await Promise.all([k.strike(false, st.helped), (async function () { await k.w(400); await run(tok, from, j, ms); })()]);
      } else await run(tok, from, j, ms);
      st.x = to; num.textContent = to; st.last = st.pick;
      showSum(list.map(function (s) { return sumHtml(s); }).join('<span class="nl-then"></span>'), 'is-done');
      if (win) {
        var home = stoneAt(0); if (home) home.classList.add('is-won');
        k.fx('burst', xOf(0), Y - 20, { kind: 'heart', count: 26, color: '#ff8fa8' });
        if (!(k.turns && st.helped)) { k.banner(SAY.win); k.sfx('catch'); k.say(SAY.win, true); }
        await k.w(900);
        await k.strike(true, st.helped);
        return;
      }
      if (list.length === 1) k.say(sumLine(list[0]), true); // two sums are shown, not read
      if (to === set.star && !(k.turns && (st.helped || !k.stands()))) {
        st.dizzy = true; mark();
        k.sfx('charge'); k.dizzy(true); k.fx('burst', xOf(to), Y - 20, { kind: 'star', count: 22, color: '#ffd34d' });
        await k.w(700);
      }
      await k.w(500);
    }
    async function missed(v, j) {
      k.sfx('miss');
      var s = stoneAt(v); if (s) s.classList.add('is-no');
      await k.w(420);
      await show(j);
      var l = sums(st.x, j);
      showSum(l.map(function (q) { return sumHtml(q); }).join('<span class="nl-then"></span>'), 'is-done');
      if (l.length === 1) k.say(sumLine(l[0]), true);
      await k.w(1500);
      st.glow = null; clearMarks();
      await setView(0, set.n);
      if (!k.turns) return;
      // in an ordinary battle what he was shown still counts, small: the wild one goes where it should have landed
      hideSum(); st.x = land(st.x, j); st.last = st.pick; num.textContent = st.x;
      tok.style.transitionDuration = '350ms'; place(tok, st.x);
      await k.strike(false, true);
    }
    /* ---- the wild one's turn: shown over its head before he picked ---- */
    async function wildTurn() {
      if (st.dizzy) {
        next.classList.add('is-bump'); await k.w(650); next.classList.remove('is-bump');
        st.dizzy = false; k.dizzy(false); rollClimb(); mark(); return;
      }
      if (st.climb) {
        hideSum(); clearMarks();
        await k.wildStrike(function () { if (st.hearts > 1 || !k.holds || !k.holds()) st.hearts--; showHearts(); });
        var to = climb(st.x, st.climb, set.n), up = to - st.x;
        if (up) {
          next.classList.add('is-bump');
          var one = long() ? up : 1;
          for (var v = st.x; v < to; v += one) { arc(v, v + one); await hop(tok, v, v + one, 200); num.textContent = v + one; }
          next.classList.remove('is-bump');
        }
        st.x = to;
        await k.w(250);
      } else { next.classList.add('is-bump'); await k.w(700); next.classList.remove('is-bump'); }
      rollClimb(); mark();
    }
    // the last stretch of the long line: it opens into 0 to 20, and the friends get their small throws
    async function shorten() {
      var short = SETS[set.then], near = k.turns ? stars(st.x, short.jumps, false) : [short.star];
      set = Object.assign({}, short, { hearts: st.heartsMax, star: near.length ? G.pick(near) : -1 }); st.last = -1; st.pick = -1;
      hideSum(); k.sfx('ready'); row.classList.add('is-turn');
      if (!k.turns) rollClimb();
      await setView(0, set.n);
      drawCards(); cards(); mark(); void row.offsetWidth; row.classList.remove('is-turn');
      await k.w(350);
    }

    async function play() {
      drawLine(); drawCards(); showHearts(); rollClimb(); mark(); cards();
      void box.offsetWidth; box.classList.remove('nl-in');
      await k.w(500);
      var won = false;
      for (;;) {
        await myTurn();
        if (st.x === 0) { won = true; break; }
        await wildTurn();
        if (st.hearts <= 0) break;
        if (set.then && st.x <= SETS[set.then].n) await shorten();
      }
      st.on = false; st.phase = 'done';
      box.classList.add('nl-in'); hideSum();
      await k.w(350);
      clear();
      return won;
    }
    /* ---- one turn of an ordinary battle: the line comes up, he throws once, it goes down again ---- */
    function fresh() {
      var x = G.pick(STARTS[N]), s = stars(x, SETS[N].jumps, N === 100);
      set = Object.assign({}, SETS[N], { star: s.length ? G.pick(s) : -1 });
      st.x = x; st.last = -1; st.climb = null;
    }
    async function playTurn() {
      if (!st.x || !st.turn) fresh();
      st.dizzy = false; st.pick = -1; st.phase = 'start'; view = { from: 0, to: set.n };
      clearMarks(); hideSum(); drawLine(); drawCards(); mark(); cards();
      k.R.classList.add('is-line'); box.classList.remove('is-gone'); void box.offsetWidth; box.classList.remove('nl-in');
      await k.w(450);
      if (set.then && st.x <= SETS[set.then].n) await shorten();
      await myTurn();
      box.classList.add('nl-in'); st.phase = 'rest';
      await k.w(300);
      box.classList.add('is-gone'); k.R.classList.remove('is-line');
      return st.dizzy;
    }
    if (k.turns) box.classList.add('is-gone');
    // the hearts stay up in the corner until the battle is over
    function clear() { st.on = false; st.open = false; box.remove(); k.R.classList.remove('is-line'); }
    function destroy() { clear(); hearts.remove(); k.R.classList.remove('has-line'); }

    return {
      play: play, playTurn: playTurn, destroy: destroy,
      state: function () { return { on: st.on, phase: st.phase, open: !!st.open, n: set.n, star: set.star, x: st.x, hearts: st.hearts, jumps: set.jumps.slice(), last: st.last, pick: st.pick, target: st.target, climb: st.climb, dizzy: st.dizzy, turn: st.turn, view: [view.from, view.to], left: L, width: W, y: Y }; },
      // the robot's finger: 'right', 'wrong' (a stone beside the right one) or 'ask' (the question mark, then right)
      answer: function (kind) {
        if (!st.open) return false;
        if (st.phase === 'pick') {
          var free = set.jumps.map(function (j, i) { return i; }).filter(function (i) { return i !== st.last; });
          send({ kind: 'pick', value: kind === 'wrong' ? G.pick(free) : best(st.x, set, st.last, st.climb) }); return true;
        }
        if (kind === 'ask' && !st.helped) { help.click(); return true; }
        var v = st.target; if (kind === 'wrong') v = v < set.n ? v + 1 : v - 1;
        if (long()) send({ kind: 'zoom', value: Math.min(90, Math.floor(v / 10) * 10) }); else send({ kind: 'land', value: v });
        return true;
      }
    };
  }

  G.NumLine = { make: make, RULES: RULES, lines: lines, sumLine: sumLine, lengthFor: lengthFor };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.NumLine;
})(typeof window !== 'undefined' ? window : globalThis);
