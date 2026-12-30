/* "Skriv navnet": a friend's sign has lost its letters. The child hears the name and puts them back. Listening for the sounds in a
   word and spelling it, with words he cares about. Class 0 misses one or two letters, class 1 most of a short name, and from
   class 2 the whole name with letters that do not belong. A wrong letter only shakes; after two the right one glows.
   The friend sleeps as a shadow, and each right letter fills it with colour from the feet up. Written: it wakes, happy, with its cry.
   Five in a row, then the friends hop. No power. Opened from the Gromodex. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, kept = {}, last = [];
  G.i18n.add({ da: { 'navn.head': 'Skriv navnet.' }, en: { 'navn.head': 'Write the name.' } });
  // three steps for each class. gaps: how many letters are gone (0: all), max: the longest name, extra: letters that do not belong
  var LADDER = [
    [{ gaps: 1, max: 7, extra: 2 }, { gaps: 2, max: 7, extra: 1 }, { gaps: 3, max: 7, extra: 1 }],
    [{ gaps: 2, max: 7, extra: 2 }, { gaps: 3, max: 7, extra: 2 }, { gaps: 0, max: 6, extra: 0 }],
    [{ gaps: 0, max: 6, extra: 0 }, { gaps: 0, max: 7, extra: 1 }, { gaps: 0, max: 9, extra: 2 }],
    [{ gaps: 0, max: 7, extra: 2 }, { gaps: 0, max: 9, extra: 2 }, { gaps: 0, max: 9, extra: 3 }]
  ];
  // the letters that do not belong. They must sound clearly different from the one that is gone: a vowel for a vowel, a
  // consonant for a consonant. Only the first letter of a name, in class 3, gets one that is close (b and p, d and t).
  var VOWELS = 'aeiouyæøå', OTHER = { a: 'iu', e: 'ou', i: 'ao', o: 'ie', u: 'ae', y: 'ao', 'æ': 'ou', 'ø': 'ai', 'å': 'ie' };
  var NEAR = { b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', m: 'n', n: 'm', v: 'f', f: 'v', l: 'r', r: 'l' };
  // letters a Danish ear cannot tell apart in a made-up name: with one of them in the name, the other never lies in the tray
  var SAME = { z: 's', s: 'z', c: 'ks', k: 'cqg', q: 'k', 'æ': 'e', 'å': 'o', x: 'sk', w: 'v', b: 'p', p: 'b', d: 't', t: 'd', g: 'k' };
  function rnd(n) { return Math.floor(Math.random() * n); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function nameOf(id) { return G.creatures[G.formId(G.profile, id)].name; }
  function pool() { return G.DEX_ORDER.filter(function (id) { return (G.isCaught(id) || id === G.profile.starter) && /^[A-Za-zÆØÅæøå]{3,9}$/.test(nameOf(id)); }); }
  function make(name, st, near) {
    var all = name.split(''), n = all.length, k = st.gaps ? Math.min(st.gaps, n - 1) : n, at = mix(all.map(function (c, i) { return i; }));
    if (st.gaps === 1) at = at.indexOf(0) >= 0 && Math.random() < 0.6 ? [0] : at; // the first sound is the easiest to hear
    at = at.slice(0, k).sort(function (a, b) { return a - b; });
    var have = name.toLowerCase(), tiles = at.map(function (i) { return have[i]; }), more = [], close = near && at[0] === 0 ? NEAR[have[0]] : null;
    function add(c, free) {
      if (more.length >= st.extra || have.indexOf(c) >= 0 || more.indexOf(c) >= 0) return;
      if (!free && have.split('').some(function (h) { return (SAME[h] || '').indexOf(c) >= 0; })) return;
      more.push(c);
    }
    if (close) add(close, true);
    mix(at).forEach(function (i) { if (more.length < st.extra) (VOWELS.indexOf(have[i]) >= 0 ? mix((OTHER[have[i]] || '').split('')) : mix('smlfrbkt'.split(''))).slice(0, st.gaps === 1 ? 8 : 1).forEach(function (c) { add(c); }); });
    mix('smlfrbktndgvhj'.split('')).concat('aiou'.split('')).forEach(function (c) { add(c); });
    return { all: all, at: at, tiles: mix(tiles.concat(more)) };
  }
  G.navn = { make: make, ladder: LADDER, ready: function () { return pool().length > 2; } };

  (G.smallGames = G.smallGames || []).push({ id: 'navn', cls: 'gs-open is-second', icon: G.icon('letters'), label: 'navn.head', ready: G.navn.ready });

  // capitals for the two youngest classes, small letters from class 2: all tiles alike, so the shape never tells the place
  function show(c) { return S.grade < 2 ? c.toUpperCase() : c.toLowerCase(); }
  function say() { if (S && S.id) G.say(nameOf(S.id) + '.', { cut: true }); }
  function ask() {
    if (S.done.length >= S.rounds) { last = S.done.slice(); var b = S.back; if (S.log) S.log.end(true); S.box.remove(); G.playEnd(S.root, S.done, function () { G.go('navn', { back: b, again: true }); }); return; }
    if (S.log) S.log.ask();
    var st = LADDER[S.grade][S.step], left = mix(pool().filter(function (id) { return S.done.indexOf(id) < 0; }));
    left.sort(function (a, b) { return (nameOf(a).length > st.max) - (nameOf(b).length > st.max) || (last.indexOf(a) >= 0) - (last.indexOf(b) >= 0); });
    S.id = left[0]; S.slip = 0; S.miss = 0; S.hinted = false; S.pos = 0; S.busy = false;
    var q = S.q = make(nameOf(S.id), st, S.grade > 2), form = G.formId(G.profile, S.id);
    S.pic.className = 'nv-pic ' + G.tierClass(form); S.pic.innerHTML = ''; S.pic.appendChild(G.picture(form, 'nv-wake', true)); S.pic.appendChild(G.picture(form, 'nv-shade', true)); wake(0);
    S.sign.innerHTML = ''; S.sign.classList.remove('is-done'); S.sign.style.setProperty('--n', Math.max(6, q.all.length));
    q.all.forEach(function (c, i) { var gap = q.at.indexOf(i) >= 0, b = G.el('span', 'nv-slot' + (gap ? ' is-gap' : '')); b.textContent = gap ? '' : show(c); S.sign.appendChild(b); });
    S.tray.innerHTML = ''; S.tray.classList.toggle('is-many', q.tiles.length > 10);
    q.tiles.forEach(function (c, i) { var b = G.el('button', 'nv-tile pop-in'); b.type = 'button'; b.textContent = show(c); b._c = c; b.dataset.act = 'navn-' + i; b.style.animationDelay = i * 0.04 + 's'; G.tap(b, function () { put(c, b); }, 'none'); S.tray.appendChild(b); });
    next();
    if (S.done.length) say(); else { G.say(G.t('navn.head'), { cut: true }); G.say(nameOf(S.id) + '.'); }
  }
  // how much of the friend has its colour: 0 none, 1 all. The picture has a little air at the top and at the feet
  function wake(k) { S.pic.style.setProperty('--wake', (k >= 1 ? 0 : k <= 0 ? 100 : 90 - k * 78).toFixed(1) + '%'); }
  function next() { [].forEach.call(S.sign.children, function (x, i) { x.classList.toggle('is-next', i === S.q.at[S.pos]); }); }
  function put(c, b) {
    if (S.busy || b.classList.contains('is-used')) return;
    var i = S.q.at[S.pos], want = S.q.all[i].toLowerCase();
    b.style.animationDelay = ''; b.classList.remove('pop-in', 'is-no'); void b.offsetWidth;
    if (c !== want) {
      S.slip++; S.miss++; b.classList.add('is-no'); G.sfx('miss');
      if (S.miss > 1) { S.hinted = true; [].some.call(S.tray.children, function (x) { if (x._c === want && !x.classList.contains('is-used')) { x.classList.add('is-hint'); return true; } }); }
      return;
    }
    S.miss = 0; [].forEach.call(S.tray.children, function (x) { x.classList.remove('is-hint'); });
    b.classList.add('is-used'); var sl = S.sign.children[i]; sl.textContent = show(c); sl.classList.remove('is-gap', 'is-next'); sl.classList.add('is-in'); S.pos++; wake(S.pos / S.q.at.length);
    if (S.pos < S.q.at.length) { G.sfx('pick'); next(); return; }
    S.q.all.forEach(function (x, k) { S.sign.children[k].textContent = x; });   // written: now as a name is, with one capital
    S.busy = true; S.done.push(S.id); S.stars.children[S.done.length - 1].classList.add('on'); S.sign.classList.add('is-done'); G.sfx('right'); say();
    var form = G.formId(G.profile, S.id), o = G.creaturePoses(form), im = S.pic.querySelector('.nv-wake img'), was = S;
    if (o && o.happy) new Image().src = o.happy;   // fetched while the last colour comes up
    S.up = setTimeout(function () { if (S !== was) return; S.pic.classList.add('is-happy'); if (o && o.happy && im) { var h = new Image(); h.onload = function () { im.src = h.src; }; h.src = o.happy; } }, G.fast ? 5 : 460);
    S.cry = setTimeout(function () { if (S === was) G.cry(form); }, G.fast ? 10 : 950);
    var prevStep = S.step;
    if (S.slip === 0) S.step = Math.min(LADDER[S.grade].length - 1, S.step + 1); else if (S.slip > Math.min(3, S.q.at.length)) S.step = Math.max(0, S.step - 1);
    kept[G.profile.id + ':' + S.grade] = S.step;
    if (S.log) S.log.round({ grade: S.grade, step: prevStep, step_after: S.step, slips: S.slip, hinted: S.hinted });
    var my = S; S.timer = setTimeout(function () { if (S === my) ask(); }, G.fast ? 60 : 2600);
  }
  G.screens.navn = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'dex';
      if (!G.navn.ready()) { G.go(back); return; }
      var g = Math.max(0, Math.min(3, G.profile.grade | 0)), st0 = kept[G.profile.id + ':' + g] || 0;
      S = { root: root, done: [], back: back, grade: g, step: st0, rounds: Math.min(ROUNDS, pool().length), log: G.miniLog ? G.miniLog('navn', { back: back, grade: g, step: st0, again: !!(params && params.again) }) : null };
      G.music('camp');
      root.appendChild(G.screensNew ? G.el('div', 'bg bg-dex-new') : G.el('div', 'bg bg-camp dex-bg')); root.appendChild(G.el('div', 'gs-shade'));
      S.box = G.el('div', 'nv-box'); root.appendChild(S.box);
      S.pic = G.el('div', 'nv-pic'); S.box.appendChild(S.pic);
      var hear = G.el('button', 'nv-hear', G.icon('speaker')); hear.type = 'button'; hear.dataset.act = 'navn-say'; hear.setAttribute('aria-label', G.t('navn.head')); G.tap(hear, say, 'none'); S.box.appendChild(hear);
      S.sign = G.el('div', 'nv-sign'); S.box.appendChild(S.sign);
      S.tray = G.el('div', 'nv-tray'); S.box.appendChild(S.tray);
      S.stars = G.playStars(root, S.rounds);
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); clearTimeout(S.timer); clearTimeout(S.cry); clearTimeout(S.up); } S = null; }
  };
})();
