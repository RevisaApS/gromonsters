/* CORE: the one global G, language, saving, days, the screen router, the stage and the creature host. SPEC.md section 7. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var KEY = 'gromonsters.v1';
  var qs = new URLSearchParams(location.search);
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // a try link (src/try.js): the part to open, on this Mac only. It never reads or writes the saved players.
  G.trying = qs.has('try') && LOCAL ? qs.get('try') || 'list' : null;
  var FRESH = !!G.trying || qs.get('profile') === 'new';
  var MEM_ONLY = !!G.trying || (FRESH && qs.get('keep') !== '1');

  G.LANGS = ['da', 'en'];
  // Parked game languages (Steve, 2026-12-04: English hidden "for now, so we don't need to test that as well"): kept in
  // the code, so G.setLang still takes them, but no screen offers them. Empty this list to bring English back.
  G.LANGS_PARKED = ['en'];
  G.LANGS_SHOWN = G.LANGS.filter(function (l) { return G.LANGS_PARKED.indexOf(l) < 0; });
  G.fast = qs.get('fast') === '1';
  // The 3D cast and the painted screens are on for everybody; ?cast=old and ?screens=old on this Mac show the old ones.
  var CAST_3D = true;
  var castArg = LOCAL ? qs.get('cast') : null;
  G.cast3d = castArg === '3d' ? true : castArg === 'old' ? false : CAST_3D;
  var SCREENS_NEW = true;
  var screensArg = LOCAL ? qs.get('screens') : null;
  G.screensNew = screensArg === 'new' ? true : screensArg === 'old' ? false : SCREENS_NEW;
  if (G.screensNew) document.documentElement.classList.add('screens-new');
  // "What I can now": the small things in the tree house (src/screens/tree.js). ?tree=1 on this Mac (see G.isOn).
  G.treeOn = LOCAL && (qs.get('tree') === '1' || qs.get('all') === '1' || /^tree-/.test(qs.get('try') || ''));
  // a wild one with 3D pictures only (data/creatures-wild.js) keeps them with the 3D cast off, for a save that has it as a friend
  function only3d(id) { return !!(G.creatures && G.creatures[id] && G.creatures[id].only3d); }
  G.creatureImg = function (id) { return 'assets/creatures/' + (G.cast3d || only3d(id) ? '3d/' : '') + id + '.webp'; };
  // the small picture for lists, the map and the Gromodex (360 px); the old look has none
  G.creatureThumb = function (id) { return (G.cast3d && G.creatures && G.creatures[id]) || only3d(id) ? 'assets/creatures/3d/small/' + id + '.webp' : null; };
  // The number line (src/numline.js) as every other turn of an ordinary battle is the switch lineTurns (G.isOn);
  // ?fight=turns turns it on from the address. The whole fight on the line is a prototype: on this Mac ?fight=line, and
  // &line=10, 20 or 100 picks the line; without it the child's class does. A try link sets G.lineFight itself.
  // ?all=1: everything that is off from the start is on, for one look at the whole game: the number line as every other
  // turn, catch the mistake, finish it, his turn to ask, the nature sounds, the tree house's small things, the guardians.
  // A switch set by hand on the grown-ups' page wins over it (G.isOn).
  G.everything = LOCAL && qs.get('all') === '1';
  if (G.everything) { G.slips = true; G.finish = true; G.ask = true; }
  G.lineTurns = LOCAL && (G.everything || qs.get('fight') === 'turns');
  G.lineFight = G.lineTurns || (LOCAL && qs.get('fight') === 'line') ? (+qs.get('line') || true) : false;
  G.lineLength = function (p) {
    if (!G.NumLine || !(G.isOn('lineTurns') || (G.lineFight && !G.lineTurns))) return 0;
    if (G.lineFight && G.lineFight !== true) return G.lineFight;
    var g = G.mathsAt ? G.mathsAt() : ((p && p.grade) | 0);
    return G.NumLine.lengthFor(g);
  };
  var NO_ATTACK_3D = {};
  var NO_HURT_3D = {};
  G.creaturePoses = function (id) {
    if ((!G.cast3d && !only3d(id)) || !G.creatures || !Object.prototype.hasOwnProperty.call(G.creatures, id)) return null;
    var p = 'assets/creatures/3d/' + id + '-';
    var out = {};
    if (!NO_ATTACK_3D[id]) out.attack = p + 'attack.webp';
    if (!NO_HURT_3D[id]) out.hurt = p + 'hurt.webp';
    out.dizzy = p + 'dizzy.webp';
    out.happy = p + 'happy.webp';
    return out;
  };
  G.robot = G.robot || { screen: null };
  G.screens = G.screens || {};

  // ---------- language ----------
  var dict = { da: {}, en: {} };
  G.i18n = {
    add: function (t) { G.LANGS.forEach(function (l) { if (t[l]) Object.keys(t[l]).forEach(function (k) { dict[l][k] = t[l][k]; }); }); },
    has: function (key) { return dict.en[key] != null || dict[G.lang][key] != null; }
  };
  G.t = function (key, vars) {
    var s = dict[G.lang] && dict[G.lang][key];
    if (s == null) s = dict.en[key];
    if (s == null) s = key;
    if (vars) s = String(s).replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  };
  // a {da, en} object in the current language
  G.tx = function (o) { return o ? (o[G.lang] != null ? o[G.lang] : o.en) : ''; };
  G.LOCALE = { da: 'da-DK', en: 'en-GB' };

  G.i18n.add({
    da: { home: 'Hjem', music: 'Musik', ranger: 'Vogter {n}', grade: '{n}. klasse', sparks: 'Gnister', 'el.leaf': 'Skov', 'el.fire': 'Ild', 'el.water': 'Vand', 'el.plain': 'Lys', ok: 'OK' },
    en: { home: 'Home', music: 'Music', ranger: 'Ranger {n}', grade: 'Grade {n}', sparks: 'Sparks', 'el.leaf': 'Forest', 'el.fire': 'Fire', 'el.water': 'Water', 'el.plain': 'Light', ok: 'OK' }
  });
  // School years by age: Danish classes start at 0 (age 6).
  G.gradeLabel = function (g) {
    if (G.lang === 'en') return { big: String(g), small: 'grade', full: 'Grade ' + g };
    return { big: String(g), small: 'klasse', full: g + '. klasse' };
  };
  // The classes a player can start in (Steve, 2026-11-28: school start only). Classes 4 and 5 stay in the ladders as
  // harder steps a child climbs into, but no picker offers them. A save that already has class 4 or 5 keeps it, and the
  // picker showing that save's class keeps its own class as one more button, so a grown-up sees what is set.
  G.START_GRADES = [0, 1, 2, 3];
  // each class given (a topic's own, the child's own) that is above them and at most 5 is kept as one more button
  G.startGrades = function () {
    var a = G.START_GRADES.slice(), top = a[a.length - 1];
    Array.prototype.forEach.call(arguments, function (own) {
      if (own != null && own === (own | 0) && own > top && own <= 5 && a.indexOf(own) < 0) a.push(own);
    });
    return a.sort(function (x, y) { return x - y; });
  };
  // slice 9: a class chip for grown-ups' screens, so "1" reads as a class and not as a score: "1. kl." or "Gr. 1"
  G.classChip = function (g) {
    if (G.lang === 'en') return '<small>Gr. </small>' + g;
    return g + '<small>. kl.</small>';
  };

  // his turn to ask waits until he has won two battles: his first ones are no harder by it (2026-12-28). xp counts wins
  G.ASK_AFTER = 2;
  G.askReady = function (p) { p = p || G.profile; return !!p && Object.keys(p.xp || {}).reduce(function (n, id) { return n + (p.xp[id] | 0); }, 0) >= G.ASK_AFTER; };

  // ---------- saved data ----------
  // playData starts false: nothing is sent before a grown-up turns "Send spilledata" on (src/playlog.js). A saved true is kept.
  // posthog starts false: optional EU mirror only enabled on Steve's own devices via ?posthog=1 (cleared by ?posthog=0, ?nolog=1 or turning play data off).
  function defaults() { return { subject: '', lang: 'da', music: 0.6, musicOn: true, sfx: 0.8, voice: true, playData: false, posthog: false, consent: null, familyCode: null, oldNames: [], oldNotes: false, onboard: null, chosen: 1, ambience: null, still: null, slips: null, finish: null, ask: null, lineTurns: null, guardian: null, tree: null, feedback: null, fireCamp: null }; }
  // consent: { v, at } once a grown-up said yes to play data, null again after a no. familyCode: made with the first yes and
  // kept. oldNames: what players here were called before a new name or a deletion, kept on this device only, so those names go
  // out of what is sent too (G.Playlog.namesHere). oldNotes: the notes that lay here have been sent (src/feedback.js, sweep). onboard: { v, at } once the grown-up's welcome (src/screens/onboarding.js) has been gone through.
  // null: no choice is saved for this switch, so the game's own start decides (G.isOn, src/feedback.js). A save from
  // before 2026-12-28 (no `chosen`) holds a false for these five, touched or not: it counts as untouched.
  var FALSE_UNTOUCHED = ['ambience', 'still', 'slips', 'finish', 'ask'];
  var PLACES = 5; // player places
  function blank() { return { settings: defaults(), last: 0, profiles: [null, null, null, null, null] }; }
  function load() {
    if (FRESH) return blank();
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!d || typeof d !== 'object') return blank();
      var s = defaults(); Object.keys(s).forEach(function (k) { if (d.settings && d.settings[k] != null) s[k] = d.settings[k]; });
      if (!d.settings || !d.settings.chosen) FALSE_UNTOUCHED.forEach(function (k) { if (s[k] === false) s[k] = null; });
      d.settings = s;
      if (!Array.isArray(d.profiles)) d.profiles = [];
      while (d.profiles.length < PLACES) d.profiles.push(null);
      d.profiles = d.profiles.slice(0, PLACES).map(function (p) { return p && p.starter ? fixProfile(p) : null; });
      d.last = d.last | 0;
      if (d.last >= PLACES || !d.profiles[d.last]) d.last = Math.max(0, d.profiles.findIndex(Boolean));
      return d;
    } catch (e) { return blank(); }
  }
  function fixProfile(p) {
    p.dex = p.dex || {}; p.away = p.away || {}; p.stats = p.stats || { battles: 0, minutes: {} };
    p.stats.minutes = p.stats.minutes || {}; p.sparks = p.sparks | 0; p.dayOffset = p.dayOffset | 0; p.limitMin = p.limitMin | 0;
    // play notes 4: the steps he has watched the wild one think through, by step id (an old save starts with none)
    if (!p.watched || typeof p.watched !== 'object' || Array.isArray(p.watched)) p.watched = {};
    migrateKraft(p);
    migrateForms(p);
    migrateTeam(p);
    migrateWorld(p);
    return p;
  }
  // round 2: a team of three and strength points. An old save keeps what it earned (SPEC-2.md section 4).
  function migrateTeam(p) {
    var caughtIds = Object.keys(p.dex).filter(function (id) { var e = p.dex[id]; return id !== p.starter && e && (e.stage === 'caught' || e.stage === 'grown'); });
    if (!p.xp || typeof p.xp !== 'object') {
      p.xp = {};
      // a save from before power: the wins the old marks gave, and the forms it had are kept (p.keep), not paid for in power
      p.keep = p.keep && typeof p.keep === 'object' ? p.keep : {};
      if (p.starter) { p.xp[p.starter] = p.evolved ? OLD_MARKS.evolved : 0; if (p.evolved) p.keep[p.starter] = 5; }
      caughtIds.forEach(function (id) {
        var grown = p.dex[id].stage === 'grown';
        p.xp[id] = grown ? OLD_MARKS.grown : 0;
        if (grown) p.keep[id] = Math.max(3, p.keep[id] | 0);
      });
    }
    if (!Array.isArray(p.team)) {
      var newest = caughtIds.slice().sort(function (a, b) { return (p.dex[b].caughtDay | 0) - (p.dex[a].caughtDay | 0); });
      p.team = [p.starter].concat(newest.slice(0, 2));
    }
    while (p.team.length < 3) p.team.push(null);
    p.team = p.team.slice(0, 3).map(function (id) { return id && (id === p.starter || caughtIds.indexOf(id) >= 0) ? id : null; });
    // no doubles, and always a fighter in the middle
    p.team = p.team.map(function (id, i) { return id && p.team.indexOf(id) === i ? id : null; });
    if (!p.team[0]) { var k = p.team.findIndex(Boolean); if (k > 0) { p.team[0] = p.team[k]; p.team[k] = null; } else p.team[0] = p.starter; }
    Object.keys(p.xp).forEach(function (id) { p.xp[id] = Math.max(0, p.xp[id] | 0); });
    // the stage follows the Level: Level 3 or more is grown
    [p.starter].concat(caughtIds).forEach(function (id) {
      var e = p.dex[id]; if (!e) return;
      if (levelAt(id, p.xp[id] | 0, p) >= 3 && e.stage === 'caught') { e.stage = 'grown'; if (e.grownDay == null) e.grownDay = e.caughtDay; }
    });
    if (p.starter) p.evolved = levelAt(p.starter, p.xp[p.starter] | 0, p) >= 5;
  }

  // Power was 100 plus 5 for every right answer; now it is 1 plus 1 for every battle won. An old save keeps its
  // forms: what was grown (12 right answers) or in its next form (32) stays so, and the rest shrinks to match.
  // OLD_MARKS are the wins at which the forms came when this was written (grown at 3 wins, the next form at 8).
  var OLD_MARKS = { grown: 3, evolved: 8 };
  function migrateKraft(p) {
    if (p.kv >= 2) return;
    if (p.xp && typeof p.xp === 'object') Object.keys(p.xp).forEach(function (id) {
      var old = Math.max(0, p.xp[id] | 0), g = OLD_MARKS.grown, e = OLD_MARKS.evolved;
      p.xp[id] = old >= 32 ? e + Math.round((old - 32) / 20) : old >= 12 ? Math.min(e - 1, g + Math.floor((old - 12) / 5)) : Math.min(g - 1, Math.floor(old / 4));
    });
    p.kv = 2;
  }
  // Play notes of 2026-11-15: the forms come much later (grown at power 10, the next form at power 100). A Gromonster
  // that had already grown or changed form under the old marks keeps that form (p.keep), whatever its power is now.
  function migrateForms(p) {
    if (p.kv >= 3) return;
    p.keep = p.keep && typeof p.keep === 'object' ? p.keep : {};
    if (p.xp && typeof p.xp === 'object') Object.keys(p.xp).forEach(function (id) {
      var w = Math.max(0, p.xp[id] | 0), had = w >= OLD_MARKS.evolved ? 5 : w >= OLD_MARKS.grown ? 3 : 0;
      if (had) p.keep[id] = Math.max(had, p.keep[id] | 0);
    });
    if (p.evolved && p.starter) p.keep[p.starter] = 5;
    p.kv = 3;
  }

  // milestone 1, slice 2: regions open by team power and stay open; one new friend a day from those beaten today.
  // An old save keeps every region where it already has a friend, and the slipped-away list is gone.
  function migrateWorld(p) {
    var had = Array.isArray(p.opened) ? p.opened : [];
    var keep = ['bay'];
    if (!G.regions) had.forEach(function (r) { if (keep.indexOf(r) < 0) keep.push(r); });
    else Object.keys(G.regions).forEach(function (r) {
      var friend = Object.keys(p.dex).some(function (id) { var c = G.creatures && G.creatures[id]; return c && !c.starter && c.region === r && (p.dex[id].stage === 'caught' || p.dex[id].stage === 'grown'); });
      if (had.indexOf(r) >= 0 || friend) if (keep.indexOf(r) < 0) keep.push(r);
    });
    p.opened = keep;
    p.away = {};
    if (!p.dayLog || typeof p.dayLog !== 'object' || !Array.isArray(p.dayLog.beaten)) p.dayLog = null;
    delete p.daily;
  }

  // ---------- team, Level and strength ----------
  // battles won; the Level itself is never shown. The forms change at Level 3 (grown, power 10), Level 5 (the next form,
  // power 100) and Level 7 (a third form at power 500, for when its pictures exist).
  G.LEVEL_XP = [0, 3, 9, 39, 99, 249, 499];
  function levelNum(xp) { var n = 0; G.LEVEL_XP.forEach(function (t) { if (xp >= t) n++; }); return Math.max(1, n); }
  // the Level of one Gromonster at a given number of wins: never under a form it already had (p.keep)
  function levelAt(id, xp, p) { p = p || G.profile; return Math.max(levelNum(Math.max(0, xp | 0)), (p && p.keep && p.keep[id]) | 0); }
  G.levelAt = levelAt;
  G.levelOf = function (xp) {
    xp = Math.max(0, xp | 0);
    var L = levelNum(xp), T = G.LEVEL_XP;
    if (L >= T.length) return { level: L, into: 0, need: 0, max: true };
    return { level: L, into: xp - T[L - 1], need: T[L] - T[L - 1], max: false };
  };
  // Power, the one number a child sees: 1 to start, plus 1 for every battle that Gromonster wins (xp counts the wins).
  // Life and hits are worked out from power in the battle (G.Battle.lifeOf), so power itself can stay small.
  G.KRAFT0 = 1; G.KRAFT_STEP = 1;
  G.kraftOf = function (id, p) { return G.KRAFT0 + G.KRAFT_STEP * G.xpOf(id, p); };
  G.wildKraft = function (id) { var c = G.creatures[id] || {}; return c.kraft || G.KRAFT0; };
  // Slice 10: the power a wild one meets him at in a catch battle: its own power, or 0.9 to 1.1 times his fighter's
  // power, whichever is more. The weakest of a region sits at 0.9 and the strongest at 1.1, so the map still offers an
  // easier and a harder one. G.wildKraft stays the wild one's own power (region pacing and the long-run checks read it).
  G.MEET_LOW = 0.9; G.MEET_HIGH = 1.1;
  // the power of the strongest Gromonster on his team (the starter alone before he has a team)
  G.bestKraft = function (p) {
    p = p || G.profile; if (!p) return G.KRAFT0;
    var team = (p.team || []).filter(Boolean);
    if (!team.length && p.starter) team = [p.starter];
    return team.length ? Math.max.apply(null, team.map(function (k) { return G.kraftOf(k, p); })) : G.KRAFT0;
  };
  // 2026-12-04, always a wild one to fight: the weakest wild one on his map never meets him above the power of his
  // strongest Gromonster. A child who misses a lot can fall behind the world's pace, with every wild one on the map
  // stronger than his team; then the weakest comes down to his level, so there is one he can fight. The map's pill and
  // the battle both read this power. It is worked out from the save each time, so the same save gives the same powers.
  // whether a GroMonster's own subject is worth a badge: only while it can give tasks from it and there is more than one
  // subject on (a teacher can choose only maths, grown-ups' page)
  G.showsPower = function (id) {
    var c = G.creatures[id], on = null;
    if (!c || !c.power) return false;
    try { on = G.brain && G.brain.topics ? G.brain.topics() : null; } catch (e) { console.error(e); }
    return !on || (on.length > 1 && on.indexOf(c.power) >= 0);
  };
  G.metKraft = function (id, p) {
    p = p || G.profile;
    var own = G.wildKraft(id), c = G.creatures[id];
    if (!p || !c) return own;
    var lead = (p.team && p.team[0]) || p.starter;
    var mine = G.wildIds(p).filter(function (w) { return G.creatures[w].region === c.region; })
      .sort(function (a, b) { return G.wildKraft(a) - G.wildKraft(b) || (a < b ? -1 : a > b ? 1 : 0); });
    var r = mine.indexOf(id), n = mine.length;
    var share = n > 1 ? G.MEET_LOW + (G.MEET_HIGH - G.MEET_LOW) * r / (n - 1) : 1;
    var at = Math.max(own, Math.round(G.kraftOf(lead, p) * share));
    // an epic or legendary one is a match for his whole team: an epic one he beats when he does well, a legendary one is
    // even at best (G.Battle.powerFor). Both are a little weaker for each time they have beaten him (Steve, 2026-12-27)
    var tier = tierOf(id);
    if (tier >= 3 && G.Battle && G.Battle.powerFor) {
      var tired = G.trail(p).tired[id] | 0;
      return Math.max(G.KRAFT0, Math.round(Math.max(own, G.Battle.powerFor(G.fighters(p), tier === 4 ? 1 : 1.25)) * Math.pow(0.94, tired)));
    }
    if (G.wildOnMap(null, p)[0] === id) at = Math.min(at, Math.max(G.KRAFT0, G.bestKraft(p)));
    return at;
  };
  // Slice 10: the order he met the wild ones in (a battle he leaves counts), so the map's next adventure is the one he
  // met least recently and the same one stops coming back
  G.noteMet = function (id, p) {
    p = p || G.profile; if (!p || !id) return;
    if (!p.met || typeof p.met !== 'object') p.met = {};
    p.metN = (p.metN | 0) + 1;
    p.met[id] = p.metN;
  };
  G.metOrder = function (id, p) { p = p || G.profile; return (p && p.met && p.met[id]) | 0; };
  // the team as the battle wants it: the fighter first, each with its picture id and its power
  G.fighters = function (p) {
    p = p || G.profile;
    var ids = (p.team || []).filter(Boolean);
    if (!ids.length) ids = [p.starter];
    return ids.map(function (id) { return { id: G.formId(p, id), baseId: id, kraft: G.kraftOf(id, p) }; });
  };
  // the two form marks as power: grown at Level 3, the next form at Level 5 (the Level itself is never shown)
  G.GROW_KRAFT = G.KRAFT0 + G.KRAFT_STEP * G.LEVEL_XP[2];
  G.EVOLVE_KRAFT = G.KRAFT0 + G.KRAFT_STEP * G.LEVEL_XP[4];
  G.isGrown = function (id, p) { return G.levelFor(id, p) >= 3; };
  // team power: the power of everyone on the team added up. It opens the next region.
  G.teamKraft = function (p) {
    p = p || G.profile; if (!p) return 0;
    return (p.team || []).filter(Boolean).reduce(function (a, id) { return a + G.kraftOf(id, p); }, 0);
  };
  G.energyFor = function (level) { return level >= 8 ? 6 : level >= 5 ? 5 : level >= 3 ? 4 : 3; };
  G.xpOf = function (id, p) { p = p || G.profile; return (p && p.xp && p.xp[id]) | 0; };
  G.levelFor = function (id, p) { return levelAt(id, G.xpOf(id, p), p); };
  // the picture id to show for a base id: the evolved form at Level 5 or more
  G.formId = function (p, baseId) {
    p = p || G.profile; if (!baseId) return null;
    var c = G.creatures && G.creatures[baseId];
    return c && c.evolvesTo && G.levelFor(baseId, p) >= 5 ? c.evolvesTo : baseId;
  };
  G.onTeam = function (id, p) { p = p || G.profile; return !!p && !!id && (p.team || []).indexOf(id) >= 0; };
  // every Gromonster the child can put on the team: the starter and every caught wild one
  G.friendIds = function (p) {
    p = p || G.profile; if (!p) return [];
    return [p.starter].concat(G.wildIds(p).filter(function (id) { return G.isCaught(id, p); }));
  };
  G.data = load();
  G.settings = G.data.settings;
  // The guardian of each region (src/guardian.js, 2026-12-28): ?guardian=1 turns it on for this visit, as ?tree=1 does
  // (where core.js lets an address switch things on: this Mac and the test address). Off: nothing about it is saved.
  G.guardianOn = LOCAL && (G.everything || qs.get('guardian') === '1' || /^guardian-/.test(G.trying || ''));
  // The one answer to "is it on?", for the game and for the grown-ups' page alike: what a grown-up chose there, else what
  // the game starts with (FROM_START), else what the address or a try link turned on for this visit, else off.
  var ON_BY_ADDRESS = { slips: 'slips', finish: 'finish', ask: 'ask', lineTurns: 'lineTurns', guardian: 'guardianOn', tree: 'treeOn', ambience: 'everything' };
  // Two things are still being tried out (not yet confirmed by Steve): the guardians, and "What I can now" in the tree
  // house. Number line in battles (lineTurns) is now offered as an opt-in Parent Settings switch (off by default) while
  // the standalone Number Line mini-game is open for everyone in the Play Place.
  var TRIAL = { guardian: 1, tree: 1 };
  var FROM_START = { fireCamp: 1, ask: 1 };   // on until a grown-up says no (chosen 2026-12-28, not yet confirmed by Steve)
  G.testPlace = LOCAL;
  G.offered = function (k) { return LOCAL || !TRIAL[k]; };
  G.isOn = function (k) { if (!G.offered(k)) return false; return G.settings[k] != null ? !!G.settings[k] : !!FROM_START[k] || !!G[ON_BY_ADDRESS[k]]; };
  G.setOn = function (k, on) { G.settings[k] = !!on; G.save(); };
  // The camp by the fire (screens/camp3d.js) is the game's camp, for everybody. The way back to the tree house, also in the published
  // game: ?camp=old for this visit, ?camp=old&keep=1 for this tablet from now on (?camp=fire&keep=1 brings the fire back). It
  // needs the 3D cast and the painted screens. The try links about the tree house itself show the tree house.
  var campArg = qs.get('camp'), HOUSE_LINK = /^(new-camp|tree-.*)$/.test(G.trying || '');
  if (campArg !== 'old' && campArg !== 'fire' && campArg !== '3d') campArg = HOUSE_LINK ? 'old' : null;
  if (campArg && qs.get('keep') === '1' && !FRESH) G.settings.fireCamp = campArg !== 'old';   // written with the next save
  G.fireCamp = function () { return G.cast3d && G.screensNew && (campArg ? campArg !== 'old' : G.isOn('fireCamp')); };
  // Campsite items were removed (2026-12-30); G.campHome stays false while G.campRoom keeps the Trophy Tent on in the fire camp.
  // &room=0: the tent opens the Gromodex directly, not the Trophy Tent
  G.campHome = function () { return false; };
  G.campRoom = function () { return G.fireCamp() && qs.get('room') !== '0'; };
  if (G.LANGS.indexOf(G.settings.lang) < 0) G.settings.lang = 'da';
  // a game set to a parked language plays in Danish (with no button to switch back it would be stuck in English), but
  // its saved choice is kept, so it opens in English again once the language comes back (Codex review of the answers)
  G.lang = G.LANGS_SHOWN.indexOf(G.settings.lang) >= 0 ? G.settings.lang : (G.LANGS_SHOWN[0] || 'da');
  G.profile = null; G.slot = -1; G.brain = null;

  G.save = function () {
    if (G.profile && G.brain && G.brain.toJSON) { try { G.profile.brain = G.brain.toJSON(); } catch (e) { console.error(e); } }
    if (MEM_ONLY) return;
    try { localStorage.setItem(KEY, JSON.stringify(G.data)); } catch (e) { /* storage full or blocked: play on */ }
  };

  // keep: play in l without saving it as the grown-up's choice (start-up, when the saved one is parked)
  G.setLang = function (l, keep) {
    if (G.LANGS.indexOf(l) < 0) return;
    G.lang = l;
    if (!keep) G.settings.lang = l;
    document.documentElement.lang = l;
    if (G.brain && G.brain.setLang) { try { G.brain.setLang(l); } catch (e) { console.error(e); } }
    G.save();
  };
  G.applyStill = function () {
    var sys = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.documentElement.classList.toggle('still', G.settings.still != null ? !!G.settings.still : !!sys);   // the switch wins over the tablet's own setting
  };
  G.isStill = function () { return document.documentElement.classList.contains('still'); };

  // ---------- days ----------
  function calendarDay() {
    var n = new Date(), a = new Date(n.getFullYear(), n.getMonth(), n.getDate()), b = new Date(2026, 0, 1);
    return Math.round((a - b) / 86400000);
  }
  G.today = function () { return calendarDay() + (G.profile ? (G.profile.dayOffset | 0) : 0); };
  // a game day as a short date in the current language (the test offset is taken out)
  G.dayDate = function (day) {
    if (day == null) return '';
    var d = new Date(2026, 0, 1 + day - (G.profile ? G.profile.dayOffset | 0 : 0));
    try { return d.toLocaleDateString(G.LOCALE[G.lang], { day: 'numeric', month: 'long' }); } catch (e) { return d.toDateString(); }
  };

  // ---------- profiles ----------
  G.createBrain = function () {
    G.brain = null;
    if (!G.profile || !G.Brain || !G.Brain.create) return;
    try { G.brain = G.Brain.create(G.profile.brain || null, { grade: G.profile.grade, lang: G.lang, levels: G.profile.levels || null, subject: G.settings.subject || null }); }
    catch (e) { console.error('Brain.create failed', e); G.brain = null; }
  };
  G.openProfile = function (slot) {
    var p = G.data.profiles[slot]; if (!p) return false;
    G.slot = slot; G.profile = p; G.data.last = slot;
    migrateWorld(p); G.openRegions(p); // the regions are known by now, also for a save loaded before they were
    G.createBrain(); G.ensureDaily(); G.save();
    return true;
  };
  G.closeProfile = function () { G.save(); G.profile = null; G.slot = -1; G.brain = null; };
  G.freeSlot = function () { return G.data.profiles.indexOf(null); };
  G.newProfile = function (o) {
    var slot = G.freeSlot(); if (slot < 0) slot = 0;
    var day = calendarDay();
    var p = fixProfile({
      name: '', grade: o.grade | 0, levels: o.levels || null, starter: o.starter, evolved: false, created: day, sparks: 0,
      dex: {}, away: {}, daily: null, brain: null, stats: { battles: 0, minutes: {} },
      introDone: false, dayOffset: 0, limitMin: 0, team: [o.starter, null, null], xp: {}, opened: ['bay'], dayLog: null, kv: 3, keep: {}, watched: {}
    });
    p.xp[o.starter] = 0;
    p.dex[o.starter] = { stage: 'caught', metDay: day, caughtDay: day, grownDay: null };
    G.data.profiles[slot] = p;
    G.slot = slot; G.profile = p; G.data.last = slot;
    G.createBrain(); G.save();
    return p;
  };
  G.profileName = function (p, slot) { return (p && p.name) || G.t('ranger', { n: (slot | 0) + 1 }); };
  // the fighter's picture now (team[0], its evolved form at Level 5)
  G.partnerId = function (p) {
    p = p || G.profile; if (!p) return null;
    return G.formId(p, (p.team && p.team[0]) || p.starter);
  };
  G.stageOf = function (id, p) { p = p || G.profile; var e = p && p.dex[id]; return e ? e.stage : null; };
  G.isCaught = function (id, p) { var s = G.stageOf(id, p); return s === 'caught' || s === 'grown'; };
  G.wildIds = function (p) { return Object.keys(G.creatures || {}).filter(function (id) { var c = G.creatures[id]; return !c.starter && !c.baseOf && (G.cast3d || !c.only3d || G.isCaught(id, p)); }); };
  // ---------- regions: team power opens the next one, and an opened region stays open ----------
  G.regionOrder = function () { return Object.keys(G.regions || {}); };
  G.unlocked = function (regionId, p) { p = p || G.profile; return !!p && !!G.regions[regionId] && (p.opened || []).indexOf(regionId) >= 0; };
  // the first region not open yet, or null when all are open
  G.nextRegion = function (p) {
    p = p || G.profile; if (!p) return null;
    return G.regionOrder().filter(function (r) { return !G.unlocked(r, p); })[0] || null;
  };
  // open every region, in order, that the team's power reaches now; returns the ones that just opened.
  // It also keeps the highest team power reached (p.peak), so a wild one that has shown on the map stays when a swap
  // makes the team weaker, the way an opened region stays open (2026-11-29). Called after every win, swap and load.
  G.openRegions = function (p) {
    p = p || G.profile; if (!p) return [];
    var tk = G.teamKraft(p), out = [], r;
    if (tk > (p.peak | 0)) p.peak = tk;
    // a save from before p.peak: the regions it has open say the team was at least that strong once
    (p.opened || []).forEach(function (o) { var n = G.regions[o] && G.regions[o].need; if (n > (p.peak | 0)) p.peak = n; });
    while ((r = G.nextRegion(p)) && G.regions[r].need <= tk) { p.opened.push(r); out.push(r); }
    return out;
  };

  // ---------- today: the wild ones he beat, and the one he picked as a friend ----------
  G.ensureDaily = function () {
    var p = G.profile; if (!p || !G.creatures) return null;
    var d = G.today();
    if (!p.dayLog || p.dayLog.day !== d) { p.dayLog = { day: d, beaten: [], friend: null }; G.save(); }
    return p.dayLog;
  };
  // the wild ones on the map now: every one in an open region that is not a friend yet, the weakest first.
  // A wild one with its own mark (`appears`, data/creatures.js) shows once team power has reached it (now or before,
  // p.peak), and one he has met in a battle stays (not one met as a visitor, below), so a weaker team after a swap never
  // hides one (2026-11-29, question 1).
  function dueWild(p) {
    var tk = Math.max(G.teamKraft(p), p.peak | 0);
    return G.wildIds(p).filter(function (id) {
      var c = G.creatures[id], e = p.dex[id];
      return G.unlocked(c.region, p) && !G.isCaught(id, p) && (!c.appears || tk >= c.appears || (!!e && !e.visit));
    }).sort(function (a, b) { return G.wildKraft(a) - G.wildKraft(b) || (a < b ? -1 : a > b ? 1 : 0); });
  }
  // a wild one that is out by the world's pace: he may pick it as a friend once he has beaten it
  G.isDue = function (id, p) { p = p || G.profile; return !!p && dueWild(p).indexOf(id) >= 0; };
  // 2026-12-04 (Steve: "Make it 0 days"): on a day when no wild one is out by the world's pace (a child ahead of the
  // pace has made friends of every one in the open regions), the next one to come visits: the weakest wild one that is
  // not a friend yet, from a region not open yet or before its own mark. He can fight it (it is the weakest on his map,
  // so it meets him at most at his strongest's power, G.metKraft) and every win gives power, but it can not be picked
  // as a friend until it is out by the pace (G.isDue), so the wild ones still last about a month.
  G.visitorOf = function (p) {
    p = p || G.profile; if (!p || dueWild(p).length) return null;
    return G.wildIds(p).filter(function (id) { return !G.isCaught(id, p); })
      .sort(function (a, b) { return G.wildKraft(a) - G.wildKraft(b) || (a < b ? -1 : a > b ? 1 : 0); })[0] || null;
  };
  G.wildOnMap = function (regionId, p) {
    p = p || G.profile; if (!p) return [];
    var list = dueWild(p);
    if (!list.length) { var v = G.visitorOf(p); if (v) list = [v]; }
    return regionId ? list.filter(function (id) { return G.creatures[id].region === regionId; }) : list;
  };
  // The map shows two wild ones, three when an epic or legendary one is out (Steve, 2026-12-27: "maybe two maximum
  // three", and "the legendary actually is very difficult to get"). How often a tier comes is counted in wins, and every
  // win counts, also against a friend. The wins stay from day to day: no luck, and nothing is ever lost.
  //  common: always.  rare: 8 wins after the last one joined.  epic: 25.  legendary: 120, and it joins only after he has
  //  beaten it on 3 different days (LEGEND_DAYS). One that is out stays out until it is his friend.
  // When fewer than two common ones are left to beat today, friends he has not got on the team come out to train (`spar`), so there is always one he
  // can win and a rare one stays rare. What is out by the world's pace (G.isDue) is as before; this only holds back more.
  // Returns { ids, spar: the ids that are friends, special: the epic or legendary one or null,
  //   legend: { id, out, won, need } or null: wins until the next legendary one, or, once out, the days he has beaten it }.
  G.TIER_WINS = { 2: 8, 3: 25, 4: 120 }; G.LEGEND_DAYS = 3;
  function tierOf(id) { return G.tierOf ? G.tierOf(id) : 1; }
  // the wins he has towards each tier. A save from before this starts with the wins it already has.
  G.trail = function (p) {
    p = p || G.profile;
    if (!p.trail || typeof p.trail !== 'object') {
      var n = Object.keys(p.xp || {}).reduce(function (sum, id) { return sum + (p.xp[id] | 0); }, 0);
      p.trail = { 2: Math.min(n, G.TIER_WINS[2]), 3: Math.min(n, G.TIER_WINS[3]), 4: Math.min(n, G.TIER_WINS[4]), days: {}, tired: {} };
    }
    if (!p.trail.days) p.trail.days = {}; if (!p.trail.tired) p.trail.tired = {};
    return p.trail;
  };
  // the days he has beaten this legendary one on
  function legendDays(id, p) { var e = G.trail(p).days[id]; return e ? e.n | 0 : 0; }
  // won over already, on a day that had its friend: it waits at camp (G.friendChoices)
  G.legendReady = function (id, p) { p = p || G.profile; return tierOf(id) === 4 && !G.isCaught(id, p) && legendDays(id, p) >= G.LEGEND_DAYS; };
  // whether a win now makes this one a friend to pick: a legendary one needs its last day
  G.canJoin = function (id, p) {
    p = p || G.profile; if (!G.isDue(id, p)) return false;
    if (tierOf(id) < 4) return true;
    var e = G.trail(p).days[id];
    return (e ? (e.n | 0) + (e.day === G.today() ? 0 : 1) : 1) >= G.LEGEND_DAYS;
  };
  // after a battle: every win is one more towards each tier; a legendary one counts the days. An epic or legendary one is a
  // little more tired for each time it beat him, so also a child who misses a lot gets there in the end
  function noteTrail(id, won, lost, p) {
    var t = G.trail(p), d = G.today();
    if (won) [2, 3, 4].forEach(function (k) { t[k] = Math.min(G.TIER_WINS[k], (t[k] | 0) + 1); });
    if (G.isCaught(id, p)) return;
    // it beat him today: the map points him to another one next (map.js)
    if (lost && p.dayLog) { var l = p.dayLog.lost || (p.dayLog.lost = []); if (l.indexOf(id) < 0) l.push(id); }
    if (tierOf(id) < 3) return;
    if (won && tierOf(id) === 4) { var e = t.days[id] || (t.days[id] = { n: 0, day: null }); if (e.day !== d) { e.n++; e.day = d; } }
    else if (lost) t.tired[id] = (t.tired[id] | 0) + 1;
  }
  G.mapWild = function (p) {
    p = p || G.profile;
    if (!p) return { ids: [], spar: [], special: null, legend: null };
    var trail = G.trail(p), due = dueWild(p), all = G.wildOnMap(null, p), dl = p.dayLog && p.dayLog.day === G.today() ? p.dayLog : null, beaten = (dl && dl.beaten) || [];
    function fresh(id) { return beaten.indexOf(id) < 0 && !G.legendReady(id, p); }
    function out(t) { return trail[t] >= G.TIER_WINS[t] ? due.filter(function (id) { return tierOf(id) === t; }).sort(function (a, b) { return legendDays(b, p) - legendDays(a, p); })[0] || null : null; }
    function red(id) { return !!(G.Battle && G.Battle.outlook) && G.Battle.outlook(G.fighters(p), G.metKraft(id, p)) === 'red'; }
    // the common ones: first the weakest, so one is always within his reach, then one from the place that opened last, so
    // a new place has somebody new in it at once (with 109 GroMonsters each place has several)
    var common = all.filter(function (id) { return tierOf(id) === 1; }), order = G.regionOrder();
    var news = common.filter(fresh).slice(1).sort(function (a, b) { return order.indexOf(G.creatures[b].region) - order.indexOf(G.creatures[a].region) || G.wildKraft(a) - G.wildKraft(b); })[0];
    if (news && G.cast3d) { common = common.filter(function (id) { return id !== news; }); common.splice(common.indexOf(common.filter(fresh)[0]) + 1, 0, news); }
    var spar = G.wildIds(p).filter(function (id) { return G.isCaught(id, p) && (p.team || []).indexOf(id) < 0 && tierOf(id) < 3; })
      .sort(function (a, b) { return G.metOrder(a, p) - G.metOrder(b, p) || G.wildKraft(a) - G.wildKraft(b); });
    var easy = common.filter(fresh).concat(spar, common.filter(function (id) { return !fresh(id); }));
    if (!easy.length) easy = all.slice(0, 1);
    var ids = easy.slice(0, 1), rare = out(2), second = rare && ids[0] !== rare ? rare : easy[1];
    if (second) ids.push(second);
    var special = [out(4), out(3)].filter(function (id) { return id && ids.indexOf(id) < 0; })
      .sort(function (a, b) { return (fresh(b) - fresh(a)) || (red(a) - red(b)) || (tierOf(b) - tierOf(a)); })[0] || null;
    if (special) ids.push(special);
    // never only ones that are far too strong: the weakest one meets him at his own power (G.metKraft)
    if (all.length && ids.every(function (id) { return !G.isCaught(id, p) && red(id); }) && ids.indexOf(all[0]) < 0) ids[0] = all[0];
    var l = out(4), next = l || G.wildIds(p).filter(function (id) { return tierOf(id) === 4 && !G.isCaught(id, p); })[0] || null;
    var shown = !!l && (ids.indexOf(l) >= 0 || !fresh(l) || legendDays(l, p) > 0); // an epic one he can beat may stand in its place for now
    return { ids: ids, spar: ids.filter(function (id) { return G.isCaught(id, p); }), special: special,
      legend: next ? { id: next, out: shown, won: shown ? Math.min(G.LEGEND_DAYS, legendDays(l, p)) : trail[4], need: shown ? G.LEGEND_DAYS : G.TIER_WINS[4] } : null };
  };
  G.lostToday = function (id) { var dl = G.ensureDaily(); return !!dl && (dl.lost || []).indexOf(id) >= 0; };
  G.beatenToday = function (id) { var dl = G.ensureDaily(); return !!dl && dl.beaten.indexOf(id) >= 0; };
  // who he can pick as today's friend: those he beat today that are still wild. Empty once he has picked.
  G.friendChoices = function () {
    var dl = G.ensureDaily(); if (!dl || dl.friend) return [];
    // a visitor (G.visitorOf) never goes on this list (applyOutcome); the check also keeps an older save's list honest
    // a legendary one won over on a day that already had its friend is there to pick the next day
    var ready = G.wildIds().filter(function (id) { return tierOf(id) === 4 && dl.beaten.indexOf(id) < 0 && legendDays(id, G.profile) >= G.LEGEND_DAYS; });
    return dl.beaten.concat(ready).filter(function (id) { return G.creatures[id] && !G.isCaught(id) && G.isDue(id) && (tierOf(id) < 4 || legendDays(id, G.profile) >= G.LEGEND_DAYS); });
  };
  G.friendToday = function () { var dl = G.ensureDaily(); return dl ? dl.friend : null; };
  // he picks one: it becomes a friend, takes the first empty place on the team, and its power may open a region
  G.pickFriend = function (id) {
    var p = G.profile, d = G.today();
    if (G.friendChoices().indexOf(id) < 0) return null;
    var e = p.dex[id];
    p.dex[id] = { stage: 'caught', metDay: e && e.metDay != null ? e.metDay : d, caughtDay: d, grownDay: null };
    if (p.xp[id] == null) p.xp[id] = 0;
    var joined = p.team.indexOf(null);
    if (joined >= 0) p.team[joined] = id;
    p.dayLog.friend = id;
    if (tierOf(id) > 1) G.trail(p)[tierOf(id)] = 0; // the next one of its tier takes new wins
    var from = G.teamKraft(p) - (joined >= 0 ? G.kraftOf(id, p) : 0);
    var opened = G.openRegions(p);
    G.save();
    G.plog('friend', { friend: id, joined: joined, team_power: G.teamKraft(p), opened: opened });
    return { id: id, joined: joined, teamFrom: from, teamTo: G.teamKraft(p), opened: opened };
  };
  G.dailyDone = function () { return !!G.friendToday(); };

  // ---------- the grown-up's yes or no to play data ----------
  // The one way to turn it on or off: the welcome and the grown-ups' page both come here. A yes is written down with its
  // time and makes the family's code; a no stops at once and empties what waits. The code stays on this device
  // after a no. A yes that is already written down is left as it is: the same answer again is not a new one
  var CODE_SIGNS = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // 31: none that can be read as another (0 O, 1 I L)
  function newCode() {
    var s = '', b = new Uint8Array(1);
    while (s.length < 12) { crypto.getRandomValues(b); if (b[0] < 248) s += CODE_SIGNS[b[0] % 31]; }   // 248 = 8 x 31: every sign equally often
    return s.replace(/(.{4})(?=.)/g, '$1-');
  }
  // which text a yes was given to, written down with it. It decides nothing: a yes to an older text stands and nobody is asked
  // again (Steve, 2027-01-01: he told the families himself). 1 (2026-12-30): play data. 2 (2027-01-01): the children's notes too
  var CONSENT_V = 2;
  // a player gets another name, or is deleted: the one before is still a name to take out of a text
  G.nameGone = function (name) {
    var n = String(name || '').trim(), had = Array.isArray(G.settings.oldNames) ? G.settings.oldNames : [];
    if (n && had.indexOf(n) < 0) G.settings.oldNames = had.concat(n).slice(-60);
  };
  G.setPlayData = function (yes) {
    var s = G.settings;
    if (yes && s.playData === true && s.consent && s.familyCode) return;
    if (!yes || s.playData !== true) s.posthog = false;   // a yes is a yes to play data only, never to the PostHog mirror
    s.playData = !!yes; s.consent = yes ? { v: CONSENT_V, at: Date.now() } : null;
    if (yes && !s.familyCode) s.familyCode = newCode();
    G.save();
    try { if (G.playlog && G.playlog.setOn) G.playlog.setOn(!!yes); } catch (e) { /* the log never breaks the page */ }
    if (yes) G.plog('consent', { v: s.consent.v });   // the yes itself, with the family's code on its row. A no sends nothing
  };
  // the welcome comes by itself only on a device nobody has played on. ?onboard=0: not in this visit (tests, films)
  G.firstVisit = function () { return !FRESH && !G.fast && qs.get('onboard') !== '0' && !G.settings.onboard && !G.data.profiles.some(Boolean); };

  // ---------- play time and the daily limit ----------
  // the timer a grown-up sets in the welcome or on the grown-ups' page: for this visit only, never saved, for whoever plays. What
  // the child sees of it is in screens/timeup.js. The player's own daily limit is another thing, and it wins (G.timeUp)
  var visit = null, SOON = 5 * 60000;   // { min, left, warned, said }: minutes asked for, milliseconds left, "Snart pause" shown, the last line said
  G.setVisitTimer = function (min) { visit = min > 0 ? { min: min, left: min * 60000, warned: false, said: false } : null; };
  G.visitMinutes = function () { return visit ? visit.min : 0; };
  G.visitLeft = function () { return visit ? Math.max(0, visit.left) : null; };
  // more time, also when it is up. Five minutes or less are not "Snart pause" at once; with more it comes again.
  // A new timer of five minutes tells him at once: he does not know of it yet
  G.addVisit = function (min) {
    if (!visit) { if (min > 0) G.setVisitTimer(min); return; }
    if (min < 0) { visit.left = Math.max(Math.min(visit.left, SOON), visit.left + min * 60000); return; }   // less time never ends the play: five minutes stay
    visit.left = Math.max(0, visit.left) + min * 60000; visit.warned = visit.left <= SOON; visit.said = false;
  };
  // true the first time only
  G.visitWarn = function () { if (!visit || visit.warned) return false; visit.warned = true; return true; };
  G.visitSaid = function () { if (!visit || visit.said) return false; visit.said = true; return true; };
  G.timeUp = function () { return !!visit && visit.left <= 0 && !!G.profile && !G.limitReached(); };
  var playMs = 0, lastTick = Date.now();
  setInterval(function () {
    var now = Date.now(), dt = now - lastTick; lastTick = now;
    if (document.hidden || dt > 60000 || curName === 'parent' || curName === 'onboarding' || curName === 'timeup') return;   // a grown-up reading is not play time, nor is the page when time is up
    if (!G.profile) return;   // nobody plays on the title
    if (visit) visit.left -= dt;
    playMs += dt;
    if (playMs >= 60000) {
      playMs -= 60000;
      var m = G.profile.stats.minutes, d = G.today(); m[d] = (m[d] || 0) + 1; G.save();
    }
  }, 5000);
  G.minutesOn = function (day) { return (G.profile && G.profile.stats.minutes[day]) || 0; };
  G.limitReached = function () {
    var p = G.profile; if (!p) return false;
    if (!p.limitMin) return false;
    var d = G.today(), extra = p.extra && p.extra.day === d ? p.extra.min : 0;
    return G.minutesOn(d) >= p.limitMin + extra;
  };

  // ---------- after a battle ----------
  G.applyOutcome = function (o, ctx) {
    var p = G.profile, d = G.today(); ctx = ctx || {};
    o = o || {};
    var w = o.wildId || ctx.wildId, res = o.result || 'quit';
    var dl = G.ensureDaily();
    var teamFrom = G.teamKraft(p);
    p.sparks += Math.max(0, Math.round(+o.sparks || 0)); // kept for the grown-ups' page; the child no longer sees sparks
    var e = p.dex[w], due = G.isDue(w, p);
    if (!e) p.dex[w] = e = { stage: 'met', metDay: d, caughtDay: null, grownDay: null };
    // a visitor met before it is out keeps that mark, so meeting it does not bring it out early (G.visitorOf)
    if (e.stage === 'met' && ctx.mode !== 'intro' && !due) e.visit = 1;
    var newFriend = null;
    if (res === 'caught') {
      // only the first battle ends in a friend by itself (won on any try); it is that day's friend
      if (e.stage === 'met') { p.dex[w] = { stage: 'caught', metDay: e.metDay != null ? e.metDay : d, caughtDay: d, grownDay: null }; newFriend = w; }
      if (!dl.friend) dl.friend = w;
    } else if (res === 'won' && ctx.mode !== 'train' && !G.isCaught(w, p) && due) {
      // a visitor (G.visitorOf) is beaten for power only: it is not out by the world's pace when the battle starts, so
      // it can not be picked, also when this win's power brings it out (the card after the win said so; battle.js)
      if (dl.beaten.indexOf(w) < 0) dl.beaten.push(w);
    }
    noteTrail(w, res === 'won' || res === 'caught', res === 'slipped', p);
    // how hard the next wild one hits (src/nerve.js). A battle he left changes nothing.
    if (res === 'caught' && p.lostTo === w) p.lostTo = null;
    if (G.Nerve && ctx.mode === 'catch' && (res === 'won' || res === 'slipped')) {
      var own = G.Nerve.mine(o.records);
      p.nerve = G.Nerve.next(p.nerve, res === 'won', own.right, own.of);
      p.lostTo = res === 'slipped' ? w : p.lostTo === w ? null : p.lostTo || null;   // beaten next time: a comeback on the card
    }
    // the first battle counts as done only once Crabbi is really a friend: a lost first battle is tried again
    if (ctx.mode === 'intro' && res === 'caught') p.introDone = true;
    p.stats.battles = (p.stats.battles | 0) + 1;
    // power: +1 for the one that won the battle. The battle reports who that was (xpBy); without it the fighter gets it.
    var by = o.xpBy && typeof o.xpBy === 'object' ? o.xpBy : null;
    var countXp = res === 'won' || res === 'caught' ? 1 : 0;
    var gainXp = 0;
    var teamGain = [], grown = [], evolvedIds = [];
    (p.team || []).forEach(function (id, i) {
      if (!id) return;
      var add = by ? Math.min(1, Math.max(0, Math.round(+by[id] || 0))) : (i === 0 ? countXp : 0);
      if (!add) return;
      gainXp = Math.max(gainXp, add);
      var from = G.xpOf(id, p), to = from + add, lf = levelAt(id, from, p), lt = levelAt(id, to, p);
      p.xp[id] = to;
      teamGain.push({ id: id, place: i, from: from, to: to, kraftFrom: G.KRAFT0 + G.KRAFT_STEP * from, kraftTo: G.KRAFT0 + G.KRAFT_STEP * to, levelFrom: lf, levelTo: lt });
      var en = p.dex[id];
      if (lf < 3 && lt >= 3 && en) { en.stage = 'grown'; en.grownDay = d; grown.push(id); }
      if (lf < 5 && lt >= 5 && G.creatures[id] && G.creatures[id].evolvesTo) evolvedIds.push(id);
    });
    var evolved = false;
    if (!p.evolved && G.levelFor(p.starter, p) >= 5) { p.evolved = true; evolved = evolvedIds.indexOf(p.starter) >= 0; }
    // the first friend takes the first empty place on the team by itself
    var joined = -1;
    if (newFriend) {
      if (p.xp[w] == null) p.xp[w] = 0;
      if (!G.onTeam(w, p)) { joined = p.team.indexOf(null); if (joined >= 0) p.team[joined] = w; }
    }
    var opened = G.openRegions(p);
    G.save(); // everything is saved before any celebration plays
    // play data (slice 6): a Gromonster grew or changed form, and the first battle's friend
    grown.forEach(function (id) { G.plog('growth', { id: id, form: 'grown', power: G.kraftOf(id, p) }); });
    evolvedIds.forEach(function (id) { G.plog('growth', { id: id, form: 'evolved', to: G.formId(p, id), power: G.kraftOf(id, p) }); });
    if (newFriend) G.plog('friend', { friend: newFriend, joined: joined, first: true, team_power: G.teamKraft(p), opened: opened });
    return {
      teamFrom: teamFrom, teamTo: G.teamKraft(p), opened: opened, unlocked: opened,
      grown: grown, evolved: evolved, evolvedIds: evolvedIds, strength: gainXp, team: teamGain,
      result: res, wildId: w, newFriend: newFriend, joined: joined, mode: ctx.mode || null,
      canPick: G.friendChoices().length > 0
    };
  };

  // ---------- small helpers ----------
  // play data (slice 6, src/playlog.js): one row; never stops the game, and does nothing when the log is off
  G.plog = function (kind, data) { try { if (G.playlog && G.playlog.on) G.playlog.log(kind, data); } catch (e) { /* the log never breaks the game */ } };
  G.el = function (tag, className, html) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (html != null) e.innerHTML = html;
    return e;
  };
  G.wait = function (ms) { return new Promise(function (r) { setTimeout(r, G.fast ? ms / 12 : ms); }); };
  G.rand = function (n) { return Math.floor(Math.random() * n); };
  G.pick = function (a) { return a[G.rand(a.length)]; };
  G.shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = G.rand(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  G.scale = 1;
  G.stageXY = function (el) {
    var st = document.getElementById('stage'), r = el.getBoundingClientRect(), s = st.getBoundingClientRect();
    return { x: (r.left + r.width / 2 - s.left) / G.scale, y: (r.top + r.height / 2 - s.top) / G.scale };
  };
  // safe calls into the other parts: a missing or broken part never stops a screen
  G.sfx = function (n) { try { if (G.audio && G.audio.sfx) G.audio.sfx(n); } catch (e) { console.error(e); } };
  G.music = function (n) { try { if (G.audio && G.audio.music) G.audio.music(n); } catch (e) { console.error(e); } };
  G.aurora = function (canvas, level) {
    try { if (G.fx && G.fx.Aurora) return G.fx.Aurora(canvas, { level: level }) || null; } catch (e) { console.error(e); }
    return null;
  };
  G.weather = function (canvas, kind) {
    try { if (G.fx && G.fx.Weather) return G.fx.Weather(canvas, kind) || null; } catch (e) { console.error(e); }
    return null;
  };
  G.fxCall = function (name) {
    var args = [].slice.call(arguments, 1);
    try { if (G.fx && G.fx[name]) return G.fx[name].apply(G.fx, args); } catch (e) { console.error(e); }
    return name === 'trail' ? G.wait(400) : null;
  };
  // tap handler with a sound; data-sfx="none" keeps it quiet
  G.tap = function (el, fn, sound) {
    el.addEventListener('click', function (ev) {
      if (el.classList.contains('is-off') && !el.dataset.offOk) { G.sfx('locked'); return; }
      fn(ev);
    });
    if (sound !== undefined) el.dataset.sfx = sound;
    return el;
  };

  // the grown-ups' press-and-hold (the camp lock, and the class screen's "Vælg niveau selv"): hold the button 2 seconds
  // (its .ab-fill fills while .holding) to run done; a short tap only shows the tip and says "Hold knappen inde".
  // Returns cancel.
  G.holdButton = function (b, tip, done) {
    var timer = 0;
    b.dataset.sfx = 'none';
    function cancel() { clearTimeout(timer); timer = 0; b.classList.remove('holding'); }
    // the next screen opens while the finger is still down: the click that comes with lifting it must not press
    // whatever button now sits under the finger (step 3's "Videre" is where "Vælg niveau selv" was)
    function swallowLift() {
      function block(ev) { ev.preventDefault(); ev.stopPropagation(); }
      function lifted() { window.removeEventListener('pointerup', lifted, true); setTimeout(off, 400); }
      function off() { window.removeEventListener('click', block, true); window.removeEventListener('pointerup', lifted, true); }
      window.addEventListener('click', block, true);
      window.addEventListener('pointerup', lifted, true);
      setTimeout(off, 10000);
    }
    b.addEventListener('pointerdown', function (ev) {
      ev.preventDefault(); b.classList.add('holding'); G.sfx('tap');
      timer = setTimeout(function () { cancel(); G.sfx('open'); swallowLift(); done(); }, G.fast ? 100 : 2000);
    });
    b.addEventListener('pointerup', function () {
      if (timer) { tip.classList.add('show'); clearTimeout(tip._t); tip._t = setTimeout(function () { tip.classList.remove('show'); }, 2200); G.say(G.t('camp.hold')); }
      cancel();
    });
    ['pointerleave', 'pointercancel'].forEach(function (e) { b.addEventListener(e, cancel); });
    return cancel;
  };

  // ---------- voice ----------
  var voices = [];
  function loadVoices() { try { voices = speechSynthesis.getVoices() || []; } catch (e) { voices = []; } }
  if (window.speechSynthesis) { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
  G.say = function (text) {
    if (!text || !G.settings.voice || !window.speechSynthesis || G.fast) return;
    var code = G.LOCALE[G.lang], pre = code.slice(0, 2);
    var v = voices.filter(function (x) { return x.lang && x.lang.replace('_', '-') === code; })[0] ||
      voices.filter(function (x) { return x.lang && (x.lang.slice(0, 2) === pre || (pre === 'nb' && x.lang.slice(0, 2) === 'no')); })[0];
    if (!v) return;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(String(text).replace(/\[en\]\s*/g, '')); u.voice = v; u.lang = v.lang; u.rate = 0.95;
      speechSynthesis.speak(u);
    } catch (e) { /* no voice: silent */ }
  };

  // ---------- icons (24 x 24, currentColor) ----------
  var I = {
    warn: '<path d="M12 2.5 23 21.5H1z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M12 9v6" stroke="#8c1414" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="18.3" r="1.8" fill="#8c1414"/>',
    home: '<path d="M3.5 11.2 12 4l8.5 7.2V20a1 1 0 0 1-1 1H15v-6.2H9V21H4.5a1 1 0 0 1-1-1z" fill="currentColor"/>',
    map: '<path d="M2.5 6.2 8.5 4l7 2.4 6-2.2v13.6l-6 2.2-7-2.4-6 2.2z" fill="currentColor"/><path d="M8.5 4v13.6M15.5 6.4V20" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>',
    book: '<path d="M3 5.2C5.8 4 8.8 4 12 5.6 15.2 4 18.2 4 21 5.2V19c-2.8-1.1-5.8-1.1-9 .6-3.2-1.7-6.2-1.7-9-.6z" fill="currentColor"/><path d="M12 5.6v14" stroke="rgba(0,0,0,.35)" stroke-width="1.6"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="15.6" r="1.7" fill="rgba(0,0,0,.4)"/>',
    spark: '<path d="M12 1.5l2.5 7.6 7.6 2.9-7.6 2.9L12 22.5l-2.5-7.6L1.9 12l7.6-2.9z" fill="currentColor"/>',
    check: '<path d="M4.5 12.5l5 5 10-11" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
    play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.7l-12-7.5A1 1 0 0 0 7 4.5z" fill="currentColor"/>',
    plus: '<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
    aurora: '<path d="M2 15c3-6 6-8 10-5s7 1 10-5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M2 20c3-5 6-6 10-3.5S19 18 22 13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" fill="currentColor"/>',
    star: '<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" fill="currentColor"/>',
    speaker: '<path d="M3.5 9.5h4l5-4.5v14l-5-4.5h-4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    close: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/>',
    eye: '<path d="M1.5 12C4 7 7.8 4.5 12 4.5S20 7 22.5 12C20 17 16.2 19.5 12 19.5S4 17 1.5 12z" fill="currentColor"/><circle cx="12" cy="12" r="4.2" fill="rgba(0,0,0,.55)"/><circle cx="13.4" cy="10.6" r="1.4" fill="#fff"/>',
    paw: '<ellipse cx="12" cy="15.5" rx="5" ry="4.2" fill="currentColor"/><circle cx="6" cy="10" r="2.2" fill="currentColor"/><circle cx="9.5" cy="6.5" r="2.2" fill="currentColor"/><circle cx="14.5" cy="6.5" r="2.2" fill="currentColor"/><circle cx="18" cy="10" r="2.2" fill="currentColor"/>',
    bolt: '<path d="M13.6 2.5L4.8 13.4h6.1l-1.5 8.1 8.8-11h-6.1z" fill="currentColor" stroke="#0b1430" stroke-width="1.7" stroke-linejoin="round"/>',
    note: '<path d="M9 17.4V5.4l10-2.2v11.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6.2" cy="17.6" rx="3.1" ry="2.6" fill="currentColor"/><ellipse cx="16.2" cy="14.6" rx="3.1" ry="2.6" fill="currentColor"/>',
    noteOff: '<g opacity=".55"><path d="M9 17.4V5.4l10-2.2v11.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6.2" cy="17.6" rx="3.1" ry="2.6" fill="currentColor"/><ellipse cx="16.2" cy="14.6" rx="3.1" ry="2.6" fill="currentColor"/></g><path d="M4 4l16 16" stroke="#ff7a7a" stroke-width="3.2" stroke-linecap="round"/>',
    letters: '<path d="M2.5 18.5L7 5.5h1.6l4.5 13M4.3 14.2h7" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 9v9.5M15.5 14a3 3 0 1 1 0 3" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    gap: '<path d="M3 7h18M3 12.500h4.500M16.500 12.500H21M3 18h11" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><rect x="9" y="9.600" width="6" height="5.800" rx="1.400" fill="currentColor"/>',
    ruler: '<g transform="rotate(-28 12 12)"><rect x="1.5" y="7.4" width="21" height="9.2" rx="1.6" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M5.6 7.6v4M9.2 7.6v2.8M12.8 7.6v4M16.4 7.6v2.8M19.4 7.6v4" stroke="currentColor" stroke-width="1.8" fill="none"/></g>',
    again: '<path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M20.6 2.6v6.2h-6.2z" fill="currentColor"/>',
    download: '<path d="M12 3.5v10.5M7 9.8l5 5 5-5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4.5 19.8h15" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>',
    del: '<path d="M8.5 5.5H20a1.5 1.5 0 0 1 1.5 1.5v10A1.5 1.5 0 0 1 20 18.5H8.5L2.5 12z" fill="currentColor"/><path d="M11.5 9.5l5 5M16.5 9.5l-5 5" stroke="rgba(0,0,0,.45)" stroke-width="2.2" stroke-linecap="round"/>',
    people: '<circle cx="8.5" cy="8" r="3.7" fill="currentColor"/><circle cx="17" cy="9.2" r="2.9" fill="currentColor"/><path d="M1.8 20c0-4 3-6.4 6.700-6.400s6.700 2.400 6.700 6.400zM16.700 20c0-2.300-.6-4.300-1.700-5.800 3.600-1 7.400 1 7.400 5.800z" fill="currentColor"/>',
    sliders: '<path d="M4 7h9M18.500 7H20M4 17h1.500M11 17h9" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><circle cx="15.700" cy="7" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/><circle cx="8.200" cy="17" r="2.600" fill="none" stroke="currentColor" stroke-width="2.400"/>',
    // regions
    volcano: '<path d="M2 21l6.5-10h7L22 21z" fill="currentColor"/><path d="M10 8c0-2 2-2 2-4M14 8c0-1.6 1.6-1.8 1.6-3.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    snow: '<path d="M12 2.5v19M3.8 7.2l16.4 9.6M3.8 16.8l16.4-9.6M9 4.5l3 2.5 3-2.5M9 19.5l3-2.5 3 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    sky: '<path d="M6.5 19a4.5 4.5 0 0 1-.6-9 6.5 6.5 0 0 1 12.4 1.6A3.8 3.8 0 0 1 18 19z" fill="currentColor"/>',
    cave: '<path d="M12 2l4 6-4 14-4-14z" fill="currentColor"/><path d="M5 9l2.4 3.5L5 20l-2.4-7.5zM19 9l2.4 3.5L19 20l-2.4-7.5z" fill="currentColor" opacity=".7"/>',
    swamp: '<path d="M3 12a9 7 0 0 1 18 0z" fill="currentColor"/><path d="M10 12v7a2 2 0 0 0 4 0v-7" fill="currentColor" opacity=".75"/><circle cx="8" cy="8.5" r="1.4" fill="rgba(0,0,0,.3)"/><circle cx="15" cy="7.5" r="1.8" fill="rgba(0,0,0,.3)"/>',
    bay: '<path d="M2 10c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-2 5-1M2 16c2.5-2.5 5-2.5 7.5 0s5 2.5 7.5 0 3.5-2 5-1" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
    forest: '<path d="M12 2l6 8h-3l4 6h-5v5h-4v-5H5l4-6H6z" fill="currentColor"/>',
    camp: '<path d="M12 3L2.5 20h19z" fill="currentColor"/><path d="M12 10l-3.5 10h7z" fill="rgba(0,0,0,.35)"/>'
  };
  // the painted kind icons: leaf, fire, water, plain
  G.elIcon = function (element) {
    var el = ['leaf', 'fire', 'water', 'plain'].indexOf(element) >= 0 ? element : 'plain';
    return '<img class="el-ico" src="assets/ui/el-' + el + '.webp" alt="" draggable="false">';
  };
  // power, the same gold pill everywhere: the battle, the map, the camp and the cards
  G.kraftPill = function (n, cls) { return '<span class="kraft-pill num ' + (cls || '') + '">' + G.icon('bolt') + '<b>' + n + '</b></span>'; };
  G.icon = function (name, cls) {
    return '<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[name] || '') + '</svg>';
  };
  // round flags, 36 x 36
  var FLAGS = {
    da: '<rect width="36" height="36" fill="#c8102e"/><rect x="10" width="5" height="36" fill="#fff"/><rect y="15.5" width="36" height="5" fill="#fff"/>',
    en: '<rect width="36" height="36" fill="#012169"/><path d="M0 0l36 36M36 0L0 36" stroke="#fff" stroke-width="7"/><path d="M0 0l36 36M36 0L0 36" stroke="#c8102e" stroke-width="2.4"/><path d="M18 0v36M0 18h36" stroke="#fff" stroke-width="10"/><path d="M18 0v36M0 18h36" stroke="#c8102e" stroke-width="6"/>'
  };
  G.flag = function (l) {
    return '<svg class="flag" viewBox="0 0 36 36" aria-hidden="true"><defs><clipPath id="fc-' + l + '"><circle cx="18" cy="18" r="18"/></clipPath></defs><g clip-path="url(#fc-' + l + ')">' + FLAGS[l] + '</g></svg>';
  };
  G.LANG_NAMES = { da: 'Dansk', en: 'English' };

  // a round home button, same place and look on every screen that has one
  G.homeButton = function (root, fn) {
    var b = G.el('button', 'btn btn-round home-btn', G.icon('home'));
    b.dataset.act = 'home'; b.setAttribute('aria-label', G.t('home'));
    G.tap(b, fn || function () { G.go('camp'); });
    root.appendChild(b); return b;
  };

  // music on or off, one tap, on every screen (how loud it is stays on the grown-ups' page)
  function paintMusic(b) {
    var on = G.settings.musicOn !== false;
    b.classList.toggle('is-muted', !on);
    b.innerHTML = G.icon(on ? 'note' : 'noteOff');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  G.setMusicOn = function (on) {
    G.settings.musicOn = !!on;
    try { if (G.audio && G.audio.setMusicOn) G.audio.setMusicOn(!!on); } catch (e) { console.error(e); }
    [].forEach.call(document.querySelectorAll('.music-btn'), paintMusic);
    G.save();
  };
  G.musicButton = function (root, where) {
    var b = G.el('button', 'btn btn-round music-btn mb-' + where);
    b.type = 'button'; b.dataset.act = 'music'; b.setAttribute('aria-label', G.t('music'));
    paintMusic(b);
    G.tap(b, function () { G.setMusicOn(G.settings.musicOn === false); });
    root.appendChild(b); return b;
  };

  // ---------- creature host ----------
  var live = [];                 // every mounted handle
  var MAX_LIVING = 6;
  function livingCount() { return live.filter(function (h) { return h._gl; }).length; }
  // a picture request cut off by a quick screen change or a flaky network gets one more try
  function loadImg(url) {
    function once() { return new Promise(function (res, rej) { var im = new Image(); im.onload = function () { res(im); }; im.onerror = rej; im.src = url; }); }
    return once().catch(function () { return new Promise(function (r) { setTimeout(r, 350); }).then(once); });
  }
  G.loadImg = loadImg;
  // after the title is up: fetch every creature and background quietly, a few at a time, so later screens never wait
  var preloaded = null;
  G.preload = function () {
    if (preloaded) return;
    preloaded = [];
    var urls = [], seen = {};
    function add(u) { if (u && !seen[u]) { seen[u] = 1; urls.push(u); } }
    (G.screensNew ? [G.fireCamp() ? 'screens/camp-fire' : 'screens/camp'].concat('screens/map') : ['camp', 'map']).concat(G.cast3d ? 'title-3d' : 'title', Object.keys(G.regions || {}).filter(function (r) { return !(G.Film && G.Film.on && G.Film.on(r)); }).map(function (r) { return G.regions[r].bg; })).forEach(function (b) { add('assets/bg/' + b + '.webp'); });
    // the creatures: only the three starters here. With 109 of them the tablet has no room for all: G.preloadCast fetches
    // his team and the ones that are out today, a list shows small pictures (G.creatureThumb), and the rest come when met
    Object.keys(G.creatures || {}).forEach(function (id) { if (G.creatures[id].starter) { add(G.creatures[id].img); add(G.creatures[id].fallbackImg); } });
    // task pictures, when the table exists: values may be a file name, a path, or {src}
    if (G.PICS && typeof G.PICS === 'object') Object.keys(G.PICS).forEach(function (k) {
      // only fetch mood pictures for the active cast
      if (!G.cast3d && k.indexOf('mood3d:') === 0) return;
      if (G.cast3d && k.indexOf('mood:') === 0 && G.PICS['mood3d:' + k.slice(5)]) return;
      var v = G.PICS[k]; v = v && typeof v === 'object' ? (v.src || v.img || v.file) : v;
      if (typeof v !== 'string' || !v) return;
      add(v.indexOf('/') >= 0 ? v : 'assets/pics/' + v + (/\.(webp|png|jpg)$/.test(v) ? '' : '.webp'));
    });
    var i = 0;
    function next() {
      if (i >= urls.length) return;
      var u = urls[i++];
      loadImg(u).then(function (im) { preloaded.push(im); }, function () { /* missing art: the silhouette covers it */ }).then(next);
    }
    for (var k = 0; k < 3; k++) next();
  };
  // the pictures of his team and of the wild ones that are out now (also the attack and the surprised picture, the first
  // two a battle shows). Called as he comes to the camp and the map; only the latest set is held.
  var castHeld = {}, castTurn = 0;
  G.preloadStop = function () { castTurn++; }; // a battle starts: it asks for its own two
  G.preloadCast = function (p) {
    p = p || G.profile; if (!p || !G.mapWild) return;
    var mine = ++castTurn, urls = [], i = 0;
    function add(u) { if (u && urls.indexOf(u) < 0) urls.push(u); }
    var ids = G.fighters(p).map(function (f) { return f.id; }).concat(G.mapWild(p).ids);
    ids.forEach(function (id) { if (G.creatures[id]) add(G.creatures[id].img); });
    ids.forEach(function (id) { var o = G.creaturePoses(id); if (o) { add(o.attack); add(o.hurt); } });
    Object.keys(castHeld).forEach(function (u) { if (urls.indexOf(u) < 0) delete castHeld[u]; }); // the old ones go first
    (function one() {
      if (mine !== castTurn) return;
      if (i >= urls.length) return;
      var u = urls[i++];
      if (castHeld[u]) { one(); return; }
      loadImg(u).then(function (im) { if (mine === castTurn) castHeld[u] = im; }, function () { /* the battle asks again */ }).then(one);
    })();
  };
  // the automatic rig: read the cut-out's shape and give it a chest that breathes, a head that sways and feet on the floor
  function autoRig(im, c) {
    var S = 64, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(im, 0, 0, S, S);
    var a = cx.getImageData(0, 0, S, S).data, top = S, bot = -1, lft = S, rgt = -1, x, y;
    var colSum = 0, colN = 0;
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) {
      if (a[(y * S + x) * 4 + 3] > 60) { if (y < top) top = y; if (y > bot) bot = y; if (x < lft) lft = x; if (x > rgt) rgt = x; }
    }
    if (bot < 0) { top = 8; bot = 56; lft = 8; rgt = 56; }
    var t = top / S, b = (bot + 1) / S, l = lft / S, r = (rgt + 1) / S, bw = r - l, bh = b - t;
    // where the head is: the middle of the solid part in the upper 45%
    for (y = top; y < top + (bot - top) * 0.45; y++) for (x = lft; x <= rgt; x++) if (a[(y * S + x) * 4 + 3] > 60) { colSum += x; colN++; }
    var hx = colN ? (colSum / colN + 0.5) / S : (l + r) / 2;
    // feet: the middle of the lowest rows
    var fs = 0, fn = 0;
    for (y = Math.max(top, bot - 3); y <= bot; y++) for (x = lft; x <= rgt; x++) if (a[(y * S + x) * 4 + 3] > 60) { fs += x; fn++; }
    var fx = fn ? (fs / fn + 0.5) / S : (l + r) / 2;
    // something sticking out on the left (a tail) at body height
    var tailN = 0, ty0 = Math.round(top + (bot - top) * 0.25), ty1 = Math.round(top + (bot - top) * 0.6), tx1 = Math.round(lft + (rgt - lft) * 0.18);
    for (y = ty0; y <= ty1; y++) for (x = lft; x <= tx1; x++) if (a[(y * S + x) * 4 + 3] > 60) tailN++;
    var hasTail = tailN > (ty1 - ty0 + 1) * (tx1 - lft + 1) * 0.3;
    // the body fills about 60% of the host, so hops and lunges stay inside the canvas
    var size = Math.max(0.6, Math.min(0.86, 0.6 / Math.max(bw, bh)));
    var off = [(0.5 - (l + r) / 2) * size, 0.32 - (b - 0.5) * size];
    var cy = (t + b) / 2;
    var bones = [
      { tag: 'head', c: [hx, t + bh * 0.3], r: bw * 0.36, ry: bh * 0.34, p: [hx, t + bh * 0.66], amp: 0.03, sp: 0.9 },
      { tag: 'part', c: [hx, t + bh * 0.06], r: bw * 0.3, ry: bh * 0.14, p: [hx, t + bh * 0.24], amp: 0.035, sp: 1.4 },
      { tag: 'chest', type: 'breath', c: [(l + r) / 2, t + bh * 0.66], r: bw * 0.38, ry: bh * 0.26, p: [fx, b], amp: 0.022, sp: 1.9 },
      { type: 'shift', c: [hx, t + bh * 0.3], r: bw * 0.3, ry: bh * 0.28, amp: 0.012 }
    ];
    if (hasTail) bones.push({ tag: 'tail', c: [l + bw * 0.1, t + bh * 0.45], r: bw * 0.18, ry: bh * 0.22, p: [l + bw * 0.28, t + bh * 0.55], amp: 0.045, sp: 2, swing: -0.15 });
    var cfg = {
      element: c.element || 'plain', size: size, offset: off, ground: [fx, b - 0.01], pivot: [fx, b - 0.01],
      shadow: Math.min(0.34, bw * 0.34), jump: 0.85, strike: [Math.min(0.95, r - 0.04), cy - bh * 0.05], glow: 0.08, bones: bones
    };
    if (c.hover) { cfg.hover = { h: 0.05, amp: 0.025, sp: 1.6, tilt: 0.04 }; cfg.ground = [fx, Math.min(0.95, b + 0.04)]; }
    return cfg;
  }
  // 3D poses that differ from the old rigs: take soft bones from autoRig and leave emit out, keeping size and feet
  var REPOSE_3D = { boblo: 1, mosli2: 1, kulli2: 1, narli2: 1 };
  var rig3dCache = {};
  function rigFor(c, id, im) {
    var base = null;
    if (c.rig && window.STARTER_RIGS && STARTER_RIGS[c.rig]) base = STARTER_RIGS[c.rig];
    else if (window.EXTRA_RIGS && EXTRA_RIGS[id]) base = EXTRA_RIGS[id];
    if (!base || (!G.cast3d && !c.only3d)) return base;
    if (rig3dCache[id]) return rig3dCache[id];
    var e3 = window.EYES_3D && EYES_3D[id];
    var copy = Object.assign({}, base, {
      eyes: e3 && Array.isArray(e3.eyes) ? e3.eyes : [],
      sleepLidsOnly: true
    });
    if (e3 && e3.lash) copy.lash = e3.lash;
    if (e3 && e3.headTop) copy.headTop = e3.headTop;
    if (REPOSE_3D[id]) {
      delete copy.emit;
      if (!im) return copy;
      try { copy.bones = autoRig(im, c).bones; } catch (e) { copy.bones = []; }
    }
    rig3dCache[id] = copy;
    return copy;
  }
  function loseGL(box) {
    [].forEach.call(box.querySelectorAll('canvas'), function (cv) {
      try {
        var gl = cv.getContext('webgl');
        var ext = gl && gl.getExtension('WEBGL_lose_context');
        if (ext) ext.loseContext();
      } catch (e) { /* not a GL canvas */ }
      cv.width = cv.height = 0;
    });
  }

  G.Creature = {
    mount: function (host, id, opts) {
      opts = opts || {};
      var c = (G.creatures && G.creatures[id]) || { id: id, img: G.creatureImg(id), element: 'plain' };
      host.classList.add('cr-host');
      host.innerHTML = '';
      var box = G.el('div', 'cr-box' + (opts.flip ? ' flip' : ''));
      if (opts.interactive === false) box.style.pointerEvents = 'none';
      host.appendChild(box);
      if (c.magic) {
        // Steve's notes, 2026-12-27: one keeps changing its colours, and flies swarm round the smelly one (css/cast.css)
        box.classList.add('magic-' + c.magic);
        if (c.magic === 'flies') box.appendChild(G.el('div', 'cr-flies', '<i></i><i></i><i></i><i></i>'));
      }
      var handlers = {}, living = null, mode = 'loading', queue = [], timers = [], pendingLight = opts.light || null;
      var pendingHopScale = (typeof opts.hopScale === 'number' && isFinite(opts.hopScale)) ? opts.hopScale : null;
      var h = {
        el: host, id: id, _gl: false,
        on: function (n, f) { (handlers[n] = handlers[n] || []).push(f); if (living) living.on(n, f); return h; },
        setLight: function (l) { pendingLight = l || null; if (living && living.setLight) { try { living.setLight(pendingLight); } catch (e) { console.error(e); } } return h; },
        setHopScale: function (v) { if (typeof v !== 'number' || !isFinite(v)) return h; pendingHopScale = v; if (living && living.setHopScale) { try { living.setHopScale(pendingHopScale); } catch (e) { console.error(e); } } return h; },
        destroy: function () {
          if (mode === 'dead') return; mode = 'dead';
          timers.forEach(clearTimeout); timers = [];
          if (living) { try { living.stop(); } catch (e) { /* already stopped */ } }
          loseGL(box); living = null; h._gl = false;
          if (box.parentNode) box.parentNode.removeChild(box);
          var i = live.indexOf(h); if (i >= 0) live.splice(i, 1);
        },
        state: function () { return { mode: mode, living: !!living }; },
        living: function () { return living; }
      };
      function fire(n) { (handlers[n] || []).forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
      // fallback motion: a CSS class plus the events a battle waits for
      var FB = {
        attack: { cls: 'fb-attack', ms: 700, ev: ['impact', 330] }, hit: { cls: 'fb-hit', ms: 600 },
        hop: { cls: 'fb-hop', ms: 650, ev: ['land', 520] }, happy: { cls: 'fb-happy', ms: 1300 },
        grow: { cls: 'fb-grow', ms: 1500, ev: ['grown', 900] }, wake: { cls: 'fb-hop', ms: 500 }
      };
      function fallbackAct(name) {
        var f = FB[name], el = box.querySelector('.cr-fb') || box.firstChild;
        if (name === 'sleep') { box.classList.add('fb-sleep'); return; }
        if (name === 'wake') box.classList.remove('fb-sleep');
        if (!f) return;
        if (el) { el.classList.remove(f.cls); void el.offsetWidth; el.classList.add(f.cls); timers.push(setTimeout(function () { el.classList.remove(f.cls); }, f.ms)); }
        if (f.ev) timers.push(setTimeout(function () { fire(f.ev[0]); }, G.fast ? 30 : f.ev[1]));
      }
      function act(name) {
        return function () {
          if (mode === 'dead') return;
          if (mode === 'loading') { queue.push(name); return; }
          if (name === 'attack' && c.magic === 'flies') G.sfx('fart');
          if (living) { try { living[name](); } catch (e) { console.error(e); } }
          else fallbackAct(name);
        };
      }
      ['attack', 'hit', 'hop', 'happy', 'grow', 'sleep', 'wake'].forEach(function (n) { h[n] = act(n); });
      h.pose = function (name) {
        if (mode === 'dead' || !opts.poses) return;
        if (mode === 'loading') { queue.push(['pose', name]); return; }
        if (living && living.pose) { try { living.pose(name); } catch (e) { console.error(e); } }
      };
      function flush() {
        var q = queue; queue = [];
        q.forEach(function (item) {
          if (Array.isArray(item)) h[item[0]](item[1]);
          else h[item]();
        });
      }
      function fallback(url, cfg) {
        [].forEach.call(box.querySelectorAll('canvas,.cr-fb'), function (x) { x.remove(); });
        var size = (cfg && cfg.size) || 0.78, off = (cfg && cfg.offset) || [0, 0.03];
        var wrap = G.el('div', 'cr-fb');
        wrap.style.cssText = 'width:' + size * 100 + '%;height:' + size * 100 + '%;left:' + (50 - size * 50 + off[0] * 100) + '%;top:' + (50 - size * 50 + off[1] * 100) + '%';
        if (url) { var im = new Image(); im.src = url; im.alt = ''; im.draggable = false; wrap.appendChild(im); }
        else wrap.appendChild(G.el('div', 'cr-blob'));
        box.appendChild(wrap);
        mode = 'fallback'; flush();
        if (opts.interactive !== false) G.tap(box, function () { fallbackAct('hop'); fire('poke'); }, 'none');
      }
      function start(im, url) {
        if (mode === 'dead') return;
        var cfg = url === c.fallbackImg && c.fallbackRig && window.STARTER_RIGS ? rigFor({ rig: c.fallbackRig }, c.baseOf || id, im) : rigFor(c, id, im);
        if (!cfg) { try { cfg = autoRig(im, c); } catch (e) { cfg = { element: c.element, bones: [] }; } }
        if (opts.onRig) { try { opts.onRig(cfg); } catch (e) { console.error(e); } }
        if (livingCount() >= MAX_LIVING || typeof window.Living !== 'function') { fallback(url, cfg); return; }
        var lcfg = cfg;
        var usePoses = opts.poses && url !== c.fallbackImg ? opts.poses : null;
        if (pendingLight || opts.noShadow || pendingHopScale != null || opts.noHappySpin || opts.hurtFlash || usePoses) {
          lcfg = Object.assign({}, cfg);
          if (pendingLight) lcfg.light = pendingLight;
          if (opts.noShadow) lcfg.noShadow = true;
          if (pendingHopScale != null) lcfg.hopScale = pendingHopScale;
          if (opts.noHappySpin) lcfg.noHappySpin = true;
          if (opts.hurtFlash) lcfg.hurtFlash = opts.hurtFlash;
          if (usePoses) lcfg.poses = usePoses;
        }
        try { living = window.Living(box, url, lcfg); } catch (e) { console.error(e); living = null; }
        if (!living) { loseGL(box); fallback(url, cfg); return; }
        h._gl = true; mode = 'living';
        Object.keys(handlers).forEach(function (n) { handlers[n].forEach(function (f) { living.on(n, f); }); });
        flush();
      }
      h.on('poke', function () { if (G.cry) G.cry(id); });   // tapped: it answers with its own cry (src/cries.js)
      live.push(h);
      var urls = [c.img || G.creatureImg(id)];
      if (c.fallbackImg) urls.push(c.fallbackImg);
      (function next(i) {
        if (i >= urls.length) { if (mode !== 'dead') fallback(null, null); return; }
        loadImg(urls[i]).then(function (im) { start(im, urls[i]); }, function () { next(i + 1); });
      })(0);
      return h;
    },
    destroyAll: function () { live.slice().forEach(function (h) { h.destroy(); }); },
    count: function () { return live.length; },
    livingCount: livingCount
  };
  // a still picture for lists (dex, map, cards): no WebGL. Missing picture = silhouette blob.
  /* The heart: one he beat can be his friend today (screens/camp.js, friendHeart). Steve, 2026-12-27: no badge for
     today's friend any more. */
  G.HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.2 15 3.2 8.9A4.6 4.6 0 0112 6.6a4.6 4.6 0 018.8 2.3c0 6.1-8.8 11.6-8.8 11.6z" fill="currentColor" stroke="#0b1430" stroke-width="1.9" stroke-linejoin="round"/></svg>';
  var TM_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.2 15.6A7.4 7.4 0 0 1 8.2 5.2a7.4 7.4 0 1 0 9 10.4z" fill="#ffd34d" stroke="#0b1430" stroke-width="1.6" stroke-linejoin="round"/><path d="M17.6 4.2l.8 1.7 1.8.3-1.3 1.3.3 1.8-1.6-.9-1.6.9.3-1.8-1.3-1.3 1.8-.3z" fill="#fff6c9"/></svg>';
  /* Slice 8, "one new Gromonster a day, shown": a wild one he can not make his friend today sleeps until tomorrow. Its
     picture is greyed and gets two small marks in the same picture language as today's mark: the moon (asleep) and a
     small sun (tomorrow). No words. G.sleepMark(host) adds them to host (a friend card at camp, a bubble on the map). */
  var ZZ_SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><g stroke="#0b1430" stroke-width="1.5" stroke-linejoin="round">' +
    '<path d="M12 1.6l1.7 3.4h-3.4zM12 22.4l-1.7-3.4h3.4zM1.6 12l3.4-1.7v3.4zM22.4 12l-3.4 1.7v-3.4zM4.6 4.6l3.6 1.2-2.4 2.4zM19.4 19.4l-3.6-1.2 2.4-2.4zM19.4 4.6l-1.2 3.6-2.4-2.4zM4.6 19.4l1.2-3.6 2.4 2.4z" fill="#ffb93d"/>' +
    '<circle cx="12" cy="12" r="5.4" fill="#ffd34d"/></g></svg>';
  G.ZZ_MOON = TM_MOON; G.ZZ_SUN = ZZ_SUN;   // the card after a win draws the two larger (battle.js)
  G.sleepMark = function (host) {
    if (!host || host.querySelector('.zz-mark')) return host;
    host.classList.add('is-asleep');
    var m = G.el('span', 'zz-mark');
    m.appendChild(G.el('span', 'zz-moon', TM_MOON));
    m.appendChild(G.el('span', 'zz-sun', ZZ_SUN));
    m.setAttribute('aria-hidden', 'true');
    host.appendChild(m);
    return host;
  };
  // big: true where it is shown large; everywhere else the small picture is enough
  G.picture = function (id, cls, big) {
    var c = (G.creatures && G.creatures[id]) || {}, w = G.el('div', 'pic ' + (c.magic === 'colours' ? 'magic-colours ' : '') + (cls || ''));
    var im = new Image(); im.alt = ''; im.draggable = false;
    var tried = 0, urls = [c.img || G.creatureImg(id)], thumb = G.creatureThumb(id);
    if (thumb) urls[big ? 'push' : 'unshift'](thumb);   // big: the small one only if the big one is not there (offline, half copied)
    if (c.fallbackImg) urls.push(c.fallbackImg);
    var retried = false;
    im.onerror = function () {
      if (!retried) { retried = true; setTimeout(function () { im.src = urls[tried] + (urls[tried].indexOf('?') < 0 ? '?r=1' : ''); }, 350); return; }
      tried++; retried = false;
      if (tried < urls.length) im.src = urls[tried];
      else { im.remove(); w.appendChild(G.el('div', 'cr-blob')); }
    };
    im.src = urls[0]; w.appendChild(im);
    return w;
  };

  // ---------- stage and router ----------
  // Visible-only clock (ms): pauses while document.hidden is true so tablet sleep never inflates screen or mini-game secs.
  var visAcc = 0, visFrom = typeof document !== 'undefined' && document.hidden ? null : Date.now();
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', function () {
    var now = Date.now();
    if (document.hidden) { if (visFrom !== null) { visAcc += Math.max(0, now - visFrom); visFrom = null; } }
    else if (visFrom === null) visFrom = now;
  });
  G.visMs = function () { return visAcc + (visFrom !== null ? Math.max(0, Date.now() - visFrom) : 0); };
  var stage, screensEl, cur = null, curName = null, screenAt = G.visMs();
  G.screenId = 0;
  // The size that is really seen. A tablet's browser can give window.innerHeight without its own bars taken off, and send no
  // resize when they come: the stage was then as high as the whole screen and its top was cut off (Steve's tablet,
  // 2026-12-29). So the smallest of the three sizes counts. An open keyboard is no reason to shrink the game.
  var FIELD = /^(INPUT|TEXTAREA|SELECT)$/, closing = false;   // closing: a text field was just left, the keyboard is on its way down
  function seen() {
    var d = document.documentElement, v = window.visualViewport, a = document.activeElement;
    var w = Math.min(window.innerWidth, d.clientWidth || Infinity), h = Math.min(window.innerHeight, d.clientHeight || Infinity);
    var typing = closing || (!!a && (FIELD.test(a.tagName) || a.isContentEditable));
    if (v && !typing && Math.abs(v.scale - 1) < 0.01 && v.width > 0 && v.height > 0) { w = Math.min(w, v.width); h = Math.min(h, v.height); }
    return { w: w, h: h };
  }
  function fit() {
    var v = seen();
    if (!(v.w > 0 && v.h > 0)) return;   // no size yet: a later call has one
    var s = Math.min(v.w / 1280, v.h / 800);
    G.scale = s;
    stage.style.left = v.w / 2 + 'px'; stage.style.top = v.h / 2 + 'px';
    stage.style.transform = 'scale(' + s + ') translate(-640px,-400px)';
  }
  // every sign that the size may have changed, and a few looks while the browser settles after opening or turning
  function keepFit() {
    var R = (G.clock && G.clock.real) || window, shut = 0;   // the real clock: a note card stands the game's own still
    function soon() { fit(); [100, 400, 1000, 2500].forEach(function (ms) { R.setTimeout(fit, ms); }); }
    window.addEventListener('resize', fit);
    if (window.visualViewport) window.visualViewport.addEventListener('resize', fit);
    if (window.ResizeObserver) new ResizeObserver(fit).observe(document.documentElement);
    ['orientationchange', 'pageshow', 'load'].forEach(function (n) { window.addEventListener(n, soon); });
    ['fullscreenchange', 'visibilitychange'].forEach(function (n) { document.addEventListener(n, soon); });
    document.addEventListener('focusout', function (ev) {
      if (!ev.target || !FIELD.test(ev.target.tagName)) return;
      closing = true; R.clearTimeout(shut);
      shut = R.setTimeout(function () { closing = false; fit(); }, 800);
    });
    soon();
  }
  G.go = function (name, params) {
    if (!G.screens[name]) { console.error('No screen', name); return; }
    var up = G.playTimer && G.playTimer.reroute(name, params); if (up) { name = up.name; params = up.params; }   // the play timer is up: nothing new is begun
    var prev = curName, prevAt = screenAt, nowMs = G.visMs();
    if (cur) { try { cur.exit(); } catch (e) { console.error(e); } }
    if (name === 'battle') G.preloadStop();
    G.Creature.destroyAll();
    screensEl.innerHTML = '';
    G.screenId++;
    var root = G.el('div', 'screen screen-' + name);
    screensEl.appendChild(root);
    cur = G.screens[name]; curName = name; G.robot.screen = name; screenAt = nowMs;
    if (!G.trying) try { sessionStorage.setItem('gromonsters.screen', name === 'camp' || name === 'map' || name === 'dex' ? name : name === 'battle' || name === 'home' || name === 'story' ? 'camp' : 'title'); } catch (e) { /* private mode */ }
    if (prev && !G.trying) {
      var nav = { from: prev, to: name, secs: Math.round((nowMs - prevAt) / 100) / 10 };
      if (params && typeof params.back === 'string') nav.back = params.back;
      if (params && params.again) nav.again = true;
      G.plog('screen', nav);
    }
    if (G.feedback) G.feedback.entered(name, params);
    if (G.brain && G.brain.xpMark) G.brain.xpMark();   // a small game's end shows what it gave (small-games.js)
    try { cur.enter(root, params || {}); } catch (e) { console.error(e); }
    // the battle places its own, under its overlays; the grown-ups' page has the switch among its settings
    if (curName === name && name !== 'battle' && name !== 'parent' && name !== 'onboarding' && root.parentNode && !root.querySelector('.music-btn')) G.musicButton(root, name);
    try { if (G.feedback) G.feedback.place(curName); if (G.playTimer) G.playTimer.paint(); } catch (e) { console.error(e); }
  };
  G.current = function () { return curName; };

  // Build & release metadata injected by publish.py (prod / test) or serve.py (local).
  // Kept strictly separate from GROMONSTERS_SYNC so test and local builds never carry sync keys.
  G.buildInfo = function () {
    var b = window.GROMONSTERS_BUILD;
    if (b && typeof b === 'object') return b;
    var s = window.GROMONSTERS_SYNC;
    if (s && s.version) return { version: '', codename: '', channel: 'prod', commit: s.version, branch: '', dirty: false, token: s.version };
    if (LOCAL) return { version: '', codename: '', channel: 'local', commit: '', branch: '', dirty: false, token: '' };
    return null;
  };
  G.buildLabel = function (mode) {
    var b = G.buildInfo();
    if (!b) return '';
    var ch = b.channel === 'test' ? 'TEST' : b.channel === 'local' ? 'LOCAL' : '';
    var ver = b.version ? 'v' + b.version : '';
    var name = b.codename ? (ver ? ver + ' "' + b.codename + '"' : '"' + b.codename + '"') : ver;
    var sha = b.commit ? b.commit + (b.dirty ? '*' : '') : '';
    var br = b.branch || '';
    if (br.length > 22) br = br.slice(0, 21) + '…';
    if (mode === 'short') {
      if (ch) return name ? ch + ' · ' + name : ch;
      return name || sha || '';
    }
    if (mode === 'pill') {
      if (!ch) return '';
      var meta = [sha, br].filter(Boolean).join(' · ');
      var parts = [ch];
      if (name) parts.push(name);
      return parts.join(' · ') + (meta ? ' (' + meta + ')' : '');
    }
    var out = [];
    if (ch) out.push(ch);
    if (name) out.push(name);
    if (br && ch) out.push(br);
    if (sha) out.push(sha);
    return out.join(' · ');
  };

  /* The loading picture (index.html, #boot) goes when the first screen's own pictures are there, so nobody sees a card
     with its GroMonsters missing. 6 seconds at the most, and at once for the fast robots. */
  G.bootDone = function () {
    var b = document.getElementById('boot'); if (!b) return;
    function off() { if (!b.parentNode || b.classList.contains('is-off')) return; b.classList.add('is-off'); setTimeout(function () { b.remove(); }, G.isStill() ? 0 : 420); }
    if (G.fast) { b.remove(); return; }
    var root = screensEl.lastChild, urls = [].map.call(root ? root.querySelectorAll('img') : [], function (i) { return i.getAttribute('src'); });
    [].forEach.call(root ? root.querySelectorAll('.bg,.ob-base') : [], function (e) { var m = /url\("?([^")]+)/.exec(getComputedStyle(e).backgroundImage); if (m) urls.push(m[1]); });
    var all = Promise.all(urls.filter(function (u, i) { return u && urls.indexOf(u) === i; }).map(function (u) { return loadImg(u).catch(function () { /* its colour shows instead */ }); }));
    Promise.race([all, new Promise(function (r) { setTimeout(r, 6000); })]).then(off, off);
  };
  G.boot = function () {
    try { boot(); } catch (e) { console.error(e); }
    try { G.bootDone(); } catch (e) { console.error(e); var b = document.getElementById('boot'); if (b) b.remove(); }
  };
  function boot() {
    stage = document.getElementById('stage');
    if (!stage) { stage = G.el('div'); stage.id = 'stage'; document.body.appendChild(stage); }
    screensEl = G.el('div', 'screens'); screensEl.id = 'screens';
    stage.appendChild(screensEl);
    try { if (G.fx && G.fx.init) G.fx.init(stage); } catch (e) { console.error(e); }
    keepFit();
    G.applyStill(); G.setLang(G.lang, true);
    try { if (G.audio && G.audio.setVolume) G.audio.setVolume({ music: G.settings.music, sfx: G.settings.sfx }); } catch (e) { console.error(e); }
    try { if (G.audio && G.audio.setMusicOn) G.audio.setMusicOn(G.settings.musicOn !== false); } catch (e) { console.error(e); }
    // every tap: unlock audio and answer at once with a sound
    document.addEventListener('pointerdown', function (ev) {
      try { if (G.audio && G.audio.unlock) G.audio.unlock(); } catch (e) { /* ignore */ }
      var t = ev.target.closest && ev.target.closest('[data-act],.btn');
      if (t && !t.closest('.screen-battle') && t.dataset.sfx !== 'none' && !t.classList.contains('is-off')) G.sfx(t.dataset.sfx || 'tap');
    }, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden) G.save(); });
    window.addEventListener('pagehide', function () { G.save(); });
    // resume where the child was after a reload
    var resume = null; try { resume = sessionStorage.getItem('gromonsters.screen'); } catch (e) { /* private mode */ }
    setTimeout(function () { G.preload(); }, G.fast ? 0 : 1500); // also when a reload resumes past the title
    if (G.trying && G.screens['try']) { G.go('try'); return; }
    var last = G.data.profiles[G.data.last];
    if (!FRESH && resume && resume !== 'title' && last && last.introDone && G.openProfile(G.data.last)) {
      // a reload drops the full screen, and this way in skips the title that asks for it: the first tap takes it back
      document.addEventListener('click', function () { if (G.install) G.install.full(); }, { capture: true, once: true });
      G.go(resume); return;
    }
    G.go(G.firstVisit() ? 'onboarding' : 'title');
  }
})();
