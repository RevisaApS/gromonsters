/* The cast, the regions and the powers (four topics and heart). SPEC.md sections 1 and 5. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  function creatureImg(id) { return G.creatureImg ? G.creatureImg(id) : 'assets/creatures/' + id + '.webp'; }
  function C(id, name, region, element, power, extra) {
    var c = { id: id, name: name, region: region, element: element, power: power || null, rig: null, img: creatureImg(id), starter: false, evolvesTo: null, baseOf: null };
    if (extra) Object.keys(extra).forEach(function (k) { c[k] = extra[k]; });
    return c;
  }
  var list = [
    // starters, then their stage 2 (baseOf = the stage 1 id)
    C('mosli', 'Mosli', 'forest', 'leaf', null, { rig: 'pup', starter: true, evolvesTo: 'mosli2', color: '#64c828', color2: '#e67824' }),
    C('kulli', 'Kulli', 'volcano', 'fire', null, { rig: 'lamb', starter: true, evolvesTo: 'kulli2', color: '#f06818', color2: '#3e7ce8' }),
    C('narli', 'Narli', 'bay', 'water', null, { rig: 'narwhal', starter: true, evolvesTo: 'narli2', color: '#1cb8e0', color2: '#eba21c' }),
    C('mosli2', 'Mosgar', 'forest', 'leaf', null, { rig: 'wolf', baseOf: 'mosli', color: '#44c42e', color2: '#e69422' }),
    C('kulli2', 'Ramolt', 'volcano', 'fire', null, { rig: 'ram', baseOf: 'kulli', color: '#f05618', color2: '#5a5ee6' }),
    C('narli2', 'Narval', 'bay', 'water', null, { baseOf: 'narli', fallbackImg: creatureImg('narli'), fallbackRig: 'narwhal', color: '#1e82eb', color2: '#e89c20' }),
    // the 16 wild ones
    C('crabbi', 'Crabbi', 'bay', 'water', 'tal', { kraft: 1, color: '#e6482e', color2: '#1ab4e0' }),
    C('boblo', 'Boblo', 'bay', 'water', 'ord', { kraft: 2, color: '#984ee8', color2: '#18b4e6' }),
    C('ondi', 'Ondi', 'bay', 'water', 'logik', { rig: 'manta', kraft: 3, color: '#1d78f0', color2: '#e64878' }),
    C('lovi', 'Løvi', 'forest', 'leaf', 'logik', { kraft: 6, color: '#c4349a', color2: '#72cf20' }),
    C('elko', 'Elko', 'forest', 'leaf', 'ord', { kraft: 8, color: '#db7224', color2: '#34c456' }),
    C('kvisti', 'Kvisti', 'forest', 'leaf', 'tal', { kraft: 10, color: '#e6521e', color2: '#6cd41e' }),
    C('glodi', 'Glødi', 'volcano', 'fire', 'tal', { kraft: 14, color: '#f27418', color2: '#a03ee0' }),
    C('gnisti', 'Gnisti', 'volcano', 'fire', 'logik', { kraft: 18, appears: 38, color: '#eba018', color2: '#cc2a84' }),
    C('rimo', 'Rimo', 'snow', 'water', 'ord', { kraft: 22, color: '#2892eb', color2: '#b042e8' }),
    C('kobbi', 'Kobbi', 'snow', 'water', 'tal', { kraft: 27, appears: 55, color: '#2090f0', color2: '#a83ee8' }),
    C('lunni', 'Lunni', 'sky', 'plain', 'ord', { kraft: 50, color: '#2294f0', color2: '#ef7d1c' }),
    C('tordi', 'Tordi', 'sky', 'plain', 'logik', { kraft: 55, appears: 108, color: '#ebb614', color2: '#7b52d9' }),
    C('glimra', 'Glimra', 'cave', 'plain', 'logik', { hover: true, kraft: 42, color: '#c936e0', color2: '#18b8d9' }),
    C('krysto', 'Krysto', 'cave', 'plain', 'tal', { kraft: 46, appears: 92, color: '#923ee8', color2: '#14c4c4' }),
    C('paddo', 'Paddo', 'swamp', 'leaf', 'ord', { kraft: 32, color: '#14b8b0', color2: '#58cf28' }),
    C('lygti', 'Lygti', 'swamp', 'water', 'tal', { kraft: 37, appears: 75, color: '#12b4d9', color2: '#e8a818' })
  ];
  G.creatures = {};
  list.forEach(function (c) { G.creatures[c.id] = c; });
  // the wild ones that only have 3D pictures (data/creatures-wild.js calls this); without the 3D look they stay out of the book
  // Held back: put an id in the last list when its name is not settled or its lines have no clips yet, and take it out when they do.
  // Nobody waits now (the six of 0.18.1 got their names on 2026-12-31). publish.py reads the last list, so keep the shape of this
  // line even when it is empty. On this Mac ?held=1 shows the ones that wait.
  G.HELD = window.location && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /[?&]held=1/.test(location.search) ? [] : [];
  G.addWild = function (rows) {
    rows = rows.filter(function (r) { return G.HELD.indexOf(r[0]) < 0; });
    rows.forEach(function (r) {
      var c = C(r[0], r[1], r[2], r[3], r[4], r[5]); c.only3d = true; G.creatures[c.id] = c; c.img = creatureImg(c.id); // the picture's folder needs only3d
    });
    if (G.cast3d === false) return;
    // the book goes tier by tier: each new one after the last one of its tier (the starters stay first)
    var tier = function (id) { return G.creatures[id].kraft >= 49 ? 4 : G.creatures[id].kraft >= 32 ? 3 : G.creatures[id].kraft >= 14 ? 2 : 1; };
    var wild = G.DEX_ORDER.filter(function (id) { return !G.creatures[id].starter; }).concat(rows.map(function (r) { return r[0]; }));
    var at = {}; wild.forEach(function (id, i) { at[id] = i; });
    wild.sort(function (a, b) { return tier(a) - tier(b) || G.creatures[a].kraft - G.creatures[b].kraft || at[a] - at[b]; });
    G.DEX_ORDER = G.DEX_ORDER.filter(function (id) { return G.creatures[id].starter; }).concat(wild);
  };
  // the 19 lines of the Gromodex, in book order: the starters, then the wild ones as he meets them, so the tiers
  // (src/tiers.js) follow each other and the legendary ones close the book
  G.DEX_ORDER = ['mosli', 'kulli', 'narli', 'crabbi', 'boblo', 'ondi', 'lovi', 'elko', 'kvisti', 'glodi', 'gnisti', 'rimo', 'kobbi', 'paddo', 'lygti', 'glimra', 'krysto', 'lunni', 'tordi'];

  // need: the team power that opens the region (the team's power added up). Opened regions stay open.
  // Power is 1 for a new friend and one more per battle won, and team power grows about 4 a day at four battles a day.
  // Re-paced 2026-11-29 (Steve's answer to long-run question 1): a new wild one about every second day, so the 16 last
  // about a month. A region opens with its first wild one; its second has its own mark (`appears`, team power) and shows
  // about two days later. Needs 10, 30, 45, 65, 85, 100 (was 10, 50, 120, 220, 350, 500; Steve's 10 for the forest stays).
  // A wild one's power is about half its mark: the strongest on the team has more than that even when the wins are spread
  // (the long-run random robot's best fighter has about two thirds of team power). Pacing counts wins, not days: a child
  // who plays more than four battles a day meets them sooner (there is no clock).
  function R(id, da, sv, no, en, weather, need, x, y) {
    return { id: id, name: { da: da, sv: sv, no: no, en: en }, bg: 'arena-' + id, weather: weather, need: need, x: x, y: y };
  }
  G.regions = {
    bay: R('bay', 'Koralbugten', 'Korallviken', 'Korallbukta', 'Coral Bay', 'bubbles', 0, 0.33, 0.77),
    forest: R('forest', 'Gammelskoven', 'Gammelskogen', 'Gammelskogen', 'The Old Forest', 'leaves', 10, 0.16, 0.42),
    volcano: R('volcano', 'Glødebjerget', 'Glödberget', 'Glødeberget', 'Ember Mountain', 'embers', 30, 0.26, 0.20),
    snow: R('snow', 'Sneryggen', 'Snöryggen', 'Snøryggen', 'Snowridge', 'snow', 45, 0.52, 0.14),
    swamp: R('swamp', 'Lysmosen', 'Lysmyren', 'Lysmyra', 'Glowmoss Marsh', 'fireflies', 65, 0.69, 0.71),
    cave: R('cave', 'Krystalgrotten', 'Kristallgrottan', 'Krystallgrotten', 'The Crystal Cave', 'crystals', 85, 0.83, 0.46),
    sky: R('sky', 'Skybuerne', 'Molnbågarna', 'Skybuene', 'The Cloud Arches', 'clouds', 100, 0.80, 0.20)
  };
  G.CAMP_SPOT = { x: 0.52, y: 0.44 };

  G.powers = {
    tal: { id: 'tal', name: { da: 'Tal', sv: 'Tal', no: 'Tall', en: 'Numbers' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 3.5v9M3 8h9" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 14l6 6M20 14l-6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>' },
    ord: { id: 'ord', name: { da: 'Ord', sv: 'Ord', no: 'Ord', en: 'Words' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 20.5 12 3.5l7.5 17M7.6 14h8.8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
    logik: { id: 'logik', name: { da: 'Mønstre', sv: 'Mönster', no: 'Mønstre', en: 'Patterns' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2.5l4.5 8h-9z" fill="currentColor"/><circle cx="17" cy="7" r="4.2" fill="currentColor"/><rect x="8" y="13.5" width="8" height="8" rx="1.5" fill="currentColor"/></svg>' },
    // English as a topic of its own (slice 3): a speech bubble
    engelsk: { id: 'engelsk', name: { da: 'Engelsk', sv: 'Engelska', no: 'Engelsk', en: 'English' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 3.5h15a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4.5v-4.5h-2a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2z" fill="currentColor"/><path d="M8 8.2h8M8 11.8h5" stroke="rgba(0,0,0,.45)" stroke-width="2.2" stroke-linecap="round"/></svg>' },
    // Natur og teknik (slice 5): a leaf
    natur: { id: 'natur', name: { da: 'Natur og teknik', sv: 'Natur og teknik', no: 'Natur og teknik', en: 'Nature and technology' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5C10 3.2 3.6 8.6 3.6 16.2c0 1.5.3 2.8.8 4C6.6 13.6 11 9.6 16 7.6c-4.6 3.4-8 7.5-9.8 12.6 1 .3 2 .4 3 .4 7.6 0 12-7 11.3-17.1z" fill="currentColor"/></svg>' },
    // Shown as Trivsel (Steve, 2026-12-31). The id stays hjerte: saves, play data and task ids hold it.
    hjerte: { id: 'hjerte', name: { da: 'Trivsel', sv: 'Trivsel', no: 'Trivsel', en: 'Well-being' },
      icon: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 16 2 12.4 2 8.6A5 5 0 0 1 12 6a5 5 0 0 1 10 2.6C22 12.4 19 16 12 21z" fill="currentColor"/></svg>' }
  };
})();
