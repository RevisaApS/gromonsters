/* Build the bridge (28 December 2026): one friend stands on each side of a gap. The child pulls the tape across and reads
   the number, moves the saw to the same number on the log, and saws by rubbing the saw up and down. The log is laid over the gap
   as long as it was sawn: just right and the friend walks over, too short and its toes get wet, too long and it sticks out. Then
   a new log lies ready, with a small notch where he sawed last. Nothing is wrong and nothing is counted. From class 2: measuring length.
   How far the numbers go follows the step his maths has come to (LEVEL).
   In the first round the tape's case also says the number, big; from the second round he reads the tape himself. After a log that did
   not fit, a ring glows round the right mark. The two friends are from the child's own team when it has two or more on it, else a
   fixed pair for each round.
   One step on the tape is as wide as one step on the log, so what is measured is what fits.
   One of the small games in the camp that grows; ?try=new-bridge opens it alone. Nothing is saved here.
   The numbers, the marks and the lengths are drawn here; the painted pictures (assets/bridge/) only lend their look. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({ da: { 'bridge.measure': 'Mål, hvor langt der er over.', 'bridge.saw': 'Sav træstammen, så den bliver lige så lang.' }, en: { 'bridge.measure': 'Measure how far it is across.', 'bridge.saw': 'Saw the log just as long.' } });

  var DIR = 'assets/bridge/', ROUNDS = 5, S = null, X = 1.5, visit = 0;
  var TOP = 392, LOG = { x: 244, y: 652, h: 62 }, EDGE = 535, OVER = 17;   // TOP: where feet stand. EDGE: the rock's edge in the picture of the cliff. OVER: so much tape shows past the mark, so its whole number can be read
  // one row for each reach of his numbers (G.numbersTo). u: how wide one step is, long: so many steps on the tape and the log (the
  // numbers on them stop one before). gaps: the gap of each round, from and to; first: the first visit is always the same five.
  // From class 3 only every fifth mark has its number, and he counts on from it
  var LEVEL = {
    10: { u: 72, long: 11, gaps: [[3, 4], [5, 6], [6, 7], [7, 8], [4, 9]], first: [4, 6, 7, 8, 5] },
    20: { u: 37, long: 21, gaps: [[6, 8], [9, 11], [12, 14], [15, 17], [11, 17]], first: [7, 10, 14, 17, 12] },
    100: { u: 36, long: 22, gaps: [[6, 8], [9, 11], [12, 14], [15, 17], [11, 18]], first: [7, 10, 14, 17, 12] },
    1000: { u: 24, long: 33, gaps: [[14, 17], [18, 20], [21, 23], [24, 27], [16, 26]], first: [16, 19, 22, 26, 18], fives: true }
  };
  var PAIRS = [['elko', 'kvisti'], ['mosli', 'crabbi'], ['rimo', 'boblo'], ['lovi', 'paddo'], ['gnisti', 'kobbi']], SIZE = { mosli: 330, crabbi: 300, gnisti: 310, kobbi: 310 };
  var FEET = { elko: .915, kvisti: .915, mosli: .84, crabbi: .815, rimo: .91, boblo: .89, lovi: .905, paddo: .9, gnisti: .805, kobbi: .85 };

  // anyone else (his own team, also grown): the lowest foot in the list of the 3D pictures, or a little above the bottom for one that floats
  function feet(id) { var f = (window.CAST_FEET || {})[id] || []; return FEET[id] || (f.length ? Math.max.apply(null, f.map(function (q) { return q[1]; })) : .88); }
  // the two of a round: from the team, in turn when it is three. Read, never changed
  function pair(i) {
    var t = (G.profile.team || []).filter(Boolean), n = t.length; if (n < 2) return PAIRS[i];
    return [t[i % n], t[(i + 1) % n]];
  }

  function el(c, p, h) { var e = G.el('div', c, h); if (p) p.appendChild(e); return e; }
  function anim(e, f, o) { if (G.isStill()) return null; try { return e.animate(f, o); } catch (x) { return null; } }
  function later(f, ms) { var v = S; S.timers.push(setTimeout(function () { if (S === v) f(); }, G.fast ? ms / 12 : ms)); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function canvas(c, p, w, h) { var e = document.createElement('canvas'); e.className = c; e.width = Math.round(w * X); e.height = Math.round(h * X); e.style.width = w + 'px'; e.style.height = h + 'px'; p.appendChild(e); return e; }
  function at(x, y, r) { return 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)' + (r ? ' rotate(' + r.toFixed(2) + 'deg)' : ''); }
  // to a new place, over way points: each { x, y, r, e (easing), o (when, 0 to 1) }. The last one stays
  function go(t, ways, ms) {
    var from = at(t.x, t.y, t.r), z = ways[ways.length - 1]; t.x = z.x; t.y = z.y; t.r = z.r || 0; t.el.style.transform = at(t.x, t.y, t.r);
    anim(t.el, [{ transform: from + ' ' + (/rotate/.test(from) ? '' : 'rotate(0deg)'), easing: ways[0].e || 'ease-in-out' }].concat(ways.map(function (w, i) { var k = { transform: at(w.x, w.y) + ' rotate(' + (w.r || 0) + 'deg)' }; if (ways[i + 1] && ways[i + 1].e) k.easing = ways[i + 1].e; if (w.o) k.offset = w.o; return k; })), ms);
  }

  /* ---------- drawings: the tape with its numbers, and a log of any length ---------- */
  function ruler(c, n, h) {
    var g = c.getContext('2d'), w = n * S.u; g.setTransform(X, 0, 0, X, 0, 0); g.clearRect(0, 0, 9999, 99); g.fillStyle = '#ffd84a'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 2, w, 4); g.fillStyle = 'rgba(122,74,16,.18)'; g.fillRect(0, h - 7, w, 7);
    g.strokeStyle = '#7a4a10'; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); g.textAlign = 'center'; g.fillStyle = g.strokeStyle = '#3d2406';
    for (var i = 1; i <= n; i++) {
      var five = i % 5 === 0; g.lineWidth = five ? 3.5 : 2.2; g.beginPath(); g.moveTo(i * S.u, 1); g.lineTo(i * S.u, five ? 16 : 11); g.stroke();
      if ((i < n || n < S.long) && (five || !S.level.fives)) { g.font = (five ? '700 23px ' : '600 20px ') + S.font; g.fillText(i, i * S.u, h - 7); }
    }
  }
  function wood(c, n, notch) {
    var g = c.getContext('2d'), w = n * S.u, h = LOG.h, I = S.log, k = I.width / 792, cap = Math.min(26, w / 2), over = I.width - 80 * k; g.setTransform(X, 0, 0, X, 0, 0); g.clearRect(0, 0, 9999, 999);
    if (w > cap * 2) g.drawImage(I, 40 * k, 0, Math.min(over, (w - cap * 2) * k * 1.02), I.height, cap - .5, 0, w - cap * 2 + 1, h);
    g.drawImage(I, 0, 0, 40 * k, I.height, 0, 0, cap, h); g.drawImage(I, I.width - 40 * k, 0, 40 * k, I.height, w - cap, 0, cap, h);
    if (notch && notch < n) { g.fillStyle = '#3d2006'; g.beginPath(); g.moveTo(notch * S.u - 6, 1); g.lineTo(notch * S.u + 6, 1); g.lineTo(notch * S.u, 19); g.fill(); }
  }

  /* ---------- the friends ---------- */
  function stand(id, x, right) {
    id = G.formId(G.profile, id); var z = SIZE[id] || 295, e = el('br-mate' + (right ? ' is-r' : ''), S.box), inn = el('br-in', e), o = G.creaturePoses(id) || {}, t = { el: e, inn: inn, id: id, x: x, y: TOP + 8, r: 0 };
    e.style.transform = at(t.x, t.y); el('br-shade', e, '').style.cssText = 'width:' + z * .6 + 'px;margin-left:' + -z * .3 + 'px'; e.appendChild(inn); inn.style.cssText = 'width:' + z + 'px;height:' + z + 'px;left:' + -z / 2 + 'px;top:' + -z * feet(id) + 'px';
    [['', G.creatureImg(id)], ['hurt', o.hurt], ['happy', o.happy]].forEach(function (q) { var i = new Image(); i.alt = ''; i.draggable = false; i.dataset.face = q[0]; i.src = q[1] || G.creatureImg(id); if (!q[0]) i.className = 'on'; inn.appendChild(i); });
    return t;
  }
  function face(t, f) { [].forEach.call(t.inn.querySelectorAll('img'), function (i) { i.classList.toggle('on', i.dataset.face === f); }); }
  function bounce(t, n, h) { var k = [{ transform: 'none' }]; for (var i = 0; i < n; i++) k.push({ transform: 'translateY(' + -h + 'px)' }, { transform: 'none' }); anim(t.inn, k, { duration: 300 * n, easing: 'ease-in-out' }); }
  function walk(t, x) { var ms = Math.max(300, Math.abs(x - t.x) * 2.3), n = Math.round(ms / 210); go(t, [{ x: x, y: t.y, e: 'linear' }], ms); bounce(t, 0, 0); var k = [{ transform: 'none' }]; for (var i = 0; i < n; i++) { k.push({ transform: 'translateY(-11px) rotate(' + (i % 2 ? 2.5 : -2.5) + 'deg)' }, { transform: 'none' }); if (i % 2) later(function () { G.sfx('step'); }, i * ms / n); } anim(t.inn, k, { duration: ms, easing: 'linear' }); return ms; }
  function bit(kind, x, y, dx, dy, ms, s) {
    var b = S.bits[S.bit = ((S.bit || 0) + 1) % 30] || (S.bits[S.bit] = el('', S.box)); b.className = 'br-bit is-' + kind; s = s || 1;
    anim(b, [{ transform: at(x, y) + ' scale(' + s * .6 + ')', opacity: 1 }, { transform: at(x + dx * .6, y + Math.min(dy, 0)) + ' scale(' + s + ')', opacity: 1, offset: .5 }, { transform: at(x + dx, y + Math.max(dy, 40)) + ' scale(' + s * .7 + ')', opacity: 0 }], { duration: ms, easing: 'ease-out' });
  }
  function burst(kind, x, y, n, wide, high) { for (var i = 0; i < n; i++) bit(kind, x, y, (Math.random() - .5) * wide, -high * (.4 + Math.random() * .6), 560 + Math.random() * 300, .6 + Math.random() * .8); }

  /* ---------- the tape ---------- */
  function pull(d) {   // how far it is out, in dots
    S.out = d; S.clip.style.transform = at(S.xl - S.long * S.u + d + OVER, TOP - 2); S.tape.style.transform = at(S.long * S.u - d - OVER, 0); S.kase.style.transform = at(S.xl + d + OVER + 42, TOP + 18);
    var n = Math.floor(d / S.u + .04); if (n !== S.read) { if (S.read != null && S.f) G.sfx('tap'); S.read = n; S.num.textContent = S.done ? '' : n; }
  }
  function pulled() {
    S.phase = 'busy'; S.f = null; pull(S.gap * S.u); G.sfx('snap'); anim(S.kase.firstChild, [{ transform: 'scale(1.35)' }, { transform: 'scale(.95)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' }); S.kase.classList.add('is-read');
    later(function () { say('bridge.saw'); aloud('saw'); sawing(true); }, 620);
  }

  /* ---------- the log and the saw ---------- */
  function fresh() {   // a new log on the stumps
    var t = S.work; wood(t.wood, S.long, S.last); ruler(t.rule, S.long, 38); t.rule.style.opacity = 1; t.el.style.opacity = 1; t.el.style.zIndex = 7; t.x = LOG.x; t.y = LOG.y; t.r = 0; t.el.style.transform = at(t.x, t.y);
  }
  function sawing(first) {
    S.phase = 'saw'; S.deep = 0; S.at = 2; S.kerf.style.opacity = 0; S.saw.classList.add('is-in'); S.mark.classList.add('is-in'); place(S.at * S.u, 0); anim(S.saw, [{ transform: at(LOG.x + S.at * S.u, LOG.y - 90), opacity: 0 }, { transform: at(LOG.x + S.at * S.u, LOG.y), opacity: 1 }], { duration: 300, easing: 'ease-out' }); hintIn(first && !S.done ? 700 : 7000);
  }
  function place(x, bob) { S.sx = x; S.saw.style.transform = at(LOG.x + x, LOG.y + S.deep * LOG.h + bob); S.mark.style.transform = at(LOG.x + x, LOG.y); }
  function cut() { S.kerf.style.opacity = S.deep > 0 ? 1 : 0; S.kerf.style.transform = at(LOG.x + S.at * S.u, LOG.y) + ' scaleY(' + S.deep.toFixed(3) + ')'; }

  /* ---------- the finger ---------- */
  function pt(e) { var r = S.stage; return [(e.clientX - r.left) / G.scale, (e.clientY - r.top) / G.scale]; }
  function down(e) {
    if (!S || e.target.closest('button')) return; S.stage = document.getElementById('stage').getBoundingClientRect(); var q = pt(e), f = null;   // the newest touch on the tape's end or the saw counts; a resting palm does not
    if (S.phase === 'tape' && q[1] > TOP - 60 && q[1] < TOP + 90 && q[0] > S.xl - 40 && q[0] < S.xl + S.out + OVER + 110) f = { off: S.out - q[0] };
    else if (S.phase === 'saw' && Math.abs(q[0] - LOG.x - S.sx) < 64 && q[1] > LOG.y - 250 && q[1] < LOG.y + 90) { f = { off: S.sx - q[0], y0: q[1], v: 0, way: 0 }; G.sfx('pick'); }
    if (!f) return; S.f = f; S.f.id = e.pointerId; S.f.last = q; hintOff(); try { S.root.setPointerCapture(e.pointerId); } catch (x) { /* a made-up finger */ }
  }
  function drag(e) {
    var f = S && S.f; if (!f || e.pointerId !== f.id) return; var q = pt(e), dy = q[1] - f.last[1], dx = Math.abs(q[0] - f.last[0]), x = q[0] + f.off; f.last = q;
    if (S.phase === 'tape') { var d = clamp(x, 0, S.gap * S.u); pull(d); if (d > (S.gap - .35) * S.u) pulled(); return; }
    if (S.phase !== 'saw') return;
    if (S.deep > 0 && Math.abs(x - S.at * S.u) > 46) { S.deep = 0; f.v = 0; cut(); G.sfx('unpick'); }              // pulled clearly to the side: another place
    // up and down saws, sideways moves
    if (Math.abs(dy) > dx * 1.3) f.v += Math.abs(dy); else if (!S.deep) f.v = Math.max(0, f.v - dx);
    if (S.deep > 0 || f.v > 30) {
      if (!S.deep) S.at = clamp(Math.round(clamp(x, S.u, (S.long - 1) * S.u) / S.u), 1, S.long - 1);
      if (Math.abs(dy) > dx) S.deep = Math.min(1, Math.max(.02, S.deep + Math.abs(dy) / 460)); cut();
      var way = dy > 1 ? 1 : dy < -1 ? -1 : f.way; if (way !== f.way) { f.way = way; G.sfx('step'); for (var i = 0; i < 3; i++) bit('dust', LOG.x + S.at * S.u, LOG.y + S.deep * LOG.h, (Math.random() - .5) * 90, -20 - Math.random() * 30, 480, .6 + Math.random() * .6); }
      place(S.at * S.u, clamp((q[1] - f.y0) * .4, -26, 26)); if (S.deep >= 1) through();
    } else { var n = Math.round(clamp(x, S.u, (S.long - 1) * S.u) / S.u); if (n !== S.at) { S.at = n; G.sfx('tap'); } place(clamp(x, S.u, (S.long - 1) * S.u), 0); }
  }
  function up(e) {
    var f = S && S.f; if (!f || e.pointerId !== f.id) return; S.f = null; if (S.phase === 'saw') place(S.at * S.u, 0); hintIn(6000);
  }

  /* ---------- sawn through: laid over the gap ---------- */
  function through() {
    var n = S.at, t = S.work, len = n * S.u, off = S.off; S.phase = 'busy'; S.f = null; hintOff(); G.sfx('snap'); S.saw.classList.remove('is-in'); S.mark.classList.remove('is-in'); S.kerf.style.opacity = 0;
    wood(off.wood, S.long - n); wood(t.wood, n); ruler(t.rule, n, 38); off.x = LOG.x + len; off.y = LOG.y; off.r = 0; off.el.style.transform = at(off.x, off.y); off.el.style.opacity = 1; go(off, [{ x: off.x + 26, y: 860, r: 14, e: 'ease-in' }], 460);
    S.clip.style.opacity = S.kase.style.opacity = 0; glow(false); later(function () { t.rule.style.opacity = 0; }, 260);
    later(function () {
      var d = n - S.gap, r = d > 0 ? -Math.atan(LOG.h / (S.gap * S.u)) * 180 / Math.PI : 0;
      go(t, [{ x: (LOG.x + S.xl) / 2, y: TOP - 70, e: 'ease-out', o: .55 }, { x: S.xl, y: TOP, r: r, e: 'ease-in' }], 620); later(function () { t.el.style.zIndex = 2; G.sfx('hit'); for (var i = 0; i < 6; i++) bit('dust', S.xl + Math.random() * len, TOP + 30, (Math.random() - .5) * 60, -30, 480, .9); (d < 0 ? short : d > 0 ? long : right)(n, len, r); }, 640);
    }, 380);
  }
  var REACHES = [10, 20, 100, 1000];
  function anchorTier() { var r = G.numbersTo ? G.numbersTo() : 10, i = REACHES.indexOf(r); return i >= 0 ? i : 0; }
  function currentTier() { var anc = anchorTier(); return G.brain && G.brain.gameLevel ? G.brain.gameLevel('bridge', { maxTier: REACHES.length - 1, anchor: anc }) : anc; }

  function right() {
    face(S.b, 'happy'); bounce(S.b, 2, 26); go(S.b, [{ x: S.b.x + 50, y: S.b.y }], 500);
    later(function () {
      var ms = walk(S.a, S.xr + 58);
      later(function () {
        face(S.a, 'happy'); bounce(S.a, 3, 38); bounce(S.b, 3, 30); G.sfx('right'); S.stars.children[S.done].classList.add('on'); S.done++;
        var slips = S.missed | 0, hinted = !!S.hinted;
        if (G.brain && G.brain.recordGame) {
          var res = G.brain.recordGame({
            game: 'bridge', topic: 'tal', maxTier: REACHES.length - 1, anchor: anchorTier(),
            floorTier: Math.max(0, S.startTier - 1), capTier: Math.min(REACHES.length - 1, S.startTier + 1),
            clean: slips === 0 && !hinted, slips: slips, hinted: hinted, upAfter: 2,
            today: G.today()
          });
          S.tier = res.tierAfter;
          G.save();
        }
        if (S.mlog) S.mlog.round({ grade: S.grade, reach: S.reach, slips: slips, hinted: hinted });
        burst('leaf', S.xr + 120, TOP - 120, 14, 380, 150); later(next, 1900);
      }, ms + 30);
    }, 420);
  }
  // too short: out it goes, the end dips, and so do its toes
  function short(n, len) {
    var a = S.a, home = a.x, t = S.work, r = Math.min(52, Math.asin(Math.min(1, 196 / len)) * 180 / Math.PI), c = Math.cos(r * Math.PI / 180), s = Math.sin(r * Math.PI / 180), ms = walk(a, S.xl + len * .72);
    later(function () {
      face(a, 'hurt'); go(t, [{ x: S.xl, y: TOP, r: r + 4, e: 'ease-in', o: .7 }, { x: S.xl, y: TOP, r: r, e: 'ease-out' }], 520); go(a, [{ x: S.xl + len * .9 * c, y: TOP + 8 + len * .9 * s, r: 7, e: 'ease-in', o: .7 }, { x: S.xl + len * .88 * c, y: TOP + 8 + len * .88 * s, r: 0, e: 'ease-out' }], 520);
      later(function () { G.sfx('splash'); burst('drop', S.xl + len * .92 * c, TOP + len * s, 16, 260, 130); face(S.b, 'hurt'); bounce(S.b, 1, 20); S.dip = true; }, 370);
      later(function () { face(a, ''); G.sfx('whoosh'); go(a, [{ x: (a.x + home) / 2, y: TOP - 130, e: 'ease-out', o: .5 }, { x: home, y: TOP + 8, e: 'ease-in' }], 560); fallOff(n); later(function () { burst('drop', home, TOP - 30, 9, 200, 40); }, 700); }, 1500);
    }, ms + 60);
  }
  // too long: it lies up on the other bank and sticks out, and the friend there has to jump
  function long(n, len, r) {
    var b = S.b, home = b.x, t = S.work, push = Math.min(90, (n - S.gap) * S.u * .6); face(b, 'hurt'); face(S.a, 'hurt'); go(b, [{ x: home + push / 2, y: TOP - 78, e: 'ease-out', o: .45 }, { x: home + push, y: TOP + 8, e: 'ease-in' }], 520); G.sfx('slip');
    go(t, [{ x: S.xl, y: TOP, r: r - 5, o: .3 }, { x: S.xl, y: TOP, r: r, o: .55 }, { x: S.xl, y: TOP, r: r - 2, o: .75 }, { x: S.xl, y: TOP, r: r }], 700); S.stick = true;
    later(function () { face(b, ''); face(S.a, ''); go(b, [{ x: home, y: TOP + 8 }], 420); fallOff(n); }, 1900);
  }
  function fallOff(n) {
    var t = S.work; S.last = n; S.missed++; go(t, [{ x: t.x + 30, y: 900, r: 24, e: 'ease-in' }], 560);
    later(function () { S.dip = S.stick = false; fresh(); anim(t.el, [{ transform: at(LOG.x, LOG.y - 760) }, { transform: at(LOG.x, LOG.y), offset: .7 }, { transform: at(LOG.x, LOG.y - 14), offset: .85 }, { transform: at(LOG.x, LOG.y) }], { duration: 560, easing: 'ease-in' }); S.clip.style.opacity = S.kase.style.opacity = 1; later(function () { G.sfx('step'); glow(true); sawing(false); }, 600); }, 720);
  }

  // the help after a log that did not fit: a ring round the right mark, that breathes and then stays
  function glow(on) {
    S.ring.classList.toggle('is-in', on); if (!on) return; S.ring.style.transform = at(S.xr, TOP + 17);
    anim(S.ring.firstChild, [{ opacity: .25, transform: 'scale(1.5)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 650, iterations: 6, direction: 'alternate', easing: 'ease-in-out' });
  }

  /* ---------- a hand that shows how ---------- */
  function hintIn(ms) { hintOff(); S.hintT = setTimeout(hint, ms, S); }
  function hintOff() { clearTimeout(S.hintT); if (S.handA) { S.handA.cancel(); S.handA = null; } S.hand.classList.remove('is-in'); }
  function hint(v) {
    if (S !== v || S.f || S.phase === 'busy') return; var k, ms = 2200; S.hinted = true;
    if (S.phase === 'tape') { var y = TOP + 26, x = S.xl + S.out + OVER + 44, z = S.xr + OVER + 44; k = [[x, y, 0, 0], [x, y, 1, .15], [z, y, 1, .8], [z, y, 0, 1]]; }
    // along the log, then up and down. After two that did not fit it stops at the right number
    else { var a = LOG.x + S.sx, b = S.missed > 1 ? LOG.x + S.gap * S.u : a + 3 * S.u, h = LOG.y - 180; ms = 3000; k = S.deep > 0 ? [[a, h, 0, 0], [a, h, 1, .15], [a, h + 60, 1, .35], [a, h - 20, 1, .55], [a, h + 60, 1, .8], [a, h + 60, 0, 1]] : [[a, h, 0, 0], [a, h, 1, .1], [b, h, 1, .42], [b, h + 60, 1, .56], [b, h - 14, 1, .7], [b, h + 60, 1, .86], [b, h + 60, 0, 1]]; }
    S.hand.style.transform = at(k[0][0], k[0][1]); S.hand.classList.add('is-in');
    S.handA = anim(S.hand, k.map(function (q) { return { transform: at(q[0], q[1]), opacity: q[2], offset: q[3] }; }), { duration: ms, iterations: 3, easing: 'ease-in-out', fill: 'forwards' }); if (S.handA) S.handA.onfinish = function () { if (S === v) hintIn(6000); };
  }
  var HAND = '<svg viewBox="-45 -8 105 142" width="105" height="142"><path d="M0 0c7 0 11 5 11 11v30l4-1c8-2 13 1 15 6l3-1c7-1 12 2 13 8 8-1 14 4 14 12v18c0 22-14 36-35 36-18 0-27-8-36-22L-36 68c-5-8 3-17 12-12l13 10V11C-11 5-7 0 0 0z" fill="#fff" stroke="#16264d" stroke-width="5" stroke-linejoin="round"/></svg>';

  /* ---------- a round ---------- */
  function say(k) { S.head.textContent = G.t(k); anim(S.head, [{ opacity: 0 }, { opacity: 1 }], 260); }
  // spoken once, when the task first shows; not in the next rounds and not when he plays again
  function aloud(k) { if (S.done || S.again || S.said[k]) return; S.said[k] = 1; if (k === 'saw') unsay('measure'); G.say(G.t(k === 'saw' ? 'bridge.saw' : 'bridge.measure')); }
  function unsay(k) { if (G.voice && G.voice.unsay) G.voice.unsay(G.t(k === 'saw' ? 'bridge.saw' : 'bridge.measure')); }
  function next() { anim(S.box, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }); later(function () { [].forEach.call(S.box.getAnimations ? S.box.getAnimations() : [], function (a) { a.cancel(); }); ask(); }, 260); }
  function ask() {
    if (S.done >= ROUNDS) { var b = S.back0; if (S.mlog) S.mlog.end(true); S.box.remove(); S.over = true; G.playEnd(S.root, S.met, function () { G.go('bridge', { back: b, again: true }); }); return; }
    var r = S.level.gaps[S.done]; do { S.gap = visit ? r[0] + G.rand(r[1] - r[0] + 1) : S.level.first[S.done]; } while (S.gap === S.was); S.was = S.gap;
    S.xl = 640 - S.gap * S.u / 2; S.xr = S.xl + S.gap * S.u; S.last = 0; S.missed = 0; S.hinted = false; S.read = null; S.saw.classList.remove('is-in'); S.mark.classList.remove('is-in'); S.kerf.style.opacity = 0; S.off.el.style.opacity = 0;
    if (S.mlog) S.mlog.ask();
    S.cl.style.transform = at(S.xl - EDGE, TOP - 85); S.cr.style.transform = at(S.xr + EDGE, TOP - 85) + ' scaleX(-1)';
    [S.a, S.b].forEach(function (t) { if (t) t.el.remove(); }); var ids = pair(S.done); S.a = stand(ids[0], S.xl - 150, false); S.b = stand(ids[1], S.xr + 158, true); var one = S.met.indexOf(ids[0]) < 0 ? ids[0] : ids[1]; if (S.met.indexOf(one) < 0) S.met.push(one);
    fresh(); S.clip.style.opacity = S.kase.style.opacity = 1; S.kase.classList.remove('is-read'); S.kase.classList.toggle('is-blank', S.done > 0); glow(false); pull(0); say('bridge.measure'); aloud('measure'); S.phase = 'tape'; anim(S.box, [{ opacity: 0 }, { opacity: 1 }], 300); hintIn(S.done ? 8000 : 900);
    (S.done < ROUNDS - 1 ? pair(S.done + 1) : []).forEach(function (id) { id = G.formId(G.profile, id); var o = G.creaturePoses(id) || {}; [G.creatureImg(id), o.happy, o.hurt].forEach(function (u) { if (u) { var i = new Image(); i.src = u; } }); });
  }
  function log(c) { var e = el(c, S.box), t = { el: e, x: 0, y: 0, r: 0 }; t.wood = canvas('', e, S.long * S.u, LOG.h); return t; }
  // in the play place of the camp by the fire, as the waffle, open for every class (LEVEL scales to G.numbersTo()):
  // measuring length (school-levels.md: Fælles Mål, "måle længde", and the draft plan's geometry and measuring)
  if (G.fireCamp && G.fireCamp()) (G.smallGames = G.smallGames || []).push({ id: 'bridge', cls: 'gs-open is-bridge', icon: '<i></i>', label: 'bridge.measure', ready: function () { return true; } });
  G.bridge = { levels: LEVEL };   // for the test script
  G.screens.bridge = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'camp', t0 = currentTier(), reach = REACHES[t0], g = G.profile.grade | 0, v;
      var lv = LEVEL[reach];
      S = v = { level: lv, grade: g, startTier: t0, tier: t0, reach: reach, u: lv.u, long: lv.long, root: root, back0: back, again: !!(params && params.again), said: {}, done: 0, met: [], timers: [], bits: [], phase: 'busy', out: 0, font: getComputedStyle(document.documentElement).getPropertyValue('--display') || 'sans-serif', mlog: G.miniLog ? G.miniLog('bridge', { back: back, grade: g, reach: reach, again: !!(params && params.again) }) : null };
      G.music('camp'); el('bg br-bg', root); S.box = el('br-box', root); S.cl = el('br-cliff', S.box); S.cr = el('br-cliff', S.box); el('br-stump is-l', S.box); el('br-stump is-r', S.box);
      S.work = log('br-log'); S.work.rule = canvas('br-rule', S.work.el, S.long * S.u, 38); S.off = log('br-log is-off'); S.kerf = el('br-kerf', S.box); S.saw = el('br-saw', S.box); S.mark = el('br-mark', S.box);
      S.clip = el('br-clip', S.box); S.clip.style.width = S.long * S.u + 'px'; S.tape = canvas('br-tape', S.clip, S.long * S.u, 38); S.kase = el('br-case', S.box, '<div><b></b></div>'); S.num = S.kase.querySelector('b'); S.ring = el('br-ring', S.box, '<div></div>'); S.hand = el('br-hand', S.box, HAND); S.head = el('br-head', S.box);
      S.stars = G.playStars(root, ROUNDS); G.homeButton(root, function () { G.go(back); });
      root.addEventListener('pointerdown', down); root.addEventListener('pointermove', drag); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', up);
      S.log = new Image(); S.log.src = DIR + 'log.webp'; var font = document.fonts && document.fonts.load ? document.fonts.load('600 20px ' + S.font) : null;
      Promise.all([S.log.decode().catch(function () {}), font]).catch(function () {}).then(function () { if (S !== v) return; ruler(S.tape, S.long, 38); ask(); });
    },
    exit: function () { if (!S) return; if (S.mlog) S.mlog.end(false); clearTimeout(S.hintT); S.timers.forEach(clearTimeout); unsay('measure'); unsay('saw'); S = null; visit++; },
    // for the test script
    _state: function () { return S && { done: S.done, phase: S.phase, over: !!S.over, gap: S.gap, read: S.read, saw: S.at, deep: S.deep, last: S.last, dip: !!S.dip, stick: !!S.stick, step: S.u, tape: [S.xl + S.out + OVER + 42, TOP + 18], handle: [LOG.x + S.sx, LOG.y - 170], log: LOG.x, left: S.xl, right: S.xr, over1: S.a && S.a.x > S.xr }; }
  };
})();
