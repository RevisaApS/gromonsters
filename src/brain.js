/* BRAIN: the learning engine. Picks every task, places the child, checks answers, verifies content.
   Pure logic, no DOM. Runs in the browser (G.Brain) and in Node (module.exports). SPEC.md section 9. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  if (typeof module !== 'undefined' && typeof require === 'function') {
    ['tal', 'ord', 'engelsk', 'logik', 'natur', 'hjerte'].forEach(function (p) {
      if (!(G.Content && G.Content[p])) { try { require('./content/' + p + '.js'); } catch (e) { /* loaded by the page instead */ } }
    });
    if (!(G.Engine && G.Engine.ladder)) require('./engine/ladder.js');
    if (!G.Engine.mastery) require('./engine/mastery.js');
    if (!G.Engine.goals) require('./engine/school-goals.js');
    if (!G.Engine.level) require('./engine/level.js');
    if (!G.Engine.catXp) require('./engine/category-xp.js');
  }
  if (!(G.Engine && G.Engine.ladder)) throw new Error('Brain: load src/engine/ladder.js before src/brain.js');
  if (!G.Engine.mastery || !G.Engine.goals) throw new Error('Brain: load src/engine/mastery.js and school-goals.js before src/brain.js');
  if (!G.Engine.level) throw new Error('Brain: load src/engine/level.js before src/brain.js');
  var M = G.Engine.mastery;
  var CX = G.Engine.catXp;

  var LANGS = ['da', 'sv', 'no', 'en'];
  // The topics, in the order every screen shows them. This is the one list: the battle, setup, the parent page, the
  // tests and the voice tools all read it (G.Brain.POWERS). A topic may exist only in some game languages (TOPIC_LANGS),
  // and a step may too (step.langs): English is a topic of its own in a Danish game, while an English game keeps its
  // own Ord steps (opposites, longer words, sound-alike words) under the same ids as before.
  // Natur og teknik (slice 5) is, like Engelsk, a topic of the Danish game only.
  var HARD = ['tal', 'ord', 'logik', 'engelsk', 'natur'];
  var TOPIC_LANGS = { engelsk: ['da'], natur: ['da'] };
  // Parked topics (Steve, 2026-12-04: maths first, with a little logic and Danish): hidden from every screen and never
  // served, but kept whole. Their steps, art and voice stay, and a save keeps its place in them (st.p, st.off), so
  // emptying this list brings them back as they were. topicsFor leaves them out; HARD still holds them.
  var PARKED = ['engelsk', 'natur'];
  var OLDER_LAST = { natur: 1 };   // topics whose older children start on the last step (startIndex)
  // Slice 10: topics that start higher, because children were right on the first try nearly always at the old start
  // (play data 2026-11-29: logic 17 of 17, maths 23 of 25, both class 1 boys on class 0 steps). Class 0 and 1 start on
  // the first step of their own class, older classes one class under it (the others stay two under).
  var AHEAD = { tal: 1, logik: 1 };
  // Slice 10: heart moments move up one band once he is sure: HEART_UP of his last HEART_OF right on the first try.
  // HEART_DOWN misses in his last HEART_BACK at the higher band move him back.
  var HEART_UP = 8, HEART_OF = 10, HEART_DOWN = 2, HEART_BACK = 4;
  var PLACE = 12;         // placement answers per power (placement also ends when the child reaches his own class)
  var EASY = 2;           // the first times a step is met, its numbers come from the easy half of its range
  var INTRO = 1;          // a task's rule sentence (task.intro) is spoken only the first time its step is met (2 until the play review of 2026-11-22)
  var PV = 2;             // placement version: saves made before the gentle start are placed again while still early
  var RECENT = 12;        // ids kept to avoid repeats
  var FIRST = 6;          // ... it is one of the lowest this many
  var REVIEW = 0.3;       // share of tasks from an earlier step while one there is hard, skipped, or needs its second day
  var PASSED = 0.45;      // ... and while there is one he was moved past and never met
  /* Nobody's level leaps (Steve, 2026-12-29): in one day he ends at most this many steps over the place he had that morning, in
     each subject, whoever he is (P.uy: the day and that place's id). Only a new player's first days are free, so that placement
     finds a strong child soon (st.nd: the days he has answered on, gone after them; a save without it is not new). And when a
     grown-up picks another class the subject is free while it is placed again (P.uf), or he would sit for days with far too easy ones. */
  var DAY_UP = 3, NEW_DAYS = 3;
  /* No leap ends above his own class, in any subject and on any day, the free first ones too (council of Fable 5.2 and Gemini
     4 Neon, 2027-01-01): a child in class 1 who was sure there stood in the middle of class 2 after one day, in front of times
     tables he had never met, and the ones he missed came back all evening. Placement and the level finder take him to the last step
     of his class at most, and the staircase (engine/ladder.js) takes him over the border, on answers he has given on that step.
     From the next day on the level finder moves him again. Over his class he never climbs more than DAY_UP steps a day, the
     free days too. So no class stops him (Steve, 2026-12-27). Staircase alone over the border was measured and made the game
     too easy for a strong child (test/climb-sim.mjs). */
  var CB_DAY = 2, CB_BATTLE = 2;   // missed questions that come back: at most this many of one step a day, and this many in one round
  var DAY_DOWN = 3;       // once placed, he falls at most this many steps in one day, whatever goes wrong
  /* A save from the version before the level finder (P.im: the days he has answered in this topic since it was opened here,
     [] at first, gone when he is settled). In the old game his class stopped him, so his old answers say little about where
     he belongs: he starts on the step he stood on, and only answers given here move him. */
  var CAME_DAYS = 3;      // his first days here ...
  var CAME_DOWN = 1;      // ... he moves at most this many steps down in a day (then DAY_DOWN, as everybody)
  var CAME_UP = 3;        // ... and at most this many up. That one goes on, so nothing is let loose on the fourth day:
  var CAME_HOLD = 5;      // ... for this many days, and then until a morning when his answers and his step agree
  var PASSED_MAX = 2;     // ... at most this many asked without a showing at one sitting
  var SAME = 3;           // questions of one kind in a row, then another kind he knows (2026-12-27: one kind came 8 times in a row)
  var LEAP = 6;           // steps he may move after one answer while he is being placed
  var SURE = 8;           // answers his level is worked out from before it may move a child who is placed
  var SURELY = 6;         // of his last SURE answers: right this often, he may be asked a step he skipped without being shown it
  var FAR = 3;            // ... and how many steps off he must be. One miss never moves him down (it takes 2 of his last 3)
  var HOP = 3;            // ... and after it, when his answers say he is far from his level
  var STUCK = 20, STUCK_N = 6, STUCK_OK = 0.7;   // stuck: this many of his last STUCK answers were on his own step or the ones next to it, and fewer than STUCK_OK of all were right
  var OTHER_WAY = 0.5;    // ... then this share of his tasks are another kind, just under his own step
  var LOWEST = 3;         // ... on the first steps of the ladder nothing is easier, so there the other kinds lie up to
  var OTHER_UP = 9;       // this many steps over his own, in the same class, and at most OTHER_FAR less likely to go well
  var OTHER_FAR = 0.3;
  var RECHECK = 0.06;     // ... and when none is: now and then one he has proved, not met for a fortnight
  var TEACH_WEIGHT = 6;   // the wild one's task: a topic he misses half the time comes up about twice as often as one he misses a tenth of the time
  var TEACH_HARD = 0.45;  // ... and this share of its tasks is a step he finds hard, when there is one
  var TEACH_GAP = 0.25;   // ... then this share a step of his class he skipped, when there is one; the rest is the step above his own
  var TOPICS = ['feel', 'help', 'breathe', 'grit', 'team'];
  // lab: a still picture of a Natur og teknik game (slice 5), for its how: the tub, the ramps, the strings or the grid
  // tens: a ten bar and loose ones (slice 11), and in a how the ten ones in a frame that become the bar
  var VISUALS = ['big', 'emoji', 'dots', 'clock', 'frac', 'seq', 'grid', 'balance', 'machine', 'line', 'scene', 'tally', 'hear', 'shapes', 'lab', 'tens', 'orbs', 'figs', 'bars', 'ruler', 'bag', 'rank'];
  // secret, match, beats, give and shapes are the class 0 pack (slice 4): picked letters, a dragged piece, drum beats,
  // berries on a plate and tapped shapes
  // test, strings and steps are Natur og teknik (slice 5): guess then test, two strings to pluck, arrow steps on a grid
  var UIS = ['build', 'fill', 'choice', 'spell', 'breathe', 'secret', 'match', 'beats', 'give', 'shapes', 'test', 'strings', 'steps', 'place'];
  var PACK4 = { tal: ['t36', 't37', 't38'], ord: ['o14', 'o15', 'o16'] };   // the class 0 pack's steps, for migrate4
  // the class 0 games a new class 0 player visits early (introVisits), in the order he visits them: the slice 4 pack,
  // and Natur og teknik's arrow steps before the legs (the wild one's own turn tends to show the legs, the step above n01)
  var MEET0 = { tal: PACK4.tal, ord: PACK4.ord, natur: ['n06', 'n04'] };
  // Slice 8: a new player starts with these topics switched off; a grown-up turns them on (setup step 3, the parent page)
  var START_OFF = ['engelsk', 'natur'];
  // Slice 8, "the wild one shows first": in a topic placed from class 0 or 1 (SHOW_UPTO), he never gets a task from a
  // step he has not met until the wild one has worked one task of that step in front of him (st.sh, brain.shown)
  var SHOW_UPTO = 1;
  // ... except, for a brand new player, the step he starts on in these topics (his very first battle has to start somewhere)
  var START_KNOWN = ['tal', 'ord'];
  /* Slice 11, the by-heart record (slice-11.md point 5). For each pair of the two steps without a picture (a step with
     `heart` in src/content/tal.js: t41 10'er-venner, t42 pluspar) the brain keeps, in st.bh[set][pair]: the days he was
     right on the first try (d, two at most), how long his latest first-try right took (ms) and whether he has met it
     (a). A pair is "udenad" when he was right on the first try on two different days and the latest of those answers
     took at most QUICK_MS. A miss empties d, so "udenad" is gone until he earns it again. Time is never shown or said:
     the battle measures it and only this record reads it. */
  var QUICK_MS = 4000;    // a first guess, to be set from play data: ms from the end of the spoken question to his answer
  var NEW_PAIRS = 2;      // new pairs come in two at a time: a task is drawn from the pairs he has right plus at most two more
  var CHECKS = 2;         // by-heart checks for a child past these steps: at most this many in one battle
  var CHECK_CHANCE = 0.3; // ... and a Tal task is one when this roll says so and a pair is due (not answered today)
  var CHECK_UPTO = 2;     // only in a Tal topic placed from class 2 or under (an older child's Tal is far from class 1)
  var CAP_UPTO = 1;       // placement of a child placed from this class or under stays inside his own class

  function content() { return G.Content || {}; }
  function fullLadder(power) { var c = content()[power]; return c && c.steps ? c.steps : []; }
  function forLang(o, L) { return !o || !o.langs || o.langs.indexOf(L) >= 0; }
  // the steps of a topic in a game language (a topic that does not exist in that language has none)
  function ladder(power, L) {
    if (TOPIC_LANGS[power] && TOPIC_LANGS[power].indexOf(L) < 0) return [];
    return fullLadder(power).filter(function (s) { return forLang(s, L); });
  }
  // the topics that exist in a game language, parked ones too (the voice tools and the content checks, so a parked
  // topic stays ready to come back)
  function allTopicsFor(L) { return HARD.filter(function (p) { return ladder(p, L).length > 0; }); }
  // the topics that exist in a game language and are not parked: the ones a child meets and a grown-up sees
  function topicsFor(L) { return allTopicsFor(L).filter(function (p) { return PARKED.indexOf(p) < 0; }); }
  // A step id's place in the ladder of a language. A step that is not in it (a step moved to another topic, or one that
  // belongs to the other language) lands on the last step of the ladder that comes before it in the full ladder.
  function resolve(power, sid, L) {
    var steps = ladder(power, L), full = fullLadder(power);
    if (!steps.length) return -1;   // the topic does not exist in this language: its step waits as it is
    for (var i = 0; i < steps.length; i++) if (steps[i].id === sid) return i;
    var at = full.map(function (s) { return s.id; }).indexOf(sid);
    if (at < 0) return -1;
    var best = 0;
    for (var k = 0; k < steps.length; k++) if (full.indexOf(steps[k]) < at) best = k;
    return best;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  /* ---------- seedable random (mulberry32); the state is saved so a reload continues the same stream ---------- */
  function Rng(seed) { this.s = (seed >>> 0) || 1; }
  Rng.prototype.next = function () {
    var t = (this.s = (this.s + 0x6D2B79F5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  /* ---------- number formatting and speech, shared with the content files through U ---------- */
  function fmtNum(n, L) {
    var x = Math.round(n * 100) / 100;
    var s = String(Math.abs(x));
    if (L !== 'en') s = s.replace('.', ',');
    return (x < 0 ? '−' : '') + s;
  }
  var SP = {
    da: { plus: 'plus', minus: 'minus', times: 'gange', div: 'delt med', eq: 'er', blank: 'hvad', pct: 'procent', deg: 'grader', of: 'af' },
    sv: { plus: 'plus', minus: 'minus', times: 'gånger', div: 'delat med', eq: 'är', blank: 'vad', pct: 'procent', deg: 'grader', of: 'av' },
    no: { plus: 'pluss', minus: 'minus', times: 'ganger', div: 'delt på', eq: 'er', blank: 'hva', pct: 'prosent', deg: 'grader', of: 'av' },
    en: { plus: 'plus', minus: 'minus', times: 'times', div: 'divided by', eq: 'is', blank: 'what', pct: 'percent', deg: 'degrees', of: 'of' }
  };
  var FR = {
    da: { 2: ['halv', 'halve'], 3: ['tredjedel', 'tredjedele'], 4: ['fjerdedel', 'fjerdedele'], 5: ['femtedel', 'femtedele'], 6: ['sjettedel', 'sjettedele'], 8: ['ottendedel', 'ottendedele'], 10: ['tiendedel', 'tiendedele'], 12: ['tolvtedel', 'tolvtedele'] },
    sv: { 2: ['halv', 'halvor'], 3: ['tredjedel', 'tredjedelar'], 4: ['fjärdedel', 'fjärdedelar'], 5: ['femtedel', 'femtedelar'], 6: ['sjättedel', 'sjättedelar'], 8: ['åttondel', 'åttondelar'], 10: ['tiondel', 'tiondelar'], 12: ['tolftedel', 'tolftedelar'] },
    no: { 2: ['halv', 'halve'], 3: ['tredjedel', 'tredjedeler'], 4: ['firedel', 'firedeler'], 5: ['femtedel', 'femtedeler'], 6: ['sjettedel', 'sjettedeler'], 8: ['åttendedel', 'åttendedeler'], 10: ['tidel', 'tideler'], 12: ['tolvtedel', 'tolvtedeler'] },
    en: { 2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['quarter', 'quarters'], 5: ['fifth', 'fifths'], 6: ['sixth', 'sixths'], 8: ['eighth', 'eighths'], 10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'] }
  };
  // Turn maths symbols into words the speech voice reads well.
  var KR = { da: 'kroner', sv: 'kronor', no: 'kroner', en: 'kroner' };
  function speak(text, L) {
    var w = SP[L] || SP.en, fr = FR[L] || FR.en;
    var s = String(text);
    s = s.replace(/ \/ /g, ' ' + w.div + ' ');
    s = s.replace(/(\d+)\/(\d+)/g, function (m, n, d) {
      var f = fr[d];
      if (!f) return n + ' ' + w.div + ' ' + d;
      if (n === '1') return (L === 'da' ? 'en ' : '1 ') + f[0];   // "en halv", "en fjerdedel"
      return n + ' ' + f[1];
    });
    s = s.replace(/(\d) kr\b/g, '$1 ' + (KR[L] || KR.en));
    s = s.replace(/▢\/(\d+)/g, function (m, d) { var f = fr[d]; return w.blank + ' ' + (f ? f[1] : w.div + ' ' + d); });
    s = s.replace(/ × /g, ' ' + w.times + ' ').replace(/ [:÷] /g, ' ' + w.div + ' ');
    s = s.replace(/ \+ /g, ' ' + w.plus + ' ').replace(/ [−-] /g, ' ' + w.minus + ' ');
    s = s.replace(/−(\d)/g, w.minus + ' $1');
    s = s.replace(/ = /g, ' ' + w.eq + ' ').replace(/▢/g, w.blank);
    s = s.replace(/ ?°C/g, ' ' + w.deg).replace(/ ?%/g, ' ' + w.pct);
    return s.replace(/\s+/g, ' ').trim();
  }
  function fill(s, v) {
    return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? String(v[k]) : m; });
  }

  function makeU(rng) {
    var U = {
      r: function () { return rng.next(); },
      int: function (a, b) { return a + Math.floor(rng.next() * (b - a + 1)); },
      pick: function (arr) { return arr[Math.floor(rng.next() * arr.length)]; },
      chance: function (p) { return rng.next() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng.next() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
        return a;
      },
      sample: function (arr, k) { return U.shuffle(arr).slice(0, k); },
      fmt: fmtNum, sp: speak, fill: fill,
      // A choice with the right option first in `opts`; shuffles and records where it went.
      choice: function (right, wrongs, cols) {
        var opts = [right].concat(wrongs);
        var order = U.shuffle(opts.map(function (o, i) { return i; }));
        return { options: order.map(function (i) { return opts[i]; }), correct: order.indexOf(0), cols: cols || opts.length };
      },
      // Number options: the answer plus plausible wrong ones taken in order from `cands`, then near fallbacks.
      numChoice: function (ans, cands, L, n, o) {
        o = o || {};
        n = n || 3;
        var min = o.min != null ? o.min : 0, max = o.max != null ? o.max : Infinity, unit = o.unit || '';
        var key = function (x) { return Math.round(x * 1000); };
        var seen = {}; seen[key(ans)] = 1;
        var wr = [];
        var add = function (x) {
          if (wr.length >= n - 1 || typeof x !== 'number' || !isFinite(x) || x < min || x > max) return;
          if (Number.isInteger(ans) && !(o.step < 1) && !Number.isInteger(x)) return;
          if (seen[key(x)]) return;
          if (o.not && o.not.indexOf(x) >= 0) return;   // slice 14: numbers the task shows are never offered
          seen[key(x)] = 1; wr.push(x);
        };
        // the first candidate is the most telling mistake, so it is always offered; the rest are mixed
        if (cands.length) add(cands[0]);
        U.shuffle(cands.slice(1)).forEach(add);
        var step = o.step || 1;
        [1, -1, 2, -2, 3, -3, 4, 5, -4, -5, 10, -10].forEach(function (k) { add(ans + k * step); });
        var lab = function (x) { return { label: fmtNum(x, L) + unit }; };
        return U.choice(lab(ans), wr.map(lab), n);
      }
    };
    return U;
  }

  /* ---------- the brain ---------- */
  /* Start and placement (SPEC-2.md section 7).
     Start: the first step of the class two school years under the child's (class 0 and 1: the very first step).
     Placement runs for the first PLACE answers in a power. While the child is right on the first try, every answer
     jumps `j` steps up below his own class (sized so a strong child reaches it in about 4 answers) and one step up
     from there, as far as the end of the class above his own. The first miss steps down one and slows the climb:
     from then on it takes two first-try rights in a row to go one step up. Then every topic uses the staircase rule in
     engine/ladder.js (8 of 10 or 6 in a row up, 3 of 5 down). */
  function firstOfGrade(steps, g) {
    for (var i = 0; i < steps.length; i++) if (steps[i].grade >= g) return i;
    return steps.length - 1;
  }
  function startIndex(power, grade, L) {
    var steps = ladder(power, L);
    if (AHEAD[power] && steps.length) {
      var ga = grade <= 1 ? grade : grade - 1, ia = firstOfGrade(steps, ga);
      while (ia > 0 && steps[ia].grade > ga) ia--;   // never above that class, even if it has no steps
      return ia;
    }
    if (!steps.length || grade <= 1) return 0;
    // Natur og teknik stops at class 2 for now (slice-5.md): an older child lands on its last step
    if (OLDER_LAST[power] && grade > steps[steps.length - 1].grade) return steps.length - 1;
    var g = grade - 2, i = firstOfGrade(steps, g);
    while (i > 0 && steps[i].grade > g) i--;   // never start above class - 2, even if that class has no steps
    return i;
  }
  function targetIndex(power, grade, L) { var steps = ladder(power, L); return steps.length ? firstOfGrade(steps, grade) : 0; }
  // the highest step placement may reach: the last step of the class above his own (class 0 and 1: of his own class)
  function ceilingIndex(power, grade, L) {
    var steps = ladder(power, L), top = grade <= CAP_UPTO ? grade : grade + 1, i = steps.length - 1;
    while (i > 0 && steps[i].grade > top) i--;
    return Math.max(0, i);
  }
  // Where placement stops: the last step of his own class for a child placed from class 0 or 1. After placement no class
  // stops him (Steve, 2026-12-27: the class rule of 2026-12-03 is gone); he goes on one step at a time (engine/ladder.js).
  function capIndex(power, grade, L) {
    var steps = ladder(power, L);
    return grade > CAP_UPTO ? Math.max(0, steps.length - 1) : ceilingIndex(power, grade, L);
  }
  // slice 14: the five new number-sense steps (slice-14.md points 1 to 5)
  var S14_NEW = { t45: 1, t46: 1, t47: 1, t48: 1, t49: 1 };
  // slice 14: new ways to answer (the tap on the line, the two plates): the wild one shows them first at every class,
  // not only in a topic placed from class 0 or 1 (slice-14.md point 7)
  var SHOW_ALWAYS = { t47: 1, t49: 1 };
  // slice 14, the ones of them that are only new tasks of a kind he knows: an old save past them counts them as shown
  var S14_SHOWN = ['t45', 't46', 't48'];
  function jumpFor(power, grade, L) { return Math.max(1, Math.ceil((targetIndex(power, grade, L) - startIndex(power, grade, L)) / 4)); }
  // The ladders as they were before step ids were saved (build 16ba584 / 9e22735): plain id order.
  function ids(ch, n) { var o = []; for (var i = 1; i <= n; i++) o.push(ch + (i < 10 ? '0' : '') + i); return o; }
  var LEGACY = { tal: ids('t', 33), ord: ids('o', 13), logik: ids('l', 14) };
  function sidOf(power, si, L) { var s = ladder(power, L)[si]; return s ? s.id : null; }
  function freshPower(power, grade, L) {
    var si = startIndex(power, grade, L);
    var P = { si: si, sid: sidOf(power, si, L), pl: 0, run: 0, j: jumpFor(power, grade, L), m: 0, h: {}, d: {}, pr: [], a: 0, ft: [], fx: 0, c: {} };
    P.ok = []; P.q = {}; P.ld = {}; P.le = [];
    return P;
  }
  function replace(P, power, grade, L) {
    P.si = startIndex(power, grade, L); P.sid = sidOf(power, P.si, L);
    P.pl = 0; P.run = 0; P.m = 0; P.j = jumpFor(power, grade, L); P.le = [];
    delete P.im;   // placed anew: no longer the old save's step
    delete P.uy;   // ... and the day's climb is counted from the new place
    P.uf = 1;      // ... and is free until that placement is done, at most to where placement stops (ceilingIndex)
  }
  // slice 11: by-heart entry lookup and whether a pair has been right at least once (shared with heartPool)
  function bhEntry(st, set, pair) { var B = st.bh && st.bh[set]; return B && B[pair] ? B[pair] : null; }
  function bhRight(e) { return !!(e && e.d && e.d.length); }
  // Tal when a grown-up picks another class (opts.grade or opts.levels.tal): up to class 1 keeps the higher of his
  // place and the new start without re-placing when he keeps it; up to class 2+ re-places from the higher of the two;
  // down re-places from the new start.
  function relevel(st, p, wasGrade, want) {
    var P = st.p[p], L = st.lang, steps = ladder(p, L), n = steps.length;
    if (want === wasGrade) return;
    if (want > wasGrade && n) {
      var cur = clamp(P.si, 0, n - 1), start = startIndex(p, want, L);
      if (want <= G.Engine.ladder.GATE_UPTO) {
        if (cur >= start) { P.j = jumpFor(p, want, L); return; }
      } else {
        var keep = Math.max(cur, start), hs = steps[keep];
        if (hs && hs.heart && !hs.heart.pairs.every(function (pr) { return bhRight(bhEntry(st, hs.heart.set, pr)); })) {
          while (keep < n - 1 && steps[keep].heart) keep++;
        }
        replace(P, p, want, L);
        P.si = keep; P.sid = sidOf(p, keep, L);
        if (p === 'tal') clear14(st);
        clear17(st, p);
        return;
      }
    }
    replace(P, p, want, L);
    if (p === 'tal') clear14(st);
    clear17(st, p);
  }
  // the class a power is placed from: the parent's own pick for that topic (st.pg), or the child's class
  function gradeOf(st, power) { return st.pg && st.pg[power] != null ? st.pg[power] : st.grade; }
  function fresh(opts) {
    var grade = clamp(opts.grade | 0, 0, 5);
    var seed = opts.seed != null ? opts.seed : (Date.now() ^ Math.floor(Math.random() * 1e9));
    var lang = LANGS.indexOf(opts.lang) >= 0 ? opts.lang : 'da';
    var st = { v: 1, pv: PV, s4: 1, s8: 1, rng: seed >>> 0, n: 0, grade: grade, lang: lang, p: {}, off: START_OFF.slice(), sh: {}, cb: [], rc: [], hj: { m: 0, t: {}, rc: [], ft: [], up: 0 }, lf: 1, s10: 1, s11: 1, s14: 1, s14p: [], s14m: [], s17: 1, s17p: [], s17m: [], s15: 1, s15p: [], s15m: [], bh: {}, nd: [] };
    HARD.forEach(function (p) { st.p[p] = freshPower(p, grade, lang); });
    TOPICS.forEach(function (t) { st.hj.t[t] = 0; });
    // A new class 0 player meets each game of the class 0 pack early (slice 4, pass mark point 1): one visit to each
    // pack step above his start, spread over his first battles. A visit does not move his level; a step he has
    // already reached by then is not visited again (dueComeback).
    if (grade === 0) Object.keys(MEET0).forEach(function (p) { meetEarly(st, p, lang); });
    return st;
  }
  // a class 0 player's early visits to the class 0 games of a topic that sit above his start
  function meetEarly(st, p, lang) {
    var steps = ladder(p, lang), si = st.p[p] ? st.p[p].si : 0;
    if (!MEET0[p] || !steps.length) return;
    var ids = steps.map(function (s) { return s.id; });
    introVisits(st, p, MEET0[p].filter(function (id) { return ids.indexOf(id) > si; }), 2, 5);
  }
  // one-off visits to steps: comebacks marked intro, served by dueComeback without moving his level
  // (intro 1: a visit ahead, for a new player; intro 2: a visit back, for an old save's games below his step)
  function introVisits(st, p, ids, first, gap, back, extra) {
    st.cb = st.cb || [];
    ids.forEach(function (id, k) { st.cb.push(Object.assign({ p: p, s: id, k: null, id: '', kind: 'sib', at: (st.n || 0) + first + gap * k, intro: back ? 2 : 1 }, extra || {})); });
  }
  // slice 14: Tal placed again (a new class, a level a grown-up picked, a new placement): the five new steps he was past
  // no longer apply, nor their one-off visits, nor the shown marks the old-save mark gave to the ones he never met, so a
  // re-placed child meets them the normal way (council round 2)
  function clear14(st) {
    var P = st.p && st.p.tal, sh = st.sh && st.sh.tal;
    // only the marks migrate14 itself set (st.s14m); a showing he really had stays (council round 3)
    // slice 15's mark (migrate15) the same way
    if (sh) (st.s14m || []).concat(st.s15m || []).forEach(function (id) {
      if (!((P && P.c && P.c[id]) > 0)) delete sh[id];
    });
    st.s14p = []; st.s14m = []; st.s15p = []; st.s15m = [];
    st.cb = (st.cb || []).filter(function (c) { return !c.s14 && !c.s15; });
  }
  // the comeback queue keeps at most 40 entries: past that the oldest go, but never a slice 14 visit, which has no
  // other way back (with Tal off for weeks the queue can fill with other topics' misses; council round 2), nor a slice
  // 15 visit
  // Parked topics (2026-12-04): a parked topic's comebacks and visits wait marked held (pk 1). Held ones never count
  // toward the 40 and are never trimmed. Once the topic is back and switched on, they move to the end of the queue, as
  // if just missed, and are marked released (pk 2), which trims like any other. A released one whose topic is switched
  // off again, or parked again, is held again. Run when a brain is made (create), at every switch and at every trim.
  function holdParked(st) {
    var on = topicsFor(st.lang).filter(function (p) { return (st.off || []).indexOf(p) < 0; }), back = [];
    st.cb = st.cb.filter(function (c) {
      if (PARKED.indexOf(c.p) >= 0) { c.pk = 1; return true; }
      if (!c.pk) return true;
      if (on.indexOf(c.p) < 0) { c.pk = 1; return true; }
      if (c.pk === 1) { c.pk = 2; back.push(c); return false; }
      return true;
    }).concat(back);
  }
  // one missed question of a step waits, the newest one (and its twin for the next day, which has the same id): a step he
  // misses often must not fill the days after it. Visits are left alone
  function newestMiss(st) {
    var last = {}, show = {};   // show: it still waits for its explanation, and so does the one that takes its place
    st.cb.forEach(function (c) { if (c.intro) return; last[c.p + '.' + c.s] = c.id; if (c.show) show[c.p + '.' + c.s] = 1; });
    st.cb = st.cb.filter(function (c) { return !!c.intro || last[c.p + '.' + c.s] === c.id; });
    st.cb.forEach(function (c) { if (!c.intro && show[c.p + '.' + c.s]) c.show = 1; });
  }
  function trimCb(st) {
    // over 40 comebacks, the oldest go first; held ones (holdParked) are left out
    var held = function (c) { return c.pk === 1 || PARKED.indexOf(c.p) >= 0; };
    st.cb.forEach(function (c) { if (PARKED.indexOf(c.p) >= 0) c.pk = 1; });
    var drop = st.cb.filter(function (c) { return !held(c); }).length - 40;
    if (drop <= 0) return;
    st.cb = st.cb.filter(function (c) { if (drop > 0 && !c.s14 && !c.s15 && !c.s17 && !c.show && !held(c)) { drop--; return false; } return true; });
  }




  // What a question looks like to the child, whatever step it came from: its kind, its instruction, its picture and
  // its right answer. Two tasks with the same signature are the same question.
  function sigOf(t) {
    // a step can say what the question is to the child whatever form it takes (step.same, slice 11): "7 + ▢ = 10" and
    // "10 = 7 + ▢" are the same pair, "Hvad er 4 plus 4?" with and without dots the same pluspar
    if (t.same) return 'same|' + t.same;
    var a = '';
    if (t.ui === 'spell' && t.spell) a = t.spell.word;
    // a build with a fixed number of orbs ("Del et tal") is the same question for the same target, whatever the tray
    else if (t.ui === 'build' && t.build && t.build.pick) a = t.build.op + t.build.target + 'p' + t.build.pick;
    else if (t.ui === 'build' && t.build) a = t.build.op + t.build.target + ':' + t.build.tiles.map(function (x) { return x.v; }).sort(function (x, y) { return x - y; }).join(',');
    else if (t.ui === 'fill' && t.fill) a = t.fill.need + '/' + t.fill.total;
    else if (t.ui === 'choice' && t.choice) { var o = t.choice.options[t.choice.correct] || {}; a = o.label != null && o.label !== '' ? o.label : o.emoji || JSON.stringify(o.visual || null); }
    else if (t.ui === 'secret' && t.secret) a = t.secret.word;
    else if (t.ui === 'match' && t.match) a = t.match.target + '>' + ((t.match.pieces[t.match.correct] || {}).emoji || '');
    else if (t.ui === 'beats' && t.beats) a = t.beats.emoji + t.beats.n;
    else if (t.ui === 'give' && t.give) a = String(t.give.n);
    // slice 14: the number to place and the line it goes on
    else if (t.ui === 'place' && t.place) a = t.place.max + ':' + t.place.n;
    // the shapes on show are the question (their places, sizes, turns and colours), and the kind to find
    else if (t.ui === 'shapes' && t.shapes) a = t.shapes.want + ':' + t.shapes.items.map(function (x) { return x.s.charAt(0) + x.z + ',' + x.r + ',' + x.c; }).join(';');
    // Natur og teknik: the thing or the two ramps, the two strings and what is asked, the grid (and a row laid already)
    else if (t.ui === 'test' && t.test) a = t.test.scene + ':' + (t.test.scene === 'ramp' ? t.test.angles.join('-') + ':' + t.test.ball : t.test.thing);
    else if (t.ui === 'strings' && t.strings) a = t.strings.lens.join('-') + ':' + t.strings.ask;
    else if (t.ui === 'steps' && t.steps) { var sg = t.steps; a = sg.w + 'x' + sg.h + ':' + sg.start.join(',') + '>' + sg.goal.join(',') + ':' + sg.stones.map(function (x) { return x.join(','); }).join(';') + ':' + (sg.row ? sg.row.join('') : ''); }
    return t.ui + '|' + (t.ui === 'spell' ? '' : t.prompt) + '|' + JSON.stringify(t.visual || null) + '|' + a;
  }

  // Slice 4 put six class 0 steps in among the class 0 steps of Tal and Ord. A save finds its step by id, so nobody
  // moves: a child past class 0 is not sent back, and what he has proven stays proven. A child still in class 0 has
  // the new games that now sit below his step waiting for him as one-off visits (comebacks marked intro, served by
  // dueComeback like any other, without moving his level and without counting as a miss fixed); the ones above his
  // step he meets on his way up.
  function migrate4(st) {
    Object.keys(PACK4).forEach(function (p) {
      var P = st.p[p], steps = ladder(p, st.lang);
      if (!P || !steps.length || !P.a) return;
      var cur = steps[P.si];
      if (!cur || cur.grade !== 0) return;
      introVisits(st, p, steps.filter(function (s, i) { return i < P.si && PACK4[p].indexOf(s.id) >= 0 && !(P.c && P.c[s.id]); }).map(function (s) { return s.id; }), 1, 2, true);
    });
    st.s4 = 1;
  }

  // Slice 8: a save from before "the wild one shows first" keeps its place. Every step it has met counts as shown, and
  // so does the step it stands on in a topic it has played (he got there by playing); the rest waits for a showing.
  // Its topic switches are left as they are.
  function migrate8(st) {
    st.sh = st.sh && typeof st.sh === 'object' ? st.sh : {};
    HARD.forEach(function (p) {
      var P = st.p[p]; if (!P) return;
      var sh = st.sh[p] = st.sh[p] || {};
      Object.keys(P.c || {}).forEach(function (id) { if (P.c[id] > 0) sh[id] = 1; });
      if (P.a > 0 && P.sid) sh[P.sid] = 1;
    });
    st.s8 = 1;
  }
  // Slice 10: a save from before the higher start. Tal or Logik still under the new start moves up to it once; one
  // already higher stays. The step he lands on is not known yet, so the wild one shows it first (slice 8).
  function migrate10(st) {
    Object.keys(AHEAD).forEach(function (p) {
      var P = st.p[p], steps = ladder(p, st.lang);
      if (!P || !steps.length) return;
      var si = startIndex(p, gradeOf(st, p), st.lang);
      if (P.si < si) { P.si = si; P.sid = steps[si].id; P.j = jumpFor(p, gradeOf(st, p), st.lang); }
    });
    st.s10 = 1;
  }
  // Slice 11: six class 1 steps went in after t05 (t39 to t44). A save finds its step by id, so nobody moves; the new
  // steps that now sit below his step count as shown, so the slice 8 gate never holds him back on his way down (a
  // review task, a step down). He still gets the by-heart checks (brain.next).
  var NEW11 = ['t39', 't40', 't41', 't42', 't43', 't44'];
  function migrate11(st) {
    var P = st.p.tal, steps = ladder('tal', st.lang);
    st.sh = st.sh && typeof st.sh === 'object' ? st.sh : {};
    if (P && steps.length) {
      var sh = st.sh.tal = st.sh.tal || {};
      steps.forEach(function (s, i) { if (i < P.si && NEW11.indexOf(s.id) >= 0) sh[s.id] = 1; });
    }
    st.s11 = 1;
  }
  // Slice 14: five class 1 steps went in after t07 (t45 to t49). A save finds its step by id, so nobody moves. Of the new
  // steps below his step, t45, t46 and t48 count as shown; t47 and t49 are new ways to answer, so he gets no task of
  // them until the wild one has shown them (SHOW_ALWAYS). All five below him are noted (st.s14p): a step down or up
  // jumps over them, so a child on t41 steps down to t07, not onto a step he never had (slice-14.md point 7).
  // A class 1 child who has played Tal and is past his placement also gets a one-off visit to each of the five
  // (introVisits, marked show and s14), about one new game a battle: the wild one shows it once on its turn, then he
  // has it once himself, even when a review task brought him that step before (a visit is never dropped as already
  // met). A visit never moves his step, right or missed (council rounds 1 and 2: these children are the first beta
  // testers, so they must meet the new games). A save from class 2 up, one that never played Tal, or one still being
  // placed gets no visits; the marks and s14p are set for every save. A review task may still be one of them.
  function migrate14(st) {
    var P = st.p.tal, steps = ladder('tal', st.lang), past = [], marked = [];
    st.sh = st.sh && typeof st.sh === 'object' ? st.sh : {};
    if (P && steps.length) {
      var sh = st.sh.tal = st.sh.tal || {};
      steps.forEach(function (s, i) {
        if (i >= P.si || !S14_NEW[s.id]) return;
        past.push(s.id);
        if (S14_SHOWN.indexOf(s.id) >= 0 && !sh[s.id]) { sh[s.id] = 1; marked.push(s.id); }
      });
    }
    st.s14p = past;
    st.s14m = marked;
    // the visits go by the class Tal is placed from only (council round 3: not by the class of the step he is on)
    if (P && P.a > 0 && P.pl >= PLACE && gradeOf(st, 'tal') <= 1) introVisits(st, 'tal', past, 1, 4, true, { show: 1, s14: 1 });
    st.s14 = 1;
  }
  // Slice 15: two class 1 steps went in, t51 (corners and edges) after t49 and t50 (use what you know) after t11
  // (slice-15.md point 4). As in slice 14: a save finds its step by id, so nobody moves. The new steps below his step
  // count as shown (both are three-card tasks of a kind he knows) and are noted (st.s15p): a step down or up jumps over
  // them, so a child on t34 steps down to t11, not onto t50. The marks it set are kept apart (st.s15m), so a re-placed
  // child loses only those (clear14). A class 1 child who has played Tal and is past his placement gets one visit to
  // each, as slice 14's old saves do (Steve kept those visits, slice-14.md answer 2): the wild one shows it, then he has
  // it once; a visit never moves his step. The visits start two answers after slice 14's, so the two marks run on one
  // load (an old save from before slice 14) interleave instead of falling due together.
  var S15_NEW = { t50: 1, t51: 1 };
  function migrate15(st) {
    var P = st.p.tal, steps = ladder('tal', st.lang), past = [], marked = [];
    st.sh = st.sh && typeof st.sh === 'object' ? st.sh : {};
    if (P && steps.length) {
      var sh = st.sh.tal = st.sh.tal || {};
      steps.forEach(function (s, i) {
        if (i >= P.si || !S15_NEW[s.id]) return;
        past.push(s.id);
        if (!sh[s.id]) { sh[s.id] = 1; marked.push(s.id); }
      });
    }
    st.s15p = past;
    st.s15m = marked;
    // Steve, 2026-12-04 (slice 15 answer 1): every child past t50 or t51 in classes 1 to 3 gets the visits, not class 1
    // only (the boys also play class 2 and 3 for fun); pre-slice-16 class 0 saves never reached them
    // A save still in Tal placement gets them too, marked old, so they wait until placement ends (dueComeback), the way
    // an old save's comebacks do (Codex review of the answers: a class 2 save mid-placement can already be past both)
    var g15 = gradeOf(st, 'tal');
    if (P && g15 >= 1 && g15 <= 3) {
      if (P.pl >= PLACE && P.a > 0) introVisits(st, 'tal', past, 3, 4, true, { show: 1, s15: 1 });
      // (P.a may be 0 here: an old save that never played Tal is past both steps once placed, so it gets them too; a
      // brand-new player never comes here, since fresh() sets s15)
      else if (P.pl < PLACE) introVisits(st, 'tal', past, 3, 4, true, { show: 1, s15: 1, old: 1 });
    }
    st.s15 = 1;
  }
  /* 2026-12-27: sixteen steps went in, in maths, Danish and patterns, classes 0 to 3 (NEW17). As slice 14 and 15 did: a save
     finds its step by id, so nobody moves; the new steps below his step count as shown and are noted (st.s17p), so a
     step up or down jumps over them until he has met them. A child past his placement gets one visit to each new step of
     his own class: the wild one shows it, then he has it once. The marks it set are kept apart (st.s17m) for clear17. */
  var NEW17 = { tal: ['t52', 't58', 't53', 't54', 't55', 't56', 't57'], ord: ['o17', 'o18', 'o19', 'o20', 'o21', 'o22'], logik: ['l15', 'l16', 'l17'] };
  function migrate17(st) {
    st.sh = st.sh && typeof st.sh === 'object' ? st.sh : {};
    st.s17p = []; st.s17m = [];
    Object.keys(NEW17).forEach(function (p) {
      var P = st.p[p], steps = ladder(p, st.lang), visit = [];
      if (!P || !steps.length) return;
      var sh = st.sh[p] = st.sh[p] || {};
      steps.forEach(function (s, i) {
        if (i >= P.si || NEW17[p].indexOf(s.id) < 0) return;
        st.s17p.push(s.id);
        if (!sh[s.id]) { sh[s.id] = 1; st.s17m.push(s.id); }
        if (s.grade === gradeOf(st, p)) visit.push(s.id);
      });
      // a save still being placed gets them too, marked old, so they wait until he is placed (as slice 15 does)
      if (P.a > 0) introVisits(st, p, visit, 5, 6, true, P.pl >= PLACE ? { show: 1, s17: 1 } : { show: 1, s17: 1, old: 1 });
    });
    st.s17 = 1;
  }
  // a topic placed again: as clear14, for these steps
  function clear17(st, p) {
    var mine = NEW17[p] || [], P = st.p[p], sh = st.sh && st.sh[p], not = function (id) { return mine.indexOf(id) < 0; };
    if (sh) (st.s17m || []).forEach(function (id) { if (!not(id) && !((P && P.c && P.c[id]) > 0)) delete sh[id]; });
    st.s17p = (st.s17p || []).filter(not); st.s17m = (st.s17m || []).filter(not);
    st.cb = (st.cb || []).filter(function (c) { return !(c.s17 && c.p === p); });
  }
  // a brand new player: the step he starts on in Tal and Ord counts as known, so his very first battle has a task
  function startKnown(st) {
    st.sh = st.sh || {};
    START_KNOWN.forEach(function (p) {
      var P = st.p[p], id = P ? sidOf(p, P.si, st.lang) : null;
      if (id && gradeOf(st, p) <= SHOW_UPTO) (st.sh[p] = st.sh[p] || {})[id] = 2;
    });
  }

  function create(saved, opts) {
    opts = opts || {};
    var st;
    if (saved && saved.v === 1 && saved.p) {
      st = clone(saved);
      if (opts.lang) st.lang = opts.lang;
      if (LANGS.indexOf(st.lang) < 0) st.lang = 'da';
      if (!Array.isArray(st.off)) st.off = [];
      // only object entries in the comeback queue (a null one would throw below; council round 2)
      st.cb = Array.isArray(st.cb) ? st.cb.filter(function (c) { return !!c && typeof c === 'object' && HARD.indexOf(c.p) >= 0; }) : [];
      newestMiss(st);
      HARD.forEach(function (p) {
        var P = st.p[p];
        // a topic the save has never had (English, slice 3): placed from the child's class, or the grown-up's pick
        if (!P) {
          st.p[p] = freshPower(p, gradeOf(st, p), st.lang);
          // a class 0 child meets its class 0 games early, as a new player does (Natur og teknik, slice 5)
          if (gradeOf(st, p) === 0) meetEarly(st, p, st.lang);
          return;
        }
        // the ladder may have been reordered since the save: find the step by its id. A save from before step ids
        // were stored holds only an index into the old ladder: read it there first. A step that has moved to another
        // topic lands on the last step before it (resolve).
        var sid = P.sid || (st.pv !== PV && LEGACY[p] ? LEGACY[p][clamp(P.si | 0, 0, LEGACY[p].length - 1)] : null);
        if (sid) { var at = resolve(p, sid, st.lang); if (at >= 0) P.si = at; P.sid = P.sid || sid; }
        if (P.j == null) P.j = jumpFor(p, gradeOf(st, p), st.lang);
        if (P.m == null) P.m = 0;
        if (!P.c) P.c = {};
        P.ok = Array.isArray(P.ok) ? P.ok.filter(function (x, i, a) { return typeof x === 'string' && a.indexOf(x) === i; }) : [];
        // the learning system's record per step: his last answers (q) and the last day he was right (ld). An old save
        // starts from the answers it has
        if (!P.q || typeof P.q !== 'object') { P.q = {}; Object.keys(P.h || {}).forEach(function (id) { if ((P.h[id] || []).length) P.q[id] = P.h[id].slice(-M.LAST); }); }
        // the answers his level is worked out from: an old save has none in the order they were given, so it starts empty,
        // on the step he stood on (P.im, see CAME_DAYS). A save without the mark st.lf is an old save whatever its log holds:
        // one opened in a level finder before the mark has a log rebuilt easiest first
        if (!Array.isArray(P.le) || !st.lf) { P.le = []; if (P.a > 0) P.im = []; else delete P.im; }
        if (P.im != null && !Array.isArray(P.im)) delete P.im;
        if (!P.ld || typeof P.ld !== 'object') { P.ld = {}; Object.keys(P.d || {}).forEach(function (id) { var d = P.d[id] || []; if (d.length) P.ld[id] = d[d.length - 1]; }); }
      });
      st.lf = 1;
      // slice 14: the mark runs on the step the save stands on, before any placement below can move him
      if (!st.s14) migrate14(st);
      if (!st.s15) migrate15(st);
      if (!st.s17) migrate17(st);
      // A save from before the gentle start: place again any power still early in its placement.
      if (st.pv !== PV) {
        // Its old comebacks wait until the new placement is done, so the gentle start comes first.
        HARD.forEach(function (p) {
          if (st.p[p].pl >= 8) return;
          replace(st.p[p], p, gradeOf(st, p), st.lang);
          delete st.p[p].uf;   // no grown-up asked for this one, so the day's limit holds
          if (p === 'tal') clear14(st);
          clear17(st, p);
          (st.cb || []).forEach(function (c) { if (c.p === p) c.old = 1; });
        });
        st.pv = PV;
      }
      // A parent changed the class: place again from the new grade, keep the history (Tal follows relevel).
      if (opts.grade != null && (opts.grade | 0) !== st.grade) {
        var was = {}; HARD.forEach(function (p) { was[p] = gradeOf(st, p); });
        st.grade = clamp(opts.grade | 0, 0, 5);
        st.pg = {};
        HARD.forEach(function (p) {
          relevel(st, p, was[p], st.grade);
        });
      }
      if (opts.seed != null) st.rng = opts.seed >>> 0;
    } else {
      st = fresh(opts);
    }
    // A grown-up picked a starting level for a topic (setup or the parent page): place that topic from it.
    if (opts.levels && typeof opts.levels === 'object') HARD.forEach(function (p) {
      if (opts.levels[p] == null) return;
      var want = clamp(opts.levels[p] | 0, 0, 5);
      var was = gradeOf(st, p);
      if (was === want) return;
      st.pg = st.pg || {}; st.pg[p] = want;
      relevel(st, p, was, want);
    });
    // Topics a grown-up switched off (the parent page). Only topics of this game can be off.
    if (Array.isArray(opts.off)) st.off = opts.off.filter(function (p) { return HARD.indexOf(p) >= 0; });
    holdParked(st);
    if (CX) CX.ensure(st);
    function lad(p) { return ladder(p, st.lang); }
    function capOf(power) { return capIndex(power, gradeOf(st, power), st.lang); }
    function topOf(power) { return G.Engine.ladder.topIndex(lad(power)); }   // the end of the ladder, for every child
    function settle() {
      HARD.forEach(function (p) {
        var P = st.p[p], n = lad(p).length;
        if (!n) return;
        // a topic made while it did not exist in the game language (Engelsk in an English game) holds no step yet:
        // now that it exists, place it from its class (the grown-up's pick or the child's), as a new topic is placed
        if (!P.sid && !P.a) { st.p[p] = freshPower(p, gradeOf(st, p), st.lang); if (gradeOf(st, p) === 0) meetEarly(st, p, st.lang); return; }
        P.si = clamp(P.si, 0, n - 1);
        P.sid = sidOf(p, P.si, st.lang);
      });
      // The switches always show what a battle uses: when every topic of this language is off (a change of game
      // language can do that), they all count as on, and the saved switches say so too.
      // A save where a grown-up left only parked topics on keeps its switches as they are, so the battle mix comes back
      // with them; until then active() counts the shown topics as on.
      var all = topicsFor(st.lang), parkedOn = allTopicsFor(st.lang).some(function (p) { return PARKED.indexOf(p) >= 0 && st.off.indexOf(p) < 0; });
      if (all.length && !parkedOn && all.every(function (p) { return st.off.indexOf(p) >= 0; })) st.off = st.off.filter(function (p) { return all.indexOf(p) < 0; });
    }
    settle();
    var wasSaved = !!(saved && saved.v === 1 && saved.p);
    if (wasSaved && !st.s4) migrate4(st);
    if (wasSaved && !st.s8) migrate8(st);
    if (wasSaved && !st.s10) migrate10(st);
    if (wasSaved && !st.s11) migrate11(st);
    if (!st.s14) st.s14 = 1;   // the mark ran above for a save; a new player starts with it
    if (!Array.isArray(st.s14p)) st.s14p = [];
    if (!Array.isArray(st.s14m)) st.s14m = [];
    if (!st.s15) st.s15 = 1;   // slice 15's mark, the same way
    if (!Array.isArray(st.s15p)) st.s15p = [];
    if (!Array.isArray(st.s15m)) st.s15m = [];
    if (!st.s17) st.s17 = 1;
    if (!Array.isArray(st.s17p)) st.s17p = [];
    if (!Array.isArray(st.s17m)) st.s17m = [];
    if (!st.bh || typeof st.bh !== 'object') st.bh = {};
    // slice 14: the fade record (st.fd) is kept only as a plain object of arrays of 0 and 1, each its last five
    if (st.fd != null) {
      var fdOk = {};
      if (typeof st.fd === 'object' && !Array.isArray(st.fd)) Object.keys(st.fd).forEach(function (id) {
        var a = st.fd[id];
        if (Array.isArray(a)) fdOk[id] = a.filter(function (x) { return x === 0 || x === 1; }).slice(-5);
      });
      st.fd = fdOk;
    }
    if (!wasSaved) startKnown(st);
    if (!st.sh || typeof st.sh !== 'object') st.sh = {};
    // the topics a battle may use: those of this game language that are on. At least one is always on: when every
    // topic of the language is off (a switch of game language can do that), all of them count as on.
    function active() {
      var all = topicsFor(st.lang), on = all.filter(function (p) { return st.off.indexOf(p) < 0; });
      // opts.subject: a subject chosen for every player on the tablet ('all' or one of them). It goes over his own choice,
      // which stays in the save and is back when it is taken away.
      if (opts.subject) return all.indexOf(opts.subject) >= 0 ? [opts.subject] : all;
      return on.length ? on : all;
    }

    /* Slice 8, "the wild one shows first". In a topic placed from class 0 or 1 he knows a step when he has met it, or
       when the wild one has shown him a task of it (brain.shown), or when it is a new player's starting step in Tal or
       Ord. He is never served a step he does not know; the wild one's turn shows the next one first (pending). */
    function gated(p) { return gradeOf(st, p) <= SHOW_UPTO; }
    // Slice 10: heart moments move up one band once he is sure (HEART_UP of his last HEART_OF right on the first try)
    // and back when he misses HEART_DOWN of his last HEART_BACK at the higher band. A feeling to name is not a test,
    // so those moments do not count. Nothing is shown or said about it.
    function heartRecord(task, res) {
      if (task.key && task.key.topic === 'feel') return;
      var hj = st.hj = st.hj || { m: 0, t: {}, rc: [] };
      if (!Array.isArray(hj.ft)) hj.ft = [];
      hj.up = hj.up | 0;
      hj.ft.push(res.ok && res.firstTry && !res.helped ? 1 : 0);
      if (hj.ft.length > HEART_OF) hj.ft.shift();
      var base = st.grade <= 1 ? 0 : st.grade <= 3 ? 1 : 2, sum = function (a) { return a.reduce(function (x, y) { return x + y; }, 0); };
      if (!hj.up && base < 2 && hj.ft.length >= HEART_OF && sum(hj.ft) >= HEART_UP) { hj.up = 1; hj.ft = []; return; }
      if (hj.up) {
        var last = hj.ft.slice(-HEART_BACK);
        if (last.length - sum(last) >= HEART_DOWN) { hj.up = 0; hj.ft = []; }
      }
    }
    // asked without a showing (skipped) and missed: it is explained to him before he is asked it again
    function untaught(p, id) { return st.cb.some(function (c) { return c.show && !c.intro && c.p === p && c.s === id; }); }
    function knows(p, id) {
      if (st.sh[p] && st.sh[p][id]) return true;
      if (untaught(p, id)) return false;
      if (!gated(p) && !SHOW_ALWAYS[id]) return true;
      var P = st.p[p];
      return ((P && P.c && P.c[id]) || 0) > 0;
    }
    // the known step nearest to index si: at it or below first, then above; -1 when he knows no step of the topic
    function knownNear(p, si) {
      var steps = lad(p), i;
      for (i = Math.min(si, steps.length - 1); i >= 0; i--) if (knows(p, steps[i].id)) return i;
      for (i = si + 1; i < Math.min(steps.length, topOf(p) + 1); i++) if (knows(p, steps[i].id)) return i;   // never above his reach
      return -1;
    }
    // the step the wild one must show before he can go on in a topic: his own step when he does not know it yet, else a
    // due visit to a new game (introVisits) that he does not know, or one marked show (slice 14's visits for an old
    // save, at any class), or a step he was asked without a showing and missed (untaught); null when nothing waits
    function pending(p) {
      var steps = lad(p), P = st.p[p], own = steps[P.si];
      // his own step not shown yet (at any class for SHOW_ALWAYS, whose knows() is false until shown)
      if (own && !knows(p, own.id)) return own;
      for (var i = 0; i < st.cb.length; i++) {
        var c = st.cb[i];
        if (c.p !== p || (c.intro ? st.n < c.at : !c.show)) continue;
        if (c.old && P.pl < PLACE) continue;   // it waits for placement, as dueComeback does
        if (!c.show && (!gated(p) || knows(p, c.s))) continue;
        var f = stepById(p, c.s);
        if (f && f.index <= topOf(p)) return f.step;
      }
      return null;
    }

    var rng = new Rng(st.rng);
    var U = makeU(rng);

    // slice 14: a new step an old save was past (st.s14p, migrate14; slice 15's st.s15p, migrate15) is jumped over when
    // he moves a step
    function skip14(power, i) { var s = lad(power)[i]; return !!s && ((power === 'tal' && ((st.s14p || []).indexOf(s.id) >= 0 || (st.s15p || []).indexOf(s.id) >= 0)) || ((st.s17p || []).indexOf(s.id) >= 0 && !((st.p[power].c || {})[s.id] > 0))); }
    // ... and stays out of reviews and the opponent's turns only until he has met it on its one visit. From then on it is
    // his like any other, so he can prove it and pass the class.
    function unmet14(power, i) { return skip14(power, i) && !((st.p[power].c || {})[lad(power)[i].id] > 0); }
    // whether he knows another step at or under his own, so that one kind can rest
    function otherKnown(power, id) { return lad(power).some(function (s, i) { return i <= st.p[power].si && s.id !== id && knows(power, s.id) && !unmet14(power, i); }); }
    // the last step of his own class (or below, when it has none)
    function classEnd(power) { var s = lad(power), g = gradeOf(st, power), i = s.length - 1; while (i > 0 && s[i].grade > g) i--; return i; }
    // the step above index si he would move to: the next one, past any he was past before slice 14
    // (at the end of the ladder it is his own step)
    function upFrom(power, si) {
      var n = lad(power).length, i = Math.min(n - 1, si + 1);
      while (i < n - 1 && skip14(power, i)) i++;
      return Math.min(i, Math.max(si, topOf(power)));
    }
    function stepById(power, id) {
      var steps = lad(power);
      for (var i = 0; i < steps.length; i++) if (steps[i].id === id) return { step: steps[i], index: i };
      return null;
    }
    // the last tasks he met, by id and by what the question looks like (two steps can ask the same thing, like spelling
    // "pære"), so neither comes again soon
    function remember(t) {
      st.rc.push(t.id); if (st.rc.length > RECENT) st.rc.splice(0, st.rc.length - RECENT);
      st.rs = st.rs || [];
      if (t.sig) { st.rs.push(t.sig); if (st.rs.length > RECENT) st.rs.splice(0, st.rs.length - RECENT); }
    }
    /* The learning system (learning-system.md). st.qs: the questions he got right on the first try, with the day, so the
       very same one stays away for M.REST days. By-heart steps are left out: there, the same few pairs are the point. */
    function note(today) { if (today != null) st.td = today; }
    // the key is what the question looks like to him (sigOf), so its twin with other numbers behind it stays away too
    function solvedAt(t) { var d = (st.qs || {})[M.key(t.sig || t.id)]; return d != null && (st.td || 0) - d < M.REST ? d : null; }
    function solved(t, ft) {
      var k = M.key(t.sig || t.id), now = st.td || 0;
      st.qs = st.qs && typeof st.qs === 'object' ? st.qs : {};
      if (ft) st.qs[k] = now; else delete st.qs[k];
      if (st.qsd !== now) { st.qsd = now; Object.keys(st.qs).forEach(function (x) { if (now - st.qs[x] >= M.REST) delete st.qs[x]; }); }
    }
    // what he has shown on a step: 'new', 'hard', 'close' or 'proved' (engine/mastery.js)
    function stateOf(p, id) {
      var P = st.p[p];
      return M.state({ last: (P.q || {})[id], days: ((P.d || {})[id] || []).length, proved: P.pr.indexOf(id) >= 0 });
    }
    // the steps under his own that still need him: hard, skipped in his own class, or right on one day only (not today)
    function openBelow(p, today) {
      var steps = lad(p), P = st.p[p], out = [], g = gradeOf(st, p);
      for (var i = 0; i < Math.min(P.si, steps.length); i++) {
        var id = steps[i].id, s = stateOf(p, id);
        if (!(knows(p, id) || skipped(p, i)) || unmet14(p, i)) continue;
        if (s === 'hard') out.push(i, i);
        else if (s === 'new' ? steps[i].grade >= g : s === 'close' && !((P.ld || {})[id] >= today)) out.push(i);
      }
      return out;
    }
    // A step of his class (or over it) he was moved past before he met it: he may be asked it straight away, without
    // being shown it first (2026-12-28; until then a child who was right nearly every time never met some of them). Only while
    // most goes well for him (SURELY of his last SURE answers); a miss brings the help, as any miss does, and it is explained before the next ask; PASSED_MAX at a sitting. New ways to answer (SHOW_ALWAYS) are still shown first.
    var xpFrom = null;   // the XP when this screen opened (xpMark), never saved
    var passedIn = { at: null, n: 0 };   // how many such steps he has been asked at this sitting (next)
    function skipped(p, i) { var s = lad(p)[i], P = st.p[p], le = (P.le || []).slice(-SURE);
      return !!s && i < P.si && P.pl >= PLACE && le.length >= SURE && le.filter(function (x) { return x[1]; }).length >= SURELY && !SHOW_ALWAYS[s.id] && s.grade >= gradeOf(st, p) && !unmet14(p, i) && !stuck(p) &&
        passedIn.n < PASSED_MAX && !untaught(p, s.id); }
    /* Stuck (2026-12-28): he answers the same step or two over and over and too many go wrong, so more of the same is no help. A child at
       the first step of the ladder has nothing easier to go down to, and stayed there for a month. */
    function stuck(p) {
      var P = st.p[p], steps = lad(p), le = (P.le || []).slice(-STUCK), near = 0, right = 0;
      if (P.pl < PLACE || le.length < SURE) return false;
      le.forEach(function (x) { var f = stepById(p, x[0]); if (f && Math.abs(f.index - P.si) <= 1) near++; right += x[1]; });
      return near >= STUCK_N && right < STUCK_OK * le.length && steps.length > 1;
    }
    // Another way in: the kinds just under his own step, the ones he has had least lately first. On the first steps, those just over it.
    // Only ones he knows: he is shown more of them too (teach).
    function otherWays(p, not) {
      var P = st.p[p], steps = lad(p), g = gradeOf(st, p), c = G.Engine.level.chances(steps, g, P.le), had = {}, out = [], low = P.si < LOWEST;
      (P.le || []).forEach(function (x) { had[x[0]] = (had[x[0]] || 0) + 1; });
      steps.forEach(function (s, i) {
        if (i === P.si || i < P.si - LEAP || (i > P.si && (!low || i > P.si + OTHER_UP || s.grade > steps[P.si].grade)) || c[i] < c[P.si] - OTHER_FAR || unmet14(p, i) || p + '.' + s.id === not) return;
        if (knows(p, s.id)) out.push([had[s.id] || 0, i]);
      });
      out.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      return out.slice(0, 3).map(function (x) { return x[1]; });
    }
    // The state a grown-up reads: one or two answers never make a step hard, that takes three.
    function readState(p, id) { var x = stateOf(p, id); return x === 'hard' && ((st.p[p].q || {})[id] || []).length < 3 ? 'close' : x; }
    /* "Practise most" (learning-system.md): one step a grown-up picked, st.fo {p, s}. It comes about every other task until
       he has proved it, then it is over by itself. While its subject is off it waits. */
    function focusStep() {
      var f = st.fo; if (!f || active().indexOf(f.p) < 0) return null;
      var x = stepById(f.p, f.s);
      if (!x || stateOf(f.p, f.s) === 'proved') { st.fo = null; return null; }
      return x.step;
    }
    function recent(t) { return st.rc.indexOf(t.id) >= 0 || (st.rs || []).indexOf(t.sig) >= 0; }

    // Builds a full Task from a step and its params; null when the params do not fit the language.
    function build(power, step, params) {
      var raw = step.make(params, st.lang, U);
      if (!raw) return null;
      var t = { id: power + '.' + step.id + ':' + step.key(params, st.lang), power: power, step: step.id, grade: step.grade,
        ui: raw.ui, prompt: raw.prompt, say: raw.say, visual: raw.visual || null };
      t[raw.ui] = raw[raw.ui];
      t.how = raw.how;
      if (raw.praise) t.praise = raw.praise;
      if (raw.smartPraise) t.smartPraise = raw.smartPraise;
      t.key = raw.key || null;
      t.k = params;
      if (raw.intro) t.intro = raw.intro;
      if (step.same) t.same = step.same(params);
      t.sig = sigOf(t);
      return t;
    }
    // Easy is a choice of params only: the id comes from the params, so the same content keeps the same id.
    // slice 14, a step with `fade` (t48): its picture goes once he has `fade` first-try rights there among his last
    // five answers and his last answer there was right; a miss (a missed super hit too) brings it back for the next task
    // The record is its own (st.fd), not the ladder's step history, which is cleared when he enters a step: it follows
    // every answer of his to the step, so a child who passed t48 and steps back does not get the picture again.
    function faded(step) {
      var h = (st.fd || {})[step.id] || [];
      return h.filter(function (x) { return x; }).length >= step.fade && h[h.length - 1] === 1;
    }
    function fadeNote(task, ft) {
      var f = stepById(task.power, task.step);
      if (!f || !f.step.fade) return;
      st.fd = st.fd && typeof st.fd === 'object' ? st.fd : {};
      var fd = st.fd[task.step] = st.fd[task.step] || [];
      fd.push(ft ? 1 : 0); if (fd.length > 5) fd.shift();
    }
    function isEasy(power, step) { var c = st.p[power].c || {}; return (c[step.id] || 0) < EASY; }
    function met(power, step) { var P = st.p[power]; P.c = P.c || {}; P.c[step.id] = Math.min(9, (P.c[step.id] || 0) + 1); }
    /* slice 11: the by-heart record. bhGet reads a pair's entry without making one. */
    function bhGet(set, pair) { return bhEntry(st, set, pair); }
    function udenad(e) { return !!e && Array.isArray(e.d) && e.d.length >= 2 && typeof e.ms === 'number' && e.ms <= QUICK_MS; }
    // the pairs he has right (right on the first try since his last miss) and the next new ones, NEW_PAIRS at most:
    // pairs he has met already first (a missed pair stays among the two until it is right), then in the step's order
    function heartPool(step) {
      var h = step.heart, right = [], met = [], fresh = [];
      h.pairs.forEach(function (pr) {
        var e = bhGet(h.set, pr);
        if (bhRight(e)) right.push(pr); else if (e && e.a) met.push(pr); else fresh.push(pr);
      });
      return { right: right, two: met.concat(fresh).slice(0, NEW_PAIRS) };
    }
    // he moves up from a step with `heart` only when every pair of it is right (two new ones at a time, so he meets
    // them all before he leaves; slice-11.md pass mark 11)
    function heartAllRight(step) { return heartPool(step).right.length === step.heart.pairs.length; }
    // a pair for a task of a step with `heart`: one of the two new ones half the time (always, when none is right yet)
    function heartPair(step) {
      var pool = heartPool(step);
      if (pool.two.length && (!pool.right.length || U.chance(0.5))) return U.pick(pool.two);
      return U.pick(pool.right.length ? pool.right : step.heart.pairs);
    }
    // what a first-try answer (or a miss) to a task of a step with `heart` tells the record; res.ms is his answer time
    function heartNote(task, res, today) {
      var f = stepById(task.power, task.step), h = f && f.step.heart;
      if (!h || !task.k) return;
      if (!task.bhCheck) (st.bhs = st.bhs || {})[task.step] = today;
      var pr = h.of(task.k);
      if (pr == null || h.pairs.indexOf(pr) < 0) return;
      var B = st.bh[h.set] = st.bh[h.set] || {}, e = B[pr] = B[pr] || { d: [], ms: null, a: 0, last: null };
      if (!Array.isArray(e.d)) e.d = [];
      e.a = (e.a | 0) + 1; e.last = today;
      if (res.ok && res.firstTry && !res.helped) {
        if (e.d.indexOf(today) < 0) e.d.push(today);
        if (e.d.length > 2) e.d.shift();
        e.ms = typeof res.ms === 'number' && isFinite(res.ms) ? Math.max(0, Math.round(res.ms)) : null;
      } else { e.d = []; e.ms = null; }
    }
    // what this round has had of by-heart checks (n, and which: k) and of missed questions come back (c)
    function roundNow(id) { return st.bhb && st.bhb.b === id ? st.bhb : (st.bhb = { b: id, n: 0, k: [] }); }
    // A by-heart check for a child who is past a step with `heart` (slice-11.md point 5): a pair that is not "udenad",
    // not answered today, and not asked yet in this battle; CHECKS at most in one battle (o.battle names the battle).
    // It counts nothing toward his step (brain.record).
    function heartCheck(power, today, round) {
      if (power !== 'tal' || round == null || gradeOf(st, 'tal') > CHECK_UPTO) return null;
      // slice 14: a child placed above class 1 is not checked while his placement still runs: his jumps go past t41 and
      // t42 and the checks would slow his placement (slice-14.md point 7); they start once he is placed
      if (gradeOf(st, 'tal') >= 2 && st.p.tal.pl < PLACE) return null;
      var B = roundNow(round);
      if (B.n >= CHECKS) return null;
      var steps = lad('tal'), si = st.p.tal.si, cands = [];
      steps.forEach(function (s, i) {
        // a step he had tasks of today is not checked today: its pairs come back on a later day
        if (!s.heart || i >= si || !knows('tal', s.id) || (st.bhs && st.bhs[s.id] === today)) return;
        var pool = heartPool(s);
        pool.right.concat(pool.two).forEach(function (pr) {
          var e = bhGet(s.heart.set, pr);
          if (udenad(e) || (e && e.last === today) || B.k.indexOf(s.id + ':' + pr) >= 0) return;
          cands.push([s, pr]);
        });
      });
      if (!cands.length || !U.chance(CHECK_CHANCE)) return null;
      var c = U.pick(cands), t = build('tal', c[0], c[0].heart.pick(U, c[1]));
      // a pair he has just had (as a review of the step with dots, say) waits for a later check
      if (!t || recent(t)) return null;
      t.bhCheck = true; B.n++; B.k.push(c[0].id + ':' + c[1]);
      return t;
    }
    // free: any pair (the task book, the tests); otherwise a step with `heart` draws its pair from the record
    // skip (brain.fill): a draw it says no to (asked already in this battle) is handed back only when every draw is one
    function fresh1(power, step, avoidId, easy, free, skip) {
      // when every draw is recent (a step with few questions, such as two pairs at a time), at least not the question
      // he had just now
      // with skip, a skipped draw is kept apart (sFresh, sOther) with the same liking for an older question, so it is
      // handed back only when every draw was skipped
      var old = null, oldAt = Infinity, last = null, other = null, open = null, sFresh = null, sOther = null, prev = (st.rs || [])[(st.rs || []).length - 1];
      for (var i = 0; i < 30; i++) {
        var params = step.heart && !free ? step.heart.pick(U, heartPair(step)) : step.pick(U, st.lang, !!easy && i < 15, step.fade && !free ? { pic: !faded(step) } : undefined);
        var t = params ? build(power, step, params) : null;
        if (!t) continue;
        last = t;
        if (skip && skip(t)) {
          if (!sFresh && t.id !== avoidId && !recent(t)) sFresh = t;
          if (!sOther && t.id !== avoidId && t.sig !== prev) sOther = t;
          continue;
        }
        if (t.id !== avoidId && !recent(t)) {
          // one he has solved lately is kept back; when the step has no other left, the one solved longest ago
          var at = free || step.heart ? null : solvedAt(t);
          if (at == null) return t;
          if (at < oldAt) { old = t; oldAt = at; }
          continue;
        }
        if (!open) open = t;
        if (!other && t.id !== avoidId && t.sig !== prev) other = t;
      }
      if (old) { old.rep = true; return old; }
      var got = skip ? (other || open || sFresh || sOther || last) : (other || last);
      if (got && !free && !step.heart && solvedAt(got) != null) got.rep = true;
      return got;
    }
    function dueComeback(power, today, skip, round) {
      var B = round != null ? roundNow(round) : null, back = st.cd && st.cd[0] === today && st.cd[1] && typeof st.cd[1] === 'object' ? st.cd[1] : {};
      for (var i = 0; i < st.cb.length; i++) {
        var c = st.cb[i];
        if (c.p !== power) continue;
        if (c.old && st.p[power].pl < PLACE) continue;   // a comeback from an old save waits for the new placement
        var due = c.kind === 'sib' ? st.n >= c.at : today >= c.day;
        if (!due) continue;
        // a visit ahead waits until he has met his own step of the topic once: his own game first (slice 5)
        if (c.intro === 1) { var own = lad(power)[st.p[power].si]; if (own && !((st.p[power].c || {})[own.id] > 0)) continue; }
        // enough of them for this round, or of this step for today: it waits, and he is asked the next task as usual
        if (!c.intro && ((B && (B.c | 0) >= CB_BATTLE) || (back[power + '.' + c.s] | 0) >= CB_DAY)) continue;
        var found = stepById(power, c.s);
        // a visit to a step he has met already is not needed, nor a visit ahead (intro 1) to a step he has reached; a
        // slice 14 visit is his own turn after the wild one's showing, however he met the step before (council round 2)
        // a step the ladder does not have is dropped
        if (!found || found.index > topOf(power) || (c.intro && !c.s14 && !c.s15 && !c.s17 && ((st.p[power].c || {})[c.s] || 0) > 0) || (c.intro === 1 && found.index <= st.p[power].si)) { st.cb.splice(i, 1); i--; continue; }
        // a miss from more than one step above the one he stands on waits until he is back there (past his own class,
        // from any step above it). Without this a child who
        // is behind his class got his misses back again and again, all of them too hard (test/level-sim.mjs)
        if (!c.intro && found.index > Math.max(st.p[power].si, Math.min(st.p[power].si + 1, classEnd(power)))) continue;
        // a kind he has just had SAME times in a row rests, a missed question of it too
        if (!c.intro && st.p[power].pl >= PLACE && st.lr && st.lr.s === power + '.' + c.s && st.lr.n >= SAME && (otherKnown(power, c.s) || otherWays(power, st.lr.s).length)) continue;
        // slice 8: a step he does not know waits until the wild one has shown it; a visit marked show (slice 14) waits
        // for the wild one's showing even when he knows the step
        if (c.show || !knows(power, c.s)) continue;
        // a step with `fade`: a saved question comes back with the picture rule as it is now (its id stays the same)
        var ck = found.step.fade && c.k && typeof c.k === 'object' ? Object.assign({}, c.k, { pic: !faded(found.step) }) : c.k;
        var t = c.kind === 'sib' ? fresh1(power, found.step, c.id, isEasy(power, found.step)) : build(power, found.step, ck);
        if (!t) { st.cb.splice(i, 1); i--; continue; }
        // a saved miss whose params now build another question (a step's list of things grew or changed since the
        // save, slice 5b) is dropped: a different thing must never count as the miss fixed
        if (c.kind === 'same' && c.id && t.id !== c.id) { st.cb.splice(i, 1); i--; continue; }
        if (recent(t)) continue;    // shown too recently: wait
        if (!c.intro) t.cb = c.kind;
        if (skip && skip(t)) continue;
        st.cb.splice(i, 1);
        if (!c.intro) { if (B) B.c = (B.c | 0) + 1; back[power + '.' + c.s] = (back[power + '.' + c.s] | 0) + 1; st.cd = [today, back]; }
        if (c.intro) {
          t.visit = true;   // it never moves his step (record)
          // a visit to a new game (introVisits) is not a comeback of a miss; it is his first meeting with it, so the
          // rule is said and the meeting is counted
          if (t.intro && ((st.p[power].c || {})[c.s] || 0) < INTRO) t.say = t.intro + ' ' + t.say;
          met(power, found.step);
        }
        return t;
      }
      return null;
    }

    // how often he misses in a topic, over his last 20 answers there (0 to 1); a topic hardly played yet counts as a quarter
    function missRate(power) {
      var ft = st.p[power].ft || [];
      if (ft.length < 4) return 0.25;
      return 1 - ft.reduce(function (a, b) { return a + b; }, 0) / ft.length;
    }
    // the steps of a topic he has missed lately, the latest miss first: those waiting to come back, then any with a miss in its last five
    function missedSteps(power) {
      var P = st.p[power], out = [];
      function add(id) { var f = id && stepById(power, id); if (f && out.indexOf(id) < 0 && f.index <= topOf(power)) out.push(id); }
      for (var i = st.cb.length - 1; i >= 0; i--) if (st.cb[i].p === power && !st.cb[i].intro) add(st.cb[i].s);
      Object.keys(P.q || {}).forEach(function (id) { if ((P.q[id] || []).slice(-5).indexOf(0) >= 0) add(id); });
      return out;
    }

    var brain = {
      // a new game language: every topic finds its step again in that language's ladder (by its id)
      setLang: function (lang) {
        if (LANGS.indexOf(lang) < 0 || lang === st.lang) return;
        st.lang = lang;
        HARD.forEach(function (p) { var P = st.p[p]; if (P && P.sid) { var at = resolve(p, P.sid, lang); if (at >= 0) P.si = at; } });
        settle();
      },
      // The topics a battle may use now: those of this game language that are on (at least one).
      topics: function () { return active(); },
      // Every topic of this game language, with whether it is on and the class it is placed from (the parent page).
      topicList: function () {
        var on = active();
        return topicsFor(st.lang).map(function (p) { return { id: p, on: on.indexOf(p) >= 0, grade: gradeOf(st, p) }; });
      },
      // A grown-up switches a topic on or off. The last topic that is on can not be switched off: returns false then.
      setTopic: function (power, on) {
        var shown = topicsFor(st.lang);
        if (shown.indexOf(power) < 0) return false;
        // every shown topic saved as off (only parked topics were left on): the page shows them all on, so a switch
        // starts from that
        var off = shown.every(function (p) { return st.off.indexOf(p) >= 0; }) ? st.off.filter(function (p) { return shown.indexOf(p) < 0; }) : st.off.slice();
        off = off.filter(function (p) { return p !== power; });
        if (!on) {
          var left = topicsFor(st.lang).filter(function (p) { return p !== power && off.indexOf(p) < 0; });
          if (!left.length) return false;
          off.push(power);
        }
        st.off = off;
        holdParked(st);   // a topic back from parking, switched on now: its held comebacks come back too
        return true;
      },
      // One tap for a teacher (Steve, 2026-12-27): only this subject, or every subject (null). His place, his level and what
      // he has proved in the others stay as they are and wait.
      setOnly: function (power) {
        var shown = topicsFor(st.lang);
        if (power != null && shown.indexOf(power) < 0) return false;
        st.off = st.off.filter(function (p) { return shown.indexOf(p) < 0; }).concat(shown.filter(function (p) { return power != null && p !== power; }));
        holdParked(st);
        return true;
      },
      next: function (o) {
        o = o || {};
        var power = o.power, today = o.today != null ? o.today : 0;
        if (power === 'hjerte') return brain.heart({ today: today });
        // a topic that is off, or one this game does not have, gives way to one that is on
        var on = active();
        if (on.indexOf(power) < 0) power = on.indexOf('tal') >= 0 && HARD.indexOf(power) < 0 ? 'tal' : U.pick(on);
        // slice 8: a topic where he knows no step yet gives way to one where he does, until the wild one has shown it.
        // When he knows nothing in any topic that is on (a grown-up left only Engelsk on, or moved him to a new class),
        // the battle lets the wild one show a step first (brain.needsShow). Only a caller that skips that (none in the
        // game) lands on the last resort: his own step in the asked topic, marked 3 so it can be told apart.
        var can = function (p) { return lad(p).length && knownNear(p, st.p[p].si) >= 0; };
        // the step a grown-up picked, every other time, once the topic is placed and he has been shown the step
        var focus = focusStep(), fp = focus && st.fo.p;
        if (focus && (!o.only || fp === power) && !st.fl && st.p[fp].pl >= PLACE && knows(fp, focus.id)) {
          note(today);
          var ft = fresh1(fp, focus, null, isEasy(fp, focus), false, typeof o.skip === 'function' ? o.skip : null);
          if (ft && !(typeof o.skip === 'function' && o.skip(ft))) {
            st.n++; st.fl = 1;
            if (ft.intro && ((st.p[fp].c || {})[focus.id] || 0) < INTRO) ft.say = ft.intro + ' ' + ft.say;
            met(fp, focus); remember(ft); st.rng = rng.s;
            return ft;
          }
        }
        st.fl = 0;
        if (!can(power)) {
          var alt = on.filter(can);
          if (alt.length) power = U.pick(alt);
          else if (lad(power).length) (st.sh[power] = st.sh[power] || {})[lad(power)[st.p[power].si].id] = 3;
        }
        var steps = lad(power);
        if (!steps.length) throw new Error('Brain: no content for ' + power);
        var P = st.p[power], skip = typeof o.skip === 'function' ? o.skip : null;
        note(today);
        st.n++;
        if (o.battle == null || o.battle !== passedIn.at) passedIn = { at: o.battle, n: 0 };
        // stuck: another kind first, before the questions he missed, which are all of the kind he is stuck on
        var resting = P.pl >= PLACE && st.lr && st.lr.n >= SAME && st.lr.s === power + '.' + steps[P.si].id, way = [];
        var isStuck = stuck(power), ownNow = false, atEnd = false;
        if (isStuck ? resting || U.chance(P.si < LOWEST ? 0.7 : OTHER_WAY) : resting && !otherKnown(power, steps[P.si].id)) way = otherWays(power, st.lr && st.lr.s);
        // the end of the ladder: what he has not proved further down, or else the last few kinds in turn
        else if (P.pl >= PLACE && P.si === steps.length - 1 && U.chance(OTHER_WAY)) { atEnd = openBelow(power, today).length > 0; if (!atEnd) way = otherWays(power, st.lr && st.lr.s); }
        else if (isStuck) ownNow = U.chance(0.5);   // his own step still comes, or nothing would show that he can go on
        var t = way.length || ownNow ? null : dueComeback(power, today, skip, o.battle);
        if (!t && !way.length) t = heartCheck(power, today, o.battle);
        if (!t) {
          var si = way.length ? U.pick(way) : P.si;
          var below = way.length || ownNow ? [] : P.pl >= PLACE && si > 0 ? openBelow(power, today) : [];
          // the kind he has just had SAME times in a row rests now, his own step (or the known one nearest it) and reviews alike
          var tired = P.pl >= PLACE && st.lr && st.lr.n >= SAME ? st.lr.s : null, isTired = function (i) { return tired === power + '.' + steps[i].id; };
          var own = knows(power, steps[si].id) ? si : knownNear(power, si), stale = si > 0 && own >= 0 && isTired(own);
          below = below.filter(function (i) { return !isTired(knows(power, steps[i].id) || skipped(power, i) ? i : knownNear(power, i)); });
          // the steps he was moved past and has never met come a little sooner than other reviews, one or two at a sitting
          var passed = below.filter(function (i) { return stateOf(power, steps[i].id) === 'new'; });
          if (way.length || ownNow) stale = false;
          else if (below.length ? stale || atEnd || U.chance(passed.length ? PASSED : REVIEW) : P.pl >= PLACE && si > 0 && (stale || U.chance(RECHECK))) {
            if (passed.length && U.chance(0.7)) si = passed[0];
            else if (below.length) si = U.pick(below.slice(0, FIRST));   // the lowest ones first, so a class fills up from below
            else {
              var rest = [];
              for (var ri = 0; ri < P.si; ri++) if (knows(power, steps[ri].id) && !unmet14(power, ri) && !isTired(ri) && !(today - (P.ld || {})[steps[ri].id] < M.REST)) rest.push(ri);
              // all met within the fortnight: when a change is due, one he knows all the same
              if (!rest.length && stale) {
                for (ri = P.si - 1; ri >= 0 && rest.length < 6; ri--) if (knows(power, steps[ri].id) && !unmet14(power, ri) && !isTired(ri)) rest.push(ri);
              }
              if (rest.length) si = U.pick(rest);
            }
          }
          // slice 8: his own step (or a review step he skipped on his way up) not shown yet: the known step nearest to it
          if (!way.length && !knows(power, steps[si].id) && !skipped(power, si)) si = knownNear(power, si);
          t = fresh1(power, steps[si], null, isEasy(power, steps[si]));
          // every question of the step solved lately: another step that needs him, when one has a question he has not solved
          if (t && t.rep && P.pl >= PLACE) {
            var alts = U.shuffle(below.filter(function (x, i, a) { return x !== si && a.indexOf(x) === i; }));
            for (var ai = 0; ai < alts.length; ai++) {
              var alt = fresh1(power, steps[alts[ai]], null, isEasy(power, steps[alts[ai]]));
              if (alt && !alt.rep) { t = alt; si = alts[ai]; break; }
            }
          }
          // the rule of a kind of task is said the first times he meets it, then only the short question
          if (t.intro && ((P.c || {})[steps[si].id] || 0) < INTRO) t.say = t.intro + ' ' + t.say;
          if (way.length && (isStuck || resting)) t.way = true;   // his answer may move him (record)
          var no = !!(skip && skip(t));   // the caller will not ask it: it is not met, and it counts as none of the two
          if (!no && !knows(power, steps[si].id) && skipped(power, si)) { t.passed = true; passedIn.n++; }   // a step he was moved past, asked without a showing (skipped)
          if (!no) met(power, steps[si]);
        }
        remember(t);
        st.rng = rng.s;
        return t;
      },
      // One round of quick practice (src/screens/practice.js): always from the topic he picked, or null when a grown-up has
      // turned it off. When he knows no step of it yet, it is his own step marked first: the screen shows him how, he
      // follows the light, and it counts only as shown. o.skip as in next and fill.
      practice: function (o) {
        o = o || {};
        var power = o.power, today = o.today != null ? o.today : 0, skip = typeof o.skip === 'function' ? o.skip : null;
        if (power === 'hjerte') return brain.heart({ today: today, name: o.name, moods: o.moods });
        if (active().indexOf(power) < 0 || !lad(power).length) return null;
        if (knownNear(power, st.p[power].si) < 0) {
          note(today);
          var step = pending(power) || lad(power)[st.p[power].si], f = fresh1(power, step, null, true);
          if (f) { f.first = true; if (f.intro) f.say = f.intro + ' ' + f.say; remember(f); }
          st.rng = rng.s;
          return f;
        }
        var t = brain.next(Object.assign({}, o, { today: today, only: true }));
        if (t && skip && skip(t)) t = brain.fill({ power: power, today: today, skip: skip, repeat: true }) || t;
        return t;
      },
      // One step above where he is, from the easy half of that step. Used for the wild one's own tasks and the
      // super hit. It counts nothing: no placement, no step movement, no comeback.
      // A task he answers (the super hit) is only from a step he knows (slice 8): null when the step above has not been
      // shown yet. o.show: the wild one works it in front of him (its own turn), so any step will do.
      stretch: function (o) {
        o = o || {};
        var on = active(), power = on.indexOf(o.power) >= 0 ? o.power : U.pick(on), steps = lad(power);
        if (!steps.length) return null;
        var si = upFrom(power, st.p[power].si);
        if (!o.show && !knows(power, steps[si].id)) { st.rng = rng.s; return null; }
        // held to his own step (at the cap, or at/past the gate in Tal): full range, not the easy half; at the very
        // end of a ladder the easy half as before
        var capped = si === st.p[power].si && si < steps.length - 1;
        var t = fresh1(power, steps[si], null, !capped);
        if (t) { t.stretch = true; remember(t); }
        st.rng = rng.s;
        return t;
      },
      // (2026-12-04): a battle that has asked every question of his steps fills up from a step he knows at or
      // below his own step (so never above his reach), rather than a hit without a question. It counts as a review does.
      // o.skip(task): true for a question the battle will not take (asked already); every known step is tried, and only
      // the question handed back is counted and remembered. o.repeat: when every draw is skipped, the first one anyway
      // (a question again rather than none), marked again: brain.record counts nothing for it, since he has had it in
      // this sitting already. null when nothing fits.
      fill: function (o) {
        o = o || {};
        if (o.today != null) note(o.today);
        var on = active(), power = on.indexOf(o.power) >= 0 ? o.power : U.pick(on), steps = lad(power);
        if (!steps.length) return null;
        var top = Math.min(st.p[power].si, topOf(power), steps.length - 1), ok = [];
        for (var i = 0; i <= top; i++) if (knows(power, steps[i].id)) ok.push(steps[i]);
        var skip = typeof o.skip === 'function' ? o.skip : null, t = null, step = null, first = null;
        ok = U.shuffle(ok);
        // fresh1 hands back a skipped question only when all its 30 draws were skipped; three such rounds (a step of 18
        // questions with one left misses it under 1% of the time) and that step counts as used up
        for (var k = 0; k < ok.length && !t; k++) for (var j = 0; j < 3; j++) {
          var c = fresh1(power, ok[k], null, false, false, skip);
          if (!c) continue;
          if (!skip || !skip(c)) { t = c; step = ok[k]; break; }
          if (!first) first = { t: c, step: ok[k] };
        }
        if (!t && o.repeat && first) { t = first.t; step = first.step; t.again = true; }
        if (t) {
          st.n++;
          // the rule of a kind of task is said the first times he meets it, as in brain.next
          if (t.intro && ((st.p[power].c || {})[step.id] || 0) < INTRO) t.say = t.intro + ' ' + t.say;
          met(power, step); remember(t);
        }
        st.rng = rng.s;
        return t;
      },
      // The wild one's own task. It always gets it right and shows how, so this is where he sees the next thing he will
      // learn and the things he finds hard. The topic is drawn by how often he misses in it; inside the topic it is a
      // step he missed lately (TEACH_HARD), one of his class he skipped (TEACH_GAP), or else the next above his own.
      // It counts nothing: no placement, no step movement, no comeback.
      teach: function (o) {
        o = o || {};
        var powers = active();
        if (!powers.length) return null;
        note(o.today);
        // the step a grown-up picked: shown before he gets it himself, then every other time
        var focus = focusStep();
        if (focus && st.p[st.fo.p].pl >= PLACE && (!knows(st.fo.p, focus.id) || U.chance(0.5))) {
          var fs = stateOf(st.fo.p, focus.id), ft = fresh1(st.fo.p, focus, null, true);
          if (ft) { ft.stretch = true; ft.teach = fs === 'hard' ? 'missed' : 'next'; ft.know = fs; remember(ft); st.rng = rng.s; return ft; }
        }
        // slice 8: a step he is about to get and has never seen comes first (class 0 and 1): the wild one shows it
        var waits = powers.filter(function (p) { return lad(p).length && pending(p); });
        if (waits.length) {
          var wp = U.pick(waits), ws = pending(wp), wt = fresh1(wp, ws, null, true);
          if (wt) { wt.stretch = true; wt.teach = untaught(wp, ws.id) ? 'missed' : 'next'; wt.know = stateOf(wp, ws.id); remember(wt); st.rng = rng.s; return wt; }
        }
        // a topic with nothing left to prove has nothing new to show, as long as another one has
        // (a step under the class he started in that he never met was passed over: it does not count as left)
        var toProve = function (p, s, i) { var x = stateOf(p, s.id); return !unmet14(p, i) && x !== 'proved' && (x !== 'new' || s.grade >= gradeOf(st, p)); };
        var openTopics = powers.filter(function (p) { return lad(p).some(function (s, i) { return toProve(p, s, i); }); });
        if (openTopics.length) powers = openTopics;
        var weights = powers.map(function (p) { return 1 + TEACH_WEIGHT * missRate(p); });
        var roll = U.r() * weights.reduce(function (a, b) { return a + b; }, 0), power = powers[powers.length - 1];
        for (var i = 0; i < powers.length; i++) { roll -= weights[i]; if (roll < 0) { power = powers[i]; break; } }
        // Only what is hard for him or what he has not learnt yet (Steve, 2026-12-27), never a step he has proved:
        // a step he finds hard, a step of his class he skipped, or the next one or two above his own.
        var steps = lad(power), si = st.p[power].si, step = null, why = 'next', not = st.tl;
        var fresher = function (a) { var b = a.filter(function (s) { return s.id !== not; }); return b.length ? b : a; };
        var isOpen = function (s) { return stateOf(power, s.id) !== 'proved'; };
        var hard = missedSteps(power).map(function (id) { return stepById(power, id).step; }).filter(function (s) { return stateOf(power, s.id) === 'hard'; });
        var gaps = steps.filter(function (s, i) { return i < si && s.grade >= gradeOf(st, power) && !unmet14(power, i) && stateOf(power, s.id) === 'new'; });
        // a new game he is about to visit (introVisits) comes before the step above his own
        var aheads = st.cb.filter(function (c) { return c.p === power && c.intro === 1; }).map(function (c) { return stepById(power, c.s); })
          .filter(function (f) { return f && f.index > si && isOpen(f.step); }).map(function (f) { return f.step; });
        var wide = si < LOWEST && stuck(power), above = steps.filter(function (s, i) { return (i > si || (i === si && stateOf(power, s.id) === 'new')) && !unmet14(power, i) && isOpen(s); }).slice(0, wide ? 6 : 2);
        // the second one up only inside the class he stands in: a short ladder must not carry the opponent two classes up
        above = above.filter(function (s, i) { return !i || s.grade <= steps[si].grade; });
        // stuck: he needs more kinds to choose from, so a new one of his class is shown as often as one he misses
        // a skipped step with a new way to answer is the one kind he is never asked before he has seen it
        var newWay = gaps.filter(function (s) { return SHOW_ALWAYS[s.id] && !knows(power, s.id); });
        var unseen = wide ? above.filter(function (s) { return !knows(power, s.id); }) : [];
        if (unseen.length && U.chance(0.5)) step = unseen[0];
        else if (hard.length && U.chance(TEACH_HARD)) { step = U.pick(fresher(hard).slice(0, 3)); why = 'missed'; }
        else if (newWay.length && U.chance(0.5)) step = newWay[0];
        else if (gaps.length && U.chance(TEACH_GAP)) step = U.pick(gaps);
        else if (aheads.length) step = U.pick(aheads);
        else if (wide && above.length) step = U.pick(fresher(above));
        else if (above.length) step = above.length > 1 && U.chance(above[0].id === not ? 0.5 : 0.3) ? above[1] : above[0];
        else if (hard.length) { step = U.pick(fresher(hard)); why = 'missed'; }
        else {
          // the end of the ladder: what is left to prove, else the last step
          var left = steps.filter(function (s, i) { return toProve(power, s, i); });
          if (!left.length) left = steps.filter(function (s, i) { return !unmet14(power, i) && isOpen(s); });
          step = left.length ? U.pick(fresher(left)) : steps[steps.length - 1];
        }
        st.tl = step.id;
        var t = fresh1(power, step, null, why === 'next');
        if (t) t.know = stateOf(power, step.id);
        if (t) { t.stretch = true; t.teach = why; remember(t); }
        st.rng = rng.s;
        return t;
      },
      // Slice 8: the wild one has worked this task in front of him, solved right with its steps (the battle calls this
      // at the end of the wild one's turn). From now on he may get tasks of its step.
      shown: function (task) {
        if (!task || HARD.indexOf(task.power) < 0 || !stepById(task.power, task.step)) return false;
        (st.sh[task.power] = st.sh[task.power] || {})[task.step] = 1;
        // slice 14: a visit waiting for this showing is his to meet now
        (st.cb || []).forEach(function (c) { if (c.show && c.p === task.power && c.s === task.step) delete c.show; });
        return true;
      },
      // For tests and the parent page: whether he may get tasks of a step now, and what the wild one must show first.
      knows: function (power, stepId) { return HARD.indexOf(power) >= 0 && knows(power, stepId); },
      // Slice 8: true when he knows no step in any topic that is on: the wild one must show one before he gets a task
      needsShow: function () {
        return !active().some(function (p) { return lad(p).length && knownNear(p, st.p[p].si) >= 0; });
      },
      // whether a super hit (stretch without show) can be had in a topic now: the step above is one he knows
      canStretch: function (power) {
        var steps = active().indexOf(power) >= 0 ? lad(power) : [];
        return !steps.length || knows(power, steps[upFrom(power, st.p[power].si)].id);
      },
      // a task from a step he has proved, of one kind of screen: for judging someone else's answer. Maths two times in three.
      known: function (o) {
        var on = active().filter(function (p) { return HARD.indexOf(p) >= 0 && st.p[p].pr.length; });
        if (!on.length) return null;
        var rest = on.filter(function (p) { return p !== 'tal'; }), first = rest.length === on.length || (rest.length && !U.chance(2 / 3)) ? U.pick(rest) : 'tal', t = null;
        [first].concat(on.filter(function (p) { return p !== first; })).some(function (p) {
          return U.shuffle(st.p[p].pr).some(function (id) {
            var f = stepById(p, id); t = f ? fresh1(p, f.step, null, false, true) : null;
            if (t && o && o.ui && t.ui !== o.ui) t = null;
            if (t) t.visit = true;   // it never moves his step (record)
            return !!t;
          });
        });
        st.rng = rng.s;
        return t;
      },
      // One he can already do, to be shown with its answer in a moment: a step at or below his own that he knows. It counts nothing and is not remembered: he may still be asked the very same question.
      easy: function (o) {
        var on = active().filter(function (p) { return HARD.indexOf(p) >= 0; }), t = null;
        [o && o.power].concat(U.shuffle(on)).some(function (p) {
          if (on.indexOf(p) < 0) return false;
          var steps = lad(p), top = Math.min(st.p[p].si, steps.length - 1);
          return U.shuffle(steps.filter(function (s, i) { return i <= top && knows(p, s.id); })).some(function (s) {
            t = fresh1(p, s, null, false, true, o && o.skip);
            if (t && ((o && o.ui && t.ui !== o.ui) || (o && o.skip && o.skip(t)))) t = null;
            return !!t;
          });
        });
        st.rng = rng.s;
        return t;
      },
      pending: function (power) { var s = HARD.indexOf(power) >= 0 && lad(power).length ? pending(power) : null; return s ? s.id : null; },
      // For the parent page and tests: how the wild one's topics are weighted right now.
      teachWeights: function () {
        var out = {};
        active().forEach(function (p) { out[p] = { missRate: missRate(p), weight: 1 + TEACH_WEIGHT * missRate(p), missed: missedSteps(p) }; });
        return out;
      },
      heart: function (o) {
        var H = content().hjerte;
        if (!H) throw new Error('Brain: no heart content');
        var BANDS = ['A', 'B', 'C'], base = st.grade <= 1 ? 0 : st.grade <= 3 ? 1 : 2;
        var band = BANDS[Math.min(BANDS.length - 1, base + ((st.hj && st.hj.up) | 0))];
        // a moment about the wild one's feeling only when it has a picture in that feeling (o.moods, Steve 2026-11-22)
        var moods = o && Array.isArray(o.moods) ? o.moods : [];
        var may = function (m) { return !m.mood || moods.indexOf(m.mood) >= 0; };
        var all = H.moments.filter(function (m) { return m.band === band && may(m); });
        if (!all.length) all = H.moments.filter(function (m) { return !m.mood; });
        // the first friend of all is won by being kind to it (o.about), not in a story about somebody else
        if (o && o.about) { var its = all.filter(function (m) { return /\{wild\}/i.test(JSON.stringify(m.s)); }); if (its.length) all = its; }
        var fresh = all.filter(function (m) { return st.hj.rc.indexOf(m.id) < 0; });
        if (!fresh.length) fresh = all;
        var min = Infinity;
        fresh.forEach(function (m) { min = Math.min(min, st.hj.t[m.topic] || 0); });
        var pool = fresh.filter(function (m) { return (st.hj.t[m.topic] || 0) === min; });
        var m = U.pick(pool);
        var t = H.make(m, st.lang, U, { name: o && o.name, grade: st.grade });
        st.hj.m++;
        st.hj.t[m.topic] = (st.hj.t[m.topic] || 0) + 1;
        st.hj.rc.push(m.id); if (st.hj.rc.length > 8) st.hj.rc.shift();
        st.rng = rng.s;
        return t;
      },
      check: check,
      record: function (task, res) {
        res = res || {};
        var out = { stepUp: false, stepDown: false, proven: false, comebackFixed: false };
        if (task && task.power === 'hjerte' && !res.super) {
          heartRecord(task, res);
          if (CX) out.xp = CX.award(st, 'hjerte', !!(res.ok && res.firstTry && !res.helped));
          return out;
        }
        if (!task || HARD.indexOf(task.power) < 0) return out;
        var P = st.p[task.power], steps = lad(task.power), today = res.today != null ? res.today : 0;
        // slice 11: a by-heart check of a step he is past feeds only the record and his XP, nothing else
        if (task.bhCheck && !res.super) {
          heartNote(task, res, today);
          if (CX && CX.CATS.indexOf(task.power) >= 0) out.xp = CX.award(st, task.power, !!(res.ok && res.firstTry && !res.helped));   // the bar he sees: every question he solves counts
          return out;
        }
        // class cap fill: a question he has had already (brain.fill, repeat) moves nothing, but the bar he sees still gets his effort
        if (task.again && !res.super) {
          if (CX && CX.CATS.indexOf(task.power) >= 0) out.xp = CX.award(st, task.power, false);
          return out;
        }
        var ft = !!(res.ok && res.firstTry && !res.helped);
        if (CX && CX.CATS.indexOf(task.power) >= 0) out.xp = CX.award(st, task.power, ft);
        note(today);
        solved(task, ft);
        var kind = task.power + '.' + task.step;
        st.lr = { s: kind, n: st.lr && st.lr.s === kind ? st.lr.n + 1 : 1 };
        // his record on the step (engine/mastery.js), whatever kind of task it was
        P.q = P.q || {}; P.ld = P.ld || {}; P.d = P.d || {}; P.pr = P.pr || [];
        var q = P.q[task.step] = P.q[task.step] || [];
        q.push(ft ? 1 : 0); if (q.length > M.LAST) q.shift();
        if (ft) {
          P.ld[task.step] = today;
          var d = P.d[task.step] = P.d[task.step] || [];
          if (d.indexOf(today) < 0 && d.length < 2) d.push(today);
          if (P.pr.indexOf(task.step) < 0 && stateOf(task.power, task.step) === 'proved') { P.pr.push(task.step); (P.pd = P.pd || {})[task.step] = today; out.proven = true; }
        }
        // A super hit is a task from the step above his own. It never moves him; it counts only in the record and the proof above.
        if (res.super) {
          // slice 14: a super hit counts toward a fading picture too, right or missed (a miss brings the picture back);
          // in the fade record only, nothing else
          fadeNote(task, ft);
          return out;
        }
        P.a++;
        P.le = G.Engine.level.note(P.le, task.step, ft);
        heartNote(task, res, today);
        P.ft.push(ft ? 1 : 0); if (P.ft.length > 20) P.ft.shift();
        var h = P.h[task.step] = P.h[task.step] || [];
        var hMax = G.Engine.ladder.WINDOW;
        h.push(ft ? 1 : 0); if (h.length > hMax) h.splice(0, h.length - hMax);
        fadeNote(task, ft);
        if (task.cb && ft) { P.fx++; out.comebackFixed = true; }
        if (!ft) {
          // not yet explained: the new one waits for the showing as the one before it did
          var unseen = !!task.passed || st.cb.some(function (c) { return c.show && !c.intro && c.p === task.power && c.s === task.step; });
          st.cb = st.cb.filter(function (c) { return c.id !== task.id; });
          st.cb.push({ p: task.power, s: task.step, k: task.k, id: task.id, kind: 'sib', at: st.n + 3 });
          st.cb.push({ p: task.power, s: task.step, k: task.k, id: task.id, kind: 'same', day: today + 1 });
          if (unseen) st.cb.slice(-2).forEach(function (c) { c.show = 1; });   // explained first (untaught)
          newestMiss(st);
          trimCb(st);
        }
        var cur = steps[P.si], placing = P.pl < PLACE, gp = gradeOf(st, task.power);
        // The step his own answers say he should be on (engine/level.js; Steve, 2026-12-27: the game does not find the child's
        // level well enough). It moves him several steps at once when he is far from it, up or down; near it, the
        // staircase below takes one step at a time.
        var aim = placing || P.le.length >= SURE ? G.Engine.level.target(steps, gp, P.le) : null,
          tgt = targetIndex(task.power, gp, st.lang),
          ce = classEnd(task.power), top = placing ? Math.min(ceilingIndex(task.power, gp, st.lang), ce) : topOf(task.power);
        // where he stood when the day began: a tired evening takes him at most DAY_DOWN steps back (dy: the day and
        // that step's id; a new placement or another ladder starts it again)
        var was = P.si, hWas = Object.assign({}, P.h), dayStep = Array.isArray(P.dy) && P.dy[0] === today && (!placing || P.im) ? stepById(task.power, P.dy[1]) : null;
        if (P.im && P.im[P.im.length - 1] !== today) {
          // the limit goes the first morning, CAME_HOLD days on, when his answers no longer place him far over his step
          if (P.im.length >= CAME_HOLD && !placing && aim != null && aim < P.si + FAR) delete P.im;
          else { P.im.push(today); if (P.im.length > CAME_HOLD) P.im.splice(0, P.im.length - CAME_HOLD); }
        }
        if (placing && !P.im) delete P.dy;
        else if (!dayStep && cur) { P.dy = [today, cur.id]; dayStep = { index: was }; }
        var came = P.im && dayStep, dayDown = came ? (P.im.length <= CAME_DAYS ? CAME_DOWN : DAY_DOWN) : placing ? Infinity : DAY_DOWN;
        // nobody's level leaps (DAY_UP): how many steps up are left today
        if (Array.isArray(st.nd) && st.nd.indexOf(today) < 0) { st.nd.push(today); if (st.nd.length > NEW_DAYS) delete st.nd; }
        var morning = Array.isArray(P.uy) && P.uy[0] === today ? stepById(task.power, P.uy[1]) : null;
        if (!morning && cur) { P.uy = [today, cur.id]; morning = { index: was }; }
        var cap = Array.isArray(st.nd) || (placing && P.uf) || !morning ? Infinity : morning.index + DAY_UP;
        var room = cap === Infinity ? Infinity : Math.max(0, cap - was);
        // a leap ends on the last step of his own class at the most, and off that step only the staircase takes him. Above it he
        // leaps again from a day that began on that step or higher
        function leap(n) { return n <= 0 ? n : P.si <= ce ? Math.min(n, ce - P.si) : morning && morning.index >= ce && !placing ? n : 0; }
        // may he stand on step i today: not more than DAY_UP over the last of his class, or over where he was this morning.
        // The new ones an old save was already past are not counted
        function inDay(i) {
          for (var k = Math.max(ce, morning ? morning.index : was) + 1, n = 0; k <= i; k++) if (!skip14(task.power, k)) n++;
          return n <= DAY_UP;
        }
        // one step up, past the new ones an old save was already past: those may be more than the day's steps, so his first
        // move of the day always goes through, or he would stand there for ever
        function oneUp() { var n = upFrom(task.power, P.si) - P.si; return n <= room || room >= DAY_UP ? 1 : 0; }
        // an old save's way up: how many of `up` steps he takes. Never past the day's limit, never onto a step that would
        // hold him, and into a higher class only by the staircase (one step, on answers given here)
        function comeUp(up, stairs) {
          if (!came || up <= 0) return up;
          var room = dayStep.index + CAME_UP - P.si, own = Math.max(steps[P.si].grade, placing ? gp : 0), n = 1;
          if (stairs) {   // the next step, past the new ones an old save was already past, however many (on his first move of the day)
            while (P.si + n < steps.length && skip14(task.power, P.si + n)) n++;
            return steps[P.si + n] && (n <= room || room === CAME_UP) ? n : 0;
          }
          for (n = Math.min(up, room); n > 0; n--) {
            var s = steps[P.si + n];
            if (s && s.grade <= own && !skip14(task.power, P.si + n) && !(s.heart && !heartAllRight(s))) return n;
          }
          return 0;
        }
        if (task.visit) { /* a review: his answer counts on that step, and moves him nowhere */ }
        else if (cur && task.step === cur.id) {
          var up = 0, down = 0;
          if (aim == null) aim = P.si;   // nothing to say yet: the staircase alone
          P.run = ft ? (P.run | 0) + 1 : 0;
          if (ft) {
            if (placing) {
              // all right so far: quickly up to his own class, then a step an answer; after a miss, two in a row for a step
              up = !P.m ? (P.si < tgt ? Math.min(P.j || 1, tgt - P.si) : 1) : P.run >= 2 ? 1 : 0;
              if (P.le.length >= 3 && (!P.m || P.run >= 2)) up = Math.max(up, Math.min(aim - P.si, LEAP));
              if (up > 1 && gp >= 2) while (P.si + up < Math.min(tgt, top) && steps[P.si + up] && (steps[P.si + up].heart || S14_NEW[steps[P.si + up].id] || S15_NEW[steps[P.si + up].id])) up++;
            }
            else if (aim >= P.si + FAR && P.run >= 2) up = Math.min(aim - P.si, HOP);
          } else {
            if (placing) P.m = (P.m || 0) + 1;
            if (placing) down = P.m >= 2 && P.le.length >= 3 ? Math.max(1, Math.min(P.si - aim, LEAP)) : 1;   // one slip is one step
            else if (aim <= P.si - FAR && h.slice(-3).filter(function (x) { return !x; }).length >= 2) down = Math.min(P.si - aim, HOP);
          }
          var stairs = false;
          up = comeUp(leap(up), false);
          if (!placing && !up && !down) {
            // The staircase rule in engine/ladder.js, in every topic: 8 of 10 or 6 in a row up one step, 3 of 5 down one.
            // For a child from an old save only answers given here count.
            var v = G.Engine.ladder.verdict(P.im ? h.slice(-Math.max(1, P.le.filter(function (x) { return x[0] === cur.id; }).length)) : h);
            if (v === 'up') { up = comeUp(1, true); stairs = true; } else if (v === 'down') down = 1;
          }
          // the pairs he learns by heart: he stays until all are right, unless his answers place him well past them
          // (the by-heart checks still ask them)
          if (up > 0 && cur.heart && !heartAllRight(cur) && aim < P.si + 3) up = 0;
          if (!placing && up > 0) {
            P.ok = Array.isArray(P.ok) ? P.ok : [];
            if (P.ok.indexOf(cur.id) < 0) P.ok.push(cur.id);
          }
          var far = stairs || P.si > ce ? top : Math.min(top, ce);   // where a move may end that the staircase did not give
          up = Math.max(0, Math.min(up, far - P.si, Math.max(room, 1)));
          // a leap never stops on a by-heart step, which would hold him there
          if (up > 1 && !came) {
            var holds = function (n) { var s = steps[P.si + n]; return !!s && ((!!s.heart && !heartAllRight(s)) || skip14(task.power, P.si + n)); }, on = up;
            while (P.si + on < far && on <= room && holds(on)) on++;
            while (up > 1 && holds(up)) up--;
            if (on <= room && !holds(on)) up = on;
          }
          // where `up` steps really end: past the new ones he was already past. That counts too, also on an old save's way up
          function ends(n) { var i = Math.min(steps.length - 1, P.si + n); while (i < far && skip14(task.power, i)) i++; return i - P.si; }
          while (up > 1 && ends(up) > room) up--;
          if (up === 1) up = Math.min(oneUp(), Math.max(0, far - P.si));
          if (up > 0 && P.si < steps.length - 1) {
            var next = Math.min(steps.length - 1, P.si + up);
            while (next < far && skip14(task.power, next)) next++;
            // back inside the day's steps, and then never onto a by-heart step he has not finished or one an old save was past:
            // when none is left he stays until tomorrow
            if (!inDay(next)) while (next > P.si && (!inDay(next) || skip14(task.power, next) || (!!steps[next].heart && !heartAllRight(steps[next])))) next--;
            if (next > P.si && (next <= cap || room >= DAY_UP)) { P.si = next; P.h[steps[P.si].id] = []; P.run = 0; out.stepUp = true; }
          } else if (down > 0 && P.si > 0) {
            P.si = Math.max(0, P.si - down);
            while (P.si > 0 && skip14(task.power, P.si)) P.si--;
            P.h[steps[P.si].id] = []; P.run = 0; out.stepDown = true;
          }
          P.sid = steps[P.si].id;
        } else if (cur && !placing && aim != null && task.way) {
          // an answer on another kind he got because he was stuck or that kind had to rest (a review or a missed question moves nothing): it moves him only when all his answers together say he is far from where he stands
          var two = P.le.slice(-3), miss2 = two.filter(function (x) { return !x[1]; }).length, hop = 0;
          if (!ft && aim <= P.si - FAR && miss2 >= 2) hop = -Math.min(P.si - aim, HOP);
          else if (ft && aim >= P.si + FAR && P.le.slice(-2).every(function (x) { return x[1]; }) && !(cur.heart && !heartAllRight(cur) && aim < P.si + 3)) hop = Math.min(aim - P.si, HOP);
          var room2 = cap === Infinity ? Infinity : Math.max(0, cap - P.si);
          if (hop > 0) hop = Math.min(comeUp(leap(hop), false), room2);
          // never onto a by-heart step he has not finished, or a new step an old save was past: on past it, or else short of it
          var end = hop > 0 && P.si <= ce ? Math.min(ce, topOf(task.power)) : topOf(task.power), to = !hop ? P.si : clamp(P.si + hop, 0, end), dir = hop < 0 ? -1 : 1, on2 = to,
            held = function (i) { return (hop > 0 && !!steps[i].heart && !heartAllRight(steps[i])) || skip14(task.power, i); };
          while (hop && on2 > 0 && on2 < end && held(on2)) on2 += dir;
          if (!held(on2) && on2 - P.si <= room2) to = on2; else while (to !== P.si && held(to)) to -= dir;
          if (hop > 0 && !inDay(to)) while (to > P.si && (!inDay(to) || held(to))) to--;
          if (to !== P.si) { P.si = to; P.sid = steps[to].id; P.h[P.sid] = []; P.run = 0; out[hop > 0 ? 'stepUp' : 'stepDown'] = true; }
        }
        if (dayStep && P.si < was && P.si < dayStep.index - dayDown) {
          P.h[P.sid] = hWas[P.sid] || [];   // he does not get there: that step keeps its answers
          to = Math.min(was, Math.max(0, dayStep.index - dayDown));
          while (to > 0 && to < was && skip14(task.power, to)) to--;   // a new step an old save was past is no step of the fall
          P.si = to; P.sid = steps[to].id; if (to === was) out.stepDown = false; else P.h[P.sid] = [];
        }
        if (P.pl < PLACE && !task.visit) {
          P.pl++;
          if (P.pl === PLACE) { delete P.uf; if (steps[P.si]) P.h[steps[P.si].id] = []; }
        }
        return out;
      },
      toJSON: function () { st.rng = rng.s; return clone(st); },
      summary: function () {
        var out = {};
        topicsFor(st.lang).forEach(function (p) {
          var P = st.p[p], steps = lad(p), s = steps[P.si] || {};
          out[p] = {
            on: active().indexOf(p) >= 0, startGrade: gradeOf(st, p),
            stepIndex: P.si, stepCount: steps.length, stepId: s.id, stepName: s.name ? s.name[st.lang] : '',
            grade: s.grade, firstTryRate: P.ft.length ? P.ft.reduce(function (a, b) { return a + b; }, 0) / P.ft.length : null,
            answered: P.a, provenSteps: P.pr.length, comebacksFixed: P.fx,
            // a miss above the top never comes back, so it is not waiting
            comebacksWaiting: st.cb.filter(function (c) { var f = c.p === p && c.kind === 'same' && stepById(p, c.s); return f && f.index <= topOf(p); }).length
          };
        });
        out.hjerte = { moments: st.hj.m, topics: clone(st.hj.t) };
        return out;
      },
      // The learning system, for the level page and the grown-ups' page. level: 1, and one more for every step he has ever
      // proved, so it only grows. topics: per topic and class the school goals with their steps, and whether the class is
      // passed (engine/mastery.js klass). A step that turned hard again keeps its proof and is marked hard.
      progress: function () {
        var out = { level: 1, topics: [] };
        topicsFor(st.lang).forEach(function (p) {
          var P = st.p[p], steps = lad(p), here = steps[P.si] || {}, classes = [];
          G.Engine.goals.forEach(function (g) {
            if (g.topic !== p) return;
            var c = classes.filter(function (x) { return x.klass === g.klass; })[0];
            if (!c) classes.push(c = { klass: g.klass, goals: [] });
            c.goals.push({ text: g.text, src: g.src, must: !!g.must, skills: g.skills.map(function (id) {
              var f = stepById(p, id);
              return f ? { id: id, name: f.step.name[st.lang], state: readState(p, id), proved: P.pr.indexOf(id) >= 0, here: id === here.id, at: f.index } : null;
            }).filter(Boolean) });
          });
          classes.forEach(function (c) {
            var all = [];
            c.goals.forEach(function (g) { g.skills.forEach(function (s) { all.push({ proved: s.proved, must: g.must }); }); });
            Object.assign(c, M.klass(all));
            out.level += c.proved;
          });
          // a class under both the one he started in and the one he is in, where he has answered nothing: passed over, not failed
          var from = gradeOf(st, p), low = here.grade != null ? Math.min(from, here.grade) : from;
          classes.forEach(function (c) { c.over = c.klass < low && c.goals.every(function (g) { return g.skills.every(function (s) { return s.state === 'new' && !s.proved; }); }); });
          out.topics.push({ id: p, on: active().indexOf(p) >= 0, from: from, klass: here.grade, step: here.id, stepName: here.name ? here.name[st.lang] : '', classes: classes });
        });
        return out;
      },
      stateOf: function (power, stepId) { return HARD.indexOf(power) >= 0 ? stateOf(power, stepId) : null; },
      // A grown-up picks the step he practises most, or none (null). False for a step he has proved or that is not here.
      setFocus: function (power, stepId) {
        if (power == null) { st.fo = null; return true; }
        if (topicsFor(st.lang).indexOf(power) < 0 || !stepById(power, stepId) || stateOf(power, stepId) === 'proved') return false;
        st.fo = { p: power, s: stepId }; st.fl = 0;
        return true;
      },
      // paused: its subject is off, so it waits. placing: it waits for the first answers that place him in the subject
      focus: function () {
        var s = focusStep(); if (s) return Object.assign({ power: st.fo.p, step: s.id, name: s.name[st.lang] }, st.p[st.fo.p].pl < PLACE ? { placing: true } : null);
        var x = st.fo && topicsFor(st.lang).indexOf(st.fo.p) >= 0 && stepById(st.fo.p, st.fo.s);
        return x && stateOf(st.fo.p, st.fo.s) !== 'proved' ? { power: st.fo.p, step: st.fo.s, name: x.step.name[st.lang], paused: true } : null;
      },
      // For the grown-ups' page: what he has proved in the last `days` days, what he works on in each subject that is on,
      // and what is hard for him now with his last answers. A save from before the proof had a date uses his second right day.
      report: function (today, days) {
        var out = { fresh: [], now: [], hard: [], answered: 0 };
        topicsFor(st.lang).forEach(function (p) {
          var P = st.p[p], on = active().indexOf(p) >= 0, own = false;
          out.answered += P.a | 0;
          lad(p).forEach(function (s, i) {
            var item = { power: p, id: s.id, name: s.name[st.lang], klass: s.grade }, d = (P.pd || {})[s.id], x = readState(p, s.id);
            if (d == null) d = ((P.d || {})[s.id] || [])[1];
            if (x === 'proved' && d != null && today - d < days) out.fresh.push(Object.assign({ day: d }, item));
            if (!on) return;
            if (x === 'hard') { var q = P.q[s.id]; out.hard.push(Object.assign({ right: q.reduce(function (a, b) { return a + b; }, 0), of: q.length }, item)); }
            else if (P.a > 0 && i >= P.si && x !== 'proved' && !unmet14(p, i) && !own) { own = true; out.now.push(item); }
            if (i === P.si && x === 'hard') own = true;   // his own step is the hard one: it stands there
          });
        });
        out.fresh.sort(function (a, b) { return b.day - a.day; });
        out.hard.sort(function (a, b) { return a.right / a.of - b.right / b.of; });
        return out;
      },
      // For tests and the dev page: every step's task, built on demand.
      // own (slice 14, tests): drawn as one of his own tasks would be (a `fade` step asks his record), not free
      sample: function (power, stepId, easy, own) {
        var f = stepById(power, stepId);
        return f ? fresh1(power, f.step, null, !!easy, !own) : null;
      },
      // Slice 11, for the parent page and tests: per by-heart set (tv: 10'er-venner, pp: pluspar) how many pairs he has
      // "udenad" of how many, and each pair's record
      byHeart: function () {
        var out = {};
        lad('tal').forEach(function (s) {
          if (!s.heart) return;
          var pairs = {};
          s.heart.pairs.forEach(function (pr) { var e = bhGet(s.heart.set, pr); pairs[pr] = { udenad: udenad(e), days: e ? e.d.slice() : [], ms: e ? e.ms : null, met: e ? e.a : 0 }; });
          out[s.heart.set] = { step: s.id, of: s.heart.pairs.length, udenad: s.heart.pairs.filter(function (pr) { return pairs[pr].udenad; }).length, pairs: pairs, pool: heartPool(s) };
        });
        return out;
      },
      QUICK_MS: QUICK_MS,
      // For the setup screen: what a starting level means. Every kind of task of that class takes its turn: n = 0 is the
      // first kind, n = 1 the next, and so on round. A class with no step of its own shows the step the game aims for.
      example: function (power, grade, n, avoidId) {
        var steps = lad(power); if (!steps.length) return null;
        var g = clamp(grade | 0, 0, 5);
        var kinds = steps.filter(function (s) { return s.grade === g; });
        if (!kinds.length) kinds = [steps[targetIndex(power, g, st.lang)]];
        var at = (((n | 0) % kinds.length) + kinds.length) % kinds.length, step = kinds[at];
        return { stepId: step.id, name: step.name ? step.name[st.lang] : '', grade: step.grade, at: at, kinds: kinds.length, task: fresh1(power, step, avoidId || null, true) };
      },
      // Transparent per-category XP/levels (Tal, Ord, Mønstre, Trivsel) and unified adaptive mini-game difficulty.
      categories: function () {
        var snap = CX ? CX.snapshot(st) : {};
        var pr = brain.progress();
        var byId = {};
        pr.topics.forEach(function (t) { byId[t.id] = t; });
        return (CX ? CX.CATS : ['tal', 'ord', 'logik', 'hjerte']).map(function (id) {
          var base = snap[id] || { id: id, xp: 0, level: 1, into: 0, need: 30, pct: 0 };
          var t = byId[id];
          if (t) {
            var proved = 0, total = 0;
            t.classes.forEach(function (c) { proved += c.proved | 0; total += c.of | 0; });
            return Object.assign({}, base, { on: t.on, klass: t.klass, step: t.step, stepName: t.stepName, proved: proved, total: total, classes: t.classes });
          }
          // hjerte: band A/B/C and moments completed
          var hjBand = Math.min(2, (st.grade <= 1 ? 0 : st.grade <= 3 ? 1 : 2) + ((st.hj && st.hj.up) | 0));
          return Object.assign({}, base, { on: true, klass: st.grade, band: ['A', 'B', 'C'][hjBand], moments: (st.hj && st.hj.m) | 0, topics: clone((st.hj && st.hj.t) || {}) });
        });
      },
      // What he has earned since a screen opened: xpMark() when it opens (G.go), xpGained() at a game's end. Per topic with
      // something new: { topic, added, before, after }, the last two as levels. Never saved.
      xpMark: function () { if (CX) { CX.ensure(st); xpFrom = clone(st.cxp); } },
      xpGained: function () {
        if (!CX || !xpFrom) return [];
        CX.ensure(st);
        return CX.CATS.filter(function (c) { return st.cxp[c] > (xpFrom[c] | 0); }).map(function (c) {
          return { topic: c, added: st.cxp[c] - (xpFrom[c] | 0), before: CX.levelOf(xpFrom[c]), after: CX.levelOf(st.cxp[c]) };
        });
      },
      // Derive a mini-game's starting anchor tier from the child's real brain level (never capped by profile.grade alone).
      gameLevel: function (game, opts) {
        opts = opts || {};
        var maxTier = Math.max(0, opts.maxTier | 0);
        var anchor = opts.anchor != null ? opts.anchor : 0;
        if (!CX) return clamp(anchor | 0, 0, maxTier);
        return CX.getTier(st, game, maxTier, anchor);
      },
      // Record a completed mini-game round: persists adaptive tier and awards Category XP. game: false has no tier of its own, only XP.
      // Only when the task matches the curriculum step directly (sameTask: true) does it also record step mastery
      // evidence (q/ld/d/pr, respecting 2-day proof). It never writes P.le so it cannot distort level.target.
      recordGame: function (opts) {
        opts = opts || {};
        var topic = opts.topic || 'tal';
        var clean = !!opts.clean;
        var today = opts.today != null ? opts.today : 0;
        var stepRes = CX && opts.game !== false ? CX.stepGame(st, opts.game || topic, opts) : { tierBefore: 0, tierAfter: 0, rounds: 1 };
        var xpRes = CX ? CX.award(st, topic, clean) : null;
        var proven = false;
        if (opts.sameTask === true && opts.stepId && HARD.indexOf(topic) >= 0 && st.p[topic]) {
          var P = st.p[topic], f = stepById(topic, opts.stepId);
          if (f && P.pl >= PLACE && (clean || f.index <= P.si + 1)) {
            note(today);
            P.q = P.q || {}; P.ld = P.ld || {}; P.d = P.d || {}; P.pr = P.pr || [];
            var q = P.q[opts.stepId] = P.q[opts.stepId] || [];
            q.push(clean ? 1 : 0); if (q.length > M.LAST) q.shift();
            if (clean) {
              P.ld[opts.stepId] = today;
              var d = P.d[opts.stepId] = P.d[opts.stepId] || [];
              if (d.indexOf(today) < 0 && d.length < 2) d.push(today);
              if (P.pr.indexOf(opts.stepId) < 0 && stateOf(topic, opts.stepId) === 'proved') {
                P.pr.push(opts.stepId);
                (P.pd = P.pd || {})[opts.stepId] = today;
                proven = true;
              }
            }
          }
        }
        return { tierBefore: stepRes.tierBefore, tierAfter: stepRes.tierAfter, rounds: stepRes.rounds, xp: xpRes, proven: proven };
      },
      get lang() { return st.lang; }
    };
    return brain;
  }

  /* ---------- answer checking ---------- */
  function tileVals(task) { return (task.build.tiles || []).map(function (t) { return t.v; }); }
  function validPicks(ans, n) {
    if (!Array.isArray(ans)) return false;
    var seen = {};
    for (var i = 0; i < ans.length; i++) {
      var k = ans[i];
      if (typeof k !== 'number' || k < 0 || k >= n || (k | 0) !== k || seen[k]) return false;
      seen[k] = 1;
    }
    return true;
  }
  // Subset of tile indices summing to target: fewest tiles (dynamic programming over sums).
  function fewestSubset(vals, target) {
    var best = {}; best[0] = [];
    for (var i = 0; i < vals.length; i++) {
      var keys = Object.keys(best).map(Number).sort(function (a, b) { return b - a; });
      for (var j = 0; j < keys.length; j++) {
        var s = keys[j] + vals[i];
        if (s > target) continue;
        var cand = best[keys[j]].concat(i);
        if (!best[s] || best[s].length > cand.length) best[s] = cand;
      }
    }
    return best[target] || null;
  }
  function subsetWith(vals, target, mustFirst) {
    // Indices that include one tile of value mustFirst (picked first) and sum to target.
    for (var i = 0; i < vals.length; i++) {
      if (vals[i] !== mustFirst) continue;
      var rest = vals.slice(); rest[i] = Infinity;
      var sub = fewestSubset(rest.map(function (v) { return v === Infinity ? 1e9 : v; }), target - mustFirst);
      if (sub) return [i].concat(sub);
    }
    return null;
  }
  /* the arrow games, worked out here by their own route (src/content/natur.js has the walk the screen shows) */
  var STEP_D = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  function stoneAt(sg, x, y) { for (var i = 0; i < sg.stones.length; i++) if (sg.stones[i][0] === x && sg.stones[i][1] === y) return true; return false; }
  // whether a row of arrows takes him to the berry: he must stand on it before the edge or a stone stops him
  function walkTo(sg, row) {
    var x = sg.start[0], y = sg.start[1];
    for (var i = 0; i < row.length; i++) {
      var d = STEP_D[row[i]];
      if (!d) return false;
      x += d[0]; y += d[1];
      if (x < 0 || y < 0 || x >= sg.w || y >= sg.h || stoneAt(sg, x, y)) return false;
      if (x === sg.goal[0] && y === sg.goal[1]) return true;
    }
    return false;
  }
  // every cell's distance to the berry, by a breadth-first search round the stones
  function stepsFrom(sg) {
    var dist = {}, q = [sg.goal];
    dist[sg.goal.join(',')] = 0;
    while (q.length) {
      var c = q.shift();
      Object.keys(STEP_D).forEach(function (k) {
        var n = [c[0] + STEP_D[k][0], c[1] + STEP_D[k][1]], key = n.join(',');
        if (n[0] < 0 || n[1] < 0 || n[0] >= sg.w || n[1] >= sg.h || stoneAt(sg, n[0], n[1]) || key in dist) return;
        dist[key] = dist[c.join(',')] + 1; q.push(n);
      });
    }
    return dist;
  }
  // a right row: the shortest way; with a row laid already, that row with its one wrong arrow turned
  function stepsSolution(sg) {
    if (sg.row) {
      for (var i = 0; i < sg.row.length; i++) for (var k in STEP_D) {
        if (k === sg.row[i]) continue;
        var row = sg.row.slice(); row[i] = k;
        if (walkTo(sg, row)) return row;
      }
      return null;
    }
    var dist = stepsFrom(sg), at = sg.start.slice(), out = [];
    if (!(at.join(',') in dist)) return null;
    while (dist[at.join(',')] > 0) {
      for (var d in STEP_D) {
        var n = [at[0] + STEP_D[d][0], at[1] + STEP_D[d][1]];
        if (dist[n.join(',')] === dist[at.join(',')] - 1) { out.push(d); at = n; break; }
      }
    }
    return out;
  }
  function check(task, answer) {
    var r = { ok: false, smart: false, smartKey: null, solution: null };
    var ui = task.ui;
    if (ui === 'choice') {
      r.solution = task.choice.correct;
      r.ok = answer === task.choice.correct;
    } else if (ui === 'fill') {
      r.solution = task.fill.need;
      r.ok = answer === task.fill.need;
    } else if (ui === 'spell') {
      r.solution = task.spell.word;
      r.ok = typeof answer === 'string' && answer.toLocaleUpperCase() === task.spell.word;
    } else if (ui === 'breathe') {
      r.solution = true;
      r.ok = answer !== false;
    } else if (ui === 'secret') {
      r.solution = task.secret.word;
      r.ok = typeof answer === 'string' && answer.toLocaleUpperCase() === task.secret.word;
    } else if (ui === 'match') {
      r.solution = task.match.correct;
      r.ok = answer === task.match.correct;
    } else if (ui === 'beats') {
      r.solution = task.beats.n;
      r.ok = answer === task.beats.n;
    } else if (ui === 'give' && task.give.plates === 2) {
      // slice 14, two equal piles: the two plate counts; right when both hold the same and every berry is used
      var gh = task.give.n / 2;
      r.solution = [gh, gh];
      r.ok = Array.isArray(answer) && answer.length === 2 && answer[0] === answer[1] && answer[0] + answer[1] === task.give.n;
    } else if (ui === 'give') {
      r.solution = task.give.n;
      r.ok = answer === task.give.n;
    } else if (ui === 'place') {
      // slice 14, Tallinjen: the tapped whole number is his answer; only the right one is right
      r.solution = task.place.n;
      r.ok = answer === task.place.n;
    } else if (ui === 'shapes') {
      var want = [];
      task.shapes.items.forEach(function (it, k) { if (it.s === task.shapes.want) want.push(k); });
      r.solution = want;
      var got = Array.isArray(answer) ? answer.slice().sort(function (a, c) { return a - c; }) : null;
      r.ok = !!got && got.length === want.length && got.every(function (v, k) { return v === want[k]; });
    } else if (ui === 'test') {
      r.solution = task.test.correct;
      r.ok = answer === task.test.correct;
    } else if (ui === 'strings') {
      r.solution = task.strings.correct;
      r.ok = answer === task.strings.correct;
    } else if (ui === 'steps') {
      // any row of arrows that walks him to the berry is right, not only the shortest; with a row laid already, one
      // arrow of it is changed
      var sg = task.steps;
      // "Følg lyset" lights the way the help has just shown, also where another way is as short (2027-01-01)
      var mends = function (a) {
        return Array.isArray(a) && a.length > 0 && a.length <= sg.max && walkTo(sg, a) &&
          (!sg.row || (a.length === sg.row.length && a.filter(function (d, k) { return d !== sg.row[k]; }).length === 1));
      };
      var shownRow = (task.how || []).map(function (h) { return h && h.visual && h.visual.row; }).filter(mends)[0];
      r.solution = shownRow ? shownRow.slice() : stepsSolution(sg);
      r.ok = mends(answer);
    } else if (ui === 'build') {
      var b = task.build, vals = tileVals(task), sm = task.key && task.key.smart;
      var picks = validPicks(answer, vals.length) ? answer : null;
      if (b.op === 'product') {
        r.ok = !!picks && picks.length === 2 && vals[picks[0]] * vals[picks[1]] === b.target;
        for (var i = 0; i < vals.length && r.solution == null; i++)
          for (var j = i + 1; j < vals.length; j++) if (vals[i] * vals[j] === b.target) { r.solution = [i, j]; break; }
      } else {
        var sum = picks ? picks.reduce(function (a, k) { return a + vals[k]; }, 0) : -1;
        r.ok = !!picks && picks.length > 0 && sum === b.target && (!b.pick || picks.length === b.pick);
        if (b.pick) {
          // exactly b.pick orbs (slice 11, "Del et tal": two); the solution is the pair the help names (b.sol), else the
          // first pair that makes the target
          if (b.sol && b.sol.length === 2) {
            var si0 = vals.indexOf(b.sol[0]), si1 = vals.findIndex(function (v, k) { return k !== si0 && v === b.sol[1]; });
            if (si0 >= 0 && si1 >= 0 && b.sol[0] + b.sol[1] === b.target) r.solution = [si0, si1];
          }
          for (var pi = 0; pi < vals.length && r.solution == null; pi++)
            for (var pj = pi + 1; pj < vals.length; pj++) if (vals[pi] + vals[pj] === b.target) { r.solution = [pi, pj]; break; }
        } else if (sm && sm.type === 'prefix') {
          r.solution = subsetWith(vals, b.target, sm.v);
          if (r.ok) { var acc = 0; r.smart = picks.some(function (k) { acc += vals[k]; return acc === sm.v; }); }
        } else if (sm && sm.type === 'fewest') {
          r.solution = fewestSubset(vals, b.target);
          if (r.ok && r.solution) r.smart = picks.length === r.solution.length;
        } else if (sm && sm.type === 'set') {
          var want = sm.vals.slice(), sol = [];
          vals.forEach(function (v, k) { var at = want.indexOf(v); if (at >= 0) { want.splice(at, 1); sol.push(k); } });
          r.solution = want.length ? fewestSubset(vals, b.target) : sol;
          if (r.ok) {
            var got = picks.map(function (k) { return vals[k]; }).sort(function (a, c) { return a - c; });
            var exp = sm.vals.slice().sort(function (a, c) { return a - c; });
            r.smart = got.length === exp.length && got.every(function (v, k) { return v === exp[k]; });
          }
        } else {
          r.solution = fewestSubset(vals, b.target);
        }
        if (r.smart) r.smartKey = sm.id;
      }
    }
    if (r.ok && task.praise) r.praise = r.smart && task.smartPraise ? task.smartPraise : task.praise;
    return r;
  }

  /* ---------- verify: an independent second route ---------- */
  // Expression parser for the maths questions: numbers with , or . decimals, + − × x · : ÷ /, % and af/av/of, brackets, ▢.
  function tokenize(s) {
    var out = [], i = 0;
    s = String(s).replace(/−/g, '-').replace(/°C/g, '');
    while (i < s.length) {
      var c = s[i];
      if (c === ' ') { i++; continue; }
      var m = /^\d+(?:[.,]\d+)?/.exec(s.slice(i));
      if (m) { out.push({ t: 'n', v: parseFloat(m[0].replace(',', '.')) }); i += m[0].length; continue; }
      var w = /^(af|av|of)\b/.exec(s.slice(i));
      if (w) { out.push({ t: 'op', v: '*' }); i += w[0].length; continue; }
      if (c === '▢') { out.push({ t: 'x' }); i++; continue; }
      if ('+-'.indexOf(c) >= 0) { out.push({ t: 'op', v: c }); i++; continue; }
      if ('×x·*'.indexOf(c) >= 0) { out.push({ t: 'op', v: '*' }); i++; continue; }
      if (':÷/'.indexOf(c) >= 0) { out.push({ t: 'op', v: '/' }); i++; continue; }
      if (c === '%') { out.push({ t: 'pct' }); i++; continue; }
      if (c === '(' || c === ')' || c === '=') { out.push({ t: c }); i++; continue; }
      throw new Error('bad char ' + c);
    }
    return out;
  }
  function evalTokens(toks, x) {
    var i = 0;
    function peek() { return toks[i]; }
    function atom() {
      var t = toks[i++];
      if (!t) throw new Error('end');
      var v;
      if (t.t === 'n') v = t.v;
      else if (t.t === 'x') v = x;
      else if (t.t === '(') { v = expr(); if (!toks[i] || toks[i].t !== ')') throw new Error('bracket'); i++; }
      else if (t.t === 'op' && t.v === '-') v = -atom();
      else throw new Error('atom');
      while (peek() && peek().t === 'pct') { i++; v = v / 100; }
      return v;
    }
    function term() {
      var v = atom();
      while (peek() && peek().t === 'op' && (peek().v === '*' || peek().v === '/')) {
        var op = toks[i++].v, r = atom();
        v = op === '*' ? v * r : v / r;
      }
      return v;
    }
    function expr() {
      var v = term();
      while (peek() && peek().t === 'op' && (peek().v === '+' || peek().v === '-')) {
        var op = toks[i++].v, r = term();
        v = op === '+' ? v + r : v - r;
      }
      return v;
    }
    var v = expr();
    if (i !== toks.length) throw new Error('trailing');
    return v;
  }
  function near(a, b) { return Math.abs(a - b) < 1e-6; }
  // Solves "expr = expr" with one ▢ by search, without knowing how the task was made.
  function solveEq(q) {
    var sides = String(q).split('=');
    if (sides.length !== 2) throw new Error('need one =');
    var L = tokenize(sides[0]), R = tokenize(sides[1]);
    var f = function (x) { return evalTokens(L, x) - evalTokens(R, x); };
    var f0 = f(0), f1 = f(1), f2 = f(2);
    if (isFinite(f0) && isFinite(f1) && isFinite(f2) && near(f2 - f1, f1 - f0) && !near(f1, f0)) {
      var x = -f0 / (f1 - f0);
      return Math.round(x * 1e6) / 1e6;
    }
    var hits = [];
    for (var k = -100; k <= 2000; k++) { var v = f(k); if (isFinite(v) && near(v, 0)) hits.push(k); }
    if (hits.length !== 1) throw new Error('no unique solution');
    return hits[0];
  }
  function parseLabel(s) {
    var t = String(s).replace(/−/g, '-').replace(/\s*(kr|°C)$/, '').trim();
    if (!/^-?\d+(?:[.,]\d+)?$/.test(t)) return NaN;
    return parseFloat(t.replace(',', '.'));
  }
  function exactlyOne(options, correct, test) {
    var hits = [];
    options.forEach(function (o, i) { if (test(o)) hits.push(i); });
    if (hits.length !== 1) return 'expected exactly one right option, found ' + hits.length;
    if (hits[0] !== correct) return 'correct index ' + correct + ' but the right option is ' + hits[0];
    return true;
  }
  function checkVisual(v) {
    if (v == null) return true;
    if (typeof v !== 'object' || VISUALS.indexOf(v.type) < 0) return 'bad visual type ' + (v && v.type);
    var need = { big: ['text'], emoji: ['emoji'], dots: ['n'], clock: ['h', 'm'], frac: ['n', 'd', 'shape'], seq: ['items'], grid: ['size', 'cells'],
      balance: ['rows'], machine: ['pairs', 'ask'], line: ['min', 'max'], scene: ['emoji', 'text'], tally: ['n'], hear: ['n'], shapes: ['items', 'want'], figs: ['items'], lab: ['scene'], tens: ['t', 'o'], orbs: ['vals'], bars: ['items'], ruler: ['from', 'to', 'max'], bag: ['balls'], rank: ['names'] }[v.type];
    for (var i = 0; i < need.length; i++) if (v[need[i]] == null) return 'visual ' + v.type + ' lacks ' + need[i];
    if (v.type === 'grid' && (v.cells.length !== v.size * v.size || [2, 3].indexOf(v.size) < 0)) return 'grid size';
    if (v.type === 'frac' && ['pie', 'bar'].indexOf(v.shape) < 0) return 'frac shape';
    if (v.type === 'clock' && (v.h < 1 || v.h > 12 || v.m < 0 || v.m > 59)) return 'clock range';
    if (v.type === 'big' && String(v.text).length > 40) return 'big text too long';
    if (v.type === 'big' && v.above != null && (typeof v.above !== 'string' || v.above.length > 20)) return 'big: the line above is too long';
    if (v.type === 'dots' && v.ring != null && !(Array.isArray(v.rows) && (v.ring | 0) === v.ring && v.ring >= 0 && v.ring < v.rows.length && v.rows[v.ring] > 0)) return 'dots ring: not a row';
    if (v.type === 'line' && v.at != null && (v.at < v.min || v.at > v.max)) return 'line marker out of range';
    if (v.type === 'line' && v.hop && (v.hop.from + v.hop.by < v.min || v.hop.from + v.hop.by > v.max)) return 'line hop out of range';
    if (v.type === 'dots' && (v.n < 0 || v.n > (v.groups ? 100 : 50))) return 'dots range';
    if (v.type === 'dots' && v.groups != null && (!(v.groups >= 1 && v.groups <= 10) || (v.groups | 0) !== v.groups || v.n % v.groups || (v.span != null && (!(v.span >= v.n / v.groups && v.span <= 10) || (v.span | 0) !== v.span)))) return 'dots groups';
    if (v.type === 'dots' && v.add != null && (!(v.add >= 0 && v.add <= v.n) || (v.add | 0) !== v.add)) return 'dots add range';
    if (v.type === 'orbs' && (!Array.isArray(v.vals) || v.vals.length < 1 || v.vals.length > 4)) return 'orbs count';
    if (v.type === 'tally' && (v.n < 1 || v.n > 10 || (v.n | 0) !== v.n)) return v.type + ' range';
    // a number to hear: 1 to 10 in class 0, 11 to 19 in "10 plus et tal" (slice 11)
    if (v.type === 'hear' && (v.n < 1 || v.n > 19 || (v.n | 0) !== v.n)) return v.type + ' range';
    if (v.type === 'lab' && LABS.indexOf(v.scene) < 0) return 'lab scene ' + v.scene;
    if (v.type === 'tens' && (!(v.t >= 0 && v.t <= 2 && v.o >= 0 && v.o <= 9) || (v.t | 0) !== v.t || (v.o | 0) !== v.o || v.t * 10 + v.o < 1)) return 'tens range';
    if (v.type === 'tens' && v.swap && v.t < 1) return 'tens: the swap needs a ten';
    if (v.type === 'figs') {
      if (!Array.isArray(v.items) || v.items.length < 1 || v.items.length > 3) return 'figs items';
      for (var fi = 0; fi < v.items.length; fi++) {
        var fit = v.items[fi];
        if (!fit || FIG_CORNERS[fit.s] == null) return 'figs: no shape ' + (fit && fit.s);
        if (!(Math.abs(+fit.r || 0) <= FIG_TURN[fit.s])) return 'figs: ' + fit.s + ' turned ' + fit.r;
      }
      if (v.num != null && ['corners', 'edges', 'both'].indexOf(v.num) < 0) return 'figs num ' + v.num;
      if ((v.num === 'edges' || v.num === 'both') && v.items.some(function (x) { return x.s === 'circle'; })) return 'figs: a circle has no edges to number';
      if (v.mark != null && !((v.mark | 0) === v.mark && v.mark >= 0 && v.mark < v.items.length)) return 'figs mark';
    }
    if (v.type === 'bars' && !(v.items.length >= 3 && v.items.length <= 4 && v.items.every(function (x) { return x.e && x.n >= 1 && x.n <= 8 && (x.n | 0) === x.n; }))) return 'bars items';
    if (v.type === 'rank' && !(Array.isArray(v.names) && v.names.length === 3 && (v.mark == null || (v.mark >= 0 && v.mark < 3)))) return 'rank names';
    if (v.type === 'ruler' && !(v.from >= 0 && v.to - v.from >= 2 && v.to <= v.max)) return 'ruler range';
    if (v.type === 'bag' && !(v.balls.length >= 1 && v.balls.length <= 14 && v.balls.every(function (c) { return c >= 0 && c <= 3; }))) return 'bag balls';
    if (v.type === 'shapes' && (!Array.isArray(v.items) || !v.items.length || v.items.length > 8 || v.items.some(function (x) { return SHAPES.indexOf(x.s) < 0; }))) return 'shapes items';
    return true;
  }
  var SHAPES = ['circle', 'triangle', 'square'];
  // slice 15, t51's shapes (`figs`): t38's three and the rectangle, each with its corners; t38's own list stays as it is.
  // How far each may turn: a square no more than t38 turns it (on its corner it reads as a diamond), the rectangle less
  // (it must stay inside its card), a triangle any way
  var FIG_CORNERS = { circle: 0, triangle: 3, square: 4, rect: 4 };
  var FIG_TURN = { circle: 0, triangle: 360, square: 20, rect: 10 };
  var LABS = ['float', 'magnet', 'ramp', 'strings', 'grid'];
  function strings(task) {
    var out = [task.prompt, task.say];
    if (task.intro) out.push(task.intro);
    var blk = task[task.ui];
    if (blk && Array.isArray(blk.says)) blk.says.forEach(function (s) { out.push(s); });
    if (task.ui === 'match' && task.match.pieces) task.match.pieces.forEach(function (p) { out.push(p.say); });
    (task.how || []).forEach(function (h) { out.push(h.text, h.say); });
    if (task.praise) out.push(task.praise);
    if (task.smartPraise) out.push(task.smartPraise);
    if (task.choice) task.choice.options.forEach(function (o) { if (o.label) out.push(o.label); if (o.say != null) out.push(o.say); });
    if (task.visual && task.visual.text) out.push(task.visual.text);
    if (task.visual && task.visual.caption) out.push(task.visual.caption);
    if (task.visual && task.visual.say) out.push(task.visual.say);
    return out;
  }

  // Rule families for number sequences, used to find the gap independently.
  function fitsSeq(a) {
    var n = a.length, d = [], k;
    for (k = 1; k < n; k++) d.push(a[k] - a[k - 1]);
    var fams = [];
    if (d.every(function (x) { return near(x, d[0]); })) fams.push('diff');
    if (a.every(function (x) { return x !== 0; })) {
      var r = a[1] / a[0];
      if (r !== 1 && a.every(function (x, i) { return i === 0 || near(x, a[i - 1] * r); })) fams.push('ratio');
    }
    if (d.length >= 4 && !near(d[0], d[1]) && d.every(function (x, i) { return near(x, d[i % 2]); })) fams.push('alt');
    if (d.length >= 3) {
      var dd = [];
      for (k = 1; k < d.length; k++) dd.push(d[k] - d[k - 1]);
      if (!near(dd[0], 0) && dd.every(function (x) { return near(x, dd[0]); })) fams.push('second');
    }
    if (n >= 5 && a.every(function (x, i) { return i < 2 || near(x, a[i - 1] + a[i - 2]); })) fams.push('fib');
    return fams;
  }
  function seqGap(items) {
    var gi = items.indexOf('?');
    if (gi < 0) throw new Error('no gap');
    var nums = items.map(function (x) { return x === '?' ? null : parseLabel(x); });
    if (nums.some(function (x, i) { return i !== gi && isNaN(x); })) throw new Error('not numbers');
    var hits = [];
    for (var x = -200; x <= 3000; x++) {
      var a = nums.slice(); a[gi] = x;
      if (fitsSeq(a).length) hits.push(x);
    }
    if (hits.length !== 1) throw new Error('sequence has ' + hits.length + ' fits');
    return hits[0];
  }
  function patternGap(items) {
    var gi = items.indexOf('?'), n = items.length;
    for (var p = 2; p <= n / 2; p++) {
      var ok = true, val = null;
      for (var i = 0; i < n && ok; i++) {
        if (i === gi) continue;
        for (var j = i + p; j < n; j += p) { if (j !== gi && items[j] !== items[i]) { ok = false; break; } }
      }
      if (!ok) continue;
      for (var k = gi % p; k < n; k += p) if (k !== gi) { val = items[k]; break; }
      // the repeating unit must be shown at least twice around the gap
      if (val != null && n >= 2 * p) return val;
    }
    throw new Error('no period');
  }
  function latinGap(size, cells) {
    var syms = [];
    cells.forEach(function (c) { if (c !== '?' && c !== '' && syms.indexOf(c) < 0) syms.push(c); });
    if (syms.length !== size) throw new Error('grid needs ' + size + ' symbols');
    var blanks = [];
    cells.forEach(function (c, i) { if (c === '?' || c === '') blanks.push(i); });
    var gi = cells.indexOf('?'), answers = {};
    var g = cells.slice();
    function okAt(i) {
      var r = Math.floor(i / size), c = i % size;
      for (var k = 0; k < size; k++) {
        var a = r * size + k, b = k * size + c;
        if (a !== i && g[a] === g[i]) return false;
        if (b !== i && g[b] === g[i]) return false;
      }
      return true;
    }
    (function rec(bi) {
      if (bi === blanks.length) { answers[g[gi]] = 1; return; }
      var at = blanks[bi];
      syms.forEach(function (s) { g[at] = s; if (okAt(at)) rec(bi + 1); g[at] = ''; });
    })(0);
    var keys = Object.keys(answers);
    if (keys.length !== 1) throw new Error('grid has ' + keys.length + ' answers');
    return keys[0];
  }
  function balanceSolve(rows, ask) {
    var unknown = [];
    rows.forEach(function (r) { r.left.forEach(function (x) { if (typeof x === 'string' && unknown.indexOf(x) < 0) unknown.push(x); }); });
    if (!unknown.length || unknown.length > 2) throw new Error('balance unknowns');
    var sols = {};
    var vals = {};
    (function rec(k) {
      if (k === unknown.length) {
        var all = rows.every(function (r) {
          return r.left.reduce(function (a, x) { return a + (typeof x === 'number' ? x : vals[x]); }, 0) === r.right;
        });
        if (all) sols[vals[ask]] = 1;
        return;
      }
      for (var v = 1; v <= 40; v++) { vals[unknown[k]] = v; rec(k + 1); }
    })(0);
    var keys = Object.keys(sols);
    if (keys.length !== 1) throw new Error('balance has ' + keys.length + ' answers');
    return Number(keys[0]);
  }
  function machineSolve(pairs, ask) {
    var preds = {};
    for (var a = 1; a <= 10; a++) for (var b = -30; b <= 30; b++) {
      if (pairs.every(function (p) { return p[0] * a + b === p[1]; })) preds[ask * a + b] = 1;
      if (pairs.every(function (p) { return (p[0] + b) * a === p[1]; })) preds[(ask + b) * a] = 1;
    }
    var keys = Object.keys(preds);
    if (keys.length !== 1) throw new Error('machine has ' + keys.length + ' answers');
    return Number(keys[0]);
  }
  function perms(arr) {
    if (arr.length <= 1) return [arr.slice()];
    var out = [];
    arr.forEach(function (x, i) {
      var rest = arr.slice(0, i).concat(arr.slice(i + 1));
      perms(rest).forEach(function (p) { out.push([x].concat(p)); });
    });
    return out;
  }
  function riddleSolve(m) {
    var answers = {};
    if (m.kind === 'order') {
      // perm lists names from most to least
      perms(m.names).forEach(function (p) {
        var ok = m.facts.every(function (f) { return p.indexOf(f[0]) < p.indexOf(f[1]); });
        if (ok) answers[m.ask === 'max' ? p[0] : p[p.length - 1]] = 1;
      });
    } else if (m.kind === 'has') {
      perms(m.items).forEach(function (p) {
        // p[i] is the item names[i] has
        var ok = m.facts.every(function (f) { var has = p[m.names.indexOf(f[0])] === f[1]; return f[2] ? has : !has; });
        if (ok) answers[m.names[p.indexOf(m.askItem)]] = 1;
      });
    } else if (m.kind === 'row') {
      perms(m.names).forEach(function (p) {
        var ok = m.facts.every(function (f) {
          if (f[1] === 'before') return p.indexOf(f[0]) < p.indexOf(f[2]);
          if (f[1] === 'last') return p.indexOf(f[0]) === p.length - 1;
          if (f[1] === 'first') return p.indexOf(f[0]) === 0;
          if (f[1] === 'next') return Math.abs(p.indexOf(f[0]) - p.indexOf(f[2])) === 1;
          return false;
        });
        if (ok) answers[m.ask === 'first' ? p[0] : m.ask === 'last' ? p[p.length - 1] : p[1]] = 1;
      });
    }
    var keys = Object.keys(answers);
    if (keys.length !== 1) throw new Error('riddle has ' + keys.length + ' answers');
    return keys[0];
  }
  function lexWord(e, lang) {
    var O = content().ord;
    if (!O) return null;
    for (var i = 0; i < O.lex.length; i++) if (O.lex[i][0] === e) return O.lex[i][1 + LANGS.indexOf(lang)];
    return null;
  }

  // the English word a spoken line says: the first sentence tagged [en] (src/voice.js plays it in the English voice)
  function enSaid(text) {
    var m = /(?:^|[.!?…]\s+)\[en\]\s*([^.!?…]+)[.!?…]/.exec(String(text || ''));
    return m ? m[1].trim().toLowerCase() : null;
  }
  function lexEmojis(word, lang) {
    var O = content().ord, out = [];
    if (!O) return out;
    O.lex.forEach(function (r) { var w = r[1 + LANGS.indexOf(lang)]; if (w && w.toLowerCase() === word) out.push(r[0]); });
    return out;
  }
  // an independent copy of the English numbers and colours (the content file has its own)
  var EN_NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  var EN_COL = { red: '🔴', orange: '🟠', yellow: '🟡', green: '🟢', blue: '🔵', purple: '🟣', black: '⚫', white: '⚪', brown: '🟤' };
  // A spoken line may mark a sentence as English with "[en] " at its start, and nowhere else.
  function badTag(s) {
    var at = String(s).indexOf('[');
    while (at >= 0) {
      if (String(s).slice(at, at + 5) !== '[en] ') return 'bad tag in: ' + s;
      if (at > 0 && !/[.!?…] $/.test(String(s).slice(Math.max(0, at - 2), at))) return 'English tag not at a sentence start: ' + s;
      at = String(s).indexOf('[', at + 1);
    }
    return null;
  }

  function verifySemantic(task) {
    var k = task.key || {}, ch = task.choice, v = task.visual;
    var numOpt = function (want) { return exactlyOne(ch.options, ch.correct, function (o) { return near(parseLabel(o.label), want); }); };
    var labOpt = function (want) { return exactlyOne(ch.options, ch.correct, function (o) { return o.label === want; }); };
    switch (k.type) {
      case 'eq': {
        var x = solveEq(k.q);
        if (v && v.type === 'big' && v.text.indexOf('▢') >= 0) {
          var vq = solveEq(v.text.replace(/ kr/g, ''));
          if (!near(vq, x)) return 'visual and question disagree';
        }
        // a picture of the sum (pluspar with dots, slice 11): its dots are the answer
        if (k.dots && !(v && v.type === 'dots' && v.n === x)) return 'the dots do not show ' + x;
        if (task.ui === 'choice') return numOpt(x);
        if (task.ui === 'build') {
          if (!near(task.build.target, x)) return 'target ' + task.build.target + ' but the question gives ' + x;
          return buildReach(task);
        }
        if (task.ui === 'fill') return near(task.fill.need, x) ? true : 'fill need ' + task.fill.need + ' vs ' + x;
        return 'eq on ' + task.ui;
      }
      // slice 15, Næsten det samme: the sum worked out again, and the fact the help starts from checked by its own
      // route: a 10'er-ven (a + b = 10) that the asked sum is one more or one less than, or a pluspar the asked sum
      // is the moved-one version of (both numbers one away from it). Never a near double (t11's) or 10 + n
      case 'near': {
        var nq = /^(\d+) \+ (\d+) = ▢$/.exec(k.q), nf = /^(\d+) \+ (\d+) = (\d+)$/.exec(k.kf || '');
        if (!nq || !nf || !v || v.type !== 'big' || v.text !== k.q) return 'near: the sum is not shown';
        var na = +nq[1], nb = +nq[2], fa = +nf[1], fb = +nf[2], fs = +nf[3], ns = na + nb;
        if (fa + fb !== fs) return 'near: the known fact ' + k.kf + ' is wrong';
        if (Math.abs(na - nb) === 1) return 'near: ' + na + ' + ' + nb + ' is a near double';
        if (na < 1 || nb < 1 || na === 10 || nb === 10 || ns > 20) return 'near: ' + na + ' + ' + nb + ' is not a sum for this step';
        if (k.f === 'move' && ns === 10) return 'near: ' + na + ' + ' + nb + ' is a 10\'er-ven';
        if (k.f === 'move') {
          if (fa !== fb || Math.abs(na - nb) !== 2 || Math.min(na, nb) + 1 !== fa || ns !== fs) return 'near: ' + k.q + ' is not one moved from ' + k.kf;
        } else if (k.f === 'more' || k.f === 'less') {
          if (fs !== 10 || na !== fa || nb - fb !== (k.f === 'more' ? 1 : -1)) return 'near: ' + k.q + ' is not one ' + k.f + ' than ' + k.kf;
        } else return 'near: no form ' + k.f;
        // move one writes the pluspar without its sum, so the answer is not on screen (Steve, 2026-12-04, slice 15 answer 3)
        var nabove = k.f === 'move' ? fa + ' + ' + fb : k.kf;
        if (k.e ? v.above !== nabove : v.above != null) return 'near: the fact above the sum is ' + (k.e ? 'missing' : 'shown on the full range');
        var nh0 = task.how[0], nhl = task.how[task.how.length - 1];
        if (k.f === 'move' ? nhl.text !== k.kf : nh0.text !== k.kf) return 'near: the help does not show ' + k.kf;
        return numOpt(ns);
      }
      case 'fillcount': {
        var n = v.type === 'big' ? parseLabel(v.text) : v.n;
        return task.fill.need === n && n <= task.fill.total ? true : 'fill need ' + task.fill.need + ' vs ' + n;
      }
      case 'count': return numOpt(v.n);
      // slice 11: a ten bar and loose ones, counted again here; the number itself is not on the screen
      case 'tens': {
        if (!v || v.type !== 'tens' || v.num || v.swap) return 'tens: the picture must be the bar and the ones, no number';
        if (v.t !== 1) return 'tens: one ten bar';
        var nt = 10 * v.t + v.o;
        if (nt < 11 || nt > 19) return 'tens: 11 to 19';
        return numOpt(nt);
      }
      // slice 11: hear a number and pick how it is written. The number is said, never shown; the wrong choices are its
      // digits swapped and its ones digit alone (11: no swap, so 1 and 10)
      case 'hearnum': {
        if (!v || v.type !== 'hear') return 'hearnum: needs the hear picture';
        var hn = v.n, ho = hn % 10, said = /(\d+)\.$/.exec(task.say);
        if (!(hn >= 11 && hn <= 19)) return 'hearnum: 11 to 19';
        if (!said || +said[1] !== hn || (v.say && v.say !== task.say)) return 'hearnum: the number is not spoken';
        if (new RegExp('(^|\\D)' + hn + '($|\\D)').test(task.prompt)) return 'hearnum: the number is on the screen';
        var labs = ch.options.map(function (o) { return o.label; }).sort();
        var want = (ho === 1 ? ['1', '10', '11'] : [String(ho), String(hn), String(ho * 10 + 1)]).sort();
        if (labs.join() !== want.join()) return 'hearnum: choices ' + labs.join() + ' want ' + want.join();
        return labOpt(String(hn));
      }
      case 'clock': {
        var want = v.h + ':' + (v.m < 10 ? '0' : '') + v.m;
        return labOpt(want);
      }
      case 'seqnum': return numOpt(seqGap(v.items));
      case 'seqpat': {
        var p = patternGap(v.items);
        return exactlyOne(ch.options, ch.correct, function (o) { return o.emoji === p; });
      }
      case 'grow': {
        var counts = v.items.map(function (it) { return it === '?' ? '?' : String(Array.from(it).filter(function (c) { return c === k.unit; }).length); });
        var g = seqGap(counts);
        return exactlyOne(ch.options, ch.correct, function (o) { return o.visual && o.visual.n === g; });
      }
      case 'grid': {
        var a = latinGap(v.size, v.cells);
        return exactlyOne(ch.options, ch.correct, function (o) { return o.emoji === a; });
      }
      case 'balance': return numOpt(balanceSolve(v.rows, k.ask));
      case 'machine': return numOpt(machineSolve(v.pairs, v.ask));
      case 'odd': {
        var cats = content().logik.cats;
        var cs = ch.options.map(function (o) { return cats[o.emoji]; });
        if (cs.some(function (c) { return !c; })) return 'odd: unknown picture';
        return exactlyOne(ch.options, ch.correct, function (o, i) {
          var mine = cats[o.emoji];
          return cs.filter(function (c) { return c === mine; }).length === 1 && cs.filter(function (c) { return c !== mine; }).every(function (c, j, arr) { return c === arr[0]; });
        });
      }
      case 'riddle': return labOpt(riddleSolve(k.m));
      case 'firstletter': {
        var w = lexWord(v.emoji, k.lang);
        if (!w) return 'word missing for ' + v.emoji;
        return labOpt(w[0].toLocaleUpperCase());
      }
      case 'case': return labOpt(v.text.toLocaleLowerCase());
      case 'order': {
        var od = task.spell.tiles.map(Number), up1 = od.slice().sort(function (x, y) { return x - y; });
        if (up1.some(function (x, i) { return !(x >= 1 && x <= 9) || (i && x === up1[i - 1]); })) return 'order: the numbers';
        return up1.join('') === task.spell.word ? true : 'order ' + task.spell.word + ' vs ' + up1.join('');
      }
      case 'spell': {
        var w2 = lexWord(v.emoji, k.lang);
        if (!w2) return 'word missing for ' + v.emoji;
        return w2.toLocaleUpperCase() === task.spell.word ? true : 'spell word ' + task.spell.word + ' vs ' + w2;
      }
      case 'english': {
        var w3 = lexWord(v.emoji, 'en');
        if (!w3) return 'no English word';
        // cards he can hear: each card's speaker says that card's own word, in the English voice
        var badSay = ch.options.filter(function (o) { return o.say != null && enSaid(o.say) !== String(o.label).toLowerCase(); })[0];
        if (badSay) return 'card ' + badSay.label + ' says ' + badSay.say;
        return labOpt(w3);
      }
      case 'enpic': {
        // the English word is the one the voice says, or, when he reads it, the one on the screen
        var we = v && v.type === 'big' ? String(v.text).toLowerCase() : enSaid(task.say);
        if (!we) return 'no English word in the task';
        var pics = lexEmojis(we, 'en');
        if (!pics.length) return 'English word ' + we + ' has no picture';
        return exactlyOne(ch.options, ch.correct, function (o) { return pics.indexOf(o.emoji) >= 0; });
      }
      case 'enword': {
        var wn = enSaid(task.say);
        if (!wn) return 'no English word in the task';
        var num = EN_NUM.indexOf(wn), col = EN_COL[wn];
        if (num < 1 && !col) return 'unknown English word ' + wn;
        return exactlyOne(ch.options, ch.correct, function (o) { return num >= 1 ? parseLabel(o.label) === num : o.emoji === col; });
      }
      case 'rhyme': {
        var O = content().ord, groups = O.rhymes[k.lang];
        var gOf = function (w) { for (var i = 0; i < groups.length; i++) if (groups[i].indexOf(w) >= 0) return i; return -1; };
        var tg = gOf(k.target);
        if (tg < 0) return 'rhyme target unknown';
        if (ch.options.some(function (o) { return gOf(o.label) < 0; })) return 'rhyme option unknown';
        return exactlyOne(ch.options, ch.correct, function (o) { return gOf(o.label) === tg && o.label !== k.target; });
      }
      case 'compound': {
        var list = content().ord.compounds[k.lang];
        var whole = {};
        list.forEach(function (c) { whole[c[0] + c[1]] = 1; });
        return exactlyOne(ch.options, ch.correct, function (o) { return !!whole[k.first + o.label]; });
      }
      case 'opposite': {
        var ops = content().ord.opposites[k.lang];
        var t = v.text;
        var rights = ops.filter(function (o) { return o[0] === t; }).map(function (o) { return o[1]; });
        var also = ops.filter(function (o) { return o[1] === t; }).map(function (o) { return o[0]; });
        if (rights.length !== 1) return 'opposite target ' + t + ' has ' + rights.length + ' answers';
        var bad = ch.options.some(function (o, i) { return i !== ch.correct && also.indexOf(o.label) >= 0; });
        if (bad) return 'a wrong option is also an opposite';
        return labOpt(rights[0]);
      }
      case 'wordclass': {
        var wc = content().ord.classes[k.lang];
        var clsOf = function (w) { for (var c in wc) if (wc[c].indexOf(w) >= 0) return c; return null; };
        if (ch.options.some(function (o) { return !clsOf(o.label); })) return 'word class unknown';
        return exactlyOne(ch.options, ch.correct, function (o) { return clsOf(o.label) === k.cls; });
      }
      case 'sentence': {
        var S = content().ord.sentences[k.set];
        var item = S.filter(function (s) { return s[0] === v.text; })[0];
        if (!item) return 'sentence unknown';
        return labOpt(item[1]);
      }
      case 'heart': return true;
      // the class 0 pack: each answer worked out again from the pictures' names
      case 'beats': {
        var wb = lexWord(task.beats.emoji, k.lang), ob = content().ord;
        if (!wb) return 'beats: word missing';
        var nv = ob.vowels(wb);
        return nv === task.beats.n ? true : 'beats: ' + wb + ' has ' + nv + ' vowels but ' + task.beats.n + ' beats';
      }
      case 'rhymepiece': {
        var groups = content().ord.rhymePics, mt2 = task.match;
        var gOf2 = function (e) { for (var i = 0; i < groups.length; i++) if (groups[i].indexOf(e) >= 0) return i; return -1; };
        var tg2 = gOf2(mt2.target);
        if (tg2 < 0 || mt2.pieces.some(function (p) { return gOf2(p.emoji) < 0; })) return 'rhyme piece unknown';
        var badName = mt2.pieces.filter(function (p) { var w = lexWord(p.emoji, k.lang); return !w || p.say !== w.charAt(0).toLocaleUpperCase() + w.slice(1) + '.'; })[0];
        if (badName) return 'piece says ' + badName.say;
        return exactlyOne(mt2.pieces, mt2.correct, function (p) { return gOf2(p.emoji) === tg2 && p.emoji !== mt2.target; });
      }
      case 'secret': {
        var sw2 = task.secret, tw = lexWord(sw2.target, k.lang);
        if (!tw || tw.toLocaleUpperCase() !== sw2.word) return 'secret word is not the picture: ' + sw2.word;
        for (var q = 0; q < sw2.pics.length; q++) {
          var pw2 = lexWord(sw2.pics[q], k.lang);
          if (!pw2 || pw2.charAt(0).toLocaleUpperCase() !== sw2.word[q]) return 'picture ' + sw2.pics[q] + ' does not start with ' + sw2.word[q];
          if (/^(hj|hv|c|ch|z)/.test(pw2)) return 'picture ' + pw2 + ' has a silent or odd first letter';
        }
        return true;
      }
      case 'samenum': {
        var amt = function (vv) { return !vv ? NaN : vv.type === 'big' ? parseLabel(vv.text) : vv.n; };
        var want2 = amt(v);
        if (!(want2 >= 1 && want2 <= 10)) return 'samenum out of 1 to 10';
        if (v.type === 'hear' && !new RegExp('(^|\\D)' + want2 + '\\.$').test(task.say)) return 'samenum: the number is not spoken';
        var forms = ch.options.map(function (o) { return o.visual ? o.visual.type : 'num'; });
        if (forms.indexOf(v.type === 'big' ? 'num' : v.type) >= 0) return 'samenum: an option looks like the question';
        return exactlyOne(ch.options, ch.correct, function (o) { return (o.visual ? amt(o.visual) : parseLabel(o.label)) === want2; });
      }
      case 'give': {
        var m2 = /(\d+)/.exec(task.say), ng = m2 ? +m2[1] : NaN;
        if (ng !== task.give.n || String(task.prompt).indexOf(String(ng)) < 0) return 'give: asks for ' + ng + ' but needs ' + task.give.n;
        return true;
      }
      // slice 14, Tallinjen: worked out again from the line. The number is spoken and is not written on the line; the
      // help hops from the nearest written number to it and its last step marks it
      case 'place': {
        var pq = task.place, pm = pq.marks;
        if (pm.indexOf(pq.n) >= 0) return 'place: the number is written on the line';
        if (!new RegExp('(^|\\D)' + pq.n + '\\.$').test(task.say)) return 'place: the number is not spoken';
        var pnear = Math.min.apply(null, pm.map(function (m) { return Math.abs(m - pq.n); }));
        var hop = null, end = null;
        task.how.forEach(function (h) { var hv = h.visual; if (hv && hv.type === 'line') { if (hv.hop) hop = hv.hop; if (hv.at != null) end = hv.at; } });
        if (!hop || pm.indexOf(hop.from) < 0 || hop.from + hop.by !== pq.n || Math.abs(hop.by) !== pnear) return 'place: the help does not hop from the nearest written number';
        if (end !== pq.n) return 'place: the help does not end on the number';
        return true;
      }
      // slice 14, Mængder til 20: the amount worked out again from the frames (or the spoken and shown number), 11 to
      // 20, exactly one card the same, the cards in the other form, and the help starting at 10 and ending on 10 + ones
      case 'samenum20': {
        var a20 = function (vv) { return !vv ? NaN : vv.type === 'big' ? parseLabel(vv.text) : vv.type === 'dots' && vv.frame ? vv.n : NaN; };
        var w20 = a20(v), cs20 = task.choice.options, h20 = task.how;
        if (!(w20 >= 11 && w20 <= 20)) return 'samenum20: ' + w20 + ' is outside 11 to 20';
        if (v.type === 'big' && !new RegExp('(^|\\D)' + w20 + '\\.$').test(task.say)) return 'samenum20: the number is not spoken';
        if (cs20.length !== 3 || !cs20.every(function (o) { return v.type === 'big' ? (o.visual && o.visual.type === 'dots' && o.visual.frame) : (!o.visual && o.label != null); })) return 'samenum20: the cards are not in the other form';
        if (!cs20.every(function (o) { var k = o.visual ? a20(o.visual) : parseLabel(o.label); return k >= 11 && k <= 20; })) return 'samenum20: a card is outside 11 to 20';
        if (!cs20.every(function (o) { return o.visual || /^\d+$/.test(String(o.label)); })) return 'samenum20: a number card is not a whole number';
        // frames hold whole berries only (a frame count like 13.5 would draw 13 and check as 13.5)
        var fr20 = [v].concat(cs20.map(function (o) { return o.visual; }), h20.map(function (h) { return h.visual; })).filter(function (x) { return x && x.type === 'dots'; });
        if (!fr20.every(function (x) { return x.n === Math.floor(x.n); })) return 'samenum20: a frame picture is not a whole number';
        var hs0 = h20[0].visual, hl = h20[h20.length - 1], hlv = hl.visual;
        if (!hs0 || hs0.type !== 'dots' || !hs0.frame || hs0.n !== w20 || hs0.add !== w20 - 10) return 'samenum20: the help does not start at the full frame';
        if (!hlv || hlv.type !== 'dots' || !hlv.frame || hlv.n !== w20 || hlv.add !== w20 - 10) return 'samenum20: the last help picture is not the amount';
        if (hl.text !== '10 + ' + (w20 - 10) + ' = ' + w20) return 'samenum20: the written sum is not 10 + ' + (w20 - 10) + ' = ' + w20;
        if (!Object.keys(SP).some(function (l) { return hl.say === '10 ' + SP[l].plus + ' ' + (w20 - 10) + ' ' + SP[l].eq + ' ' + w20 + '.'; })) return 'samenum20: the help does not end on 10 + ' + (w20 - 10);
        return exactlyOne(cs20, task.choice.correct, function (o) { return (o.visual ? a20(o.visual) : parseLabel(o.label)) === w20; });
      }
      // slice 14, lige og ulige: the right card, two paired cards, the number shown, the pairs in the help, the word last
      case 'parity': {
        var pk = task.key, pn = pk.n, podd = pn % 2, po = task.choice.options, plast = task.how[task.how.length - 1];
        if (!(pn >= 1 && pn <= 20)) return 'parity: ' + pn + ' is outside 1 to 20';
        if (task.choice.correct !== podd) return 'parity: the right card is not ' + (podd ? 'odd' : 'even');
        if (po.length !== 2 || !po.every(function (o) { return o.visual && o.visual.type === 'dots' && o.visual.pairs && o.visual.n > 0; }) || po[0].visual.n % 2 !== 0 || po[1].visual.n % 2 !== 1) return 'parity: the cards are not all in pairs, then one left over';
        if (!po[0].say || !po[1].say) return 'parity: a card has no word to say';
        if (pk.pic ? !(task.visual && task.visual.type === 'dots' && task.visual.pairs && task.visual.n === pn) : !(task.visual && task.visual.type === 'big' && task.visual.text === String(pn) && task.say.indexOf(pn + '. ') === 0)) return 'parity: the task does not show ' + pn;
        if (!task.how.every(function (h) { return h.visual && h.visual.type === 'dots' && h.visual.pairs && h.visual.n === pn; })) return 'parity: the help does not show ' + pn + ' in pairs';
        if (!/ \S+\.$/.test(plast.say) || plast.say.slice(plast.say.lastIndexOf(' ') + 1).toLowerCase() !== po[podd].say.toLowerCase()) return 'parity: the help does not end on the answer';
        return true;
      }
      // slice 14, two equal piles: half of the berries on each plate, and the help ends on that pluspar
      case 'share': {
        var gs = task.give, sh2 = gs.n / 2, endH = task.how[task.how.length - 1];
        if (gs.plates !== 2) return 'share: two plates';
        if (/\d/.test(task.prompt + task.say)) return 'share: the instruction names no number';
        if (!Object.keys(SP).some(function (l) { return endH.say === sh2 + ' ' + SP[l].plus + ' ' + sh2 + ' ' + SP[l].eq + ' ' + gs.n + '.'; })) return 'share: the help does not end on ' + sh2 + ' + ' + sh2;
        if (!endH.visual || endH.visual.type !== 'dots' || endH.visual.n !== gs.n || endH.visual.cols !== sh2) return 'share: the help does not show two rows of ' + sh2;
        var dealV = task.how[0].visual;
        if (!dealV || dealV.type !== 'dots' || !dealV.deal || dealV.n !== gs.n || dealV.frame || dealV.pairs || dealV.groups || dealV.cols) return 'share: the help does not first deal one to each in turn';
        return true;
      }
      // slice 15, Kanter og hjørner: the count worked out again from the shape drawn (FIG_CORNERS: a polygon has as many
      // edges as corners, a circle 0 corners and is never asked about edges), and the spoken question asks what the
      // key says. The help numbers what is counted, and on a polygon its last step names both counts
      case 'corners': {
        if (!v || v.type !== 'figs' || v.items.length !== 1) return 'corners: one shape';
        var cs = v.items[0].s, cn = FIG_CORNERS[cs], cedge = k.ask === 'edges';
        if (k.ask !== 'corners' && !cedge) return 'corners: asks ' + k.ask;
        if (cedge && cs === 'circle') return 'corners: a circle is never asked about edges';
        if (!(cedge ? /kanter|edges/ : /hjørner|corners/).test(task.say)) return 'corners: the spoken question does not ask about ' + k.ask;
        var cl = task.how[task.how.length - 1];
        if (cs !== 'circle' && !(cl.visual && cl.visual.type === 'figs' && cl.visual.num === 'both' && (cl.say.match(new RegExp('(^|\\D)' + cn + '(\\D|$)', 'g')) || []).length === 2)) return 'corners: the help does not end on ' + cn + ' corners and ' + cn + ' edges';
        if (cs !== 'circle' && !(task.how[0].visual && task.how[0].visual.num === (cedge ? 'edges' : 'corners'))) return 'corners: the help does not number the ' + k.ask;
        return numOpt(cn);
      }
      case 'findfig': {
        var fo = task.choice.options, fcounts = fo.map(function (o) { return o.visual && o.visual.type === 'figs' && o.visual.items.length === 1 ? FIG_CORNERS[o.visual.items[0].s] : NaN; });
        if (fo.length !== 3 || fcounts.some(function (x) { return isNaN(x); })) return 'findfig: three shape cards';
        if (fcounts.filter(function (x, i) { return fcounts.indexOf(x) === i; }).length !== 3) return 'findfig: two cards have the same number of corners';
        if ([0, 3, 4].indexOf(k.n) < 0 || !new RegExp('(^|\\D)' + k.n + '(\\D|$)').test(task.say)) return 'findfig: the number of corners is not spoken';
        if (!v || v.type !== 'big' || v.text !== String(k.n)) return 'findfig: the number of corners is not shown';
        var fm = task.how[task.how.length - 1].visual;
        if (!fm || fm.type !== 'figs' || fm.mark !== task.choice.correct) return 'findfig: the help does not mark the right shape';
        return exactlyOne(fo, task.choice.correct, function (o) { return fcounts[fo.indexOf(o)] === k.n; });
      }
      case 'shapes': {
        var cnt = task.shapes.items.filter(function (it) { return it.s === task.shapes.want; }).length;
        if (cnt < 2 || cnt > 4 || task.shapes.items.length - cnt < 2) return 'shapes: ' + cnt + ' of ' + task.shapes.items.length;
        var nm = { circle: /cirkl|circle/, triangle: /trekant|triangle/, square: /firkant|square/ }[task.shapes.want];
        return nm && nm.test(task.say.toLowerCase()) ? true : 'shapes: the spoken name is not the wanted shape';
      }
      // Natur og teknik (slice 5): each answer worked out again from this copy of the fact list in slice-5.md
      case 'float': {
        var tt = task.test, fl = NATUR_FLOATS[tt.thing];
        if (fl == null) return 'float: ' + tt.thing + ' is not in the fact list';
        if (tt.correct !== (fl ? 0 : 1)) return 'float: ' + tt.thing + (fl ? ' floats' : ' sinks');
        var hv = task.how[0].visual;
        if (!hv || hv.thing !== tt.thing || hv.floats !== fl) return 'float: the how shows something else';
        if (new RegExp(fl ? 'flyder' : 'synker').test(task.how[0].text) === false) return 'float: the how says the wrong thing';
        return true;
      }
      case 'magnet': {
        var tm = task.test, pl = NATUR_MAGNET[tm.thing];
        if (pl == null) return 'magnet: ' + tm.thing + ' is not in the fact list';
        if (tm.correct !== (pl ? 0 : 1)) return 'magnet: ' + tm.thing + (pl ? ' is pulled' : ' is not pulled');
        var hm = task.how[0].visual;
        if (!hm || hm.thing !== tm.thing || hm.pulls !== pl) return 'magnet: the how shows something else';
        if (/ikke/.test(task.how[0].text) === pl) return 'magnet: the how says the wrong thing';
        return true;
      }
      case 'ramp': {
        var ta = task.test.angles;
        if (!Array.isArray(ta) || ta.length !== 2 || Math.abs(ta[0] - ta[1]) < 12) return 'ramp: the two ramps must differ clearly';
        return task.test.correct === (ta[0] > ta[1] ? 0 : 1) ? true : 'ramp: the steeper ramp is ' + (ta[0] > ta[1] ? 0 : 1);
      }
      case 'legs': {
        var nl = NATUR_LEGS[v && v.emoji];
        if (nl == null) return 'legs: ' + (v && v.emoji) + ' is not in the checked pictures';
        if (ch.options.length !== 5) return 'legs: five choices';
        return exactlyOne(ch.options, ch.correct, function (o) { return parseLabel(o.label) === nl; });
      }
      case 'tone': {
        var sr = task.strings, short = sr.lens[0] < sr.lens[1] ? 0 : 1;
        if (sr.lens[1 - short] < sr.lens[short] * 1.6) return 'tone: the lengths must differ clearly';
        if (!(sr.midi[short] > sr.midi[1 - short])) return 'tone: the short string must sound lighter';
        var want3 = sr.ask === 'lys' ? short : 1 - short;
        if (!new RegExp(sr.ask === 'lys' ? 'lyse' : 'dybe').test(task.say) || /høj/i.test(task.say + task.prompt)) return 'tone: the words';
        return sr.correct === want3 ? true : 'tone: the ' + sr.ask + ' string is ' + want3;
      }
      case 'path':
      case 'fix': {
        var sp3 = task.steps, best = stepsFrom(sp3)[sp3.start.join(',')];
        if (best == null) return 'steps: no way to the berry';
        if (best > sp3.max) return 'steps: the way takes ' + best + ' but the row holds ' + sp3.max;
        if (k.type === 'fix') {
          if (!sp3.row || walkTo(sp3, sp3.row)) return 'fix: the row laid already must be wrong';
          if (!stepsSolution(sp3)) return 'fix: no single arrow mends the row';
        } else if (sp3.row) return 'path: no row laid already';
        if (task.grade === 0 && (sp3.stones.length || best < 2 || best > 4)) return 'path: class 0 is two to four steps, no stones';
        if (task.grade >= 1 && (best < 4 || best > 6)) return 'steps: four to six steps from class 1';
        return true;
      }
      // 2026-12-27: the reading steps, the puzzles built on facts and the six maths steps, each worked out again here
      case 'read': {
        if (!v || v.type !== 'big' || v.text !== k.w) return 'read: the word is not shown';
        if (new RegExp('(^|[^a-zæøå])' + k.w + '([^a-zæøå]|$)', 'i').test(task.say + ' ' + task.prompt)) return 'read: the word is said';
        return exactlyOne(ch.options, ch.correct, function (o) { return lexWord(o.emoji, 'da') === k.w; });
      }
      case 'readline': {
        var ln = content().ord.lines.filter(function (r) { return r[1] === v.text; });
        if (ln.length !== 1 || task.say.indexOf(v.text) >= 0) return 'readline: the sentence';
        if (ch.options.some(function (o) { return !content().ord.lines.some(function (r) { return r[0] === o.emoji; }) || ln[0][2].indexOf(o.emoji) >= 0; })) return 'readline: a picture that could also fit';
        return exactlyOne(ch.options, ch.correct, function (o) { return o.emoji === ln[0][0]; });
      }
      case 'facts': {
        var FO = content().ord, vals = ch.options.map(function (o) { return k.c.map(function (c) { return FO.fact(o.emoji, c); }); });
        if (vals.some(function (r) { return r.indexOf(null) >= 0; })) return 'facts: a picture people could disagree about';
        // each clue is needed: with one of them alone more than one picture fits
        for (var fc = 0; fc < 2; fc++) if (vals.filter(function (r) { return r[fc] === k.v; }).length < 2) return 'facts: clue ' + (fc + 1) + ' is enough alone';
        return exactlyOne(ch.options, ch.correct, function (o) { return k.c.every(function (c) { return FO.fact(o.emoji, c) === k.v; }); });
      }
      case 'story': {
        var stR = content().ord.stories.filter(function (r) { return r[1] === v.text && r[2] === task.prompt; });
        if (stR.length !== 1 || stR[0][1].indexOf(stR[0][6]) < 0) return 'story: the help is not a part of the story';
        return labOpt(stR[0][3]);
      }
      case 'belongs': {
        var bc = content().logik.cats, want5 = bc[v.items[0]];
        if (!want5 || v.items.length !== 3 || v.items.some(function (e) { return bc[e] !== want5; })) return 'belongs: the three are not one kind';
        if (ch.options.some(function (o) { return !bc[o.emoji] || v.items.indexOf(o.emoji) >= 0; })) return 'belongs: a card';
        return exactlyOne(ch.options, ch.correct, function (o) { return bc[o.emoji] === want5; });
      }
      case 'size': {
        var sz = ch.options.map(function (o) { return parseLabel(o.label); });
        if (sz.some(function (n) { return !(n >= 1 && n <= 10); })) return 'size: 1 to 10';
        if (!(k.ask === 'max' ? /størst|biggest/ : /mindst|smallest/).test(task.say)) return 'size: the question';
        return numOpt(Math[k.ask].apply(null, sz));
      }
      case 'bars': {
        var bn = v.items.map(function (x) { return x.n; }), bi = v.items.map(function (x) { return x.e; });
        if (bn.some(function (n, i) { return bn.indexOf(n) !== i; }) || bi.some(function (e, i) { return bi.indexOf(e) !== i; })) return 'bars: two alike';
        if (k.f === 'most' || k.f === 'least') { var bw = bi[bn.indexOf(Math[k.f === 'most' ? 'max' : 'min'].apply(null, bn))]; return v.mark ? 'bars: the answer is marked' : exactlyOne(ch.options, ch.correct, function (o) { return o.emoji === bw; }); }
        if (task.prompt.indexOf(bi[k.a]) < 0) return 'bars: the question does not show the picture';
        return numOpt(k.f === 'many' ? bn[k.a] : bn[k.a] - bn[k.b]);
      }
      case 'ruler': return exactlyOne(ch.options, ch.correct, function (o) { return o.label === (v.to - v.from) + ' cm'; });
      case 'bag': {
        var bg = function (c) { return v.balls.filter(function (b) { return b === c; }).length; }, cs2 = ch.options.map(function (o) { return bg(o.visual.balls[0]); });
        var goal = k.f === 'most' ? Math.max.apply(null, [0, 1, 2, 3].map(bg)) : k.f === 'none' ? 0 : Math.min.apply(null, [0, 1, 2, 3].map(bg).filter(Boolean));
        if (k.f !== 'none' && cs2.indexOf(0) >= 0) return 'bag: a colour that is not there';
        return exactlyOne(ch.options, ch.correct, function (o) { return bg(o.visual.balls[0]) === goal; });
      }
      case 'round': {
        var rn = parseLabel(v.text), rd = ch.options.map(function (o) { return Math.abs(parseLabel(o.label) - rn); }), rm = Math.min.apply(null, rd);
        if (ch.options.some(function (o) { return parseLabel(o.label) % k.by; }) || rm >= k.by / 2) return 'round: the choices';
        return exactlyOne(ch.options, ch.correct, function (o, i) { return Math.abs(parseLabel(o.label) - rn) === rm; });
      }
      default: return 'no key type';
    }
  }
  // the fact list of slice-5.md, written out again for verify: floats (true) or sinks, and legs on a checked picture
  var NATUR_FLOATS = { '🍎': true, '⛵': true, 'nat:feather': true, 'nat:leaf': true, 'nat:stick': true, 'nat:beach-ball': true,
    '🥄': false, '🔑': false, stone: false, 'nat:nail': false, 'nat:screw': false, 'nat:coin-gold': false, 'nat:scissors': false };
  // the magnet (slice-5b.md): it pulls iron and steel; no key and no coin
  var NATUR_MAGNET = { 'nat:nail': true, 'nat:screw': true, 'nat:paper-clip': true, 'nat:scissors': true,
    'nat:feather': false, 'nat:leaf': false, 'nat:stick': false, 'nat:beach-ball': false, '✏️': false, '🍎': false, stone: false, '📖': false };
  // legs counted by eye on each slice 5b cut-out
  var NATUR_LEGS = { 'nat:spider': 8, 'nat:ant-6legs': 6, 'nat:ladybird-6legs': 6, 'nat:beetle': 6, 'nat:bee-6legs': 6,
    'nat:grasshopper': 6, 'nat:cat-4legs': 4, 'nat:hen': 2, 'nat:worm': 0 };
  function buildReach(task) {
    var vals = tileVals(task), b = task.build;
    if (b.op === 'product') {
      for (var i = 0; i < vals.length; i++) for (var j = i + 1; j < vals.length; j++) if (vals[i] * vals[j] === b.target) return true;
      return 'no pair makes ' + b.target;
    }
    if (b.pick === 2) {
      // exactly two orbs: counted here pair by pair. "Del et tal" wants more than one right pair, none of them one orb
      var pairs = 0;
      for (var pi = 0; pi < vals.length; pi++) for (var pj = pi + 1; pj < vals.length; pj++) if (vals[pi] + vals[pj] === b.target) pairs++;
      if (pairs < 2) return 'pick 2: ' + pairs + ' pair(s) make ' + b.target;
      if (vals.indexOf(b.target) >= 0) return 'one tile is the whole answer';
      // the pair the help names must be on the tray and make the target
      if (b.sol) {
        var s0 = vals.indexOf(b.sol[0]), s1 = vals.findIndex(function (v, k) { return k !== s0 && v === b.sol[1]; });
        if (s0 < 0 || s1 < 0 || b.sol[0] + b.sol[1] !== b.target) return 'build.sol is not a pair on the tray that makes ' + b.target;
      }
      return true;
    }
    if (!fewestSubset(vals, b.target)) return 'tiles cannot make ' + b.target;
    if (vals.indexOf(b.target) >= 0 && !(task.key && task.key.allowSingle)) return 'one tile is the whole answer';
    var sm = task.key && task.key.smart;
    if (sm && sm.type === 'prefix' && !subsetWith(vals, b.target, sm.v)) return 'smart route missing';
    if (sm && sm.type === 'set') {
      var s = sm.vals.reduce(function (a, x) { return a + x; }, 0), have = vals.slice();
      if (s !== b.target) return 'smart set does not sum to target';
      for (var k = 0; k < sm.vals.length; k++) { var at = have.indexOf(sm.vals[k]); if (at < 0) return 'smart tile missing'; have.splice(at, 1); }
    }
    return true;
  }

  function verify(task) {
    try {
      if (!task || typeof task !== 'object') return 'no task';
      var req = ['id', 'power', 'step', 'grade', 'ui', 'prompt', 'say', 'how'];
      for (var i = 0; i < req.length; i++) if (task[req[i]] == null) return 'missing ' + req[i];
      if (!('visual' in task)) return 'missing visual';
      if (HARD.concat('hjerte').indexOf(task.power) < 0) return 'bad power';
      if (UIS.indexOf(task.ui) < 0) return 'bad ui';
      if (task.grade < 0 || task.grade > 5) return 'bad grade';
      if (!task[task.ui]) return 'missing ' + task.ui + ' block';
      for (var u = 0; u < UIS.length; u++) if (UIS[u] !== task.ui && task[UIS[u]] != null) return 'extra ' + UIS[u] + ' block';
      if (typeof task.prompt !== 'string' || !task.prompt.length || task.prompt.length > 60) return 'prompt length ' + (task.prompt || '').length + ': ' + task.prompt;
      if (typeof task.say !== 'string' || !task.say.length) return 'empty say';
      var vr = checkVisual(task.visual);
      if (vr !== true) return vr;
      if (!Array.isArray(task.how) || task.how.length < 1 || task.how.length > 3) return 'how needs 1 to 3 steps';
      for (var h = 0; h < task.how.length; h++) {
        var hs = task.how[h];
        if (typeof hs.text !== 'string' || !hs.text || hs.text.length > 90) return 'how text length: ' + hs.text;
        if (typeof hs.say !== 'string' || !hs.say) return 'how say missing';
        if (!('visual' in hs)) return 'how visual missing';
        var hv = checkVisual(hs.visual);
        if (hv !== true) return 'how ' + hv;
      }
      if (task.praise != null && (typeof task.praise !== 'string' || task.praise.length > 60)) return 'praise length';
      var strs = strings(task);
      for (var s = 0; s < strs.length; s++) {
        if (typeof strs[s] !== 'string') return 'non-string text';
        if (/\{\w+\}|undefined|NaN|null|—/.test(strs[s])) return 'unfilled or bad text: ' + strs[s];
        var bt = badTag(strs[s]); if (bt) return bt;
      }
      if (task.ui === 'choice') {
        var ch = task.choice, max = task.power === 'hjerte' ? 60 : 22;
        // 2 to 4 options; "how many legs" has five (0, 2, 4, 6, 8)
        var most = task.key && task.key.type === 'legs' ? 5 : 4;
        if (!Array.isArray(ch.options) || ch.options.length < 2 || ch.options.length > most) return 'choice needs 2 to ' + most + ' options';
        if ((ch.correct | 0) !== ch.correct || ch.correct < 0 || ch.correct >= ch.options.length) return 'bad correct index';
        var seen = {};
        for (var o = 0; o < ch.options.length; o++) {
          var op = ch.options[o];
          if (!op.label && !op.emoji && !op.visual) return 'empty option';
          if (op.label && op.label.length > max) return 'option label too long: ' + op.label;
          var vo = checkVisual(op.visual);
          if (vo !== true) return 'option ' + vo;
          var sig = (op.label || '') + '|' + (op.emoji || '') + '|' + JSON.stringify(op.visual || null);
          if (seen[sig]) return 'duplicate option';
          seen[sig] = 1;
        }
      }
      if (task.ui === 'build') {
        var b = task.build;
        if (['sum', 'product'].indexOf(b.op) < 0) return 'bad op';
        if (!Array.isArray(b.tiles) || b.tiles.length < 2 || b.tiles.length > 16) return 'tiles count';
        if (b.tiles.some(function (t) { return typeof t.v !== 'number' || t.v <= 0 || t.label == null; })) return 'bad tile';
        if (!(b.target > 0)) return 'bad target';
        if (b.confirm != null && typeof b.confirm !== 'boolean') return 'confirm must be true or false';
        if (b.pick != null && !(b.pick === 2 && b.op === 'sum' && !b.confirm)) return 'build.pick is 2, on a sum the pot sends itself';
        // the orb pot submits by itself when the sum reaches the target; when the target is not on the screen
        // that lets a child find it by trying, so such a task must ask for a "Færdig" press (build.confirm)
        if (b.op === 'sum') {
          var tg = String(b.target), vt = task.visual && task.visual.type === 'big' ? String(task.visual.text).replace(/ kr$/, '') : null;
          var shown = new RegExp('(^|[^\\d,.])' + tg + '($|[^\\d,.])').test(task.prompt) || vt === tg;
          if (!shown && b.confirm !== true) return 'target ' + tg + ' is not on the screen: build.confirm must be true';
          if (shown && b.confirm) return 'target is on the screen: build.confirm is not needed';
        }
      }
      if (task.ui === 'fill') {
        var f = task.fill;
        if (['bar', 'pie', 'dots'].indexOf(f.shape) < 0) return 'fill shape';
        if (!(f.total >= 1 && f.total <= 20) || !(f.need >= 1 && f.need <= f.total)) return 'fill range';
      }
      if (task.ui === 'spell') {
        var sp = task.spell, nums = task.key && task.key.type === 'order';   // numbers in order are tiles too
        if (!(nums ? /^[1-9]+$/ : /^[A-ZÆØÅÄÖ]+$/).test(sp.word)) return 'spell word not uppercase letters: ' + sp.word;
        if (!Array.isArray(sp.tiles) || sp.tiles.length > 12) return 'spell tiles';
        var pool = sp.tiles.slice();
        if (pool.some(function (t) { return !(nums ? /^[1-9]$/ : /^[A-ZÆØÅÄÖ]$/).test(t); })) return 'bad letter tile';
        for (var c = 0; c < sp.word.length; c++) { var at = pool.indexOf(sp.word[c]); if (at < 0) return 'tiles lack ' + sp.word[c]; pool.splice(at, 1); }
      }
      if (task.ui === 'breathe') {
        var br = task.breathe;
        if (!(br.breaths >= 1 && br.breaths <= 6 && br.inMs >= 1500 && br.inMs <= 8000 && br.outMs >= 1500 && br.outMs <= 9000)) return 'breathe range';
      }
      // the class 0 pack: nothing to read, numbers 1 to 10, never q, w, x or z
      if (task.ui === 'secret') {
        var sw = task.secret;
        if (!/^[A-ZÆØÅ]{2,4}$/.test(sw.word) || /[QWXZ]/.test(sw.word)) return 'secret word: ' + sw.word;
        if (!Array.isArray(sw.pics) || sw.pics.length !== sw.word.length) return 'secret: one picture per letter';
        if (!Array.isArray(sw.tiles) || sw.tiles.length > 8 || sw.tiles.some(function (x) { return !/^[A-ZÆØÅ]$/.test(x) || /[QWXZ]/.test(x); })) return 'secret tiles';
        var sp2 = sw.tiles.slice();
        for (var c2 = 0; c2 < sw.word.length; c2++) { var at2 = sp2.indexOf(sw.word[c2]); if (at2 < 0) return 'secret tiles lack ' + sw.word[c2]; sp2.splice(at2, 1); }
        if (sw.pics.indexOf(sw.target) >= 0) return 'secret: the answer picture is in the row';
      }
      if (task.ui === 'match') {
        var mt = task.match;
        if (!Array.isArray(mt.pieces) || mt.pieces.length < 2 || mt.pieces.length > 4) return 'match pieces';
        if ((mt.correct | 0) !== mt.correct || !mt.pieces[mt.correct]) return 'match correct';
        if (mt.pieces.some(function (x) { return !x.emoji || !x.say; })) return 'match piece without picture or name';
      }
      if (task.ui === 'beats' && !(task.beats.n >= 1 && task.beats.n <= 4 && task.beats.max >= task.beats.n + 2)) return 'beats range';
      if (task.ui === 'give' && task.give.plates == null && !(task.give.n >= 1 && task.give.n <= 10 && task.give.total === 10)) return 'give range';
      // slice 14, two equal piles: an even number of berries, 4 to 20, all of them in the pile
      if (task.ui === 'give' && task.give.plates != null && !(task.give.plates === 2 && task.give.n >= 4 && task.give.n <= 20 && task.give.n % 2 === 0 && task.give.total === task.give.n)) return 'give: two plates, an even number 4 to 20';
      if (task.ui === 'place') {
        var pl = task.place, mk = pl.marks;
        if (pl.min !== 0 || [10, 20].indexOf(pl.max) < 0) return 'place: a line from 0 to 10 or 20';
        if ((pl.n | 0) !== pl.n || pl.n <= pl.min || pl.n >= pl.max) return 'place: n inside the line';
        if (!Array.isArray(mk) || mk.indexOf(pl.min) < 0 || mk.indexOf(pl.max) < 0 || mk.some(function (m) { return m < pl.min || m > pl.max; })) return 'place: marks';
      }
      if (task.ui === 'shapes') {
        var hv2 = checkVisual({ type: 'shapes', items: task.shapes.items, want: task.shapes.want });
        if (hv2 !== true) return hv2;
      }
      // Natur og teknik: two answers in the guess-then-test games and the strings, a small grid in the arrow games
      if (task.ui === 'test') {
        var tst = task.test;
        if (['float', 'magnet', 'ramp'].indexOf(tst.scene) < 0 || [0, 1].indexOf(tst.correct) < 0 || !Array.isArray(tst.says)) return 'test shape';
        if ((tst.scene === 'float' || tst.scene === 'magnet') && tst.says.length !== 1) return 'test: the thing says its name';
      }
      if (task.ui === 'strings') {
        var sr2 = task.strings;
        if (!Array.isArray(sr2.lens) || sr2.lens.length !== 2 || !Array.isArray(sr2.midi) || sr2.midi.length !== 2 || [0, 1].indexOf(sr2.correct) < 0 || ['lys', 'dyb'].indexOf(sr2.ask) < 0) return 'strings shape';
      }
      if (task.ui === 'steps') {
        var sq = task.steps, inGrid = function (c) { return Array.isArray(c) && c[0] >= 0 && c[1] >= 0 && c[0] < sq.w && c[1] < sq.h; };
        if (!(sq.w >= 3 && sq.w <= 6 && sq.h >= 3 && sq.h <= 5) || !inGrid(sq.start) || !inGrid(sq.goal) || !Array.isArray(sq.stones) || !sq.stones.every(inGrid)) return 'steps grid';
        if (sq.start.join() === sq.goal.join() || stoneAt(sq, sq.start[0], sq.start[1]) || stoneAt(sq, sq.goal[0], sq.goal[1])) return 'steps: start, berry and stones overlap';
        if (!(sq.max >= 2 && sq.max <= 8) || (sq.row && (!Array.isArray(sq.row) || sq.row.length !== sq.max || sq.row.some(function (d) { return !STEP_D[d]; })))) return 'steps row';
      }
      return verifySemantic(task);
    } catch (e) {
      return 'verify error: ' + e.message;
    }
  }

  var api = { START_OFF: START_OFF, SHOW_UPTO: SHOW_UPTO, create: create, verify: verify, check: check, LANGS: LANGS, POWERS: HARD, PARKED: PARKED, topicsFor: topicsFor, allTopicsFor: allTopicsFor, _solveEq: solveEq, _speak: speak, _fmt: fmtNum, _walkTo: walkTo };
  G.Brain = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
