/* The seesaw: two friends sit on it with numbered stones between them, and the child puts stones on the open side until it is
   level. The open side is the right one first, then every other time the left one (13 = 8 + ?, ? + 8 = 13), so "=" never
   comes to mean "here is the answer". What "=" means, seen and felt: the same on both sides. Ways to split a number, tens and ones, and the missing number
   (8 + ? = 13). Nothing is wrong here: too much tips it the other way, and a tap takes a stone off again.
   Five in a row, then the friends hop. It gives no power. Opened from the camp. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, IMG = 'assets/play/';
  // 10-step linear progression across all classes (0..9), mapping cleanly to STEPS.
  var LINEAR = [0, 1, 9, 2, 3, 4, 5, 6, 7, 8];
  G.i18n.add({ da: { 'vippe.head': 'Få vippen i balance.' }, en: { 'vippe.head': 'Balance the seesaw.' } });
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(0, i), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // the steps. tray: stones to take as many of as he likes. Without it: one stone is missing, and four to choose from
  var STEPS = [
    function () { return { left: [rnd(3, 6)], tray: [1, 2] }; },
    function () { return { left: [rnd(6, 10)], tray: [1, 2, 5] }; },
    function () { return { left: [rnd(11, 19)], tray: [1, 5, 10] }; },
    function () { var n = rnd(8, 18), a = rnd(Math.max(2, n - 9), n - 2); return { left: [n], right: [a], miss: n - a }; },
    function () { var a = rnd(4, 9), b = rnd(3, 9), c = rnd(2, Math.min(9, a + b - 2)); if (c === a || c === b) c = Math.max(2, Math.min(a, b) - 1); return { left: [a, b], right: [c], miss: a + b - c }; },
    function () { return { left: [rnd(2, 4) * 10 + rnd(1, 9)], tray: [1, 5, 10] }; },
    function () { var a = rnd(2, 5) * 10 + rnd(0, 9), b = rnd(3, 30), c = rnd(1, Math.floor((a + b - 4) / 10)) * 10; return { left: [a, b], right: [c], miss: a + b - c }; },
    function () { return { left: [rnd(1, 3) * 100 + rnd(1, 3) * 10 + rnd(0, 3)], tray: [1, 10, 100] }; },
    function () { var a = rnd(4, 9) * 10 + rnd(0, 9), b = rnd(2, 9) * 10 + rnd(0, 9), c = rnd(3, 9) * 5, d = rnd(2, 5) * 10; return { left: [a, b], right: [c, d], miss: a + b - c - d }; },
    function () { var n = rnd(5, 10), a = rnd(2, n - 2); return { left: [n], right: [a], miss: n - a }; }
  ];
  // three steps for each class, inside its own numbers: to 10, to 20, to 100, and hundreds. A child starts on the first
  var LADDER = [[0, 1, 9], [2, 3, 4], [4, 5, 6], [6, 7, 8]];
  function grade() { return Math.max(0, Math.min(3, (G.profile && G.profile.grade) | 0)); }
  function anchorTier() {
    var g = G.mathsAt ? Math.max(0, Math.min(3, G.mathsAt() | 0)) : grade();
    return [0, 3, 6, 8][g];
  }
  function maxTier() { return Math.min(LINEAR.length - 1, anchorTier() + 3); }
  function currentTier() {
    var anc = anchorTier();
    return G.brain && G.brain.gameLevel ? G.brain.gameLevel('vippe', { maxTier: maxTier(), anchor: anc }) : anc;
  }
  var CAP = { 9: 10, 3: 20, 4: 20, 6: 100 };   // the four to choose from stay inside the class's numbers too
  function make(step) {
    for (var t = 0; t < 60; t++) { var q = STEPS[step](); q.right = q.right || []; if (q.tray || (q.miss > 1 && !q.right.some(function (r) { return q.left.indexOf(r) >= 0; }))) break; }
    if (!q.tray) {
      var m = q.miss, near = mix([m - 1, m + 1, m - 2, m + 2]), far = mix(m > 12 ? [m - 10, m + 10] : [m + 3, m - 3]), o = [m];
      [far[0], near[0], near[1], far[1], near[2], near[3], m - 4, m + 4].forEach(function (x) { if (x > 0 && x <= (CAP[step] || 999) && o.indexOf(x) < 0 && o.length < 4) o.push(x); });
      q.pick = o.sort(function (a, b) { return a - b; });
    }
    return q;
  }
  G.vippe = { make: make, steps: STEPS.length, ladder: LADDER, ready: function () { return true; } };
  function mates() {
    var own = G.DEX_ORDER.filter(function (id) { return G.isCaught(id) || (G.profile && id === G.profile.starter); });
    return own.length > 1 ? own : G.smallFriends ? G.smallFriends(4) : own;
  }

  function stone(n, act) {
    var b = G.el(act ? 'button' : 'span', 'vp-stone' + (n >= 100 ? ' n3' : n >= 10 ? ' n2' : ''), '<b>' + n + '</b>');
    if (act) { b.type = 'button'; b.dataset.act = act; }
    return b;
  }
  function ask() {
    if (S.done >= ROUNDS) { finish(); return; }
    if (S.log) S.log.ask();
    S.q = make(LINEAR[S.tier]); S.put = []; S.flip = S.done % 2 === 1; S.given = S.flip ? S.sr : S.sl; S.open = S.flip ? S.sl : S.sr; S.over = 0; S.busy = false; S.sum.innerHTML = ''; S.root.classList.remove('is-level');
    S.who = S.who.length > 1 ? S.who : mix(mates()).sort(function (a, b) { return (S.met.indexOf(a) >= 0) - (S.met.indexOf(b) >= 0); });
    [S.fl, S.fr].forEach(function (box) {
      var id = S.who.shift(), form = G.formId(G.profile, id); if (S.met.indexOf(id) < 0) S.met.push(id);
      box.innerHTML = ''; var p = G.picture(form, '', true); box.appendChild(p); box._form = form;
    });
    [S.sl, S.sr].forEach(function (x) { x.innerHTML = ''; x.classList.remove('is-many', 'is-full'); x.classList.toggle('is-open', x === S.open); });
    S.q.left.forEach(function (n) { S.given.appendChild(stone(n)); }); S.q.right.forEach(function (n) { S.open.appendChild(stone(n)); });
    S.tray.innerHTML = '';
    (S.q.tray || S.q.pick).forEach(function (n) {
      var b = stone(n, 'vippe-' + n); G.tap(b, function () { put(n); }, 'none'); S.tray.appendChild(b);
    });
    tilt();
  }
  function put(n) {
    if (S.busy || (!S.q.tray && S.put[0] && S.put[0].n === n)) return;
    if (!S.q.tray) S.put.slice().forEach(function (p) { off(p, true); }); // one stone is missing: a new one takes its place
    else if (S.put.length >= 12) { G.sfx('locked'); S.open.classList.remove('is-full'); void S.open.offsetWidth; S.open.classList.add('is-full'); return; }
    var b = stone(n, 'vippe-off'), it = { n: n, el: b }; b.classList.add('is-in');
    G.tap(b, function () { if (!S.busy) off(it); }, 'none');
    S.open.appendChild(b); S.put.push(it); S.open.classList.toggle('is-many', S.put.length > 5); G.sfx('pick'); tilt(true);
  }
  function off(it, quiet) {
    var i = S.put.indexOf(it); if (i < 0) return;
    S.put.splice(i, 1); it.el.remove(); S.open.classList.toggle('is-many', S.put.length > 5); if (!quiet) { G.sfx('unpick'); tilt(); }
  }
  // what lies on the open side, whichever side that is
  function right() { return S.q.right.concat(S.put.map(function (p) { return p.n; })); }
  function tilt(added) {
    var l = sum(S.q.left), r = sum(right()), d = r - l, a = d ? (d > 0 ? 1 : -1) * (2.5 + 9 * Math.min(1, Math.abs(d) / Math.max(4, l * 0.7))) : 0;
    if (S.flip) a = -a;
    S.plank.style.transform = 'rotate(' + a.toFixed(2) + 'deg)';
    S.mark.textContent = d === 0 ? '=' : grade() === 0 ? '' : (d < 0) !== S.flip ? '>' : '<'; S.mark.classList.toggle('is-eq', d === 0);
    // what counts as a try that missed: too much on, or (one stone is missing) any stone that was not the one
    if (added && (S.q.tray ? d > 0 : d !== 0)) {
      var t = S.q.tray ? null : S.tray.querySelector('[data-act="vippe-' + S.put[0].n + '"]');
      if (!t || !t.classList.contains('is-tried')) S.over++;   // the same wrong stone again is one miss
      if (t) t.classList.add('is-tried');
    }
    if (d === 0) level();
  }
  function level() {
    S.busy = true; S.root.classList.add('is-level'); G.sfx('right');
    // the same thing in signs, once it is true: 13 = 10 + 3
    var sides = [S.q.left.join(' + '), right().join(' + ')]; if (S.flip) sides.reverse();
    S.sum.innerHTML = '<b>' + sides[0] + '</b><i>=</i><b>' + sides[1] + '</b>'; var len = S.sum.textContent.length; S.sum.classList.toggle('is-long', len > 19); S.sum.classList.toggle('is-longer', len > 32);
    [S.fl, S.fr].forEach(function (box) { var o = G.creaturePoses(box._form); if (o && o.happy) { var im = box.querySelector('img'); if (im) { var n = new Image(); n.onload = function () { im.src = n.src; }; n.src = o.happy; } } });
    S.stars.children[S.done].classList.add('on'); S.done++;
    // Unified adaptive difficulty & Category XP: persisted across reloads and anchored to brain.js
    var prevTier = S.tier, clean = S.over === 0, hi = maxTier();
    if (G.brain && G.brain.recordGame) {
      var res = G.brain.recordGame({
        game: 'vippe', topic: 'tal', maxTier: hi, anchor: anchorTier(),
        clean: clean, slips: S.over, hinted: false, upAfter: 2,
        today: G.today()
      });
      S.tier = res.tierAfter;
      G.save();
    } else {
      if (clean) S.tier = Math.min(hi, S.tier + 1); else if (S.over > 1) S.tier = Math.max(0, S.tier - 1);
    }
    if (S.log) S.log.round({ grade: S.grade, step: prevTier, step_after: S.tier, slips: S.over });
    var my = S; S.timer = setTimeout(function () { if (S === my) ask(); }, G.fast ? 60 : 2600);
  }
  function finish() { var b = S.back; if (S.log) S.log.end(true); G.playEnd(S.root, S.met.slice(0, 5), function () { G.go('vippe', { back: b, again: true }); }); }
  (G.smallGames = G.smallGames || []).push({ id: 'vippe', cls: 'vp-open', icon: '<i></i>', label: 'vippe.head', ready: G.vippe.ready });
  G.screens.vippe = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'camp';
      if (!G.vippe.ready()) { G.go(back); return; }
      var g = grade(), t0 = currentTier();
      S = { root: root, done: 0, met: [], who: [], back: back, grade: g, tier: t0, log: G.miniLog ? G.miniLog('vippe', { back: back, grade: g, step: t0, again: !!(params && params.again) }) : null };
      G.music('camp');
      root.appendChild(G.el('div', 'bg vp-bg'));
      root.appendChild(G.el('div', 'vp-stump'));
      var P = S.plank = G.el('div', 'vp-plank');
      S.fl = G.el('div', 'vp-mate is-l'); S.fr = G.el('div', 'vp-mate is-r'); S.sl = G.el('div', 'vp-pile is-l'); S.sr = G.el('div', 'vp-pile is-r');
      [S.fl, S.fr, S.sl, S.sr].forEach(function (x) { P.appendChild(x); }); root.appendChild(P);
      S.mark = G.el('div', 'vp-mark'); root.appendChild(S.mark);
      S.sum = G.el('div', 'vp-sum'); root.appendChild(S.sum);
      S.tray = G.el('div', 'vp-tray'); root.appendChild(S.tray);
      S.stars = G.playStars(root, ROUNDS);
      G.homeButton(root, function () { G.go(back); });
      ask(); G.say(G.t('vippe.head'));
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); clearTimeout(S.timer); } S = null; }
  };
})();
