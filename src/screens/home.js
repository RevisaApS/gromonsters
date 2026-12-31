/* The trophy tent (G.campRoom in core.js): a tap on the tent goes inside.
   A shelf with trophies, each with a shape of its own. They are worked out from what the save already knows, so an old player finds
   his there the first time: nothing about a trophy is stored but which ones he has seen (p.home.tro) and small-game rounds played (p.home.games).
   An empty place shows the soft shape of what can come, and it fills from the foot up as he gets nearer. A tap on a full one plays how it was won.
     top shelf: a place he has finished (every GroMonster that lives there is a friend)
     middle: the first friend of each rarity, and each class he has passed in a subject (from the class he began in)
     low: a small game he has played to its end three times
     on hooks under the shelf: what the chest with three locks gave (p.treeThings, from 'chest'), each on a hook of its own (Steve, 2026-12-31:
       out of the oak in the camp, into the tent). From the first one on, one empty hook shows the soft shape of the next
     by the two lanterns: what a story in the Story Book gave (p.story, screens/story.js), one place for each story there is; and its trophy last on the low
       board, when he has read three
     on the floor to the right of the shelf: the guardians he has beaten, only while guardians are on
   The friends who are not on the team live here. The big book opens the Gromodex. One way out, the arrow. No words, nothing said. Only transform and opacity move. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, DIR = 'assets/camp-home/', S = null, visit = 0;
  var BOARD = [180, 347, 507], X0 = 246, X1 = 1034, HOOKS = 526;      // the three boards of the shelf in the picture of the room, and its ends. HOOKS: where the things of the chest hang from
  var LAMPS = [154, 1128], STORY = 'assets/story/';      // under the two lanterns of the room
  var KEEPERS = { x: 1092, y: 664, step: 74, down: 92 };   // the statues: three and three, clear of the hooks and of the friends on the rug
  var HANG = { lantern: [126, 256], kite: [126, 256], rug: [256, 209], chime: [87, 256], cushion: [256, 193], bunting: [256, 85], plant: [226, 256], stars: [200, 256], hammock: [256, 151], bell: [112, 256], map: [256, 232], telescope: [236, 256] };   // the pictures' own sizes
  var GAMES = ['vippe', 'maal', 'navn', 'chest', 'waffle', 'bridge'], ROUNDS = 3;
  G.i18n.add({ da: { 'fbk.at.home': 'I teltet' }, en: { 'fbk.at.home': 'In the tent' } });

  // Count completed small games for the bottom trophy shelf (previously hooked in camp-home.js)
  var playEnd = G.playEnd;
  if (playEnd) G.playEnd = function () {
    var g = G.current();
    if (G.profile && g) {
      var h = G.profile.home; if (!h || typeof h !== 'object' || Array.isArray(h)) h = G.profile.home = {};
      if (!h.games || typeof h.games !== 'object') h.games = {};
      h.games[g] = (h.games[g] | 0) + 1; G.save();
    }
    return playEnd.apply(this, arguments);
  };
  function mates() { var p = G.profile; return G.friendIds(p).filter(function (id) { return id && (p.team || []).indexOf(id) < 0; }); }

  function el(c, p) { var e = document.createElement('div'); e.className = c; if (p) p.appendChild(e); return e; }
  function pic(src, c, p) { var i = new Image(); i.className = c || ''; i.alt = ''; i.draggable = false; i.src = src; if (p) p.appendChild(i); return i; }
  function anim(e, f, o) { try { return e.animate(f, typeof o === 'number' ? { duration: o, easing: 'ease-out' } : o); } catch (x) { return null; } }
  function later(f, ms) { var v = S; S.timers.push(setTimeout(function () { if (S === v) f(); }, ms)); }
  function pluck(m) { try { G.audio.pluck(m); } catch (e) { /* no sound */ } }
  function cry(id) { try { G.audio.cry(id); } catch (e) { /* no sound */ } }
  function form(id) { return G.formId(G.profile, id) || id; }
  function small(id) { return (G.creatureThumb && G.creatureThumb(id)) || G.creatureImg(id); }
  function art(n) { return (G.CAMP_HOME_ART || {})[n] || [200, 200]; }
  var squash = [{ transform: 'scale(1,1)' }, { transform: 'scale(1.14,.82)' }, { transform: 'scale(.92,1.12)' }, { transform: 'scale(1.04,.96)' }, { transform: 'scale(1,1)' }];
  function hop(h) { return [{ transform: 'translateY(0) scale(1.08,.88)' }, { transform: 'translateY(' + -h + 'px) scale(.95,1.07)', easing: 'ease-in' }, { transform: 'translateY(0) scale(1.1,.88)' }, { transform: 'translateY(' + -h * .3 + 'px)' }, { transform: 'none' }]; }
  function wobble(d) { return [0, d, -d * .8, d * .5, -d * .2, 0].map(function (v) { return { transform: 'rotate(' + v + 'deg)' }; }); }

  /* ---------- what stands on the shelf ---------- */
  // what the chest with three locks has given: read from the save as it is, also an old one, and never written here
  function prizes(p) { var had = Array.isArray(p.treeThings) ? p.treeThings.filter(function (e) { return e && e.from === 'chest'; }).map(function (e) { return e.id; }) : []; return (G.TREE_THINGS || []).filter(function (id) { return had.indexOf(id) >= 0; }); }
  // a prize he has not seen in here yet: the tent in the camp glows (camp3d.js)
  function unseen(p) { var seen = p.home && p.home.tro || {}; return trophies(p).some(function (t) { return t.part >= 1 && (t.kind === 'thing' || t.kind === 'story' || t.kind === 'book') && !seen[t.id]; }); }
  // each { id, row, kind, part: 0 to 1, 1 is won, and what its scene needs }
  function trophies(p) {
    var out = [], H = p.home || {}, games = H.games || {}, ids = Object.keys(p.dex || {}).filter(function (id) { return id !== p.starter && G.isCaught(id, p); });
    G.regionOrder().forEach(function (r) {
      var all = G.wildIds(p).filter(function (id) { return G.creatures[id].region === r; }), mine = all.filter(function (id) { return G.isCaught(id, p); });
      out.push({ id: r, row: 0, kind: 'region', part: all.length ? mine.length / all.length : 0, who: mine });
    });
    [1, 2, 3, 4].forEach(function (n) {
      var first = ids.filter(function (id) { return G.creatures[id] && G.tierOf(id) === n; }).sort(function (a, b) { return (p.dex[a].caughtDay | 0) - (p.dex[b].caughtDay | 0); })[0];
      out.push({ id: 'tier' + n, row: 1, kind: 'tier', part: first ? 1 : 0, who: first ? [first] : [] });
    });
    var pr = null; try { pr = G.brain.progress(); } catch (e) { console.error(e); }
    var on = pr ? pr.topics.filter(function (t) { return t.classes.length; }) : [], low = Math.min.apply(null, on.filter(function (t) { return t.on; }).map(function (t) { return t.from | 0; }).concat(3));
    for (var k = Math.max(0, low); k <= 3; k++) {
      var best = 0, won = []; on.forEach(function (t) { t.classes.forEach(function (c) { if (c.klass !== k) return; if (c.passed) { best = 1; won.push(t.id); } else if (c.need) best = Math.max(best, Math.min(.9, c.proved / c.need)); }); });
      out.push({ id: 'class' + k, row: 1, kind: 'class', part: best, klass: k, topics: won });
    }
    var got = prizes(p), chests = got.length;
    GAMES.forEach(function (g) { var n = Math.max(games[g] | 0, g === 'chest' ? chests : 0); out.push({ id: g, row: 2, kind: 'game', part: Math.min(1, n / ROUNDS) }); });
    if (G.StoryBook) {
      var read = G.StoryBook.done(p); out.push({ id: 'storybook', row: 2, kind: 'book', part: G.StoryBook.part(p), pic: STORY + 'trophy-book.webp', box: [420, 442] });
      G.STORIES.slice(0, LAMPS.length).forEach(function (s) { out.push({ id: 'story-' + s.id, row: 5, kind: 'story', part: read.indexOf(s) >= 0 ? 1 : 0, pic: STORY + s.prize.art + '.webp', box: s.prize.size }); });
    }
    if (chests) got.concat(G.TREE_THINGS.filter(function (id) { return got.indexOf(id) < 0; }).slice(0, 1)).forEach(function (id, i) { out.push({ id: 'chest-' + id, row: 4, kind: 'thing', thing: id, part: i < chests ? 1 : 0 }); });
    var won = p.guardian && p.guardian.won || {};
    if (G.guardian && (G.isOn('guardian') || Object.keys(won).length)) G.regionOrder().slice(0, -1).forEach(function (r) { var id = G.guardian.whoOf(r, p); if (id) out.push({ id: 'keeper-' + r, row: 3, kind: 'keeper', part: won[r] ? 1 : 0, who: [id], region: r }); });
    return out;
  }
  // a guardian stands there as a small golden statue of itself, painted once from its own picture
  function statue(src, p) {
    var c = document.createElement('canvas'), im = new Image(); c.width = c.height = 240; c.className = 'hm-full'; p.appendChild(c);
    im.onload = function () {
      var z = c.getContext('2d'); z.imageSmoothingQuality = 'high'; z.filter = 'grayscale(1) brightness(1.75) contrast(1.1)'; z.drawImage(im, 0, 0, 240, 240); z.filter = 'none';   // one still picture, drawn once
      z.globalCompositeOperation = 'multiply'; var g = z.createLinearGradient(0, 0, 240, 240); g.addColorStop(0, '#ffe08a'); g.addColorStop(1, '#dc9a34'); z.fillStyle = g; z.fillRect(0, 0, 240, 240);
      z.globalCompositeOperation = 'destination-in'; z.drawImage(im, 0, 0, 240, 240);
    };
    im.src = src;
  }
  function draw(t, x, y, most) {
    var keeper = t.kind === 'keeper', src = keeper ? small(t.who[0]) : t.pic || DIR + 'tro-' + t.id + '.webp', a = keeper ? [110, 110] : t.box || art('tro-' + t.id), tall = keeper ? KEEPERS.step / 110 : Math.min(112 / a[1], (most - 8) / a[0]), w = a[0] * tall, h = a[1] * tall, high = keeper ? 78 : 124;
    var b = G.el('button', 'hm-tro' + (t.part >= 1 ? ' is-won' : '') + (t.row ? '' : ' is-high')); b.type = 'button'; b.dataset.act = 'trophy-' + t.id; b.dataset.sfx = 'none'; b.style.cssText = 'left:' + (x - most / 2) + 'px;top:' + (y - high) + 'px;width:' + most + 'px;height:' + (high + 10) + 'px';
    var i = el('hm-tro-in', b); i.style.cssText = 'left:' + (most - w) / 2 + 'px;top:' + (high - h) + 'px;width:' + w + 'px;height:' + h + 'px';
    if (t.part < 1) { var d = el('hm-shape', i); d.style.webkitMaskImage = d.style.maskImage = 'url(' + src + ')'; }
    if (t.part > 0) { var f = el('hm-part', i); if (t.part < 1) f.style.clipPath = 'inset(' + Math.round(94 - t.part * 80) + '% 0 0 0)'; if (keeper) statue(src, f); else pic(src, 'hm-full', f); }
    G.tap(b, function () { tapTrophy(t, i); }, 'none'); S.shelf.appendChild(b); t.el = i; t.src = src; t.x = x; t.y = y; t.w = w; t.h = h;
  }
  // one thing of the chest on its hook, or the prize of a story by a lantern: it hangs by its top, so it swings from there
  function hangUp(t, x, most, top, tall) {
    var a = t.box || HANG[t.thing] || [200, 200], k = Math.min((most - 6) / a[0], tall / a[1]), w = a[0] * k, h = a[1] * k, src = t.pic || 'assets/tree/' + t.thing + '.webp';
    var b = G.el('button', 'hm-tro hm-hung' + (t.part >= 1 ? ' is-won' : '')); b.type = 'button'; b.dataset.act = 'trophy-' + t.id; b.dataset.sfx = 'none'; b.style.cssText = 'left:' + (x - most / 2) + 'px;top:' + (top - 14) + 'px;width:' + most + 'px;height:' + Math.max(64, h + 22) + 'px';
    el('hm-hook', b); var i = el('hm-tro-in', b); i.style.cssText = 'left:' + (most - w) / 2 + 'px;top:14px;width:' + w + 'px;height:' + h + 'px';
    if (t.part < 1) { var d = el('hm-shape', i); d.style.webkitMaskImage = d.style.maskImage = 'url(' + src + ')'; } else pic(src, 'hm-full', i);
    G.tap(b, function () { tapTrophy(t, i); }, 'none'); S.shelf.appendChild(b); t.el = i; t.src = src; t.x = x; t.y = top + h; t.w = w; t.h = h;
  }
  function shelf() {
    S.all = trophies(G.profile);
    [0, 1, 2].forEach(function (r) { var row = S.all.filter(function (t) { return t.row === r; }), n = row.length, step = Math.min(118, (X1 - X0) / Math.max(1, n)); row.forEach(function (t, i) { draw(t, 640 + (i - (n - 1) / 2) * step, BOARD[r], step); }); });
    S.all.filter(function (t) { return t.row === 3; }).forEach(function (t, i) { draw(t, KEEPERS.x + i % 3 * KEEPERS.step, KEEPERS.y + Math.floor(i / 3) * KEEPERS.down, KEEPERS.step); });
    var hung = S.all.filter(function (t) { return t.row === 4; }), gap = Math.min(118, (X1 - X0) / Math.max(1, hung.length)); hung.forEach(function (t, i) { hangUp(t, 640 + (i - (hung.length - 1) / 2) * gap, gap, HOOKS, 72); });
    S.all.filter(function (t) { return t.row === 5; }).forEach(function (t, i) { hangUp(t, LAMPS[i], 96, 146, 134); });
    // the ones he has not seen here yet come up one after the other, the first time all that he has
    var h = G.profile.home || (G.profile.home = {}), seen = h.tro && typeof h.tro === 'object' ? h.tro : {}, news = S.all.filter(function (t) { return t.part >= 1 && !seen[t.id]; }), beat = news.length > 3 ? 110 : 230;   // many at once (an old save the first time) come up quickly
    if (!news.length) return;
    news.forEach(function (t, i) { seen[t.id] = 1; anim(t.el, [{ transform: 'translateY(-70px) scale(.3)', opacity: 0 }, { transform: 'translateY(0) scale(1.15,.85)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 500 + i * beat, easing: 'ease-in', fill: 'backwards' }); later(function () { stars(t.x, t.y - t.h / 2, 7, 70); pluck(64 + i % 6 * 3); }, 860 + i * beat); });
    h.tro = seen; G.save();
  }
  function stars(x, y, n, r, cls) {
    for (var i = 0; i < n; i++) (function (i) { var e = el('hm-bit ' + (cls || 'b-star'), S.air), a = i / n * 6.28 + Math.random() * .6, d = r * (.6 + Math.random() * .6), k = .6 + Math.random() * .7, q = anim(e, [{ transform: 'translate3d(' + x + 'px,' + y + 'px,0) scale(.2)', opacity: 0 }, { transform: 'translate3d(' + (x + Math.cos(a) * d * .6) + 'px,' + (y + Math.sin(a) * d * .6 - 16) + 'px,0) scale(' + k + ')', opacity: 1, offset: .3 }, { transform: 'translate3d(' + (x + Math.cos(a) * d) + 'px,' + (y + Math.sin(a) * d) + 'px,0) scale(' + k * .3 + ')', opacity: 0 }], 750 + Math.random() * 400); function off() { e.remove(); } if (q) q.onfinish = off; else off(); })(i);
  }
  function tapTrophy(t, i) {
    if (S.scene) return;
    if (t.part < 1) { anim(i, wobble(5), 600); G.sfx('unpick'); return; }   // not yet: its shape moves a little
    anim(i, squash, 380); G.sfx('pick'); later(function () { if (!S.scene) scene(t); }, 180);
  }

  /* ---------- how it was won: a short scene, about three seconds, a tap ends it ---------- */
  function scene(t) {
    var c = S.scene = { el: el('hm-scene', S.root), timers: [] }, e = c.el, team = (G.profile.team || []).filter(Boolean), me = form(team[0] || G.profile.starter);
    e.dataset.act = 'trophy-scene'; e.dataset.sfx = 'none'; anim(e, [{ opacity: 0 }, { opacity: 1 }], 220);
    function on(f, ms) { c.timers.push(setTimeout(function () { if (S && S.scene === c) f(); }, ms)); }
    G.tap(e, end, 'none'); on(end, t.kind === 'class' ? 3000 + t.klass * 420 : 3700);   // set first: a scene can always be ended
    function who(src, x, y, w, flip) { var o = el('hm-who', e), i = pic(src, '', o); o.style.cssText = 'left:' + (x - w / 2) + 'px;top:' + (y - w) + 'px;width:' + w + 'px;height:' + w + 'px'; if (flip) i.style.transform = 'scaleX(-1)'; o._x = x; o._y = y; return o; }
    function come(o, dx, ms) { anim(o, [{ transform: 'translateX(' + dx + 'px)', opacity: 0 }, { transform: 'translateX(' + dx * .5 + 'px) translateY(-46px)', opacity: 1, offset: .45 }, { transform: 'translateX(0) scale(1.1,.88)', opacity: 1, offset: .85 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: ms || 0, easing: 'ease-in-out', fill: 'backwards' }); }
    function thing(x, y, w) { var o = el('hm-who', e), h = t.h / t.w * w; o.style.cssText = 'left:' + (x - w / 2) + 'px;top:' + (y - h) + 'px;width:' + w + 'px;height:' + h + 'px'; if (t.kind === 'keeper') statue(t.src, o); else pic(t.src, 'hm-full', o); anim(o, [{ transform: 'translate(' + (t.x - x) + 'px,' + (t.y - y) + 'px) scale(' + t.w / w + ')' }, { transform: 'translateY(-26px) scale(1.06)', offset: .75 }, { transform: 'none' }], { duration: 560, easing: 'ease-in-out' }); return o; }
    pic('assets/camp3d/halo.webp', 'hm-halo', e);
    if (t.kind === 'keeper') { // his fighter and the guardian: it gets dizzy, and then it is glad and steps aside
      var poses = G.creaturePoses(t.who[0]) || {}, big = who(small(t.who[0]), 850, 660, 380, true), f = who(small(me), 400, 660, 260), diz = poses.dizzy && pic(poses.dizzy, 'hm-face', big); if (diz) diz.style.transform = 'scaleX(-1)';
      come(f, -300); come(big, 300, 120); on(function () { anim(f, [{ transform: 'none' }, { transform: 'translate(210px,-70px) rotate(8deg)', offset: .4 }, { transform: 'none' }], 620); G.sfx('whoosh'); }, 850); on(function () { G.sfx('hit'); stars(760, 480, 14, 190); anim(big, wobble(9), 900); if (diz) { diz.style.opacity = 1; big.firstChild.style.opacity = 0; } }, 1100);
      on(function () { if (diz) { diz.style.opacity = 0; big.firstChild.style.opacity = 1; } anim(big, [{ transform: 'none' }, { transform: 'translate(70px,-30px)' }, { transform: 'translateX(130px)' }], { duration: 700, fill: 'forwards', easing: 'ease-in-out' }); cry(t.who[0]); thing(640, 640, 190); }, 2150); on(function () { G.sfx('win'); stars(640, 540, 16, 220); anim(f, hop(60), 700); }, 2700);
    } else if (t.kind === 'region') { // through a round window: the place, and the friends from there come in one by one
      var win = el('hm-window', e), n = t.who.slice(0, 5); pic('assets/bg/' + G.regions[t.id].bg + '.webp', '', win); anim(win, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.04)', opacity: 1, offset: .8 }, { transform: 'none', opacity: 1 }], 480); thing(640, 330, 170);
      n.forEach(function (id, i) { var o = who(small(form(id)), 640 + (i - (n.length - 1) / 2) * 176, 690, 190, i > n.length / 2); come(o, i < n.length / 2 ? -200 : 200, 350 + i * 230); on(function () { pluck(60 + i * 3); }, 850 + i * 230); on(function () { anim(o, hop(46), 640); }, 2200 + i * 60); }); on(function () { G.sfx('win'); stars(640, 260, 16, 240); }, 2200);
    } else if (t.kind === 'tier') { // the first friend of its kind comes in, in the light of its rarity
      var o = who(small(form(t.who[0])), 640, 670, 360); e.classList.add('tier-' + t.id.slice(4)); el('hm-ring', e); thing(960, 660, 170); come(o, -340); on(function () { cry(form(t.who[0])); anim(o, hop(70), 760); stars(640, 470, 16, 260); }, 800); on(function () { G.sfx('win'); anim(o, wobble(8), 800); }, 1700);
    } else if (t.kind === 'class') { // the plant grows from the first sprout to what he has now, and the subjects he has passed shine under it
      var last = null; for (var k = 0; k <= t.klass; k++) (function (k) { on(function () { if (last) last.remove(); var a = art('tro-class' + k), w = 300 * a[0] / 230, h = 300 * a[1] / 230; last = el('hm-who', e); last.style.cssText = 'left:' + (640 - w / 2) + 'px;top:' + (560 - h) + 'px;width:' + w + 'px;height:' + h + 'px;transform-origin:50% 100%'; pic(DIR + 'tro-class' + k + '.webp', 'hm-full', last); anim(last, [{ transform: 'scale(.7,.5)' }, { transform: 'scale(.95,1.12)', offset: .6 }, { transform: 'none' }], 420); pluck(60 + k * 4); stars(640, 400, 6, 170, 'b-leaf'); }, k * 460); })(k);
      var row = el('hm-topics', e); t.topics.forEach(function (id) { var s = el('hm-topic pow-' + id, row); s.innerHTML = G.powers[id].icon + '<b class="num">' + t.klass + '.</b>'; }); anim(row, [{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 300 + (t.klass + 1) * 460, fill: 'backwards' });
      var pal = who(small(me), 300, 690, 230); come(pal, -260, 200); on(function () { G.sfx('win'); anim(pal, hop(60), 720); stars(640, 380, 16, 260); }, 400 + (t.klass + 1) * 460);
    } else { // the small game's own trophy, or a thing of the chest, in the middle, and his three GroMonsters dance round it
      thing(640, 580, t.kind === 'thing' || t.kind === 'story' ? Math.min(280, 300 * t.w / t.h) : 250); (team.length ? team : [G.profile.starter]).forEach(function (id, i, a) { var o = who(small(form(id)), [350, 930, 640][i], i === 2 ? 760 : 690, i === 2 ? 170 : 220, i === 1); come(o, i === 1 ? 260 : -260, 150 + i * 160); [0, 1, 2].forEach(function (k) { on(function () { anim(o, k === 1 ? wobble(12) : hop(48), 560); pluck(60 + (i + k * 2) * 2); }, 950 + k * 620 + i * 130); }); }); on(function () { G.sfx('win'); stars(640, 430, 16, 260); }, 1000);
    }
    function end() { if (!S || S.scene !== c) return; c.timers.forEach(clearTimeout); S.scene = null; var a = anim(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' }); function off() { e.remove(); } if (a) a.onfinish = off; else off(); }
  }

  /* ---------- the friends who live here: at most five at a time, they come and go ---------- */
  var SPOT = [[420, 690], [585, 748], [760, 700], [905, 752], [330, 752]];
  function mate(id, at, from) {
    var b = G.el('button', 'hm-mate'); b.type = 'button'; b.dataset.act = 'home-friend-' + id; b.dataset.sfx = 'none'; el('hm-foot', b); var i = pic(small(form(id)), '', b), m = { id: id, el: b, img: i, x: at[0], y: at[1], at: at };
    i.onerror = function () { i.onerror = null; i.src = G.creatureImg(form(id)); };
    G.tap(b, function () { if (S.scene) return; m.nap = false; anim(i, hop(54), 700); cry(form(id)); stars(m.x, m.y - 130, 5, 80, 'b-heart'); }, 'none');
    S.floor.appendChild(b); put(m); S.mates.push(m); if (from != null) walk(m, from, at[1], at[0], at[1]); return m;
  }
  function sizeAt(y) { return .8 + (y - 680) / 300; }
  function put(m) { m.el.style.transform = 'translate3d(' + m.x + 'px,' + m.y + 'px,0) scale(' + sizeAt(m.y).toFixed(3) + ')'; m.el.style.zIndex = Math.round(m.y); }
  function walk(m, x0, y0, x1, y1, done) {
    var d = Math.abs(x1 - x0) + Math.abs(y1 - y0), ms = Math.max(500, d * 4.4), n = Math.max(2, Math.round(ms / 330)), f = []; m.busy = true; m.x = x1; m.y = y1; put(m); m.face = x1 < x0 ? -1 : 1;
    var a = anim(m.el, [{ transform: 'translate3d(' + x0 + 'px,' + y0 + 'px,0) scale(' + sizeAt(y0) + ')' }, { transform: 'translate3d(' + x1 + 'px,' + y1 + 'px,0) scale(' + sizeAt(y1) + ')' }], { duration: ms, easing: 'linear' });
    for (var i = 0; i <= n * 2; i++) f.push({ transform: 'scaleX(' + m.face + ') translateY(' + (i % 2 ? -20 : 0) + 'px) rotate(' + (i % 4 === 1 ? 5 : i % 4 === 3 ? -5 : 0) + 'deg)' }); anim(m.img, f, { duration: ms, easing: 'linear' }); m.img.style.transform = 'scaleX(' + m.face + ')';
    var v = S; function off() { if (S !== v) return; m.busy = false; if (done) done(); } if (a) a.onfinish = off; else off();   // he may have left the tent while this one was still on its way out
  }
  function lively() { // one at a time does a small thing; the rest is calm
    later(function () {
      if (!S.scene && !document.hidden && !G.isStill()) {
        S.beat++; var free = S.mates.filter(function (m) { return !m.busy; }), m = free[Math.floor(Math.random() * free.length)];
        if (m) {
          var f = m.face || 1, flip = 'scaleX(' + f + ') ', do1 = S.beat % 5;
          if (S.beat % 7 === 0 && S.rest.length) { // one goes out and another comes in
            var next = S.rest.shift(), at = m.at, right = m.x > 640; S.rest.push(m.id); walk(m, m.x, m.y, right ? 1400 : -120, m.y, function () { m.el.remove(); S.mates.splice(S.mates.indexOf(m), 1); mate(next, at, right ? 1400 : -120); });
          } else if (do1 === 1) { var q = [m.at[0] + (Math.random() - .5) * 90, m.at[1] + (Math.random() - .5) * 30]; walk(m, m.x, m.y, q[0], q[1]); }
          else if (do1 === 3) anim(m.img, [0, 9, -8, 6, -3, 0].map(function (v) { return { transform: flip + 'rotate(' + v + 'deg)' }; }), 1100);
          else anim(m.img, [{ transform: flip }, { transform: flip + 'translateY(-26px) scale(.96,1.05)' }, { transform: flip + 'scale(1.08,.9)' }, { transform: flip }], 700);
        }
      }
      lively();
    }, 1500);
  }

  G.screens.home = {
    enter: function (root) {
      if (!G.profile) { G.go('title'); return; }
      if (!G.campRoom()) { G.go('camp'); return; }
      S = { root: root, timers: [], mates: [], rest: [], beat: 0 }; root.classList.add('hm'); pic(DIR + 'room.webp', 'hm-room', root);
      // first of all the way out: whatever goes wrong after this, he can leave
      var back = G.el('button', 'btn btn-round hm-back', '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H6M12 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'); back.type = 'button'; back.dataset.act = 'home-back'; back.setAttribute('aria-label', G.t('map.camp')); G.tap(back, function () { G.go('camp'); }); root.appendChild(back);
      [150, 1130].forEach(function (x, i) { var h = pic('assets/camp3d/halo.webp', 'hm-lamp', root); h.style.left = x - 200 + 'px'; h.style.animationDelay = -i * 1.7 + 's'; }); el('hm-warm', root);
      S.shelf = el('hm-shelf', root); S.floor = el('hm-floor', root); S.air = el('hm-air', root); shelf();
      var bk = G.el('button', 'hm-book'); bk.type = 'button'; bk.dataset.act = 'go-dex'; bk.setAttribute('aria-label', 'Gromodex'); pic(DIR + 'dexbook.webp', 'hm-full', bk); S.floor.appendChild(bk); G.tap(bk, function () { if (S.scene || S.left) return; S.left = true; anim(bk, squash, 300); later(function () { G.go('dex'); }, 240); }, 'open');
      var ids = mates(), n = ids.length, from = n ? visit++ * 5 % n : 0; ids = ids.slice(from).concat(ids.slice(0, from)); ids.slice(0, 5).forEach(function (id, i) { mate(id, SPOT[i]); }); S.rest = ids.slice(5); lively();
      G.music('camp');
    },
    exit: function () { if (!S) return; S.timers.forEach(clearTimeout); if (S.scene) S.scene.timers.forEach(clearTimeout); S = null; },
    trophies: trophies, prizes: prizes, unseen: unseen,
    _state: function () { return S && { won: S.all.filter(function (t) { return t.part >= 1; }).map(function (t) { return t.id; }), all: S.all.map(function (t) { return [t.id, +t.part.toFixed(2)]; }), scene: !!S.scene, mates: S.mates.map(function (m) { return m.id; }), rest: S.rest.length }; }
  };
})();
