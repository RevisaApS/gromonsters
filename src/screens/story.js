/* The Story Book (slice 17; Steve, 2026-12-31). A tap on the book by the fire opens it: a shelf with the stories, a story page by page with
   a choice that shows the child has understood, and the prize at the end, which hangs in the trophy tent (screens/home.js).
   Text and pictures: data/stories.js. How it was drawn: design/story-book/ (mockup.html, plan.md).

   The child reads. The book never reads a page, a choice or a help aloud, and nothing is said by itself (Steve, 2027-01-01: children pick that
   instead of practising). A tap on any single word says that word, also in the choices and in the help. The first time, a hand shows it once
   without a sound (p.tips.bookword). A choice is made on its picture or its ring; its words are only heard.
   The device voice is never used here. Whatever the child taps cuts what is being said.

   The save, only added to: p.story = { done: { <story id>: day }, cup: 1 }. Reading gives no points and says nothing to the brain. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, ART = 'assets/story/', T = G.StoryText, S = null, K = null;
  var gifts = [];                       // prizes won since the child was last by the fire: they fly into the tent there (screens/camp3d.js)
  G.i18n.add({
    da: { 'fbk.at.story': 'Historiebogen', 'sb.back': 'Tilbage til lejren', 'sb.shelf': 'Til hylden','sb.next': 'Næste side', 'sb.end': 'Færdig', 'sb.prev': 'Forrige side', 'sb.more': 'Flere historier' },
    en: { 'fbk.at.story': 'The Story Book', 'sb.back': 'Back to camp', 'sb.shelf': 'To the shelf','sb.next': 'Next page', 'sb.end': 'Done', 'sb.prev': 'The page before', 'sb.more': 'More stories' }
  });

  /* ---------- what is won ---------- */
  function record(p) { var r = p && p.story; return r && typeof r === 'object' && !Array.isArray(r) ? r : {}; }
  function read_(p) { var d = record(p).done; return d && typeof d === 'object' && !Array.isArray(d) ? d : {}; }
  function done(p) { var d = read_(p); return G.STORIES.filter(function (s) { return d[s.id]; }); }
  function need() { return Math.min(3, G.STORIES.length); }      // the trophy asks for three stories, or for all while there are fewer
  function cup(p) { return !!record(p).cup || done(p).length >= need(); }
  function finish(s) {
    var p = G.profile, d; if (read_(p)[s.id]) return false;
    if (record(p) !== p.story) p.story = {};
    d = p.story.done = read_(p); d[s.id] = G.today(); if (done(p).length >= need()) p.story.cup = 1;   // once won it stays won, also when more stories come
    G.save(); gifts.push({ slot: G.slot, story: s }); return true;
  }
  G.StoryBook = {
    rest: function () { return !!S && !S.turning && performance.now() >= S.openAt && S.view !== 'story' && S.view; },   // for the play timer: the shelf or the prize, never a page
    done: done, need: need, cup: cup, part: function (p) { return cup(p) ? 1 : done(p).length / need(); },
    gifts: function () { return gifts.splice(0).filter(function (g) { return g.slot === G.slot; }).map(function (g) { return g.story; }); }
  };

  /* ---------- small drawings: buttons and the golden seal ---------- */
  var STAR = 'M12 1.6l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.7l-6.4 3.5 1.4-7.1-5.3-5 7.2-.9z', PAGES = 'M12 6.5C9.500 4.700 6 4.300 2.800 4.800v13.700c3.200-.5 6.700-.1 9.200 1.700 2.500-1.800 6-2.200 9.200-1.700V4.800C18 4.300 14.500 4.700 12 6.500z';
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' +
    '<linearGradient id="sbStar" x1="0" y1="0" x2=".3" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".45" stop-color="#ffcb35"/><stop offset="1" stop-color="#ef9406"/></linearGradient>' +
    '<radialGradient id="sbCoin" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="#fff8c9"/><stop offset=".4" stop-color="#ffd24a"/><stop offset=".78" stop-color="#eb9a10"/><stop offset="1" stop-color="#a85f04"/></radialGradient>' +
    '<radialGradient id="sbCoin2" cx=".6" cy=".75" r=".8"><stop offset="0" stop-color="#ffd860"/><stop offset="1" stop-color="#cf7f08"/></radialGradient>' +
    '<radialGradient id="sbRay" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="50"><stop offset=".3" stop-color="#ffd257" stop-opacity=".85"/><stop offset="1" stop-color="#ffd257" stop-opacity="0"/></radialGradient></defs></svg>';
  function svg(box, attrs) { return '<svg viewBox="0 0 ' + (box || '24 24') + '" aria-hidden="true" ' + (attrs || '') + '>'; }
  function line(d, w) { return svg() + '<g fill="none" stroke="currentColor" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' + d + '</g></svg>'; }
  var I = {
    left: line('<path d="M20 12H5M11 5.500L4.500 12l6.500 6.500"/>', 3.4), right: line('<path d="M4 12h15M13 5.500l6.500 6.500-6.500 6.500"/>', 3.4),
    shelf: line('<path d="' + PAGES + 'M12 6.500v13.700"/>', 2.4), camp: line('<path d="M12 4L3 20h18zM12 4l1.500-2M12 4l-1.500-2M12 11l-4 9M12 11l4 9"/>', 2.4),
    cloud: line('<path d="M7 18.500a4.300 4.300 0 01-.4-8.600A5.600 5.600 0 0117.300 9a4.800 4.800 0 01.2 9.500zM4 3l16 18"/>', 2.2),
    speak: svg() + '<path d="M3 9.200v5.600c0 .5.400.9.900.9H7l4.600 4c.6.5 1.400.1 1.400-.7V5c0-.8-.8-1.200-1.400-.7L7 8.300H3.900c-.5 0-.9.4-.9.900z" fill="currentColor"/><path d="M16 8.700c1.700 1.900 1.700 4.700 0 6.600M18.700 5.800c3.300 3.500 3.300 8.900 0 12.400" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/></svg>',
    star: svg() + '<path d="' + STAR + '" fill="url(#sbStar)" stroke="#a96503" stroke-width="1.300" stroke-linejoin="round"/><path d="M12 4.300l2 4.500-6.800 1.100 4-.9z" fill="#fff" opacity=".6"/></svg>',
    hole: svg() + '<path d="' + STAR + '" fill="rgba(150,100,40,.16)" stroke="#b98f55" stroke-width="1.500" stroke-linejoin="round" stroke-dasharray="2.200 1.800"/></svg>',
    spark: svg() + '<path d="M12 0c1 7.500 4.500 11 12 12-7.500 1-11 4.500-12 12-1-7.500-4.500-11-12-12C7.500 11 11 7.500 12 0z" fill="#fff3b0"/><path d="M12 5c.6 4.500 2.500 6.400 7 7-4.500.6-6.400 2.500-7 7-.6-4.500-2.500-6.400-7-7 4.500-.6 6.400-2.500 7-7z" fill="#ffc93c"/></svg>',
    check: svg('40 40') + '<circle cx="20" cy="20" r="18.500" fill="url(#sbCoin)" stroke="#8f5204" stroke-width="2"/><path d="M11.500 20.800l6 6 11.500-13" fill="none" stroke="#5c3202" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };
  function seal() {
    var d = '', i, a, r; for (i = 0; i < 48; i++) { a = i / 48 * Math.PI * 2; r = i % 2 ? 44.5 : 48.5; d += (i ? 'L' : 'M') + (50 + Math.cos(a) * r).toFixed(1) + ' ' + (50 + Math.sin(a) * r).toFixed(1); }
    return svg('100 100', 'class="seal"') + '<path d="' + d + 'z" fill="url(#sbCoin)" stroke="#8f5204" stroke-width="1.600" stroke-linejoin="round"/><circle cx="50" cy="50" r="36.500" fill="url(#sbCoin2)" stroke="#a86406" stroke-width="1.500"/><circle cx="50" cy="50" r="33.500" fill="none" stroke="#ffeaa0" stroke-width="1.200" opacity=".8"/><g transform="translate(20.500 19) scale(2.460)"><path d="' + STAR + '" fill="#8f5204" opacity=".5" transform="translate(0 .9)"/><path d="' + STAR + '" fill="url(#sbStar)" stroke="#a35f04" stroke-width=".7" stroke-linejoin="round"/><path d="M12 4l2.100 4.700-7 1.200 4.200-1z" fill="#fff" opacity=".75"/></g></svg>';
  }
  function rays() { var d = '', i; for (i = 0; i < 14; i++) d += '<path d="M50 50L46.500 0h7z" transform="rotate(' + (i * 360 / 14).toFixed(2) + ' 50 50)"/>'; return svg('100 100', 'class="rays"') + '<g fill="url(#sbRay)">' + d + '</g></svg>'; }

  /* ---------- helpers ---------- */
  function $(s, r) { return (r || S.root).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || S.root).querySelectorAll(s)); }
  function later(f, ms) { var v = S; S.timers.push(setTimeout(function () { if (S === v) f(); }, G.fast ? 0 : ms)); }
  function clear() { S.timers.forEach(clearTimeout); S.timers = []; }
  function calm() { return G.fast || G.isStill(); }
  function anim(e, f, o) { try { return e.animate(f, o); } catch (x) { return null; } }
  function after(a, f) { if (a) a.onfinish = f; else f(); }
  function pluck(m) { try { G.audio.pluck(m); } catch (e) { /* no sound */ } }
  function chord(l, gap) { l.forEach(function (m, i) { later(function () { pluck(m); }, i * gap); }); }
  function again(e, c) { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); }
  function page() { return S.st.pages[S.page]; }
  function key() { return S.st.id + '-' + S.page; }
  function rnd(seed) { return function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }

  /* ---------- a picture: the camera moves over it, then light, then what floats in the air ---------- */
  function art(n, cls) { return '<img class="' + cls + '" alt="" decoding="sync" draggable="false" src="' + ART + n + '.webp">'; }
  function glow(c, q, d) { return '<i class="glow ' + c + '" style="left:calc(' + q[0] + '% - ' + d / 2 + 'px);top:calc(' + q[1] + '% - ' + d / 2 + 'px);width:' + d + 'px;height:' + d + 'px"></i>'; }
  function bits(cls, n, seed, f) { var r = rnd(seed), s = '', i, t; for (i = 0; i < n; i++) { t = f.t + r() * f.t; s += '<i class="' + cls + '" style="' + f.at(r) + ';--dx:' + (r() * f.dx - f.dx * .4).toFixed(0) + 'px;--t:' + t.toFixed(1) + 's;--d:' + (-r() * t).toFixed(1) + 's"></i>'; } return s; }
  function picture(p, glad, seed) {
    var air = p.fire ? glow('', p.fire, 420) + bits('ember', 12, seed + 14, { t: 3, dx: 130, at: function (r) { return 'left:' + (p.fire[0] * 4.9 - 26 + r() * 52).toFixed(0) + 'px;top:' + (p.fire[1] * 5.2 - 20 + r() * 20).toFixed(0) + 'px'; } })
      : glow('sun', p.sun, 460) + '<i class="beam" style="left:' + p.sun[0] + '%;top:' + p.sun[1] + '%"></i>' + bits('mote', 11, seed * 91 + 3, { t: 7, dx: 70, at: function (r) { var w = (8 + r() * 11).toFixed(1); return 'left:' + (r() * 96).toFixed(1) + '%;top:' + (14 + r() * 84).toFixed(1) + '%;width:' + w + 'px;height:' + w + 'px'; } });
    if (p.fall) air += bits('fall', p.fall, seed * 77 + 5, { t: 7, dx: 150, at: function (r) { return 'left:' + (r() * 470 - 10).toFixed(0) + 'px;scale:' + (.6 + r() * .6).toFixed(2); } });
    return '<div class="shotbox film' + (glad ? ' found' : '') + '" data-do="touch"><div class="win0"><div class="poke"><div class="kb" style="--a:' + p.cam[0] + ';--b:' + p.cam[1] + '">' + art(p.art, 'shot') + (p.then ? art(p.then, 'shot then') : '') + '</div></div>' +
      (p.gem ? glow(p.gem[3] || '', p.gem, p.gem[2]) : '') + air + (p.ask ? '<i class="bloom" style="left:' + (p.found || [50, 56])[0] + '%;top:' + (p.found || [50, 56])[1] + '%"></i>' : '') + '<span class="vig"></span></div></div>';
  }
  function charm(p, h) { return '<span class="ch" style="height:' + h + 'px;width:' + Math.round(h * p.size[0] / p.size[1]) + 'px">' + art(p.art, '') + '</span>'; }
  function wordsOf(l) { return l.split(' ').map(function (w) { return '<button type="button" class="w" data-do="word" data-act="story-word" data-sfx="none" tabindex="-1">' + w + '</button>'; }).join(' '); }   // each word is its own button
  function btn(cls, act, label, inner, more) { return '<button type="button" class="' + cls + '" data-do="' + act + '" data-act="story-' + act + '" data-sfx="none" aria-label="' + label + '"' + (more || '') + '>' + inner + '</button>'; }

  /* ---------- the spreads of the book: [left page, right page] ---------- */
  var V = {
    shelf: function () {
      var won = read_(G.profile), first = G.STORIES.filter(function (s) { return !won[s.id] && !S.off[s.id]; })[0], half = Math.ceil(G.STORIES.length / 2);
      var c = G.STORIES.map(function (s) {
        var got = won[s.id], off = S.off[s.id];
        return btn('card' + (s === first ? ' play' : '') + (off ? ' off' : '') + (S.fresh === s.id ? ' fresh' : ''), 'story', s.title, '<span class="shotbox">' + art(s.cover, 'cov') + '<span class="vig"></span></span>' + (off ? '<span class="cloud">' + I.cloud + '</span>' : '') +
          '<span class="tx"><b>' + s.title + '</b><span class="row"><span class="stars">' + new Array(s.lv + 1).join(I.star) + '</span></span></span>' + (got ? seal() : ''), ' data-id="' + s.id + '"');
      });
      return ['<div class="shelf">' + c.slice(0, half).join('') + '</div>', '<div class="shelf">' + c.slice(half).join('') + '</div>'];
    },
    story: function () {
      var st = S.st, p = page(), n = st.pages.length, glad = !!S.right[key()], wrong = S.wrong[key()] || [], end = S.page === n - 1;
      var dots = st.pages.map(function (_, i) { return '<i class="' + (i === S.page ? 'now' : i < S.page ? 'was' : '') + '"></i>'; }).join('');
      var text = p.t.map(function (l) { return '<p>' + wordsOf(l) + '</p>'; }).join('');
      var ask = !p.ask ? '' : '<div class="choices">' + p.ask.map(function (c, i) {
        var no = wrong.indexOf(i) >= 0;
        return '<div class="choice' + (glad ? c[2] === 1 ? ' yes' : ' rest' : no ? ' no' : '') + '">' + btn('pick', 'choice', c[0], '<span class="tok ' + c[1] + '">' + art('prop-' + c[1], '') + '</span><span class="ring"></span>', ' data-i="' + i + '"' + (glad || no ? ' disabled' : '')) +
          '<span class="ws"><span>' + wordsOf(c[0]) + '</span></span><span class="ok">' + I.check + '</span></div>'; }).join('') + '</div>';
      return [picture(p, glad, G.STORIES.indexOf(st) * 10 + S.page + 1) + '<div class="foot">' + (S.page ? btn('round prev', 'prev', G.t('sb.prev'), I.left) : '') + '<span class="dots">' + dots + '</span></div>',
        '<div class="lv' + st.lv + (p.ask ? ' ask' : '') + '"><div class="text">' + text + '</div>' + ask + '<div class="foot"><div class="say"></div>' +
          btn('round gold next ' + (p.ask ? glad ? 'ready' : 'wait' : ''), 'next', G.t(end ? 'sb.end' : 'sb.next'), end ? I.star : I.right) + '</div></div>'];
    },
    reward: function () {
      var st = S.st, n = done(G.profile).length, m = need(), f = '', i; for (i = 0; i < m; i++) f += i < n ? '<span class="' + (S.fresh && i === n - 1 ? 'in' : '') + '">' + I.star + '</span>' : I.hole;
      return [picture(st.party, false, 5),
        '<div class="prize"><div class="medal">' + rays() + seal() + '</div><div class="won"><div class="box">' + btn('charm sol' + (st.prize.green ? ' leaf' : ''), 'charm', st.prize.name, '<img class="halo" alt="" src="assets/camp3d/halo.webp">' + charm(st.prize, 250)) + '</div>' +
          '<div class="box">' + art('trophy-book', 'trophy') + '<span class="fills">' + f + '</span></div></div>' +
          '<div class="ways">' + btn('big gold', 'home', G.t('sb.back'), I.camp + '<span>' + G.t('sb.back') + '</span>') + btn('big', 'more', G.t('sb.more'), I.shelf + '<span>' + G.t('sb.more') + '</span>') + '</div></div>'];
    }
  };

  /* ---------- the book itself ----------
     The picture is a little too narrow for two good reading pages. So the plain parchment in the middle of each page is drawn wider, and everything
     with a shape (brass, page edges, spine, ribbon) keeps its own. A turning leaf is cut from this same drawing, so nothing moves when it has landed. */
  var FROM = [0, 210, 500, 820, 1110, 1320], TO = [0, 210, 640, 960, 1390, 1600];
  var EDGE = {
    L: [[98, 30], [200, 31], [340, 28], [430, 26], [500, 26], [560, 27], [600, 30], [630, 34], [645, 38], [659.5, 41], [659.5, 871], [645, 874], [600, 878], [500, 880], [420, 880], [340, 877], [98, 876]],
    R: [[659.5, 41], [675, 37], [690, 34], [720, 30], [760, 27], [820, 26], [900, 27], [1060, 31], [1210, 30], [1223, 32], [1223, 866], [1210, 874], [980, 877], [820, 880], [760, 880], [720, 878], [690, 876], [672, 874], [659.5, 870]]
  };
  function wide(x) { var i = 0; while (x > FROM[i + 1]) i++; return TO[i] + (x - FROM[i]) * (TO[i + 1] - TO[i]) / (FROM[i + 1] - FROM[i]); }
  function drawBook(shell) {
    var im = new Image(), c = shell.getContext('2d');
    // until the picture is there, and when it is not on the tablet: plain parchment, so the text can always be read
    c.fillStyle = '#5a3517'; c.fillRect(40, 8, 1520, 900); c.fillStyle = '#f6e7c4'; c.fillRect(95, 26, 1412, 850);
    im.onload = function () { c.clearRect(0, 0, 1600, 954); for (var i = 0; i < 5; i++) c.drawImage(im, FROM[i], 0, FROM[i + 1] - FROM[i], 904, TO[i], 0, TO[i + 1] - TO[i], 904); c.drawImage(im, 712, 979, 90, 50, 842, 904, 90, 50); };
    im.src = ART + 'book-spread.webp';
  }
  function paper(side) { var e = document.createElement('canvas'), c = e.getContext('2d'); e.className = 'pap'; e.width = 1600; e.height = 954; c.beginPath(); EDGE[side].forEach(function (q) { c.lineTo(wide(q[0]), q[1]); }); c.clip(); c.drawImage(S.shell, 0, 0); return e; }
  function ghost(p, cls) {
    var g = p.cloneNode(true), own = $$('.kb,.beam,.glow', p); g.inert = true; g.setAttribute('aria-hidden', 'true'); g.classList.add(cls);
    $$('.kb,.beam,.glow', g).forEach(function (b, i) { var cs = getComputedStyle(own[i]); b.style.animation = 'none'; b.style.transform = cs.transform; b.style.opacity = cs.opacity; });
    g.querySelectorAll('[data-act]').forEach(function (b) { b.removeAttribute('data-act'); b.removeAttribute('data-do'); });
    g.insertBefore(paper(p === S.L ? 'L' : 'R'), g.firstChild); return g;
  }

  /* ---------- from one spread to the next ---------- */
  function show(view, dir) {   // dir 1: a page forward, -1: back, 0: no turning
    hush(); clear(); var v = S, me = S.run, turn = dir && !calm(), oL, oR, h; S.view = view;
    S.turning = !!dir && !G.fast; if (S.turning && !turn) setTimeout(function () { v.turning = false; }, 350);   // calm mode turns no leaf: the same lock against quick taps
    S.openAt = view === 'reward' && !G.fast ? performance.now() + 1500 : 0;   // a tap too many on the last arrow must not leave the prize before it is seen
    if (turn) { oL = ghost(S.L, 'stay'); oR = ghost(S.R, 'stay'); }
    h = V[view](); S.L.innerHTML = h[0]; S.R.innerHTML = h[1]; bar(); h = $('.w', S.R); if (h) h.tabIndex = 0;
    if (turn) turnLeaf(dir, oL, oR); later(function () { arrive(me); }, turn ? 760 : 120);
    if (view === 'reward') {   // the ways on are seen from the moment they work, not before
      h = $('.ways', S.R); $$('button', h).forEach(function (b) { b.disabled = true; });
      later(function () { S.openAt = 0; h.classList.add('ready'); $$('button', h).forEach(function (b) { b.disabled = false; }); }, 1500);
    }
  }
  function bar() {
    var v = S.view; S.back.classList.toggle('on', v !== 'reward'); S.back.disabled = v === 'reward';
    S.back.innerHTML = v === 'story' ? I.shelf : I.left; S.back.setAttribute('aria-label', G.t(v === 'story' ? 'sb.shelf' : 'sb.back'));
  }
  function turnLeaf(dir, oL, oR) {   // the old page is the front of the leaf, the new one its back; the page under it stays until the leaf lies down
    var v = S, t = document.createElement('div'), front = dir > 0 ? oR : oL, keep = dir > 0 ? oL : oR, back = ghost(dir > 0 ? S.L : S.R, 'back'), extra = [keep], go = { duration: 680, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' };
    var tid; G.sfx('whoosh'); t.className = 'turn'; front.classList.remove('stay'); t.appendChild(front); t.appendChild(back); S.book.insertBefore(keep, S.leaf); S.leaf.appendChild(t);
    [[front, [0, .8]], [back, [.8, 0]]].forEach(function (q) { var h = document.createElement('i'); h.className = 'sheen'; q[0].appendChild(h); anim(h, { opacity: q[1] }, go); });
    [[dir > 0 ? 'r' : 'l', [.85, 0, 0]], [dir > 0 ? 'l' : 'r', [0, 0, .5, 0]]].forEach(function (q) { var h = document.createElement('i'); h.className = 'cast ' + q[0]; S.book.insertBefore(h, S.leaf); extra.push(h); anim(h, { opacity: q[1] }, go); });
    var a = anim(t, [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (dir > 0 ? -180 : 180) + 'deg)' }], go), over = false;
    function off() { if (over) return; over = true; clearTimeout(tid); t.remove(); extra.forEach(function (e) { e.remove(); }); v.turning = false; }
    if (a) { a.onfinish = a.oncancel = off; tid = setTimeout(off, 1500); } else off();   // the timer: a turn that never ends must not shut the book
  }
  function arrive(me) {   // me: nothing has been tapped since the page was turned, else the hand waits for the next page
    if (S.view === 'shelf') { if (S.fresh) later(function () { S.fresh = null; }, 1500); return; }
    if (S.view === 'reward') { later(function () { G.sfx('win'); burstAt($('.medal'), .5, .5, 24, 230); }, 560); later(function () { burst(245, 330, 16, 230, $('.film', S.L)); }, 900); return; }
    if (!page().ask) later(function () { $('.next', S.R).classList.add('ready'); }, 5000);   // the arrow works at once; it calls when he has had time to read
    if (S.run === me && !(G.profile.tips || {}).bookword) lead();
    preload(S.st.pages[S.page + 1] || S.st.party);
  }
  function preload(p) { [p.art, p.then].concat((p.ask || []).map(function (c) { return 'prop-' + c[1]; })).forEach(function (n) { if (n) new Image().src = ART + n + '.webp'; }); }

  /* ---------- light in the air ---------- */
  function burst(x, y, n, r, host) {   // host: the sparks stay inside this picture, away from the text
    if (calm() || (host && $$('.bit', host).length > 70)) return; if (host) host = $('.win0', host) || host;
    for (var i = 0; i < n; i++) (function (i) {
      var e = document.createElement('span'), a = i / n * 6.283 + Math.random() * .5, d = r * (.45 + Math.random() * .65), k = .5 + Math.random() * .9, cx = Math.cos(a) * d, cy = Math.sin(a) * d;
      e.className = 'bit'; e.innerHTML = host || i % 3 ? I.spark : I.star; e.style.left = x + 'px'; e.style.top = y + 'px'; (host || S.air).appendChild(e);
      after(anim(e, [{ transform: 'translate(0,0) scale(.2)', opacity: 1 }, { transform: 'translate(' + cx + 'px,' + (cy - 20) + 'px) scale(' + k + ') rotate(120deg)', opacity: 1, offset: .55 }, { transform: 'translate(' + cx * 1.12 + 'px,' + (cy + 50) + 'px) scale(0) rotate(230deg)', opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.15,.8,.4,1)' }), function () { e.remove(); });
    })(i);
  }
  function burstAt(e, fx, fy, n, r) { var b = e.getBoundingClientRect(), z = S.root.getBoundingClientRect(), k = 1280 / z.width; burst((b.left + b.width * fx - z.left) * k, (b.top + b.height * fy - z.top) * k, n, r); }

  /* ---------- a word ---------- */
  function words() { return $$('.w', S.R).filter(function (w) { return !w.closest('.choice.rest'); }); }
  function oneStop() {   // Tab stops at one word, also when that word was in a help that is gone or in a choice that has turned grey
    var l = words(), at = l.filter(function (w) { return w.tabIndex === 0; })[0] || l[0]; $$('.w', S.R).forEach(function (w) { w.tabIndex = w === at ? 0 : -1; });
  }
  function step(f, ms) { var v = S, me = S.run; S.steps.push(setTimeout(function () { if (S === v && v.run === me) f(); }, G.fast ? 0 : ms)); }   // gone with the next tap
  function unlit() { $$('.w.hot, .choice.lit', S.R).forEach(function (e) { e.classList.remove('hot', 'lit'); }); }
  function bubble(html, cls, ms) { var s = $('.say', S.R); clearTimeout(S.sayT); if (!s) return; s.innerHTML = html ? '<div class="bub ' + (cls || '') + '">' + html + '</div>' : ''; if (ms) S.sayT = setTimeout(function () { s.innerHTML = ''; }, G.fast ? 0 : ms); }
  // stop what is said and the light on it: every tap, every page, and leaving. The help stays: its words can be tapped too
  function hush() {
    S.run++; S.steps.forEach(clearTimeout); S.steps = []; G.voice.stop(); unlit(); var h = $('.tap', S.R); if (h) h.remove(); if (!$('.bub.help', S.R)) bubble('');
  }
  function glow1(w, ms) { w.classList.add('hot'); again(w, 'pop'); if (!$('.bub.help', S.R)) bubble(I.speak + '<span>”' + T.bare(w.textContent) + '”</span>', '', ms); step(unlit, ms); }
  function hearWord(w) { hush(); glow1(w, 1800); G.say(T.word(w.textContent), { cut: true, clip: true }); if (!G.voice.on()) pluck(67); taught(); }
  function taught() { var p = G.profile; if (!p.tips || typeof p.tips !== 'object' || Array.isArray(p.tips)) p.tips = {}; if (!p.tips.bookword) { p.tips.bookword = 1; G.save(); } }
  // the first time in the book: a hand taps a long word, it lights and the loudspeaker shows. Nothing is said. A tap of his own takes the hand away
  function lead() {
    var w = $$('.text .w', S.R).reduce(function (a, b) { return T.bare(b.textContent).length > T.bare(a.textContent).length ? b : a; });
    step(function () {
      var h = document.createElement('div'), x = w.offsetWidth / 2, y = w.offsetHeight * .62, e; for (e = w; e && e !== S.R; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
      h.className = 'tap'; h.style.left = x + 'px'; h.style.top = y + 'px'; h.innerHTML = '<i></i>' + G.TaskUI.hand; S.R.appendChild(h);
      step(function () { h.classList.add('on'); glow1(w, 2300); taught(); }, 900); step(function () { h.remove(); }, 3100);
    }, 700);
  }

  /* ---------- a finger in the picture ---------- */
  function bounce(pic, x, y, k) { var p = $('.poke', pic); if (!p || calm()) return; p.style.transformOrigin = x + 'px ' + y + 'px'; anim(p, [{ transform: 'scale(1)' }, { transform: 'scale(' + k + ')', offset: .3 }, { transform: 'scale(1.004)', offset: .62 }, { transform: 'scale(' + (1 + (k - 1) * .3) + ')', offset: .8 }, { transform: 'scale(1)' }], { duration: 620, easing: 'ease-out' }); }
  function touch(pic, ev) {   // gold where the finger is, and an answer from the one who was touched
    var b = pic.getBoundingClientRect(), fx = (ev.clientX - b.left) / b.width, fy = (ev.clientY - b.top) / b.height, x = fx * pic.offsetWidth, y = fy * pic.offsetHeight, p = S.view === 'reward' ? S.st.party : page(), who = null, k, i, r;
    function inside(q) { return fx * 100 > q[0] && fx * 100 < q[2] && fy * 100 > q[1] && fy * 100 < q[3]; }
    if (p.things && !S.right[key()]) for (i = 0; i < p.things.length; i++) if (inside(p.things[i])) { hush(); $$('.choice', S.R)[i].classList.add('lit'); step(unlit, 1100); pluck(64 + i * 3); bounce(pic, x, y, 1.025); burst(x, y, 10, 70, pic); return; }
    for (k in p.who) if (!who && inside(p.who[k])) who = k;
    bounce(pic, x, y, 1.03); if (who) { try { G.audio.cry(who); } catch (e) { /* no sound */ } } else pluck(60 + (fx * 8 | 0) * 2); if (calm()) return;
    r = document.createElement('i'); r.className = 'ripple'; r.style.left = x + 'px'; r.style.top = y + 'px'; $('.win0', pic).appendChild(r); after(anim(r, [{ transform: 'scale(.15)', opacity: 1 }, { transform: 'scale(1)', opacity: 0 }], { duration: 560, easing: 'ease-out' }), function () { r.remove(); }); burst(x, y, 12, 82, pic);
  }

  /* ---------- the choice ---------- */
  function choose(el) {
    var k = key(), i = +el.dataset.i, c = page().ask[i], box = el.parentNode, pic = $('.film', S.L), n = $('.next', S.R), at;
    if (S.right[k] || box.classList.contains('no')) return; hush();
    if (c[2] !== 1) { (S.wrong[k] = S.wrong[k] || []).push(i); box.classList.add('no'); el.disabled = true; at = S.kbd && $('.pick:not(:disabled)', S.R); if (at) at.focus(); again(box, 'wob'); G.sfx('unpick'); bubble('<span class="ws">' + wordsOf(c[2]) + '</span>', 'help'); oneStop(); return; }   // the help is read, not said
    S.right[k] = true; G.sfx('right'); bubble('<span>' + T.YES + '</span>', '', 2600); G.say(T.YES, { cut: true, clip: true });
    $$('.pick', S.R).forEach(function (b) { b.disabled = true; }); $$('.choice', S.R).forEach(function (x) { x.classList.remove('no', 'wob', 'lit'); x.classList.add(x === box ? 'yes' : 'rest'); }); if (S.kbd) n.focus(); oneStop();
    burstAt(box,.1, .5, 14, 150); at = page().found || [50, 56]; pic.classList.add('found'); again(pic, 'bloomy'); bounce(pic, at[0] * 4.9, at[1] * 5.2, 1.05); burst(at[0] * 4.9, at[1] * 5.2, 18, 190, pic);
    later(function () { burst(at[0] * 4.9, at[1] * 5.2, 20, 250, pic); }, 420); n.classList.remove('wait'); n.classList.add('ready');
  }
  function next() {
    if (S.turning || S.view !== 'story') return; if (page().ask && !S.right[key()]) { again($('.choices', S.R), 'call'); pluck(67); return; }
    if (S.page < S.st.pages.length - 1) { S.page++; show('story', 1); return; }
    S.fresh = finish(S.st) ? S.st.id : null; show('reward', 1);
  }
  function prev() { if (S.turning || S.view !== 'story' || !S.page) return; S.page--; show('story', -1); }
  function late() { if (!G.timeUp()) return false; G.go('story'); return true; }   // the time is up: no new story, and the way to the shelf leads to the page that says so (timeup.js)
  function open_(id) {
    var st = G.STORIES.filter(function (s) { return s.id === id; })[0]; if (!st || S.turning) return; if (late()) return; if (S.checking) { S.wish = id; return; }   // opened as soon as it is known to be here
    if (S.off[id]) { if (!calm()) anim($('.card[data-id="' + id + '"]'), [{ transform: 'none' }, { transform: 'rotate(-.8deg)' }, { transform: 'rotate(.7deg)' }, { transform: 'none' }], 420); G.sfx('unpick'); return; }
    G.sfx('pick'); S.st = st; S.page = 0; S.right = {}; S.wrong = {}; show('story', 1);
  }
  function camp() { if (S.turning || S.left) return; S.left = true; G.go('camp'); }
  var DO = {
    story: function (e) { open_(e.dataset.id); }, word: hearWord, choice: choose, touch: touch, next: next, prev: prev,
    back: function () { if (S.turning) return; if (S.view !== 'story') camp(); else if (!late()) show('shelf', -1); },
    charm: function (e) { pluck(64); later(function () { pluck(71); }, 120); again(e, 'ring'); burstAt(e, .5, .6, 8, 90); }, more: function () { if (!S.turning && !late()) show('shelf', -1); }, home: camp
  };
  function click(ev) {
    var e = ev.target.closest('[data-do]'), best = null, bd, k, box; if (!S || S.turning || performance.now() < S.openAt || e && !S.root.contains(e)) return;   // nor the page under a turning leaf
    if (e) { DO[e.dataset.do](e, ev); return; } box = ev.target.closest('.text, .ws, .bub.help'); if (S.view !== 'story' || !box) return;
    k = 1280 / S.root.getBoundingClientRect().width; bd = box.closest('.choice') ? 999 : 28;   // beside a word: the nearest one in the same text. Between the picture and the ring of a choice there is always one: a tap there never chooses
    $$('.w', box).forEach(function (w) { var r = w.getBoundingClientRect(), dx = Math.max(r.left - ev.clientX, 0, ev.clientX - r.right), dy = Math.max(r.top - ev.clientY, 0, ev.clientY - r.bottom), d = Math.sqrt(dx * dx + dy * dy) * k; if (d < bd) { bd = d; best = w; } });
    if (best) hearWord(best);
  }
  // the keyboard of a school laptop: arrows turn the page, up and down go from word to word and say it, Escape goes back
  function keys(ev) {
    var k = ev.key, w, i, n; if (!S || ev.metaKey || ev.ctrlKey || ev.altKey || ev.target.closest && ev.target.closest('input, textarea') || document.querySelector('.fbk-card')) return;
    if (k === 'Tab') { S.kbd = true; S.root.classList.add('kbd'); return; }
    if (S.turning || performance.now() < S.openAt) return;
    if (k === 'Escape') { if (S.view === 'reward') DO.more(); else DO.back(); return; } if (S.view !== 'story') return;
    if (k === 'ArrowRight' || k === 'ArrowLeft') { ev.preventDefault(); if (!ev.repeat) (k === 'ArrowRight' ? next : prev)(); }
    else if (k === 'ArrowDown' || k === 'ArrowUp') { ev.preventDefault(); S.kbd = true; S.root.classList.add('kbd'); w = words(); i = w.indexOf(document.activeElement); n = w[Math.max(0, Math.min(w.length - 1, i < 0 ? 0 : i + (k === 'ArrowDown' ? 1 : -1)))]; w.forEach(function (x) { x.tabIndex = -1; }); n.tabIndex = 0; n.focus(); hearWord(n); }
    else if (k === ' ' && !(S.kbd && document.activeElement && document.activeElement.tagName === 'BUTTON')) { ev.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  }
  function finger() { if (S) { S.kbd = false; S.root.classList.remove('kbd'); } }

  /* ---------- without a network: a story that is not on the tablet is grey, and does not open half empty ---------- */
  function onTablet(s) {
    if (navigator.onLine !== false || !window.caches) return Promise.resolve(true);
    var url = T.pictures(s).concat('trophy-book').map(function (n) { return ART + n + '.webp'; });
    return (G.settings.voice ? fetch('assets/voice/da/index.json').then(function (r) { return r.json(); }) : Promise.resolve(null)).then(function (ix) {
      if (ix) T.words(s.id).concat(T.YES).forEach(function (l) { G.voice.split(l).forEach(function (x) { if (ix[x]) url.push('assets/voice/da/' + ix[x]); }); });
      return Promise.all(url.map(function (u) { return caches.match(u).then(function (hit) { return !!hit; }); }));
    }).then(function (l) { return l.every(Boolean); }).catch(function () { return false; });
  }

  G.screens.story = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      root.classList.add('sb', 'open'); root.innerHTML = DEFS + '<img class="night" alt="" src="assets/bg/screens/camp-fire.webp"><div class="dim"></div><div class="aura"><i></i></div><div class="book"><canvas class="shell" width="1600" height="954" aria-hidden="true"></canvas><div class="pg L"></div><div class="pg R"></div><div class="leaf"></div></div>' +
        btn('round top back', 'back', '', '') +'<div class="air"></div>';
      S = { root: root, timers: [], steps: [], run: 0, view: '', st: null, page: 0, right: {}, wrong: {}, off: {}, fresh: null, turning: false };
      S.book = $('.book'); S.shell = $('.shell'); S.L = $('.pg.L'); S.R = $('.pg.R'); S.leaf = $('.leaf'); S.air = $('.air'); S.back = $('.back');
      document.getElementById('stage').classList.add('in-story'); root.addEventListener('click', click); root.addEventListener('pointerdown', finger, true); window.addEventListener('keydown', K = keys);
      drawBook(S.shell); G.sfx('open'); G.music('camp');
      if (!calm()) anim(S.book, [{ transform: 'translate(0,20px) scale(.13) rotate(-7deg)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.22,1.1,.36,1)' });
      show('shelf', 0); var v = S;
      S.checking = navigator.onLine === false;   // no cover opens before it is known what is here
      Promise.all(G.STORIES.map(onTablet)).then(function (l) { if (S !== v) return; S.checking = false; l.forEach(function (yes, i) { if (!yes) S.off[G.STORIES[i].id] = true; }); if (l.indexOf(false) >= 0 && S.view === 'shelf') show('shelf', 0); if (S.wish && S.view === 'shelf') open_(S.wish); });
      if (params && params.story) {   // straight into a story (try.js, tests)
        S.st = G.STORIES.filter(function (s) { return s.id === params.story; })[0] || G.STORIES[0]; S.page = Math.max(0, Math.min(S.st.pages.length, params.page || 1) - 1); show('story', 0);
      }
    },
    exit: function () { window.removeEventListener('keydown', K); document.getElementById('stage').classList.remove('in-story'); if (!S) return; hush(); clear(); S = null; },
    _state: function () { return S && { view: S.view, story: S.st && S.st.id, page: S.page + 1, pages: S.st && S.st.pages.length, turning: S.turning, off: Object.keys(S.off), right: !!(S.st && S.right[key()]), hot: $$('.w.hot', S.R).map(function (w) { return w.textContent; }).join(), hand: !!$('.tap', S.R) }; }
  };
})();
