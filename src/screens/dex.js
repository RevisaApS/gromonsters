/* Gromodex: every Gromonster, as far as the child knows it. SPEC.md 7, screen 5. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'dex.l.seen': 'Set', 'dex.l.friend': 'Ven', 'dex.l.grown': 'Vokset', 'dex.lives': 'Bor i {place}', 'dex.caught': 'Fanget {date}', 'dex.grown': 'Vokset {date}', 'dex.met': 'Set, men ikke fanget endnu', 'dex.partner': 'Din makker', 'dex.back': 'Kommer igen i morgen' },
    en: { 'dex.l.seen': 'Seen', 'dex.l.friend': 'Friend', 'dex.l.grown': 'Grown', 'dex.lives': 'Lives in {place}', 'dex.caught': 'Caught {date}', 'dex.grown': 'Grew {date}', 'dex.met': 'Seen, not caught yet', 'dex.partner': 'Your partner', 'dex.back': 'Comes back tomorrow' }
  });
  var S = null, lastPage = null, lastKid = null;

  function lineId(id) { return G.isCaught(id) ? G.formId(G.profile, id) : id; }

  // the same Gromonster card as the camp, without the team buttons
  // Also opened by a tap in the camp by the fire (screens/camp3d-day.js)
  G.friendCard = function (root, id, o) {
    var p = G.profile, base = G.creatures[id], e = p.dex[id], st = e ? e.stage : null;
    if (st === 'caught' && G.levelFor(id) >= 3) st = 'grown';
    var stTag = st === 'grown' ? ['grown', G.icon('star'), G.t('dex.l.grown')] : st === 'met' ? ['met', G.icon('eye'), G.t('dex.l.seen')] : ['caught', G.icon('paw'), G.t('dex.l.friend')];
    var chips = [], lines = [];
    if (G.showsPower(id)) chips.push('<span class="chip dc-pow pow-' + base.power + '">' + G.powers[base.power].icon + G.tx(G.powers[base.power].name) + '</span>');
    var r = G.regions[base.region];
    if (st === 'met') { lines.push(G.icon('eye') + G.t('dex.met')); if (r) lines.push(G.icon(base.region) + G.t('dex.lives', { place: G.tx(r.name) })); if (p.away[id] != null && p.away[id] > G.today()) lines.push(G.t('dex.back')); }
    else if (e && e.caughtDay != null) lines.push(G.icon('check') + G.t('dex.caught', { date: G.dayDate(e.caughtDay) }));
    var fact = st !== 'met' && G.facts && G.facts[id];
    return G.GromCard.open(root, id, {
      fact: fact || null,
      met: st === 'met', closeAct: o.closeAct, chips: chips, lines: lines,
      top: '<span class="dc-state lg lg-' + stTag[0] + '"><i>' + stTag[1] + '</i>' + stTag[2] + '</span>',
      onClose: o.onClose
    });
  };
  function openCard(id) { closeCard(); S.card = G.friendCard(S.root, id, { closeAct: 'dex-close', onClose: function () { if (S) S.card = null; } }); }
  function closeCard() { if (S && S.card) S.card.close(); }

  G.screens.dex = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      S = { root: root, card: null };
      G.music('camp');
      var p = G.profile; if (lastKid !== p) { lastKid = p; lastPage = null; } // another child: his own newest place
      if (G.screensNew) root.appendChild(G.el('div', 'bg bg-dex-new'));   // the niches are in screens-new.css
      else {
        root.appendChild(G.el('div', 'bg bg-camp dex-bg'));
        root.appendChild(G.el('div', 'dex-shade'));
      }
      var caught = G.DEX_ORDER.filter(function (id) { return G.isCaught(id); }).length;
      var head = G.el('div', 'dex-head');
      head.appendChild(G.el('div', 'dex-title title', G.icon('book') + 'Gromodex'));
      head.appendChild(G.el('div', 'dex-count chip num', G.icon('paw') + caught + ' / ' + G.DEX_ORDER.length));
      root.appendChild(head);
      // one language for the four states, the same on the grid and the card
      var legend = G.el('div', 'dex-legend');
      [['unknown', '<b class="lg-q">?</b>', '???'], ['met', G.icon('eye'), G.t('dex.l.seen')], ['caught', G.icon('paw'), G.t('dex.l.friend')], ['grown', G.icon('star'), G.t('dex.l.grown')]]
        .forEach(function (x) { legend.appendChild(G.el('span', 'lg lg-' + x[0], '<i>' + x[1] + '</i>' + x[2])); });
      root.appendChild(legend);
      // one language for the tiers too: the signs, and how many of each he has
      var tiers = G.el('div', 'dex-tiers');
      [1, 2, 3, 4].forEach(function (n) {
        var ids = G.DEX_ORDER.filter(function (id) { return G.tierOf(lineId(id)) === n; });
        if (ids.length) tiers.appendChild(G.el('span', 'dex-tier-n', G.tierMark(lineId(ids[0])) + '<b class="tier-n num">' + ids.filter(function (id) { return G.isCaught(id); }).length + '/' + ids.length + '</b>'));
      });
      root.appendChild(tiers);
      var grid = G.el('div', 'dex-grid');
      root.appendChild(grid);
      // with more than one screen of GroMonsters the book has a page for each place; the tabs carry the places' signs
      var places = G.regionOrder().filter(function (r) { return G.DEX_ORDER.some(function (id) { return G.creatures[id].region === r; }); });
      if (G.DEX_ORDER.length > 21) {
        var tabs = G.el('div', 'dex-tabs'), btn = {};
        places.forEach(function (r) {
          var ids = G.DEX_ORDER.filter(function (id) { return G.creatures[id].region === r; });
          var b = btn[r] = G.el('button', 'dex-tab' + (ids.every(function (id) { return G.isCaught(id); }) ? ' full' : ''), G.icon(r)); b.type = 'button';
          b.dataset.act = 'dex-page-' + r; b.setAttribute('aria-label', G.tx(G.regions[r].name));
          G.tap(b, function () { if (lastPage === r) return; turn(r); G.say(G.tx(G.regions[r].name) + '.'); }, 'open');
          tabs.appendChild(b);
        });
        root.appendChild(tabs); root.classList.add('has-pages');
        var turn = function (r) {
          lastPage = r; places.forEach(function (x) { btn[x].classList.toggle('on', x === r); btn[x].setAttribute('aria-pressed', x === r); });
          fill(G.DEX_ORDER.filter(function (id) { return G.creatures[id].region === r; }));
        };
        var open = places.filter(function (r) { return G.unlocked(r); });
        turn(params && places.indexOf(params.region) >= 0 ? params.region : lastPage && places.indexOf(lastPage) >= 0 ? lastPage : open[open.length - 1] || places[0]);
      } else fill(G.DEX_ORDER);
      function fill(list) { grid.innerHTML = ''; list.forEach(function (id, i) {
        var st = G.stageOf(id), c = G.creatures[lineId(id)];
        if (st === 'caught' && G.levelFor(id) >= 3) st = 'grown';
        var cell = G.el('button', 'dex-cell rise-in ' + (st || 'unknown') + ' ' + G.tierClass(lineId(id)));
        cell.style.animationDelay = (i * 0.02) + 's';
        cell.dataset.act = 'dex-' + id;
        cell.appendChild(G.picture(lineId(id), st ? '' : 'shadow'));
        if (!st) cell.appendChild(G.el('span', 'dex-q', '?'));
        if ((st === 'caught' || st === 'grown') && G.tierOf(lineId(id)) >= 3) { var shine = G.el('span', 'dex-shine'); shine.style.setProperty('--sd', (i % 5) * 0.5 + 's'); cell.appendChild(shine); }
        if (st === 'grown') cell.appendChild(G.el('span', 'dex-spark', G.icon('star')));
        if (st === 'met') cell.appendChild(G.el('span', 'dex-eye', G.icon('eye')));
        var base = G.creatures[id];
        cell.insertAdjacentHTML('beforeend', G.tierMark(lineId(id), 'dex-tier'));
        cell.appendChild(G.el('span', 'dex-name', st ? c.name : '???'));
        if (st && G.showsPower(id)) cell.appendChild(G.el('span', 'dex-pow pow-' + base.power, G.powers[base.power].icon));
        G.tap(cell, function () {
          if (!st) {
            // an unknown one points to the next adventure: where it lives
            cell.classList.remove('wobble'); void cell.offsetWidth; cell.classList.add('wobble');
            var r = G.regions[base.region], txt = G.t('dex.lives', { place: G.tx(r.name) });
            var old = cell.querySelector('.dex-where'); if (old) old.remove();
            var tip = G.el('span', 'dex-where pop-in', G.icon(base.region) + txt); cell.appendChild(tip);
            setTimeout(function () { tip.remove(); }, 2600);
            G.say(txt); return;
          }
          openCard(id);
        }, st ? 'open' : 'none');
        grid.appendChild(cell);
      }); }
      if (!G.screensNew) ['guess', 'navn', 'maal', 'mangler'].forEach(function (g) { var b = G.smallButton && G.smallButton(g, 'dex'); if (b) root.appendChild(b); });   // small games about his friends; with the new screens they stand in the camp's play place (camp.js)
      G.homeButton(root, function () { G.go('camp'); });
    },
    exit: function () { closeCard(); S = null; }
  };
})();
