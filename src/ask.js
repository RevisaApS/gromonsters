/* ASK: "Din tur til at spørge". On some of the opponent's turns the child makes the sum it must work: he picks two number
   cards, it answers, and he says if that is right (src/battle.js, askTurn).
   Pure logic, no screen and no storage. Runs in the browser (G.Ask) and in Node (module.exports).
   Unlike the number cards of 2026-10-25, which did not land, nothing asks him to hit a target: every sum he makes is a
   good one, and the fun is in finding one the opponent gets wrong. It slips most on the sums that are hard for people
   too: past 5, past 10, a carry, two big times numbers. So looking for a sneaky sum is looking at what makes it hard.
   School goal: he makes and works his own sums (class 1 to 3: "tal og algebra", number and calculation strategies).
   Plus is a class 1 goal and not a class 0 one (school-levels.md, 4.1, t05). So the youngest begin with counting (2026-12-29),
   and "plus to 5" comes for a class 0 child only after he has made 5 from two numbers himself (t04).
   Between the two, more or fewer (2026-12-29): he picks two groups of things and the opponent says which there is most of, or
   fewest. Class 0: "beskrive antal" and "ordne" (t03, t52). Only pictures on the cards, and only sentences that have a recording. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  var EASY = 0.15, HARD = 0.85;   // how often it is wrong, on a plain sum and on a sneaky one, before the rule of never three alike

  // one kind for each class his maths is at: the groups the cards are drawn from, the sign, and what makes a sum sneaky
  var KINDS = [
    { op: '+', from: [[1, 2, 3, 4, 5]], take: [5], dots: true, hard: function (a, b) { return a + b > 5; } },
    { op: '+', from: [[2, 3, 4, 5], [6, 7, 8, 9]], take: [3, 3], hard: function (a, b) { return a + b > 10; } },
    { op: '+', from: [[10, 20, 30, 40], [12, 13, 14, 21, 23, 32, 34], [16, 17, 18, 19, 26, 27, 28, 37, 38]], take: [2, 2, 2], hard: function (a, b) { return a % 10 + b % 10 >= 10; } },
    { op: '×', from: [[2, 3, 4, 5, 10], [6, 7, 8, 9]], take: [3, 3], hard: function (a, b) { return a >= 6 && b >= 6 && a < 10 && b < 10; } },
    // the early ones (2026-12-29), so the youngest get their turn from about the third battle: plus to 5, and counting, where
    // he picks one card of dots and the opponent says how many they are (one: a single card, and no numeral on it)
    { op: '+', from: [[1, 2, 3]], take: [3], dots: true, hard: function (a, b) { return a + b > 4; } },
    { op: '', one: true, top: 10, from: [[3, 4, 5], [6, 7, 8, 9, 10]], take: [2, 2], dots: true, hard: function (a) { return a > 6; } },
    { op: '', one: true, top: 5, from: [[2, 3, 4, 5]], take: [3], dots: true, hard: function (a) { return a > 3; } },
    // more or fewer: two groups, and it slips where they are nearly alike. Never over 9: "Der er 9." is the last one recorded
    { op: '?', more: true, from: [[1, 2, 3, 4, 5, 6, 7, 8, 9]], take: [4], dots: true, hard: function (a, b) { return Math.abs(a - b) === 1; } }
  ];
  var MORE = 7, THINGS = ['🍎', '🍌', '🍓', '🍐', '🍊', '🍄', '⭐', '🥕', '🍋'];   // each number has its own thing, so two cards never show the same. No bunches (grapes, cherries): how many would that be?
  var ORDER = [6, 5, 7, 4, 0, 1, 2, 3], EARLY = 4;   // from the easiest to the hardest; the early ones are number 4 and up
  // The step of the ladder (content/tal.js) that holds the hardest sums of each kind: plus to 10, past 10, to 100, and the
  // 6 to 9 tables. He is asked for a kind only when the opponent has shown him that step and he has got it right by
  // himself, first try and without help. For an early kind (counting to 5 or 10, plus to 5) it is enough that he has got the
  // step right himself: he starts among those steps, so the opponent may never have shown them, and then he has met them.
  var NEEDS = [['t06'], ['t09'], ['t14'], ['t21'], ['t04'], ['t03'], ['t01'], ['t52']];
  // the hardest kind he knows, or -1: none yet. state: what the learning system keeps (brain.toJSON), only read. sh is 1
  // when the opponent has shown the step. An old save can also hold a 1 for a step it never showed, set when brain.js
  // moved the save on; he must still have got the step right himself. A starting step is 2 or 3 and does not count
  // below (class 1 and up; null in class 0): the steps under the one he was placed on at the start. A kind down there he
  // is taken to know, and so is one easier than a sum of the same sign he has got right himself
  // young: false for a child who started in class 2 or later, or whose maths has come that far. He gets no early kind: 1 + 2 is no treat for him
  function known(state, below, young) {
    var seen = (state && state.sh && state.sh.tal) || {}, last = (state && state.p && state.p.tal && state.p.tal.q) || {};
    function right(k) { return NEEDS[k].every(function (id) { return (last[id] || []).indexOf(1) >= 0; }); }
    function shown(k) { return NEEDS[k].every(function (id) { return seen[id] === 1; }); }
    function easy(k) {
      return NEEDS[k].every(function (id) { return below.indexOf(id) >= 0; }) ||
        KINDS.some(function (x, n) { return ORDER.indexOf(n) > ORDER.indexOf(k) && x.op === KINDS[k].op && right(n); });
    }
    for (var i = ORDER.length - 1; i >= 0; i--) { var k = ORDER[i]; if (young === false && k >= EARLY) continue; if ((k >= EARLY || shown(k)) && right(k) || below && easy(k)) return k; }
    return -1;
  }
  // More or fewer lies right under the plus sums on the ladder, so on its own it would be his kind for a day or two only. A child
  // who knows it, and whose sums are plus to 5 or to 10, gets it now and then instead of one: every other time, then one in three
  function turn(kind, state, below, young, roll) {
    if (young === false || kind !== 4 && kind !== 0) return kind;
    var id = NEEDS[MORE][0], q = (state && state.p && state.p.tal && state.p.tal.q || {})[id] || [];
    return (q.indexOf(1) >= 0 || (below || []).indexOf(id) >= 0) && roll < (kind === 4 ? .5 : .33) ? MORE : kind;
  }
  function kindOf(grade) { return Math.max(0, Math.min(EARLY - 1, grade | 0)); }
  function mix(a, rnd) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pair(a, b) { return Math.min(a, b) + '.' + Math.max(a, b); }
  // the cards on the table. used: the pairs he has asked before in this battle; one of the two stays away when it can
  function cards(kind, rnd, used) {
    var k = KINDS[kind], out = [];
    for (var n = 0; n < 60; n++) {
      out = [];
      k.from.forEach(function (g, i) { out = out.concat(mix(g, rnd).slice(0, k.take[i])); });
      // two that are nearly alike and two that are not lie among the groups, so there is a sneaky pair and a plain one
      if (k.more) { var d = []; out.forEach(function (a, i) { out.slice(i + 1).forEach(function (b) { d.push(Math.abs(a - b)); }); }); if (d.indexOf(1) < 0 || Math.max.apply(null, d) < 3) continue; }
      if (!(used || []).some(function (u) { var p = u.split('.'); return out.indexOf(+p[0]) >= 0 && out.indexOf(+p[1]) >= 0; })) break;
    }
    return mix(out, rnd);
  }
  function answer(kind, a, b) { return KINDS[kind].one ? a : KINDS[kind].more ? Math.max(a, b) : KINDS[kind].op === '+' ? a + b : a * b; }
  // the slips people make on that sum, the most telling first
  function wrongs(kind, a, b) {
    var s = answer(kind, a, b), c = kind === 3 ? [s + a, s - b, s + b, s - a, s + 1] : kind === 2 ? (KINDS[2].hard(a, b) ? [s - 10, s + 1, s - 1] : [s + 10, s - 10, s + 1]) : [s + 1, s - 1, s + 2];
    return c.filter(function (x, i) { return x > 0 && x !== s && x !== a && x !== b && c.indexOf(x) === i; });
  }
  // the dots he picked, as the task "Hvor mange?" of the step Tæl ting: the same sentences, so every one has its recording
  function count(kind, n, rnd, da) {
    // never a number over the ones the step counts to (top): 5 dots are not taken for 6 before he has met 6
    var near = [n + 1, n - 1, n - 2, n + 2].filter(function (x) { return x > 0 && x <= KINDS[kind].top; }), order = mix([n].concat(near.slice(0, 2)), rnd), seq = [];
    for (var i = 1; i <= n; i++) seq.push(i);
    var point = da ? 'Peg på dem én ad gangen, og tæl' : 'Point at each one and count', last = da ? 'Det sidste tal, du siger, er svaret' : 'The last number you say is the answer', dots = { type: 'dots', n: n };
    return {
      id: 'tal.ask:' + n, power: 'tal', step: 'ask', grade: 0, ui: 'choice', prompt: da ? 'Hvor mange?' : 'How many?',
      say: da ? 'Hvor mange er der? Tæl dem.' : 'How many are there? Count them.', visual: dots,
      choice: { options: order.map(function (x) { return { label: String(x) }; }), correct: order.indexOf(n), cols: order.length },
      how: [{ text: point + ': ' + seq.join(', ') + '.', say: point + '. ' + seq.join(', ') + '.', visual: dots },
        { text: last + ': ' + n + '.', say: last + '. ' + (da ? 'Det er ' : 'That is ') + n + '.',
          wild: (da ? 'Det sidste tal er svaret. Det er ' : 'The last number is the answer. That is ') + n + '.', visual: { type: 'big', text: String(n) } }],
      key: { type: 'count' }, hard: KINDS[kind].hard(n)
    };
  }
  // two groups: which is there most of, or fewest? The help counts both and points at the right one
  function most(kind, a, b, rnd, da) {
    var up = rnd() < .5, right = up === a > b ? a : b, set = mix([a, b], rnd), heap = function (n) { return { type: 'dots', n: n, emoji: THINGS[n - 1] }; };
    var q = da ? up ? 'Hvad er der flest af?' : 'Hvad er der færrest af?' : up ? 'What is there most of?' : 'What is there fewest of?';
    return {
      id: 'tal.ask:' + (up ? 'most' : 'least') + a + '.' + b, power: 'tal', step: 'ask', grade: 0, ui: 'choice', prompt: q, say: q, visual: null,
      choice: { options: set.map(function (n) { return { visual: heap(n) }; }), correct: set.indexOf(right), cols: 2 },
      how: [a, b].map(function (n) { return { text: String(n), say: (da ? 'Der er ' : n === 1 ? 'There is ' : 'There are ') + n + '.', visual: heap(n) }; }).concat({ text: String(right), say: da ? 'Den her.' : 'This one.', visual: heap(right) }),
      key: { type: 'more', up: up }, hard: KINDS[kind].hard(a, b)
    };
  }
  // the sum as a task, in the shape every task in the game has
  function task(kind, a, b, rnd, da) {
    if (KINDS[kind].one) return count(kind, a, rnd, da);
    if (KINDS[kind].more) return most(kind, a, b, rnd, da);
    var k = KINDS[kind], s = answer(kind, a, b), q = a + ' ' + k.op + ' ' + b, w = wrongs(kind, a, b).slice(0, 2);
    var order = mix([s].concat(w), rnd), full = q + ' = ' + s, word = k.op === '+' ? 'plus' : da ? 'gange' : 'times', how = [];
    var big = function (x) { return { type: 'big', text: x }; }, step = function (text, visual) { how.push({ text: text, say: text.replace('+', 'plus').replace('×', da ? 'gange' : 'times').replace('=', da ? 'er' : 'is') + '.', visual: visual }); };
    if (kind === 0 || kind === 4 || (kind === 1 && s <= 10)) step(full, { type: 'dots', n: s, frame: 10, add: b });
    else if (kind === 1) { var hi = Math.max(a, b), lo = Math.min(a, b), up = 10 - hi; step(hi + ' + ' + up + ' = 10', { type: 'dots', n: 10, frame: 10, add: up }); step('10 + ' + (lo - up) + ' = ' + s, big('10 + ' + (lo - up) + ' = ' + s)); }
    else if (kind === 2) {
      var ao = a % 10, bo = b % 10, t = a - ao + b - bo; step((a - ao) + ' + ' + (b - bo) + ' = ' + t, big((a - ao) + ' + ' + (b - bo) + ' = ' + t));
      if (ao && bo) step(ao + ' + ' + bo + ' = ' + (ao + bo), big(ao + ' + ' + bo + ' = ' + (ao + bo)));
      if (ao + bo) step(t + ' + ' + (ao + bo) + ' = ' + s, big(t + ' + ' + (ao + bo) + ' = ' + s));
    } else step(full, { type: 'dots', n: s, groups: Math.min(a, b) });
    return {
      id: 'tal.ask:' + q, power: 'tal', step: 'ask', grade: kind === 4 ? 0 : kind, ui: 'choice', prompt: da ? 'Hvad giver det?' : 'What does it make?',
      say: (da ? 'Hvad er ' : 'What is ') + a + ' ' + word + ' ' + b + '?', visual: big(q + ' = ▢'),
      choice: { options: order.map(function (x) { return { label: String(x) }; }), correct: order.indexOf(s), cols: order.length },
      how: how, key: { type: 'eq', q: q + ' = ▢' }, hard: k.hard(a, b)
    };
  }
  // is it wrong this time? Never three alike in a row, so he has to look every time. last: the ones before, newest first
  function off(hard, last, roll) { return last.length > 1 && last[0] === last[1] ? !last[0] : roll < (hard ? HARD : EASY); }

  var api = { KINDS: KINDS, NEEDS: NEEDS, EARLY: EARLY, MORE: MORE, THINGS: THINGS, known: known, turn: turn, kindOf: kindOf, cards: cards, answer: answer, wrongs: wrongs, task: task, off: off, pair: pair };
  G.Ask = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
