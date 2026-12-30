/* Tiers (a child's idea, 2026-12-27): every GroMonster is common, rare, epic or legendary.
   The tier says how strong the team must be before the child meets it: the two first places are common, the next two
   rare, then epic, and the last place is legendary. It is never luck: there are no odds, a tier changes nothing in a
   battle, and the pace of new friends is as before. A starter is rare from the first day and becomes epic when it
   takes its next form, which only learning can do.
   Shown as one sign (shape and colour, so it needs no reading); the word stands next to it only on the
   GroMonster's card and when it becomes a friend. To move one: change its number in TIER_OF. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.TIERS = [null, 'common', 'rare', 'epic', 'legendary'];
  var TIER_OF = {
    crabbi: 1, boblo: 1, ondi: 1, lovi: 1, elko: 1, kvisti: 1, // the bay and the forest
    glodi: 2, gnisti: 2, rimo: 2, kobbi: 2,                    // the volcano and the snow
    paddo: 3, lygti: 3, glimra: 3, krysto: 3,                  // the swamp and the cave
    lunni: 4, tordi: 4,                                        // the sky, the last place to open
    mosli: 2, kulli: 2, narli: 2,                              // the starters
    mosli2: 3, kulli2: 3, narli2: 3                            // and their next form
  };
  G.i18n.add({
    da: { 'tier.1': 'Almindelig', 'tier.2': 'Sjælden', 'tier.3': 'Episk', 'tier.4': 'Legendarisk' },
    en: { 'tier.1': 'Common', 'tier.2': 'Rare', 'tier.3': 'Epic', 'tier.4': 'Legendary' }
  });
  // the new wild ones carry their tier in their own row (data/creatures-wild.js)
  Object.keys(TIER_OF).forEach(function (id) { if (G.creatures[id]) G.creatures[id].tier = TIER_OF[id]; });
  // the tier of the picture shown: a grown starter has its new form's tier
  G.tierOf = function (id) { var c = G.creatures[id]; return (c && c.tier) || 1; };
  G.tierClass = function (id) { return 'tier-' + G.tierOf(id); };
  // one sign per tier (Steve, 2026-12-27: four gems in a row were too much on the screen): a pebble, a diamond, a cut
  // crystal and a crown, so the shape says it too and not only the colour
  var SIGN = [null,
    '<circle class="tg-a" cx="12" cy="12" r="7.5"/><path class="tg-c" d="M7.2 11a5 5 0 0 1 5-4.4 7 7 0 0 0-5 4.4z"/>',
    '<path class="tg-a" d="M12 1.5 21 12 12 22.5 3 12z"/><path class="tg-b" d="M12 1.5 21 12h-9z"/><path class="tg-c" d="M12 1.5V12H3z"/>',
    '<path class="tg-a" d="M12 1.5 21 6.8v10.4l-9 5.3-9-5.3V6.8z"/><path class="tg-b" d="M12 12l9-5.2v10.4z"/><path class="tg-b" d="M12 12v10.5l-9-5.3z"/><path class="tg-c" d="M12 1.5V12L3 6.8z"/>',
    '<path class="tg-a" d="M2 6.5l5.4 4.6L12 3l4.6 8.1L22 6.5 19.8 20H4.2z"/><path class="tg-b" d="M4.2 20l-.6-3.8h16.8l-.6 3.8z"/><path class="tg-c" d="M12 3v9.5l-4.6-1.4z"/>'
  ];
  function sign(n) { return '<svg class="tier-sign" viewBox="0 0 24 24" aria-hidden="true">' + SIGN[n] + '</svg>'; }
  // the tier's sign, as html. word: true adds the tier's name
  G.tierMark = function (id, cls, word) {
    var n = G.tierOf(id), name = G.t('tier.' + n);
    return '<span class="tier-mark tier-' + n + (word ? ' has-word' : '') + (cls ? ' ' + cls : '') + '" role="img" aria-label="' + name + '">' + sign(n) + (word ? '<b>' + name + '</b>' : '') + '</span>';
  };
  // a new friend: stars fly out in the tier's colour, more of them the higher the tier. A common one keeps today's confetti.
  var COLORS = [null, '#c3cede', '#3f9bff', '#b659ff', '#ff962b'];
  G.tierBurst = function (id, x, y) {
    var n = G.tierOf(id); if (n < 2 || !G.fxCall) return;
    G.fxCall('burst', x, y, { kind: 'star', count: 14 * n, color: COLORS[n] });
    if (n === 4) G.fxCall('flash', '#ffdca8', 350);
  };
  // rays of light in the tier's colour: the reveal below, and behind an epic or legendary wild one as it steps in
  G.tierRays = function (cls) { return G.el('div', 'tier-rays ' + (cls || ''), '<i></i><i></i>'); };
  /* The reveal of a new friend (tiers.md): the GroMonster in its tier's light, the tier's sign lands, then the name and
     the tier. The higher the tier, the longer the wait before the sign, 5 seconds at most, and a tap skips to the end. Resolves when it is over or
     when alive() says the screen is gone. */
  var stopReveal = null;
  G.tierRevealStop = function () { if (stopReveal) stopReveal(); }; // camp calls it when he leaves the screen
  G.tierReveal = async function (root, id, alive) {
    G.tierRevealStop();
    var n = G.tierOf(id), c = G.creatures[id], h = null, skipped = false, stopped = false, timer = 0, wake = null;
    var ov = G.el('div', 'tier-reveal tier-' + n);
    // one timer at a time, and a tap or leaving the screen clears it
    function beat(ms) { return stopped ? Promise.resolve() : new Promise(function (r) { wake = r; timer = setTimeout(r, G.fast ? ms / 12 : ms); }); }
    function cut() { clearTimeout(timer); if (wake) wake(); }
    function clean() { try { if (h) h.destroy(); } catch (e) { /* already gone */ } h = null; ov.remove(); }
    function stop() { stopped = true; cut(); clean(); }
    function gone() { return stopped || !alive(); }
    stopReveal = stop;
    try {
      ov.dataset.act = 'reveal-skip';
      ov.appendChild(G.tierRays());
      var host = G.el('div', 'tr-host'), mark = G.el('div', 'tr-sign', sign(n));
      ov.appendChild(host); ov.appendChild(mark);
      ov.appendChild(G.el('div', 'tr-name title', c.name));
      ov.appendChild(G.el('div', 'tr-tier', '<b class="tier-word">' + G.t('tier.' + n) + '</b>'));
      ov.addEventListener('click', function () { if (!skipped) { skipped = true; cut(); } });
      root.appendChild(ov);
      h = G.Creature.mount(host, id, { interactive: false });
      G.sfx('open');
      await beat(500 + 350 * n);
      if (gone()) return;
      mark.classList.add('is-on');
      if (!skipped) { G.sfx('spark'); await beat(420); }
      if (gone()) return;
      ov.classList.add('is-named');
      G.sfx(n >= 3 ? 'evolve' : 'win'); if (h) h.happy(); G.tierBurst(id, 640, 320);
      await beat(skipped ? 700 : 1300 + 150 * n);
      if (gone()) return;
      ov.classList.add('out');
      await beat(300);
    } catch (e) { console.error('tierReveal', e); // the friend is already his: camp goes on without the reveal
    } finally { clearTimeout(timer); clean(); if (stopReveal === stop) stopReveal = null; }
  };
})();
