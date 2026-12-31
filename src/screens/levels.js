/* The child's level (../../learning-system.md): a star with a number, and the page behind it. The number is 1 and one more
   for every step he has proved, so it only grows. The page is a card for each subject, and behind their stars a page
   that shows each topic's steps class by class: a grey dot he has not
   met, a half star he is working on, a gold star he has proved, a medal for a class he has passed. No words to read and
   nothing said: the stars say it. G.Levels.star and G.Levels.now are used at camp, on the battle's card and for grown-ups. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'lv.mine': 'Mit level: {n}', 'lv.passed': '{grade} er klaret', 'lv.stars': 'Alle mine stjerner', 'lv.practice': '{s}: fem hurtige opgaver' },
    en: { 'lv.mine': 'My level: {n}', 'lv.passed': '{grade} is passed', 'lv.stars': 'All my stars', 'lv.practice': '{s}: five quick tasks' }
  });
  function now() { try { return G.brain && G.brain.progress ? G.brain.progress() : null; } catch (e) { console.error(e); return null; } }
  var STAR = 'M50 5l13.6 28.6 31.4 4-23 21.6 6 31L50 75 22 90.2l6-31L5 37.6l31.4-4z';
  function star(n, cls) {
    return '<span class="lv-star ' + (cls || '') + '"><svg viewBox="0 0 100 96" aria-hidden="true"><path d="' + STAR + '"/></svg><b class="num' + (n > 99 ? ' is-3' : '') + '">' + n + '</b></span>';
  }
  function dot(s) {
    var c = s.proved ? (s.state === 'hard' ? 'is-gold is-again' : 'is-gold') : s.state === 'new' ? 'is-new' : 'is-half';
    return '<i class="lv-dot ' + c + (s.here ? ' is-here' : '') + '" data-step="' + s.id + '">' + (c === 'is-new' ? '' : G.icon('star')) + '</i>';
  }
  var MEDAL = '<svg viewBox="0 0 40 44" aria-hidden="true"><path class="rib" d="M9 2h9l4 12h-8zM31 2h-9l-4 12h8z"/><circle cx="20" cy="27" r="14"/><path class="tick" d="M13.5 27.5l4.6 4.6 8.6-9.4"/></svg>';
  // the classes of a topic he has a star in
  function starred(t) { return t.classes.filter(function (c) { return skillsOf(c).some(function (s) { return s.proved; }); }).map(function (c) { return c.klass; }); }
  function skillsOf(c) { var a = []; c.goals.forEach(function (g) { a = a.concat(g.skills); }); return a.sort(function (x, y) { return x.at - y.at; }); }

  // what a battle changed: the level it began on, the new one, and the classes passed on the way
  function gained(from, to) {
    if (!from || !to || to.level <= from.level) return null;
    var out = { from: from.level, to: to.level, passed: [] };
    to.topics.forEach(function (t) {
      var was = from.topics.filter(function (x) { return x.id === t.id; })[0];
      t.classes.forEach(function (c, i) { if (c.passed && was && was.classes[i] && !was.classes[i].passed) out.passed.push({ topic: t.id, klass: c.klass }); });
    });
    return out;
  }
  // the row on the battle's card: the star counts up, with a medal for a class he passed
  function gainRow(g) {
    var r = G.el('div', 'lv-gain', star(g.to, 'is-up'));
    g.passed.forEach(function (p) {
      var m = G.el('span', 'lv-medal is-won pow-' + p.topic, MEDAL + '<b class="num">' + p.klass + '.</b>');
      m.setAttribute('aria-label', G.t('lv.passed', { grade: G.gradeLabel(p.klass).full })); r.appendChild(m);
    });
    r.setAttribute('aria-label', G.t('lv.mine', { n: g.to }));
    return r;
  }
  G.Levels = { now: now, star: star, gained: gained, gainRow: gainRow, medal: MEDAL, skillsOf: skillsOf };

  // ---------- every star he earned: each subject, class by class (behind the stars of a card) ----------
  function starsPage(root, pr) {
    var head = G.el('div', 'lv-head', star(pr.level, 'is-big pop-in')); head.setAttribute('aria-label', G.t('lv.mine', { n: pr.level }));
    root.appendChild(head);
    // a subject a grown-up has turned off keeps its row while it holds a star: the number at the top counts it too
    var rows = pr.topics.filter(function (t) { return t.classes.length && (t.on || starred(t).length); }), box = G.el('div', 'lv-page');
    rows.forEach(function (t, k) {
      var r = G.el('div', 'lv-row panel rise-in pow-' + t.id); r.style.animationDelay = (k * 0.08) + 's'; r.dataset.topic = t.id;
      r.appendChild(G.el('span', 'lv-topic', G.powers[t.id].icon)).setAttribute('aria-label', G.tx(G.powers[t.id].name));
      // four classes a row: from where he started (or a lower one he has a star in) to class 3, or to where he is. More only
      // when he has a star further down: every star he earned is here (Steve, 2026-12-28), a little smaller then
      var hi = Math.max.apply(null, [3, t.klass | 0].concat(starred(t))), lo = Math.max(hi - 3, Math.min.apply(null, t.classes.filter(function (c) { return !c.over; }).map(function (c) { return c.klass; }).concat(hi)));
      lo = Math.min.apply(null, [lo].concat(starred(t)));
      var many = hi - lo > 3; if (many) r.classList.add('is-many');
      for (var g = lo; g <= hi; g++) {
        var c = t.classes.filter(function (x) { return x.klass === g; })[0];
        var cell = G.el('div', 'lv-class' + (c && c.passed ? ' is-passed' : '') + (t.klass === g ? ' is-mine' : '')); cell.dataset.klass = g;
        cell.style.flexBasis = many ? 74 + 28 * Math.ceil((c ? skillsOf(c).length : 0) / 5) + 'px' : 106 + 37 * Math.ceil((c ? skillsOf(c).length : 0) / 3) + 'px';   // five lines of stars, or three
        cell.appendChild(G.el('span', 'lv-knum num', g + '.'));
        if (c) {
          cell.appendChild(G.el('div', 'lv-dots', skillsOf(c).map(function (s) { return dot(t.on ? s : Object.assign({}, s, { here: false })); }).join('')));
          cell.appendChild(G.el('span', 'lv-medal' + (c.passed ? ' is-won' : ''), MEDAL));
        }
        r.appendChild(cell);
      }
      box.appendChild(r);
    });
    root.appendChild(box);
    G.homeButton(root, function () { G.go('levels'); });
  }

  // ---------- his four subjects, a card for each (Steve picked it, 2026-12-31: design/category-xp, option B) ----------
  // The level and its bar, the stars of the class he is in with a medal for each class passed (a tap: every star), the small
  // games of the subject, and the big button: five quick tasks (screens/practice.js).
  var GAMES = { tal: ['numline', 'vippe', 'maal', 'waffle', 'bridge'], ord: ['navn'], logik: [], hjerte: [] };
  var HEARTS = ['feel', 'help', 'breathe', 'grit', 'team'];
  function starLine(c, t) {
    if (!t) return HEARTS.map(function (k) { return '<i class="lv-dot ' + ((c.topics || {})[k] ? 'is-gold' : 'is-new') + ' is-heart">' + G.HEART + '</i>'; }).join('');
    var k = t.classes.filter(function (x) { return x.klass === t.klass; })[0] || t.classes[t.classes.length - 1], list = skillsOf(k);
    return '<span class="lv-knum num">' + k.klass + '.</span>' + list.map(function (s) { return dot(t.on ? s : Object.assign({}, s, { here: false })); }).join('') +
      t.classes.filter(function (x) { return x.passed; }).map(function (x) { return '<span class="lv-medal is-won">' + MEDAL + '<b class="num">' + x.klass + '</b></span>'; }).join('');
  }
  function cardsPage(root, pr) {
    var head = G.el('button', 'lv-head-btn', star(pr.level, 'is-big pop-in')); head.type = 'button'; head.dataset.act = 'all-stars';
    head.setAttribute('aria-label', G.t('lv.mine', { n: pr.level })); G.tap(head, allStars, 'open'); root.appendChild(head);
    var box = G.el('div', 'xc-page');
    G.brain.categories().forEach(function (c, i) {
      var t = pr.topics.filter(function (x) { return x.id === c.id; })[0];
      if (c.id !== 'hjerte' && (!t || !t.classes.length || !(t.on || starred(t).length))) return;
      var card = G.el('div', 'xc-card panel rise-in pow-' + c.id + (c.on ? '' : ' is-off')); card.dataset.topic = c.id; card.style.animationDelay = i * 0.08 + 's';
      card.appendChild(G.xpBar(c.id, c));
      var line = G.el(t ? 'button' : 'div', 'xc-stars', starLine(c, t)); card.appendChild(line);
      if (t) { line.type = 'button'; line.dataset.act = 'stars-' + c.id; line.setAttribute('aria-label', G.t('lv.stars')); G.tap(line, allStars, 'open'); }
      var foot = G.el('div', 'xc-foot'), games = G.el('div', 'xc-games'); foot.appendChild(games); card.appendChild(foot);
      if (c.on) {
        GAMES[c.id].forEach(function (g) { var b = G.smallButton && G.smallButton(g, 'levels'); if (b) games.appendChild(G.el('span', '')).appendChild(b); });
        var go = G.el('button', 'xc-play', '<b class="num">×5</b>' + PLAY); go.type = 'button'; go.dataset.act = 'practice-' + c.id;
        go.setAttribute('aria-label', G.t('lv.practice', { s: G.tx(G.powers[c.id].name) }));
        G.tap(go, function () { G.go('practice', { power: c.id, back: 'levels' }); }, 'open'); foot.appendChild(go);
      }
      box.appendChild(card);
    });
    root.appendChild(box);
    // what stands on no card: today's chest until it is open, and the games of a subject a grown-up has turned off
    [['chest'], GAMES.tal.concat(GAMES.ord)].forEach(function (list, i) {
      var more = root.appendChild(G.el('div', 'xc-games xc-more' + (i ? '' : ' is-chest')));
      list.forEach(function (g) { var b = !box.querySelector('[data-act=play-' + g + ']') && G.smallButton && G.smallButton(g, 'levels'); if (b) more.appendChild(G.el('span', '')).appendChild(b); });
    });
    G.homeButton(root, function () { G.go('camp'); });
  }
  function allStars() { G.go('levels', { view: 'stars' }); }
  var PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor"/></svg>';

  G.screens.levels = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var pr = now(); if (!pr) { G.go('camp'); return; }
      G.music('camp');
      root.appendChild(G.el('div', 'bg dex-bg ' + (G.fireCamp() ? 'bg-camp-fire' : G.screensNew ? 'bg-camp-new' : 'bg-camp')));
      root.appendChild(G.el('div', 'dex-shade'));
      if (params && params.view === 'stars') starsPage(root, pr); else cardsPage(root, pr);
    },
    exit: function () {}
  };
})();
