/* The camp by the fire: the game's camp since 29 December 2026 (G.fireCamp in core.js; ?camp=old shows the tree house). It shows the child's
   own team from the save, and what a day brings is in camp3d-day.js. ?try=new-camp-3d (&day=1, 7 or 30), only on this Mac and on the test
   address, still opens the test of 28 December: made-up things to place and the story book. How it is made: design/day-2026-12-28/camp-test/plan.md.

   No real-time 3D: pictures rendered in the look of the 3D GroMonsters (assets/camp3d/), each its own layer. A real camera
   gliding sideways over flat ground moves each spot by how near it is, which is a straight skew of the ground picture and a
   plain shift of whatever stands on it. So feet stay on the grass, and every frame only writes transform and opacity.

   The team is the child's real one: a swap sets p.team and calls G.save(), as today's camp does. What stands and hangs here is
   not saved: the real camp only reads p.treeThings, and only where "What I can now" is on. S.things has the format of p.treeThings (screens/tree.js): { id, from, at, fresh }, and one that stands in
   the camp has an extra, optional pos: { x, y }. from: skill, chest, book, win, region or game.

   S.own (src/camp-home.js, not with ?home=0): the real camp where what he earned stands, is saved where he puts it, and the chest comes. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, qs = new URLSearchParams(location.search);
  var DIR = 'assets/camp3d/', ART = Object.assign({ square: [390, 390] }, G.CAMP3D_ART, G.CAMP_THINGS && G.CAMP_THINGS.sizes);
  var W = 1280, H = 800, YH = 330, YF = 700;         // the horizon, and the front row where a thing has its full size
  var YAW = 64, NEAR = 150;                          // how far the camera moves the far and the near end of the ground
  var FIRE = { x: 696, y: 640 };
  var SEAT = { x: 318, y: 742 }, BENCH = { x: 1012, y: 548 };
  var REST = [{ x: 330, y: 743, up: 186, w: 316 }, { x: 938, y: 549, up: 64, w: 182 }, { x: 1082, y: 549, up: 64, w: 186 }, { x: 524, y: 640, up: 0, w: 150 }];   // the last: the newest friend, on the grass
  var LEFT = -.7;                                    // the camera's end to the left: there the picture of the tree ends
  // the size of its form: a grown one is a little larger, the next form larger still. S.was: how one looked before the battle, until it is told
  function stature(base) { var w = S.was[base]; return form(base) !== base ? 1.16 : G.isGrown && G.profile && G.isGrown(base) && !(w && w.small) ? 1.08 : 1; }
  // one without a sitting picture stands calmly in its square one (data/camp3d-box.js): made as large as the sitting ones
  function boxOf(f) { return (G.CAMP3D_BOX || {})[f] || [60, 90, 940, 910, 300, 700]; }
  function fit(f) { var b = boxOf(f); return ART[f + '-sit'] ? 1 : Math.min(372 / (b[2] - b[0]), 400 / (b[3] - b[1]), 390 * 1.5 / 1000) * 1000 / 390; }
  function bulk(t) { return (t.id === 'crabbi' ? .86 : t.id === 'narli2' ? (t.slot === 0 ? 1.12 : .94) : 1) * fit(t.id) * stature(t.base); }   // the round one looks bigger than it is; narli2 stands proud as fighter and stays tidy on the bench
  var NOTES = { shell: 60, star: 64, acorn: 55, cone: 57, crystal: 76, feather: 72, flake: 79, lava: 48, bell: 67, leaf: 62 };
  // seven hooks along the whole branch (in the picture of the tree): one by the trunk, six from the fighter's ear to the end; none before the fighter or the door
  var HOOK = [[330, 270], [617, 290], [706, 252], [795, 240], [882, 266], [970, 252], [1052, 262]];
  var DROP = [6, 20, 58, 34, 50, 22, 36];
  var KIND = { bay: ['shell', 'star'], forest: ['acorn', 'cone', 'leaf'], volcano: ['lava'], snow: ['flake'], cave: ['crystal'], sky: ['feather', 'bell'], swamp: ['leaf'] };

  /* What can stand in the camp. w: width at the front. flat: lies on the ground. do: two answers to a finger. */
  var ITEMS = {
    post: { w: 150, lamp: [.72, .4], do: ['lamp', 'sway'] }, rug: { w: 340, flat: 1, do: ['roll', 'bump'] },
    swing: { w: 270, do: ['swing', 'swingHigh'] }, bridge: { w: 330, do: ['planks', 'bounce'] }, flag: { w: 170, do: ['wave', 'salute'] },
    pond: { w: 262, flat: 1, do: ['splash', 'frog'] }, nest: { w: 190, do: ['peep', 'bounce'] }, shell: { w: 150, do: ['pearl', 'bubbles'] },
    mush: { w: 150, do: ['boing', 'spores'] }, lava: { w: 150, do: ['puff', 'rumble'] }, crystal: { w: 150, do: ['chime', 'shine'] },
    wheel: { w: 150, do: ['spin', 'spinBack'] }, glow: { w: 170, lamp: [.72, .36], do: ['nod', 'spores'] }, drum: { w: 130, do: ['drum', 'drumRoll'] }
  };
  if (G.CAMP_THINGS) Object.assign(ITEMS, G.CAMP_THINGS.items);
  G.campItem = function (k) { return Object.prototype.hasOwnProperty.call(ITEMS, k) ? ITEMS[k] : null; };
  // what is out after how long, each { id, from, at, fresh, pos } like an entry of p.treeThings
  function skill(region, n) { return { id: 'skill-' + region + '-tal-t0' + n, from: 'skill' }; }
  function camp(k, from, x, y) { return { id: 'camp-' + k, from: from, pos: { x: x, y: y } }; }
  var WEEK = [skill('bay', 1), skill('forest', 2), { id: 'lantern', from: 'chest' }, skill('bay', 3), skill('forest', 4), camp('post', 'win', 806, 486), camp('rug', 'game', 560, 520), camp('shell', 'region', 34, 640)];
  var MONTH = WEEK.concat([skill('volcano', 5), skill('snow', 6), skill('cave', 7), skill('sky', 8), { id: 'bell', from: 'chest' },
    camp('tent2', 'win', 560, 478), camp('swing', 'win', 1290, 566), camp('pond', 'game', 474, 636), camp('mush', 'region', 172, 592), camp('flag', 'win', 1192, 458), camp('nest', 'game', 1322, 478), camp('lava', 'region', 1392, 622), camp('crystal', 'region', -52, 610)]);
  var DAYS = { 1: { things: [], offer: ['post', 'mush', 'flag'] }, 7: { things: WEEK, offer: ['swing', 'pond', 'nest'] }, 30: { things: MONTH, offer: ['wheel', 'drum', 'glow'] } };

  var FRONT = YH + (H - YH) * 2 / 3;                 // from here down is the front third of the ground
  var home = { real: true, things: [] }, kept = null, gift = qs.get('chest') !== '0';   // kept: his things while the page is open. gift: is there something to open (&chest=0: nothing)
  var S = null, signN = 0, tentN = 0;   // signN: the way sign has two answers, one for every other visit; one clear tap is still the way out
  function el(c, p) { var e = document.createElement('div'); e.className = c; if (p) p.appendChild(e); return e; }
  function pic(n, c, p) { var i = new Image(); i.className = c || ''; i.draggable = false; i.alt = ''; i.src = /\//.test(n) ? n : DIR + n + '.webp'; if (p) p.appendChild(i); return i; }
  function anim(e, f, o) { try { return e.animate(f, typeof o === 'number' ? { duration: o, easing: 'ease-out' } : o); } catch (x) { return null; } }
  function later(f, ms) { var v = S; S.timers.push(setTimeout(function () { if (S === v) f(); }, ms)); }
  function pluck(m) { try { G.audio.pluck(m); } catch (e) { /* no sound */ } }
  function cry(id) { try { G.audio.cry(id); } catch (e) { /* no sound */ } }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function near(y) { return (y - YH) / (H - YH); }
  function size(y) { return .22 + .78 * (y - YH) / (YF - YH); }
  function shift(y) { return -S.cx * (YAW + NEAR * near(y)); }
  function rise(y) { return S.cy * 16 * near(y); }

  /* ---------- things that stand on the ground ---------- */
  // o: { art, w (at the front), x, y, key, glow, fixed, flip }. t.b is the part that moves when touched, its foot is the origin
  function thing(o) {
    var a = ART[o.art] || [360, 360], t = { o: o, x: o.x, y: o.y, up: o.up || 0, k: o.w / a[0], art: a, key: o.key, flip: o.flip || 1, turn: 0 };
    t.el = el('c3-t', S.world);
    if (!o.flat) { t.contact = el('c3-contact', t.el); t.contact.style.cssText = 'width:' + a[0] * (o.foot || .9) + 'px;height:' + a[0] * (o.foot || .9) * (o.deep || .34) + 'px;margin-left:' + -a[0] * (o.foot || .9) / 2 + 'px;margin-top:' + -a[0] * (o.foot || .9) * (o.deep || .34) * .8 + 'px'; }
    if (o.shadow !== 0 && !o.flat) { t.sh = pic(o.shadow || o.art + '_s', 'c3-shadow', t.el); t.sh.style.cssText = 'width:' + (a[0] + 64) + 'px;height:' + (a[1] + 64) + 'px;left:' + -(a[0] / 2 + 32) + 'px;top:' + -(a[1] + 32) + 'px;transform-origin:50% ' + (a[1] + 32) + 'px'; }
    t.b = el('c3-b', t.el); t.b.style.cssText = 'width:' + a[0] + 'px;height:' + a[1] + 'px;left:' + -a[0] / 2 + 'px;top:' + -a[1] * (o.flat ? .55 : 1) + 'px';
    if (o.flat) t.b.style.transformOrigin = '50% 60%';
    t.img = pic(o.pic || o.art, 'c3-full', t.b);
    if (o.glow) t.g = pic(o.art + '_g', 'c3-full c3-lit', t.b);
    if (o.key) {
      var s = o.w / a[0] * size(o.y), hw = Math.max(a[0] * (o.hit || .86), 96 / s), hh = Math.max(a[1] * (o.hit || .86), 96 / s);
      t.hit = el('c3-hit', t.el); t.hit.dataset.k = o.key; t.hit.style.cssText = 'width:' + hw + 'px;height:' + hh + 'px;left:' + -hw / 2 + 'px;top:' + (o.flat ? -hh * .55 : -hh) + 'px'; t.hit._t = t;
    }
    S.all.push(t); light(t); put(t); return t;
  }
  function put(t) {
    var s = t.k * size(t.y) * (t.big || 1), x = t.x + shift(t.y), y = t.y + rise(t.y), half = t.art[0] * s * .5 + 70 * s, away = !t.held && !!t.item && (x + half < 0 || x - half > W);
    if (away !== t.away) { t.away = away; t.el.style.display = away ? 'none' : ''; } if (away) return;
    t.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + (s * (t.wide || 1)).toFixed(4) + ',' + s.toFixed(4) + ')';
  }
  function byFire(x) { return Math.abs(x - FIRE.x) < 280; }
  // a GroMonster near the fire is always behind it, also in a hand: nobody goes through or in front of the flames
  function order(t) { t.el.style.zIndex = t.id && byFire(t.x) && (t.held || t.go) ? clamp(Math.round(t.y) + 2, 575, 676) : t.held ? 900 : Math.round(t.o.flat ? t.y - 40 : t.y) + (t.o.above || 0); }
  // the shadow points away from the fire and is longer further out; warm light fades with distance
  function light(t) {
    order(t);
    var dx = t.x - FIRE.x, dy = (t.y - FIRE.y) * 2.4, d = Math.sqrt(dx * dx + dy * dy) || 1, len = .45 + Math.min(.5, d / 1500), a = dx / d * len, b = dy / d * len * .42;
    if (Math.abs(b) < .13) b = b < 0 ? -.13 : .13;
    if (t.sh) { t.shx = a; t.shy = b; t.sh.style.transform = 'matrix(' + t.flip + ',0,' + (-a).toFixed(3) + ',' + (-b).toFixed(3) + ',0,0)'; }
    t.warm = clamp(1.3 - d / 760, .12, 1); t.cold = clamp(d / 640 - .35, 0, .8);
  }

  /* ---------- small bits that fly: only transform and opacity, taken from a pool ---------- */
  // a firefly before the flame looks like a green speck in it: none flies there. They move with the ground the fire stands on, so it holds when the view glides too
  function inFlame(x, y, dx, dy) { for (var i = 0; i <= 8; i++) { var u = x + dx * i / 8, v = y + dy * i / 8; if (Math.abs(u - FIRE.x) < 125 && v > 400 && v < 690) return true; } return false; }
  function bit(kind, x, y, dx, dy, ms, o) {
    o = o || {}; if (S.bits > 60) return; var home = S.air; if (kind === 'fly') { home = S.flies; x -= shift(FIRE.y); y -= rise(FIRE.y); if (inFlame(x, y, dx, dy)) return; } S.bits++;
    var e = S.pool.pop() || el('c3-bit', S.air), v = S, sc = o.s || 1, r = o.r || 0; e.className = 'c3-bit b-' + kind; e.style.display = '';
    if (e.parentNode !== home) home.appendChild(e);
    var mid = o.up !== undefined ? o.up : 0, a = anim(e, [
      { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + sc * .3 + ')', opacity: 0 },
      { transform: 'translate3d(' + (x + dx * .3) + 'px,' + (y + dy * .45 - mid * .6) + 'px,0) scale(' + sc + ') rotate(' + r * .4 + 'deg)', opacity: 1, offset: .22 },
      { transform: 'translate3d(' + (x + dx * .7) + 'px,' + (y + dy * .8 - mid) + 'px,0) scale(' + sc * .9 + ') rotate(' + r * .8 + 'deg)', opacity: .9, offset: .68 },
      { transform: 'translate3d(' + (x + dx) + 'px,' + (y + dy) + 'px,0) scale(' + sc * .4 + ') rotate(' + r + 'deg)', opacity: 0 }], { duration: ms, delay: o.wait || 0, easing: 'linear', fill: 'backwards' });
    function done() { e.style.display = 'none'; if (S === v) { v.bits--; v.pool.push(e); } }
    if (a) a.onfinish = done; else done();
  }
  function burst(kind, x, y, n, o) {
    o = o || {}; for (var i = 0; i < n; i++) { var a = (o.from || 0) + Math.random() * (o.arc || 6.28), r = (o.r || 90) * (.5 + Math.random() * .6); bit(kind, x, y, Math.cos(a) * r, Math.sin(a) * r * .8 - (o.lift || 0), 600 + Math.random() * 500, { s: (o.s || 1) * (.6 + Math.random() * .6), up: o.up || 26, r: Math.random() * 300 - 150, wait: i * (o.step || 0) }); }
  }
  function at(t, fx, fy) { var s = t.k * size(t.y) * (t.big || 1), r = { x: t.x + shift(t.y) + (fx - .5) * t.art[0] * s, y: t.y + rise(t.y) - (t.up || 0) - (1 - fy) * t.art[1] * s }; return r; }

  /* ---------- what a finger makes a thing do ---------- */
  var squash = [{ transform: 'scale(1,1)' }, { transform: 'scale(1.16,.8)' }, { transform: 'scale(.9,1.14)' }, { transform: 'scale(1.05,.95)' }, { transform: 'scale(1,1)' }];
  function wobble(d) { return [{ transform: 'rotate(0)' }, { transform: 'rotate(' + d + 'deg)' }, { transform: 'rotate(' + -d * .8 + 'deg)' }, { transform: 'rotate(' + d * .5 + 'deg)' }, { transform: 'rotate(' + -d * .2 + 'deg)' }, { transform: 'rotate(0)' }]; }
  function hop(h) { return [{ transform: 'translateY(0) scale(1.1,.86)' }, { transform: 'translateY(' + -h + 'px) scale(.94,1.08)', easing: 'ease-in' }, { transform: 'translateY(0) scale(1.12,.86)' }, { transform: 'translateY(' + -h * .3 + 'px) scale(1,1)' }, { transform: 'translateY(0) scale(1,1)' }]; }
  var DO = {
    lamp: function (t) { t.off = !t.off; t.halo.style.opacity = t.off ? 0 : 1; if (t.dark) t.dark.style.opacity = t.off ? 1 : 0; G.sfx(t.off ? 'unpick' : 'spark'); anim(t.b, wobble(4), 700); },
    sway: function (t) { anim(t.b, wobble(9), 1100); G.sfx('step'); var p = at(t, .72, .4); for (var i = 0; i < 4; i++) bit('fly', p.x, p.y, Math.cos(i * 1.6) * 60, Math.sin(i * 1.6) * 40, 1500, { up: 30, wait: i * 90 }); },
    roll: function (t) { anim(t.b, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12) translateY(-20px)' }, { transform: 'scaleX(.12) translateY(-20px)' }, { transform: 'scaleX(1.06)' }, { transform: 'scaleX(1)' }], 1000); G.sfx('whoosh'); },
    bump: function (t) { anim(t.b, [{ transform: 'skewX(0)' }, { transform: 'skewX(14deg) scaleY(1.3)' }, { transform: 'skewX(-12deg) scaleY(1.2)' }, { transform: 'skewX(6deg) scaleY(1.1)' }, { transform: 'skewX(0)' }], 800); G.sfx('step'); var p = at(t, .5, .8); burst('dust', p.x, p.y, 8, { r: 110, up: 8 }); },
    swing: function (t) { anim(t.seat, wobble(24), { duration: 2600, easing: 'ease-in-out' }); G.sfx('whoosh'); },
    swingHigh: function (t) { anim(t.seat, wobble(46), { duration: 2600, easing: 'ease-in-out' }); G.sfx('whoosh'); later(function () { G.sfx('whoosh'); }, 520); var p = at(t, .5, .7); burst('star', p.x, p.y, 6, { r: 80 }); },
    planks: function (t) { anim(t.b, squash, 600); [55, 57, 60, 64, 67].forEach(function (m, i) { later(function () { pluck(m); var p = at(t, .15 + i * .17, .35); bit('note', p.x, p.y, 0, -60, 800, { up: 20 }); }, i * 95); }); },
    bounce: function (t) { anim(t.b, hop(26), 650); G.sfx('snap'); var p = at(t, .5, .95); burst('leaf', p.x, p.y, 7, { r: 90 }); },
    wave: function (t) { anim(t.b, [{ transform: 'skewX(0)' }, { transform: 'skewX(-9deg)' }, { transform: 'skewX(8deg)' }, { transform: 'skewX(-6deg)' }, { transform: 'skewX(3deg)' }, { transform: 'skewX(0)' }], { duration: 1400, easing: 'ease-in-out' }); G.sfx('whoosh'); },
    salute: function (t) { anim(t.b, hop(40), 700); [60, 64, 67].forEach(function (m, i) { later(function () { pluck(m); }, i * 110); }); var p = at(t, .6, .2); burst('star', p.x, p.y, 9, { r: 100 }); },
    splash: function (t) { var p = at(t, .5, 0); p.y = t.y + rise(t.y); burst('drop', p.x, p.y, 14, { from: 3.5, arc: 2.4, r: 110, up: 50 }); ring(p.x, p.y, 1); G.sfx('splash'); anim(t.b, squash, 500); },
    frog: function (t) { var p = at(t, .5, 0), id = 'paddo', y = t.y + rise(t.y); G.sfx('splash'); ring(p.x, y, .8); var f = pic('assets/creatures/3d/small/' + id + '.webp', 'c3-frog', S.air); anim(f, [{ transform: 'translate3d(' + (p.x - 40) + 'px,' + (y - 20) + 'px,0) scale(.3)', opacity: 0 }, { transform: 'translate3d(' + (p.x - 45) + 'px,' + (y - 130) + 'px,0) scale(1) rotate(-8deg)', opacity: 1, offset: .3 }, { transform: 'translate3d(' + (p.x - 45) + 'px,' + (y - 134) + 'px,0) scale(1) rotate(8deg)', opacity: 1, offset: .6 }, { transform: 'translate3d(' + (p.x - 40) + 'px,' + (y - 20) + 'px,0) scale(.3)', opacity: 0 }], 1300).onfinish = function () { f.remove(); }; later(function () { cry(id); }, 220); },
    peep: function (t) { anim(t.b, wobble(6), 700); [79, 83, 81].forEach(function (m, i) { later(function () { pluck(m); var p = at(t, .35 + i * .15, .3); bit('note', p.x, p.y, (i - 1) * 24, -70, 900, { up: 20 }); }, i * 130); }); },
    pearl: function (t) { anim(t.b, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.05,.72)' }, { transform: 'scale(.95,1.22)' }, { transform: 'scale(1,1)' }], 600); flash(t, .5, .6, 1.5); pluck(72); later(function () { pluck(79); }, 90); },
    bubbles: function (t) { anim(t.b, squash, 600); var p = at(t, .5, .5); for (var i = 0; i < 9; i++) bit('bubble', p.x + (i - 4) * 9, p.y, (i - 4) * 12, -150 - Math.random() * 60, 1500, { wait: i * 70, s: .6 + Math.random() }); G.sfx('splash'); },
    boing: function (t) { anim(t.b, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.3,.5)' }, { transform: 'scale(.8,1.35)' }, { transform: 'scale(1.14,.86)' }, { transform: 'scale(.95,1.07)' }, { transform: 'scale(1,1)' }], 900); pluck(48); later(function () { pluck(60); }, 120); },
    spores: function (t) { anim(t.b, wobble(7), 900); var p = at(t, .5, .25); burst('fly', p.x, p.y, 12, { r: 120, up: 50, lift: 50 }); G.sfx('spark'); },
    puff: function (t) { anim(t.b, squash, 600); var p = at(t, .5, .06); for (var i = 0; i < 6; i++) bit('smoke', p.x, p.y, (Math.random() - .5) * 60, -120, 1500, { wait: i * 90, s: 1 + i * .3 }); burst('spark', p.x, p.y, 9, { from: 3.9, arc: 1.7, r: 130, up: 40 }); G.sfx('charge'); },
    rumble: function (t) { anim(t.b, [0, 5, -5, 5, -5, 4, -3, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 600); flash(t, .5, .5, 2); G.sfx('hit'); },
    chime: function (t) { [72, 76, 79, 84].forEach(function (m, i) { later(function () { pluck(m); }, i * 90); }); flash(t, .5, .5, 2); anim(t.b, squash, 600); },
    shine: function (t) { var p = at(t, .5, .3); burst('star', p.x, p.y, 12, { r: 120 }); anim(t.b, wobble(5), 700); pluck(81); },
    spin: function (t) { anim(t.top, [{ transform: 'rotate(0)' }, { transform: 'rotate(1440deg)' }], { duration: 2600, easing: 'cubic-bezier(.1,.6,.2,1)' }); G.sfx('whoosh'); },
    spinBack: function (t) { anim(t.top, [{ transform: 'rotate(0)' }, { transform: 'rotate(-1080deg)' }], { duration: 2200, easing: 'cubic-bezier(.1,.6,.2,1)' }); var p = at(t, .5, .2); burst('leaf', p.x, p.y, 9, { r: 120 }); G.sfx('whoosh'); },
    nod: function (t) { anim(t.b, wobble(12), 1300); flash(t, .72, .4, 1.6); pluck(67); later(function () { pluck(74); }, 160); },
    drum: function (t) { anim(t.b, squash, 380); pluck(40); G.sfx('step'); later(function () { pluck(40); anim(t.b, squash, 380); }, 220); },
    drumRoll: function (t) { for (var i = 0; i < 7; i++) later(function () { pluck(38 + Math.random() * 6 | 0); anim(t.b, squash, 180); }, i * 100); var p = at(t, .5, .1); burst('note', p.x, p.y, 6, { from: 3.9, arc: 1.6, r: 110 }); },
    // answers of the things a child earns (data/camp-things.js)
    nod2: function (t) { anim(t.b, wobble(10), 900); pluck(65); later(function () { pluck(69); }, 150); },
    snow: function (t) { anim(t.b, squash, 600); var p = at(t, .5, .1); burst('snow', p.x, p.y, 14, { r: 130, up: 50 }); pluck(84); },
    peek: function (t) { var id = S.own && S.own.mates()[0] || G.profile && G.profile.starter, p = at(t, .5, .45), f = pic(small(form(id)), 'c3-frog', S.air); anim(t.b, wobble(3), 600); anim(f, [{ transform: 'translate3d(' + (p.x - 45) + 'px,' + (p.y - 30) + 'px,0) scale(.2)', opacity: 0 }, { transform: 'translate3d(' + (p.x - 45) + 'px,' + (p.y - 74) + 'px,0) scale(1) rotate(-8deg)', opacity: 1, offset: .25 }, { transform: 'translate3d(' + (p.x - 45) + 'px,' + (p.y - 76) + 'px,0) scale(1) rotate(8deg)', opacity: 1, offset: .7 }, { transform: 'translate3d(' + (p.x - 45) + 'px,' + (p.y - 30) + 'px,0) scale(.2)', opacity: 0 }], 1500).onfinish = function () { f.remove(); }; later(function () { cry(form(id)); }, 330); },
    petals: function (t) { anim(t.b, wobble(5), 800); var p = at(t, .5, .3); burst('petal', p.x, p.y, 12, { from: 3.5, arc: 2.4, r: 120, up: 50 }); pluck(74); later(function () { pluck(77); }, 120); },
    bees: function (t) { anim(t.b, [0, 4, -4, 4, -4, 3, -2, 0].map(function (v) { return { transform: 'translateX(' + v + 'px)' }; }), 700); var p = at(t, .5, .4); burst('fly', p.x, p.y, 10, { r: 150, up: 30 }); G.sfx('spark'); },
    tower: function (t) { anim(t.b, [0, 7, -6, 9, -8, 4, -2, 0].map(function (v) { return { transform: 'skewX(' + v + 'deg)' }; }), { duration: 1500, easing: 'ease-in-out' }); [48, 52, 55, 60].forEach(function (m, i) { later(function () { pluck(m); }, i * 170); }); },
    rock: function (t) { anim(t.b, wobble(13), { duration: 2000, easing: 'ease-in-out' }); G.sfx('whoosh'); },
    gallop: function (t) { anim(t.b, [0, 1, 2, 3, 4, 5, 6].map(function (i) { return { transform: i % 6 ? 'translateY(' + (i % 2 ? -22 : 0) + 'px) rotate(' + (i % 2 ? -9 : 9) + 'deg)' : 'none' }; }), 1500); [0, 1, 2, 3, 4].forEach(function (i) { later(function () { G.sfx('step'); }, i * 250); }); var p = at(t, .5, .95); burst('dust', p.x, p.y, 7, { r: 90, up: 8, step: 120 }); },
    steam: function (t) { anim(t.b, [0, 3, -3, 3, -3, 2, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }), 900); var p = at(t, .3, .5); for (var i = 0; i < 6; i++) bit('smoke', p.x, p.y, -20 - i * 6, -120, 1500, { wait: i * 110, s: .8 + i * .2 }); pluck(79); later(function () { pluck(86); }, 200); },
    sway2: function (t) { anim(t.b, wobble(8), 1300); G.sfx('whoosh'); },
    gong: function (t) { anim(t.b, wobble(3), 1100); pluck(43); later(function () { pluck(50); }, 60); var p = at(t, .5, .5); ring(p.x, p.y, 1); },
    gongBig: function (t) { anim(t.b, squash, 600); pluck(36); later(function () { pluck(43); }, 70); flash(t, .5, .5, 2); var p = at(t, .5, .5); ring(p.x, p.y, 1.2); later(function () { ring(p.x, p.y, 1.7); }, 220); S.mon.forEach(function (m) { if (!m.busy) anim(m.b, hop(20), 520); }); },
    roll2: function (t) { anim(t.b, [{ transform: 'translateX(0)' }, { transform: 'translateX(34px) rotate(2deg)' }, { transform: 'translateX(-26px) rotate(-2deg)' }, { transform: 'translateX(10px)' }, { transform: 'none' }], { duration: 1300, easing: 'ease-in-out' }); G.sfx('step'); var p = at(t, .5, .2); burst('star', p.x, p.y, 7, { r: 90 }); },
    scale: function (t) { [60, 62, 64, 67, 69, 72].forEach(function (m, i) { later(function () { pluck(m); var p = at(t, .16 + i * .135, .3); bit('note', p.x, p.y, 0, -66, 800, { up: 20 }); }, i * 120); }); anim(t.b, squash, 420); },
    scaleDown: function (t) { [72, 69, 67, 64, 62, 60].forEach(function (m, i) { later(function () { pluck(m); var p = at(t, .84 - i * .135, .3); bit('star', p.x, p.y, 0, -56, 800, { up: 20, s: .8 }); }, i * 90); }); anim(t.b, wobble(2), 700); },
    rise: function (t) { anim(t.b, [{ transform: 'none' }, { transform: 'translateY(-90px) rotate(4deg)', offset: .4 }, { transform: 'translateY(-96px) rotate(-4deg)', offset: .6 }, { transform: 'none' }], { duration: 2600, easing: 'ease-in-out' }); G.sfx('whoosh'); },
    turn: function (t) { anim(t.b, [1, -1, 1, -1, 1].map(function (v) { return { transform: 'scaleX(' + v + ')' }; }), { duration: 1700, easing: 'ease-in-out' }); G.sfx('whoosh'); },
    crow: function (t) { anim(t.b, hop(24), 620); [67, 72, 76, 72].forEach(function (m, i) { later(function () { pluck(m); }, i * 110); }); var p = at(t, .5, .1); burst('note', p.x, p.y, 4, { from: 3.9, arc: 1.6, r: 100 }); },
    wish: function (t) { G.sfx('splash'); var p = at(t, .5, .6); burst('drop', p.x, p.y, 9, { from: 3.7, arc: 2, r: 100, up: 50 }); later(function () { var q = at(t, .5, .4); burst('star', q.x, q.y, 8, { from: 3.9, arc: 1.5, r: 120, up: 30 }); pluck(79); }, 420); },
    tilt: function (t) { anim(t.b, [{ transform: 'none' }, { transform: 'rotate(-14deg)', offset: .35 }, { transform: 'rotate(-14deg)', offset: .7 }, { transform: 'none' }], { duration: 1600, easing: 'ease-in-out' }); G.sfx('step'); },
    stars: function (t) { anim(t.b, wobble(4), 700); for (var i = 0; i < 7; i++) bit('star', 420 + Math.random() * 700, 40 + Math.random() * 180, 0, 10, 1500, { wait: i * 130, s: .7 + Math.random() * .7 }); pluck(84); later(function () { pluck(88); }, 200); },
    whirl: function (t) { anim(t.b, wobble(3), 700); G.sfx('step'); }
  };
  function ring(x, y, s) { var e = el('c3-ring', S.air); anim(e, [{ transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + s * .2 + ',' + s * .07 + ')', opacity: .9 }, { transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(' + s + ',' + s * .36 + ')', opacity: 0 }], 800).onfinish = function () { e.remove(); }; }
  function flash(t, fx, fy, s) { var e = pic('halo', 'c3-flash', S.air), p = at(t, fx, fy), m = 'translate3d(' + (p.x - 128) + 'px,' + (p.y - 128) + 'px,0) scale('; anim(e, [{ transform: m + s * .4 + ')', opacity: 0 }, { transform: m + s + ')', opacity: .9, offset: .35 }, { transform: m + s * 1.1 + ')', opacity: 0 }], 900).onfinish = function () { e.remove(); }; }
  function answer(t, list) { t.turn = (t.turn + 1) % list.length; var f = list[(t.turn + list.length - 1) % list.length]; (typeof f === 'string' ? DO[f] : f)(t); }
  function small(id) { return (G.creatureThumb && G.creatureThumb(id)) || G.creatureImg(id); }

  /* ---------- the GroMonsters ---------- */
  function form(id) { var w = S && S.was[id]; return w && w.form || G.profile && G.formId && G.formId(G.profile, id) || id; }
  // how far its feet are above the bottom edge of its picture (390 wide)
  function sinkOf(f) { return f === 'crabbi' ? 34 : ART[f + '-sit'] ? 0 : (1000 - boxOf(f)[3]) * .39 + 7; }
  function shade(src, p) { var e = el('c3-shade', p); e.style.webkitMaskImage = e.style.maskImage = 'url(' + src + ')'; return e; }   // a flat cool colour in the shape of the picture; it never changes shape, so it is drawn once
  // the fire on one that has no picture of its own for it: warm on the side to the fire, drawn once. And its shadow
  function painted(cls, src, p, draw) { var c = document.createElement('canvas'), im = new Image(); c.width = c.height = 260; c.className = cls; p.appendChild(c); im.onload = function () { var z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; draw(z, im); }; im.src = src; return c; }
  function fireOn(z, im) {
    var n = 260, g = z.createLinearGradient(0, 0, n, n * .25); z.drawImage(im, 0, 0, n, n); z.globalCompositeOperation = 'source-in'; g.addColorStop(.3, 'rgba(255,146,48,0)'); g.addColorStop(.62, 'rgba(255,146,48,.3)'); g.addColorStop(.9, 'rgba(255,160,64,.62)'); z.fillStyle = g; z.fillRect(0, 0, n, n);
    var c = document.createElement('canvas'), y = c.getContext('2d'); c.width = c.height = n; y.drawImage(im, 0, 0, n, n); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#ffb25a'; y.fillRect(0, 0, n, n); y.globalCompositeOperation = 'destination-out'; y.filter = 'blur(3px)'; y.drawImage(im, -9, 3, n, n); y.drawImage(im, -9, 3, n, n);
    z.globalCompositeOperation = 'source-over'; z.globalAlpha = .8; z.drawImage(c, 0, 0);
  }
  function dark(z, im) { z.filter = 'blur(3px)'; z.drawImage(im, 0, 0, 260, 260); z.filter = 'none'; z.globalCompositeOperation = 'source-in'; z.fillStyle = '#050a18'; z.fillRect(0, 0, 260, 260); }
  // the large picture only for the one on the stump, when it is there; until then, and for the small ones, the small picture
  function sharpen(t) { if (t.own || t.sharp || t.slot !== 0) return; t.sharp = true; var im = new Image(); im.onload = function () { t.img.src = im.src; }; im.src = G.creatureImg(t.id); }
  function monster(base, slot) {
    var id = form(base), own = !!ART[id + '-sit'], o = { art: own ? id + '-sit' : 'square', pic: own ? null : small(id), shadow: own ? null : 0, w: 322, x: 0, y: 0, key: 'mon', glow: own, foot: .62, above: 2, hit: .8 };
    var t = thing(o); t.id = id; t.base = base; t.sink = sinkOf(id); t.cool = [shade(own ? DIR + id + '-sit.webp' : small(id), t.b)]; t.el.classList.add('c3-mon');
    t.own = own; t.hit.dataset.sfx = 'none';
    if (!own) {
      var q = boxOf(id), off = ((q[4] + q[5]) / 2 - 500) * .39, src = small(id); t.b.style.left = -195 - off + 'px'; t.img.onerror = function () { t.img.onerror = null; t.img.src = G.creatureImg(id); };
      t.g = painted('c3-full c3-lit', src, t.b, fireOn); t.sh = painted('c3-shadow', src, t.el, dark); t.el.insertBefore(t.sh, t.b);
      t.sh.style.cssText = 'position:absolute;width:390px;height:390px;left:' + (-195 - off) + 'px;top:-390px;transform-origin:50% ' + (390 - t.sink) + 'px';
    }
    if (own) { var c = pic(id + '-sit_c', 'c3-full c3-cool', t.b); t.cool.push(c); t.b.insertBefore(c, t.g); t.blink = pic(id + '-blink', 'c3-full c3-face', t.b); t.laugh = pic(id + '-laugh', 'c3-full c3-face', t.b); t.b.insertBefore(t.blink, t.cool[0]); t.b.insertBefore(t.laugh, t.cool[0]); }
    t.breath = t.b; t.slot = slot; sit(t, REST[slot]); return t;
  }
  function pose(t) { // place of a GroMonster: its foot on the ground (x, y), and how high it sits or is lifted (up)
    var s = t.k * (t.big || 1), x = t.x + shift(t.y), y = t.y + rise(t.y) - t.up;
    t.el.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + (s * t.flip).toFixed(4) + ',' + s.toFixed(4) + ')';
    var fy = t.up / s; t.contact.style.transform = 'translateY(' + (t.seated ? 0 : fy).toFixed(1) + 'px) scale(' + (t.seated ? .9 : clamp(1.1 - t.up / 260, .5, 1)) + ')';
    if (t.sh) { t.sh.style.opacity = t.seated ? 0 : .5; }
  }
  // the stump is as broad as the one on it needs: a large one with four long legs stands on it too, not in the air beside it
  function perch(t) { var f = t.own ? 0 : (boxOf(t.id)[5] - boxOf(t.id)[4]) * .39 * t.k, w = clamp(f / 176, 1, 1.32); if (f > 176 * w) t.k *= 176 * w / f; if (S.seat && S.seat.wide !== w) { S.seat.wide = w; put(S.seat); } }
  function sit(t, r) { t.hit.dataset.act = 'team-' + t.slot; sharpen(t); t.x = r.x; t.y = r.y; t.up = r.up; t.k = r.w / 390 * bulk(t); if (r === REST[0]) perch(t); t.up = r.up - t.sink * t.k; t.seated = true; t.flip = t.x > FIRE.x ? -1 : 1; light(t); t.sh && (t.sh.style.transform = 'matrix(1,0,' + (-t.shx * t.flip).toFixed(3) + ',' + (-t.shy).toFixed(3) + ',0,0)'); tone(t); pose(t); }
  function tone(t) { var d = Math.sqrt(Math.pow(t.x - FIRE.x, 2) + Math.pow((t.y - FIRE.y) * 2.4, 2)); t.warm = t.slot === 0 && t.seated ? .84 : clamp(1.05 - d / 420, .22, 1); var c = t.slot === 0 && t.seated ? 0 : clamp(d / 420 - .2, 0, .5); t.cool.forEach(function (e, i) { e.style.opacity = (i ? c : c * .5).toFixed(3); }); }
  function face(t, f, ms) { if (!t.laugh) return; if (S.asleep) { f = 'blink'; ms = 0; } clearTimeout(t.faceT); t.laugh.style.opacity = f === 'laugh' ? 1 : 0; t.blink.style.opacity = f === 'blink' ? 1 : 0; if (f && ms) t.faceT = setTimeout(function () { face(t, null); }, ms); }
  var MON = [
    function (t) { face(t, 'laugh', 1100); anim(t.b, hop(60), 720); cry(t.id); },
    function (t) { face(t, 'laugh', 1300); anim(t.b, [0, -7, 7, -7, 7, -5, 4, 0].map(function (r) { return { transform: 'rotate(' + r + 'deg) scale(1.02,.98)' }; }), 900); G.sfx('pick'); var p = at(t, .55, .2); burst('heart', p.x, p.y, 5, { from: 3.9, arc: 1.6, r: 90, up: 30 }); later(function () { cry(t.id); }, 160); },
    function (t) { face(t, 'blink', 420); anim(t.b, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.1,.88)', offset: .3 }, { transform: 'scale(1.1,.88)', offset: .5 }, { transform: 'scale(.9,1.12) rotate(5deg)', offset: .6 }, { transform: 'scale(1,1)' }], 900); later(function () { face(t, 'laugh', 900); var p = at(t, .8, .45); burst('star', p.x, p.y, 8, { r: 90 }); G.sfx('snap'); }, 470); },
    function (t) { face(t, 'laugh', 1000); anim(t.b, [{ transform: 'translateY(0) rotate(0)' }, { transform: 'translateY(-90px) rotate(180deg)' }, { transform: 'translateY(0) rotate(360deg) scale(1.1,.86)' }, { transform: 'translateY(0) rotate(360deg)' }], 850); G.sfx('whoosh'); }
  ];
  function walk(t, slot, bend, done) {
    var r = REST[slot], a = { x: t.x, y: t.y, up: t.up, k: t.k }, k1 = r.w / 390 * bulk(t), t0 = S.now, d = Math.abs(r.x - a.x) + Math.abs(r.y - a.y), ms = clamp(d * 1.9, 420, 1250), hops = Math.max(1, Math.round(ms / 270)); t.slot = slot; t.busy = true; t.seated = false; t.held = false; t.warmTill = 0; face(t, null);
    if ((a.x - FIRE.x) * (r.x - FIRE.x) < 0) bend = Math.min(bend, -90);   // past the fire: round the back of it
    t.flip = r.x > a.x ? 1 : -1;
    t.go = function (now) {
      var f = clamp((now - t0) / ms, 0, 1), e = f * f * (3 - 2 * f); t.x = a.x + (r.x - a.x) * e; t.y = a.y + (r.y - a.y) * e + Math.sin(e * Math.PI) * bend; t.k = a.k + (k1 - a.k) * e;
      var on = d < 260 ? a.up + (r.up - a.up) * e : f < .12 ? a.up * (1 - f / .12) : f > .85 ? r.up * (f - .85) / .15 : 0, h = Math.abs(Math.sin(f * hops * Math.PI)); t.up = on + h * (d < 260 ? 20 : 52) * (t.k / .8); t.b.style.transform = 'rotate(' + (Math.sin(f * hops * Math.PI * 2) * 5).toFixed(1) + 'deg) scale(' + (1.06 - h * .1).toFixed(3) + ',' + (.92 + h * .14).toFixed(3) + ')';
      var st = Math.floor(f * hops); if (st !== t.step && f < 1) { t.step = st; if (f > .05) G.sfx('step'); }
      light(t); tone(t); pose(t);
      if (f >= 1) { t.go = null; t.busy = false; t.b.style.transform = ''; sit(t, r); anim(t.b, squash, 450); if (done) done(); }
    };
  }
  // The newest friend that has no seat sits on the grass between the stump and the fire, so one that came home is seen here as it was
  // in the nest of the tree house (drawNest in screens/camp.js). It has no slot and is not one of S.mon: nobody swaps with it
  function newest() {
    var dex = G.profile.dex, team = G.profile.team; if (!S.life || team.indexOf(null) >= 0 || team.length < 3) return null;
    return G.friendIds().filter(function (id) { return team.indexOf(id) < 0 && G.creatures[id]; }).reduce(function (a, b) { return a && ((dex[a] || {}).caughtDay || 0) > ((dex[b] || {}).caughtDay || 0) ? a : b; }, null);
  }
  function guestBox(x, y) { return [x - 62, y - 130, x + 62, y]; }
  function guest(come) {
    var id = newest(), t = S.guest, best = null; if (t && t.base === id && t.id === form(id)) return;
    if (t) { clearTimeout(t.faceT); t.el.remove(); S.all.splice(S.all.indexOf(t), 1); S.guest = null; } if (!id) return;
    // where his own things leave room, as near to the middle of that grass as it can be
    for (var y = 580; y <= 720; y += 20) for (var x = 500; x <= 560; x += 12) { var b = guestBox(x, y), n = Math.abs(x - 524) + Math.abs(y - 640); others({}).forEach(function (q) { n += meet(b, foot(q, q.x, q.y)); }); if (!best || n < best.n) best = { x: x, y: y, n: n }; }
    REST[3].x = best.x; REST[3].y = best.y; t = S.guest = monster(id, 3); t.seated = false; t.hit.dataset.k = 'guest'; t.hit.dataset.act = 'nest'; pose(t);
    if (come) anim(t.b, [{ transform: 'translateY(-160px) scale(.8)', opacity: 0 }, { transform: 'translateY(0) scale(1.14,.84)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'ease-in', fill: 'backwards' });
  }
  function everyone() { return S.guest ? S.mon.concat(S.guest) : S.mon; }
  // a tap on the one that fights, or on the newest friend: it answers, and when the finger stays away its card opens. One on the bench
  // comes to fight instead (the voice has taught that, tip.fighter), and a second tap on it opens its card. Taps close together are play:
  // only a tap with none on the same one in the ALONE ms before it, and none after it, opens the card
  var ALONE = 1500;
  function cardSoon(t) {
    var n = S.cardN = (S.cardN || 0) + 1, before = t.tapAt; t.tapAt = S.now; if (!S.life || before != null && S.now - before < ALONE) return;
    later(function () { if (n === S.cardN && !S.hold && !t.busy && !t.held && !S.left && !S.opening && !S.wait && !S.choices && !open() && !busy()) S.life.card(t.base); }, 950);
  }
  function fighter() { return S.mon.filter(function (m) { return m.slot === 0; })[0]; }
  function swap(a) { // a: a substitute. The fighter leaves the seat first and goes to the bench; then the small one comes. They pass behind the fire
    var b = fighter(); if (!b || a === b || a.busy || b.busy) return;
    var s = a.slot, n = 0; function there() { if (++n === 2) cheer(a); }
    G.sfx('pick'); a.slot = 0; walk(b, s, -130, there); seatWhenFree(a, b, there); keepTeam();
  }
  function seatWhenFree(a, b, there) { a.busy = true; a.held = false; order(a); (function look() { if (b.x > 590 || !b.go) { a.busy = false; walk(a, 0, -80, there); } else later(look, 30); })(); }
  // a GroMonster in the hand comes after the finger. Near the seat the fighter gets up and goes; until it is away the small one waits behind the fire
  function follow(o) {
    var t = o.t, gx = o.px + o.dx, gy = o.py + o.dy + 90, f = o.gone ? o.gone.f : fighter();
    if (t.slot > 0 && !o.gone && gx < 640 && f && !f.busy) { o.gone = { f: f, s: t.slot, n: 0 }; t.slot = 0; walk(f, o.gone.s, -130, function () { o.gone.n++; if (o.gone.done) o.gone.done(); }); }
    if (o.gone && o.gone.f.x < 590) gx = Math.max(gx, 740);
    var q = clearOf(gx, gy); for (var i = 0; i < 2; i++) q = clearOf(gx - shift(q.y), gy - rise(q.y));
    var x = gx - shift(q.y), y = byFire(x) ? Math.min(q.y, 560) : q.y; t.x += (x - t.x) * .5; t.y += (y - t.y) * .5; t.up = Math.max(0, t.y + rise(t.y) - (o.py + o.dy));
    t.k = REST[0].w / 390 * bulk(t) * size(t.y) * 1.05; t.flip = t.x > FIRE.x ? -1 : 1; light(t); tone(t); pose(t);
  }
  function cheer(a) {
    G.sfx('win'); S.mon.forEach(function (m, i) { later(function () { face(m, 'laugh', 1300); anim(m.b, hop(m === a ? 70 : 34), 720); }, i * 110); }); if (S.life && G.creatures[a.id]) G.say(G.creatures[a.id].name + '. ' + G.t('team.ready'), { cut: true });
    var p = at(a, .5, .3); burst('star', p.x, p.y, 14, { r: 170, up: 40 }); wave(S.seat); stoke(.7);
  }
  function wave() { anim(S.pennant.b, [0, -7, 9, -6, 5, -2, 0].map(function (v) { return { transform: 'skewX(' + v + 'deg)' }; }), 1300); }
  function teamNow() { return [0, 1, 2].map(function (i) { var m = S.mon.filter(function (q) { return q.slot === i; })[0]; return m ? m.base : null; }); }
  // the same steps as setTeam in screens/camp.js: the team, what it opens, one save. In the real camp a place it opens is told at once
  function saveTeam(team, ms) { var p = G.profile; if (!p) return; p.team = team; var opened = G.openRegions(p); G.save(); if (S.life && opened.length) later(function () { S.life.swapped(opened); }, ms); }
  function keepTeam() { saveTeam(teamNow(), 2600); }
  // a soft light runs from one place to another, once
  function glide(p, a, b) { for (var i = 0; i < 3; i++) (function (h, k) { function m(q, s) { return 'translate3d(' + (q.x - 90) + 'px,' + (q.y - 90) + 'px,0) scale(' + s * k + ')'; } var c = { x: (a.x + b.x) / 2, y: Math.min(a.y, b.y) - 90 }, n = anim(h, [{ transform: m(a, .5), opacity: 0 }, { transform: m({ x: a.x * .8 + c.x * .2, y: a.y * .7 + c.y * .3 }, 1), opacity: 1, offset: .2 }, { transform: m(c, 1), opacity: 1, offset: .5 }, { transform: m({ x: b.x * .8 + c.x * .2, y: b.y * .7 + c.y * .3 }, 1), opacity: 1, offset: .8 }, { transform: m(b, 1.6), opacity: 0 }], { duration: 1700, delay: i * 90, easing: 'ease-in-out', fill: 'both' }); function off() { h.remove(); } if (n) n.onfinish = off; else off(); })(pic('halo', 'c3-glide', p), 1 - i * .25); }
  function guide() { // from the bench to the stump: a tap on a small one is the way
    var f = fighter(), a = S.mon.filter(function (m) { return m.slot > 0; })[0]; if (!f || !a || S.mon.some(function (m) { return m.busy || m.held; }) || S.hold || S.choices || S.wait || open() || busy()) return false;
    anim(a.b, hop(22), 620); glide(S.air, at(a, .5, .5), at(f, .5, .6)); later(function () { if (S.hold) return; anim(S.seatHalo, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: .9, transform: 'scale(1.05)' }, { opacity: 0, transform: 'scale(1.1)' }], 1200); }, 1350); return true;
  }
  /* What can be pressed: the map sign, the book, the bench and the tent wear the same warm rim along their own outline, a picture
     (bake.mjs, rim). One at a time it swells and rests again; the sign and the book are the two that call, so they come twice a round,
     glow all the time and do a little something. It all rests while a finger is down or something is open. */
  function rim(t, base) { var e = t.rim = pic(t.o.art + '_r', 'c3-rim', t.b); e.style.cssText = 'left:-24px;top:-24px;width:' + (t.art[0] + 48) + 'px;height:' + (t.art[1] + 48) + 'px;opacity:' + base; t.base = base; return t; }
  function call(t, x, y, w) { var h = pic('halo', 'c3-call'); h.style.cssText = 'left:' + (x - w / 2) + 'px;top:' + (y - w / 2) + 'px;width:' + w + 'px;height:' + w + 'px'; t.b.insertBefore(h, t.b.firstChild); }
  function busy() { return !!(S.life && S.life.busy()); }   // a celebration or a panel of the day: the camp may move, but nothing in it opens
  function open() { return S.room || S.story || S.sheet.classList.contains('is-on'); }
  function calm() { S.shine.forEach(function (a) { if (a) a.cancel(); }); S.shine = []; S.nextShine = performance.now() + 2600; }
  function shine() {
    var toy = S.toys || S.book, shut = !!(S.life && S.life.limit()), q = [S.sign, toy, S.tent, S.sign, toy, S.bench].filter(function (x) { return x && !(shut && x === S.sign); })   /* at the day's end the way out is shut: the sign does not call */, t = q[S.shineN++ % q.length], a = S.shine = [anim(t.rim, [{ opacity: t.base }, { opacity: 1, offset: .45 }, { opacity: t.base }], { duration: 2300, easing: 'ease-in-out' })]; S.shone = t.key;
    if (G.isStill()) return;
    if (t === S.sign) { // its lantern swings and lights up, and a light walks the path on the map
      a.push(anim(t.lamp, [0, 13, -11, 8, -5, 0].map(function (d) { return { transform: 'rotate(' + d + 'deg)' }; }), { duration: 2100, easing: 'ease-in-out' }), anim(t.halo, [{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 2100, easing: 'ease-in-out' }),
        anim(t.run, MAPWAY.map(function (p, i) { return { transform: 'translate3d(' + (p[0] - 27) + 'px,' + (p[1] - 27) + 'px,0) scale(' + (i === MAPWAY.length - 1 ? 1.5 : 1) + ')', opacity: i && i < MAPWAY.length - 1 ? 1 : 0 }; }), { duration: 2100, easing: 'linear' }));
    }
    if (t === S.toys) a.push(anim(t.b, hop(16), 700));
    if (t === S.book) { // it lifts its cover a little and lets a few sparkles out
      a.push(anim(t.page, [{ opacity: 1 }, { opacity: 1 }], 1500), anim(t.cover, [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: LIFT, offset: .4 }, { opacity: 1, transform: LIFT, offset: .62 }, { opacity: 1, transform: 'none' }], { duration: 1500, easing: 'ease-in-out' }));
      later(function () { if (S.hold || open() || busy()) return; var c = at(t, .52, .4); for (var i = 0; i < 4; i++) bit('star', c.x + i * 5, c.y, 14 + i * 15, -46 - Math.random() * 40, 1100, { up: 16, s: .5 + Math.random() * .25, wait: i * 110 }); }, 480);
    }
  }
  var MAPWAY = [[96, 100], [106, 95], [124, 86], [134, 77], [138, 93], [150, 104], [166, 106], [184, 97], [195, 86], [201, 70]], LIFT = 'rotate(-15.3deg) scaleX(.85) skewY(-4.5deg) rotate(15.3deg)';

  /* ---------- the fire ---------- */
  // Our own painted fire, 32 pictures that follow each other and begin again without a jump, in one sheet (made with
  // design/day-2026-12-28/camp-test/fire-bake.mjs).
  var FL = { w: 138, h: 233, n: 32, cols: 8, cut: 163, room: 100 }, FIREK = .71;   // cut: above this line the tongues may grow; below it they stand between the logs. FIREK: the whole campfire, against the picture of the pit
  function burn() { // one picture of the fire; a stoked one is taller
    if (!S.flames.naturalWidth) return; S.tall = (S.tall || 0) + (Math.min(.55, S.heat * .55) - (S.tall || 0)) * .4; flame(S.fireOn, S.fireN, S.tall);
  }
  function flame(c, i, tall) {
    if (!S.flames.naturalWidth) return; var n = i % FL.n, x = n % FL.cols * FL.w, y = Math.floor(n / FL.cols) * FL.h, up = FL.cut * (1 + tall);
    c.clearRect(0, 0, FL.w, FL.h + FL.room); c.drawImage(S.flames, x, y, FL.w, FL.cut, 0, FL.room + FL.cut - up, FL.w, up); c.drawImage(S.flames, x, y + FL.cut, FL.w, FL.h - FL.cut, 0, FL.room + FL.cut, FL.w, FL.h - FL.cut);
  }
  function stoke(v) { S.heat = Math.min(1.6, S.heat + v); }
  function sparks(n, far) { for (var i = 0; i < n; i++) bit('spark', FIRE.x + shift(FIRE.y) + (Math.random() - .5) * 46, FIRE.y - 44, (Math.random() - .5) * (far ? 260 : 90), -170 - Math.random() * (far ? 260 : 120), 1300 + Math.random() * 1100, { up: 20, s: .5 + Math.random() * .7, wait: i * (far ? 18 : 120) }); }
  var FIREDO = [
    function () { stoke(1); sparks(18, true); G.sfx('charge'); },
    function () { stoke(.5); G.sfx('snap'); for (var i = 0; i < 3; i++) later(function () { G.sfx('snap'); sparks(5, true); stoke(.2); }, i * 170); },
    function () { stoke(.8); G.sfx('spark'); for (var i = 0; i < 9; i++) bit('star', FIRE.x + shift(FIRE.y), FIRE.y - 90, Math.cos(i * .7) * 150, -120 + Math.sin(i * .7) * 100, 1300, { up: 40, wait: i * 30 }); }
  ];

  function frame(now) {
    if (!S || open()) return; S.raf = requestAnimationFrame(frame); var dt = clamp(now - S.now, 0, 60); S.now = now; var T = now / 1000;
    // the camera: the finger leads, then it glides by itself
    if (S.choices) S.touched = now;
    if (!S.pan) {
      var idle = now - S.touched > 2600, tx = idle ? Math.sin((now - S.touched - 2600) / 5200) * .42 : S.tx, ty = idle ? Math.sin(T / 7) * .35 : S.ty; if (idle) { S.tx += (tx - S.tx) * dt / 1500; S.ty += (ty - S.ty) * dt / 1500; } else { S.vx *= Math.pow(.94, dt / 16); S.tx = clamp(S.tx + S.vx * dt, LEFT, 1); }
    }
    // the slow glide by itself and the breathing are drawn every other frame (a glide is under a third of a pixel a frame); a finger gets every frame
    S.odd = !S.odd; var k = 1 - Math.pow(.86, dt / 16); S.cx += (S.tx - S.cx) * k; S.cy += (S.ty - S.cy) * k;
    if ((S.first || Math.abs(S.dx - S.cx) + Math.abs(S.dy - S.cy) > .0004) && (S.odd || !idle)) { S.first = false; S.dx = S.cx; S.dy = S.cy; camera(); }
    // the fire: twelve pictures a second, a few more when it is stoked; its light goes slowly up and down with it
    S.heat *= Math.pow(.985, dt / 16);
    if (now - S.fireAt > 82 - Math.min(1, S.heat) * 22) { S.fireAt = now; S.fireN++; burn(); }
    // in the camp that grows the light breathes wider (rated 6 of 10 in motion, 29 December): the same slow waves, never a flash
    var wide = S.own ? 1.5 : 1, fl = (S.own ? .77 : .80) + (Math.sin(T * 1.9) * .07 + Math.sin(T * 4.3) * .06 + Math.sin(T * 7.7) * .035) * wide, hot = clamp(fl + S.heat * .3, 0, 1);
    if (S.odd) { S.groundLit.style.opacity = hot.toFixed(3); S.fireHalo.style.opacity = (hot * .8).toFixed(3);
    S.lit.forEach(function (t, i) { t.g.style.opacity = clamp((.72 + (hot - .8) * 1.5 + Math.sin(T * 3.1 + i) * .05) * t.warm + S.heat * .12, 0, 1).toFixed(3); }); }
    if (now > S.nextSpark) { S.nextSpark = now + 420 + Math.random() * 500; sparks(1); }
    if (now > S.nextFly) { S.nextFly = now + 900 + Math.random() * 900; bit('fly', 60 + Math.random() * 1160, 420 + Math.random() * 260, (Math.random() - .5) * 160, -60 - Math.random() * 50, 3600, { up: 20, s: .7 + Math.random() * .5 }); }
    var quiet = now - S.touched;
    if (!kept.guided && now - S.t0 > 2600) { if (S.taps || guide()) kept.guided = true; }
    if (quiet < 1000) S.told = false; else if (quiet > 16000 && !S.told) S.told = guide();
    if (now > S.nextShine) { if (S.hold || S.choices || S.wait || S.left || open() || busy()) S.nextShine = now + 600; else { S.nextShine = now + 3100; shine(); } }
    // the GroMonsters breathe and blink
    everyone().forEach(function (t, i) {
      if (t.go) { t.go(now); return; }
      if (t.held) { if (S.hold && S.hold.t === t) follow(S.hold); return; }
      var b = Math.sin(T * (S.asleep ? .9 : 1.8) + i * 2.1) * (S.asleep ? .02 : .012); if (S.odd) t.img.parentNode.style.setProperty('scale', (1 - b * .5).toFixed(4) + ' ' + (1 + b).toFixed(4));
      if (now > (t.nextBlink || 0)) { if (t.nextBlink && !t.busy && t.laugh && t.laugh.style.opacity !== '1') face(t, 'blink', 170); t.nextBlink = now + 2600 + Math.random() * 3600; }
      if (t.warmTill && now > t.warmTill && !t.busy) { t.warmTill = 0; walk(t, t.slot, 30); }
    });
    if (S.hold && S.hold.t && !S.hold.t.go) S.hold.t.b.style.rotate = clamp(S.hold.vx * 10, -22, 22).toFixed(1) + 'deg', S.hold.vx *= .9;
  }
  // while he chooses, looks in the book or has the settings open the camp stands still, the fire too
  function halt() { calm(); cancelAnimationFrame(S.raf); S.raf = 0; }
  function run() { if (S.raf) return; S.now = S.touched = performance.now(); S.raf = requestAnimationFrame(frame); }
  function inHand() { if (S.hold && !S.hold.k) drop(); return !!S.hold; }   // a palm on the grass does not count
  function camera() {
    S.flies.style.transform = 'translate3d(' + shift(FIRE.y).toFixed(2) + 'px,' + rise(FIRE.y).toFixed(2) + 'px,0)';
    var c = S.cx, y = S.cy;
    S.back.style.transform = 'translate3d(' + (-c * 46 - 100).toFixed(2) + 'px,0,0)';
    S.ground.style.transform = 'matrix(1,0,' + (-c * NEAR / (H - YH)).toFixed(5) + ',' + (1 + y * 16 / (H - YH)).toFixed(5) + ',' + (-c * YAW).toFixed(2) + ',0)';
    S.tree.style.transform = S.foot.style.transform = 'translate3d(' + shift(590).toFixed(2) + 'px,' + (rise(590) + y * -4).toFixed(2) + 'px,0)';
    S.leafL.style.transform = 'translate3d(' + (-c * 215).toFixed(2) + 'px,' + (y * 26).toFixed(2) + 'px,0)';
    S.leafR.style.transform = 'translate3d(' + (-c * 215).toFixed(2) + 'px,' + (y * 26).toFixed(2) + 'px,0)';
    S.all.forEach(function (t) { if (t.id) pose(t); else put(t); });
    S.pins.forEach(function (p) { p.el.style.transform = 'translate3d(' + (p.x + shift(p.y)).toFixed(2) + 'px,' + (p.y - p.up + rise(p.y)).toFixed(2) + 'px,0)'; });
  }

  /* ---------- the tree: what was learned hangs here ---------- */
  function kindOf(e, seen) { var m = /^skill-([a-z]+)-/.exec(e.id), ks = m && KIND[m[1]] || ['bell'], n = seen[m && m[1]] || 0; if (m) seen[m[1]] = n + 1; return e.id === 'lantern' ? 'lantern' : S.own && e.from === 'chest' ? 'own' : ks[n % ks.length]; }
  // seven at a time; the rest wait up in the leaves until the trunk is tapped
  function hangSeven() { var n = S.hung.length, c = Math.min(HOOK.length, n); for (var i = 0; i < c; i++) hang(S.hung[(S.hangFrom + i) % n], i); }
  function nextSeven() {
    S.tree.querySelectorAll('.c3-hang').forEach(function (n, i) { n.querySelector('.c3-hit').remove(); var a = anim(n, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-150px)', opacity: 0 }], { duration: 300, delay: i * 20, easing: 'ease-in', fill: 'both' }); function off() { n.remove(); } if (a) a.onfinish = off; else off(); });
    S.hangFrom = (S.hangFrom + HOOK.length) % S.hung.length; hangSeven();
    S.tree.querySelectorAll('.c3-hang').forEach(function (n, i) { if (n.querySelector('.c3-hit')) anim(n, [{ transform: 'translateY(-150px)', opacity: 0 }, { transform: 'translateY(12px) rotate(9deg)', opacity: 1, offset: .6 }, { transform: 'rotate(-5deg)', opacity: 1, offset: .8 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: 260 + i * 60, easing: 'ease-out', fill: 'backwards' }); });
  }
  function hang(e, i) {
    var lamp = e.id === 'lantern', k = e.k, own = k === 'own', a = own ? [130, 130] : ART[lamp ? 'lantern' : 'hang-' + k], h = HOOK[i], d = DROP[i], s = lamp ? .82 : .74;
    var n = el('c3-hang', S.tree), t = { b: n, turn: 0, e: e.e }; n.style.cssText = 'left:' + (h[0] - 60) + 'px;top:' + h[1] + 'px'; var st = el('c3-string', n); st.style.height = d + 'px';
    if (lamp) { t.halo = pic('halo', 'c3-lamp-halo', n); t.halo.style.top = (d + 40 - 100) + 'px'; }
    var p = pic(own ? 'assets/tree/' + e.id + '.webp' : lamp ? 'lantern' : 'hang-' + k, 'c3-hung', n); p.style.cssText = 'width:' + a[0] * s + 'px;top:' + (d - 6) + 'px;left:' + (60 - a[0] * s / 2) + 'px' + (own ? ';height:' + a[1] * s + 'px;object-fit:contain;object-position:50% 0' : '');
    if (lamp) { t.dark = el('c3-dark', n); t.dark.style.cssText = 'top:' + (d + 26) + 'px'; }
    var q = el('c3-hit', n); q.style.cssText = 'left:15px;width:90px;top:' + (d - 14) + 'px;height:96px'; q.dataset.k = 'hang'; q._t = t;
    function where() { var r = q.getBoundingClientRect(), z = S.root.getBoundingClientRect(), f = 1280 / z.width; return { x: (r.left + r.width / 2 - z.left) * f, y: (r.top + r.height / 2 - z.top) * f }; }
    t.list = lamp ? [function () { t.off = !t.off; t.halo.style.opacity = t.off ? 0 : 1; t.dark.style.opacity = t.off ? 1 : 0; G.sfx(t.off ? 'unpick' : 'spark'); anim(n, wobble(9), 1300); }, function () { t.off = !t.off; t.halo.style.opacity = t.off ? 0 : 1; t.dark.style.opacity = t.off ? 1 : 0; G.sfx(t.off ? 'unpick' : 'spark'); anim(n, wobble(24), 1900); var c = where(); burst('fly', c.x, c.y, 6, { r: 90 }); }]
      : [function () { anim(n, wobble(22), 1800); pluck(NOTES[k] || 67); var c = where(); bit('note', c.x, c.y - 20, 20, -70, 1000, { up: 10 }); }, function () { anim(p, [{ transform: 'rotateY(0)' }, { transform: 'rotateY(1080deg)' }], { duration: 1500, easing: 'cubic-bezier(.1,.6,.3,1)' }); anim(n, wobble(8), 1500); pluck(NOTES[k] || 67); later(function () { pluck((NOTES[k] || 67) + 7); }, 120); var c = where(); burst(k === 'flake' ? 'snow' : k === 'lava' ? 'spark' : k === 'shell' || k === 'star' ? 'bubble' : k === 'crystal' || k === 'bell' ? 'star' : 'leaf', c.x, c.y, 8, { r: 90 }); }];
  }

  /* ---------- things of his own ---------- */
  function artOf(k) { return ITEMS[k].art || (k === 'wheel' ? 'wheel-top' : k); }
  // where a thing may rest when it is his to keep: nothing hides the fighter, the two on the bench, the door of the tent, the sign, the toys, the
  // fire or another thing, at most three stand in front, and the thing itself can be seen. The nearest such place to his finger
  function foot(t, x, y) { var s = t.k * size(y), w = t.art[0] * s, h = (t.art[1] + (t.k2 === 'wheel' ? 150 : 0)) * s; return t.o.flat ? [x - w / 2, y - h * .55, x + w / 2, y + h * .45, y - 40] : [x - w / 2, y - h, x + w / 2, y, y]; }
  function meet(a, b) { var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]); return w > 0 && h > 0 ? w * h : 0; }
  function area(a) { return (a[2] - a[0]) * (a[3] - a[1]); }
  function others(t) { return S.all.filter(function (q) { return q.item && q !== t && !q.gone; }); }
  function fits(t, x, y, near, keep) {
    if (x < 20 || x > 1260 || y < 446 || y > 778) return false; var c = clearOf(x, y); if (Math.abs(c.x - x) + Math.abs(c.y - y) > 2) return false;
    var b = foot(t, x, y); if (t.item && y > FRONT && near.filter(function (q) { return q.y > FRONT; }).length >= S.own.FRONT) return false;
    if ((keep || KEEP()).some(function (p) { var v = meet(b, p); return v && (b[4] > p[4] ? v > (p[5] || .25) * area(p) : v > (p[4] > 800 ? .2 : .4) * area(b)); })) return false;
    return !near.some(function (q) { if (!!q.o.flat !== !!t.o.flat) return false; var p = foot(q, q.x, q.y), v = meet(b, p); return v && (b[4] >= p[4] ? v > .4 * area(p) : v > .5 * area(b)); });
  }
  // [left, top, right, bottom, how near it stands, how much of it may be covered]. The fourth and fifth are the leaves in the corners: they are before everything
  function KEEP() { return [[160, 370, 460, 742, 742, .08], [0, 430, 165, 560, 569], [850, 470, 1175, 576, 549, .1], [0, 640, 160, 800, 880], [1190, 690, 1280, 800, 880], [865, 400, 1010, 549, 549], [1015, 400, 1160, 549, 549], [495, 335, 690, 470, 474], [1030, 505, 1272, 772, 772], [592, 490, 800, 655, 654]].concat(S.toys ? [[805, 605, 963, 762, 762]] : [], S.guest ? [guestBox(S.guest.x, S.guest.y).concat(S.guest.y, .1)] : []); }
  function restPlace(t) {
    var near = others(t), keep = KEEP(), best = null, bd = 1e9; if (fits(t, t.x, t.y, near, keep)) return { x: t.x, y: t.y };
    for (var y = 446; y <= 778; y += 12) for (var x = 20; x <= 1260; x += 20) { var d = Math.pow(x - t.x, 2) + Math.pow((y - t.y) * 2, 2); if (d < bd && fits(t, x, y, near, keep)) { bd = d; best = { x: x, y: y }; } }
    return best || clearOf(t.x, t.y);
  }
  // it slides from the finger to the place where it may stand
  function settle(t) { var q = restPlace(t), s = t.k * size(q.y), dx = t.x + shift(t.y) - q.x - shift(q.y), dy = t.y + rise(t.y) - q.y - rise(q.y); t.x = q.x; t.y = q.y; light(t); put(t); return Math.abs(dx) + Math.abs(dy) > 6 ? [dx / s, dy / s] : null; }
  // more than there is room for (own.MAX): the one that stands nearest to the new one goes into the tent. Nothing is lost: it waits in the chest in there
  function crowd(t) { var o = others(t); if (o.length < S.own.MAX) return; goIn(o.sort(function (a, b) { return Math.pow(a.x - t.x, 2) + Math.pow(a.y - t.y, 2) - Math.pow(b.x - t.x, 2) - Math.pow(b.y - t.y, 2); })[0]); }
  function goIn(t) { // home into the tent: saved first, then seen
    t.gone = true; t.held = false; S.own.putAway(t.e); S.things = S.things.filter(function (e) { return e !== t.e; }); S.spot.classList.remove('is-on'); S.tent.rim.style.opacity = S.tent.base; if (t.hit) t.hit.remove();
    var s = t.k * size(t.y), a = anim(t.el, [{ transform: 'translate3d(' + (t.x + shift(t.y)) + 'px,' + (t.y + rise(t.y)) + 'px,0) scale(' + s + ')', opacity: 1 }, { transform: 'translate3d(' + ((t.x + 595) / 2 + shift(474)) + 'px,' + (Math.min(t.y, 474) - 70) + 'px,0) scale(' + s * .7 + ')', opacity: 1, offset: .55 }, { transform: 'translate3d(' + (595 + shift(474)) + 'px,' + (462 + rise(474)) + 'px,0) scale(' + s * .1 + ')', opacity: 0 }], { duration: 760, easing: 'ease-in-out', fill: 'forwards' });
    function off() { t.el.remove(); if (!S || S.all.indexOf(t) < 0) return; S.all.splice(S.all.indexOf(t), 1); puffTent(S.tent); if (t.e.from === 'chest') { S.hung.push(hungOf(t.e)); rehang(); } }
    G.sfx('whoosh'); if (a) a.onfinish = off; else off();
  }
  function hungOf(e) { return { id: e.id, k: kindOf(e, {}), e: e }; }
  function rehang() { S.tree.querySelectorAll('.c3-hang').forEach(function (n) { n.remove(); }); if (S.hangFrom >= S.hung.length) S.hangFrom = 0; hangSeven(); }
  function atDoor(o) { var p = [o.px, o.py], b = [495, 320, 700, 472]; function inn(x, y) { return x > b[0] && x < b[2] && y > b[1] && y < b[3]; } return S.own && G.campRoom() && !S.wait && o.item && inn(p[0] - shift(474), p[1]) && !inn(o.x - shift(474), o.y) && Math.abs(o.px - o.x) + Math.abs(o.py - o.y) > 90; }
  // a thing of the chest with three locks hangs until he takes it down from the branch
  function pluckDown(o) { var q = o.h._t, e = q.e; q.b.remove(); S.hung = S.hung.filter(function (h) { return h.e !== e; }); var c = clearOf(o.px - shift(520), 520); e.pos = { x: Math.round(c.x), y: Math.round(c.y) }; o.item = item(e); o.was = null; o.dx = 0; o.dy = 70; o.k = 'item'; }
  function item(e) {
    var k = S.own ? S.own.keyOf(e) : e.id.slice(5), d = ITEMS[k]; if (!d) return null;
    var o = { art: artOf(k), w: d.w, x: clamp(e.pos.x, -90, 1400), y: clamp(e.pos.y, 446, 778), key: 'item', flat: d.flat, shadow: d.shadow || (k === 'wheel' ? 'wheel-top_s' : null), flip: 1 }, t = thing(o); t.item = d; t.e = e; t.k2 = k;
    if (k === 'swing') { t.seat = pic('swing-seat', 'c3-full', t.b); t.seat.style.transformOrigin = '52% 18%'; }
    if (k === 'wheel') { t.top = t.img; t.b.style.top = -t.art[1] - 150 + 'px'; t.b.style.transformOrigin = '50% ' + (t.art[1] + 150) + 'px'; var s = pic('wheel-stick', 'c3-stick', t.b); t.b.insertBefore(s, t.top); t.hit.style.top = '-320px'; t.hit.style.height = '320px'; }
    if (d.lamp) { t.halo = pic('halo', 'c3-lamp-halo', t.b); t.halo.style.left = d.lamp[0] * t.art[0] - 100 + 'px'; t.halo.style.top = d.lamp[1] * t.art[1] - 100 + 'px'; }
    return t;
  }
  function clearOf(x, y) { // not in the fire, and not further out than the grass
    x = clamp(x, -90, 1400); y = clamp(y, 446, 778); var dx = x - FIRE.x, dy = (y - (FIRE.y - 20)) * 2.2, d = Math.sqrt(dx * dx + dy * dy); if (d < 150) { var f = 150 / (d || 1); x = FIRE.x + dx * f; y = FIRE.y - 20 + dy * f / 2.2; }
    return { x: x, y: clamp(y, 446, 778) };
  }
  function moveTo(t, px, py) { // the finger's place on the glass becomes a place on the grass
    var p = clearOf(px, py); for (var i = 0; i < 2; i++) p = clearOf(px - shift(p.y), py - rise(p.y)); t.x = p.x; t.y = p.y; light(t); if (t.held) t.el.style.zIndex = 900; put(t); S.spot.style.transform = 'translate3d(' + (t.x + shift(t.y)) + 'px,' + (t.y + rise(t.y)) + 'px,0) scale(' + size(t.y) * 1.1 + ')'; }
  function land(t, first) {
    var slid = S.own && settle(t); t.held = false; order(t); S.spot.classList.remove('is-on'); t.b.style.transform = ''; t.e.pos = { x: Math.round(t.x), y: Math.round(t.y) }; if (S.own) S.own.placed(t.e); if (slid) anim(t.b, [{ transform: 'translate(' + slid[0].toFixed(1) + 'px,' + slid[1].toFixed(1) + 'px)' }, { transform: 'none', offset: .7, easing: 'ease-out' }, { transform: 'scale(1.1,.88)', offset: .85 }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' }); else anim(t.b, squash, 520); G.sfx('hit'); var p = { x: t.x + shift(t.y), y: t.y + rise(t.y) }; burst('dust', p.x, p.y, 8, { r: 90, up: 6 }); ring(p.x, p.y, .7);
    if (S.own) crowd(t);
    if (first) { if (!S.own) t.e.fresh = true; G.sfx('win'); burst('star', p.x, p.y - 60, 14, { r: 150, up: 40 }); S.mon.forEach(function (m, i) { later(function () { face(m, 'laugh', 1400); anim(m.b, hop(46), 720); }, 120 + i * 120); }); later(function () { answer(t, t.item.do); }, 700); }
  }

  /* ---------- something earned: a chest, three things, he picks one and puts it down ---------- */
  function chest() {
    if (!(S.own ? S.own.due() : gift) || S.chest) return; if (S.room || S.story || S.own && (busy() || S.left || S.asleep || S.wait || S.choices || S.sheet.classList.contains('is-on')) || S.hold && S.hold.k || S.mon.some(function (m) { return m.busy; })) { later(chest, 700); return; }   // not in the middle of a swap
    var t = S.chest = thing({ art: 'chest', w: 150, x: 580, y: 778, key: 'chest', foot: .8, above: S.own ? 4 : 0 }); if (S.own) { t.hit.dataset.act = 'camp-chest'; t.hit.dataset.sfx = 'none'; var c = restPlace(t); t.x = c.x; t.y = c.y; light(t); put(t); } /* not on top of a thing of his */ t.open = pic('chest-open', 'c3-full', t.b); t.open.style.opacity = 0; t.halo = pic('halo', 'c3-chest-halo', t.el); t.el.insertBefore(t.halo, t.b);
    anim(t.b, [{ transform: 'translateY(-700px) rotate(-12deg)' }, { transform: 'translateY(0) scale(1.2,.76)', offset: .55, easing: 'ease-out' }, { transform: 'translateY(-60px) scale(.95,1.06)', offset: .72 }, { transform: 'translateY(0) scale(1.08,.92)', offset: .88 }, { transform: 'none' }], { duration: 900, easing: 'ease-in' });
    later(function () { G.sfx('hit'); var p = at(t, .5, 1); burst('dust', p.x, p.y, 8, { r: 90, up: 6 }); }, 490);
    (function nudge() { later(function () { if (S.chest === t && !t.opened) { anim(t.b, wobble(6), 800); nudge(); } }, 2600); })();
  }
  // his own camp: what he has not put down yet is in the air again, else the chest comes when there is one for him. Not while something is told
  function bring() {
    if (busy() || S.left || S.asleep || S.room || S.hold || S.wait || S.sheet.classList.contains('is-on')) { later(bring, 900); return; }
    var e = S.own.hand(); if (e) { G.sfx('open'); holdUp(e); } else chest();
  }
  function openChest(t) {
    if (t.opened) return; t.opened = true; t.open.style.opacity = 1; t.img.style.opacity = 0; anim(t.b, squash, 500); G.sfx('open'); var p = at(t, .5, .5); burst('star', p.x, p.y, 12, { from: 3.6, arc: 2.2, r: 170, up: 50 });
    var v = S.veil; S.over.classList.add('is-on'); void v.offsetWidth; v.classList.add('is-on'); S.root.classList.add('is-choosing'); var offer = S.own ? S.own.due().offer : S.day.offer, x0 = 640 - (offer.length - 1) * 200; S.choices = offer.map(function (k, i) {
      var wheel = k === 'wheel', c = el('c3-choice', S.over), a = ART[artOf(k)], s = Math.min(320 / a[0], 290 / a[1], wheel ? 1.2 : 1.6), top = 170 - a[1] * s / 2 - (wheel ? 60 : 0), css = 'width:' + a[0] * s + 'px;left:' + (170 - a[0] * s / 2) + 'px;top:' + top + 'px'; c.dataset.k = 'choice'; if (S.own) c.dataset.act = 'camp-pick-' + k; c._k = k; pic('halo', 'c3-choice-halo', c); var bob = el('c3-bob', c), at0 = 'translate3d(' + (x0 + i * 400 - 170) + 'px,'; bob.style.animationDelay = -i * .7 + 's';
      if (wheel) { var st = pic('wheel-stick', '', bob); st.style.cssText = 'width:24px;height:190px;left:158px;top:' + (top + a[1] * s * .5) + 'px'; }
      if (k === 'swing') pic('swing-seat', '', bob).style.cssText = css;
      pic(artOf(k), '', bob).style.cssText = css;
      c.style.transform = at0 + '215px,0)'; anim(c, [{ transform: 'translate3d(' + (p.x - 170) + 'px,' + (p.y - 170) + 'px,0) scale(.1)', opacity: 0 }, { transform: at0 + '185px,0) scale(1.08)', opacity: 1, offset: .75 }, { transform: at0 + '215px,0) scale(1)', opacity: 1 }], { duration: 750, delay: 120 + i * 130, easing: 'ease-out', fill: 'backwards' }); later(function () { pluck(60 + i * 4); }, 200 + i * 130); return c; });
  }
  function choose(c) {
    if (!S.choices) return; gift = false; var all = S.choices; S.choices = null; G.sfx('catch'); S.veil.classList.remove('is-on'); S.root.classList.remove('is-choosing'); later(function () { if (!S.choices) S.over.classList.remove('is-on'); }, 450);
    all.forEach(function (o) { anim(o, o === c ? [{ opacity: 1 }, { opacity: 0 }] : [{ opacity: 1, transform: o.style.transform }, { opacity: 0, transform: o.style.transform + ' scale(.3)' }], { duration: o === c ? 180 : 380, fill: 'forwards' }).onfinish = function () { o.remove(); }; });
    var e = S.own ? S.own.take(c._k) : { id: 'camp-' + c._k, from: 'win', at: G.today(), pos: { x: 540, y: 600 } }; if (e) holdUp(e);
    later(function () { var k = S.chest; if (!k) return; S.chest = null; var a = anim(k.el.querySelector('.c3-b'), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-40px) scale(1.05)', opacity: 1 }, { transform: 'translateY(20px) scale(.2)', opacity: 0 }], { duration: 500, fill: 'forwards' }); function off() { k.el.remove(); S.all.splice(S.all.indexOf(k), 1); } if (a) a.onfinish = off; else off(); }, 700);
  }
  // a new thing is held up over the grass until he shows it where to stand. In his own camp it is saved as his already, without a place
  function holdUp(e) {
    var t = item(e.pos ? e : { id: e.id, pos: { x: 540, y: 600 } }); t.e = e; if (S.things.indexOf(e) < 0) S.things.push(e); t.fresh = true; t.held = true; t.waits = true; S.wait = t; t.el.style.zIndex = 900; S.spot.classList.add('is-on'); moveTo(t, 560 + shift(600), 610); anim(t.b, [{ transform: 'translateY(-300px) scale(1.3)' }, { transform: 'translateY(-40px) scale(1)' }], 420); t.b.classList.add('is-waiting');
  }
  function putDown(t) { t.waits = false; S.wait = null; t.b.classList.remove('is-waiting'); land(t, true); t.fresh = false; }

  /* ---------- the finger ---------- */
  function point(ev) { var r = S.root.getBoundingClientRect(), f = 1280 / r.width; return { x: (ev.clientX - r.left) * f, y: (ev.clientY - r.top) * f }; }
  // The newest touch that starts on something touchable is the one that counts, so a resting palm is in nobody's way; what the
  // older finger held goes back to its place. A second finger on the very thing in the hand takes it over.
  function takes(t, k, p, id) { // may this touch count, although there is one already?
    var o = S.hold; if (o.t && o.t === t) { o.id = id; o.px = p.x; o.py = p.y; o.dx = t.x + shift(t.y) - p.x; o.dy = o.mon ? t.y - t.up - p.y : t.y + rise(t.y) - p.y; return false; }
    if (S.choices ? k !== 'choice' : S.wait ? o.moved && t !== S.wait : !k || k === 'mon' && t.busy) return false;
    drop(); return true;
  }
  function drop() { // the touch does not count after all: nothing happens, and what it held goes back
    var o = S.hold, t = o.t; S.hold = null; S.pan = false; S.touched = S.now; if (t) t.b.style.rotate = ''; if (S.choices) return;
    if (S.wait) { S.wait.x = o.was.x; S.wait.y = o.was.y; S.wait.b.style.transform = ''; S.wait.b.classList.add('is-waiting'); moveTo(S.wait, o.was.x + shift(o.was.y), o.was.y + rise(o.was.y)); return; }
    if (!t) return; t.held = false;
    if (o.item) { S.spot.classList.remove('is-on'); t.b.style.transform = ''; if (S.own) S.tent.rim.style.opacity = S.tent.base; if (!o.was) { goIn(t); return; } t.x = o.was.x; t.y = o.was.y; light(t); put(t); return; }
    face(t, null); S.seatHalo.classList.remove('is-on'); if (o.gone) { t.slot = o.gone.s; walk(o.gone.f, 0, -130); } walk(t, t.slot, 30);
  }
  function cancel(ev) { if (S && S.hold && S.hold.id === ev.pointerId) drop(); }
  function down(ev) {
    if (!S) return; var h = ev.target.closest && ev.target.closest('[data-k]'), k = h && h.dataset.k, p = point(ev), t = h && h._t; if (ev.target.closest && ev.target.closest('.btn, .adults-btn, .c3-room, .c3-sheet, .panel, .ov-veil, .fr-heart, .new-place, .tier-reveal, .fr-scene, .gr-scene')) return; ev.preventDefault(); if (S.life) { if (S.life.busy()) return; S.life.endTip(); } calm(); if (S.hold && !takes(t, k, p, ev.pointerId)) return;
    S.touched = S.now; S.vx = 0; S.taps++;
    var o = S.hold = { id: ev.pointerId, k: k, x: p.x, y: p.y, px: p.x, py: p.y, moved: false, h: h, was: null, vx: 0 };
    try { S.root.setPointerCapture(ev.pointerId); } catch (e) { /* a made-up pointer */ }
    if (S.choices) { if (k === 'choice') anim(h.querySelector('.c3-bob'), squash, 300); return; }
    if (S.wait) { o.was = { x: S.wait.x, y: S.wait.y }; o.item = S.wait; if (k !== 'item' || t !== S.wait) { S.wait.b.classList.remove('is-waiting'); moveTo(S.wait, p.x, p.y); } return; }
    S.cardN = (S.cardN || 0) + 1;
    if (k === 'guest') { answer(t, [MON[0], MON[1], MON[3]]); return; }
    if (k === 'mon' && !t.busy) { o.mon = t; o.dx = t.x + shift(t.y) - p.x; o.dy = t.y - t.up - p.y; if (t.slot === 0) { answer(t, MON); return; } o.pick = t; cry(t.id); face(t, 'laugh', 900); answer(t, [function () { anim(t.b, hop(40), 520); }, function () { anim(t.b, wobble(10), 520); G.sfx('snap'); }]); return; }
    if (k === 'item') { o.item = t; o.was = { x: t.x, y: t.y }; o.dx = t.x + shift(t.y) - p.x; o.dy = t.y + rise(t.y) - p.y; answer(t, t.item.do); return; }
    if (k === 'fire') { answer(S.pit, FIREDO); return; }
    if (k === 'seat') { answer(S.seat, [function (q) { anim(q.b, squash, 500); G.sfx('fart'); }, function (q) { wave(q); G.sfx('whoosh'); var c = at(S.pennant, .4, .15); burst('star', c.x, c.y, 6, { r: 60 }); }]); return; }
    if (k === 'bench') { answer(t, [function () { anim(t.b, wobble(3), 600); G.sfx('step'); subs(); }, function () { anim(t.b, squash, 500); G.sfx('snap'); subs(); }]); return; }
    if (k === 'tent') { [puffTent, lampTent][tentN++ % 2](t); return; }
    if (k === 'hang') { o.down = !!(S.own && t.e && t.e.from === 'chest' && G.campItem(S.own.keyOf(t.e))); answer(t, t.list); return; }
    if (k === 'book') { answer(t, [function () { anim(t.b, hop(24), 560); G.sfx('snap'); }, function () { anim(t.b, wobble(4), 600); G.sfx('spark'); }]); return; }
    if (k === 'toys') { answer(t, [function () { anim(t.b, hop(30), 620); G.sfx('pick'); }, function () { anim(t.b, wobble(10), 700); G.sfx('snap'); var c = at(t, .5, .3); burst('star', c.x, c.y, 7, { r: 90 }); }]); return; }
    if (k === 'sign') { signN++; if (signN % 2 === 0) { anim(t.b, hop(46), 620); var g = at(t, .5, .25); burst('star', g.x, g.y, 10, { r: 120, up: 40 }); pluck(67); later(function () { pluck(74); }, 110); return; } G.sfx('step'); anim(t.b, [{ transform: 'none' }, { transform: 'translateX(16px) rotate(4deg)' }, { transform: 'translateX(-3px) rotate(-2deg)' }, { transform: 'none' }], 460); return; }
    if (k === 'chest') { anim(t.b, squash, 300); return; }
    if (k === 'leaf') { anim(h._i, [{ transform: 'none' }, { transform: 'rotate(' + 4 * h._d + 'deg) scale(1.03)' }, { transform: 'rotate(' + -3 * h._d + 'deg)' }, { transform: 'rotate(' + 1.5 * h._d + 'deg)' }, { transform: 'none' }], 1100); G.sfx('step'); h._n = !h._n; burst(h._n ? 'fly' : 'leaf', p.x, p.y, 7, { r: 120, up: 40, lift: 40 }); return; }
    if (k === 'trunk') { answer(S.trunk, [function () { if (S.hung.length > HOOK.length) nextSeven(); for (var i = 0; i < 12; i++) bit('leaf', 40 + Math.random() * 760, 40 + Math.random() * 120, (Math.random() - .5) * 120, 330 + Math.random() * 160, 2300, { r: 400, wait: i * 60, up: -20 }); G.sfx('whoosh'); if (S.hung.length <= HOOK.length) S.tree.querySelectorAll('.c3-hang').forEach(function (n, i) { anim(n, wobble(8 + i % 3 * 4), 1500); }); }, function () { if (S.hung.length > HOOK.length) nextSeven(); var c = p; burst('fly', c.x, c.y, 9, { r: 130, up: 40 }); pluck(43); later(function () { pluck(50); }, 140); }]); return; }
    if (p.y > 400) { S.grass = !S.grass; o.pan = true; if (S.grass) { for (var i = 0; i < 7; i++) bit('blade', p.x + (i - 3) * 8, p.y, (i - 3) * 20, -26 - Math.random() * 40, 620, { up: 26, r: (i - 3) * 40 }); bit('fly', p.x, p.y, 30, -150, 2400, { up: 20, s: 1.3 }); bit('fly', p.x, p.y, -50, -110, 2100, { up: 20, wait: 100 }); } else { ring(p.x, p.y, .5); burst('petal', p.x, p.y, 7, { from: 3.6, arc: 2.2, r: 80, up: 40 }); } G.sfx('step'); return; }
    o.pan = true; S.skyN = (S.skyN || 0) + 1; if (S.skyN % 2) { var e = el('c3-shoot', S.air); anim(e, [{ transform: 'translate3d(' + (p.x + 160) + 'px,' + (p.y - 90) + 'px,0) rotate(-29deg) scaleX(.2)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'translate3d(' + (p.x - 260) + 'px,' + (p.y + 140) + 'px,0) rotate(-29deg) scaleX(1)', opacity: 0 }], 800).onfinish = function () { e.remove(); }; G.sfx('aurora'); } else { burst('star', p.x, p.y, 9, { r: 110, s: .8 }); pluck(84); }
  }
  function subs() { S.mon.forEach(function (m) { if (m.slot > 0 && !m.busy) { anim(m.b, hop(34), 620); face(m, 'laugh', 800); } }); }
  function move(ev) {
    var o = S && S.hold; if (!o || ev.pointerId !== o.id) return; var p = point(ev), dx = p.x - o.px; o.px = p.x; o.py = p.y; S.touched = S.now; o.vx = o.vx * .6 + dx * .06;
    if (!o.moved && Math.abs(p.x - o.x) + Math.abs(p.y - o.y) < 16) return;
    if (!o.moved) { o.moved = true; if (o.down) pluckDown(o); if (o.mon) { o.t = o.mon; o.t.held = true; o.t.seated = false; order(o.t); o.t.warmTill = 0; o.pick = null; face(o.t, 'laugh'); if (o.t.slot > 0) S.seatHalo.classList.add('is-on'); G.sfx('pick'); } else if (o.item) { o.t = o.item; o.t.held = true; S.spot.classList.add('is-on'); o.t.b.classList.remove('is-waiting'); o.t.b.style.transform = 'translateY(-26px) scale(1.06)'; if (!S.wait) G.sfx('pick'); } else if (!S.choices && !S.wait) S.pan = true; }
    if (o.mon && o.t) return;   // every frame: follow()
    if (o.item && o.t) { moveTo(o.t, p.x + (o.dx || 0), p.y + (o.dy || 0)); if (S.own) { var door = atDoor(o); if (door !== o.door) { o.door = door; S.tent.rim.style.opacity = door ? 1 : S.tent.base; if (door) G.sfx('pick'); } } return; }
    if (S.pan) { S.tx = clamp(S.tx - dx / 330, LEFT, 1); S.ty = clamp(S.ty + (ev.movementY || 0) / 420, -1, 1); S.vx = -dx / 330 / 16 * .5; }
  }
  function up(ev) {
    var o = S && S.hold; if (!o || ev.pointerId !== o.id) return; S.hold = null; S.pan = false; S.touched = S.now; var t = o.t;
    if (o.mon) t && (t.b.style.rotate = ''); else if (t) t.b.style.rotate = '';
    if (S.choices) { if (o.k === 'choice') choose(o.h); return; }
    if (S.wait && o.item) { putDown(S.wait); return; }
    if (o.mon && t) {
      face(t, null); S.seatHalo.classList.remove('is-on'); t.held = false; var far = Math.abs(t.x - SEAT.x) < 210 && t.y - t.up > 340, bench = Math.abs(t.x - BENCH.x) < 190 && t.y < 640;
      if (o.gone) { // the seat was made free for it
        var g = o.gone; if (o.px < 610) { g.done = function () { if (g.n === 2) cheer(t); }; seatWhenFree(t, g.f, function () { g.n++; g.done(); }); keepTeam(); return; }
        t.slot = g.s; walk(g.f, 0, -130, function () { S.seatHalo.classList.remove('is-on'); });
      } else if (t.slot > 0 && far) { swap(t); return; }
      if (t.slot === 0 && bench) { var s = S.mon.filter(function (m) { return m.slot > 0; }).sort(function (a, b) { return Math.abs(a.x - t.x) - Math.abs(b.x - t.x); })[0]; if (s) { swap(s); return; } }
      // set down anywhere else: it stays there for a while, warm and glad, and then goes back to its place
      var a = t.up, t0 = S.now; t.busy = true; t.go = function (now) { var f = clamp((now - t0) / 200, 0, 1); t.up = a * (1 - f * f); light(t); tone(t); pose(t); if (f >= 1) { t.go = null; t.busy = false; anim(t.b, squash, 480); G.sfx('step'); face(t, 'blink', 1500); t.warmTill = S.now + 6000; if (Math.abs(t.x - FIRE.x) < 330) { stoke(.5); sparks(6, true); } } }; return;
    }
    if (o.item && t) { if (atDoor(o)) goIn(t); else land(t); return; }
    if (o.pick && !o.moved) { var pk = o.pick; later(function () { if (!pk.busy && !pk.held && !S.room) swap(pk); }, 260); return; }
    if (!o.moved && (o.k === 'guest' || o.mon && o.mon.slot === 0)) { cardSoon(o.h._t); return; }
    if (o.k === 'bench' && !o.moved) { S.opening = true; later(benchTap, 420); return; }
    if (o.k === 'toys' && !o.moved) { S.opening = true; later(function () { S.opening = false; S.life.openPlay(); }, 380); return; }
    if (o.k === 'book' && !o.moved) { S.opening = true; later(openBook, 380); return; }
    if (o.k === 'tent' && !o.moved && !S.left) { S.left = true; later(function () { G.sfx('whoosh'); G.go(inTent()); }, 950); return; }   // the way home; until there is one it leads to the Gromodex
    if (o.k === 'chest' && !o.moved) openChest(S.chest);
    if (o.k === 'sign' && !o.moved && !S.left && (!S.life || S.life.mapTap())) { S.left = true; G.sfx('whoosh'); later(function () { G.go('map'); }, 560); }
  }
  function inTent() { return S.own && G.campRoom() && G.screens.home ? 'home' : 'dex'; }
  // a free seat and nobody who waits for it: the voice says where friends are found, as in the tree house, and the sign glows
  function benchTap() {
    if (S.life && teamNow().indexOf(null) >= 0 && !friends().some(function (id) { return teamNow().indexOf(id) < 0; })) { S.opening = false; if (busy()) return; G.say(G.t('team.catch'), { cut: true }); calm(); S.shineN = 0; S.nextShine = 0; return; }
    openRoom();
  }
  // a press without a finger (a keyboard, a helper for those who can not touch, the robots of test/robots.cjs)
  function press(ev) {
    var pick = ev.detail === 0 && S && S.choices && ev.target.closest && ev.target.closest('.c3-choice'); if (pick) { choose(pick); return; }
    var h = ev.detail === 0 && ev.target.closest && ev.target.closest('.c3-hit'), k = h && h.dataset.k; if (!k || !S || S.left || open() || busy() || S.hold) return;
    if (k === 'sign') { if (!S.life || S.life.mapTap()) { S.left = true; G.go('map'); } } else if (k === 'tent') { var to = inTent(); S.left = true; G.go(to); } else if (k === 'chest' && S.own) openChest(h._t); else if (k === 'bench') benchTap(); else if (k === 'toys') S.life.openPlay(); else if (k === 'mon' && h._t.slot > 0) swap(h._t); else if (S.life && (k === 'mon' || k === 'guest')) S.life.card(h._t.base);
  }
  // the tent: it sneezes, its light goes on and off
  function puffTent(t) { anim(t.b, [{ transform: 'none' }, { transform: 'scale(.94,1.1)', offset: .35 }, { transform: 'scale(1.16,.82)', offset: .5 }, { transform: 'scale(.97,1.04)', offset: .75 }, { transform: 'none' }], 900); later(function () { G.sfx('snap'); var p = at(t, .55, .75); for (var i = 0; i < 9; i++) bit('petal', p.x, p.y, 60 + Math.random() * 90, 20 - Math.random() * 90, 1000, { r: 200, wait: i * 12 }); }, 400); }
  function lampTent(t) { t.off = !t.off; t.inn.style.opacity = t.off ? 0 : .9; G.sfx(t.off ? 'unpick' : 'spark'); anim(t.b, wobble(2), 600); }

  function tent(big) {
    var t = S.tent = thing({ art: big ? 'tent2' : 'tent', w: big ? 800 : 640, x: 548, y: 474, key: 'tent', glow: true, foot: .96 }), a = t.art, box = big ? [.40, .50, .25, .42] : [.44, .40, .30, .46];
    t.inn = pic('halo', 'c3-inn', t.b); t.inn.style.cssText = 'left:' + (box[0] + box[2] / 2 - .3) * a[0] + 'px;top:' + (box[1] + box[3] / 2) * a[1] / 1 - .3 * a[0] + 'px;width:' + .6 * a[0] + 'px;height:' + .6 * a[0] + 'px'; S.tentHalo = t.inn;
    return rim(t, .46);
  }
  function friends() { var ids = (G.friendIds ? G.friendIds() : []).concat(teamNow().filter(Boolean)); return ids.filter(function (id, i) { return id && ids.indexOf(id) === i; }); }

  /* ---------- choosing the team, from the bench: all his GroMonsters, and the same three seats as in the camp ----------
     Tap one and then a seat, or drag it there. Who sat there goes home to its ring. */
  // The one that fights is as much larger than the two others as in the camp, and the same fire burns between them
  var ROOM = [{ x: 420, y: 776, w: 244, up: 128 }, { x: 852, y: 740, w: 140, up: 66 }, { x: 1004, y: 740, w: 140, up: 66 }], PER = 14;
  function portrait(id) { var f = form(id), a = ART[f + '-sit'], b = boxOf(f), k = fit(f); return { src: a ? DIR + f + '-sit.webp' : small(f), h: a ? a[1] / a[0] : 1, k: a ? Math.min(1, 1.08 * a[0] / a[1]) : k, off: a ? 0 : (b[4] + b[5]) / 2000 - .5, feet: a ? 0 : (b[5] - b[4]) / 1000, sink: sinkOf(f) / 390 }; }
  function openRoom() {
    if (!S) return; if (busy() || open() || S.choices || S.wait || S.left || inHand()) { S.opening = false; return; } if (S.mon.some(function (m) { return m.busy; })) { later(openRoom, 300); return; } S.opening = false; halt();
    var r = S.room = { el: el('c3-room', S.root), team: teamNow(), was: teamNow(), ids: friends().filter(function (id) { return teamNow().indexOf(id) < 0; }), page: 0, seats: [], cells: [] }; G.sfx('open'); S.taps++;
    pic('back', 'c3-r-back', r.el); pic('ground', 'c3-r-ground', r.el); pic('ground_g', 'c3-r-lit c3-glows', r.el); el('c3-r-dusk', r.el); el('c3-r-warm c3-glows', r.el); roomFire(r); r.grid = el('c3-grid', r.el);
    [['pennant', 268, 770, 98, 236], ['seat', 420, 800, 280, 242], ['bench', 928, 762, 350, 121]].forEach(function (q) { pic(q[0], '', r.el).style.cssText = 'left:' + (q[1] - q[3] / 2) + 'px;top:' + (q[2] - q[4]) + 'px;width:' + q[3] + 'px;height:' + q[4] + 'px'; if (q[0] === 'seat') { var g = pic('seat_g', 'c3-glows', r.el); g.style.cssText = r.el.children[r.el.children.length - 2].style.cssText; } });
    ROOM.forEach(function (q, i) { var e = el('c3-place', r.el), w = i ? 150 : 280, h = i ? 220 : 380; e.dataset.r = 'seat'; e._i = i; e.style.cssText = 'left:' + (q.x - w / 2) + 'px;top:' + (q.y - h + 20) + 'px;width:' + w + 'px;height:' + h + 'px'; pic('halo', 'c3-place-halo', e); e._in = el('c3-place-in', e); e._in.style.cssText = 'left:' + w / 2 + 'px;top:' + (h - 20 - q.up) + 'px'; r.seats.push(e); });
    var back = G.el('button', 'btn btn-round c3-back-btn', '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H6M12 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'); back.dataset.act = 'team-back'; G.tap(back, closeRoom); r.el.appendChild(back);
    r.turns = []; if (r.ids.length > PER) [-1, 1].forEach(function (d) { var b = G.el('button', 'btn btn-round c3-turn ' + (d < 0 ? 'is-left' : 'is-right'), '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (d < 0 ? 'M15 4l-8 8 8 8' : 'M9 4l8 8-8 8') + '" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'); G.tap(b, function () { var n = Math.ceil(r.ids.length / PER); r.page = (r.page + d + n) % n; r.pick = null; cells(r); show(r); }); r.turns.push(b); r.el.appendChild(b); });
    cells(r); show(r); r.el.addEventListener('pointerdown', rDown); r.el.addEventListener('pointermove', rMove); r.el.addEventListener('pointerup', rUp); r.el.addEventListener('pointercancel', rUp);
    anim(r.el, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, transform: 'none' }], 320);
    if (!kept.shown) later(function () { var c = r.cells[0]; if (S.room !== r || r.drag || r.pick || !c) return; kept.shown = true; glide(r.el, { x: c._x, y: c._y }, { x: ROOM[0].x, y: ROOM[0].y - 200 }); }, 900);
  }
  // the camp's own fire, a little smaller: the camp itself stands still behind this screen
  function roomFire(r) {
    var b = el('c3-r-fire', r.el), cv = document.createElement('canvas'), c = cv.getContext('2d'), n = S.fireN; pic('halo', 'c3-fire-halo c3-glows', b); pic('pit', 'c3-r-pit', b); cv.width = FL.w; cv.height = FL.h + FL.room; cv.className = 'c3-flame'; b.appendChild(cv);
    (function on() { if (!S || S.room !== r) return; flame(c, n++, 0); if (G.isStill && G.isStill()) return; setTimeout(on, 82); })();
  }
  function cells(r) {
    r.grid.innerHTML = ''; r.page = Math.min(r.page, Math.max(0, Math.ceil(r.ids.length / PER) - 1)); r.turns.forEach(function (b) { b.style.display = r.ids.length > PER ? '' : 'none'; }); var ids = r.ids.slice(r.page * PER, r.page * PER + PER), rows = ids.length > 7 ? 2 : 1;
    r.cells = ids.map(function (id, i) { var row = i / 7 | 0, n = Math.min(7, ids.length - row * 7), e = el('c3-friend ' + (G.tierClass ? G.tierClass(id) : ''), r.grid); e.dataset.r = 'friend'; e._id = id; e._x = 640 + (i % 7 - (n - 1) / 2) * 156; e._y = (rows > 1 ? 156 : 236) + row * 160; e.style.cssText = 'left:' + (e._x - 73) + 'px;top:' + (e._y - 73) + 'px'; el('c3-ringed', e); e._pic = pic(small(form(id)), '', e); return e; });
  }
  function show(r) {
    r.cells.forEach(function (e) { e.classList.toggle('is-picked', !!r.pick && r.pick.id === e._id); });
    r.seats.forEach(function (e, i) { var id = r.team[i], q = ROOM[i]; if (e._id !== id) { e._id = id; e._in.innerHTML = ''; if (id) { var p = portrait(id), w = q.w * (form(id) === 'crabbi' ? .9 : 1) * p.k * (i || !p.feet ? 1 : Math.min(1, 172 / (q.w * p.k * p.feet))), h = w * p.h; var g = el('c3-fig', e._in), f = form(id); g.style.cssText = 'left:' + -(w / 2 + (i ? -1 : 1) * p.off * w) + 'px;top:' + -(h - p.sink * w) + 'px;width:' + w + 'px;height:' + h + 'px' + (i ? ';transform:scaleX(-1)' : ''); pic(p.src, 'c3-full', g);
      if (ART[f + '-sit']) pic(f + '-sit_g', 'c3-full c3-glows', g); else painted('c3-full c3-glows', p.src, g, fireOn); } } e.classList.toggle('is-picked', !!r.pick && r.pick.id === id); e.classList.toggle('is-asking', !!r.pick && r.pick.id !== id); });
  }
  function place(r, id, i) {
    var t = r.team, j = t.indexOf(id), was = t[i]; r.pick = null; if (j === i || (j === 0 && !was)) { show(r); return; }
    // who gets up takes the ring of the one who sits down; nobody gets up: the ring goes, so there is never an empty one
    if (j >= 0) t[j] = was; else { var k = r.ids.indexOf(id); if (was) r.ids[k] = was; else r.ids.splice(k, 1); cells(r); } t[i] = id; show(r); cry(form(id)); G.sfx(i ? 'snap' : 'catch'); anim(r.seats[i]._in, hop(i ? 34 : 54), 640); if (j >= 0 && was) anim(r.seats[j]._in, hop(24), 560);
    var home = j < 0 && r.cells.filter(function (e) { return e._id === was; })[0]; if (home) anim(home._pic, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1 }, { transform: 'none', opacity: 1 }], 420);
  }
  function rDown(ev) {
    var r = S && S.room; if (!r || ev.target.closest('.btn')) return; var h = ev.target.closest('[data-r]'); if (!h) return; ev.preventDefault(); if (r.drag) rDrop(r);   // the newest touch counts here too
    var p = point(ev); S.taps++;
    r.drag = { pid: ev.pointerId, h: h, id: h._id, x: p.x, y: p.y }; try { r.el.setPointerCapture(ev.pointerId); } catch (e) { /* a made-up pointer */ }
    anim(h._pic || h._in, h._id ? squash : [], 320); G.sfx('pick');
  }
  function rMove(ev) {
    var r = S && S.room, o = r && r.drag; if (!o || o.pid !== ev.pointerId || !o.id) return; var p = point(ev);
    if (!o.ghost) { if (Math.abs(p.x - o.x) + Math.abs(p.y - o.y) < 16) return; r.pick = { id: o.id }; show(r); o.ghost = pic(portrait(o.id).src, 'c3-ghost', r.el); o.from = o.h._pic || o.h._in; o.from.style.opacity = .25; }
    o.ghost.style.transform = 'translate3d(' + (p.x - 85) + 'px,' + (p.y - 110) + 'px,0)'; o.to = seatAt(p);
  }
  function seatAt(p) { if (p.y < 420) return -1; var b = -1, d = 175; ROOM.forEach(function (q, i) { var x = Math.abs(p.x - q.x); if (x < d) { d = x; b = i; } }); return b; }
  function rDrop(r) { var o = r.drag; r.drag = null; if (o.ghost) { o.ghost.remove(); o.from.style.opacity = ''; r.pick = null; show(r); } }
  function rUp(ev) {
    var r = S && S.room, o = r && r.drag; if (!o || o.pid !== ev.pointerId) return; if (ev.type === 'pointercancel') { rDrop(r); return; } r.drag = null;
    if (o.ghost) { o.ghost.remove(); o.from.style.opacity = ''; r.pick = null; if (o.to >= 0) place(r, o.id, o.to); else { show(r); G.sfx('unpick'); } return; }
    var i = o.h._i;
    if (i !== undefined) { if (r.pick) place(r, r.pick.id, i); else if (o.id) { r.pick = { id: o.id, seat: i }; show(r); } return; }
    if (r.pick && r.pick.seat !== undefined) { place(r, o.id, r.pick.seat); return; }
    r.pick = r.pick && r.pick.id === o.id ? null : { id: o.id }; show(r);
  }
  function setTeam(r) { if (r.team.join() !== r.was.join()) saveTeam(r.team.slice(), 1900); }
  function closeRoom() {
    var r = S && S.room; if (!r) return; setTeam(r); S.room = null; run(); r.el.remove(); G.sfx('whoosh'); reseat(r.team); }
  // the team sits down: who is new, or has a new form, comes to its seat; the others stay as they are
  function reseat(team) {
    var fresh = [];
    team.forEach(function (id, i) { var m = S.mon.filter(function (q) { return q.slot === i; })[0]; if ((m ? m.base : null) === id && (!m || m.id === form(id))) return; if (m) { clearTimeout(m.faceT); m.el.remove(); S.all.splice(S.all.indexOf(m), 1); S.mon.splice(S.mon.indexOf(m), 1); } if (id) { m = monster(id, i); S.mon.push(m); fresh.push(m); } });
    guest(true); glow(); freeSeats(); fresh.forEach(function (m, i) { anim(m.b, [{ transform: 'translateY(-160px) scale(.8)', opacity: 0 }, { transform: 'translateY(0) scale(1.14,.84)', opacity: 1, offset: .55 }, { transform: 'translateY(-24px)', opacity: 1, offset: .75 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: i * 110, easing: 'ease-in', fill: 'backwards' }); });
    var f = fresh.filter(function (m) { return m.slot === 0; })[0]; if (f && !(S.life && S.life.busy())) later(function () { if (!f.busy && !f.held) cheer(f); }, 700);
  }
  // a seat on the bench without anybody: a tap there opens the choice too
  function freeSeats() { S.free.forEach(function (e) { e.remove(); }); S.free = []; var team = teamNow(); [1, 2].forEach(function (i) { if (team[i]) return; var h = el('c3-hit', S.bench.b); h.dataset.k = 'bench'; h._t = S.bench; h.style.cssText = 'width:176px;height:200px;top:-140px;left:' + (200 + (REST[i].x - BENCH.x) / .825 - 88) + 'px'; pic('pad', 'c3-pad', h); S.free.push(h); }); }

  /* ---------- the story book: open, one large picture, a page that will not lie still ---------- */
  function openBook() {
    if (!S) return; if (open() || S.choices || S.wait || S.left || inHand()) { S.opening = false; return; } if (S.mon.some(function (m) { return m.busy; })) { later(openBook, 300); return; } S.opening = false; halt(); var e = S.story = el('c3-story', S.root), b = el('c3-spread', e); pic('spread', 'c3-full', b); el('c3-page', b).style.backgroundImage = 'url(' + DIR + 'spread.webp)'; el('c3-blank', b);
    G.sfx('open'); later(function () { G.sfx('whoosh'); }, 420); S.taps++; anim(e, [{ opacity: 0 }, { opacity: 1 }], 260); var c = at(S.book, .4, .4); anim(b, [{ transform: 'translate3d(' + (c.x - 640) + 'px,' + (c.y - 400) + 'px,0) scale(.12)' }, { transform: 'scale(1.03)', offset: .8 }, { transform: 'none' }], 460);
    e.addEventListener('pointerdown', function (ev) { ev.preventDefault(); ev.stopPropagation(); if (e._shut) return; e._shut = true; G.sfx('snap'); var a = anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }), v = S; function off() { e.remove(); if (S === v) { S.story = null; run(); anim(S.book.b, squash, 420); } } if (a) a.onfinish = off; else off(); });
  }
  function glow() { S.lit = S.all.filter(function (t) { return t.g && t !== S.seat; }); }   // the stump is lit but still: fur, tent and ground flicker

  /* ---------- the one small button in the corner: music, voice, the thumbs, and the way for grown-ups ----------
     Only the last is behind the hold. The thumbs open the game's own feedback card (G.feedback.open, src/feedback.js); its own button
     is not shown while this screen is open (in-camp3d on the stage, camp3d.css), and the sheet is shut first, so the card tells about the camp and not about the sheet. */
  G.i18n.add({ da: { 'fbk.at.camp3d': 'Lejren', 'c3.set': 'Indstillinger' }, en: { 'fbk.at.camp3d': 'Camp', 'c3.set': 'Settings' } });
  var GEAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="' + (function () { var d = '', n = 8, i, a, r; for (i = 0; i < n * 4; i++) { a = (i - .5) / (n * 4) * 6.2832 + (i % 4 === 0 ? .03 : i % 4 === 1 ? -.03 : 0); r = i % 4 < 2 ? 10.6 : 7.9; d += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(2) + ' ' + (12 + Math.sin(a) * r).toFixed(2); } return d + 'Z'; })() + 'M12 8.300a3.700 3.700 0 1 0 0 7.400a3.700 3.700 0 1 0 0-7.400Z"/></svg>';
  function settings(root) {
    var g = G.el('button', 'btn btn-round c3-gear', GEAR), s = S.sheet = el('c3-sheet', root), card = G.el('div', 'c3-card panel'), row = el('c3-set-row', card); g.dataset.act = 'camp-settings'; g.setAttribute('aria-label', G.t('c3.set')); root.appendChild(g); s.appendChild(card);
    G.musicButton(row, 'camp3d');
    // the voice only in the test camp: it is one setting for every player on the tablet, and a child who can not read must not
    // be able to switch it off with one tap. In the game it is on the grown-ups' page, behind the hold
    var v = G.el('button', 'btn btn-round c3-voice'); v.dataset.act = 'camp-voice'; v.setAttribute('aria-label', G.t('pa.voice'));
    function paint() { var on = !!G.settings.voice; v.innerHTML = G.icon('speaker').replace('</svg>', on ? '</svg>' : '<path d="M4 4l16 16" stroke="#ff7a7a" stroke-width="3.2" stroke-linecap="round"/></svg>'); v.classList.toggle('is-muted', !on); v.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    paint(); G.tap(v, function () { G.settings.voice = !G.settings.voice; G.save(); paint(); }); if (!S.life) row.appendChild(v);
    var f = G.el('button', 'btn btn-round c3-thumbs'); f.dataset.act = 'camp-feedback'; f.setAttribute('aria-label', G.t('fbk.open')); row.appendChild(f); G.tap(f, function () { shut(); G.feedback.open(); });
    var x = G.el('button', 'btn btn-round c3-shut', G.icon('close')); x.dataset.act = 'camp-settings-close'; x.setAttribute('aria-label', G.t('fbk.close')); G.tap(x, shut); card.appendChild(x);
    if (S.life) whoRow(card); el('c3-set-line', card); S.cancelLock = adults(card);
    function shut() { s.classList.remove('is-on'); if (S) { calm(); run(); } }
    G.tap(g, function () {
      if (!S || busy() || S.room || S.story || S.left || S.opening) return; if (S.hold) drop();   // opening: the book or the bench was tapped just now and is on its way
      halt();
      var own = document.querySelector('.fbk-btn'); f.style.display = own && G.feedback ? '' : 'none'; if (own) f.innerHTML = own.innerHTML;   // the thumbs as the game draws them; nothing where feedback is off
      s.classList.add('is-on'); anim(card, [{ opacity: 0, transform: 'translateY(-14px) scale(.94)' }, { opacity: 1, transform: 'none' }], 160);
    });
    s.addEventListener('pointerdown', function (ev) { if (ev.target === s) { ev.preventDefault(); shut(); } });
  }
  // who plays (a tap: another player) and the star with the child's level (a tap: the child's own stars), as in the tree house's top bar
  function whoRow(card) {
    var row = el('c3-who', card), b = G.el('button', 'c3-player'), f = G.el('span', 'c3-me'), n = G.el('b', ''), lv = G.Levels && G.Levels.now(); b.type = 'button'; b.dataset.act = 'switch-player'; b.setAttribute('aria-label', G.t('camp.player'));
    f.appendChild(G.picture(G.partnerId())); n.textContent = G.profileName(G.profile, G.slot); b.appendChild(f); b.appendChild(n); row.appendChild(b); G.tap(b, function () { G.save(); G.go('title'); });
    if (lv) { var s = G.el('button', 'level-btn', G.Levels.star(lv.level)); s.type = 'button'; s.dataset.act = 'my-level'; s.setAttribute('aria-label', G.t('lv.mine', { n: lv.level })); G.tap(s, function () { G.go('levels'); }, 'open'); row.appendChild(s); }
  }
  // for grown-ups: the same button, the same hold and the same page as in today's camp (adultsButton in screens/camp.js)
  function adults(root) {
    var b = G.el('button', 'adults-btn', '<span class="ab-fill"></span>' + G.icon('lock') + '<span class="ab-word">' + G.t('camp.adults') + '</span>'), tip = G.el('div', 'lock-tip', G.t('camp.hold')); b.dataset.act = 'parent'; root.appendChild(tip); root.appendChild(b);
    return G.holdButton(b, tip, function () { G.go('parent'); });
  }

  // what the day lends from the camp (camp3d-day.js)
  function lend(root) {
    var mine = S; function mon(id) { return S === mine && everyone().filter(function (m) { return m.base === id; })[0]; }
    return {
      root: root, guide: function () { if (S === mine) guide(); }, seats: function () { reseat(G.profile.team); }, run: function () { if (S === mine && !S.room && !S.story) run(); },
      halt: function rest() { if (S !== mine) return; if (S.now - S.t0 < 300 && S.raf) later(function () { if (S.life.busy()) rest(); }, 80); else halt(); },   // not before the camp has been drawn
      where: function (id) { var m = mon(id), p = m && at(m, .5, .5); return p && { x: p.x, y: Math.max(130, p.y - 150 * m.k) }; },
      glad: function (id) { var m = mon(id); if (!m) return; face(m, 'laugh', 1300); anim(m.b, hop(56), 720); var p = at(m, .5, .3); burst('star', p.x, p.y, 9, { r: 130, up: 40 }); },
      grow: function (id) { var m = mon(id), k = m && m.k; delete S.was[id]; if (!m) return; sit(m, REST[m.slot]); face(m, 'laugh', 1500); anim(m.b, [{ transform: 'scale(' + (k / m.k).toFixed(3) + ')' }, { transform: 'scale(1.22)', offset: .45 }, { transform: 'scale(.95,1.05)', offset: .7 }, { transform: 'none' }], 1300); var p = at(m, .5, .4); burst('star', p.x, p.y, 16, { r: 190, up: 50 }); stoke(.8); },
      hold: function (id, f) { if (f) S.was[id] = f; else delete S.was[id]; },
      asleep: function (yes) { if (S !== mine || !!S.asleep === yes) return; S.asleep = yes; everyone().forEach(function (m) { face(m, null); }); if (S.moon) S.moon.remove(); S.moon = null; if (yes) { S.moon = G.el('div', 'c3-moon', G.ZZ_MOON); this.pin(S.moon, 0); } },
      pin: function (e, slot) { var r = slot === null ? { x: BENCH.x, y: 549, up: 250 } : slot ? { x: REST[slot].x, y: 549, up: 128 } : { x: 150, y: 742, up: 470 }, w = el('c3-pin', S.world); w.appendChild(e); S.pins = S.pins.filter(function (p) { if (p.el.firstChild) return true; p.el.remove(); return false; }); S.pins.push({ el: w, x: r.x, y: r.y, up: r.up }); S.first = true; camera(); }
    };
  }
  // how the team looked before the battle: a new size or a new form is told first
  function before(cel) { var was = {}; if (cel) { (cel.team || []).forEach(function (g) { if (g.levelFrom < 3 && g.levelTo >= 3) was[g.id] = { small: true }; }); (cel.evolvedIds || []).forEach(function (id) { was[id] = { form: id }; }); } return was; }

  var screen = {
    enter: function (root, params, real) {
      var d = +((params && params.day) || qs.get('day') || 1), day = DAYS[d] || DAYS[1], team = (G.profile && G.profile.team || []).slice(0, 3);
      if (real && home.slot !== G.slot) { home.slot = G.slot; home.guided = home.shown = false; }   // another child on the same tablet gets the hints too
      var own = real && G.Home && G.campHome && G.campHome() ? G.Home : null;
      if (own) { kept = home; own.tidy(); kept.things = own.list(); if (!(G.profile.tips && G.profile.tips.fighter)) kept.guided = true; }
      else if (real) { kept = home; kept.things = G.isOn('tree') && Array.isArray(G.profile.treeThings) ? G.profile.treeThings.filter(function (t) { return t && typeof t.id === 'string' && !/^camp-/.test(t.id); }).map(function (t) { return t.pos ? Object.assign({}, t, { pos: undefined }) : t; }) : [];   /* one he has put on the grass with ?home=1 hangs in the tree again without it */ if (!(G.profile.tips && G.profile.tips.fighter)) kept.guided = true; }
      else if (!kept || kept.day !== d) kept = { day: d, things: day.things.map(function (e) { return JSON.parse(JSON.stringify(Object.assign({ at: G.today() }, e))); }) };
      S = { root: root, own: own, day: day, all: [], timers: [], pool: [], bits: 0, cx: 0, cy: 0, tx: 0, ty: 0, vx: 0, now: performance.now(), touched: performance.now(), heat: 0, t0: performance.now(), fireAt: 0, nextShine: performance.now() + 1500, shine: [], shineN: 0, free: [], nextSpark: 0, nextFly: 0, first: true, taps: 0, kinds: {}, things: kept.things, was: real ? before(params && params.celebrate) : {}, pins: [] };
      root.classList.add('c3'); document.getElementById('stage').classList.add('in-camp3d'); var w = S.world = el('c3-world', root);
      S.back = pic('back', 'c3-back', w);
      S.ground = el('c3-ground', w); pic('ground', 'c3-grass', S.ground); S.groundLit = pic('ground_g', 'c3-grass-lit', S.ground);
      S.foot = el('c3-treefoot', w); pic('tree', '', S.foot); S.tree = el('c3-tree', w); pic('tree', '', el('c3-crown', S.tree)); S.trunk = { turn: 0 }; var tk = el('c3-trunk', S.tree); tk.dataset.k = 'trunk';
      S.spot = el('c3-spot', w); S.air = el('c3-air', root); S.flies = el('c3-t', S.air); S.over = el('c3-over', root); S.veil = el('c3-veil', S.over);
      var seen = {}; S.hung = S.things.filter(function (e) { return own ? !own.isCamp(e) && !own.stands(e) && (e.from !== 'skill' || G.isOn('tree')) : !e.pos; }).map(function (e) { return { id: e.id, k: kindOf(e, seen), e: e }; }); S.hangFrom = 0; hangSeven();
      tent(S.things.some(function (e) { return e.id === 'camp-tent2'; }));
      S.bench = thing({ art: 'bench', w: 540, x: BENCH.x, y: BENCH.y, key: 'bench', foot: .96, above: -4 }); S.bench.k = 330 / 400 / size(BENCH.y); put(S.bench); rim(S.bench, .46); S.bench.hit.style.cssText = 'width:400px;height:150px;left:-200px;top:-116px';
      S.pit = thing({ art: 'pit', w: 330 * FIREK, x: FIRE.x, y: FIRE.y + 14, key: 'fire', shadow: 0, foot: 1.05, hit: 1 }); S.pit.hit.style.cssText = 'width:300px;height:330px;left:-150px;top:-330px';
      S.fireHalo = pic('halo', 'c3-fire-halo', S.pit.b); var cv = document.createElement('canvas'); cv.width = FL.w; cv.height = FL.h + FL.room; cv.className = 'c3-flame'; S.pit.b.appendChild(cv); S.fireOn = cv.getContext('2d'); S.fireN = 0; S.flames = pic('fire-a'); S.flames.onload = function () { if (S && S.root === root) burn(); };
      S.seat = thing({ art: 'seat', w: 316, x: SEAT.x, y: SEAT.y, key: 'seat', glow: true, foot: .9 }); S.pennant = thing({ art: 'pennant', w: 176, x: 122, y: 708, key: 'seat', foot: .2 }); S.seatHalo = pic('halo', 'c3-seat-halo', S.seat.el);
      if (!real) { S.book = thing({ art: 'book', w: 208, x: 870, y: 782, key: 'book', foot: .9, flip: 1 }); S.book.halo = pic('halo', 'c3-lamp-halo', S.book.b); S.book.halo.style.cssText = 'left:65px;top:-42px'; S.book.page = el('c3-page2', S.book.b); S.book.cover = pic('book', 'c3-full c3-cover', S.book.b); rim(S.book, .62); call(S.book, 112, 116, 330); }
      S.sign = thing({ art: 'sign', w: 244, x: 1150, y: 772, key: 'sign', foot: .6 }); S.sign.halo = pic('halo', 'c3-sign-halo', S.sign.b); S.sign.lamp = pic('lantern', 'c3-sign-lamp', S.sign.b); S.sign.run = el('c3-run', S.sign.b); rim(S.sign, .78); call(S.sign, 140, 96, 420);
      if (real) { S.life = G.CampDay(lend(root)); if (S.life.games().length) { S.toys = thing({ art: 'toys', w: 140, x: 884, y: 762, key: 'toys', foot: .86, hit: 1 }); rim(S.toys, .62); call(S.toys, 70, 76, 230); S.toys.hit.dataset.act = 'play-place'; } }
      S.things.forEach(function (e) { if (own ? own.stands(e) : e.pos && e.id !== 'camp-tent2') item(e); });
      S.mon = team.map(function (id, i) { return id && monster(id, i); }).filter(Boolean); freeSeats(); settings(root); [[S.sign, 'go-map'], [S.tent, inTent() === 'home' ? 'go-home' : 'go-dex'], [S.bench, 'team-bench']].forEach(function (q) { q[0].hit.dataset.act = q[1]; q[0].hit.dataset.sfx = 'none'; }); if (S.toys) S.toys.hit.dataset.sfx = 'none';
      guest(); glow(); S.seat.g.classList.remove('c3-lit'); S.seat.g.style.opacity = .5;
      [['leafL', -1], ['leafR', 1]].forEach(function (l) { var b = S[l[0]] = el('c3-leaf ' + l[0], w), i = pic(l[0], 'c3-full', b), q = el('c3-hit', b); q.dataset.k = 'leaf'; q._i = i; q._d = -l[1]; });
      root.addEventListener('pointerdown', down); root.addEventListener('pointermove', move); root.addEventListener('pointerup', up); root.addEventListener('pointercancel', cancel); root.addEventListener('click', press);
      G.music('camp'); setTimeout(function () { if (S && S.root === root && G.Ambience) G.Ambience.set('camp', { light: 'evening' }); }, 0);
      if (!real) later(chest, 5200); if (own) later(bring, params && params.bring ? 450 : 1800); S.raf = requestAnimationFrame(frame);
      if (real) { camera(); S.life.begin(params); }
    },
    exit: function () { document.getElementById('stage').classList.remove('in-camp3d'); if (!S) return; if (S.life) S.life.stop(); cancelAnimationFrame(S.raf); S.timers.forEach(clearTimeout); S.cancelLock(); everyone().forEach(function (m) { clearTimeout(m.faceT); }); S = null; },
    // for the test script: where things are, and the list as it would be saved
    _state: function () { return S && { things: S.things, own: !!S.own, stand: S.all.filter(function (t) { return t.item && !t.gone; }).map(function (t) { return [t.e.id, t.x, t.y, !!t.waits]; }), chest: !!S.chest, choices: S.choices ? S.choices.map(function (c) { return c._k; }) : null, hung: S.hung.map(function (h) { return h.id; }), taps: S.taps, order: S.mon.map(function (m) { return [m.base, m.slot]; }), guest: S.guest ? S.guest.base : null, team: S.room ? S.room.team.slice() : teamNow(), room: !!S.room, story: !!S.story, sheet: S.sheet.classList.contains('is-on'), real: !!S.life, asleep: !!S.asleep, rest: S.room ? S.room.ids.slice() : null, shone: S.shone || null, rims: S.all.filter(function (t) { return t.rim; }).map(function (t) { return [t.key, +getComputedStyle(t.rim).opacity]; }), running: !!S.raf, fire: S.fireN, picked: S.room && S.room.pick ? S.room.pick.id : null, front: S.all.filter(function (t) { return t.y > FRONT && /^(item|book|sign|chest)$/.test(t.key); }).map(function (t) { return t.k2 || t.key; }), spots: S.all.map(function (t) { var p = at(t, .5, .5); return { k: t.key, id: t.id || t.k2 || t.o.art, x: Math.round(p.x), y: Math.round(p.y) }; }) }; }
  };
  if (G.testPlace) G.screens.camp3d = screen;   // the test of 28 December, by its try link
  // The game's camp. It changes camp.js's screen in place and before guardian.js, which hangs what a guardian gave on to the same enter
  var camp = G.screens.camp, houseIn = camp.enter, houseOut = camp.exit, fire = false;
  camp.enter = function (root, params) {
    if (G.testPlace && G.trying === 'new-camp-3d' && !(params && Object.keys(params).length)) { fire = true; screen.enter(root, params); return; }   // from the test, home is the test
    fire = G.fireCamp() && !!G.CampDay; if (!fire) { houseIn.call(camp, root, params); return; }
    if (!G.profile) { G.go('title'); return; }
    if (!G.profile.introDone) { G.go('battle', { wildId: 'crabbi', regionId: 'bay', mode: 'intro' }); return; }
    G.ensureDaily(); G.preloadCast(G.profile);
    try { screen.enter(root, params, true); } catch (e) {   // never a dead screen: the tree house then
      console.error('camp3d', e); try { screen.exit(); } catch (x) { S = null; }
      fire = false; root.innerHTML = ''; root.classList.remove('c3'); houseIn.call(camp, root, params);
    }
  };
  camp.exit = function () { if (fire) screen.exit(); else houseOut.call(camp); };
  G.fireCampState = screen._state;   // for the tests
})();
