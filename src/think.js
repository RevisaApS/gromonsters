/* The wild one thinks, step by step (Steve's play notes 4).
   On the wild one's turn its task stays on screen and its thinking is shown on the task itself, one small step at a time:
   a picture lights up, its name is said, its first letter drops into its box; a berry goes onto the plate as it is
   counted; a piece slides into the picture. The question is not read out again: it is on screen.

   G.Think.plan(task) -> { kind, beats: [beat] } is plain data, so the tests can list every kind and its steps in Node.
   A beat:
     name   what the step is, in English, for the tests and the README
     say    the spoken line (a sentence that already has a clip), or null for a step that is only shown
     key    true for the steps that carry the idea: on a later watch only these are spoken
     pace   'count' (one of a row of counts: a short beat) or 'step'
     light  [selector or {sel, i}]: what lights up on the task (inside the task's root)
     show   an answer, often a part of one, filled in on the task (TaskUI's show)
     vis    a picture from the task's own how, drawn in the task's picture box for this step (and its text under it)
     pluck  a string to pluck (light or deep tone)
   The battle runs the beats (src/battle.js, thinkTurn): slow the first time he watches a step of the ladder, faster
   after (G.Think.PACE). Numbers are said only up to 20: those are the counting clips the game has. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};

  // the pace of a watch. first: every step spoken, a pause after each. later: only key steps spoken, short pauses.
  // ms: the pause after a step; min: the least a step takes (with no voice, or a short line)
  var PACE = {
    first: { step: { pause: 750, min: 1300 }, count: { pause: 300, min: 650 }, quiet: { pause: 0, min: 1000 } },
    later: { step: { pause: 160, min: 360 }, count: { pause: 60, min: 230 }, quiet: { pause: 0, min: 360 } }
  };
  // a long row of silent steps (berries onto two plates, balls laid one by one): the first three at full pace show how it
  // is done, the rest run by. Children skipped most long watches (play data, 2026-12-28)
  var RUN = { slow: 3, pause: 0, min: 150 };
  // how long a step is shown. pc: its own pace. quiet: how many silent count steps in a row there were before it
  function runPace(pc, quiet) { return quiet >= RUN.slow && pc.min + pc.pause > RUN.min + RUN.pause ? { pause: RUN.pause, min: RUN.min } : pc; }
  var MAX_COUNT = 20;   // the highest number with a counting clip ("1." to "20.")
  var SWAP_MS = 2900, SWAP_FAST_MS = 1000;   // a ten-frame swapping into a bar, shown in full: first watch, repeat (B)

  function sentences(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').trim().split(/(?<=[.!?…])\s+(?=[^a-zæøåäö])/).filter(Boolean);
  }
  function first(text) { return sentences(text)[0] || null; }
  function last(arr) { return arr && arr.length ? arr[arr.length - 1] : null; }
  function num(n) { n = +n; return isFinite(n) && n >= 1 && n <= MAX_COUNT && Math.round(n) === n ? n + '.' : null; }
  function cap(w) { w = String(w || ''); return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }
  function chars(w) { return Array.from(String(w || '')); }
  function act(sel, i) { return i == null ? sel : { sel: sel, i: i }; }
  function howSay(h) { return h ? (h.say || h.text || null) : null; }
  // a how step's picture, unless it only says in big type what the voice says anyway
  function howVis(h) {
    if (!h || !h.visual || !h.visual.type) return null;
    return h.visual;
  }
  function B(o) {
    // min, minLater: the least time the step is shown on a first and on a repeat watch. A ten-frame that swaps into a bar
    // (t43, t44) needs 2.9 s on a first watch (the swap starts at 1.5 s, the bar has formed at about 2.6 s) and 1 s on a
    // repeat, where the battle draws the fast swap. With still motion the bar is there at once and nothing waits (the
    // battle). src/taskui.js tens; Codex review, slice 13
    var sw = !!(o.vis && o.vis.type === 'tens' && o.vis.swap);
    return { name: o.name, say: o.say || null, key: !!o.key, pace: o.pace || 'step', light: o.light || [], show: o.show, vis: o.vis || null, text: o.text || null, pluck: o.pluck, hold: !!o.hold, wait: o.wait || null, how: o.how,
      min: sw ? SWAP_MS : 0, minLater: sw ? SWAP_FAST_MS : 0 };
  }
  // slice 12: counted aloud after a how step (h.count, from its wildCount): each number is said and lit on the number
  // line it was drawn on; the picture stays (hold)
  function counts(h, out) {
    (h && h.count || []).forEach(function (n, k) {
      out.push(B({ name: 'counted on the line: ' + n, say: num(n), pace: 'count', hold: true, light: [act('.tk-vis .vl-n[data-n="' + n + '"]')] }));
    });
  }

  /* ---------- the kinds of task, each with its own breakdown ---------- */
  var K = {};

  // secret word: each picture in turn lights up, its name is said, its first letter is said and drops into its box,
  // then the whole word ("Ugle. U." ... "Her er det hemmelige ord. Ske.")
  K.secret = function (t) {
    var sw = t.secret, word = chars(sw.word), names = sw.says || [], out = [];
    word.forEach(function (L, k) {
      out.push(B({ name: 'picture ' + (k + 1) + ': its name, its first letter into box ' + (k + 1), say: [names[k], L + '.'].filter(Boolean).join(' '),
        light: [act('[data-act="pic-' + k + '"]'), act('[data-act="slot-' + k + '"]')], show: word.slice(0, k + 1).join('') }));
    });
    out.push(B({ name: 'the whole word, the chest opens', say: howSay(last(t.how)), key: true, light: [act('.sw-chest')], show: sw.word }));
    return out;
  };

  // rhyme pieces: the picture and its name, each piece and its name, then the rhyme slides in and clicks
  K.match = function (t) {
    var m = t.match, out = [];
    out.push(B({ name: 'the picture and its name', say: (m.says || [])[0], light: [act('[data-act="target"]')] }));
    (m.pieces || []).forEach(function (p, i) {
      if (i === m.correct) return;
      out.push(B({ name: 'a piece that does not rhyme, and its name', say: p.say, pace: 'count', light: [act('[data-act="piece-' + i + '"]')] }));
    });
    out.push(B({ name: 'the piece that rhymes: both words, and it clicks in', say: howSay(last(t.how)), key: true, light: [act('[data-act="piece-' + m.correct + '"]')], show: m.correct }));
    return out;
  };

  // clap the word: the picture's name, one drum beat per syllable counted, then how many
  K.beats = function (t) {
    var b = t.beats, out = [];
    out.push(B({ name: 'the picture and its name', say: (b.says || [])[0], light: [act('[data-act="pic"]')] }));
    for (var k = 1; k <= b.n; k++) out.push(B({ name: 'beat ' + k + ' on the drum', say: num(k), pace: 'count', light: [act('[data-act="drum"]')], show: k }));
    out.push(B({ name: 'how many beats', say: howSay(last(t.how)), key: true, show: b.n }));
    return out;
  };

  // give exactly that many: one berry at a time onto the plate, counted, then stop
  K.give = function (t) {
    var g = t.give, out = [];
    if (g.plates === 2) {
      // one berry onto each plate in turn, in silence with a tick each, then the pluspar. The deal takes about 3 s, but
      // never under 250 ms a berry, so a child sees "one to each in turn" (about 5 s at 20; council rounds 2b and 3).
      // A later watch uses the house pace when that is faster (src/battle.js)
      var h = g.n / 2, per = { pause: 0, min: Math.max(250, Math.round(3000 / g.n)) };
      out.push(B({ name: 'the plan: one to each plate at a time', say: howSay(t.how[0]), light: [act('.sv-tray')] }));
      for (var r = 1; r <= h; r++) {
        out.push(B({ name: 'round ' + r + ': one onto the left plate', say: null, pace: 'count', wait: per, light: [act('[data-act="plate-0"]')], show: [r, r - 1] }));
        out.push(B({ name: 'round ' + r + ': one onto the right plate', say: null, pace: 'count', wait: per, light: [act('[data-act="plate-1"]')], show: [r, r] }));
      }
      out.push(B({ name: 'both plates the same: the pluspar', say: howSay(last(t.how)), key: true, light: [act('.sv-plates')], show: [h, h] }));
      return out;
    }
    for (var k = 1; k <= g.n; k++) out.push(B({ name: 'berry ' + k + ' onto the plate', say: num(k), pace: 'count', light: [act('.gv-heap .gv-berry', k - 1)], show: k }));
    out.push(B({ name: 'stop at the number', say: howSay(last(t.how)), key: true, light: [act('.gv-plate')], show: g.n }));
    return out;
  };

  // Tallinjen (slice 14): the written number it starts from lights up and the marker goes there, then it hops one step
  // at a time, counted, to the spot ("Jeg starter ved 10 og tæller 3 frem." "11." "12." "13." "Det er 13."; t47 ends
  // on the spot, not on a sum: council round 1b)
  K.place = function (t) {
    var pl = t.place, out = [], hop = null;
    (t.how || []).forEach(function (h) { if (h.visual && h.visual.hop) hop = h.visual.hop; });
    if (!hop) hop = { from: pl.n, by: 0 };
    out.push(B({ name: 'the written number it starts from', say: howSay(t.how[0]), light: [act('.pl-lab[data-n="' + hop.from + '"]')], show: hop.from }));
    var dir = hop.by > 0 ? 1 : -1;
    for (var k = 1; k <= Math.abs(hop.by); k++) {
      var n = hop.from + dir * k;
      out.push(B({ name: 'one step ' + (dir > 0 ? 'on' : 'back') + ', to ' + n, say: num(n), pace: 'count', light: [act('.pl-mark')], show: n }));
    }
    out.push(B({ name: 'the spot', say: howSay(last(t.how)), key: true, light: [act('.pl-mark')], show: pl.n }));
    return out;
  };

  // find the shape: what the shape looks like, then each one ringed and counted, then all of them
  K.shapes = function (t) {
    var sh = t.shapes, want = [], out = [];
    (sh.items || []).forEach(function (x, i) { if (x.s === sh.want) want.push(i); });
    out.push(B({ name: 'what the shape looks like', say: howSay(t.how[1] || t.how[0]) }));
    want.forEach(function (i, k) { out.push(B({ name: 'shape ' + (k + 1) + ' found', say: num(k + 1), pace: 'count', light: [act('[data-act="shape-' + i + '"]')], show: want.slice(0, k + 1) })); });
    out.push(B({ name: 'all of them', say: howSay(t.how[0]), key: true, show: want }));
    return out;
  };

  // light the stars / colour a fraction: (a fraction: count its parts first) one cell at a time, counted
  K.fill = function (t) {
    var f = t.fill, out = [], frac = f.shape === 'pie' || f.shape === 'bar' || (t.visual && t.visual.type === 'frac');
    if (frac) out.push(B({ name: 'the equal parts', say: howSay(t.how[0]), vis: howVis(t.how[0]), text: t.how[0] && t.how[0].text }));
    for (var k = 1; k <= f.need; k++) out.push(B({ name: 'cell ' + k + (frac ? ' coloured' : ' lit'), say: num(k), pace: 'count', light: [act('[data-act="cell-' + (k - 1) + '"]')], show: k }));
    out.push(B({ name: 'stop at the number', say: howSay(last(t.how)), key: true, show: f.need }));
    return out;
  };

  // spelling: the picture's name, each letter said as it drops into its box, then the word
  K.spell = function (t) {
    var word = chars(String(t.spell.word).toUpperCase()), en = !!(t.key && t.key.lang === 'en'), out = [];
    // numbers in order: the plan, then each one said as it lands; no word at the end
    if (t.key && t.key.type === 'order') {
      out.push(B({ name: 'the plan', say: howSay(t.how[0]), vis: howVis(t.how[0]), text: t.how[0].text }));
      word.forEach(function (n, k) { out.push(B({ name: 'number ' + (k + 1), say: num(+n), pace: 'count', light: [act('[data-act="slot-' + k + '"]')], show: word.slice(0, k + 1).join(''), key: k === word.length - 1 })); });
      return out;
    }
    var whole = (en ? '[en] ' : '') + cap(t.spell.word) + '.';
    out.push(B({ name: 'the picture and its name', say: first(t.say), light: [act('.tk-vis')] }));
    word.forEach(function (L, k) { out.push(B({ name: 'letter ' + (k + 1), say: L + '.', pace: 'count', light: [act('[data-act="slot-' + k + '"]')], show: word.slice(0, k + 1).join('') })); });
    out.push(B({ name: 'the whole word', say: whole, key: true, show: word.join('') }));
    return out;
  };

  // orbs and coins: the plan, then one orb at a time into the pot with the sum so far, then the answer
  K.build = function (t, sol) {
    var b = t.build, tiles = b.tiles || [], out = [], sum = 0, product = b.op === 'product';
    // the biggest first, as the how says ("Tag tierne først", "Start med den største mønt"): then the sum so far climbs
    var order = (sol || []).slice();
    // ... unless the how starts with a number that is one of the orbs ("Tag 1. Så mangler du 4."): then that one first.
    // b.order 'tray': left to right as they lie in the tray, so the sums it says follow what he sees (t08, slice 13)
    if (!product && b.order === 'tray') order.sort(function (x, y) { return x - y; });
    else if (!product) {
      order.sort(function (x, y) { return (+tiles[y].v || 0) - (+tiles[x].v || 0); });
      var m0 = String((t.how[0] && t.how[0].text) || '').match(/\d+/), lead = t.how[0] && t.how[0].lead != null ? +t.how[0].lead : m0 ? +m0[0] : null;
      var at = lead == null ? -1 : order.findIndex(function (i) { return +tiles[i].v === lead; });
      if (at > 0) order.unshift(order.splice(at, 1)[0]);
    }
    out.push(B({ name: 'the plan', say: howSay(t.how[0]), vis: t.how.length > 1 ? howVis(t.how[0]) : null, text: t.how.length > 1 ? t.how[0].text : null, light: [act('.tk-vis')] }));
    /* slice 13: a how whose steps each put orbs in (h.take, from wildTake): the orbs go in after the step that names
       them, in silence, since the step has said the number ("8 mangler 2 for at nå 10." then the 2; "Fra 10 til 11 er
       der 1." then the 1; t09). The last step is the answer. */
    if (t.how.some(function (h) { return h && h.take > 0; })) {
      var put = 0;
      var putIn = function (n) {
        for (var q = 0; q < n && put < order.length; q++, put++) {
          out.push(B({ name: 'orb ' + (put + 1) + ' in', say: null, pace: 'count', hold: true, light: [act('.bd-row .orb', put)], show: order.slice(0, put + 1) }));
        }
      };
      t.how.forEach(function (h, k) {
        var end = k === t.how.length - 1;
        if (end) { putIn(order.length); out.push(B({ name: 'the answer', say: howSay(h), key: true, show: order })); return; }
        if (k > 0) out.push(B({ name: 'the next part', say: howSay(h), vis: howVis(h), text: h.text }));
        putIn(h.take | 0);
      });
      return out;
    }
    order.forEach(function (i, k) {
      sum += +tiles[i].v || 0;
      out.push(B({ name: product ? 'factor ' + (k + 1) + ' into the pot' : 'orb ' + (k + 1) + ' in, the sum so far', say: num(product ? tiles[i].v : sum), pace: 'count',
        light: [act('.bd-row .orb', k)], show: order.slice(0, k + 1) }));
    });
    var tail = t.how.slice(1);
    tail.forEach(function (h, k) {
      var end = k === tail.length - 1;
      out.push(B({ name: end ? 'the answer' : 'the next part', say: howSay(h), key: end, vis: end ? null : howVis(h), text: end ? null : h.text, show: end ? order : undefined }));
    });
    if (!tail.length) out.push(B({ name: 'the answer', say: null, key: true, show: order }));
    return out;
  };

  // guess, then test: the thing (or each ramp) is looked at, then its guess and the test's end
  K.test = function (t) {
    var ts = t.test, out = [];
    if (ts.scene === 'float' || ts.scene === 'magnet') {
      out.push(B({ name: 'the thing and its name', say: (ts.says || [])[0], light: [act('[data-act="thing"]'), act('.nt-stage')] }));
      out.push(B({ name: 'its guess', say: null, pace: 'quiet', light: [act('[data-act="guess-' + ts.correct + '"]')] }));
    } else {
      out.push(B({ name: 'the top ramp', say: null, pace: 'quiet', light: [act('[data-act="guess-0"]')] }));
      out.push(B({ name: 'the bottom ramp', say: null, pace: 'quiet', light: [act('[data-act="guess-1"]')] }));
    }
    out.push(B({ name: 'what the test shows', say: howSay(t.how[0]), key: true, show: ts.correct }));
    return out;
  };

  // light or deep tone: each string plucked, then the one it picks
  K.strings = function (t) {
    var s = t.strings, out = [];
    (s.lens || []).forEach(function (len, i) { out.push(B({ name: 'string ' + (i + 1) + ' plucked', say: null, pace: 'quiet', light: [act('[data-act="string-' + i + '"]')], pluck: i })); });
    out.push(B({ name: 'the string it picks', say: howSay(t.how[0]), key: true, light: [act('[data-act="string-' + s.correct + '"]')], pluck: s.correct, show: s.correct }));
    return out;
  };

  // arrow steps: one arrow at a time, the Gromonster walks it, counted; a laid row: walk it, find the wrong arrow, mend it
  K.steps = function (t, sol) {
    var g = t.steps, out = [], row = (sol || []).slice();
    if (g.row) {
      var bad = -1;
      row.forEach(function (d, k) { if (d !== g.row[k]) bad = k; });
      out.push(B({ name: 'the laid row walked', say: null, pace: 'quiet', light: [act('.st-row')], show: g.row.slice() }));
      out.push(B({ name: 'the wrong arrow', say: howSay(t.how[0]), light: bad >= 0 ? [act('[data-act="slot-' + bad + '"]')] : [] }));
      out.push(B({ name: 'mended and walked to the berry', say: null, key: true, pace: 'quiet', light: [act('.st-berry')], show: row }));
      return out;
    }
    row.forEach(function (d, k) { out.push(B({ name: 'arrow ' + (k + 1) + ' laid and walked', say: num(k + 1), pace: 'count', light: [act('[data-act="slot-' + k + '"]')], show: row.slice(0, k + 1) })); });
    out.push(B({ name: 'at the berry', say: howSay(t.how[0]), key: true, light: [act('.st-berry')], show: row }));
    return out;
  };

  /* ---------- choice tasks: by what the question shows ---------- */
  // the smallest repeating unit of a pattern (the gap counts as anything)
  function period(items) {
    for (var p = 1; p <= items.length / 2; p++) {
      var ok = true;
      for (var i = p; i < items.length && ok; i++) {
        var a = String(items[i]), b = String(items[i % p]);
        if (a !== '?' && b !== '?' && a !== b) ok = false;
        if (String(items[i - p]) !== '?' && a !== '?' && a !== String(items[i - p])) ok = false;
      }
      if (ok && items.slice(0, p).every(function (x) { return String(x) !== '?'; })) return p;
    }
    return 0;
  }
  function optionScan(t, out, sayNames) {
    (t.choice.options || []).forEach(function (o, i) {
      if (i === t.choice.correct && !sayNames) return;
      out.push(B({ name: 'choice ' + (i + 1) + ' looked at', say: sayNames ? (o.say || null) : null, pace: sayNames && o.say ? 'step' : 'count', light: [act('[data-act="opt-' + i + '"]')] }));
    });
  }
  // the how of the task, step by step, its pictures drawn where the question's picture is; the last one picks the answer
  // and draws no picture, unless the step keeps its own (h.keep, slice 15: t51's numbered shapes stay while it picks)
  function howBeats(t, out) {
    var hs = t.how || [];
    hs.forEach(function (h, k) {
      var end = k === hs.length - 1, pic = !end || !!h.keep;
      out.push(B({ how: k, name: end ? 'the answer: ' + (h.text || '').slice(0, 40) : 'how, part ' + (k + 1) + ': ' + (h.text || '').slice(0, 40), say: howSay(h), key: end || !!h.key,
        vis: pic ? howVis(h) : null, text: pic ? h.text : null, show: end ? t.choice.correct : undefined,
        // with no picture of its own, the choices are what it looks over
        light: end ? [act('[data-act="opt-' + t.choice.correct + '"]')] : t.visual ? [act('.tk-vis')] : (t.choice.options || []).map(function (o, i) { return act('[data-act="opt-' + i + '"]'); }) }));
      if (!end) counts(h, out);
    });
  }
  K.choice = function (t) {
    var v = t.visual || {}, c = t.choice, out = [], hs = t.how || [], right = '[data-act="opt-' + c.correct + '"]';
    var final = B({ name: 'the answer', say: howSay(last(hs)), key: true, light: [act(right)], show: c.correct });
    // slice 14, t48 Lige og ulige: the plan, then the berries pair by pair (the odd one alone last), then the answer.
    // With the number alone (council round 1) it draws the help's berries in pairs where the numeral is, and keeps
    // them there while it lights the pairs and answers.
    if (t.key && t.key.type === 'parity') {
      var pic = v.type === 'dots' && v.pairs, pv = pic ? null : (hs[0] && hs[0].visual), pn = (pic ? v.n : pv ? pv.n : 0) | 0;
      out.push(B({ name: 'the plan: two by two', say: howSay(hs[0]), light: [act('.tk-vis')], vis: pv || undefined }));
      for (var pp = 0; pp * 2 < pn; pp++) {
        var two = [act('.tk-vis .vd-on', pp * 2)];
        if (pp * 2 + 1 < pn) two.push(act('.tk-vis .vd-on', pp * 2 + 1));
        out.push(B({ name: pp * 2 + 1 < pn ? 'pair ' + (pp + 1) : 'the one alone', say: null, pace: 'quiet', light: two, hold: pic ? undefined : true }));
      }
      if (!pic) final.hold = true;
      out.push(final);
      return out;
    }
    // slice 14, Mængder til 20: it starts at the full frame (10) and counts on the ones, then answers. With the number
    // alone it first draws the help's frames where the number is, and keeps them while it counts and answers
    if (t.key && t.key.type === 'samenum20') {
      var fv = v.type === 'dots' ? null : (hs[0] && hs[0].visual), fn = (fv ? fv.n : v.n) | 0;
      var ten = []; for (var tq = 0; tq < 10; tq++) ten.push(act('.tk-vis .vd-on', tq));
      // only the first ten berries light up, in both forms (council round 1)
      out.push(B({ name: 'the full frame: 10', say: howSay(hs[0]), light: ten, vis: fv || undefined }));
      for (var oq = 10; oq < fn; oq++) out.push(B({ name: 'one more: ' + (oq + 1), say: num(oq + 1), pace: 'count', light: [act('.tk-vis .vd-on', oq)], hold: fv ? true : undefined }));
      if (fv) final.hold = true;
      out.push(final);
      return out;
    }
    // counting what is shown: each thing lights up as it is counted
    if (v.type === 'dots' && (v.n | 0) > 0 && (v.n | 0) <= MAX_COUNT) {
      // a ten-frame whose answer is its empty places ("how many more make 10"), told by the answer, in any language
      var gapN = (Math.ceil((v.n | 0) / 10) * 10) - (v.n | 0), rightLabel = String(((c.options || [])[c.correct] || {}).label);
      // a pluspar shown as two equal rows (t40, key.dots, slice 11): the first row, then the second, never dot by dot,
      // since the step teaches knowing the pluspar rather than counting all
      if (t.key && t.key.dots && (v.cols | 0) > 0 && (v.n | 0) === 2 * (v.cols | 0)) {
        var rowOf = function (r) { var els = []; for (var d = 0; d < (v.cols | 0); d++) els.push(act('.tk-vis .vd-on', r * (v.cols | 0) + d)); return els; };
        out.push(B({ name: 'the first row', say: howSay(hs[0]), light: rowOf(0) }));
        out.push(B({ name: 'the second row, just as long', say: null, pace: 'quiet', light: rowOf(1) }));
      } else if (v.frame && gapN > 0 && rightLabel === String(gapN)) {
        // the empty places of a ten-frame, counted
        var empty = (Math.ceil((v.n | 0) / 10) * 10) - (v.n | 0);
        out.push(B({ name: 'the full places', say: howSay(hs[0]), light: [act('.tk-vis')] }));
        for (var e = 0; e < empty; e++) out.push(B({ name: 'empty place ' + (e + 1) + ' counted', say: num(e + 1), pace: 'count', light: [act('.tk-vis .vd-off', e)] }));
      } else {
        for (var k = 0; k < (v.n | 0); k++) out.push(B({ name: 'thing ' + (k + 1) + ' counted', say: num(k + 1), pace: 'count', light: [act('.tk-vis .vd-on', k)] }));
      }
      out.push(final);
      return out;
    }
    if (v.type === 'tally' && (v.n | 0) > 0) {
      for (var q = 0; q < (v.n | 0); q++) out.push(B({ name: 'stroke ' + (q + 1) + ' counted', say: num(q + 1), pace: 'count', light: [act('.tk-vis line', q)] }));
      out.push(final);
      return out;
    }
    if (v.type === 'hear') {
      out.push(B({ name: 'the number heard', say: num(v.n), light: [act('.tk-vis')] }));
      optionScan(t, out, false);
      out.push(final);
      return out;
    }
    // a pattern: what repeats lights up, one round at a time, then the gap
    if (v.type === 'seq' && Array.isArray(v.items)) {
      var items = v.items, gap = items.map(String).indexOf('?'), p = period(items);
      if (p && items.length >= 2 * p) {
        for (var r = 0; r * p < items.length; r++) {
          var group = [];
          for (var j = r * p; j < Math.min(items.length, (r + 1) * p); j++) if (j !== gap) group.push(act('.tk-vis .vs-it', j));
          if (!group.length) continue;
          out.push(B({ name: r ? 'it comes again (round ' + (r + 1) + ')' : 'what repeats', say: r ? null : howSay(hs[0]), pace: r ? 'count' : 'step', light: group }));
        }
        out.push(B({ name: 'the gap', say: null, pace: 'quiet', light: [act('.tk-vis .vs-it', gap)] }));
        final.say = howSay(last(hs));
        out.push(final);
        return out;
      }
      // numbers or growing groups: one item after the other, then the rule, then the answer
      items.forEach(function (it, i) {
        if (String(it) === '?') return;
        out.push(B({ name: 'item ' + (i + 1) + ' looked at', say: i === 0 ? null : null, pace: 'count', light: [act('.tk-vis .vs-it', i)] }));
      });
      howBeats(t, out);
      return out;
    }
    // a grid: the gap's row, then its column, then the answer
    if (v.type === 'grid' && Array.isArray(v.cells)) {
      var size = v.size === 3 ? 3 : 2, at = v.cells.map(String).indexOf('?'), row = Math.floor(at / size), col = at % size, rowEls = [], colEls = [];
      for (var x = 0; x < size; x++) { if (row * size + x !== at) rowEls.push(act('.tk-vis .vg-c', row * size + x)); if (x * size + col !== at) colEls.push(act('.tk-vis .vg-c', x * size + col)); }
      out.push(B({ name: "the gap's row", say: howSay(hs[0]), light: rowEls }));
      out.push(B({ name: "the gap's column", say: null, pace: 'quiet', light: colEls }));
      out.push(final);
      return out;
    }
    // a clock: the long hand, then the short hand and the time
    if (v.type === 'clock') {
      out.push(B({ name: 'the long hand', say: howSay(hs[0]), light: [act('.tk-vis .vc-m')] }));
      out.push(B({ name: 'the short hand, and the time', say: howSay(hs[1] || hs[0]), key: true, light: [act('.tk-vis .vc-h'), act(right)], show: c.correct }));
      return out;
    }
    // a picture or a word he looks at (a name to hear, an English word, an animal): look, compare the choices, answer
    if (hs.length < 2) {
      var look = v.say || (v.type === 'emoji' || v.type === 'big' ? (/^\[en\]/.test(howSay(hs[0]) || '') && v.type === 'big' ? first(howSay(hs[0])) : null) : null);
      // a word he only hears is not said again here (it is the question); its answer says it
      if (!look && t.visual) look = sentences(t.say).length > 1 ? first(t.say) : null;   // "Snemand. Hvilket ..." -> "Snemand."
      out.push(B({ name: t.visual ? 'the picture (and its name)' : 'the word it heard', say: look, pace: look ? 'step' : 'quiet', light: [act(t.visual ? '.tk-vis' : '.bt-speak')] }));
      optionScan(t, out, !!c.speak);
      out.push(final);
      return out;
    }
    // everything else (sums, scales, machines, number lines, riddles): its how, step by step, on the task
    if (t.visual && v.type !== 'big' && sentences(t.say).length > 1 && /^[A-ZÆØÅ][a-zæøå]+\.$/.test(first(t.say))) out.push(B({ name: 'the picture and its name', say: first(t.say), light: [act('.tk-vis')] }));
    howBeats(t, out);
    return out;
  };

  // the question is on screen and is not read out again: a sentence of the task's own question is left out of a step
  // (a picture's name alone, "Kat.", may still be said as the step that looks at it)
  function withoutQuestion(task, text) {
    if (!text) return null;
    var q = sentences(task.say).filter(function (s) { return s.split(' ').length > 2; });
    var keep = sentences(text).filter(function (s) { return q.indexOf(s) < 0; });
    return keep.length ? keep.join(' ') : null;
  }
  /* Slice 12: on its own turn the wild one says its own lines where the task has them (h.wild, src/content/tal.js:
     "Jeg tæller de tomme felter." for the help's "Tæl de tomme felter."), and its picture and words follow (wildVis,
     wildText). The task itself is not changed: the help he follows keeps its own lines. */
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function wildView(task) {
    if (!Array.isArray(task.how) || !task.how.some(function (h) { return h && (own(h, 'wild') || own(h, 'wildVis') || own(h, 'wildText') || h.wildCount || h.wildLead != null || h.wildTake || h.wildKey || h.wildKeep); })) return task;
    var t = {};
    Object.keys(task).forEach(function (k) { t[k] = task[k]; });
    t.how = task.how.map(function (h) {
      if (!h) return h;
      var w = own(h, 'wild') ? h.wild : h.say;
      return { say: w, text: own(h, 'wildText') ? h.wildText : (own(h, 'wild') && h.text === h.say ? h.wild : h.text),
        visual: own(h, 'wildVis') ? h.wildVis : h.visual, count: h.wildCount || null, lead: h.wildLead, take: h.wildTake | 0, key: !!h.wildKey, keep: !!h.wildKeep };
    });
    return t;
  }
  /* Slice 13: the picture of each help step ("Følg lyset", and the wild one's old way of showing how), worked out here
     so the battle (showHow) and the tests use the same rule. A step shows its own picture, except a big number that
     only says in big type what its text says; a step without one keeps the picture before it, or the task's own (the
     dots stay while "3" is said), but a picture of a number stays only for that same number. steps: the help steps
     shown (the battle's howSteps); returns a picture or null for each. */
  function taskPic(task) {
    if (task.visual && /^(emoji|dots|seq)$/.test(task.visual.type)) return task.visual;
    if (task.beats && task.beats.emoji) return { type: 'emoji', emoji: task.beats.emoji };
    return null;
  }
  /* The sum stays in sight (2027-01-01). A help step such as "69 − 20 = 49" took the question's place, with the question's own
     answer cards (39, 50, 40) under it on the wild one's turn: a child and his father could not see what the one had to do with the other.
     So when a step works out something on the way, the picture is the whole working ('work', src/taskui.js): the question on
     top, every sum so far under it, the newest lit, and at the last step the question with its answer put in.
     Returns null for each how step that is not part of such a working (the whole task keeps its pictures as before), else
     { type: 'work', q, done, lines, rows, pic, cap, mid }. cap: the step's words without the sum that is drawn; mid: not the last
     step, so the answer cards have nothing to do with it yet. Spoken lines are not touched. */
  function bigOf(h) { return h && h.visual && h.visual.type === 'big' ? String(h.visual.text).trim() : null; }
  function bare(s) { return String(s || '').trim().replace(/\.$/, ''); }
  function isSum(s) { return !!s && s.indexOf('=') > 0 && s.indexOf('▢') < 0; }
  function onlySum(s) { return /^[\d\s.,%:\/()+\-−×÷]+=[\d\s.,%\/]+$/.test(s); }
  function working(task, hows) {
    var hs = hows || [], none = hs.map(function () { return null; }), n = hs.length, end = bigOf(hs[n - 1]), c = task.choice;
    var q = bigOf(task);
    if (n < 2) return none;
    if (!q || q.indexOf('▢') < 0) q = isSum(end) ? end.replace(/=[^=]*$/, '= ▢') : null;   // "Hvad er halvdelen?" 28: "28 : 2 = ▢"
    if (!q || q.indexOf('=') < 0) return none;
    var at = q.split('▢'), right = c && c.options && c.options[c.correct] ? String(c.options[c.correct].label) : null;
    function fills(s) { return !!s && s.indexOf('▢') < 0 && s.length > at[0].length + at[1].length && s.indexOf(at[0]) === 0 && s.slice(s.length - at[1].length) === at[1]; }
    function midSum(h) { var b = bigOf(h), x = bare(h && h.text); return b ? isSum(b) && !fills(b) : !!(h && h.visual && h.visual.type === 'dots' && onlySum(x) && !fills(x)); }
    if (!hs.slice(0, -1).some(midSum)) return none;
    var done = fills(end) ? end : right != null ? q.replace('▢', right) : null, lines = [], out = [];
    hs.forEach(function (h, k) {
      var b = bigOf(h), x = bare(h && h.text), last = k === n - 1, pic = h && h.visual && !b ? h.visual : null;
      if (pic && pic.type !== 'dots') { out.push(null); return; }   // a picture of its own (the scales) stays as it is
      if (b && !fills(b)) lines.push(b);
      if (!pic && onlySum(x) && !fills(x) && lines.indexOf(x) < 0) { if (lines.length && x.indexOf(lines[lines.length - 1] + ' =') === 0) lines.pop(); lines.push(x); }   // "40 + 12 = 52" under "25 + 27 = 52"
      var drawn = lines[lines.length - 1], text = h && h.text || '';
      if (!pic && (x === drawn || x === done)) text = '';
      else if (!pic && drawn && x.length > drawn.length && x.slice(-drawn.length) === drawn) text = x.slice(0, -drawn.length).replace(/[\s:,.]+$/, '').replace(/([^!?])$/, '$1.');
      else if (pic && last && done && onlySum(x)) text = '';   // "4 + 5 = 9" under "5 + 4 = 9"
      out.push({ type: 'work', q: last && done ? done : q, done: !!(last && done), lines: lines.slice(), pic: lines.length ? null : pic, cap: text, mid: !last });
    });
    var rows = Math.max.apply(null, out.map(function (w) { return w ? w.lines.length : 0; }));
    out.forEach(function (w) { if (w) w.rows = rows; });
    return out;
  }
  // the words beside a help step's picture
  function helpText(st, pic) { return pic && pic.type === 'work' ? pic.cap : (st && st.text) || ''; }
  // the same working on the wild one's turn: where a beat drew a step's picture, and at the end, where a choice is made
  function drawWorking(task, view, beats) {
    var hs = view.how || [], w = working(task, hs), end = beats[beats.length - 1], lastW = w[w.length - 1];
    if (!w.some(Boolean)) return;
    beats.forEach(function (b) {
      for (var k = 0; k < hs.length; k++) if (w[k] && hs[k] && ((w[k].mid && b.how === k) || (b.vis && hs[k].visual === b.vis))) { b.vis = w[k]; b.text = w[k].cap || null; b.hush = task.ui === 'choice' && w[k].mid; return; }
    });
    if (task.ui === 'choice' && end && !end.vis && lastW) { end.vis = lastW; end.text = lastW.cap || null; }
  }
  // all, from: the whole help, and where steps begins in it, when only some of the steps are shown (HELP_ONE in src/battle.js)
  function helpPics(task, steps, all, from) {
    var lastVis = null, work = working(task, all || steps).slice(from | 0);
    return (steps || []).map(function (st, k) {
      if (work[k]) return (lastVis = work[k]);
      var sv = st && st.visual && st.visual.type ? st.visual : null;
      if (sv && sv.type === 'big' && String(sv.text).trim() === String(st.text || '').trim()) sv = null; // say it once, not twice
      if (sv) { lastVis = sv; return sv; }
      sv = lastVis || taskPic(task);
      // four dots never stand beside "4 + 1 = 5"
      if (sv && sv.type === 'dots' && String(sv.n) !== String((st && st.text) || '').trim()) sv = null;
      return sv;
    });
  }

  /* Slice 13: no word twice in a row. "Kanin." then "Kanin. Delfin. De lyder ens til sidst." said "Kanin" twice
     (play review 2026-12-02: the arrow skipped from the first step to the answer). When a line starts with what the
     line said just before it ended on (with no step shown in silence between them), those sentences are left out of one
     of the two (see plan). Two counts in a row are never trimmed (a word with a double letter is spelled "F." "F.").
     The battle calls unrepeat before each line it says on the wild one's turn, against the line it really said last, so
     a skip or a later watch, which leave steps out, cannot say a word twice either ("Delfin. De lyder ens til sidst."). */
  // how many sentences the end of one line and the start of the next have in common
  function overlap(prev, next) {
    var a = sentences(prev).map(function (x) { return x.toLowerCase(); }), b = sentences(next).map(function (x) { return x.toLowerCase(); });
    for (var k = Math.min(a.length, b.length); k > 0; k--) {
      var same = true;
      for (var i = 0; i < k && same; i++) if (a[a.length - k + i] !== b[i]) same = false;
      if (same) return k;
    }
    return 0;
  }
  function unrepeat(prev, next) {
    if (!next) return null;
    var k = overlap(prev, next);
    return k ? sentences(next).slice(k).join(' ') || null : next;
  }
  // opt.raw: the lines as the kind makes them, before any is left short (for the tests)
  function plan(task, sol, opt) {
    if (!task || !K[task.ui]) return { kind: task ? task.ui : null, beats: [] };
    var beats = [];
    try { var view = wildView(task); beats = K[task.ui](view, sol) || []; drawWorking(task, view, beats); } catch (e) { if (typeof console !== 'undefined') console.error('Think.plan', task && task.id, e); beats = []; }
    beats.forEach(function (b) { b.say = withoutQuestion(task, b.say); });
    // its question is read out first (src/battle.js, wildTurn), then each line in turn. Of two lines in a row that
    // repeat each other, the one left short is the earlier step's (its end), so the later line, most often the key one,
    // keeps all its words: a later watch says only key lines, and a skip goes straight to the last (Codex review: l13's
    // "Læg de to sidste tal sammen." twice lost its key line). Only when the line before is the question, or is key and
    // this one is not, is this one left short. The battle trims again against what it really said (thinkTurn).
    var prevB = null, prevText = task.say || task.prompt || null, prevCount = false;
    if (!(opt && opt.raw)) beats.forEach(function (b) {
      if (b.say && prevText && !(prevCount && b.pace === 'count')) {
        var k = overlap(prevText, b.say);
        if (k && prevB && !(prevB.key && !b.key)) { var ps = sentences(prevB.say); prevB.say = ps.slice(0, ps.length - k).join(' ') || null; }
        else if (k) b.say = sentences(b.say).slice(k).join(' ') || null;
      }
      // a step that is only shown sits between two lines, so they are not in a row
      prevB = b.say ? b : null; prevText = b.say || null; prevCount = !!b.say && b.pace === 'count';
    });
    // a beat with nothing to say is shown, never spoken; a kind always ends with its answer on the task
    return { kind: task.ui + (task.visual && task.visual.type ? ':' + task.visual.type : ''), beats: beats };
  }
  G.Think = { plan: plan, PACE: PACE, RUN: RUN, runPace: runPace, SWAP_MS: SWAP_MS, SWAP_FAST_MS: SWAP_FAST_MS, MAX_COUNT: MAX_COUNT, period: period, unrepeat: unrepeat, helpPics: helpPics, helpText: helpText };
  if (typeof module !== 'undefined' && module.exports) module.exports = G.Think;
})();
