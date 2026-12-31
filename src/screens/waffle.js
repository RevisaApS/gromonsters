/* Share the waffle (28 December 2026, the five harder steps 31 December): two or three friends, one waffle, a plate each. A finger drawn along the lines between the
   squares breaks it; the pieces hop onto the plates. The same on all: they eat. Not the same: the number on each plate says so,
   the one with less looks up, and the child breaks a piece again or moves one over. Nothing is wrong and nothing is counted.
   A finger that starts on a piece: a short pull breaks it, pressing and holding or pulling it off the plate moves it.
   The two friends are from the child's own team when it has two or more on it, else a fixed pair for each round.
   Two equal piles, half and double (9 + 9 = 18), and later sharing in three. More squares are not harder, since one break in the
   middle is found by eye, so from step 2 the middle is wrong (STEPS): an uneven waffle, a friend who already has some, both, three
   friends, and three with one of the others. Two right in a row: the next step, whatever his class. Two bad breaks in one waffle:
   the step before. His class only says where he starts. Tests: test/waffle-steps.mjs (every waffle), test/waffle.cjs (the finger).
   One of the small games in the camp that grows; ?try=new-waffle opens it alone. Nothing is saved here.
   The squares, the breaks and the numbers are worked out here; the painted pictures (assets/waffle/) only lend their look. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({ da: { 'waffle.head': 'Del vaflen, så de får lige meget.' }, en: { 'waffle.head': 'Share the waffle so they get the same.' } });

  var DIR = 'assets/waffle/', ROUNDS = 5, S = null, X = 1.5, visit = 0;       // X: the tablet draws 1.5 dots for each of ours
  var TILT = .7, PAD = 16, TWO = [{ x: 260, y: 705 }, { x: 1018, y: 705 }], THREE = [{ x: 225, y: 712 }, { x: 640, y: 712 }, { x: 1055, y: 712 }], PLATE = TWO;  // the table is seen from a little above; the plates are in the picture
  var HOLD = 380, REACH = 225;   // how long a still finger waits before the piece comes loose, and how far from the middle of its plate a pull still breaks

  // one row of text for each row of squares: # is a square, a space is none. w: how wide a square is. The first of each is for the first visit.
  // One list for each step, with five rounds of two waffles each. n: how many friends (2 when left out). has: squares already on plate `at`.
  // A waffle never has more than 20 squares, the ones on the plate counted. The number of a step is what a save holds (st.mg.waffle.tier):
  // 0 to 3 were four sizes until 0.18.1, so a child who had come to the largest goes on at step 3, and nothing in a save is changed
  var STEPS = [
    [   // 0: 4 to 10 squares, two friends
      [{ w: 104, m: ['##', '##'] }, { w: 104, m: ['##', '##', '##'] }],
      [{ w: 104, m: ['####', '####'] }, { w: 92, m: ['######'] }],
      [{ w: 74, m: ['##########'] }, { w: 84, m: ['########'] }],
      [{ w: 92, m: ['##  ', '####', '  ##'] }, { w: 92, m: ['#   ', '####', '####', '   #'] }],
      [{ w: 92, m: ['####', '#  #', '####'] }, { w: 92, m: ['#  #', '####', '#  #'] }]
    ],
    [   // 1: 8 to 18
      [{ w: 104, m: ['####', '####'] }, { w: 92, m: ['######', '######'] }],
      [{ w: 88, m: ['######', '######', '######'] }, { w: 92, m: ['####', '####', '####'] }],
      [{ w: 84, m: ['########', '########'] }, { w: 74, m: ['##########'] }],
      [{ w: 88, m: ['##   ', '#####', '#####'] }, { w: 88, m: ['#####', '#####', '   ##'] }],
      [{ w: 88, m: ['######', '##  ##', '######'] }, { w: 92, m: ['####', '#  #', '####'] }]
    ],
    [   // 2: an uneven waffle. The middle by eye is wrong, so he counts
      [{ w: 88, m: ['  ####', '######', '    ##'] }, { w: 92, m: ['#### ', '#####', '###  '] }],
      [{ w: 88, m: ['######', '####  ', '##    '] }, { w: 84, m: ['###    ', ' ######', '#######'] }],
      [{ w: 84, m: ['##    ', '####  ', '######', '####  '] }, { w: 84, m: ['  ####', '   ###', '######', '   ###'] }],
      [{ w: 92, m: [' ####', '  ###', '#####'] }, { w: 84, m: ['#######', '####   ', ' ##### '] }],
      [{ w: 84, m: ['####   ', '#######', '#######'] }, { w: 84, m: ['##    ', ' #### ', '######', '##    '] }]
    ],
    [   // 3: one friend already has some. All of them, what each gets, and how many are missing
      [{ w: 92, m: ['#####', '#####'], has: 2, at: 0 }, { w: 92, m: ['###', '###', '###'], has: 3, at: 1 }],
      [{ w: 92, m: ['######', '######'], has: 4, at: 1 }, { w: 100, m: ['####', '####'], has: 4, at: 0 }],
      [{ w: 74, m: ['##########'], has: 4, at: 0 }, { w: 92, m: ['####', '####', '####'], has: 6, at: 1 }],
      [{ w: 84, m: ['#######', '#######'], has: 6, at: 1 }, { w: 80, m: ['########', '########'], has: 4, at: 0 }],
      [{ w: 88, m: ['#####', '#####', '#####'], has: 3, at: 0 }, { w: 92, m: ['#####', '#####'], has: 6, at: 1 }]
    ],
    [   // 4: both: one has some, and the waffle is uneven
      [{ w: 88, m: ['  ####', '######', '##    '], has: 4, at: 1 }, { w: 92, m: ['  ###', ' ##  ', '#####'], has: 4, at: 0 }],
      [{ w: 88, m: ['##    ', ' #####', '######'], has: 3, at: 0 }, { w: 92, m: ['#####', ' ##  ', ' ####'], has: 3, at: 1 }],
      [{ w: 88, m: ['####  ', '  ### ', '######'], has: 5, at: 1 }, { w: 88, m: ['######', '   ## ', '  ####'], has: 2, at: 0 }],
      [{ w: 88, m: ['######', ' #### ', '   ## ', '   ## '], has: 2, at: 0 }, { w: 88, m: [' #####', '   ###', '######'], has: 2, at: 1 }],
      [{ w: 84, m: ['###### ', '#######', '  ##   '], has: 3, at: 1 }, { w: 84, m: ['#### ', '  ## ', '#####', '  ###'], has: 6, at: 0 }]
    ],
    [   // 5: three friends, at least two breaks: sharing by hand, before "begyndende division"
      [{ n: 3, w: 74, m: ['######', '######'] }, { n: 3, w: 80, m: ['###', '###', '###'] }],
      [{ n: 3, w: 74, m: ['#####', '#####', '#####'] }, { n: 3, w: 70, m: ['#########'] }],
      [{ n: 3, w: 74, m: ['####', '####', '####'] }, { n: 3, w: 66, m: ['#########', '#########'] }],
      [{ n: 3, w: 56, m: ['###', '###', '###', '###', '###'] }, { n: 3, w: 74, m: ['######', '######', '######'] }],
      [{ n: 3, w: 58, m: ['############'] }, { n: 3, w: 66, m: ['###', '###', '###', '###'] }]
    ],
    [   // 6: three friends, and the waffle is uneven or one has some
      [{ n: 3, w: 74, m: ['####  ', '######', '##    '] }, { n: 3, w: 74, m: ['######', '######'], has: 3, at: 0 }],
      [{ n: 3, w: 74, m: ['  ####', '##### ', '###   '] }, { n: 3, w: 74, m: ['   ###', '######', '  ### '], has: 3, at: 2 }],
      [{ n: 3, w: 74, m: [' #####', '######', ' #### '] }, { n: 3, w: 74, m: ['#### ', ' ####', ' ##  '], has: 2, at: 0 }],
      [{ n: 3, w: 74, m: ['  #####', '#######', '###    '], has: 3, at: 2 }, { n: 3, w: 74, m: ['####  ', '######', ' #### '], has: 4, at: 0 }],
      [{ n: 3, w: 74, m: ['####   ', '#######', '#######'] }, { n: 3, w: 74, m: ['######', '####  ', '  ####'], has: 4, at: 2 }]
    ]
  ];
  // who sits at the table, where its feet are in its picture (0 to 1) and how wide the picture is shown: the feet are always behind the table
  var PAIRS = [['kobbi', 'mosli'], ['rimo', 'crabbi'], ['elko', 'lovi'], ['paddo', 'gnisti'], ['boblo', 'kvisti']];
  var FEET = { kobbi: [.86, 480], mosli: [.84, 520], rimo: [.91, 450], crabbi: [.81, 500], elko: [.92, 440], lovi: [.91, 450], paddo: [.92, 430], gnisti: [.81, 500], boblo: [.9, 440], kvisti: [.92, 430] };

  // anyone else (his own team, also grown): the lowest foot in the list of the 3D pictures, or a little above the bottom for one that floats
  function feet(id) { var f = (window.CAST_FEET || {})[id] || []; return FEET[id] || [f.length ? Math.max.apply(null, f.map(function (q) { return q[1]; })) : .88, 470]; }
  // who sits here this round: from the team when it is large enough, in turn when there are more of them. Read, never changed
  function pair(i) {
    var t = (G.profile.team || []).filter(Boolean), n = t.length; if (n < 2) return PAIRS[i];
    return [t[i % n], t[(i + 1) % n]];
  }
  function trio(i) { var t = (G.profile.team || []).filter(Boolean), n = t.length; return n < 3 ? PAIRS[i].concat(PAIRS[(i + 1) % 5][0]) : [t[i % n], t[(i + 1) % n], t[(i + 2) % n]]; }

  function el(c, p, h) { var e = G.el('div', c, h); if (p) p.appendChild(e); return e; }
  function anim(e, f, o) { if (G.isStill()) return null; try { return e.animate(f, o); } catch (x) { return null; } }
  function later(f, ms) { var v = S; S.timers.push(setTimeout(function () { if (S === v) f(); }, G.fast ? ms / 12 : ms)); }
  function pluck(m) { try { G.audio.pluck(m); } catch (e) { /* no sound */ } }

  /* ---------- the waffle as squares ---------- */
  // a cut lies on one side of a square: 'v r c' is the line left of square (r, c), 'h r c' the line above it
  function has(cells, r, c) { return cells.some(function (q) { return q[0] === r && q[1] === c; }); }
  function parts(cells, cuts) {
    var left = cells.slice(), out = [];
    while (left.length) {
      var part = [left.shift()];
      for (var i = 0; i < part.length; i++) {
        var r = part[i][0], c = part[i][1];
        [[r, c + 1, 'v' + r + ' ' + (c + 1)], [r, c - 1, 'v' + r + ' ' + c], [r + 1, c, 'h' + (r + 1) + ' ' + c], [r - 1, c, 'h' + r + ' ' + c]].forEach(function (n) {
          if (cuts[n[2]]) return;
          for (var k = 0; k < left.length; k++) if (left[k][0] === n[0] && left[k][1] === n[1]) { part.push(left.splice(k, 1)[0]); return; }
        });
      }
      out.push(part);
    }
    return out;
  }
  // the two squares on either side of a line, and the lines a walk from corner to corner follows
  function sides(k) { var a = k.slice(1).split(' '), r = +a[0], c = +a[1]; return k[0] === 'v' ? [[r, c - 1], [r, c]] : [[r - 1, c], [r, c]]; }
  function lines(path) { var o = []; for (var i = 1; i < path.length; i++) { var a = path[i - 1], b = path[i]; o.push(a[1] === b[1] ? 'v' + Math.min(a[0], b[0]) + ' ' + a[1] : 'h' + a[0] + ' ' + Math.min(a[1], b[1])); } return o; }
  function inside(cells, k) { return sides(k).every(function (q) { return has(cells, q[0], q[1]); }); }
  function join(cuts, more) { var o = {}; Object.keys(cuts).concat(more).forEach(function (k) { o[k] = 1; }); return o; }

  /* ---------- a piece: one drawing, moved as a whole ---------- */
  function piece(cells, cuts, side) {
    var p = { cells: cells, cuts: {}, side: side, k: 1, x: 0, y: 0 };
    p.r = Math.min.apply(null, cells.map(function (q) { return q[0]; })); p.c = Math.min.apply(null, cells.map(function (q) { return q[1]; }));
    p.R = Math.max.apply(null, cells.map(function (q) { return q[0]; })) + 1 - p.r; p.C = Math.max.apply(null, cells.map(function (q) { return q[1]; })) + 1 - p.c;
    Object.keys(cuts).forEach(function (k) { if (inside(cells, k)) p.cuts[k] = 1; });   // a break that did not go all the way through stays
    p.el = document.createElement('canvas'); p.el.className = 'wf-piece'; S.box.appendChild(p.el);
    var w = p.C * S.w + PAD * 2, h = p.R * S.h + PAD * 2 + S.t; p.el.width = Math.round(w * X); p.el.height = Math.round(h * X); p.el.style.width = w + 'px'; p.el.style.height = h + 'px';
    draw(p, cells); S.pieces.push(p); return p;
  }
  function draw(p, cells) {
    var g = p.el.getContext('2d'), w = S.w, h = S.h, t = S.t; g.setTransform(X, 0, 0, X, 0, 0); g.clearRect(0, 0, 9999, 9999); if (!cells.length) return;
    function at(q) { return [PAD + (q[1] - p.c) * w, PAD + (q[0] - p.r) * h]; }
    function body(dy, col, fat) { g.fillStyle = g.strokeStyle = col; g.lineWidth = fat; g.lineJoin = 'round'; g.beginPath(); cells.forEach(function (q) { var a = at(q); g.rect(a[0], a[1] + dy, w, h); }); g.fill(); g.stroke(); }
    body(t + 6, 'rgba(70,36,8,.22)', 20);
    for (var i = t; i > 0; i -= 2) { var f = 1 - i / t; body(i, 'rgb(' + Math.round(140 + 62 * f) + ',' + Math.round(76 + 56 * f) + ',' + Math.round(20 + 32 * f) + ')', 15); }
    body(0, '#f0bd6c', 15); body(1.5, '#dc9c49', 12);
    var n = S.squares.width / 3;
    cells.forEach(function (q) { var a = at(q); g.drawImage(S.squares, (q[1] % 3) * n, (q[0] % 3) * n, n, n, a[0] - .4, a[1] - .4, w + .8, h + .8); });
    Object.keys(p.cuts).forEach(function (k) {   // a slit
      var s = k.slice(1).split(' '), a = at([+s[0], +s[1]]); g.lineCap = 'round';
      [['#5d2f0c', 6, 0], ['#f3c67c', 2, 4]].forEach(function (l) { g.strokeStyle = l[0]; g.lineWidth = l[1]; g.beginPath(); if (k[0] === 'v') { g.moveTo(a[0] + l[2], a[1]); g.lineTo(a[0] + l[2], a[1] + h); } else { g.moveTo(a[0], a[1] + l[2]); g.lineTo(a[0] + w, a[1] + l[2]); } g.stroke(); });
    });
  }
  function to(p, x, y, k) { p.x = x; p.y = y; p.k = k; p.el.style.transform = move(p); p.el.style.zIndex = p.held ? 900 : Math.round(y); }
  function move(p, dx, dy) { return 'translate3d(' + (p.x - PAD * p.k + (dx || 0)).toFixed(1) + 'px,' + (p.y - PAD * p.k + (dy || 0)).toFixed(1) + 'px,0) scale(' + p.k.toFixed(3) + ')'; }
  function hop(p, x, y, k, ms, high) {
    var from = p.el.style.transform, ox = p.x, oy = p.y; to(p, x, y, k); var end = move(p); if (Math.abs(ox - x) + Math.abs(oy - y) < 2) return;
    anim(p.el, [{ transform: from, easing: 'cubic-bezier(.2,.6,.5,1)' }, { transform: move({ x: (ox + x) / 2, y: Math.min(oy, y) - high, k: k * 1.06 }), easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: end }], ms);
  }
  function gone(p) { p.el.remove(); S.pieces.splice(S.pieces.indexOf(p), 1); }

  /* ---------- on the plates ---------- */
  function on(side) { return S.pieces.filter(function (p) { return p.side === side; }); }
  function count(side) { return on(side).reduce(function (n, p) { return n + p.cells.length; }, 0); }
  // rows of pieces from the front of the plate and back; all plates always show squares of one size, or 9 and 9 would not look the same
  function rows(side, k) {
    var out = [], row = null;
    on(side).sort(function (a, b) { return a.x - b.x; }).forEach(function (p) { var w = p.C * S.w * k; if (!row || row.w + w + 14 > (S.n === 3 ? 330 : 410)) { row = { w: -14, h: 0, p: [] }; out.push(row); } row.p.push(p); row.w += w + 14; row.h = Math.max(row.h, (p.R * S.h + S.t) * k + 6); });
    out.h = out.reduce(function (n, r) { return n + r.h; }, 0); return out;
  }
  function settle(ms, quiet) {   // quiet: only what a friend already has, before he begins
    for (var k = .76, all; k > .42; k -= .06) { all = PLATE.map(function (_, i) { return rows(i, k); }); if (Math.max.apply(null, all.map(function (r) { return r.h; })) <= (S.n === 3 ? 160 : 196) && (S.n < 3 || all.every(function (r) { return r.every(function (l) { return l.w <= 390; }); }))) break; }   // three plates lie close: a long piece is shown smaller
    all.forEach(function (rs, side) {
      var y = PLATE[side].y + Math.min(58, rs.h / 2);
      rs.forEach(function (r) { var x = PLATE[side].x - r.w / 2; r.p.forEach(function (p) { hop(p, x, y - (p.R * S.h + S.t) * k, k, ms, ms > 300 ? 90 : 24); x += p.C * S.w * k + 14; }); y -= r.h; });
    });
    later(quiet ? tell : judge, ms + 60);
  }
  function sizes(ps) { return ps.map(function (p) { return p.cells.length; }); }
  function counts() { return PLATE.map(function (_, i) { return count(i); }); }
  function tell() {   // the number on each plate
    var n = counts(); S.badge.forEach(function (b, i) { b.textContent = n[i] || ''; b.classList.toggle('is-in', n[i] > 0); if (n[i] !== S.was[i] && n[i]) anim(b, [{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); }); S.was = n; return n;
  }
  // can pieces of these sizes be laid out so everyone gets the same, without breaking one more?
  function even(sizes, n) {
    var each = sizes.reduce(function (s, v) { return s + v; }, 0) / n, got = [], list = sizes.slice().sort(function (a, b) { return b - a; }); for (var i = 0; i < n; i++) got.push(0);
    return (function lay(i) {
      if (i === list.length) return true;
      for (var j = 0; j < n; j++) { if (got[j] + list[i] > each || got.indexOf(got[j]) < j) continue; got[j] += list[i]; if (lay(i + 1)) return true; got[j] -= list[i]; }
      return false;
    })(0);
  }
  // is he on the way? The pieces can be shared as they are, or there is a break to go (three friends take two) and one piece is just what somebody needs
  // fresh: the pieces broken off the waffle, without what a friend already had
  function onWay(sizes, breaks, fresh) { var each = S.total / S.n; return even(sizes, S.n) || (breaks < S.n - 1 && fresh.some(function (v) { return v === each || v === each - S.own; })); }
  function judge() {
    var n = tell(), low = Math.min.apply(null, n); S.busy = false; G.sfx('step'); S.moves++;
    // only a break can be a slip: moving a piece, thinking and the first break of two cost nothing
    if (S.broke) { S.broke = false; if (!onWay(sizes(S.pieces), S.breaks, sizes(S.pieces.filter(function (p) { return !p.own; })))) S.slips++; }
    if (!S.whole && n.every(function (v) { return v === low; })) { win(low); return; }
    n.forEach(function (v, i) { face(i, v === low ? 'hurt' : ''); }); hintIn(5200);
  }

  /* ---------- the friends ---------- */
  function seat(side, id) {
    var m = el('wf-mate is-' + (side === S.n - 1 ? 'r' : 'l'), S.back), o, inn = el('wf-in', m), f; id = G.formId(G.profile, id); o = G.creaturePoses(id) || {}; m.dataset.id = id; f = feet(id); var three = S.n === 3, z = Math.round(f[1] * (three ? .8 : 1)), x = (three ? PLATE[side].x : side ? 974 : 306) - z / 2; m.style.cssText = 'width:' + z + 'px;height:' + z + 'px;top:' + Math.round((three ? 505 : 532) - f[0] * z) + 'px;left:' + x + 'px';
    [['', G.creatureImg(id)], ['hurt', o.hurt], ['happy', o.happy]].forEach(function (q) { var i = new Image(); i.alt = ''; i.draggable = false; i.dataset.face = q[0]; i.src = q[1] || G.creatureImg(id); if (!q[0]) i.className = 'on'; inn.appendChild(i); });
    anim(m, [{ transform: 'translateY(360px)' }, { transform: 'translateY(-16px)', offset: .75 }, { transform: 'none' }], { duration: 560, delay: side * 90, easing: 'ease-out', fill: 'backwards' }); return m;
  }
  function face(side, f) {
    var m = S.mates[side]; if (m._f === f) return; m._f = f; [].forEach.call(m.querySelectorAll('img'), function (i) { i.classList.toggle('on', i.dataset.face === f); });
    if (f) anim(m.firstChild, f === 'happy' ? [{ transform: 'none' }, { transform: 'translateY(-46px)' }, { transform: 'none' }, { transform: 'translateY(-24px)' }, { transform: 'none' }] : [{ transform: 'none' }, { transform: 'translateY(8px) rotate(5deg)' }, { transform: 'translateY(-10px) rotate(-3deg)' }, { transform: 'none' }], { duration: f === 'happy' ? 800 : 520, easing: 'ease-in-out' });
  }

  /* ---------- the finger ---------- */
  function pt(e) { var r = S.stage; return [(e.clientX - r.left) / G.scale, (e.clientY - r.top) / G.scale]; }
  function cell(p, x, y) { return [(y - p.y) / (S.h * p.k), (x - p.x) / (S.w * p.k)]; }                      // where a point lies, in squares from the piece's corner
  function onto(p, x, y) { var q = cell(p, x, y); return has(p.cells, Math.floor(q[0]) + p.r, Math.floor(q[1]) + p.c); }
  function grab(x, y) {   // the piece under the finger; a small one is easier to hit than it looks (at least 64 across)
    var best = null, d0 = 1e9;
    S.pieces.forEach(function (p) {
      var w = p.C * S.w * p.k, h = (p.R * S.h + S.t) * p.k, mx = Math.max(0, (66 - w) / 2), my = Math.max(0, (66 - h) / 2), d = Math.abs(x - p.x - w / 2) + Math.abs(y - p.y - h / 2);
      var hit = onto(p, x, y) || onto(p, x, y - S.t * p.k) || ((mx || my) && x > p.x - mx && x < p.x + w + mx && y > p.y - my && y < p.y + h + my);
      if (hit && d < d0) { best = p; d0 = d; }
    });
    return best;
  }
  // On a piece the finger can mean two things. It breaks while it stays over the plate, with the dots showing where; it moves the
  // piece once it has held still for a moment or has pulled off the plate. A single square can only be moved
  // The newest touch that starts at a piece is the one that counts, so a palm that rests on the table is in nobody's way. A touch out
  // on the table counts only while no other finger is at work: it may be on its way in
  function near(q) { return S.pieces.some(function (p) { return q[0] > p.x - 60 && q[0] < p.x + p.C * S.w * p.k + 60 && q[1] > p.y - 60 && q[1] < p.y + (p.R * S.h + S.t) * p.k + 60; }); }
  function idle(f) { return !f.on && !f.cut && !f.went; }
  function drop() {   // the finger before it lets go, and its piece lies where it lay
    var f = S.f; clearTimeout(f.t); f.on = f.cut = f.ks = null; f.path = null; dashes(); S.f = null; S.tip.classList.remove('is-in');
    if (f.p) { f.p.held = false; hop(f.p, f.x, f.y, f.k, 200, 0); }
  }
  function down(e) {
    if (!S || S.busy || e.target.closest('button')) return;
    S.stage = document.getElementById('stage').getBoundingClientRect(); var q = pt(e), at = near(q), p, f; if (S.f && !at && !idle(S.f)) return;
    if (S.f) drop(); if (at) hintOff(); p = grab(q[0], q[1]); if (p && p.side < 0) p = null; if (p && S.whole) { G.sfx('unpick'); hintIn(5200); return; }   // what a friend already has stays until the waffle is broken
    f = S.f = { id: e.pointerId, last: q, from: q, on: p, p: null, path: null }; try { S.root.setPointerCapture(e.pointerId); } catch (x) { /* a made-up finger */ }
    if (p && p.cells.length === 1) { lift(); return; }
    S.tip.style.transform = 'translate3d(' + q[0] + 'px,' + q[1] + 'px,0)'; if (at) S.tip.classList.add('is-in');
    if (p) f.t = setTimeout(function () { if (S && S.f === f && !f.p && !f.went) lift(); }, HOLD); else trace(q);
  }
  // the piece comes loose and sits under the finger from now on
  function lift() {
    var f = S.f, p = f.p = f.on, was = p.el.style.transform; clearTimeout(f.t); S.tip.classList.remove('is-in'); f.ks = null; dashes();
    p.held = true; f.dx = p.x - f.from[0]; f.dy = p.y - f.from[1]; f.x = p.x; f.y = p.y; f.k = p.k; carry(f); G.sfx('pick');
    anim(p.el, [{ transform: was }, { transform: p.el.style.transform }], { duration: 130, easing: 'ease-out' });
  }
  function carry(f) { var k = f.k * 1.1; to(f.p, f.last[0] + f.dx * 1.1, f.last[1] + f.dy * 1.1 - 14, k); }
  function drag(e) {
    var f = S && S.f; if (!f || e.pointerId !== f.id) return; var q = pt(e), a = f.last;
    if (f.p) { f.last = q; carry(f); return; }
    if (f.on) {
      f.last = q; if (Math.hypot(q[0] - f.from[0], q[1] - f.from[1]) > 12) f.went = true;
      if (Math.abs(q[0] - PLATE[f.on.side].x) > (S.n === 3 ? 196 : REACH) || q[1] < Math.min(PLATE[f.on.side].y - 190, f.on.y - 60)) { lift(); return; }
    }
    if (!f.went && Math.hypot(q[0] - f.from[0], q[1] - f.from[1]) > 12) { f.went = true; hintOff(); S.tip.classList.add('is-in'); }
    S.tip.style.transform = 'translate3d(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px,0)';
    if (f.on) { var ks = pull(f.on, f.from, q), id = String(ks); if (ks && id !== f.was) pluck(60); f.was = id; f.ks = ks; dashes(); return; }
    // a quick finger skips: walk the way between
    var n = Math.max(1, Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 8)); for (var i = 1; i <= n; i++) trace([a[0] + (q[0] - a[0]) * i / n, a[1] + (q[1] - a[1]) * i / n]);
    f.last = q; dashes();
  }
  // A short pull that starts on a piece breaks it at one straight line, all the way through: the line the finger runs along, or,
  // when it runs through the middle of the squares, the last line it went across. null: not far enough, or no line there
  function pull(p, from, q) {
    var dx = q[0] - from[0], dy = q[1] - from[1]; if (Math.hypot(dx, dy) < 24) return null;
    var a = cell(p, from[0], from[1]), b = cell(p, q[0], q[1]), m = Math.abs(dy) > Math.abs(dx) ? 0 : 1, o = 1 - m, size = [p.R, p.C], mid = (a[o] + b[o]) / 2, near = Math.round(mid), ks, n;
    if (Math.abs(mid - near) < .32 && near > 0 && near < size[o]) { ks = run(p, o, near, Math.floor((a[m] + b[m]) / 2)); if (ks) return ks; }
    n = b[m] > a[m] ? Math.floor(b[m]) : Math.ceil(b[m]); n = Math.max(1, Math.min(size[m] - 1, n));
    if (Math.min(a[m], b[m]) >= n || Math.max(a[m], b[m]) <= n) return null;
    return run(p, m, n, Math.floor(mid));
  }
  // line n of a piece (across: 0, down: 1), as far as it goes on both sides of square i
  function run(p, m, n, i) {
    function key(j) { return m ? 'v' + (j + p.r) + ' ' + (n + p.c) : 'h' + (n + p.r) + ' ' + (j + p.c); }
    function open(j) { var k = key(j); return !p.cuts[k] && inside(p.cells, k); }
    i = Math.max(0, Math.min((m ? p.R : p.C) - 1, i)); if (!open(i)) return null; var a = i, b = i, ks = []; while (open(a - 1)) a--; while (open(b + 1)) b++; for (; a <= b; a++) ks.push(key(a)); return ks;
  }
  // the break follows the lines: from corner to corner, straight on while the finger is roughly on the line, round a bend when it clearly turns
  function trace(q) {
    var f = S.f;
    if (!f.cut) {
      f.cut = S.pieces.filter(function (p) { return (!S.whole || p.side < 0) && p.cells.length > 1 && onto(p, q[0], q[1]); })[0]; if (!f.cut) return;
      var s = cell(f.cut, q[0], q[1]); f.path = [[Math.round(s[0]), Math.round(s[1])]]; f.ax = -1;
    }
    var p = f.cut, u = cell(p, q[0], q[1]), path = f.path; u = [Math.max(0, Math.min(p.R, u[0])), Math.max(0, Math.min(p.C, u[1]))];
    for (var g = 0; g < 40; g++) {
      var v = path[path.length - 1], d = [u[0] - v[0], u[1] - v[1]], ax = f.ax;
      if (ax < 0 || Math.abs(d[ax]) < .55) { var o = ax < 0 ? (Math.abs(d[0]) > Math.abs(d[1]) ? 0 : 1) : 1 - ax; if (Math.abs(d[o]) < (ax < 0 ? .5 : .8)) return; ax = o; }
      var n = v.slice(); n[ax] += d[ax] > 0 ? 1 : -1;
      var back = -1; path.forEach(function (w, i) { if (w[0] === n[0] && w[1] === n[1]) back = i; });   // the finger went back: so does the break
      if (back >= 0) { path.length = back + 1; f.ax = back ? (path[back][0] === path[back - 1][0] ? 1 : 0) : -1; } else { path.push(n); f.ax = ax; pluck(50 + Math.min(24, path.length * 2)); }
    }
  }
  function real(p, path) { return lines(path.map(function (v) { return [v[0] + p.r, v[1] + p.c]; })).filter(function (k) { return inside(p.cells, k); }); }
  function dashes() {
    var f = S.f, p = f.on || f.cut, ks = f.on ? f.ks || [] : f.cut ? real(f.cut, f.path) : [];
    for (var i = 0; i < Math.max(ks.length, S.dash.length); i++) {
      var d = S.dash[i] || (S.dash[i] = el('wf-dash', S.box)), k = ks[i]; if (d._k === k) continue; d._k = k; d.classList.toggle('is-in', !!k); if (!k) continue;
      var s = k.slice(1).split(' '), x = p.x + (s[1] - p.c) * S.w * p.k, y = p.y + (s[0] - p.r) * S.h * p.k, v = k[0] === 'v';
      d.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + (v ? 90 : 0) + 'deg) scaleX(' + ((v ? S.h : S.w) * p.k / 100).toFixed(3) + ')';
    }
  }
  function up(e) {
    var f = S && S.f; if (!f || e.pointerId !== f.id) return; S.tip.classList.remove('is-in'); clearTimeout(f.t);
    if (f.p) {
      var p = f.p, side = PLATE.map(function (q, i) { return [Math.abs(f.last[0] - q.x), i]; }).sort(function (a, b) { return a[0] - b[0]; })[0][1], far = Math.hypot(f.last[0] - f.from[0], f.last[1] - f.from[1]) > 12; p.held = false; S.f = null;
      if (e.type === 'pointercancel' || !far || side === p.side) { hop(p, f.x, f.y, f.k, 200, 0); G.sfx('unpick'); hintIn(5200); return; }
      p.k = f.k; p.side = side; S.busy = true; settle(260); return;
    }
    var cut = f.on || f.cut, ks = e.type === 'pointercancel' ? null : f.on ? f.ks : cut ? broken(cut, f.path) : null; f.path = f.path || []; S.dash.forEach(function (d) { d._k = undefined; d.classList.remove('is-in'); }); S.f = null;
    if (!ks) { hintIn(5200); return; }
    snap(cut, ks);
  }
  // what the finger's walk breaks. It may stop one square short at either end. null: nothing
  function broken(p, path) {
    if (path.length < 2) return null;
    var a = path[0], b = path[1], y = path[path.length - 2], z = path[path.length - 1], pre = [2 * a[0] - b[0], 2 * a[1] - b[1]], post = [2 * z[0] - y[0], 2 * z[1] - y[1]];
    var ways = [path, path.concat([post]), [pre].concat(path), [pre].concat(path, [post])];
    for (var i = 0; i < 4; i++) { var ks = real(p, ways[i]); if (ks.length && parts(p.cells, join(p.cuts, ks)).length > 1) return ks; }
    // through one side of a ring: a slit from edge to edge, and the waffle still hangs together
    ks = real(p, path); function edge(v) { return !(has(p.cells, v[0] + p.r, v[1] + p.c) && has(p.cells, v[0] + p.r - 1, v[1] + p.c) && has(p.cells, v[0] + p.r, v[1] + p.c - 1) && has(p.cells, v[0] + p.r - 1, v[1] + p.c - 1)); }
    var run = path.filter(function (v, i) { return (i && real(p, [path[i - 1], v]).length) || (i < path.length - 1 && real(p, [v, path[i + 1]]).length); });
    return run.length > 1 && edge(run[0]) && edge(run[run.length - 1]) ? ks : null;
  }
  function snap(p, ks) {
    var cuts = join(p.cuts, ks), ps = parts(p.cells, cuts); G.sfx('snap'); crumbs(p, ks);
    if (ps.length < 2) { p.cuts = cuts; draw(p, p.cells); hintIn(5200); return; }
    S.busy = S.broke = true; S.breaks++; var x0 = p.x, y0 = p.y, k = p.k, first = S.whole; gone(p); S.whole = false;
    var mid = p.c + p.C / 2, news = ps.map(function (cells) { var n = piece(cells, cuts, p.side), c = cells.reduce(function (s, q) { return s + q[1] + .5; }, 0) / cells.length; n.mx = c; to(n, x0 + (n.c - p.c) * S.w * k, y0 + (n.r - p.r) * S.h * k, k); return n; });
    if (first) { news.sort(function (a, b) { return a.mx - b.mx; }); news.forEach(function (n, i) { n.side = i === 0 ? 0 : i === news.length - 1 ? S.n - 1 : S.n === 3 ? 1 : n.mx < mid ? 0 : 1; }); }
    // the pieces part a little, so he sees where it broke, and then they hop
    news.forEach(function (n) { var dx = n.mx < mid - .01 ? -9 : n.mx > mid + .01 ? 9 : 0, dy = dx ? 0 : n.r > p.r ? 8 : -8, from = n.el.style.transform; to(n, n.x + dx, n.y + dy, k); anim(n.el, [{ transform: from }, { transform: n.el.style.transform }], { duration: 140, easing: 'ease-out' }); });
    later(function () { settle(first ? 480 : 260); }, 260);
  }

  /* ---------- crumbs: a few small bits from a pool ---------- */
  function bit(x, y, i) {
    var b = S.bits[S.bit = ((S.bit || 0) + 1) % 28] || (S.bits[S.bit] = el('wf-crumb', S.box)), a = Math.random() * 6.28, r = 26 + Math.random() * 46, s = .5 + Math.random() * .8;
    anim(b, [{ transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + s + ')', opacity: 1 }, { transform: 'translate3d(' + (x + Math.cos(a) * r) + 'px,' + (y + Math.sin(a) * r * .5 - 30) + 'px,0) scale(' + s + ')', opacity: 1, offset: .45 }, { transform: 'translate3d(' + (x + Math.cos(a) * r * 1.3) + 'px,' + (y + 34) + 'px,0) scale(' + s * .7 + ')', opacity: 0 }], { duration: 520, delay: i * 14, easing: 'ease-out' });
  }
  function crumbs(p, ks) { ks.forEach(function (k, i) { var s = k.slice(1).split(' '), v = k[0] === 'v'; for (var j = 0; j < 2; j++) bit(p.x + (+s[1] - p.c + (v ? 0 : Math.random())) * S.w * p.k, p.y + (+s[0] - p.r + (v ? Math.random() : 0)) * S.h * p.k, i); }); }

  // where he starts: the small ones, the larger ones, and from class 2 the first two steps where the middle is wrong
  function anchorTier() { return Math.max(0, [10, 20, 100, 1000].indexOf(G.numbersTo ? G.numbersTo() : 10)); }
  function currentTier() { var anc = anchorTier(); return G.brain && G.brain.gameLevel ? G.brain.gameLevel('waffle', { maxTier: STEPS.length - 1, anchor: anc }) : anc; }

  /* ---------- the same on every plate ---------- */
  function win(n) {
    S.busy = true; hintOff(); G.sfx('right'); S.root.classList.add('wf-won'); PLATE.forEach(function (_, i) { face(i, 'happy'); });
    S.sum.innerHTML = PLATE.map(function () { return '<b>' + n + '</b>'; }).join('<i>+</i>') + '<i>=</i><b>' + S.n * n + '</b>'; S.sum.classList.add('is-in'); anim(S.sum, [{ transform: 'scale(.4)' }, { transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
    S.stars.children[S.done].classList.add('on'); S.done++;
    // the hand never shows the answer, and here he has to think and count: it is logged, and it never takes him a step down
    var was = S.tier;
    if (G.brain && G.brain.recordGame) {
      S.tier = G.brain.recordGame({ game: 'waffle', topic: 'tal', maxTier: STEPS.length - 1, anchor: anchorTier(), clean: !S.slips, slips: S.slips, upAfter: 2, today: G.today() }).tierAfter;
      S.shapes = STEPS[S.tier]; G.save();
    }
    if (S.log) S.log.round({ grade: S.grade, step: was, step_after: S.tier, slips: S.slips, moves: S.moves, hinted: S.hinted });
    for (var i = 1; i <= 4; i++) later(bite.bind(null, i / 4), 700 + i * 330);
    later(function () { S.mates.forEach(function (m) { anim(m, [{ transform: 'none' }, { transform: 'translateY(380px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }); }); S.sum.classList.remove('is-in'); S.badge.forEach(function (b) { b.classList.remove('is-in'); }); }, 3000);
    later(ask, 3340);
  }
  function bite(f) {
    G.sfx('step');
    S.pieces.forEach(function (p) { var left = p.cells.slice(Math.ceil(p.cells.length * f)); draw(p, left); for (var i = 0; i < 3; i++) bit(p.x + Math.random() * p.C * S.w * p.k, p.y + Math.random() * p.R * S.h * p.k, i); });
    S.mates.forEach(function (m) { anim(m.firstChild, [{ transform: 'none' }, { transform: 'translateY(16px) scale(1.03,.96)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); });
  }

  /* ---------- a hand that shows how, when nothing happens ---------- */
  function hintIn(ms) { hintOff(); S.hintT = setTimeout(hint, ms, S); }
  function hintOff() { clearTimeout(S.hintT); if (S.handA) { S.handA.cancel(); S.handA = null; } S.hand.classList.remove('is-in'); }
  // It shows the movement and never the answer. A break is shown along a line that leaves him no way to make it even with what then
  // lies there; when every line would help, the hand draws beside the waffle. A move is shown over the empty table, from the fuller plate towards the other
  function wrongLine(p, others) {
    var rest = sizes(others), had = sizes(others.filter(function (q) { return !q.own; }));
    var best = null; [1, 0].forEach(function (m) { for (var n = 1; n < (m ? p.C : p.R); n++) for (var i = 0; i < (m ? p.R : p.C); i++) {
      var ks = run(p, m, n, i), ps = ks && parts(p.cells, join(p.cuts, ks)); if (!ps || ps.length < 2 || onWay(rest.concat(ps.map(function (q) { return q.length; })), S.breaks + 1, had.concat(ps.map(function (q) { return q.length; })))) continue;
      var first = ks[0].slice(1).split(' '), j = (m ? first[0] - p.r : first[1] - p.c), o = { a: m ? [j, n] : [n, j], b: m ? [j + ks.length, n] : [n, j + ks.length], n: ps.length * 9 + n + (m ? 0 : .5) }; if (!best || o.n < best.n) best = o;
    } }); return best;
  }
  function way() {   // from where to where, and back when it is a move
    var n = counts(), low = n.indexOf(Math.min.apply(null, n)), heavy = n.indexOf(Math.max.apply(null, n)), ps = S.whole ? on(-1) : on(heavy).sort(function (x, y) { return y.cells.length - x.cells.length; }), l = null, p;
    if (!S.whole && S.shown++ % 2) return S.n === 3 ? { kind: 'move', a: [PLATE[heavy].x, 590], b: [PLATE[low].x, 590] } : { kind: 'move', a: [heavy ? 750 : 530, 640], b: [heavy ? 530 : 750, 640] };
    for (var i = 0; i < ps.length && !l; i++) { p = ps[i]; l = wrongLine(p, S.pieces.filter(function (q) { return q !== p; })); }
    if (!l) { p = ps[0]; var x = S.whole ? p.x - 70 : S.n === 3 ? 432 : 640, y = S.whole ? p.y : S.n === 3 ? 480 : 590; return { kind: 'beside', a: [x, y - 20], b: [x, y + 110] }; }
    var up = l.a[1] === l.b[1], q = function (c, o) { return [p.x + c[1] * S.w * p.k + (up ? 0 : o), p.y + c[0] * S.h * p.k + (up ? o : 0)]; }; return { kind: 'line', a: q(l.a, -26), b: q(l.b, 30) };
  }
  function hint(v) {
    if (S !== v || S.busy || S.f && !idle(S.f)) return; var w = S.way = way(), a = w.a, b = w.b; S.hinted = true;
    function at(c, s) { return 'translate3d(' + c[0] + 'px,' + c[1] + 'px,0) scale(' + s + ')'; }
    S.hand.style.transform = at(b, 1); S.hand.classList.add('is-in');
    S.handA = anim(S.hand, w.kind === 'move' ? [{ transform: at(a, 1.15), opacity: 0 }, { transform: at(a, 1), opacity: 1, offset: .12 }, { transform: at(a, .92), opacity: 1, offset: .3 }, { transform: at([(a[0] + b[0]) / 2, a[1] - 40], .92), opacity: 1, offset: .55 }, { transform: at(b, .92), opacity: 1, offset: .8 }, { transform: at(b, 1.1), opacity: 0 }]
      : [{ transform: at(a, 1.15), opacity: 0 }, { transform: at(a, 1), opacity: 1, offset: .15 }, { transform: at(b, 1), opacity: 1, offset: .75 }, { transform: at(b, 1.1), opacity: 0 }], { duration: 2100, iterations: 3, easing: 'ease-in-out', fill: 'forwards' });
    if (S.handA) S.handA.onfinish = function () { if (S === v) hintIn(6000); };
  }
  var HAND = '<svg viewBox="-45 -8 105 142" width="105" height="142"><path d="M0 0c7 0 11 5 11 11v30l4-1c8-2 13 1 15 6l3-1c7-1 12 2 13 8 8-1 14 4 14 12v18c0 22-14 36-35 36-18 0-27-8-36-22L-36 68c-5-8 3-17 12-12l13 10V11C-11 5-7 0 0 0z" fill="#fff" stroke="#16264d" stroke-width="5" stroke-linejoin="round"/></svg>';

  /* ---------- a round ---------- */
  function guests(i, n) { return n === 3 ? trio(i) : pair(i); }
  function seats(n) {   // two plates as painted, or three
    S.n = n; PLATE = n === 3 ? THREE : TWO; S.root.classList.toggle('is-three', n === 3);
    S.badge.forEach(function (b, i) { b.classList.remove('is-in'); b.textContent = ''; b.style.left = i >= n ? '-200px' : n === 3 ? PLATE[i].x + (i === 2 ? 141 : -207) + 'px' : i ? '1180px' : '26px'; });
  }
  function ask() {
    if (S.done >= ROUNDS) { var b = S.back0; if (S.log) S.log.end(true); S.box.remove(); S.root.classList.remove('wf-won'); S.over = true; G.playEnd(S.root, S.met, function () { G.go('waffle', { back: b, again: true }); }); return; }
    S.root.classList.remove('wf-won'); S.pieces.slice().forEach(gone); S.mates.forEach(function (m) { m.remove(); });
    var set = S.shapes[S.done], q = set[visit % set.length]; seats(q.n || 2); S.own = q.has || 0; S.w = q.w; S.h = q.w * TILT; S.t = Math.round(q.w * .13) * 2; S.whole = true; S.shown = 0; S.slips = S.moves = S.breaks = 0; S.broke = S.hinted = false; S.was = PLATE.map(function () { return 0; }); S.busy = true;
    if (S.log) S.log.ask();
    var who = guests(S.done, S.n), one = who.slice(S.done % 2).concat(who).filter(function (id) { return S.met.indexOf(id) < 0; })[0]; S.mates = who.map(function (id, i) { return seat(i, id); }); if (one) S.met.push(one);
    var cells = []; q.m.forEach(function (r, i) { for (var j = 0; j < r.length; j++) if (r[j] === '#') cells.push([i, j]); }); S.total = cells.length + S.own;
    var p = piece(cells, {}, -1); to(p, 639 - p.C * S.w / 2, (S.n === 3 ? 552 : 566) - p.R * S.h / 2, 1);
    if (S.own) { var own = [], wide = S.own === 4 || S.own < 3 ? 2 : 3; for (var o = 0; o < S.own; o++) own.push([Math.floor(o / wide), o % wide]); own = piece(own, {}, q.at); own.own = true; to(own, PLATE[q.at].x - own.C * S.w * .38, 640, .76); settle(0, true); }
    anim(p.el, [{ transform: move(p, 0, -620), easing: 'ease-in' }, { transform: move(p), offset: .62 }, { transform: move(p, 0, -20), offset: .8 }, { transform: move(p) }], { duration: 640, delay: 260, fill: 'backwards' });
    later(function () { G.sfx('step'); }, 660); later(function () { S.busy = false; hintIn(S.done ? 9000 : 900); if (!S.done && !S.again) G.say(G.t('waffle.head')); }, 920);
    (S.done < ROUNDS - 1 ? guests(S.done + 1, (S.shapes[S.done + 1][visit % 2] || q).n || 2) : []).forEach(function (id) { id = G.formId(G.profile, id); var o = G.creaturePoses(id) || {}; [G.creatureImg(id), o.happy, o.hurt].forEach(function (u) { if (u) { var i = new Image(); i.src = u; } }); });   // the next ones are ready
  }
  // in the play place of the camp by the fire (G.fireCamp), open for every class. Steps 0 and 1: two equal piles
  // (school-levels.md: t49 and t53). 2: the same, by counting. 3 and 4: the missing number (t09). 5 and 6: sharing in three (towards t22).
  if (G.fireCamp && G.fireCamp()) (G.smallGames = G.smallGames || []).push({ id: 'waffle', cls: 'gs-open is-waffle', icon: '<i></i>', label: 'waffle.head', ready: function () { return true; } });
  G.waffle = { steps: STEPS, parts: parts, even: even, way: function () { return way(); }, visit: function (n) { visit = n; } };   // for the test script
  G.screens.waffle = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'camp', t0 = currentTier(), g = G.profile.grade | 0, v;
      S = v = { root: root, back0: back, again: !!(params && params.again), grade: g, tier: t0, shapes: STEPS[t0], n: 2, own: 0, done: 0, met: [], pieces: [], mates: [], timers: [], dash: [], bits: [], busy: true, log: G.miniLog ? G.miniLog('waffle', { back: back, grade: g, step: t0, again: !!(params && params.again) }) : null };
      G.music('camp'); el('bg wf-bg', root); S.box = el('wf-box', root); S.back = el('wf-back', S.box); el('wf-table', S.box);
      S.badge = [0, 1, 2].map(function () { return el('wf-badge', S.box); }); S.sum = el('wf-sum', S.box); S.tip = el('wf-tip', S.box); S.hand = el('wf-hand', S.box, HAND);
      el('wf-head', S.box, G.t('waffle.head')); S.stars = G.playStars(root, ROUNDS); G.homeButton(root, function () { G.go(back); });
      root.addEventListener('pointerdown', down); root.addEventListener('pointermove', drag); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
      root.addEventListener('contextmenu', function (e) { e.preventDefault(); });   // a held finger must never open a menu
      S.squares = new Image(); S.squares.onload = S.squares.onerror = function () { if (S === v) ask(); }; S.squares.src = DIR + 'squares.webp'; new Image().src = DIR + 'table3.webp';
    },
    exit: function () { if (!S) return; if (S.log) S.log.end(false); clearTimeout(S.hintT); if (S.f) clearTimeout(S.f.t); S.timers.forEach(clearTimeout); if (G.voice && G.voice.unsay) G.voice.unsay(G.t('waffle.head')); S = null; visit++; },
    // for the test script: where the squares lie on the screen
    _state: function () { return S && { done: S.done, busy: S.busy, whole: S.whole, over: !!S.over, total: S.total, tier: S.tier, n: S.n, own: S.own, slips: S.slips, breaks: S.breaks, finger: S.f ? (S.f.p ? 'move' : 'break') : '', way: S.way || null, plates: S.over ? null : counts(), pieces: S.pieces.map(function (p) { return { side: p.side, n: p.cells.length, cells: p.cells.map(function (q) { return [q[0] - p.r, q[1] - p.c]; }), slits: Object.keys(p.cuts).length, x: p.x, y: p.y, w: S.w * p.k, h: S.h * p.k, R: p.R, C: p.C }; }) }; }
  };
})();
