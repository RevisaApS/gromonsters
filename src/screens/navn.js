/* "Stav ordet": real Danish words aligned with school-levels.md (UD-BHK, FM-DA, UD-DA 1-3).
   Replaces made-up GroMonster names with the 103 illustrated, Mathias-voiced Danish words from content/ord.js (LEX) and
   data/pics.js (G.PICS). Six adaptive tiers connected to brain.js (G.brain.gameLevel / G.brain.recordGame) so difficulty
   persists across reloads and scales smoothly from class 0 (1 missing letter) through class 3+ (non-phonetic & long words).
   The picture starts as a shadow and fills with colour from the feet up with each right letter.
   Five words in a row, then the friends hop. Open from Day 1 for all classes. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, last = [];
  G.i18n.add({
    da: { 'navn.head': 'Stav ordet.' },
    en: { 'navn.head': 'Spell the word.' }
  });

  // Curated word filters matching content/ord.js so early tiers stay phonetic and tier 4 explicitly teaches "ord, der driller".
  var EARLY_SKIP = ['and', 'bog', 'tog', 'fugl', 'hånd', 'tand', 'ræv', 'snegl', 'nøgle', 'drage', 'ugle'];
  var CLASS1_SKIP = ['hval', 'hund', 'tiger', 'båd', 'ost', 'zebra', 'pizza', 'cykel'];
  var TRICKY = ['hund', 'and', 'bog', 'tog', 'fugl', 'hånd', 'tand', 'ræv', 'snegl', 'nøgle', 'drage', 'ugle', 'hval', 'hjerte', 'båd', 'ost', 'tiger', 'cykel'];
  var NEVER_SPELL = ['papegøje', 'guitar'];

  // 6 curriculum-aligned tiers (0..5):
  //   0: Class 0 (UD-BHK)     - 2-4 letter phonetic words, 1 missing letter (bias first sound), 2 distractors, UPPERCASE
  //   1: Class 1a (o03)       - 2-3 letter phonetic words, whole word, 1 distractor, UPPERCASE
  //   2: Class 1b (o04)       - 3-4 letter phonetic words, whole word, 2 distractors, UPPERCASE
  //   3: Class 2a (o05)       - 4-5 letter phonetic words, whole word, 2 distractors, lowercase
  //   4: Class 2b (o21)       - common non-phonetic Danish words ("ord, der driller"), whole word, 2 distractors, lowercase
  //   5: Class 3+ (o08)       - long 6-10 letter words, whole word, 2 distractors (close phonetic), lowercase
  var TIERS = [
    { id: 0, grade: 0, step: 'o01', lo: 2, hi: 4, gaps: 1, extra: 2, upper: true, mode: 'phonetic1' },
    { id: 1, grade: 1, step: 'o03', lo: 2, hi: 3, gaps: 0, extra: 1, upper: true, mode: 'phonetic1' },
    { id: 2, grade: 1, step: 'o04', lo: 3, hi: 4, gaps: 0, extra: 2, upper: true, mode: 'phonetic1' },
    { id: 3, grade: 2, step: 'o05', lo: 4, hi: 5, gaps: 0, extra: 2, upper: false, mode: 'phonetic2' },
    { id: 4, grade: 2, step: 'o21', lo: 3, hi: 7, gaps: 0, extra: 2, upper: false, mode: 'tricky' },
    { id: 5, grade: 3, step: 'o08', lo: 6, hi: 10, gaps: 0, extra: 2, upper: false, mode: 'long', near: true }
  ];

  // Clear distractor letter rules: vowel for vowel, consonant for consonant, never an ambiguous sound-alike in early tiers.
  var VOWELS = 'aeiouyæøå';
  var OTHER = { a: 'iu', e: 'ou', i: 'ao', o: 'ie', u: 'ae', y: 'ao', 'æ': 'ou', 'ø': 'ai', 'å': 'ie' };
  var NEAR = { b: 'p', p: 'b', d: 't', t: 'd', g: 'k', k: 'g', m: 'n', n: 'm', v: 'f', f: 'v', l: 'r', r: 'l' };
  var SAME = { z: 's', s: 'z', c: 'ks', k: 'cqg', q: 'k', 'æ': 'e', 'å': 'o', x: 'sk', w: 'v', b: 'p', p: 'b', d: 't', t: 'd', g: 'k' };

  function rnd(n) { return Math.floor(Math.random() * n); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function cap(w) { return w ? w.charAt(0).toLocaleUpperCase() + w.slice(1) : ''; }

  function allWords() {
    var L = G.lang || 'da';
    if (G.Content && G.Content.ord && G.Content.ord.words) {
      return G.Content.ord.words(L).filter(function (x) {
        return x && x.w && /^[a-zæøåäö]{2,10}$/i.test(x.w) && NEVER_SPELL.indexOf(x.w.toLowerCase()) < 0;
      });
    }
    return [{ e: '🐱', w: 'kat' }, { e: '🌞', w: 'sol' }, { e: '🏠', w: 'hus' }, { e: '🚗', w: 'bil' }, { e: '🐟', w: 'fisk' }];
  }

  function poolFor(tier) {
    var L = G.lang || 'da';
    var list = allWords().filter(function (x) {
      var w = x.w.toLowerCase(), n = Array.from(w).length;
      if (L === 'da') {
        if (tier.mode === 'tricky') return TRICKY.indexOf(w) >= 0;
        if (tier.mode === 'phonetic1') {
          if (EARLY_SKIP.indexOf(w) >= 0 || CLASS1_SKIP.indexOf(w) >= 0) return false;
        } else if (tier.mode === 'phonetic2') {
          if (EARLY_SKIP.indexOf(w) >= 0) return false;
        }
      }
      return n >= tier.lo && n <= tier.hi;
    });
    return list.length >= 5 ? list : allWords().filter(function (x) {
      var n = Array.from(x.w).length;
      return n >= Math.max(2, tier.lo - 1) && n <= tier.hi + 2;
    });
  }

  function make(word, st, near) {
    var all = Array.from(word.toLowerCase()), n = all.length;
    var k = st.gaps ? Math.min(st.gaps, n - 1) : n;
    var at = mix(all.map(function (c, i) { return i; }));
    if (st.gaps === 1) at = at.indexOf(0) >= 0 && Math.random() < 0.65 ? [0] : at;
    at = at.slice(0, k).sort(function (a, b) { return a - b; });
    var have = all.join(''), tiles = at.map(function (i) { return have[i]; }), more = [];
    var close = (near || st.near) && at[0] === 0 ? NEAR[have[0]] : null;
    function add(c, free) {
      if (more.length >= st.extra || have.indexOf(c) >= 0 || more.indexOf(c) >= 0) return;
      if (!free && have.split('').some(function (h) { return (SAME[h] || '').indexOf(c) >= 0; })) return;
      more.push(c);
    }
    if (close) add(close, true);
    mix(at).forEach(function (i) {
      if (more.length < st.extra) {
        var cands = VOWELS.indexOf(have[i]) >= 0 ? mix((OTHER[have[i]] || 'aeiou').split('')) : mix('smlfrbkt'.split(''));
        cands.slice(0, st.gaps === 1 ? 8 : 1).forEach(function (c) { add(c); });
      }
    });
    mix('smlfrbktndgvhj'.split('')).concat('aiou'.split('')).forEach(function (c) { add(c); });
    return { all: all, at: at, tiles: mix(tiles.concat(more)) };
  }

  // Anchor starting tier to brain.js's real Danish (ord) progress, with grade fallback.
  var STEP_TIER = {
    o14: 0, o15: 0, o01: 0, o16: 0, o02: 0, o17: 0,
    o03: 1, o04: 2, o18: 2, o06: 2, o19: 2,
    o05: 3, o07: 3, o20: 3, o11: 3,
    o21: 4, o08: 5, o12: 5, o22: 5
  };
  function anchorTier() {
    var g = Math.max(0, Math.min(3, (G.profile && G.profile.grade) | 0));
    var byGrade = [0, 1, 3, 5][g];
    try {
      var ord = G.brain && G.brain.summary && G.brain.summary().ord;
      if (ord && ord.answered > 0 && STEP_TIER[ord.stepId] != null) return STEP_TIER[ord.stepId];
    } catch (e) { /* use grade anchor */ }
    return byGrade;
  }

  function currentTier() {
    var anc = anchorTier();
    if (G.brain && G.brain.gameLevel) return G.brain.gameLevel('navn', { maxTier: TIERS.length - 1, anchor: anc });
    return anc;
  }

  // Render the painted illustration from G.PICS (with crisp emoji fallback) for the bottom-up reveal.
  function wordPic(emoji, cls) {
    var w = G.el('div', 'pic nv-word-pic ' + (cls || ''));
    var src = G.PICS && G.PICS[emoji];
    if (src) {
      var im = new Image();
      im.alt = '';
      im.draggable = false;
      im.src = src;
      w.appendChild(im);
    } else {
      w.appendChild(G.el('span', 'nv-emoji', emoji));
    }
    return w;
  }

  G.navn = {
    make: make,
    tiers: TIERS,
    poolFor: poolFor,
    anchorTier: anchorTier,
    ready: function () { return allWords().length >= 5; }
  };

  (G.smallGames = G.smallGames || []).push({ id: 'navn', cls: 'gs-open is-second', icon: G.icon('letters'), label: 'navn.head', ready: G.navn.ready });

  function show(c, upper) { return upper ? c.toLocaleUpperCase() : c.toLowerCase(); }
  function say() { if (S && S.item) G.say(cap(S.item.w) + '.', { cut: true }); }

  function ask() {
    if (S.done.length >= ROUNDS) {
      last = S.done.slice();
      var b = S.back;
      if (S.log) S.log.end(true);
      S.box.remove();
      G.playEnd(S.root, G.smallFriends ? G.smallFriends(5) : [G.profile.starter], function () { G.go('navn', { back: b, again: true }); });
      return;
    }
    if (S.log) S.log.ask();
    var tier = TIERS[Math.max(0, Math.min(TIERS.length - 1, S.tier))];
    var candidates = mix(poolFor(tier).filter(function (x) { return S.done.indexOf(x.w) < 0; }));
    candidates.sort(function (a, b) { return (last.indexOf(a.w) >= 0) - (last.indexOf(b.w) >= 0); });
    S.item = candidates[0] || allWords()[0];
    S.tierObj = tier;
    S.slip = 0; S.miss = 0; S.hinted = false; S.pos = 0; S.busy = false;
    var q = S.q = make(S.item.w, tier, tier.near);

    S.pic.className = 'nv-pic is-word';
    S.pic.dataset.word = S.item.w;
    S.pic.innerHTML = '';
    S.pic.appendChild(wordPic(S.item.e, 'nv-wake'));
    S.pic.appendChild(wordPic(S.item.e, 'nv-shade'));
    wake(0);

    S.sign.innerHTML = '';
    S.sign.classList.remove('is-done');
    S.sign.style.setProperty('--n', Math.max(6, q.all.length));
    q.all.forEach(function (c, i) {
      var gap = q.at.indexOf(i) >= 0;
      var sl = G.el('span', 'nv-slot' + (gap ? ' is-gap' : ''));
      sl.textContent = gap ? '' : show(c, tier.upper);
      S.sign.appendChild(sl);
    });

    S.tray.innerHTML = '';
    S.tray.classList.toggle('is-many', q.tiles.length > 10);
    q.tiles.forEach(function (c, i) {
      var b = G.el('button', 'nv-tile pop-in');
      b.type = 'button';
      b.textContent = show(c, tier.upper);
      b._c = c;
      b.dataset.act = 'navn-' + i;
      b.style.animationDelay = i * 0.04 + 's';
      G.tap(b, function () { put(c, b); }, 'none');
      S.tray.appendChild(b);
    });
    next();
    if (S.done.length) say();
    else { G.say(G.t('navn.head'), { cut: true }); G.say(cap(S.item.w) + '.'); }
  }

  function wake(k) { S.pic.style.setProperty('--wake', (k >= 1 ? 0 : k <= 0 ? 100 : 90 - k * 78).toFixed(1) + '%'); }
  function next() { [].forEach.call(S.sign.children, function (x, i) { x.classList.toggle('is-next', i === S.q.at[S.pos]); }); }

  function put(c, b) {
    if (S.busy || b.classList.contains('is-used')) return;
    var i = S.q.at[S.pos], want = S.q.all[i].toLowerCase();
    b.style.animationDelay = ''; b.classList.remove('pop-in', 'is-no'); void b.offsetWidth;
    if (c !== want) {
      S.slip++; S.miss++; b.classList.add('is-no'); G.sfx('miss');
      if (S.miss > 1) {
        S.hinted = true;
        [].some.call(S.tray.children, function (x) {
          if (x._c === want && !x.classList.contains('is-used')) { x.classList.add('is-hint'); return true; }
        });
      }
      return;
    }
    S.miss = 0;
    [].forEach.call(S.tray.children, function (x) { x.classList.remove('is-hint'); });
    b.classList.add('is-used');
    var sl = S.sign.children[i];
    sl.textContent = show(c, S.tierObj.upper);
    sl.classList.remove('is-gap', 'is-next');
    sl.classList.add('is-in');
    S.pos++;
    wake(S.pos / S.q.at.length);
    if (S.pos < S.q.at.length) { G.sfx('pick'); next(); return; }

    // Completed word: reveal in full colour, say word, update unified adaptive tier & Category XP
    S.q.all.forEach(function (x, k) { S.sign.children[k].textContent = show(x, S.tierObj.upper); });
    S.busy = true;
    S.done.push(S.item.w);
    S.stars.children[S.done.length - 1].classList.add('on');
    S.sign.classList.add('is-done');
    G.sfx('right');
    say();

    var was = S;
    S.up = setTimeout(function () { if (S === was) S.pic.classList.add('is-happy'); }, G.fast ? 5 : 400);

    var prevTier = S.tier, clean = S.slip === 0 && !S.hinted;
    if (G.brain && G.brain.recordGame) {
      var res = G.brain.recordGame({
        game: 'navn', topic: 'ord', maxTier: TIERS.length - 1, anchor: anchorTier(),
        clean: clean, slips: S.slip, hinted: S.hinted, upAfter: 1,
        stepId: S.tierObj.step, sameTask: S.tierObj.id >= 1, today: G.today()
      });
      S.tier = res.tierAfter;
      G.save();
    } else {
      if (clean) S.tier = Math.min(TIERS.length - 1, S.tier + 1);
      else if (S.hinted || S.slip > 1) S.tier = Math.max(0, S.tier - 1);
    }
    if (S.log) S.log.round({ grade: S.grade, step: prevTier, step_after: S.tier, slips: S.slip, hinted: S.hinted });

    var my = S;
    S.timer = setTimeout(function () { if (S === my) ask(); }, G.fast ? 60 : 2200);
  }

  G.screens.navn = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'camp';
      if (!G.navn.ready()) { G.go(back); return; }
      var g = Math.max(0, Math.min(3, G.profile.grade | 0)), t0 = currentTier();
      S = {
        root: root, done: [], back: back, grade: g, tier: t0,
        log: G.miniLog ? G.miniLog('navn', { back: back, grade: g, step: t0, again: !!(params && params.again) }) : null
      };
      G.music('camp');
      root.appendChild(G.screensNew ? G.el('div', 'bg bg-dex-new') : G.el('div', 'bg bg-camp dex-bg'));
      root.appendChild(G.el('div', 'gs-shade'));
      S.box = G.el('div', 'nv-box'); root.appendChild(S.box);
      S.pic = G.el('div', 'nv-pic is-word');
      G.tap(S.pic, say, 'none');
      S.box.appendChild(S.pic);
      var hear = G.el('button', 'nv-hear', G.icon('speaker'));
      hear.type = 'button'; hear.dataset.act = 'navn-say'; hear.setAttribute('aria-label', G.t('navn.head'));
      G.tap(hear, say, 'none'); S.box.appendChild(hear);
      S.sign = G.el('div', 'nv-sign'); S.box.appendChild(S.sign);
      S.tray = G.el('div', 'nv-tray'); S.box.appendChild(S.tray);
      S.stars = G.playStars(root, ROUNDS);
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () {
      if (S) {
        if (S.log) S.log.end(false);
        clearTimeout(S.timer);
        clearTimeout(S.up);
      }
      S = null;
    }
  };
})();
