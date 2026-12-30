/* The child's level (../../learning-system.md): a star with a number, and the page behind it. The number is 1 and one more
   for every step he has proved, so it only grows. The page shows each topic's steps class by class: a grey dot he has not
   met, a half star he is working on, a gold star he has proved, a medal for a class he has passed. No words to read and
   nothing said: the stars say it. G.Levels.star and G.Levels.now are used at camp, on the battle's card and for grown-ups. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'lv.mine': 'Mit level: {n}', 'lv.passed': '{grade} er klaret' },
    en: { 'lv.mine': 'My level: {n}', 'lv.passed': '{grade} is passed' }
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

  G.screens.levels = {
    enter: function (root) {
      if (!G.profile) { G.go('title'); return; }
      var pr = now(); if (!pr) { G.go('camp'); return; }
      G.music('camp');
      root.appendChild(G.el('div', 'bg dex-bg ' + (G.fireCamp() ? 'bg-camp-fire' : G.screensNew ? 'bg-camp-new' : 'bg-camp')));
      root.appendChild(G.el('div', 'dex-shade'));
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
      G.homeButton(root, function () { G.go('camp'); });
    },
    exit: function () {}
  };
})();
