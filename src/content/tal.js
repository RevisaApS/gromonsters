/* Content: tal (numbers and maths). The ladder of steps, grades 0 to 5, each with a generator.
   A step: {id, grade, name, pick(U, L, easy) -> params, key(params) -> string, make(params, L, U) -> raw task}.
   `easy` is true the first times a step is met: pick then draws from the easy half of the step's range.
   Answers are computed here; G.Brain.verify recomputes them from the question text by its own route.
   The ladder order is set by ORDER at the end of the file, so steps can move without renaming them.
   Audit (2026-11-11, SPEC-2.md section 7): every step was checked against Fælles Mål and the common Danish books
   (Matematrix, Kontext, Format, SuperMatematik) and the test "can a typical child of that class do it in his head
   in about 15 seconds from what the screen shows".
   Speech (every Danish sentence is recorded ahead of time, so the set must stay small):
   - classes 0 and 1 cannot read, so the voice speaks the numbers, in short sentences that many tasks share
     ("Hvad er 6 plus 3?", "Start ved 6.", "Det er 9.");
   - from class 2 the numbers stay on the screen: `say` and every how `say` are a few fixed sentences per step,
     while the prompt, the how text and the pictures show the worked numbers;
   - praise names the strategy and never a number. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  G.Content = G.Content || {};

  function f(s, v) { return String(s).replace(/\{(\w+)\}/g, function (m, k) { return v && v[k] != null ? String(v[k]) : m; }); }
  function tx(o, L, v) { return f(o[L] || o.en, v); }
  function H(U, L, text, visual, say) { return { text: text, say: say || U.sp(text, L), visual: visual || null }; }
  function big(text) { return { type: 'big', text: String(text) }; }
  // Danish writes the krone with a full stop (Dansk Sprognævn: kr.); the other game languages keep kr
  function KR(L) { return L === 'da' ? ' kr.' : ' kr'; }
  function seq(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o.join(', '); }
  function tiles(vals) { return vals.map(function (v) { return { v: v, label: String(v) }; }); }
  function sortN(a) { return a.slice().sort(function (x, y) { return x - y; }); }

  var MINUS = '−', TIMES = '×';
  var DIV = { da: ':', sv: '/', no: ':', en: '÷' };
  var OF = { da: 'af', sv: 'av', no: 'av', en: 'of' };
  var PCT = { da: ' %', sv: ' %', no: ' %', en: '%' };
  var EMO = ['🐟', '🍎', '🐞', '🦆', '🍓', '🐸', '🚗', '🎈', '🐝', '🍄', '⭐', '🐢'];

  var COMMON = {
    calc: { da: 'Hvad giver det?', sv: 'Vad blir det?', no: 'Hva blir det?', en: 'What is the answer?' },
    whatIs: { da: 'Hvad er {e}?', sv: 'Vad är {e}?', no: 'Hva er {e}?', en: 'What is {e}?' },
    missing: { da: 'Hvad mangler?', sv: 'Vad fattas?', no: 'Hva mangler?', en: 'What is missing?' },
    make: { da: 'Lav {t}', sv: 'Bygg {t}', no: 'Lag {t}', en: 'Make {t}' },
    fewestOrbs: { da: 'Flot! Du brugte så få kugler som muligt.', sv: 'Super! Du använde färst kulor.', no: 'Super! Du brukte færrest kuler.', en: 'Super! You used the fewest orbs.' },
    time: { da: 'Hvad er klokken?', sv: 'Vad är klockan?', no: 'Hva er klokka?', en: 'What time is it?' },
    // the shared number sentence for classes 0 and 1
    is: { da: 'Det er {n}.', sv: 'Det är {n}.', no: 'Det er {n}.', en: 'That is {n}.' },
    // fixed sentences for class 2 and up
    add: { da: 'Læg de to tal sammen.', sv: 'Lägg ihop de två talen.', no: 'Legg sammen de to tallene.', en: 'Add the two numbers.' },
    sub: { da: 'Træk det andet tal fra det første.', sv: 'Ta bort det andra talet från det första.', no: 'Trekk det andre tallet fra det første.', en: 'Take the second number away from the first.' },
    tensFirst: { da: 'Læg tierne sammen først.', sv: 'Lägg ihop tiotalen först.', no: 'Legg sammen tierne først.', en: 'Add the tens first.' },
    onesThen: { da: 'Læg så enerne sammen.', sv: 'Lägg sedan ihop entalen.', no: 'Legg så sammen enerne.', en: 'Then add the ones.' },
    both: { da: 'Læg de to svar sammen.', sv: 'Lägg ihop de två svaren.', no: 'Legg sammen de to svarene.', en: 'Add the two answers.' },
    tensOff: { da: 'Træk tierne fra først.', sv: 'Ta bort tiotalen först.', no: 'Trekk fra tierne først.', en: 'Take away the tens first.' },
    onesOff: { da: 'Træk så enerne fra.', sv: 'Ta sedan bort entalen.', no: 'Trekk så fra enerne.', en: 'Then take away the ones.' },
    tensOnes: { da: 'Ja! Først tierne, så enerne.', sv: 'Rätt! Först tiotalen, sedan entalen.', no: 'Riktig! Først tierne, så enerne.', en: 'Right! The tens first, then the ones.' }
  };
  function sayQ(q, L, U) {
    var m = /^(.*) = ▢$/.exec(q);
    if (m) return tx(COMMON.whatIs, L, { e: U.sp(m[1], L) });
    if (L === 'da') return U.sp(q.replace(' = ', ' giver '), L) + '?';
    return U.sp(q, L) + '?';
  }
  function eqChoice(U, L, q, ans, cands, how, praise, o) {
    var ch = U.numChoice(ans, cands, L, (o && o.n) || 3, o);
    return { ui: 'choice', prompt: tx((o && o.prompt) || COMMON.calc, L), say: (o && o.say) || sayQ(q, L, U), visual: big(q), choice: ch, how: how, praise: praise, key: { type: 'eq', q: q } };
  }
  function is(L, n) { return tx(COMMON.is, L, { n: n }); }
  // slice 13: a ten-frame filled up: the dots there were, and the ones put to them in a second colour ("6 + 4 = 10")
  function filled(dots, m) { var v = { type: 'dots', n: dots.n + m, frame: 10, add: m }; if (dots.emoji) v.emoji = dots.emoji; return v; }
  // Slice 11: the teachers write "10'er-venner"; the voice says it as it always has ("tiervenner"), and src/voice.js
  // plays the old clip for the new spelling (SAY_AS there), so the spelling caused no new recording
  var VENNER_PRAISE = { da: 'Ja! 10\'er-venner giver 10.', sv: 'Rätt! Tiokamrater blir 10.', no: 'Riktig! Tiervenner blir 10.', en: 'Right! Those two make 10.' };

  /* Slice 12: the wild one thinks aloud (class 1). The help he follows himself speaks to "du" ("Tæl de tomme felter.").
     On its own turn the wild one says what it does in the "jeg" form, counts aloud where it counts, and its last line
     states the whole fact ("4 plus 3 er 7.", never a bare "Det er 7."; the one exception is t47 Tallinjen, which ends on
     the spot, "Det er 13.", slice 14). These lines sit on the how steps as `wild`;
     src/think.js reads them on the wild one's turn only, and the help keeps its own `say`. Optional, per how step:
       wildVis   the picture drawn on its turn (null: none, the question's own stays)
       wildText  the words under that picture (null: none). Without it, a how step whose text is its spoken line shows
                 the wild one's line, so screen and voice agree
       wildCount numbers it counts aloud after the step, each lit on the number line as it is said
       wildLead  the orb it takes first (build tasks)
       wildTake  how many orbs it puts in right after this step (build tasks, slice 13: t09 puts the 2 in after
                 "8 mangler 2 for at nå 10." and the 1 after "Fra 10 til 11 er der 1.") */
  var WILD = {
    empty: { da: 'Jeg tæller de tomme felter.', en: 'I count the empty boxes.' },
    venner: { da: '{n} og {m} er 10\'er-venner.', en: '{n} and {m} make 10.' },
    heart: { da: 'Den kan jeg udenad.', en: 'I know that one by heart.' },
    take: { da: 'Jeg tager {a}. Så mangler jeg {b}.', en: 'I take {a}. Then I need {b} more.' },
    pair: { da: '{a} og {b} er {t}.', en: '{a} and {b} make {t}.' },
    on: { da: 'Jeg starter ved {a} og tæller {b} frem.', en: 'I start at {a} and count on {b}.' },
    back: { da: 'Jeg starter ved {a} og går {b} tilbage.', en: 'I start at {a} and count back {b}.' },
    one: { da: 'Jeg lægger én kugle i ad gangen.', en: 'I add one orb at a time.' },
    ten: { da: 'Nu har jeg 10.', en: 'Now I have 10.' },
    coin: { da: 'Jeg starter med den største mønt, der passer.', en: 'I start with the biggest coin that fits.' },
    fits: { da: 'Nu passer det. {A} kroner.', en: 'Now it fits. {A} kroner.' },
    sum: { da: 'Jeg lægger dem sammen.', en: 'I add them up.' },
    down: { da: 'Først går jeg {u} ned til 10.', en: 'First I go {u} down to 10.' },
    more: { da: 'Så går jeg {rest} længere ned.', en: 'Then I go {rest} further down.' },
    veksl: { da: 'Jeg veksler 10 enere til en tier.', en: 'I swap 10 ones for one ten.' },
    // slice 13: what comes after 9 or 19 ("Én mere giver 10 enere." is the help's own line)
    vekslDem: { da: 'Jeg veksler dem til en tier.', en: 'I swap them for one ten.' },
    tenFirst: { da: 'Jeg tager tieren først.', en: 'I take the ten first.' },
    // slice 13, class 0: t03's last line ("Det sidste tal, du siger, er svaret." in the help)
    last: { da: 'Det sidste tal er svaret.', en: 'The last number is the answer.' }
  };
  // say null: the how step's own line is said (it has no "du"), only the options apply
  function Wl(h, say, o) {
    if (say != null) h.wild = say;
    if (o) ['Vis', 'Text', 'Count', 'Lead', 'Take', 'Key', 'Keep'].forEach(function (k) { if (Object.prototype.hasOwnProperty.call(o, k.toLowerCase())) h['wild' + k] = o[k.toLowerCase()]; });
    return h;
  }
  // the whole fact in words: "4 plus 3 er 7." (the sum's own order)
  function fact(U, L, e) { return U.sp(e, L) + '.'; }
  function range(a, b) { var o = [], s = a <= b ? 1 : -1; for (var i = a; s > 0 ? i <= b : i >= b; i += s) o.push(i); return o; }

  var steps = [];
  function step(o) { steps.push(o); }

  /* ---------------- grade 0 ---------------- */
  var STAR = { da: ['stjerne', 'stjerner'], sv: ['stjärna', 'stjärnor'], no: ['stjerne', 'stjerner'], en: ['star', 'stars'] };
  function lightStep(id, lo, hi, easyHi, name) {
    step({
      id: id, grade: 0, name: name,
      pick: function (U, L, E) { return { n: U.int(lo, E ? easyHi : hi), m: U.chance(0.5) ? 'num' : 'pic', e: U.int(0, EMO.length - 1) }; },
      key: function (p) { return p.m === 'num' ? 'n' + p.n : 'p' + p.n + EMO[p.e]; },
      make: function (p, L, U) {
        var vis = p.m === 'num' ? big(p.n) : { type: 'dots', n: p.n, emoji: EMO[p.e] };
        var v = { n: p.n, st: (STAR[L] || STAR.en)[p.n === 1 ? 0 : 1], s: seq(1, p.n) };
        var light = tx({ da: 'Tænd {n} {st}.', sv: 'Tänd {n} {st}.', no: 'Tenn {n} {st}.', en: 'Light {n} {st}.' }, L, v);
        var one = tx({ da: 'Tæl én ad gangen.', sv: 'Räkna en i taget.', no: 'Tell én om gangen.', en: 'Count one at a time.' }, L);
        var stop = tx({ da: 'Stop ved {n}.', sv: 'Stanna på {n}.', no: 'Stopp på {n}.', en: 'Stop at {n}.' }, L, v);
        return {
          ui: 'fill',
          prompt: p.m === 'num' ? tx({ da: 'Tænd {n}', sv: 'Tänd {n}', no: 'Tenn {n}', en: 'Light {n}' }, L, p)
            : tx({ da: 'Tænd lige så mange', sv: 'Tänd lika många', no: 'Tenn like mange', en: 'Light the same number' }, L),
          say: p.m === 'num' ? light
            : tx({ da: 'Tænd lige så mange stjerner.', sv: 'Tänd lika många stjärnor.', no: 'Tenn like mange stjerner.', en: 'Light the same number of stars.' }, L),
          visual: vis,
          fill: { total: 10, need: p.n, shape: 'dots' },
          how: [
            H(U, L, one.replace(/\.$/, ': ') + v.s + '.', { type: 'dots', n: p.n, emoji: p.m === 'pic' ? EMO[p.e] : undefined }, one + ' ' + v.s + '.'),
            H(U, L, stop + ' ' + light, big(p.n), stop + ' ' + light)
          ],
          praise: L === 'da' ? U.pick(['Flot!', 'Ja!', 'Super!']) : tx({ da: 'Ja!', sv: 'Rätt!', no: 'Riktig!', en: 'Right!' }, L),
          key: { type: 'fillcount' }
        };
      }
    });
  }
  lightStep('t01', 1, 5, 3, { da: 'Tænd op til 5', sv: 'Tänd upp till 5', no: 'Tenn opp til 5', en: 'Light up to 5' });
  lightStep('t02', 4, 10, 7, { da: 'Tænd op til 10', sv: 'Tänd upp till 10', no: 'Tenn opp til 10', en: 'Light up to 10' });

  step({
    id: 't03', grade: 0, name: { da: 'Tæl ting', sv: 'Räkna saker', no: 'Tell ting', en: 'Count things' },
    pick: function (U, L, E) { return { n: U.int(2, E ? 6 : 10), e: U.int(0, EMO.length - 1) }; },
    key: function (p) { return p.n + EMO[p.e]; },
    make: function (p, L, U) {
      var e = EMO[p.e], s = seq(1, p.n);
      var point = tx({ da: 'Peg på dem én ad gangen, og tæl.', sv: 'Peka på en i taget och räkna.', no: 'Pek på én om gangen og tell.', en: 'Point at each one and count.' }, L);
      var last = tx({ da: 'Det sidste tal, du siger, er svaret.', sv: 'Det sista talet du säger är svaret.', no: 'Det siste tallet du sier, er svaret.', en: 'The last number you say is the answer.' }, L);
      return {
        ui: 'choice',
        prompt: tx({ da: 'Hvor mange?', sv: 'Hur många?', no: 'Hvor mange?', en: 'How many?' }, L),
        say: tx({ da: 'Hvor mange er der? Tæl dem.', sv: 'Hur många är det? Räkna dem.', no: 'Hvor mange er det? Tell dem.', en: 'How many are there? Count them.' }, L),
        visual: { type: 'dots', n: p.n, emoji: e },
        choice: U.numChoice(p.n, [p.n - 1, p.n + 1, p.n + 2, p.n - 2], L, 3, { min: 1 }),
        how: [
          H(U, L, point.replace(/\.$/, ': ') + s + '.', { type: 'dots', n: p.n, emoji: e }, point + ' ' + s + '.'),
          Wl(H(U, L, last.replace(/\.$/, ': ') + p.n + '.', big(p.n), last + ' ' + is(L, p.n)), tx(WILD.last, L) + ' ' + is(L, p.n))
        ],
        praise: tx({ da: 'Ja! Du pegede og talte.', sv: 'Rätt! Du pekade och räknade.', no: 'Riktig! Du pekte og talte.', en: 'Right! You pointed and counted.' }, L),
        key: { type: 'count' }
      };
    }
  });

  step({
    id: 't04', grade: 0, name: { da: 'Tal der giver 5', sv: 'Tal som blir 5', no: 'Tall som blir 5', en: 'Make 5' },
    pick: function (U, L, E) {
      var t = U.pick(E ? [3, 4, 5] : [3, 4, 5, 5, 5]), a = U.int(1, t - 1), b = t - a;
      var vals = [a, b];
      var extra = E ? 1 : U.int(2, 3);
      while (vals.length < 2 + extra) vals.push(U.int(1, Math.min(4, t - 1)));
      return { t: t, a: a, b: b, v: sortN(vals) };
    },
    key: function (p) { return p.t + ':' + p.v.join(''); },
    make: function (p, L, U) {
      var take = tx({ da: 'Tag {a}.', sv: 'Ta {a}.', no: 'Ta {a}.', en: 'Take {a}.' }, L, p);
      var need = tx({ da: 'Så mangler du {b}.', sv: 'Då fattas {b}.', no: 'Da mangler du {b}.', en: 'Then you need {b} more.' }, L, p);
      return {
        ui: 'build',
        prompt: tx(COMMON.make, L, p),
        say: tx({ da: 'Lav {t}. Tag kugler, der giver {t} tilsammen.', sv: 'Bygg {t}. Ta kulor som blir {t} tillsammans.', no: 'Lag {t}. Ta kuler som blir {t} til sammen.', en: 'Make {t}. Pick orbs that add up to {t}.' }, L, p),
        visual: { type: 'dots', n: p.t },
        build: { target: p.t, op: 'sum', tiles: tiles(U.shuffle(p.v)) },
        // slice 13: the wild one's turn as in t39 ("Jeg tager 2. Så mangler jeg 3." "2 og 3 er 5.")
        how: [
          Wl(H(U, L, take + ' ' + need, { type: 'dots', n: p.a }, take + ' ' + need), tx(WILD.take, L, p), { lead: p.a }),
          Wl(H(U, L, p.a + ' + ' + p.b + ' = ' + p.t, { type: 'orbs', vals: [p.a, p.b] }, is(L, p.t)), tx(WILD.pair, L, p))
        ],
        praise: tx({ da: 'Ja! Det passer præcis.', sv: 'Rätt! Det blev exakt.', no: 'Riktig! Det ble akkurat.', en: 'Right! That is exactly it.' }, L),
        key: { type: 'eq', q: '▢ = ' + p.t }
      };
    }
  });

  step({
    id: 't05', grade: 1, name: { da: '10\'er-venner', sv: 'Tiokamrater', no: 'Tiervenner', en: 'Pairs that make 10' },
    pick: function (U, L, E) { return { n: U.int(E ? 5 : 1, 9), e: U.int(-1, 4) }; },
    key: function (p) { return p.n + (p.e >= 0 ? EMO[p.e] : ''); },
    make: function (p, L, U) {
      var m = 10 - p.n, dots = { type: 'dots', n: p.n, frame: 10 };
      if (p.e >= 0) dots.emoji = EMO[p.e];
      return {
        ui: 'choice',
        prompt: tx({ da: 'Hvor mange mangler til 10?', sv: 'Hur många fattas till 10?', no: 'Hvor mange mangler til 10?', en: 'How many more make 10?' }, L),
        say: tx({ da: 'Der er {n}. Hvor mange mangler til 10?', sv: 'Det är {n}. Hur många fattas till 10?', no: 'Det er {n}. Hvor mange mangler til 10?', en: 'There are {n}. How many more make 10?' }, L, p),
        visual: dots,
        choice: U.numChoice(m, [m + 1, m - 1, p.n !== m ? p.n : m + 2], L, 3, { min: 0, max: 10 }),
        how: [
          Wl(H(U, L, tx({ da: 'Tæl de tomme felter.', sv: 'Räkna de tomma rutorna.', no: 'Tell de tomme rutene.', en: 'Count the empty boxes.' }, L), dots), tx(WILD.empty, L)),
          Wl(H(U, L, p.n + ' + ' + m + ' = 10', filled(dots, m), is(L, m)), tx(WILD.venner, L, { n: p.n, m: m }))
        ],
        praise: tx(VENNER_PRAISE, L),
        key: { type: 'eq', q: p.n + ' + ▢ = 10' }
      };
    }
  });

  /* ---------------- grade 1 ---------------- */
  var START = { da: 'Start ved {a}.', sv: 'Börja på {a}.', no: 'Start på {a}.', en: 'Start at {a}.' };
  step({
    id: 't06', grade: 1, name: { da: 'Plus til 10', sv: 'Plus till 10', no: 'Pluss til 10', en: 'Adding within 10' },
    pick: function (U, L, E) {
      if (E) { var e = U.int(2, 7), f; do { f = U.int(1, Math.min(3, 10 - e)); } while (f === e); return { a: e, b: f }; }
      var a = U.int(1, 8), b;
      do { b = U.int(1, 10 - a); } while (b === a);
      return { a: a, b: b };   // two alike has no biggest number to start from (the line judge); the doubles are t42
    },
    key: function (p) { return p.a + '+' + p.b; },
    make: function (p, L, U) {
      var s = p.a + p.b, bg = Math.max(p.a, p.b), sm = Math.min(p.a, p.b), q = p.a + ' + ' + p.b + ' = ▢', v = { a: bg, sm: sm };
      var st = tx({ da: 'Start ved det største tal, {a}.', sv: 'Börja på det största talet, {a}.', no: 'Start på det største tallet, {a}.', en: 'Start on the bigger number, {a}.' }, L, v);
      var on = tx({ da: 'Tæl {sm} frem.', sv: 'Räkna {sm} steg fram.', no: 'Tell {sm} fram.', en: 'Count on {sm}.' }, L, v);
      return eqChoice(U, L, q, s, [s + 1, s - 1, s + 2], [
        Wl(H(U, L, st + ' ' + on, { type: 'line', min: 0, max: 10, at: bg, hop: { from: bg, by: sm } }, st + ' ' + on),
          tx(WILD.on, L, { a: bg, b: sm }), { count: range(bg + 1, s) }),
        Wl(H(U, L, bg + ' + ' + sm + ' = ' + s, big(bg + ' + ' + sm + ' = ' + s), is(L, s)), fact(U, L, p.a + ' + ' + p.b + ' = ' + s))
      ], tx({ da: 'Ja! Du talte frem fra det største tal.', sv: 'Rätt! Du räknade fram från det största talet.', no: 'Riktig! Du talte fram fra det største tallet.', en: 'Right! You counted on from the bigger number.' }, L), { min: 1 });
    }
  });

  step({
    id: 't07', grade: 1, name: { da: 'Minus til 10', sv: 'Minus till 10', no: 'Minus til 10', en: 'Taking away within 10' },
    pick: function (U, L, E) { var a = U.int(3, E ? 7 : 10); return { a: a, b: U.int(1, E ? Math.min(3, a - 1) : a - 1) }; },
    key: function (p) { return p.a + '-' + p.b; },
    make: function (p, L, U) {
      var d = p.a - p.b, q = p.a + ' ' + MINUS + ' ' + p.b + ' = ▢';
      var st = tx(START, L, p), back = tx({ da: 'Gå {b} tilbage.', sv: 'Gå {b} steg bakåt.', no: 'Gå {b} tilbake.', en: 'Count back {b}.' }, L, p);
      return eqChoice(U, L, q, d, [p.a + p.b, d + 1, d - 1], [
        Wl(H(U, L, st + ' ' + back, { type: 'line', min: 0, max: 10, at: p.a, hop: { from: p.a, by: -p.b } }, st + ' ' + back),
          tx(WILD.back, L, p), { count: range(p.a - 1, d) }),
        Wl(H(U, L, p.a + ' ' + MINUS + ' ' + p.b + ' = ' + d, big(p.a + ' ' + MINUS + ' ' + p.b + ' = ' + d), is(L, d)), fact(U, L, p.a + ' − ' + p.b + ' = ' + d))
      ], tx({ da: 'Ja!', sv: 'Rätt!', no: 'Riktig!', en: 'Right!' }, L));
    }
  });

  step({
    id: 't08', grade: 1, name: { da: 'Lav 10 med mange kugler', sv: 'Bygg 10 av många', no: 'Lag 10 av mange', en: 'Make 10 from many' },
    pick: function (U, L, E) {
      var parts = [], left = 10;
      while (left > 0) { var x = Math.min(left, U.int(1, 4)); parts.push(x); left -= x; }
      if (parts.length < 3 || parts.length > (E ? 4 : 5)) return null;
      var vals = parts.slice(), extra = E ? 1 : U.int(1, 2);
      for (var i = 0; i < extra; i++) vals.push(U.int(1, 4));
      return { parts: parts, v: sortN(vals) };
    },
    key: function (p) { return p.v.join(''); },
    make: function (p, L, U) {
      var run = [], acc = p.parts[0], sums = [acc];
      for (var i = 1; i < p.parts.length; i++) { run.push(acc + ' + ' + p.parts[i] + ' = ' + (acc + p.parts[i])); acc += p.parts[i]; sums.push(acc); }
      // slice 13: the help says the sums it shows, one counting clip each ("4. 7. 9. Til sidst har du 10.")
      var sumsSaid = sums.slice(0, -1).map(function (x) { return x + '.'; }).join(' ');
      var sum = p.parts.join(' + ') + ' = 10';
      return {
        ui: 'build',
        prompt: tx(COMMON.make, L, { t: 10 }),
        say: tx({ da: 'Lav 10 med tre eller flere kugler.', sv: 'Bygg 10 med tre eller fler kulor.', no: 'Lag 10 med tre eller flere kuler.', en: 'Make 10 with three or more orbs.' }, L),
        visual: { type: 'dots', n: 10, frame: 10 },
        // order 'tray': on its turn the wild one takes the orbs left to right as they lie (src/think.js)
        build: { target: 10, op: 'sum', tiles: tiles(U.shuffle(p.v)), order: 'tray' },
        how: [
          // on its turn no "4 + 3 + 2 + 1": it takes the orbs as they lie, so that sum would not be what it does (Codex review)
          Wl(H(U, L, tx({ da: 'Én kugle ad gangen.', sv: 'Lägg i en kula i taget. Se vad det blir.', no: 'Legg i én kule om gangen. Se hva det blir.', en: 'Add one orb at a time. See what it makes.' }, L), big(p.parts.join(' + '))), tx(WILD.one, L), { vis: null }),
          Wl(H(U, L, run.join(', '), big(sum), sumsSaid + ' ' + tx({ da: 'Til sidst har du 10.', sv: 'Till sist har du 10.', no: 'Til slutt har du 10.', en: 'In the end you have 10.' }, L)), tx(WILD.ten, L))
        ],
        praise: tx({ da: 'Ja! Det passer præcis.', sv: 'Rätt! Det blev exakt.', no: 'Riktig! Det ble akkurat.', en: 'Right! That is exactly it.' }, L),
        key: { type: 'eq', q: '▢ = 10' }
      };
    }
  });

  step({
    id: 't09', grade: 1, name: { da: 'Over 10: lav 10 først', sv: 'Över 10: gör 10 först', no: 'Over 10: lag 10 først', en: 'Past 10: make 10 first' },
    pick: function (U, L, E) {
      var a = E ? U.int(8, 9) : U.int(6, 9), t = U.int(11, Math.min(E ? 14 : 18, a + 9)), m = t - a, c = 10 - a, r = t - 10;
      if (m <= c) return null;
      var vals = [c, r], tries = 0;
      while (vals.length < 5 && tries++ < 40) {
        var x = U.int(1, 9);
        if (x !== m) vals.push(x);
      }
      return { a: a, t: t, v: sortN(vals) };
    },
    key: function (p) { return p.a + '+?=' + p.t + ':' + p.v.join(''); },
    make: function (p, L, U) {
      var m = p.t - p.a, c = 10 - p.a, r = p.t - 10, q = p.a + ' + ▢ = ' + p.t, v = { a: p.a, t: p.t, m: m, c: c, r: r };
      var sum = tx({ da: 'Læg dem sammen.', sv: 'Lägg ihop dem.', no: 'Legg dem sammen.', en: 'Add them up.' }, L);
      return {
        ui: 'build',
        prompt: tx(COMMON.missing, L),
        say: tx({ da: '{a} plus hvad giver {t}? Byg det med kuglerne.', sv: '{a} plus vad blir {t}? Bygg det med kulorna.', no: '{a} pluss hva blir {t}? Bygg det med kulene.', en: '{a} plus what makes {t}? Build it with the orbs.' }, L, v),
        visual: big(q),
        build: { target: m, op: 'sum', tiles: tiles(U.shuffle(p.v)), confirm: true },
        how: [
          Wl(H(U, L, tx({ da: '{a} mangler {c} for at nå 10.', sv: '{a} behöver {c} för att bli 10.', no: '{a} trenger {c} for å bli 10.', en: '{a} needs {c} to make 10.' }, L, v), { type: 'dots', n: p.a, frame: 10 }),
            null, { lead: c, take: 1 }),   // its own line has no "du": kept; the 2 goes in right after it
          Wl(H(U, L, tx({ da: 'Fra 10 til {t} er der {r}.', sv: 'Från 10 till {t} är det {r}.', no: 'Fra 10 til {t} er det {r}.', en: 'From 10 to {t} is {r} more.' }, L, v), { type: 'line', min: 0, max: 20, at: p.t, hop: { from: 10, by: r } }),
            null, { take: 1 }),   // and the 1 after this one (slice 13: it counted to 3 before it said this)
          Wl(H(U, L, c + ' + ' + r + ' = ' + m + '. ' + p.a + ' + ' + m + ' = ' + p.t + '.', big(p.a + ' + ' + c + ' + ' + r + ' = ' + p.t), sum + ' ' + is(L, m)),
            tx(WILD.sum, L) + ' ' + tx(WILD.pair, L, { a: c, b: r, t: m }))
        ],
        praise: tx({ da: 'Ja! Du fandt det, der mangler.', sv: 'Rätt! Du hittade det som fattas.', no: 'Riktig! Du fant det som mangler.', en: 'Right! You found what was missing.' }, L),
        smartPraise: tx({ da: 'Flot! Du lavede 10 først.', sv: 'Super! Du gjorde 10 först.', no: 'Super! Du lagde 10 først.', en: 'Super! You made ten first.' }, L),
        key: { type: 'eq', q: q, smart: { id: 'make10', type: 'prefix', v: c } }
      };
    }
  });

  step({
    id: 't10', grade: 1, name: { da: 'Minus til 20', sv: 'Minus till 20', no: 'Minus til 20', en: 'Taking away within 20' },
    pick: function (U, L, E) {
      var a = U.int(11, E ? 14 : 18), u = a - 10, b = U.int(u + 1, E ? Math.min(9, u + 3) : 9);
      return { a: a, b: b };
    },
    key: function (p) { return p.a + '-' + p.b; },
    make: function (p, L, U) {
      var d = p.a - p.b, u = p.a - 10, rest = p.b - u, q = p.a + ' ' + MINUS + ' ' + p.b + ' = ▢', v = { a: p.a, u: u, rest: rest, d: d };
      var first = tx({ da: 'Gå først {u} ned til 10.', sv: 'Gå först {u} steg ner till 10.', no: 'Gå først {u} ned til 10.', en: 'First go {u} down to 10.' }, L, v);
      var then = tx({ da: 'Gå så {rest} længere ned.', sv: 'Gå sedan {rest} steg till.', no: 'Gå så {rest} til ned.', en: 'Then go {rest} more down.' }, L, v);
      return eqChoice(U, L, q, d, [d + 1, d - 1, d + 2], [
        Wl(H(U, L, first.replace(/\.$/, ': ') + p.a + ' − ' + u + ' = 10.', { type: 'line', min: 0, max: 20, at: p.a, hop: { from: p.a, by: -u } }, first),
          tx(WILD.down, L, v), { text: p.a + ' − ' + u + ' = 10' }),
        Wl(H(U, L, then.replace(/\.$/, ': ') + '10 − ' + rest + ' = ' + d + '.', { type: 'line', min: 0, max: 20, at: d, hop: { from: 10, by: -rest } }, then + ' ' + is(L, d)),
          tx(WILD.more, L, v) + ' ' + fact(U, L, p.a + ' − ' + p.b + ' = ' + d))
      ], tx({ da: 'Ja! Først ned til 10, så resten.', sv: 'Rätt! Ner till 10 först, sedan resten.', no: 'Riktig! Ned til 10 først, så resten.', en: 'Right! Down to 10 first, then the rest.' }, L), { min: 0 });
    }
  });

  step({
    // slice 11: the pluspar (doubles) have steps of their own (t40, t42); t11 keeps only the near doubles, both orders
    id: 't11', grade: 1, name: { da: 'Næsten pluspar', sv: 'Nästan dubbelt', no: 'Nesten dobbelt', en: 'Near doubles' },
    pick: function (U, L, E) {
      var x = U.int(2, (E ? 5 : 10) - 1);
      return U.chance(0.5) ? { a: x, b: x + 1 } : { a: x + 1, b: x };
    },
    key: function (p) { return p.a + '+' + p.b; },
    make: function (p, L, U) {
      var s = p.a + p.b, q = p.a + ' + ' + p.b + ' = ▢', x = Math.min(p.a, p.b), dd = 2 * x;
      // a save from before slice 11 can hold a t11 comeback that is a pluspar (4 + 4): it gets the pluspar help
      if (p.a === p.b) return eqChoice(U, L, q, s, [s + 1, s - 1, s + 2, s - 2], rowsHow(U, L, p.a), tx(PLUSPAR_PRAISE, L), { min: 0, max: 20 });
      // the pluspar first ("6 plus 6 er 12."), then one more
      var dbl = x + ' + ' + x + ' = ' + dd;
      var more = tx({ da: 'Og så én mere.', sv: 'Och sedan en till.', no: 'Og så én til.', en: 'And then one more.' }, L);
      return eqChoice(U, L, q, s, [s + 1, s - 1, s + 2, s - 2], [
        // slice 13: the pluspar as two rows of dots in the help; the wild one's turn keeps the sum in big type.
        // Step 2 is the same dots and one more at the end of the second row, ringed (Steve's mark on t11); both pictures
        // are x + 1 places wide, so the dots of step 1 stay where they were
        Wl(H(U, L, dbl, { type: 'dots', n: dd, rows: [x, x], w: x + 1, add: x }, U.sp(dbl, L) + '.'), null, { vis: big(dbl) }),
        // the sum is written in the rows' order, x then x + 1 ("4 + 5 = 9" beside rows of 4 and 5; Codex review)
        Wl(H(U, L, x + ' + ' + (x + 1) + ' = ' + s, { type: 'dots', n: dd + 1, rows: [x, x + 1], w: x + 1, add: x + 1, more: 1 }, more + ' ' + is(L, s)), more + ' ' + fact(U, L, q.replace('▢', s)))
      ], tx({ da: 'Ja! Et pluspar og så én mere.', en: 'Right! A double and one more.' }, L), { min: 0, max: 20 });
    }
  });

  /* ---------------- grade 1, slice 15: use what you know ----------------
     t50 Næsten det samme (slice-15.md point 1): a sum worked out from a fact he knows by heart, in the ways EMU names.
     Three forms, numbers to 20:
       more  one more than a 10'er-ven: 7 + 4 from 7 + 3 = 10 (answer 11)
       less  one less than a 10'er-ven: 7 + 2 from 7 + 3 = 10 (answer 9)
       move  move one: 7 + 5 is the same as 6 + 6 (two numbers 2 apart; never a 10'er-ven such as 6 + 4)
     Never a sum t11 asks (two numbers 1 apart) and never 10 + n. Easy half: the known fact is written small above the
     sum (numbers only, not spoken); full range: the sum alone. Three number cards. The help shows the fact in a
     ten-frame and then one more or one gone; move one has its own three pictures that keep the total (the two rows as
     asked, one berry moved from the long row to the short one, the two equal rows). Praise is one short word. */
  var T50_FORMS = ['more', 'less', 'move'];
  function t50Fact(p) {
    var s = p.a + p.b;
    return p.f === 'move' ? (s / 2) + ' + ' + (s / 2) + ' = ' + s : p.a + ' + ' + (10 - p.a) + ' = 10';
  }
  step({
    id: 't50', grade: 1, name: { da: 'Næsten det samme', en: 'Nearly the same' },
    pick: function (U, L, E) {
      var f = U.pick(T50_FORMS), a, b, x;
      if (f === 'more') { a = U.int(2, 9); b = 11 - a; }
      else if (f === 'less') { a = U.int(1, 8); b = 9 - a; }
      else { x = U.pick([1, 2, 3, 5, 6, 7, 9]); if (U.chance(0.5)) { a = x + 2; b = x; } else { a = x; b = x + 2; } }
      // t11's near doubles (5 + 6, 4 + 5) and 10 + n are left out
      if (Math.abs(a - b) === 1 || a === 10 || b === 10) return null;
      return { f: f, a: a, b: b, e: E ? 1 : 0 };
    },
    key: function (p) { return p.f + ':' + p.a + '+' + p.b + (p.e ? ':e' : ''); },
    // with or without the fact written above, the same sum is the same question
    same: function (p) { return 'near:' + p.a + '+' + p.b; },
    make: function (p, L, U) {
      var s = p.a + p.b, q = p.a + ' + ' + p.b + ' = ▢', kf = t50Fact(p), done = p.a + ' + ' + p.b + ' = ' + s, how;
      if (p.f === 'move') {
        var h = s / 2, w = Math.max(p.a, p.b), longRow = p.a > p.b ? 0 : 1;
        var moveOne = tx({ da: 'Flyt én over.', en: 'Move one over.' }, L);
        var same = tx({ da: 'Nu er de lige lange.', en: 'Now they are the same length.' }, L);
        how = [
          // the two rows as asked; the one to move is ringed at the end of the long row
          Wl(H(U, L, p.a + ' + ' + p.b, { type: 'dots', n: s, rows: [p.a, p.b], w: w, ring: longRow }, moveOne), tx({ da: 'Jeg flytter én over.', en: 'I move one over.' }, L)),
          // one berry moved from the long row to the short one, ringed where it landed
          Wl(H(U, L, h + ' + ' + h, { type: 'dots', n: s, rows: [h, h], w: w, ring: 1 - longRow }, same), null),
          Wl(H(U, L, kf, { type: 'dots', n: s, rows: [h, h], w: w, add: h }, fact(U, L, kf)), fact(U, L, kf) + ' ' + fact(U, L, done))
        ];
      } else {
        var more = p.f === 'more', m = 10 - p.a;
        var said = more ? tx({ da: 'Én mere er 11.', en: 'One more is 11.' }, L) : tx({ da: 'Én mindre er 9.', en: 'One less is 9.' }, L);
        var changed = more ? { type: 'dots', n: 11, frame: 10, add: p.b, more: 1 } : { type: 'dots', n: 9, frame: 10, add: p.b };
        how = [
          // the 10'er-ven in a ten-frame: a in the first colour, the rest to 10 in the second. On its turn the wild one
          // says it knows it by heart first (council unit 1-3: a first-person line)
          Wl(H(U, L, kf, { type: 'dots', n: 10, frame: 10, add: m }, fact(U, L, kf)), tx(WILD.heart, L) + ' ' + fact(U, L, kf)),
          // one more beside it (ringed, in the second frame), or one gone (its place empty): "10 + 1 = 11". A key step, so
          // a later watch of the wild one still says how (council round 2: Codex)
          Wl(H(U, L, more ? '10 + 1 = 11' : '10 ' + MINUS + ' 1 = 9', changed, said), null, { key: true }),
          // the sum asked, over the same picture: a step of its own, so the wild one's turn also shows the picture above
          // (its last step picks the answer and draws no picture; council unit 1-3)
          Wl(H(U, L, done, changed, fact(U, L, done)), null)
        ];
      }
      var t = eqChoice(U, L, q, s, p.f === 'more' ? [10, 12, 9, 13] : p.f === 'less' ? [10, 8, 11, 7] : [s - 1, s + 1, s - 2, s + 2], how, praise1(U, L), { min: 0, max: 20 });
      // the easy half: the fact he knows, written small above the sum (not spoken). Move one shows the pluspar without
      // its sum ("6 + 6"), so the answer is not on screen (Steve, 2026-12-04, slice 15 answer 3)
      if (p.e) t.visual.above = p.f === 'move' ? (s / 2) + ' + ' + (s / 2) : kf;
      t.key = { type: 'near', q: q, f: p.f, kf: kf, e: p.e };
      return t;
    }
  });

  /* ---------------- grade 1, slice 11: 10'er-venner, pluspar and the ten ----------------
     The class 1 teacher's first wish (plans/2026-12-01-teacher-letter-class-1.md): 10'er-venner and pluspar known by
     heart, then what happens from 9 to 10 ("veksle"). The two steps without a picture (t41, t42) carry `heart`: the
     brain draws their pair from his by-heart record (two new pairs at a time) and keeps the record per pair. */
  var PLUSPAR_PRAISE = { da: 'Ja! Det er et pluspar.', en: 'Right! That is a double.' };
  // two: the second row in the second colour, for the help step that says "2 + 2 = 4" (slice 13)
  function rowsVis(a, two) { var v = { type: 'dots', n: 2 * a, cols: a }; if (two) v.add = a; return v; }
  // heart: the step without a picture (t42): on its turn the wild one knows it by heart and draws no rows
  function rowsHow(U, L, a, heart) {
    var rows = tx({ da: 'To lige lange rækker med {a} i hver.', sv: 'Två lika långa rader med {a} i varje.', no: 'To like lange rader med {a} i hver.', en: 'Two equal rows with {a} in each.' }, L, { a: a });
    var done = a + ' + ' + a + ' = ' + 2 * a, first = H(U, L, rows, rowsVis(a), rows);
    if (heart) Wl(first, tx(WILD.heart, L), { vis: null, text: null });
    return [first, Wl(H(U, L, done, rowsVis(a, true), is(L, 2 * a)), fact(U, L, done))];
  }
  // a ten and some ones in words: "En tier og 4 enere er 14." (one ener: "En tier og 1 ener er 11.")
  function tenOnes(L, n) {
    var o = n - 10;
    return tx(o === 1 ? { da: 'En tier og 1 ener er {n}.', en: 'One ten and 1 one is {n}.' } : { da: 'En tier og {o} enere er {n}.', en: 'One ten and {o} ones is {n}.' }, L, { o: o, n: n });
  }
  var VEKSL = { da: 'Veksl 10 enere til en tier.', en: 'Swap 10 ones for one ten.' };
  var TIER_PRAISE = { da: 'Ja! 10 enere er en tier.', en: 'Right! Ten ones are one ten.' };
  // the teaching picture: ten ones in a ten-frame become one ten bar; the tens digit lights as the bar forms
  function tensVis(n, o) { var v = { type: 'tens', t: Math.floor(n / 10), o: n % 10 }; if (o && o.swap) v.swap = true; if (o && o.num) v.num = true; if (o && o.more) v.more = true; return v; }
  // slice 13: after 9 or 19, one more makes ten ones, and they become a ten (Steve's mark on t43: the line about
  // swapping ten ones did not match the number row on screen)
  var ONE_MORE = { da: 'Én mere giver 10 enere.', en: 'One more makes 10 ones.' };
  var VEKSL_DEM = { da: 'Så veksler du dem til en tier.', en: 'Then you swap them for one ten.' };

  step({
    id: 't39', grade: 1, name: { da: 'Del et tal', en: 'Split a number' },
    pick: function (U, L, E) {
      var t = U.int(6, E ? 7 : 9), pairs = [];
      for (var a = 1; a < t - a; a++) pairs.push([a, t - a]);
      var two = U.sample(pairs, 2), vals = two[0].concat(two[1]), rest = [];
      for (var x = 1; x < t; x++) if (vals.indexOf(x) < 0) rest.push(x);
      vals.push(U.pick(rest));
      var first = two[0];
      return { t: t, a: first[0], b: first[1], v: sortN(vals) };
    },
    key: function (p) { return p.t + ':' + p.v.join(''); },
    make: function (p, L, U) {
      var take = tx({ da: 'Tag {a}.', sv: 'Ta {a}.', no: 'Ta {a}.', en: 'Take {a}.' }, L, p);
      var need = tx({ da: 'Så mangler du {b}.', sv: 'Då fattas {b}.', no: 'Da mangler du {b}.', en: 'Then you need {b} more.' }, L, p);
      return {
        ui: 'build',
        prompt: tx(COMMON.make, L, p),
        say: tx({ da: 'Lav {t} med to kugler.', en: 'Make {t} with two orbs.' }, L, p),
        visual: { type: 'dots', n: p.t },
        // exactly two orbs (build.pick); more than one pair is right
        build: { target: p.t, op: 'sum', pick: 2, sol: [p.a, p.b], tiles: tiles(U.shuffle(p.v)) },
        how: [
          Wl(H(U, L, take + ' ' + need, { type: 'dots', n: p.a }, take + ' ' + need), tx(WILD.take, L, p), { lead: p.a }),
          Wl(H(U, L, p.a + ' + ' + p.b + ' = ' + p.t, { type: 'orbs', vals: [p.a, p.b] }, is(L, p.t)), tx(WILD.pair, L, p))
        ],
        praise: tx({ da: 'Ja! Det passer præcis.', sv: 'Rätt! Det blev exakt.', no: 'Riktig! Det ble akkurat.', en: 'Right! That is exactly it.' }, L),
        key: { type: 'eq', q: '▢ = ' + p.t }
      };
    }
  });

  // pluspar with two equal rows of dots: 1 + 1 to 5 + 5 at first, then to 10 + 10
  step({
    id: 't40', grade: 1, name: { da: 'Pluspar med prikker', en: 'Doubles with dots' },
    pick: function (U, L, E) { return { a: U.int(1, E ? 5 : 10) }; },
    same: function (p) { return 'pp' + p.a; },
    key: function (p) { return p.a + '+' + p.a; },
    make: function (p, L, U) {
      var s = 2 * p.a, e = p.a + ' + ' + p.a, q = e + ' = ▢';
      // class 1 counts to 20: a wrong card never shows more (task book check 2)
      var ch = U.numChoice(s, [s + 1, s - 1, p.a, s + 2], L, 3, { min: 0, max: 20 });
      return { ui: 'choice', prompt: tx(COMMON.whatIs, L, { e: e }), say: sayQ(q, L, U), visual: rowsVis(p.a), choice: ch,
        how: rowsHow(U, L, p.a), praise: tx(PLUSPAR_PRAISE, L), key: { type: 'eq', q: q, dots: true } };
    }
  });

  // 10'er-venner without the frame, both ways (7 + ▢ = 10 and 10 = 3 + ▢), all eleven pairs (0 to 10)
  var VENNER_ORDER = [5, 4, 6, 3, 7, 2, 8, 1, 9, 0, 10];
  function vennerParams(U, n) { return { n: n, f: U.chance(0.5) ? 'a' : 'b' }; }
  step({
    id: 't41', grade: 1, name: { da: '10\'er-venner uden ramme', en: 'Pairs that make 10, no frame' },
    heart: { set: 'tv', pairs: VENNER_ORDER, pick: vennerParams, of: function (p) { return p.n; } },
    pick: function (U, L, E) { return vennerParams(U, U.pick(E ? VENNER_ORDER.slice(0, 5) : VENNER_ORDER)); },
    same: function (p) { return 'tv' + p.n; },
    key: function (p) { return p.f + p.n; },
    make: function (p, L, U) {
      var m = 10 - p.n, q = p.f === 'a' ? p.n + ' + ▢ = 10' : '10 = ' + p.n + ' + ▢';
      var say = p.f === 'a' ? sayQ(q, L, U) : tx({ da: '10 er {n} plus hvad?', en: '10 is {n} plus what?' }, L, p);
      var dots = { type: 'dots', n: p.n, frame: 10 };
      return eqChoice(U, L, q, m, [m + 1, m - 1, p.n !== m ? p.n : m + 2], [
        Wl(H(U, L, tx({ da: 'Tæl de tomme felter.', sv: 'Räkna de tomma rutorna.', no: 'Tell de tomme rutene.', en: 'Count the empty boxes.' }, L), dots), tx(WILD.heart, L), { vis: null, text: null }),
        Wl(H(U, L, p.n + ' + ' + m + ' = 10', filled(dots, m), is(L, m)), tx(WILD.venner, L, { n: p.n, m: m }))
      ], tx(VENNER_PRAISE, L), { min: 0, max: 10, prompt: COMMON.missing, say: say });
    }
  });

  // pluspar without a picture: 1 + 1 to 10 + 10
  var PLUSPAR_ORDER = [1, 2, 3, 4, 5, 10, 6, 7, 8, 9];
  function plusparParams(U, a) { return { a: a }; }
  step({
    id: 't42', grade: 1, name: { da: 'Pluspar uden prikker', en: 'Doubles, no dots' },
    heart: { set: 'pp', pairs: PLUSPAR_ORDER, pick: plusparParams, of: function (p) { return p.a; } },
    pick: function (U, L, E) { return { a: U.int(1, E ? 5 : 10) }; },
    same: function (p) { return 'pp' + p.a; },
    key: function (p) { return p.a + '+' + p.a; },
    make: function (p, L, U) {
      var s = 2 * p.a, q = p.a + ' + ' + p.a + ' = ▢';
      return eqChoice(U, L, q, s, [s + 1, s - 1, p.a, s + 2], rowsHow(U, L, p.a, true), tx(PLUSPAR_PRAISE, L), { min: 0, max: 20 });
    }
  });

  // Veksl til en tier: count a ten bar and some ones (11 to 19), make 11 to 19 from a 10-orb and 1-orbs, and what comes
  // after 9 and after 19. Three kinds of task in one step, as lightStep has two.
  step({
    id: 't43', grade: 1, name: { da: 'Veksl til en tier', en: 'Swap for a ten' },
    pick: function (U, L, E) {
      var r = U.r(), n = U.int(11, E ? 14 : 19);
      if (r < 0.2) return { m: 'after', n: U.pick([9, 19]) };
      return { m: r < 0.6 ? 'count' : 'make', n: n };
    },
    same: function (p) { return p.m === 'after' ? 'after' + p.n : 'ten' + p.n; },
    key: function (p) { return p.m + p.n; },
    make: function (p, L, U) {
      var veksl = tx(VEKSL, L);
      if (p.m === 'after') {
        var nx = p.n + 1, items = [];
        for (var i = p.n - 3; i <= p.n; i++) items.push(String(i));
        items.push('?');
        var after = tx({ da: 'Efter {a} kommer {b}.', en: 'After {a} comes {b}.' }, L, { a: p.n, b: nx });
        var ask = tx({ da: 'Hvilket tal kommer nu?', sv: 'Vilket tal kommer sedan?', no: 'Hvilket tall kommer nå?', en: 'Which number comes next?' }, L);
        return {
          ui: 'choice', prompt: ask, say: ask, visual: { type: 'seq', items: items },
          choice: U.numChoice(nx, [nx + 1, p.n], L, 3, { min: 0 }),
          how: [Wl(H(U, L, tx(ONE_MORE, L) + ' ' + tx(VEKSL_DEM, L), tensVis(nx, { swap: true, num: true, more: true }), tx(ONE_MORE, L) + ' ' + tx(VEKSL_DEM, L)), tx(ONE_MORE, L) + ' ' + tx(WILD.vekslDem, L)), H(U, L, after, big(nx), after)],
          praise: tx(TIER_PRAISE, L), key: { type: 'seqnum' }
        };
      }
      var o = p.n - 10, words = tenOnes(L, p.n);
      if (p.m === 'count') {
        var hm = tx({ da: 'Hvor mange er der?', sv: 'Hur många är det?', no: 'Hvor mange er det?', en: 'How many are there?' }, L);
        return {
          ui: 'choice', prompt: tx({ da: 'Hvor mange?', sv: 'Hur många?', no: 'Hvor mange?', en: 'How many?' }, L), say: hm,
          visual: tensVis(p.n),
          choice: U.numChoice(p.n, [o, p.n + 1, p.n - 1], L, 3, { min: 1 }),
          how: [Wl(H(U, L, veksl, tensVis(p.n, { swap: true, num: true }), veksl), tx(WILD.veksl, L)), H(U, L, words, big(p.n + ' = 10 + ' + o), words)],
          praise: tx(TIER_PRAISE, L), key: { type: 'tens' }
        };
      }
      var vals = [10];
      for (var k = 0; k <= o; k++) vals.push(1);   // as many ones as he needs and one more
      return {
        ui: 'build', prompt: tx(COMMON.make, L, { t: p.n }),
        say: tx({ da: 'Lav {n} med en tier og enere.', en: 'Make {n} with a ten and ones.' }, L, p),
        visual: big(p.n),
        build: { target: p.n, op: 'sum', tiles: tiles(U.shuffle(vals)) },
        how: [Wl(H(U, L, tx({ da: 'Tag tieren først.', en: 'Take the ten first.' }, L), tensVis(p.n, { swap: true, num: true })), tx(WILD.tenFirst, L)), H(U, L, words, big('10 + ' + o + ' = ' + p.n), words)],
        praise: tx(COMMON.tensOnes, L), key: { type: 'eq', q: '▢ = ' + p.n }
      };
    }
  });

  // 10 plus et tal: 10 + 4 = ▢, and hear a number and pick how it is written (fjorten: 14, not 41 or 4). In the second
  // kind the numeral is never on the screen: only the speaker that says it again.
  step({
    id: 't44', grade: 1, name: { da: '10 plus et tal', en: '10 plus a number' },
    pick: function (U, L, E) { var o = U.int(1, E ? 5 : 9); return { m: U.chance(0.5) ? 'eq' : 'hear', o: o }; },
    same: function (p) { return 'ten' + (10 + p.o); },
    key: function (p) { return p.m + p.o; },
    make: function (p, L, U) {
      var n = 10 + p.o, words = tenOnes(L, n);
      var ten = H(U, L, words, tensVis(n, { swap: true, num: true }), words);
      if (p.m === 'eq') {
        var q = '10 + ' + p.o + ' = ▢';
        return eqChoice(U, L, q, n, [p.o * 10 + 1, p.o, n + 1, n - 1], [ten, Wl(H(U, L, q.replace('▢', n), big(q.replace('▢', n)), is(L, n)), fact(U, L, q.replace('▢', n)))],
          tx(COMMON.tensOnes, L), { min: 1 });
      }
      // the wrong choices: the digits swapped (41 for 14) and the ones digit alone (4); for 11, 1 and 10
      var wr = p.o === 1 ? [1, 10] : [p.o * 10 + 1, p.o];
      var find = tx({ da: 'Find tallet {n}.', en: 'Find the number {n}.' }, L, { n: n });
      return {
        ui: 'choice', prompt: tx({ da: 'Find tallet', en: 'Find the number' }, L), say: find,
        visual: { type: 'hear', n: n, say: find },
        choice: U.choice({ label: String(n) }, wr.map(function (x) { return { label: String(x) }; }), 3),
        how: [ten, Wl(H(U, L, n + ' = 10 + ' + p.o, big(n), is(L, n)), tx(p.o === 1 ? { da: '11 er en tier og 1 ener.', en: '11 is one ten and 1 one.' } : { da: '{n} er en tier og {o} enere.', en: '{n} is one ten and {o} ones.' }, L, { n: n, o: p.o }))],
        praise: tx(COMMON.tensOnes, L), key: { type: 'hearnum' }
      };
    }
  });

  /* ---------------- grade 1, slice 14: number sense to 20 ----------------
     The class 1 teacher's letter (slice-14.md): the number line, even and odd, two equal piles, number rows, amounts to
     20. Praise is one short word on every step (praise0). */

  // Tallinjen: tap the line where the number is. A line from 0 to 20 with only 0, 10 and 20 written (easy half: 0 to 10,
  // with 0, 5 and 10 written). The number to place is never one that is written. The help hops from the nearest written
  // number to the spot and counts, with the sentences t06 and t07 already have ("Start ved 10. Tæl 3 frem."); a tie
  // counts on, not back.
  function lineMarks(max) { return max === 10 ? [0, 5, 10] : [0, 10, 20]; }
  function nearestMark(n, marks) {
    var best = marks[0];
    marks.forEach(function (m) { if (Math.abs(n - m) < Math.abs(n - best) || (Math.abs(n - m) === Math.abs(n - best) && m < best)) best = m; });
    return best;
  }
  step({
    id: 't47', grade: 1, name: { da: 'Tallinjen', en: 'The number line' },
    pick: function (U, L, E) {
      var max = E ? 10 : 20, marks = lineMarks(max), n = U.int(1, max - 1);
      return marks.indexOf(n) >= 0 ? null : { n: n, max: max };
    },
    key: function (p) { return p.max + ':' + p.n; },
    make: function (p, L, U) {
      var marks = lineMarks(p.max), from = nearestMark(p.n, marks), by = p.n - from, b = Math.abs(by);
      var lineV = function (o) { var v = { type: 'line', min: 0, max: p.max, marks: marks }; Object.keys(o).forEach(function (k) { v[k] = o[k]; }); return v; };
      var find = tx({ da: 'Find tallet {n}.', en: 'Find the number {n}.' }, L, p);
      var st = tx(START, L, { a: from });
      var go = by > 0 ? tx({ da: 'Tæl {b} frem.', sv: 'Räkna {b} steg fram.', no: 'Tell {b} fram.', en: 'Count on {b}.' }, L, { b: b })
        : tx({ da: 'Gå {b} tilbage.', sv: 'Gå {b} steg bakåt.', no: 'Gå {b} tilbake.', en: 'Count back {b}.' }, L, { b: b });
      return {
        ui: 'place',
        prompt: tx({ da: 'Find tallet', en: 'Find the number' }, L),
        say: find,
        visual: null,
        place: { min: 0, max: p.max, n: p.n, marks: marks },
        how: [
          Wl(H(U, L, st + ' ' + go, lineV({ hop: { from: from, by: by } }), st + ' ' + go), tx(by > 0 ? WILD.on : WILD.back, L, { a: from, b: b })),
          Wl(H(U, L, is(L, p.n), lineV({ at: p.n }), is(L, p.n)), null)
        ],
        praise: praise1(U, L),
        key: { type: 'place' }
      };
    }
  });

  // slice 14, t45 Talrækker til 20 (slice-14.md point 1): what comes next, what comes before, what is in between, and
  // counting in twos, from 0 to 20 (easy half: to 10). A small class 1 l06: every row shows four numbers and one gap
  // (long enough that only one rule fits), every number shown, asked and offered lies in 0 to 20. The numbers are
  // spoken one short sentence each ("5. 6. 7. 8."), so the number clips 1 to 20 are reused ("0." is new: unit 7 records
  // it). The help marks the number the count goes from and says the move in the words t06 and t07 have ("Tæl 1 frem.",
  // "Gå 1 tilbage.") or t16's "Tæl i 2-spring.", then shows the whole row with the answer marked and says it; the wild
  // one says the move in the first person and ends on the whole fact ("8 plus 1 er 9.").
  var T45_FORMS = ['next', 'before', 'between', 'twos'];
  step({
    id: 't45', grade: 1, name: { da: 'Talrækker til 20', en: 'Number rows to 20' },
    pick: function (U, L, E) {
      // twos count on from an even number (0, 2, 4 ...), as the school's 2-spring does
      var max = E ? 10 : 20, f = U.pick(T45_FORMS), k = f === 'twos' ? 2 : 1, s0 = k === 2 ? 2 * U.int(0, (max - 8) / 2) : U.int(0, max - 4);
      var g = f === 'next' ? 4 : f === 'before' ? 0 : f === 'between' ? U.int(1, 3) : U.pick([4, 4, 1, 2, 3]);
      return { f: f, s: s0, g: g, m: max };
    },
    key: function (p) { return p.f + ':' + p.s + ':' + p.g; },
    // "what comes next" from 6 or 16 is t43's "after 9" and "after 19" (the same row, prompt and answer): the same
    // question to the child, so the no-repeat guard sees them as one. Every other row keeps the default signature, so
    // a twos row that is also a t17 question collides with it as it should (council round 2)
    same: function (p) { return p.f === 'next' && (p.s === 6 || p.s === 16) ? 'after' + (p.s + 3) : undefined; },
    make: function (p, L, U) {
      var k = p.f === 'twos' ? 2 : 1, items = [], i;
      for (i = 0; i < 5; i++) items.push(p.s + i * k);
      var ans = items[p.g], shown = items.map(function (x, j) { return j === p.g ? '?' : String(x); });
      var ask = tx(p.g === 4 ? { da: 'Hvilket tal kommer nu?', sv: 'Vilket tal kommer sedan?', no: 'Hvilket tall kommer nå?', en: 'Which number comes next?' }
        : { da: 'Hvilket tal mangler?', sv: 'Vilket tal fattas?', no: 'Hvilket tall mangler?', en: 'Which number is missing?' }, L);
      var nums = items.filter(function (x, j) { return j !== p.g; }).map(function (x) { return x + '.'; }).join(' ');
      // the move: from the number before the gap (the number after it when the gap is first)
      var from = p.g > 0 ? items[p.g - 1] : items[1];
      var move = p.f === 'twos' ? tx({ da: 'Tæl i 2-spring.', sv: 'Räkna i 2-hopp.', no: 'Tell i 2-hopp.', en: 'Count in twos.' }, L)
        : p.g > 0 ? tx({ da: 'Tæl 1 frem.', sv: 'Räkna 1 steg fram.', no: 'Tell 1 fram.', en: 'Count on 1.' }, L)
        : tx({ da: 'Gå 1 tilbage.', sv: 'Gå 1 steg bakåt.', no: 'Gå 1 tilbake.', en: 'Count back 1.' }, L);
      // on its own turn the wild one says the move in the first person (council round 1)
      var myMove = p.f === 'twos' ? tx({ da: 'Jeg tæller i 2-spring.', sv: 'Jag räknar i 2-hopp.', no: 'Jeg teller i 2-hopp.', en: 'I count in twos.' }, L)
        : p.g > 0 ? tx({ da: 'Jeg tæller 1 frem.', sv: 'Jag räknar 1 steg fram.', no: 'Jeg teller 1 fram.', en: 'I count on 1.' }, L)
        : tx({ da: 'Jeg går 1 tilbage.', sv: 'Jag går 1 steg bakåt.', no: 'Jeg går 1 tilbake.', en: 'I count back 1.' }, L);
      var sum = p.g > 0 ? from + ' + ' + k + ' = ' + ans : from + ' − ' + k + ' = ' + ans;
      var filled = items.map(String), fromAt = p.g > 0 ? p.g - 1 : 1;
      // the wrong cards are never a number the row shows (no answer by elimination) and stay in 0 to 10 or 20 (council
      // round 1): counting in ones, the numbers just outside the row; in twos, an odd near-miss and an unseen even number
      var top = p.m === 10 ? 10 : 20, seen = items.filter(function (x, j) { return j !== p.g; });
      var okC = function (x) { return x >= 0 && x <= top && x !== ans && seen.indexOf(x) < 0; };
      // the wrong cards: the nearest wrong number is always one of them (the answer +1 for "next", -1 for "before",
      // the unseen even number nearest the answer for twos); the second comes from the other side of the answer one
      // time in three, so the answer is the middle card about a third of the time (council rounds 2 and 3). "Between"
      // has no outside neighbour: its two come from the sides picked evenly
      var lo = items[0], hi = items[4], lows, highs, cands, near = null, other = U.chance(1 / 3);
      var first = function (a, b) { return a.length ? a[0] : b[0]; };
      if (k === 1) {
        lows = [lo - 1, lo - 2, lo - 3].filter(okC); highs = [hi + 1, hi + 2, hi + 3].filter(okC);
        if (p.g === 4 && highs.length) cands = [highs[0], other ? first(lows, highs.slice(1)) : first(highs.slice(1), lows)];
        else if (p.g === 0 && lows.length) cands = [lows[0], other ? first(highs, lows.slice(1)) : first(lows.slice(1), highs)];
        else { var side = U.pick(['lo', 'hi', 'mix']); cands = side === 'lo' ? lows.slice(0, 2) : side === 'hi' ? highs.slice(0, 2) : lows.slice(0, 1).concat(highs.slice(0, 1)); }
      } else {
        lows = [ans - 1, lo - 2, ans - 3, lo - 4].filter(okC); highs = [ans + 1, hi + 2, ans + 3, hi + 4].filter(okC);
        var oddLo = lows.filter(function (x) { return x % 2; }), oddHi = highs.filter(function (x) { return x % 2; });
        var evLo = lows.filter(function (x) { return !(x % 2); }), evHi = highs.filter(function (x) { return !(x % 2); });
        // always the unseen even number nearest the answer (two odd cards would give the even answer away), and an odd
        // near-miss on the same side, or on the other side one time in three
        // a real true/false: with no even number above, evUp must be false (not 0), or the side roll below is lost
        // and a row like 2 4 ? 8 10 always gets 0 and 7 (Codex review of 452feef1)
        var evUp = evHi.length > 0 && (!evLo.length || evHi[0] - ans < ans - evLo[0] || (evHi[0] - ans === ans - evLo[0] && U.chance(0.5)));
        near = evUp ? evHi[0] : evLo[0];
        var odd = (evUp !== other) ? first(oddHi, oddLo) : first(oddLo, oddHi);
        cands = [near, odd];
      }
      cands = cands.filter(function (x, i) { return x != null && cands.indexOf(x) === i; });
      // a side with too few numbers (a row at 0 or at the top) is filled from the other
      lows.concat(highs).forEach(function (x) { if (cands.length < 2 && cands.indexOf(x) < 0) cands.push(x); });
      return {
        ui: 'choice', prompt: ask, say: ask + ' ' + nums,
        visual: { type: 'seq', items: shown },
        // okC above already leaves out the numbers shown, so `not` cannot fire today: it guards a later change to the
        // card picker (numChoice's own fill-in numbers)
        choice: U.numChoice(ans, cands, L, 3, { min: 0, max: top, not: seen }),
        how: [
          // the help marks the number the count goes from and hops from it to the gap (council round 1)
          Wl(H(U, L, move, k === 2 ? { type: 'seq', items: shown, from: fromAt, hop: p.g, hops: true } : { type: 'seq', items: shown, from: fromAt, hop: p.g }, move), myMove),
          Wl(H(U, L, is(L, ans), { type: 'seq', items: filled, ans: p.g }, is(L, ans)), fact(U, L, sum))
        ],
        praise: praise1(U, L),
        key: { type: 'seqnum' }
      };
    }
  });

  // slice 14, t46 Mængder til 20 (slice-14.md point 2): t36 ("Find det samme tal") from 11 to 20 (easy half: 11 to
  // 15), drawn in two ten-frames (frame: 10): a full frame and some ones (20: two full frames). Two forms: the frames
  // as the picture and three number cards; the number spoken and shown and three frame pictures as cards. No tally
  // strokes. The wrong cards are near numbers inside the half (easy: 11 to 15), from both sides, below or above about
  // equally often. The help starts at the full frame ("Start ved 10.", the ones in the second colour; the wild one says
  // "Nu har jeg 10.") and ends on "10 + 4 = 14" written in symbols over the same frames, said "10 plus 4 er 14."; every
  // line already has a clip. t36 and its check stay as they are.
  step({
    id: 't46', grade: 1, name: { da: 'Mængder til 20', en: 'Amounts to 20' },
    pick: function (U, L, E) {
      // the wrong cards stay inside the half's own numbers (easy: 11 to 15; council round 1)
      var top = E ? 15 : 20, n = U.int(11, top), f = U.pick(['pic', 'hear']);
      // both wrong cards below, both above, or one each, picked evenly, so the answer is not the middle-valued card
      // half the time (council round 2, as t45); a side with too few numbers is filled from the other
      var inR = function (k) { return k >= 11 && k <= top; };
      var lows = [n - 1, n - 2, n - 3].filter(inR), highs = [n + 1, n + 2, n + 3].filter(inR), side = U.pick(['lo', 'hi', 'mix']);
      var w = side === 'lo' ? lows.slice(0, 2) : side === 'hi' ? highs.slice(0, 2) : lows.slice(0, 1).concat(highs.slice(0, 1));
      lows.concat(highs).forEach(function (k) { if (w.length < 2 && w.indexOf(k) < 0) w.push(k); });
      return { n: n, f: f, w: w };
    },
    key: function (p) { return p.f + p.n + ':' + p.w.join(','); },
    same: function (p) { return 'amt20:' + p.f + p.n; },
    make: function (p, L, U) {
      var ask = tx({ da: 'Find det samme tal', sv: 'Hitta samma tal', no: 'Finn det samme tallet', en: 'Find the same number' }, L);
      var frames = function (k, o) { var v = { type: 'dots', n: k, frame: 10 }; if (o) v.add = k - 10; return v; };
      function opt(k) { return p.f === 'pic' ? { label: String(k) } : { visual: frames(k) }; }
      var start = tx({ da: 'Start ved 10.', sv: 'Börja på 10.', no: 'Start på 10.', en: 'Start at 10.' }, L);
      // the last help step: the sum written in symbols ("10 + 4 = 14"), said in words, over the two-colour frames
      var sumText = '10 + ' + (p.n - 10) + ' = ' + p.n, sum = fact(U, L, sumText);
      return {
        ui: 'choice', prompt: ask, say: ask + '.' + (p.f === 'hear' ? ' ' + p.n + '.' : ''),
        visual: p.f === 'pic' ? frames(p.n) : big(p.n),
        choice: U.choice(opt(p.n), p.w.map(opt), 3),
        // on its own turn the wild one says "Nu har jeg 10." at the full frame (council round 1)
        how: [Wl(H(U, L, start, frames(p.n, true), start), tx(WILD.ten, L)), H(U, L, sumText, frames(p.n, true), sum)],
        praise: praise1(U, L),
        key: { type: 'samenum20' }
      };
    }
  });

  // slice 14, t48 Lige og ulige (slice-14.md point 4): berries in pairs in a ten-frame (two frames above 10), filled
  // column by column so each pair stands together and an odd number has one berry without a partner. First with the
  // picture, then the number alone (spoken and shown): the brain decides with `fade` (the picture stays until two
  // first-try rights at t48 among his last five there, and a miss brings it back). Two picture cards, always in the same
  // places: all in pairs (lige), one left over (ulige); each card has a speaker that says its word. 0 is left out.
  function pairsVis(n, frame) { var v = { type: 'dots', n: n, pairs: true, emoji: '🍓' }; if (frame) v.frame = 10; return v; }
  step({
    id: 't48', grade: 1, name: { da: 'Lige og ulige', en: 'Even and odd' },
    fade: 2,
    pick: function (U, L, E, ctx) { return { n: U.int(1, E ? 10 : 20), pic: ctx ? !!ctx.pic : U.chance(0.5) }; },
    // one id and one no-repeat signature for a number, with or without the picture (council round 1): the picture
    // can fade in the middle of a battle, and 8 berries then the numeral 8 are the same question
    key: function (p) { return String(p.n); },
    same: function (p) { return 'par' + p.n; },
    make: function (p, L, U) {
      var odd = p.n % 2, ask = tx({ da: 'Lige eller ulige?', en: 'Even or odd?' }, L);
      var EVEN = tx({ da: 'Lige', en: 'Even' }, L), ODD = tx({ da: 'Ulige', en: 'Odd' }, L);
      var plan = tx({ da: 'Sæt dem to og to.', en: 'Put them two by two.' }, L);
      var end = odd ? tx({ da: 'Én er alene. Det er ulige.', en: 'One is alone. It is odd.' }, L)
        : tx({ da: 'Ingen er alene. Det er lige.', en: 'None is alone. It is even.' }, L);
      return {
        ui: 'choice', prompt: ask,
        say: p.pic ? ask : p.n + '. ' + ask,
        visual: p.pic ? pairsVis(p.n, true) : big(p.n),
        choice: { options: [
          { visual: pairsVis(4), label: EVEN, say: EVEN + '.' },
          { visual: pairsVis(5), label: ODD, say: ODD + '.' }
        ], correct: odd, cols: 2 },
        how: [
          Wl(H(U, L, plan, pairsVis(p.n, true), plan), tx({ da: 'Jeg sætter dem to og to.', en: 'I put them two by two.' }, L)),
          Wl(H(U, L, odd ? ODD : EVEN, pairsVis(p.n, true), end), end)
        ],
        praise: praise1(U, L),
        key: { type: 'parity', n: p.n, pic: !!p.pic }
      };
    }
  });

  // To lige store bunker: share an even number of berries (4 to 20; easy half 4 to 10) onto two plates so both have the
  // same. The give task with a second plate (give.plates); t37 keeps its one plate. The answer is the two plate counts
  // [left, right]. The instruction is "Lav to lige store bunker." (council round 1: "Del lige ud" can be heard as "hand
  // them out"). The help first deals one berry to each side in turn (dots `deal`), then shows two equal rows
  // and ends on the pluspar in the words t40 already says ("6 plus 6 er 12.").
  step({
    id: 't49', grade: 1, name: { da: 'To lige store bunker', en: 'Two equal piles' },
    pick: function (U, L, E) { return { n: 2 * U.int(2, E ? 5 : 10) }; },
    key: function (p) { return String(p.n); },
    make: function (p, L, U) {
      var h = p.n / 2, ask = tx({ da: 'Lav to lige store bunker', sv: 'Gör två lika stora högar', no: 'Lag to like store hauger', en: 'Make two equal piles' }, L);
      var each = tx({ da: 'Læg én på hver tallerken ad gangen.', en: 'Put one on each plate at a time.' }, L);
      var done = h + ' + ' + h + ' = ' + p.n;
      return {
        ui: 'give', prompt: ask, say: ask + '.',
        visual: null,
        give: { n: p.n, emoji: '🍓', total: p.n, plates: 2 },
        how: [
          Wl(H(U, L, each, { type: 'dots', n: p.n, deal: true, emoji: '🍓' }, each), tx({ da: 'Jeg lægger én på hver ad gangen.', en: 'I put one on each at a time.' }, L)),
          Wl(H(U, L, done, rowsVis(h, true), fact(U, L, done)), fact(U, L, done))
        ],
        praise: praise1(U, L),
        key: { type: 'share' }
      };
    }
  });

  /* ---------------- grade 1, slice 15: corners and edges ----------------
     t51 Kanter og hjørner (slice-15.md point 2), on the shapes t38 draws plus a rectangle (sides 1.6 to 1), in the
     picture `figs` (one shape, or a row of them, with its corners or edges numbered 1, 2, 3 ...). Three forms:
       corners  "Hvor mange hjørner?" on one shape (any of the four), three number cards
       edges    "Hvor mange kanter?" on a triangle, square or rectangle (never the circle: whether it has 0 edges or one
                curved edge is taught both ways), three number cards
       find     "Find figuren med 4 hjørner." (0, 3 or 4): three shape cards with three different corner counts
     A circle has 0 corners. The help numbers the corners (or edges) and says the count; on a polygon its last step says
     the teacher's link, as many edges as corners ("4 hjørner og 4 kanter."). At most three help steps. t38 and its
     shape list stay as they are. Easy half: the shapes stand straight. */
  var CORNERS = { circle: 0, triangle: 3, square: 4, rect: 4 };
  var T51_FORMS = ['corners', 'edges', 'find'];
  // a shape for t51: squares turn a little (t38's rule), the rectangle less (it must stay inside its card), triangles
  // any way; nothing turns in the easy half
  function t51Fig(U, s, E) {
    var r = E ? 0 : s === 'triangle' ? U.int(0, 11) * 30 : s === 'square' ? U.pick([-20, -10, 0, 10, 20]) : s === 'rect' ? U.pick([-10, -5, 0, 5, 10]) : 0;
    return { s: s, r: r, c: U.int(0, 4) };
  }
  step({
    id: 't51', grade: 1, name: { da: 'Kanter og hjørner', en: 'Edges and corners' },
    pick: function (U, L, E) {
      var f = U.pick(T51_FORMS);
      if (f === 'find') {
        var n = U.pick([0, 3, 4]), four = U.pick(['square', 'rect']);
        return { f: f, n: n, items: U.shuffle(['circle', 'triangle', four]).map(function (s) { return t51Fig(U, s, E); }) };
      }
      return { f: f, it: t51Fig(U, U.pick(f === 'edges' ? ['triangle', 'square', 'rect'] : ['circle', 'triangle', 'square', 'rect']), E) };
    },
    key: function (p) {
      var k = function (it) { return it.s.charAt(0) + it.s.charAt(1) + it.r + it.c; };
      return p.f === 'find' ? 'find' + p.n + ':' + p.items.map(k).join('') : p.f + ':' + k(p.it);
    },
    // the same question whatever order the cards come in (council unit 1-3)
    same: function (p) { return p.f === 'find' ? 'fig' + p.n + ':' + p.items.map(function (it) { return it.s; }).sort().join(',') : 'fig' + p.f + ':' + p.it.s; },
    make: function (p, L, U) {
      var figs = function (items, o) { var v = { type: 'figs', items: items }; if (o) Object.keys(o).forEach(function (k) { v[k] = o[k]; }); return v; };
      var CO = { da: ['hjørne', 'hjørner'], en: ['corner', 'corners'] }, ED = { da: ['kant', 'kanter'], en: ['edge', 'edges'] };
      var word = function (W, n) { return n + ' ' + (W[L] || W.en)[n === 1 ? 0 : 1]; };
      var both = function (n) { return tx({ da: '{a} og {b}.', en: '{a} and {b}.' }, L, { a: word(CO, n), b: word(ED, n) }); };
      if (p.f === 'find') {
        var right = -1;
        p.items.forEach(function (it, i) { if (CORNERS[it.s] === p.n) right = i; });
        var ask = tx({ da: 'Find figuren med {n} hjørner', en: 'Find the shape with {n} corners' }, L, p);
        var count = tx({ da: 'Tæl hjørnerne.', en: 'Count the corners.' }, L);
        var has = tx({ da: 'Den har {w}.', en: 'It has {w}.' }, L, { w: word(CO, p.n) });
        var opts = p.items.map(function (it) { return { visual: figs([it]) }; });
        return {
          ui: 'choice', prompt: ask, say: ask + '.',
          // the number of corners asked, shown big (a child who cannot read sees it; and the wild one's turn has a place
          // to draw its numbered shapes, council unit 1-3)
          visual: big(p.n),
          choice: { options: opts, correct: right, cols: 3 },
          how: [
            Wl(H(U, L, count, figs(p.items, { num: 'corners' }), count), tx({ da: 'Jeg tæller hjørnerne.', en: 'I count the corners.' }, L)),
            Wl(H(U, L, word(CO, p.n), figs(p.items, { num: 'corners', mark: right }), has), null, { keep: true })
          ],
          praise: praise1(U, L),
          key: { type: 'findfig', n: p.n }
        };
      }
      var it = p.it, n = CORNERS[it.s], edges = p.f === 'edges';
      var askC = edges ? tx({ da: 'Hvor mange kanter?', en: 'How many edges?' }, L) : tx({ da: 'Hvor mange hjørner?', en: 'How many corners?' }, L);
      var how;
      if (it.s === 'circle') {
        var round = tx(SHAPE_T.circle.rule, L), none = tx({ da: 'Den har {w}.', en: 'It has {w}.' }, L, { w: word(CO, 0) });
        how = [Wl(H(U, L, round, figs([it]), round), null), Wl(H(U, L, word(CO, 0), figs([it]), none), null, { keep: true })];
      } else {
        var W = edges ? ED : CO, counted = seq(1, n) + '. ' + word(W, n) + '.';
        how = [
          Wl(H(U, L, word(W, n), figs([it], { num: edges ? 'edges' : 'corners' }), counted),
            (edges ? tx({ da: 'Jeg tæller kanterne.', en: 'I count the edges.' }, L) : tx({ da: 'Jeg tæller hjørnerne.', en: 'I count the corners.' }, L)) + ' ' + seq(1, n) + '.'),
          // the teacher's link: as many edges as corners
          Wl(H(U, L, word(CO, n) + ', ' + word(ED, n), figs([it], { num: 'both' }), both(n)), null, { keep: true })
        ];
      }
      return {
        ui: 'choice', prompt: askC, say: askC,
        visual: figs([it]),
        choice: U.numChoice(n, n === 0 ? [1, 3, 4] : n === 3 ? [4, 2, 5] : [3, 5, 6], L, 3, { min: 0, max: 8 }),
        how: how,
        praise: praise1(U, L),
        key: { type: 'corners', ask: p.f }
      };
    }
  });

  /* ---------------- grade 2 ---------------- */
  step({
    id: 't12', grade: 2, name: { da: 'Tiere og enere', sv: 'Tiotal och ental', no: 'Tiere og enere', en: 'Tens and ones' },
    pick: function (U, L, E) { return { t: U.int(1, E ? 3 : 5), o: U.int(1, 9) }; },
    key: function (p) { return String(p.t * 10 + p.o); },
    make: function (p, L, U) {
      var T = p.t * 10 + p.o, vals = [], i;
      for (i = 0; i <= p.t; i++) vals.push(10);
      // as many ones as the number needs and one more: no 5-orb, so it can always be made with tens and ones
      for (i = 0; i <= p.o; i++) vals.push(1);
      var plan = [];
      for (i = 0; i < p.t; i++) plan.push(10);
      for (i = 0; i < p.o; i++) plan.push(1);
      var TEN = { da: ['tier', 'tiere'], sv: ['tiotal', 'tiotal'], no: ['tier', 'tiere'], en: ['ten', 'tens'] }[L], ONE = { da: ['ener', 'enere'], sv: ['ental', 'ental'], no: ['ener', 'enere'], en: ['one', 'ones'] }[L];
      var v = { T: T, t: p.t, o: p.o, tt: p.t * 10, plan: plan.join(' + '), tw: TEN[p.t === 1 ? 0 : 1], ow: ONE[p.o === 1 ? 0 : 1] };
      return {
        ui: 'build',
        prompt: tx(COMMON.make, L, { t: T }),
        say: tx({ da: 'Lav tallet med tiere og enere.', sv: 'Bygg talet med tiotal och ental.', no: 'Lag tallet med tiere og enere.', en: 'Make the number with tens and ones.' }, L),
        visual: big(T),
        build: { target: T, op: 'sum', tiles: tiles(U.shuffle(vals)) },
        how: [
          H(U, L, tx({ da: '{T} har {t} {tw} og {o} {ow}.', sv: '{T} har {t} {tw} och {o} {ow}.', no: '{T} har {t} {tw} og {o} {ow}.', en: '{T} has {t} {tw} and {o} {ow}.' }, L, v), big(T + ' = ' + v.tt + ' + ' + p.o),
            tx({ da: 'Tag tierne først.', sv: 'Ta tiotalen först.', no: 'Ta tierne først.', en: 'Take the tens first.' }, L)),
          H(U, L, tx({ da: 'Med færrest kugler: {plan}.', sv: 'Färst kulor: {plan}.', no: 'Færrest kuler: {plan}.', en: 'Fewest orbs: {plan}.' }, L, v), big(T),
            tx({ da: 'Tag så enerne. Brug så få kugler som muligt.', sv: 'Ta sedan entalen. Använd så få kulor som möjligt.', no: 'Ta så enerne. Bruk så få kuler som mulig.', en: 'Then take the ones. Use as few orbs as you can.' }, L))
        ],
        praise: tx(COMMON.tensOnes, L),
        smartPraise: tx(COMMON.fewestOrbs, L),
        key: { type: 'eq', q: '▢ = ' + T, smart: { id: 'fewest', type: 'fewest' } }
      };
    }
  });

  step({
    id: 't13', grade: 2, name: { da: 'Plus enere eller tiere', sv: 'Plus ental eller tiotal', no: 'Pluss enere eller tiere', en: 'Add ones or tens' },
    pick: function (U, L, E) {
      var a = U.int(11, E ? 49 : 79), ao = a % 10;
      if (U.chance(0.5)) { if (ao > 8) return null; return { a: a, b: U.int(1, 9 - ao), k: 'o' }; }
      var maxT = Math.floor((99 - a) / 10);
      if (maxT < 1) return null;
      return { a: a, b: 10 * U.int(1, Math.min(E ? 3 : 5, maxT)), k: 't' };
    },
    key: function (p) { return p.a + '+' + p.b; },
    make: function (p, L, U) {
      var s = p.a + p.b, q = p.a + ' + ' + p.b + ' = ▢', ao = p.a % 10, at = p.a - ao;
      var v = { a: p.a, b: p.b, s: s, ao: ao, so: ao + p.b, at: at, st: at + p.b };
      var say = { say: tx(COMMON.add, L) };
      if (p.k === 'o') {
        return eqChoice(U, L, q, s, [s - 1, s + 1, p.a + 10 * p.b <= 99 ? p.a + 10 * p.b : s + 10], [
          H(U, L, tx({ da: 'Læg enerne sammen: {ao} + {b} = {so}.', sv: 'Lägg ihop entalen: {ao} + {b} = {so}.', no: 'Legg sammen enerne: {ao} + {b} = {so}.', en: 'Add the ones: {ao} + {b} = {so}.' }, L, v), big(ao + ' + ' + p.b + ' = ' + v.so),
            tx({ da: 'Læg enerne sammen.', sv: 'Lägg ihop entalen.', no: 'Legg sammen enerne.', en: 'Add the ones.' }, L)),
          H(U, L, tx({ da: 'Tierne er de samme: {s}.', sv: 'Tiotalen är desamma: {s}.', no: 'Tierne er de samme: {s}.', en: 'The tens stay the same: {s}.' }, L, v), big(q.replace('▢', s)),
            tx({ da: 'Tierne ændrer sig ikke.', sv: 'Tiotalen är desamma.', no: 'Tierne er de samme.', en: 'The tens stay the same.' }, L))
        ], tx({ da: 'Ja! Enere plus enere.', sv: 'Rätt! Ental med ental.', no: 'Riktig! Enere med enere.', en: 'Right! Ones with ones.' }, L), say);
      }
      return eqChoice(U, L, q, s, [p.a + p.b / 10, s + 10, s - 1, s + 1], [
        H(U, L, tx({ da: 'Læg tierne sammen: {at} + {b} = {st}.', sv: 'Lägg ihop tiotalen: {at} + {b} = {st}.', no: 'Legg sammen tierne: {at} + {b} = {st}.', en: 'Add the tens: {at} + {b} = {st}.' }, L, v), big(at + ' + ' + p.b + ' = ' + v.st),
          tx({ da: 'Læg tierne sammen.', sv: 'Lägg ihop tiotalen.', no: 'Legg sammen tierne.', en: 'Add the tens.' }, L)),
        ao === 0
          ? H(U, L, tx({ da: 'Der er ingen enere: {s}.', sv: 'Det finns inga ental: {s}.', no: 'Det er ingen enere: {s}.', en: 'There are no ones: {s}.' }, L, v), big(q.replace('▢', s)),
            tx({ da: 'Der er ingen enere.', sv: 'Det finns inga ental.', no: 'Det er ingen enere.', en: 'There are no ones.' }, L))
          : H(U, L, tx({ da: 'Enerne er de samme: {s}.', sv: 'Entalen är desamma: {s}.', no: 'Enerne er de samme: {s}.', en: 'The ones stay the same: {s}.' }, L, v), big(q.replace('▢', s)),
            tx({ da: 'Enerne ændrer sig ikke.', sv: 'Entalen är desamma.', no: 'Enerne er de samme.', en: 'The ones stay the same.' }, L))
      ], tx({ da: 'Ja! Tiere plus tiere.', sv: 'Rätt! Tiotal med tiotal.', no: 'Riktig! Tiere med tiere.', en: 'Right! Tens with tens.' }, L), say);
    }
  });

  // Plus within 100. Easy half: no carry (34 + 25). Hard half: carry, the second number at most 29 (47 + 26).
  step({
    id: 't14', grade: 2, name: { da: 'Plus til 100', sv: 'Plus till 100', no: 'Pluss til 100', en: 'Adding within 100' },
    pick: function (U, L, E) {
      var a = U.int(14, 69), b = U.int(12, Math.min(29, 99 - a)), carry = (a % 10) + (b % 10) >= 10;
      if (b % 10 === 0 || a % 10 === 0 || carry === !!E) return null;
      return { a: a, b: b };
    },
    key: function (p) { return p.a + '+' + p.b; },
    make: function (p, L, U) {
      var s = p.a + p.b, q = p.a + ' + ' + p.b + ' = ▢', ao = p.a % 10, bo = p.b % 10;
      var v = { at: p.a - ao, bt: p.b - bo, ao: ao, bo: bo, st: p.a - ao + p.b - bo, so: ao + bo, s: s };
      return eqChoice(U, L, q, s, [s - 10, s + 1, s - 1, s + 10], [
        H(U, L, tx({ da: 'Tiere først: {at} + {bt} = {st}.', sv: 'Tiotal först: {at} + {bt} = {st}.', no: 'Tiere først: {at} + {bt} = {st}.', en: 'Tens first: {at} + {bt} = {st}.' }, L, v), big(v.at + ' + ' + v.bt + ' = ' + v.st), tx(COMMON.tensFirst, L)),
        H(U, L, tx({ da: 'Så enerne: {ao} + {bo} = {so}.', sv: 'Sedan entalen: {ao} + {bo} = {so}.', no: 'Så enerne: {ao} + {bo} = {so}.', en: 'Then the ones: {ao} + {bo} = {so}.' }, L, v), big(ao + ' + ' + bo + ' = ' + v.so), tx(COMMON.onesThen, L)),
        H(U, L, v.st + ' + ' + v.so + ' = ' + s, big(q.replace('▢', s)), tx(COMMON.both, L))
      ], tx(COMMON.tensOnes, L), { say: tx(COMMON.add, L) });
    }
  });

  // Minus within 100. Easy half: no borrowing (68 − 25). Hard half: borrowing, the second number at most 29 (52 − 17).
  step({
    id: 't15', grade: 2, name: { da: 'Minus til 100', sv: 'Minus till 100', no: 'Minus til 100', en: 'Subtracting within 100' },
    pick: function (U, L, E) {
      var a = U.int(31, 99), b = U.int(11, Math.min(29, a - 10)), borrow = (b % 10) > (a % 10);
      if (b % 10 === 0 || (E && borrow)) return null;
      return { a: a, b: b };
    },
    key: function (p) { return p.a + '-' + p.b; },
    make: function (p, L, U) {
      var d = p.a - p.b, q = p.a + ' ' + MINUS + ' ' + p.b + ' = ▢', bo = p.b % 10, bt = p.b - bo, x = p.a - bt;
      var v = { a: p.a, bt: bt, bo: bo, x: x, d: d };
      return eqChoice(U, L, q, d, [d + 10, d - 10, d + 1, d - 1], [
        H(U, L, tx({ da: 'Træk tierne fra: {a} − {bt} = {x}.', sv: 'Ta bort tiotalen: {a} − {bt} = {x}.', no: 'Trekk fra tierne: {a} − {bt} = {x}.', en: 'Take away the tens: {a} − {bt} = {x}.' }, L, v), big(p.a + ' ' + MINUS + ' ' + bt + ' = ' + x), tx(COMMON.tensOff, L)),
        H(U, L, tx({ da: 'Træk så enerne fra: {x} − {bo} = {d}.', sv: 'Ta bort entalen: {x} − {bo} = {d}.', no: 'Trekk fra enerne: {x} − {bo} = {d}.', en: 'Take away the ones: {x} − {bo} = {d}.' }, L, v), big(x + ' ' + MINUS + ' ' + bo + ' = ' + d), tx(COMMON.onesOff, L))
      ], tx(COMMON.tensOnes, L), { say: tx(COMMON.sub, L) });
    }
  });

  step({
    id: 't16', grade: 2, name: { da: '2-, 5- og 10-tabellen', sv: '2:ans, 5:ans och 10:ans tabell', no: '2-, 5- og 10-gangen', en: '2, 5 and 10 times tables' },
    pick: function (U, L, E) {
      var k = U.pick([2, 5, 10]), fct = U.int(2, E ? 5 : 10), T = k * fct, vals = [k, fct], tries = 0;
      while (vals.length < 5 && tries++ < 40) { var x = U.int(1, 10); if (x !== T) vals.push(x); }
      return { k: k, f: fct, v: sortN(vals) };
    },
    key: function (p) { return (p.k * p.f) + ':' + p.v.join('.'); },
    make: function (p, L, U) {
      var T = p.k * p.f, skips = [];
      for (var i = 1; i <= p.f; i++) skips.push(p.k * i);
      var v = { T: T, k: p.k, f: p.f, s: skips.join(', ') };
      return {
        ui: 'build',
        prompt: tx({ da: 'Hvilke to tal giver {T}, når du ganger?', sv: 'Välj två tal som gånger varandra blir {T}', no: 'Velg to tall som ganget blir {T}', en: 'Pick two numbers that multiply to {T}' }, L, v),
        say: tx({ da: 'Find to kugler, der giver tallet, når du ganger dem.', sv: 'Välj två tal som blir talet när du tar dem gånger varandra.', no: 'Velg to tall som blir tallet når du ganger dem.', en: 'Pick two numbers that make the number when you multiply them.' }, L),
        visual: big(T),
        build: { target: T, op: 'product', tiles: tiles(U.shuffle(p.v)) },
        how: [
          H(U, L, tx({ da: 'Tæl i {k}-spring: {s}.', sv: 'Räkna med hopp om {k}: {s}.', no: 'Tell i hopp på {k}: {s}.', en: 'Count in {k}s: {s}.' }, L, v), { type: 'line', min: 0, max: Math.max(20, T), at: T, marks: skips },
            tx({ da: 'Tæl i {k}-spring.', sv: 'Räkna med hopp om {k}.', no: 'Tell i hopp på {k}.', en: 'Count in {k}s.' }, L, v)),
          H(U, L, tx({ da: '{f} spring på {k}: {f} × {k} = {T}.', sv: '{f} hopp om {k}: {f} × {k} = {T}.', no: '{f} hopp på {k}: {f} × {k} = {T}.', en: '{f} jumps of {k}: {f} × {k} = {T}.' }, L, v), big(p.f + ' ' + TIMES + ' ' + p.k + ' = ' + T),
            tx({ da: 'Tæl, hvor mange spring du tog.', sv: 'Räkna hur många hopp du tog.', no: 'Tell hvor mange hopp du tok.', en: 'Count how many jumps you made.' }, L))
        ],
        praise: tx({ da: 'Ja! Du talte i spring.', sv: 'Rätt! Du räknade med hopp.', no: 'Riktig! Du talte i hopp.', en: 'Right! You counted in jumps.' }, L),
        key: { type: 'eq', q: '▢ = ' + T }
      };
    }
  });

  step({
    id: 't17', grade: 2, name: { da: 'Tæl i spring', sv: 'Räkna med hopp', no: 'Tell med hopp', en: 'Skip counting' },
    pick: function (U, L, E) { var k = U.pick(E ? [2, 10] : [2, 5, 10]); return { k: k, s: k * U.int(0, E ? 3 : 6), n: U.int(5, 6) }; },
    key: function (p) { return p.k + ':' + p.s + ':' + p.n; },
    make: function (p, L, U) {
      var items = [], i;
      for (i = 0; i < p.n - 1; i++) items.push(String(p.s + i * p.k));
      var last = p.s + (p.n - 2) * p.k, ans = last + p.k;
      items.push('?');
      var v = { k: p.k, last: last, ans: ans };
      return {
        ui: 'choice',
        prompt: tx({ da: 'Hvilket tal kommer nu?', sv: 'Vilket tal kommer sedan?', no: 'Hvilket tall kommer nå?', en: 'Which number comes next?' }, L),
        say: tx({ da: 'Hvilket tal kommer nu?', sv: 'Vilket tal kommer sedan?', no: 'Hvilket tall kommer nå?', en: 'Which number comes next?' }, L),
        visual: { type: 'seq', items: items },
        choice: U.numChoice(ans, [last + 1, ans + p.k, ans + 1, ans - 1], L, 3),
        how: [
          H(U, L, tx({ da: 'Tallet bliver {k} større hver gang.', sv: 'Det blir {k} mer varje gång.', no: 'Det blir {k} mer hver gang.', en: 'It goes up by {k} each time.' }, L, v), { type: 'seq', items: items },
            tx({ da: 'Hvor stort er hoppet?', sv: 'Se hur mycket talet växer varje gång.', no: 'Se hvor mye tallet vokser hver gang.', en: 'See how much the number grows each time.' }, L)),
          H(U, L, last + ' + ' + p.k + ' = ' + ans, big(last + ' + ' + p.k + ' = ' + ans),
            tx({ da: 'Læg det samme til igen.', sv: 'Lägg till lika mycket en gång till.', no: 'Legg til like mye én gang til.', en: 'Add the same once more.' }, L))
        ],
        praise: tx({ da: 'Ja! Samme spring hver gang.', sv: 'Rätt! Samma hopp varje gång.', no: 'Riktig! Samme hopp hver gang.', en: 'Right! The same jump each time.' }, L),
        key: { type: 'seqnum' }
      };
    }
  });

  function clockLbl(h, m) { return h + ':' + (m < 10 ? '0' : '') + m; }
  function nextH(h) { return h % 12 + 1; }
  var SMALL = { da: 'Se så på den lille viser.', sv: 'Titta sedan på den korta visaren.', no: 'Se så på den korte viseren.', en: 'Then look at the short hand.' };
  step({
    id: 't18', grade: 1, name: { da: 'Hel og halv time', sv: 'Hel och halv timme', no: 'Hel og halv time', en: "O'clock and half past" },
    pick: function (U, L, E) { return { h: U.int(1, 12), m: E || U.chance(0.5) ? 0 : 30 }; },
    key: function (p) { return clockLbl(p.h, p.m); },
    make: function (p, L, U) {
      var lbl = clockLbl(p.h, p.m), v = { h: p.h, h1: nextH(p.h), lbl: lbl };
      var wr = p.m === 0 ? [clockLbl(p.h, 30), clockLbl(nextH(p.h), 0)] : [clockLbl(nextH(p.h), 30), clockLbl(p.h, 0)];
      // the clock is said in words: a small, fixed set ("Klokken er 3.", "Klokken er halv 4.")
      var said = p.m === 0 ? tx({ da: 'Klokken er {h}.', sv: 'Klockan är {h}.', no: 'Klokka er {h}.', en: "It is {h} o'clock." }, L, v)
        : tx({ da: 'Klokken er halv {h1}.', sv: 'Klockan är halv {h1}.', no: 'Klokka er halv {h1}.', en: 'It is half past {h}.' }, L, v);
      var how = p.m === 0 ? [
        H(U, L, tx({ da: 'Den store viser peger på 12. Så er klokken hel.', sv: 'Den långa visaren pekar på 12. Då är det hel timme.', no: 'Den lange viseren peker på 12. Da er det hel time.', en: "The long hand points to 12. That means o'clock." }, L), { type: 'clock', h: p.h, m: p.m }),
        H(U, L, tx({ da: 'Den lille viser peger på {h}. Klokken er {lbl}.', sv: 'Den korta visaren pekar på {h}. Klockan är {lbl}.', no: 'Den korte viseren peker på {h}. Klokka er {lbl}.', en: 'The short hand points to {h}. It is {lbl}.' }, L, v), big(lbl), tx(SMALL, L) + ' ' + said)
      ] : [
        H(U, L, tx({ da: 'Den store viser peger på 6. Så er klokken halv.', sv: 'Den långa visaren pekar på 6. Det är 30 minuter över.', no: 'Den lange viseren peker på 6. Det er 30 minutter over.', en: 'The long hand points to 6. That is 30 minutes past.' }, L, v), { type: 'clock', h: p.h, m: p.m },
          tx({ da: 'Den store viser peger på 6. Så er klokken halv.', sv: 'Den långa visaren pekar på 6. Det är en halvtimme.', no: 'Den lange viseren peker på 6. Det er en halvtime.', en: 'The long hand points to 6. That is half an hour.' }, L)),
        // slice 13: the voice says where the small hand is, so "halv 10" and the 9:30 on screen belong together
        H(U, L, tx({ da: 'Den lille viser står mellem {h} og {h1}. Klokken er {lbl}.', sv: 'Den korta visaren är mellan {h} och {h1}. Klockan är {lbl}.', no: 'Den korte viseren er mellom {h} og {h1}. Klokka er {lbl}.', en: 'The short hand is between {h} and {h1}. It is {lbl}.' }, L, v), big(lbl),
          tx({ da: 'Den lille viser står mellem {h} og {h1}.', en: 'The short hand is between {h} and {h1}.' }, L, v) + ' ' + said)
      ];
      return {
        ui: 'choice', prompt: tx(COMMON.time, L), say: tx(COMMON.time, L),
        visual: { type: 'clock', h: p.h, m: p.m },
        choice: U.choice({ label: lbl }, wr.map(function (x) { return { label: x }; }), 3),
        how: how,
        praise: tx({ da: 'Ja! Først den lille viser, så den store.', sv: 'Rätt! Först den korta visaren, sedan den långa.', no: 'Riktig! Først den korte viseren, så den lange.', en: 'Right! The short hand, then the long hand.' }, L),
        key: { type: 'clock' }
      };
    }
  });

  // Class 2 goes on with the clock: quarter past and quarter to. The digital answer stays on the cards (3:15, 3:45).
  step({
    id: 't35', grade: 2, name: { da: 'Kvart over og kvart i', sv: 'Kvart över och kvart i', no: 'Kvart over og kvart på', en: 'Quarter past and quarter to' },
    pick: function (U, L, E) { return { h: U.int(1, 12), m: E || U.chance(0.5) ? 15 : 45 }; },
    key: function (p) { return clockLbl(p.h, p.m); },
    make: function (p, L, U) {
      var lbl = clockLbl(p.h, p.m), v = { h: p.h, h1: nextH(p.h), lbl: lbl };
      var wr = p.m === 15 ? [clockLbl(p.h, 45), clockLbl(p.h, 30), clockLbl(nextH(p.h), 15)] : [clockLbl(p.h, 15), clockLbl(nextH(p.h), 45), clockLbl(p.h, 30)];
      var said = p.m === 15 ? tx({ da: 'Klokken er kvart over {h}.', sv: 'Klockan är kvart över {h}.', no: 'Klokka er kvart over {h}.', en: 'It is quarter past {h}.' }, L, v)
        : tx({ da: 'Klokken er kvart i {h1}.', sv: 'Klockan är kvart i {h1}.', no: 'Klokka er kvart på {h1}.', en: 'It is quarter to {h1}.' }, L, v);
      var how = p.m === 15 ? [
        H(U, L, tx({ da: 'Den store viser peger på 3. Så er klokken kvart over.', sv: 'Den långa visaren pekar på 3. Det är en kvart över.', no: 'Den lange viseren peker på 3. Det er et kvarter over.', en: 'The long hand points to 3. That is a quarter past.' }, L), { type: 'clock', h: p.h, m: p.m }),
        H(U, L, tx({ da: 'Den lille viser er lige efter {h}. Klokken er {lbl}.', sv: 'Den korta visaren är strax efter {h}. Klockan är {lbl}.', no: 'Den korte viseren er rett etter {h}. Klokka er {lbl}.', en: 'The short hand is just past {h}. It is {lbl}.' }, L, v), big(lbl), tx(SMALL, L) + ' ' + said)
      ] : [
        H(U, L, tx({ da: 'Den store viser peger på 9. Så er klokken kvart i.', sv: 'Den långa visaren pekar på 9. Det är en kvart i.', no: 'Den lange viseren peker på 9. Det er et kvarter på.', en: 'The long hand points to 9. That is a quarter to.' }, L), { type: 'clock', h: p.h, m: p.m }),
        H(U, L, tx({ da: 'Den lille viser er lige før {h1}. Klokken er {lbl}.', sv: 'Den korta visaren är strax före {h1}. Klockan är {lbl}.', no: 'Den korte viseren er rett før {h1}. Klokka er {lbl}.', en: 'The short hand is just before {h1}. It is {lbl}.' }, L, v), big(lbl), tx(SMALL, L) + ' ' + said)
      ];
      return {
        ui: 'choice', prompt: tx(COMMON.time, L), say: tx(COMMON.time, L),
        visual: { type: 'clock', h: p.h, m: p.m },
        choice: U.choice({ label: lbl }, wr.slice(0, 2).map(function (x) { return { label: x }; }), 3),
        how: how,
        praise: tx({ da: 'Ja! Først den lille viser, så den store.', sv: 'Rätt! Först den korta visaren, sedan den långa.', no: 'Riktig! Først den korte viseren, så den lange.', en: 'Right! The short hand, then the long hand.' }, L),
        key: { type: 'clock' }
      };
    }
  });

  var COINS = { da: [1, 2, 5, 10, 20], sv: [1, 2, 5, 10], no: [1, 5, 10, 20], en: [1, 2, 5, 10, 20] };
  function greedy(A, coins) {
    var out = [], left = A, cs = coins.slice().sort(function (a, b) { return b - a; });
    cs.forEach(function (c) { while (left >= c) { out.push(c); left -= c; } });
    return out;
  }
  // Class 1 learns money together with adding (Steve, 2026-11-15): pay a small amount with 1, 2, 5 and 10 kroner coins.
  // He cannot read yet, so the voice says the amount ("Betal 7 kroner."), one recorded sentence per amount from 3 to 20.
  var COINS1 = [1, 2, 5, 10];
  step({
    id: 't34', grade: 1, name: { da: 'Mønter til 20 kroner', sv: 'Mynt till 20 kronor', no: 'Mynter til 20 kroner', en: 'Coins up to 20 kroner' },
    pick: function (U, L, E) {
      var A = U.int(E ? 3 : 6, E ? 10 : 20), g = greedy(A, COINS1);
      if (g.length < 2 || g.length > (E ? 3 : 4)) return null;
      var purse = g.slice(), small = COINS1.filter(function (c) { return c < Math.max.apply(null, g); });
      if (!small.length) small = [1];
      var add = U.int(2, 3);
      for (var i = 0; i < add; i++) purse.push(U.pick(small));
      return { A: A, v: sortN(purse) };
    },
    key: function (p) { return p.A + 'kr:' + p.v.join('.'); },
    make: function (p, L, U) {
      var plan = greedy(p.A, COINS1), v = { A: p.A, plan: plan.join(' + ') };
      var exact = tx({ da: 'Det skal passe præcis.', sv: 'Det ska bli exakt.', no: 'Det skal bli akkurat.', en: 'It must be exact.' }, L);
      return {
        ui: 'build',
        prompt: tx({ da: 'Betal {A} kr.', sv: 'Betala {A} kr', no: 'Betal {A} kr', en: 'Pay {A} kr' }, L, v),
        say: tx({ da: 'Betal {A} kroner.', sv: 'Betala {A} kronor.', no: 'Betal {A} kroner.', en: 'Pay {A} kroner.' }, L, v) + ' ' + exact,
        visual: big(p.A + KR(L)),
        build: { target: p.A, op: 'sum', tiles: tiles(U.shuffle(p.v)), unit: 'kr' },
        how: [
          Wl(H(U, L, tx({ da: 'Start med den største mønt, der passer.', sv: 'Börja med det största myntet som passar.', no: 'Start med den største mynten som passer.', en: 'Start with the biggest coin that fits.' }, L), big(plan[0] + KR(L))), tx(WILD.coin, L)),
          Wl(H(U, L, tx({ da: 'Tag så de næste: {plan} = {A} kr.', sv: 'Sedan nästa: {plan} = {A} kr.', no: 'Så de neste: {plan} = {A} kr.', en: 'Then the next ones: {plan} = {A} kr.' }, L, v), big(plan.join(' + ')),
            tx({ da: 'Tag så flere mønter, til det passer.', sv: 'Ta sedan nästa mynt tills det stämmer.', no: 'Ta så de neste myntene til det stemmer.', en: 'Then take the next coins until it fits.' }, L)), tx(WILD.fits, L, v))
        ],
        praise: tx({ da: 'Ja! Det passer præcis.', sv: 'Rätt! Det blev exakt.', no: 'Riktig! Det ble akkurat.', en: 'Right! That is exactly it.' }, L),
        smartPraise: tx({ da: 'Flot! Du brugte så få mønter som muligt.', sv: 'Super! Du använde färst mynt.', no: 'Super! Du brukte færrest mynter.', en: 'Super! You used the fewest coins.' }, L),
        key: { type: 'eq', q: '▢ = ' + p.A, smart: { id: 'fewest', type: 'fewest' }, allowSingle: true }
      };
    }
  });

  step({
    id: 't19', grade: 2, name: { da: 'Betal med mønter', sv: 'Betala med mynt', no: 'Betal med mynter', en: 'Pay with coins' },
    pick: function (U, L, E) {
      var coins = COINS[L] || COINS.da, A = U.int(6, E ? 25 : 48), g = greedy(A, coins);
      if (g.length < 2 || g.length > 5) return null;
      var purse = g.slice();
      // add smaller coins that could also pay part of it, so the fewest-coins choice is a real choice
      var small = coins.filter(function (c) { return c < Math.max.apply(null, g); });
      var add = U.int(2, 4);
      for (var i = 0; i < add && small.length; i++) purse.push(U.pick(small));
      if (purse.length > 9) return null;
      return { A: A, v: sortN(purse) };
    },
    key: function (p) { return p.A + 'kr:' + p.v.join('.'); },
    make: function (p, L, U) {
      var coins = COINS[L] || COINS.da;
      if (p.v.some(function (c) { return coins.indexOf(c) < 0; })) return null;
      var plan = greedy(p.A, coins), v = { A: p.A, plan: plan.join(' + ') };
      return {
        ui: 'build',
        prompt: tx({ da: 'Betal {A} kr.', sv: 'Betala {A} kr', no: 'Betal {A} kr', en: 'Pay {A} kr' }, L, v),
        say: tx({ da: 'Betal med mønterne. Det skal passe præcis.', sv: 'Betala med mynten. Det ska bli exakt.', no: 'Betal med myntene. Det skal bli akkurat.', en: 'Pay with the coins. It must be exact.' }, L),
        visual: big(p.A + KR(L)),
        build: { target: p.A, op: 'sum', tiles: tiles(U.shuffle(p.v)), unit: 'kr' },
        how: [
          H(U, L, tx({ da: 'Start med den største mønt, der passer.', sv: 'Börja med det största myntet som passar.', no: 'Start med den største mynten som passer.', en: 'Start with the biggest coin that fits.' }, L), big(plan[0] + KR(L))),
          H(U, L, tx({ da: 'Tag så de næste: {plan} = {A} kr.', sv: 'Sedan nästa: {plan} = {A} kr.', no: 'Så de neste: {plan} = {A} kr.', en: 'Then the next ones: {plan} = {A} kr.' }, L, v), big(plan.join(' + ')),
            tx({ da: 'Tag så flere mønter, til det passer.', sv: 'Ta sedan nästa mynt tills det stämmer.', no: 'Ta så de neste myntene til det stemmer.', en: 'Then take the next coins until it fits.' }, L))
        ],
        praise: tx({ da: 'Ja! Det passer præcis.', sv: 'Rätt! Det blev exakt.', no: 'Riktig! Det ble akkurat.', en: 'Right! That is exactly it.' }, L),
        smartPraise: tx({ da: 'Flot! Du brugte så få mønter som muligt.', sv: 'Super! Du använde färst mynt.', no: 'Super! Du brukte færrest mynter.', en: 'Super! You used the fewest coins.' }, L),
        key: { type: 'eq', q: '▢ = ' + p.A, smart: { id: 'fewest', type: 'fewest' }, allowSingle: true }
      };
    }
  });

  /* ---------------- grade 3 (and the 6 to 9 tables in grade 4) ---------------- */
  // slice 13 (Steve's marks on t20 and t21): a times table drawn as equal groups, one row of k for each group, so
  // 2 × 3 is two rows of three, never a row of 5 and 1. add: the last groups, put to the first five, in the second colour
  function groups(n, k, add, span) { var v = { type: 'dots', n: n, groups: k }; if (add) v.add = add; if (span) v.span = span; return v; }
  // turned: the sum on the screen is the other way round, and the help says so first ("3 × 7 = 7 × 3.")
  function tableHow(U, L, fct, k, turned) {
    var p = fct * k, turn = turned ? k + ' × ' + fct + ' = ' + fct + ' × ' + k + '. ' : '', v = { f: fct, k: k, p: p, p5: 5 * k, r: fct - 5, pr: (fct - 5) * k };
    if (fct <= 5) {
      var parts = [];
      for (var i = 0; i < fct; i++) parts.push(k);
      return [
        H(U, L, tx({ da: '{f} × {k} er {f} grupper med {k} i hver.', sv: '{f} × {k} är {f} grupper med {k}.', no: '{f} × {k} er {f} grupper med {k}.', en: '{f} × {k} is {f} groups of {k}.' }, L, v), groups(p, k),
          tx({ da: 'Alle grupperne er lige store.', sv: 'Det är grupper som är lika stora.', no: 'Det er grupper som er like store.', en: 'These are groups of the same size.' }, L)),
        H(U, L, parts.join(' + ') + ' = ' + p, groups(p, k),
          tx({ da: 'Læg grupperne sammen.', sv: 'Lägg ihop grupperna.', no: 'Legg sammen gruppene.', en: 'Add the groups together.' }, L))
      ];
    }
    return [
      H(U, L, turn + tx({ da: 'Start med 5 × {k} = {p5}.', sv: 'Börja med 5 × {k} = {p5}.', no: 'Start med 5 × {k} = {p5}.', en: 'Start with 5 × {k} = {p5}.' }, L, v), groups(v.p5, k, 0, fct),
        tx({ da: 'Start med 5 gange tallet.', sv: 'Börja med 5 gånger talet.', no: 'Start med 5 ganger tallet.', en: 'Start with 5 times the number.' }, L)),
      H(U, L, tx({ da: 'Så {r} × {k} mere: {pr}. I alt {p5} + {pr} = {p}.', sv: '{r} × {k} = {pr} till. {p5} + {pr} = {p}.', no: '{r} × {k} = {pr} til. {p5} + {pr} = {p}.', en: '{r} × {k} = {pr} more. {p5} + {pr} = {p}.' }, L, v), groups(p, k, v.pr),
        tx({ da: 'Læg så resten til.', sv: 'Lägg sedan till resten.', no: 'Legg så til resten.', en: 'Then add the rest.' }, L))
    ];
  }
  function tablePraise(L, fct) {
    return fct <= 5
      ? tx({ da: 'Ja! Du lagde lige store grupper sammen.', sv: 'Rätt! Du lade ihop lika stora grupper.', no: 'Riktig! Du la sammen like store grupper.', en: 'Right! You added equal groups.' }, L)
      : tx({ da: 'Ja! Først 5 gange, så resten.', sv: 'Rätt! Först 5 gånger, sedan resten.', no: 'Riktig! Først 5 ganger, så resten.', en: 'Right! 5 times first, then the rest.' }, L);
  }
  function tableStep(id, grade, ks, name) {
    step({
      id: id, grade: grade, name: name,
      pick: function (U, L, E) { return { k: U.pick(ks), f: U.int(2, E ? 5 : 10), o: U.chance(0.5) ? 1 : 0 }; },
      key: function (p) { return p.o ? p.k + 'x' + p.f : p.f + 'x' + p.k; },
      make: function (p, L, U) {
        // the voice says the table question ("Hvad er 7 gange 8?"): one spoken number pair, a small fixed set
        var prod = p.k * p.f, q = (p.o ? p.k + ' ' + TIMES + ' ' + p.f : p.f + ' ' + TIMES + ' ' + p.k) + ' = ▢';
        // the help explains the sum as it is asked: 3 × 5 is 3 groups of 5. Only 3 × 7 is turned round (7 × 3: five threes and
        // two more), as 7 + 7 + 7 is hard, and it says so (2027-01-01: 3 × 5 was explained as 5 × 3 without a word).
        // Only where 3 is the table he learns (t20, p.o): in t21 he learns the 7s, and 3 × 7 stays 7 + 7 + 7 as it was
        var a = p.o ? p.k : p.f, b = p.o ? p.f : p.k, turned = a <= 5 && b > 5 && p.o === 1;
        return eqChoice(U, L, q, prod, [prod + p.k, prod - p.k, prod + 1, prod - 1, p.k + p.f], turned ? tableHow(U, L, b, a, true) : tableHow(U, L, a, b), tablePraise(L, turned ? b : a), { min: 1 });
      }
    });
  }
  tableStep('t20', 3, [3, 4], { da: '3- og 4-tabellen', sv: '3:ans och 4:ans tabell', no: '3- og 4-gangen', en: '3 and 4 times tables' });
  // 7 × 8 in 15 seconds is end-of-class-3 at best: the 6 to 9 tables sit in class 4, where they are practised until they stick.
  tableStep('t21', 4, [6, 7, 8, 9], { da: '6- til 9-tabellen', sv: '6:ans till 9:ans tabell', no: '6- til 9-gangen', en: '6 to 9 times tables' });

  step({
    id: 't22', grade: 3, name: { da: 'Del lige ud', sv: 'Dela lika', no: 'Del likt', en: 'Sharing equally' },
    pick: function (U, L, E) { return { k: U.int(2, E ? 3 : 5), q: U.int(2, E ? 5 : 8) }; },
    key: function (p) { return (p.k * p.q) + '/' + p.k; },
    make: function (p, L, U) {
      var T = p.k * p.q, qq = T + ' ' + DIV[L] + ' ' + p.k + ' = ▢', v = { T: T, k: p.k, q: p.q };
      var ch = U.numChoice(p.q, [p.q + 1, p.q - 1, p.k !== p.q ? p.k : p.q + 2, p.q + 2], L, 3, { min: 1 });
      return {
        ui: 'choice',
        prompt: tx({ da: 'Del lige ud', sv: 'Dela lika', no: 'Del likt', en: 'Share equally' }, L),
        say: tx({ da: 'Del lige ud. Hvor mange får hver?', sv: 'Dela lika. Hur många får var och en?', no: 'Del likt. Hvor mange får hver?', en: 'Share equally. How many does each get?' }, L),
        visual: big(qq), choice: ch,
        how: [
          H(U, L, tx({ da: 'Giv én til hver ad gangen, til der ikke er flere.', sv: 'Ge en till var och en i taget tills det tar slut.', no: 'Gi én til hver om gangen til det er tomt.', en: 'Give one to each in turn until none are left.' }, L), { type: 'dots', n: T }),
          H(U, L, tx({ da: 'De får {q} hver, fordi {k} × {q} = {T}.', sv: 'Var och en får {q}, eftersom {k} × {q} = {T}.', no: 'Hver får {q}, fordi {k} × {q} = {T}.', en: 'Each gets {q}, because {k} × {q} = {T}.' }, L, v), big(qq.replace('▢', p.q)),
            tx({ da: 'Tjek det med gangetabellen.', sv: 'Kolla med multiplikationstabellen.', no: 'Sjekk det med gangetabellen.', en: 'Check it with the times table.' }, L))
        ],
        praise: tx({ da: 'Ja! Du delte lige ud.', sv: 'Rätt! Du delade lika.', no: 'Riktig! Du delte likt.', en: 'Right! You shared equally.' }, L),
        key: { type: 'eq', q: qq }
      };
    }
  });

  // Missing addend with hundreds. Easy half: from a whole hundred (300 + ▢ = 640). Hard half: no carry in the tens (340 + ▢ = 590).
  step({
    id: 't23', grade: 3, name: { da: 'Byg med hundreder', sv: 'Bygg med hundratal', no: 'Bygg med hundrere', en: 'Build with hundreds' },
    pick: function (U, L, E) {
      var xt = E ? 0 : U.int(1, 5), X = 100 * U.int(1, 6) + 10 * xt, D = 100 * U.int(1, 3) + 10 * U.int(1, E ? 5 : 9 - xt);
      if (X + D > 990) return null;
      return { X: X, D: D };
    },
    key: function (p) { return p.X + '+?=' + (p.X + p.D); },
    make: function (p, L, U) {
      var Y = p.X + p.D, h = Math.floor(p.D / 100), te = (p.D % 100) / 10, vals = [], i;
      for (i = 0; i <= h; i++) vals.push(100);
      var tens = te;
      if (te >= 5) { vals.push(50); tens = te - 5; }
      for (i = 0; i <= tens; i++) vals.push(10);
      var q = p.X + ' + ▢ = ' + Y, v = { X: p.X, Y: Y, H: h * 100, XH: p.X + h * 100, Tn: te * 10, D: p.D };
      return {
        ui: 'build',
        prompt: tx(COMMON.missing, L),
        say: tx({ da: 'Hvad mangler? Byg det med kuglerne.', sv: 'Vad fattas? Bygg det med kulorna.', no: 'Hva mangler? Bygg det med kulene.', en: 'What is missing? Build it with the orbs.' }, L),
        visual: big(q),
        build: { target: p.D, op: 'sum', tiles: tiles(U.shuffle(vals)), confirm: true },
        how: [
          H(U, L, tx({ da: 'Læg hundrederne til: {X} + {H} = {XH}.', sv: 'Räkna upp i hundratal: {X} + {H} = {XH}.', no: 'Tell opp i hundrere: {X} + {H} = {XH}.', en: 'Count up in hundreds: {X} + {H} = {XH}.' }, L, v), big(p.X + ' + ' + v.H + ' = ' + v.XH),
            tx({ da: 'Læg hundrederne til først.', sv: 'Räkna upp i hundratal först.', no: 'Tell opp i hundrere først.', en: 'Count up in hundreds first.' }, L)),
          H(U, L, tx({ da: 'Så med tiere: {XH} + {Tn} = {Y}.', sv: 'Sedan tiotal: {XH} + {Tn} = {Y}.', no: 'Så tiere: {XH} + {Tn} = {Y}.', en: 'Then tens: {XH} + {Tn} = {Y}.' }, L, v), big(v.XH + ' + ' + v.Tn + ' = ' + Y),
            tx({ da: 'Læg så tierne til.', sv: 'Räkna sedan upp i tiotal.', no: 'Tell så opp i tiere.', en: 'Then count up in tens.' }, L)),
          H(U, L, v.H + ' + ' + v.Tn + ' = ' + p.D, big(q.replace('▢', p.D)),
            tx({ da: 'Læg hundrederne og tierne sammen.', sv: 'Lägg ihop hundratalen och tiotalen.', no: 'Legg sammen hundrerne og tierne.', en: 'Add the hundreds and the tens.' }, L))
        ],
        praise: tx({ da: 'Ja! Du talte op til tallet.', sv: 'Rätt! Du räknade upp till talet.', no: 'Riktig! Du talte opp til tallet.', en: 'Right! You counted up to the number.' }, L),
        smartPraise: tx(COMMON.fewestOrbs, L),
        key: { type: 'eq', q: q, smart: { id: 'fewest', type: 'fewest' } }
      };
    }
  });

  // Plus and minus with whole tens up to 1000. Easy half: no carry or borrowing in the tens (420 + 350).
  step({
    id: 't24', grade: 3, name: { da: 'Plus og minus til 1000', sv: 'Plus och minus till 1000', no: 'Pluss og minus til 1000', en: 'Add and subtract within 1000' },
    pick: function (U, L, E) {
      if (U.chance(0.5)) {
        var a = 10 * U.int(11, 79), b = 10 * U.int(11, 99 - a / 10);
        if (b % 100 === 0 || a + b > 1000 || (E && a % 100 + b % 100 >= 100)) return null;
        return { a: a, b: b, op: '+' };
      }
      var a2 = 10 * U.int(30, 99), b2 = 10 * U.int(11, a2 / 10 - 10);
      if (b2 % 100 === 0 || (E && b2 % 100 > a2 % 100)) return null;
      return { a: a2, b: b2, op: '-' };
    },
    key: function (p) { return p.a + p.op + p.b; },
    make: function (p, L, U) {
      var res = p.op === '+' ? p.a + p.b : p.a - p.b, sym = p.op === '+' ? '+' : MINUS, q = p.a + ' ' + sym + ' ' + p.b + ' = ▢';
      var ah = p.a - p.a % 100, bh = p.b - p.b % 100, at = p.a % 100, bt = p.b % 100;
      var how, v = { ah: ah, bh: bh, sh: ah + bh, at: at, bt: bt, st: at + bt, s: res, a: p.a, x: p.a - bh, d: res };
      if (p.op === '+') {
        how = [
          H(U, L, tx({ da: 'Hundreder: {ah} + {bh} = {sh}.', sv: 'Hundratal: {ah} + {bh} = {sh}.', no: 'Hundrere: {ah} + {bh} = {sh}.', en: 'Hundreds: {ah} + {bh} = {sh}.' }, L, v), big(ah + ' + ' + bh + ' = ' + v.sh),
            tx({ da: 'Læg hundrederne sammen.', sv: 'Lägg ihop hundratalen.', no: 'Legg sammen hundrerne.', en: 'Add the hundreds.' }, L)),
          H(U, L, tx({ da: 'Tiere: {at} + {bt} = {st}.', sv: 'Tiotal: {at} + {bt} = {st}.', no: 'Tiere: {at} + {bt} = {st}.', en: 'Tens: {at} + {bt} = {st}.' }, L, v), big(at + ' + ' + bt + ' = ' + v.st),
            tx({ da: 'Læg tierne sammen.', sv: 'Lägg ihop tiotalen.', no: 'Legg sammen tierne.', en: 'Add the tens.' }, L)),
          H(U, L, v.sh + ' + ' + v.st + ' = ' + res, big(q.replace('▢', res)), tx(COMMON.both, L))
        ];
      } else {
        how = [
          H(U, L, tx({ da: 'Træk hundrederne fra: {a} − {bh} = {x}.', sv: 'Ta bort hundratalen: {a} − {bh} = {x}.', no: 'Trekk fra hundrerne: {a} − {bh} = {x}.', en: 'Take away the hundreds: {a} − {bh} = {x}.' }, L, v), big(p.a + ' ' + MINUS + ' ' + bh + ' = ' + v.x),
            tx({ da: 'Træk hundrederne fra først.', sv: 'Ta bort hundratalen först.', no: 'Trekk fra hundrerne først.', en: 'Take away the hundreds first.' }, L)),
          H(U, L, tx({ da: 'Træk så tierne fra: {x} − {bt} = {d}.', sv: 'Ta bort tiotalen: {x} − {bt} = {d}.', no: 'Trekk fra tierne: {x} − {bt} = {d}.', en: 'Take away the tens: {x} − {bt} = {d}.' }, L, v), big(v.x + ' ' + MINUS + ' ' + bt + ' = ' + res),
            tx({ da: 'Træk så tierne fra.', sv: 'Ta sedan bort tiotalen.', no: 'Trekk så fra tierne.', en: 'Then take away the tens.' }, L))
        ];
      }
      return eqChoice(U, L, q, res, [res + 100, res - 100, res + 10, res - 10], how,
        tx(p.op !== '+' ? { da: 'Ja!', sv: 'Rätt!', no: 'Riktig!', en: 'Right!' } : { da: 'Ja! Hundreder for sig og tiere for sig.', sv: 'Rätt! Hundratal och tiotal var för sig.', no: 'Riktig! Hundrere og tiere hver for seg.', en: 'Right! Hundreds and tens separately.' }, L),
        { step: 10, say: tx(p.op === '+' ? COMMON.add : COMMON.sub, L) });
    }
  });

  step({
    id: 't25', grade: 3, name: { da: 'Klokken på 5 minutter', sv: 'Klockan på 5 minuter', no: 'Klokka på 5 minutter', en: 'Time to 5 minutes' },
    pick: function (U, L, E) { var m = 5 * U.pick(E ? [2, 3, 9, 10] : [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]); return { h: U.int(1, 12), m: m }; },
    key: function (p) { return clockLbl(p.h, p.m); },
    make: function (p, L, U) {
      var lbl = clockLbl(p.h, p.m), k = p.m / 5, v = { h: p.h, h1: nextH(p.h), lbl: lbl, k: k, m: p.m };
      var wr = [clockLbl(p.h, k)];
      wr.push(p.m > 30 ? clockLbl(nextH(p.h), p.m) : clockLbl(p.h, 60 - p.m));
      return {
        ui: 'choice', prompt: tx(COMMON.time, L), say: tx(COMMON.time, L),
        visual: { type: 'clock', h: p.h, m: p.m },
        choice: U.choice({ label: lbl }, wr.map(function (x) { return { label: x }; }), 3),
        how: [
          H(U, L, tx({ da: 'Den store viser peger på {k}. {k} × 5 = {m} minutter.', sv: 'Den långa visaren pekar på {k}. {k} × 5 = {m} minuter.', no: 'Den lange viseren peker på {k}. {k} × 5 = {m} minutter.', en: 'The long hand points to {k}. {k} × 5 = {m} minutes.' }, L, v), { type: 'clock', h: p.h, m: p.m },
            tx({ da: 'Den store viser peger på {k}. Hvert tal er 5 minutter.', sv: 'Den långa visaren pekar på {k}. Varje siffra är 5 minuter.', no: 'Den lange viseren peker på {k}. Hvert tall er 5 minutter.', en: 'The long hand points to {k}. Each number is 5 minutes.' }, L, v)),
          H(U, L, tx({ da: 'Den lille viser er mellem {h} og {h1}. Klokken er {lbl}.', sv: 'Den korta visaren är mellan {h} och {h1}. Klockan är {lbl}.', no: 'Den korte viseren er mellom {h} og {h1}. Klokka er {lbl}.', en: 'The short hand is between {h} and {h1}. It is {lbl}.' }, L, v), big(lbl), tx(SMALL, L))
        ],
        praise: tx({ da: 'Ja! 5 minutter for hvert tal.', sv: 'Rätt! 5 minuter för varje siffra.', no: 'Riktig! 5 minutter for hvert tall.', en: 'Right! 5 minutes for each number.' }, L),
        key: { type: 'clock' }
      };
    }
  });

  /* ---------------- grade 4 ---------------- */
  step({
    id: 't26', grade: 4, name: { da: 'Farv en brøk', sv: 'Färglägg ett bråk', no: 'Fargelegg en brøk', en: 'Shade a fraction' },
    pick: function (U, L, E) {
      var d = U.pick(E ? [2, 3, 4] : [2, 3, 4, 5, 6, 8, 10]), n = U.int(1, d - 1), mult = !E && d <= 6 && U.chance(0.35) ? 2 : 1;
      return { n: n, d: d, mult: mult, sh: U.chance(0.5) ? 'pie' : 'bar' };
    },
    key: function (p) { return p.n + '/' + p.d + 'x' + p.mult + p.sh; },
    make: function (p, L, U) {
      var total = p.d * p.mult, need = p.n * p.mult, fr = p.n + '/' + p.d, v = { n: p.n, d: p.d, f: fr, total: total, need: need, mult: p.mult };
      var over = tx({ da: 'Farv så mange dele, som tallet over brøkstregen viser.', sv: 'Färglägg så många som talet ovanför bråkstrecket säger.', no: 'Fargelegg så mange som tallet over brøkstreken sier.', en: 'Shade as many as the top number says.' }, L);
      var how = p.mult === 1 ? [
        H(U, L, tx({ da: 'Figuren har {d} lige store dele.', sv: 'Figuren har {d} lika stora delar.', no: 'Figuren har {d} like store deler.', en: 'The shape has {d} equal parts.' }, L, v), { type: 'frac', n: 0, d: p.d, shape: p.sh },
          tx({ da: 'Tæl de lige store dele.', sv: 'Räkna de lika stora delarna.', no: 'Tell de like store delene.', en: 'Count the equal parts.' }, L)),
        H(U, L, tx({ da: 'Farv {n} af dem.', sv: 'Färglägg {n} av dem.', no: 'Fargelegg {n} av dem.', en: 'Shade {n} of them.' }, L, v), { type: 'frac', n: p.n, d: p.d, shape: p.sh }, over)
      ] : [
        H(U, L, tx({ da: 'Der er {total} dele: {d} grupper med {mult} i hver.', sv: 'Det är {total} delar: {d} grupper med {mult} i varje.', no: 'Det er {total} deler: {d} grupper med {mult} i hver.', en: 'There are {total} parts: {d} groups of {mult}.' }, L, v), { type: 'frac', n: 0, d: total, shape: p.sh },
          tx({ da: 'Tæl delene i grupper på 2.', sv: 'Räkna delarna i grupper om 2.', no: 'Tell delene i grupper på 2.', en: 'Count the parts in groups of 2.' }, L)),
        H(U, L, tx({ da: '{f} er {n} grupper: {n} × {mult} = {need} dele.', sv: '{f} är {n} grupper: {n} × {mult} = {need} delar.', no: '{f} er {n} grupper: {n} × {mult} = {need} deler.', en: '{f} is {n} groups: {n} × {mult} = {need} parts.' }, L, v), { type: 'frac', n: need, d: total, shape: p.sh },
          tx({ da: 'Farv så mange grupper, som tallet over brøkstregen viser.', sv: 'Färglägg så många grupper som talet ovanför bråkstrecket säger.', no: 'Fargelegg så mange grupper som tallet over brøkstreken sier.', en: 'Shade as many groups as the top number says.' }, L))
      ];
      return {
        ui: 'fill',
        prompt: tx({ da: 'Farv {f}', sv: 'Färglägg {f}', no: 'Fargelegg {f}', en: 'Shade {f}' }, L, v),
        say: tx({ da: 'Farv den del af figuren, brøken viser.', sv: 'Färglägg så mycket av figuren som bråket säger.', no: 'Fargelegg så mye av figuren som brøken sier.', en: 'Shade as much of the shape as the fraction says.' }, L),
        visual: big(fr),
        fill: { total: total, need: need, shape: p.sh },
        how: how,
        praise: tx({ da: 'Ja! Du farvede den rigtige brøk.', sv: 'Rätt! Du färglade rätt bråk.', no: 'Riktig! Du fargela riktig brøk.', en: 'Right! You shaded the right fraction.' }, L),
        key: { type: 'eq', q: fr + ' × ' + total + ' = ▢' }
      };
    }
  });

  // Fraction of a number. Easy half: unit fractions of small numbers (1/4 af 12). Hard half: at most 3 parts (3/5 af 40).
  step({
    id: 't27', grade: 4, name: { da: 'Brøkdel af et tal', sv: 'Bråkdel av ett tal', no: 'Brøkdel av et tall', en: 'Fraction of a number' },
    pick: function (U, L, E) {
      var d = U.pick(E ? [2, 4, 10] : [2, 3, 4, 5, 10]);
      return { d: d, n: E ? 1 : U.int(1, Math.min(3, d - 1)), u: U.int(2, E ? 5 : 8) };
    },
    key: function (p) { return p.n + '/' + p.d + 'of' + (p.d * p.u); },
    make: function (p, L, U) {
      var N = p.d * p.u, ans = p.n * p.u, q = p.n + '/' + p.d + ' ' + OF[L] + ' ' + N + ' = ▢', v = { N: N, d: p.d, u: p.u, n: p.n, ans: ans, div: DIV[L] };
      return eqChoice(U, L, q, ans, [p.n > 1 ? p.u : ans + p.u, ans + p.u, ans - p.u, N - ans, N / p.n], [
        H(U, L, tx({ da: 'Del {N} i {d} lige store dele: {N} {div} {d} = {u}.', sv: 'Dela {N} i {d} lika delar: {N} {div} {d} = {u}.', no: 'Del {N} i {d} like deler: {N} {div} {d} = {u}.', en: 'Split {N} into {d} equal parts: {N} {div} {d} = {u}.' }, L, v), big(N + ' ' + DIV[L] + ' ' + p.d + ' = ' + p.u),
          tx({ da: 'Del tallet i lige store dele.', sv: 'Dela talet i lika stora delar.', no: 'Del tallet i like store deler.', en: 'Split the number into equal parts.' }, L)),
        p.n === 1 ? H(U, L, tx({ da: 'Én del er {u}.', sv: 'En del är {u}.', no: 'Én del er {u}.', en: 'One part is {u}.' }, L, v), big(q.replace('▢', ans)),
          tx({ da: 'Én del er svaret.', sv: 'En del är svaret.', no: 'Én del er svaret.', en: 'One part is the answer.' }, L))
          : H(U, L, tx({ da: '{n} dele: {n} × {u} = {ans}.', sv: '{n} delar: {n} × {u} = {ans}.', no: '{n} deler: {n} × {u} = {ans}.', en: '{n} parts: {n} × {u} = {ans}.' }, L, v), big(q.replace('▢', ans)),
            tx({ da: 'Gang så med tallet over brøkstregen.', sv: 'Ta sedan gånger talet ovanför bråkstrecket.', no: 'Gang så med tallet over brøkstreken.', en: 'Then multiply by the top number.' }, L))
      ], p.n === 1 ? tx({ da: 'Ja! Du delte i lige store dele.', sv: 'Rätt! Du delade i lika stora delar.', no: 'Riktig! Du delte i like store deler.', en: 'Right! You split it into equal parts.' }, L)
        : tx({ da: 'Ja! Først dele, så gange.', sv: 'Rätt! Först delat, sedan gånger.', no: 'Riktig! Først delt, så ganget.', en: 'Right! Divide first, then multiply.' }, L),
      { min: 1, say: tx({ da: 'Find brøkdelen af tallet.', sv: 'Hitta bråkdelen av talet.', no: 'Finn brøkdelen av tallet.', en: 'Find the fraction of the number.' }, L) });
    }
  });

  // Two-digit times one-digit, class 4: friendly numbers and the split is on the screen ("10 × 4 + 3 × 4").
  // A choice, not a tray of orbs: the orb tray accepts any set that reaches the hidden target, which turned this into guessing.
  step({
    id: 't28', grade: 4, name: { da: 'Gange i to dele', sv: 'Multiplicera i två delar', no: 'Gange i to deler', en: 'Multiply in two parts' },
    pick: function (U, L, E) {
      var T, O, k;
      if (E) { T = 10; O = U.int(1, 5); k = U.int(2, 5); }
      else if (U.chance(0.25)) { T = 30; O = U.int(1, 3); k = U.int(2, 4); }
      else { T = 10 * U.int(1, 2); O = U.int(1, 5); k = U.int(2, 6); }
      return { a: T + O, k: k };
    },
    key: function (p) { return p.a + 'x' + p.k; },
    make: function (p, L, U) {
      var T = p.a - p.a % 10, O = p.a % 10, p1 = T * p.k, p2 = O * p.k, ans = p1 + p2, v = { a: p.a, k: p.k, T: T, O: O, p1: p1, p2: p2, ans: ans };
      var split = T + ' ' + TIMES + ' ' + p.k + ' + ' + O + ' ' + TIMES + ' ' + p.k;
      var cut = tx({ da: 'Del tallet op i tiere og enere.', sv: 'Dela upp talet i tiotal och ental.', no: 'Del tallet opp i tiere og enere.', en: 'Split the number into tens and ones.' }, L);
      return {
        ui: 'choice',
        prompt: tx({ da: 'Hvad er {a} × {k}?', sv: 'Vad är {a} × {k}?', no: 'Hva er {a} × {k}?', en: 'What is {a} × {k}?' }, L, v),
        say: cut + ' ' + tx({ da: 'Gang hver del for sig.', sv: 'Ta varje del gånger för sig.', no: 'Gang hver del for seg.', en: 'Multiply each part on its own.' }, L),
        visual: big(split),
        choice: U.numChoice(ans, [p1 + O, ans + 10, ans - 10, p1 + p.k, ans + p.k], L, 3, { min: 1 }),
        how: [
          H(U, L, tx({ da: 'Del {a} op: {a} = {T} + {O}.', sv: 'Dela upp {a}: {a} = {T} + {O}.', no: 'Del opp {a}: {a} = {T} + {O}.', en: 'Split {a}: {a} = {T} + {O}.' }, L, v), big(p.a + ' = ' + T + ' + ' + O), cut),
          H(U, L, tx({ da: '{T} × {k} = {p1}, og {O} × {k} = {p2}.', sv: '{T} × {k} = {p1} och {O} × {k} = {p2}.', no: '{T} × {k} = {p1} og {O} × {k} = {p2}.', en: '{T} × {k} = {p1} and {O} × {k} = {p2}.' }, L, v), big(p1 + ' + ' + p2),
            tx({ da: 'Gang tierne, og gang enerne.', sv: 'Ta tiotalen gånger, och entalen gånger.', no: 'Gang tierne, og gang enerne.', en: 'Multiply the tens, and multiply the ones.' }, L)),
          H(U, L, p1 + ' + ' + p2 + ' = ' + ans, big(p.a + ' ' + TIMES + ' ' + p.k + ' = ' + ans), tx(COMMON.both, L))
        ],
        praise: tx({ da: 'Ja! Du gangede i to dele.', sv: 'Rätt! Du räknade gånger i två delar.', no: 'Riktig! Du ganget i to deler.', en: 'Right! You multiplied in two parts.' }, L),
        key: { type: 'eq', q: p.a + ' × ' + p.k + ' = ▢' }
      };
    }
  });

  step({
    id: 't29', grade: 4, name: { da: 'Decimaltal med tiendedele', sv: 'Decimaltal med tiondelar', no: 'Desimaltall med tideler', en: 'Decimals with tenths' },
    pick: function (U, L, E) {
      if (U.chance(0.55)) {
        var A1 = U.int(1, 29), B1 = U.int(1, 9);
        if (E && (A1 % 10) + B1 >= 10) return null;
        return { A: A1, B: B1, op: '+' };
      }
      var A = U.int(6, 39), B = U.int(1, Math.min(9, A - 2));
      if (E && B > A % 10) return null;
      return { A: A, B: B, op: '-' };
    },
    key: function (p) { return p.A + p.op + p.B; },
    make: function (p, L, U) {
      var R = p.op === '+' ? p.A + p.B : p.A - p.B, a = U.fmt(p.A / 10, L), b = U.fmt(p.B / 10, L), r = U.fmt(R / 10, L);
      var sym = p.op === '+' ? '+' : MINUS, q = a + ' ' + sym + ' ' + b + ' = ▢', v = { A: p.A, B: p.B, R: R, r: r, s: sym };
      var cands = [R, (R + 1) / 10, (R - 1) / 10, (R + 10) / 10];
      return eqChoice(U, L, q, R / 10, cands, [
        H(U, L, tx({ da: 'Regn i tiendedele: {A} {s} {B} = {R} tiendedele.', sv: 'Räkna i tiondelar: {A} {s} {B} = {R} tiondelar.', no: 'Regn i tideler: {A} {s} {B} = {R} tideler.', en: 'Count in tenths: {A} {s} {B} = {R} tenths.' }, L, v), big(p.A + ' ' + sym + ' ' + p.B + ' = ' + R),
          tx({ da: 'Regn i tiendedele.', sv: 'Räkna i tiondelar.', no: 'Regn i tideler.', en: 'Work in tenths.' }, L)),
        H(U, L, tx({ da: '{R} tiendedele er {r}.', sv: '{R} tiondelar är {r}.', no: '{R} tideler er {r}.', en: '{R} tenths is {r}.' }, L, v), big(q.replace('▢', r)),
          tx({ da: 'Sæt så kommaet på plads.', sv: 'Sätt sedan ut kommat.', no: 'Sett så kommaet.', en: 'Then put the decimal point back.' }, L))
      ], tx({ da: 'Ja! Du regnede i tiendedele.', sv: 'Rätt! Du räknade i tiondelar.', no: 'Riktig! Du regnet i tideler.', en: 'Right! You worked in tenths.' }, L),
      { min: 0.1, step: 0.1, say: tx(p.op === '+' ? { da: 'Læg de to decimaltal sammen.', sv: 'Lägg ihop de två decimaltalen.', no: 'Legg sammen de to desimaltallene.', en: 'Add the two decimals.' }
        : { da: 'Træk det andet decimaltal fra det første.', sv: 'Ta bort det andra decimaltalet från det första.', no: 'Trekk det andre desimaltallet fra det første.', en: 'Take the second decimal away from the first.' }, L) });
    }
  });

  /* ---------------- grade 5 ---------------- */
  step({
    id: 't30', grade: 5, name: { da: 'Brøker der er lige store', sv: 'Lika stora bråk', no: 'Like store brøker', en: 'Equivalent fractions' },
    pick: function (U, L, E) { var d = U.int(2, E ? 4 : 6); return { d: d, n: U.int(1, d - 1), k: U.int(2, E ? 3 : 5), top: U.chance(0.6) ? 1 : 0 }; },
    key: function (p) { return p.n + '/' + p.d + 'x' + p.k + (p.top ? 't' : 'b'); },
    make: function (p, L, U) {
      var nk = p.n * p.k, dk = p.d * p.k, v = { n: p.n, d: p.d, k: p.k, nk: nk, dk: dk };
      var q = p.top ? p.n + '/' + p.d + ' = ▢/' + dk : p.n + '/' + p.d + ' = ' + nk + '/▢';
      var ans = p.top ? nk : dk;
      var look = p.top ? tx({ da: 'Se, hvad tallet under brøkstregen er ganget med.', sv: 'Se vad talet under bråkstrecket är gånger.', no: 'Se hva tallet under brøkstreken er ganget med.', en: 'See what the bottom number was multiplied by.' }, L)
        : tx({ da: 'Se, hvad tallet over brøkstregen er ganget med.', sv: 'Se vad talet ovanför bråkstrecket är gånger.', no: 'Se hva tallet over brøkstreken er ganget med.', en: 'See what the top number was multiplied by.' }, L);
      var same = tx({ da: 'Gang det andet med det samme tal.', sv: 'Ta det andra talet gånger samma tal.', no: 'Gang det andre tallet med det samme.', en: 'Multiply the other number by the same.' }, L);
      var how = p.top ? [
        H(U, L, tx({ da: '{d} bliver til {dk}, når du ganger med {k}.', sv: '{d} blir {dk} när du multiplicerar med {k}.', no: '{d} blir {dk} når du ganger med {k}.', en: '{d} becomes {dk} when you multiply by {k}.' }, L, v), big(p.d + ' ' + TIMES + ' ' + p.k + ' = ' + dk), look),
        H(U, L, tx({ da: 'Gang også {n} med {k}: {n} × {k} = {nk}.', sv: 'Multiplicera också {n} med {k}: {n} × {k} = {nk}.', no: 'Gang også {n} med {k}: {n} × {k} = {nk}.', en: 'Multiply {n} by {k} too: {n} × {k} = {nk}.' }, L, v), big(p.n + '/' + p.d + ' = ' + nk + '/' + dk), same)
      ] : [
        H(U, L, tx({ da: '{n} bliver til {nk}, når du ganger med {k}.', sv: '{n} blir {nk} när du multiplicerar med {k}.', no: '{n} blir {nk} når du ganger med {k}.', en: '{n} becomes {nk} when you multiply by {k}.' }, L, v), big(p.n + ' ' + TIMES + ' ' + p.k + ' = ' + nk), look),
        H(U, L, tx({ da: 'Gang også {d} med {k}: {d} × {k} = {dk}.', sv: 'Multiplicera också {d} med {k}: {d} × {k} = {dk}.', no: 'Gang også {d} med {k}: {d} × {k} = {dk}.', en: 'Multiply {d} by {k} too: {d} × {k} = {dk}.' }, L, v), big(p.n + '/' + p.d + ' = ' + nk + '/' + dk), same)
      ];
      var cands = p.top ? [p.n + dk - p.d, nk + 1, nk - 1, dk - p.d] : [p.d + nk - p.n, dk + 1, dk - 1, dk + p.k];
      var say = p.top ? tx({ da: 'Brøkerne er lige store. Hvad skal der stå over brøkstregen?', sv: 'Bråken är lika stora. Vad ska stå ovanför bråkstrecket?', no: 'Brøkene er like store. Hva skal stå over brøkstreken?', en: 'The fractions are equal. What goes on top?' }, L)
        : tx({ da: 'Brøkerne er lige store. Hvad skal der stå under brøkstregen?', sv: 'Bråken är lika stora. Vad ska stå under bråkstrecket?', no: 'Brøkene er like store. Hva skal stå under brøkstreken?', en: 'The fractions are equal. What goes on the bottom?' }, L);
      return eqChoice(U, L, q, ans, cands, how, tx({ da: 'Ja!', sv: 'Rätt!', no: 'Riktig!', en: 'Right!' }, L), { min: 1, say: say, prompt: COMMON.missing });
    }
  });

  // Percent. 10 % and 50 % of round numbers; 25 % of numbers up to 60 (halve, then halve again).
  step({
    id: 't31', grade: 5, name: { da: 'Procent', sv: 'Procent', no: 'Prosent', en: 'Percent' },
    pick: function (U, L, E) {
      var pc = U.pick(E ? [10, 50] : [10, 25, 50]);
      var N = pc === 10 ? 10 * U.int(2, E ? 10 : 20) : pc === 25 ? 4 * U.int(2, 15) : 2 * U.int(5, E ? 30 : 60);
      return { pc: pc, N: N };
    },
    key: function (p) { return p.pc + '%' + p.N; },
    make: function (p, L, U) {
      var dv = 100 / p.pc, ans = p.N / dv, q = p.pc + PCT[L] + ' ' + OF[L] + ' ' + p.N + ' = ▢', v = { N: p.N, ans: ans, div: DIV[L], dv: dv, pc: p.pc };
      var first = {
        10: { da: '10 % er en tiendedel.', sv: '10 % är en tiondel.', no: '10 % er en tidel.', en: '10% is one tenth.' },
        25: { da: '25 % er en fjerdedel.', sv: '25 % är en fjärdedel.', no: '25 % er en firedel.', en: '25% is one quarter.' },
        50: { da: '50 % er halvdelen.', sv: '50 % är hälften.', no: '50 % er halvparten.', en: '50% is one half.' }
      }[p.pc];
      return eqChoice(U, L, q, ans, [p.N / 10, p.N / 2, p.N / 4, ans * 2, ans + 10, p.N - ans].filter(function (x) { return x % 1 === 0; }), [
        H(U, L, tx(first, L), big(p.pc + PCT[L] + ' = 1/' + dv)),
        H(U, L, tx({ da: '{N} {div} {dv} = {ans}.', sv: '{N} {div} {dv} = {ans}.', no: '{N} {div} {dv} = {ans}.', en: '{N} {div} {dv} = {ans}.' }, L, v), big(q.replace('▢', ans)),
          tx({ da: 'Del tallet med {dv}.', sv: 'Dela talet med {dv}.', no: 'Del tallet på {dv}.', en: 'Divide the number by {dv}.' }, L, v))
      ], tx({ da: 'Ja! Du lavede procent om til en brøk.', sv: 'Rätt! Du räknade procent som ett bråk.', no: 'Riktig! Du regnet prosent som en brøk.', en: 'Right! You worked out percent as a fraction.' }, L),
      { min: 1, say: U.sp(tx({ da: 'Hvad er {pc} % af tallet?', sv: 'Vad är {pc} % av talet?', no: 'Hva er {pc} % av tallet?', en: 'What is {pc}% of the number?' }, L, v), L) });
    }
  });

  step({
    id: 't32', grade: 5, name: { da: 'Minusgrader', sv: 'Minusgrader', no: 'Minusgrader', en: 'Below zero' },
    pick: function (U, L, E) {
      var s = U.int(-8, 8), c = U.int(2, E ? 4 : 9) * (U.chance(0.5) ? 1 : -1), r = s + c;
      if (r < -10 || r > 10 || (s >= 0 && r >= 0)) return null;
      return { s: s, c: c };
    },
    key: function (p) { return p.s + (p.c > 0 ? '+' : '') + p.c; },
    make: function (p, L, U) {
      var r = p.s + p.c, warm = p.c > 0, abs = Math.abs(p.c), S = U.fmt(p.s, L), R = U.fmt(r, L);
      var v = { s: S, c: abs, r: R };
      var prompt = warm
        ? tx({ da: 'Det er {s} °C. Så bliver det {c} grader varmere.', sv: 'Det är {s} °C. Sedan blir det {c} grader varmare.', no: 'Det er {s} °C. Så blir det {c} grader varmere.', en: 'It is {s} °C. Then it gets {c} degrees warmer.' }, L, v)
        : tx({ da: 'Det er {s} °C. Så bliver det {c} grader koldere.', sv: 'Det är {s} °C. Sedan blir det {c} grader kallare.', no: 'Det er {s} °C. Så blir det {c} grader kaldere.', en: 'It is {s} °C. Then it gets {c} degrees colder.' }, L, v);
      // slice 13 (Steve's mark on t32): the voice says what the screen says, the start and how many degrees, so a child
      // who does not read yet can solve it ("Det er minus 3 grader, og så bliver det 4 grader varmere.")
      var DEG = { da: ['grad', 'grader'], sv: ['grad', 'grader'], no: ['grad', 'grader'], en: ['degree', 'degrees'] }[L] || ['degree', 'degrees'];
      var sv0 = { s: S, u: DEG[Math.abs(p.s) === 1 ? 0 : 1], c: abs };   // "minus 1 grad", "minus 3 grader"
      var say = U.sp(warm
        ? tx({ da: 'Det er {s} {u}, og så bliver det {c} grader varmere. Hvor mange grader er det så?', sv: 'Det är {s} {u}, och sedan blir det {c} grader varmare. Hur många grader är det då?', no: 'Det er {s} {u}, og så blir det {c} grader varmere. Hvor mange grader er det da?', en: 'It is {s} {u}, and then it gets {c} degrees warmer. What is the temperature now?' }, L, sv0)
        : tx({ da: 'Det er {s} {u}, og så bliver det {c} grader koldere. Hvor mange grader er det så?', sv: 'Det är {s} {u}, och sedan blir det {c} grader kallare. Hur många grader är det då?', no: 'Det er {s} {u}, og så blir det {c} grader kaldere. Hvor mange grader er det da?', en: 'It is {s} {u}, and then it gets {c} degrees colder. What is the temperature now?' }, L, sv0), L);
      var q = p.s + (warm ? ' + ' : ' - ') + abs + ' = ▢';
      var ch = U.numChoice(r, [-r, r + 1, r - 1, p.s - p.c], L, 3, { min: -20, unit: ' °C' });
      return {
        ui: 'choice', prompt: prompt, say: say,
        visual: { type: 'line', min: -10, max: 10, marks: [-10, -5, 0, 5, 10], at: p.s },
        choice: ch,
        how: [
          H(U, L, warm ? tx({ da: 'Start ved {s} °C. Gå {c} trin til højre.', sv: 'Börja på {s} °C och gå {c} steg åt höger.', no: 'Start på {s} °C og gå {c} steg til høyre.', en: 'Start at {s} °C and go {c} steps to the right.' }, L, v)
            : tx({ da: 'Start ved {s} °C. Gå {c} trin til venstre.', sv: 'Börja på {s} °C och gå {c} steg åt vänster.', no: 'Start på {s} °C og gå {c} steg til venstre.', en: 'Start at {s} °C and go {c} steps to the left.' }, L, v),
          { type: 'line', min: -10, max: 10, marks: [-10, -5, 0, 5, 10], at: r, hop: { from: p.s, by: p.c } },
          warm ? tx({ da: 'Start ved tallet på tallinjen. Gå til højre.', sv: 'Börja på talet på tallinjen. Gå åt höger.', no: 'Start på tallet på tallinjen. Gå til høyre.', en: 'Start at the number on the number line. Go right.' }, L)
            : tx({ da: 'Start ved tallet på tallinjen. Gå til venstre.', sv: 'Börja på talet på tallinjen. Gå åt vänster.', no: 'Start på tallet på tallinjen. Gå til venstre.', en: 'Start at the number on the number line. Go left.' }, L)),
          H(U, L, tx({ da: 'Du lander på {r} °C.', sv: 'Du hamnar på {r} °C.', no: 'Du lander på {r} °C.', en: 'You land on {r} °C.' }, L, v), big(R + ' °C'),
            tx({ da: 'Se, hvor du lander.', sv: 'Se var du hamnar.', no: 'Se hvor du lander.', en: 'See where you land.' }, L))
        ],
        praise: (p.s < 0) !== (r < 0) || r === 0
          ? tx({ da: 'Ja! Du talte forbi 0 på tallinjen.', sv: 'Rätt! Du räknade förbi 0 på tallinjen.', no: 'Riktig! Du talte forbi 0 på tallinjen.', en: 'Right! You counted past 0 on the number line.' }, L)
          : tx({ da: 'Ja! Du talte trin for trin på tallinjen.', sv: 'Rätt! Du räknade steg för steg på tallinjen.', no: 'Riktig! Du talte steg for steg på tallinjen.', en: 'Right! You counted step by step on the number line.' }, L),
        key: { type: 'eq', q: q }
      };
    }
  });

  step({
    id: 't33', grade: 5, name: { da: 'Regnearternes rækkefølge', sv: 'Räknesättens ordning', no: 'Regnerekkefølge', en: 'Order of operations' },
    pick: function (U, L, E) {
      var form = U.pick(['a+bc', 'ab+c', 'a-bc', '(a+b)c', 'a+b:c']), hi = E ? 5 : 9, a = U.int(2, E ? 10 : 20), b = U.int(2, hi), c = U.int(2, hi);
      if (form === 'a-bc' && a <= b * c) a = b * c + U.int(1, E ? 5 : 15);
      if (form === 'a+b:c') { b = c * U.int(2, hi); }
      return { f: form, a: a, b: b, c: c };
    },
    key: function (p) { return p.f + ':' + p.a + ',' + p.b + ',' + p.c; },
    make: function (p, L, U) {
      var a = p.a, b = p.b, c = p.c, D = DIV[L], q, ans, err, how;
      var gen1 = tx({ da: 'Gange og division kommer før plus og minus.', sv: 'Gånger och delat kommer före plus och minus.', no: 'Ganging og deling kommer før pluss og minus.', en: 'Multiply and divide before you add and subtract.' }, L);
      var rest = tx({ da: 'Regn så resten ud.', sv: 'Räkna sedan resten.', no: 'Regn så resten.', en: 'Then work out the rest.' }, L);
      if (p.f === 'a+bc') { q = a + ' + ' + b + ' × ' + c; ans = a + b * c; err = (a + b) * c;
        how = [H(U, L, gen1, big(q), gen1), H(U, L, b + ' × ' + c + ' = ' + b * c + '. ' + a + ' + ' + b * c + ' = ' + ans + '.', big(q + ' = ' + ans), rest)]; }
      else if (p.f === 'ab+c') { q = a + ' × ' + b + ' + ' + c; ans = a * b + c; err = a * (b + c);
        how = [H(U, L, gen1, big(q), gen1), H(U, L, a + ' × ' + b + ' = ' + a * b + '. ' + a * b + ' + ' + c + ' = ' + ans + '.', big(q + ' = ' + ans), rest)]; }
      else if (p.f === 'a-bc') { q = a + ' ' + MINUS + ' ' + b + ' × ' + c; ans = a - b * c; err = (a - b) * c;
        how = [H(U, L, gen1, big(q), gen1), H(U, L, b + ' × ' + c + ' = ' + b * c + '. ' + a + ' ' + MINUS + ' ' + b * c + ' = ' + ans + '.', big(q + ' = ' + ans), rest)]; }
      else if (p.f === '(a+b)c') { q = '(' + a + ' + ' + b + ') × ' + c; ans = (a + b) * c; err = a + b * c;
        how = [H(U, L, tx({ da: 'Regn parentesen først: {a} + {b} = {s}.', sv: 'Parentesen räknas först: {a} + {b} = {s}.', no: 'Parentesen regnes først: {a} + {b} = {s}.', en: 'Work out the brackets first: {a} + {b} = {s}.' }, L, { a: a, b: b, s: a + b }), big(q),
          tx({ da: 'Regn parentesen ud først.', sv: 'Räkna parentesen först.', no: 'Regn parentesen først.', en: 'Work out the brackets first.' }, L)),
          H(U, L, (a + b) + ' × ' + c + ' = ' + ans + '.', big(q + ' = ' + ans), rest)]; }
      else { q = a + ' + ' + b + ' ' + D + ' ' + c; ans = a + b / c; err = (a + b) % c === 0 ? (a + b) / c : a + b;
        how = [H(U, L, gen1, big(q), gen1), H(U, L, b + ' ' + D + ' ' + c + ' = ' + b / c + '. ' + a + ' + ' + b / c + ' = ' + ans + '.', big(q + ' = ' + ans), rest)]; }
      var praise = p.f === '(a+b)c'
        ? tx({ da: 'Ja! Parentesen først.', sv: 'Rätt! Parentesen först.', no: 'Riktig! Parentesen først.', en: 'Right! Brackets first.' }, L)
        : tx({ da: 'Ja! Gange og division først.', sv: 'Rätt! Gånger och delat först.', no: 'Riktig! Ganging og deling først.', en: 'Right! Multiply and divide first.' }, L);
      var say = p.f === '(a+b)c' ? tx({ da: 'Regn stykket ud. Husk at regne parentesen ud først.', sv: 'Räkna ut talet. Kom ihåg att räkna parentesen först.', no: 'Regn ut stykket. Husk å regne parentesen først.', en: 'Work it out. Remember to do the brackets first.' }, L)
        : tx({ da: 'Regn stykket ud. Husk regnearternes rækkefølge.', sv: 'Räkna ut talet. Kom ihåg räknesättens ordning.', no: 'Regn ut stykket. Husk regnerekkefølgen.', en: 'Work it out. Remember the order of operations.' }, L);
      return eqChoice(U, L, q + ' = ▢', ans, [err, ans + 1, ans - 1, ans + 2], how, praise, { min: 0, say: say });
    }
  });

  /* ---------------- grade 0, the class 0 pack (slice 4, 2026-11-15) ----------------
     Numbers 1 to 10 by eye, ear and finger, and plain shapes. Nothing to read: the instruction is spoken, the numbers
     are dots, tally strokes, a numeral or a spoken word. */
  var PRAISE0 = { da: ['Flot!', 'Ja!', 'Super!'], en: ['Well done!', 'Yes!', 'Super!'] };
  function praise0(U, L) { return U.pick(PRAISE0[L] || PRAISE0.en); }
  // slice 14 (t45 to t49, council rounds 1 and 2): the same Danish words, and one word in English too. t36 and the
  // class 0 steps keep praise0 as it is
  var PRAISE1 = { da: PRAISE0.da, en: ['Great!', 'Yes!', 'Super!'] };
  function praise1(U, L) { return U.pick(PRAISE1[L] || PRAISE1.en); }
  function countHow(U, L, n, vis) {
    var s = seq(1, n), point = tx({ da: 'Peg på dem én ad gangen, og tæl.', sv: 'Peka på en i taget och räkna.', no: 'Pek på én om gangen og tell.', en: 'Point at each one and count.' }, L);
    return H(U, L, point.replace(/\.$/, ': ') + s + '.', vis, point + ' ' + s + '.');
  }
  // how a number is shown: dots, tally strokes, the numeral, or only the spoken word
  function amountVis(form, n) {
    if (form === 'dots') return { type: 'dots', n: n };
    if (form === 'tally') return { type: 'tally', n: n };
    if (form === 'hear') return { type: 'hear', n: n };
    return big(n);
  }
  step({
    id: 't36', grade: 0, name: { da: 'Samme tal', sv: 'Samma tal', no: 'Samme tall', en: 'The same number' },
    pick: function (U, L, E) {
      var n = U.int(1, E ? 5 : 10), shown = U.pick(['dots', 'tally', 'num', 'hear']);
      var other = { dots: ['num'], tally: ['num', 'dots'], num: ['dots', 'tally'], hear: ['num', 'dots'] }[shown];
      var near = [n - 1, n + 1, n - 2, n + 2, n + 3, n - 3].filter(function (k) { return k >= 1 && k <= 10; });
      return { n: n, s: shown, o: U.pick(other), w: U.sample(near.slice(0, 4), 2) };
    },
    key: function (p) { return p.s + p.n + p.o + p.w.join(','); },
    make: function (p, L, U) {
      var ask = tx({ da: 'Find det samme tal', sv: 'Hitta samma tal', no: 'Finn det samme tallet', en: 'Find the same number' }, L);
      function opt(k) { return p.o === 'num' ? { label: String(k) } : { visual: amountVis(p.o, k) }; }
      return {
        ui: 'choice', prompt: ask, say: ask + '.' + (p.s === 'hear' ? ' ' + p.n + '.' : ''),
        visual: amountVis(p.s, p.n),
        choice: U.choice(opt(p.n), p.w.map(opt), 3),
        how: [countHow(U, L, p.n, { type: 'dots', n: p.n }), H(U, L, String(p.n), big(p.n), is(L, p.n))],
        praise: praise0(U, L),
        key: { type: 'samenum' }
      };
    }
  });

  step({
    id: 't37', grade: 0, name: { da: 'Giv præcis så mange', sv: 'Ge exakt så många', no: 'Gi akkurat så mange', en: 'Give exactly that many' },
    pick: function (U, L, E) { return { n: U.int(2, E ? 5 : 10) }; },
    key: function (p) { return String(p.n); },
    make: function (p, L, U) {
      var ask = tx({ da: 'Må jeg få {n} bær?', sv: 'Får jag {n} bär?', no: 'Kan jeg få {n} bær?', en: 'Can I have {n} berries?' }, L, p);
      var one = tx({ da: 'Tæl én ad gangen.', sv: 'Räkna en i taget.', no: 'Tell én om gangen.', en: 'Count one at a time.' }, L);
      var stop = tx({ da: 'Stop ved {n}.', sv: 'Stanna på {n}.', no: 'Stopp på {n}.', en: 'Stop at {n}.' }, L, p);
      return {
        ui: 'give', prompt: ask, say: ask,
        visual: null,
        give: { n: p.n, emoji: '🍓', total: 10 },
        how: [H(U, L, one.replace(/\.$/, ': ') + seq(1, p.n) + '.', { type: 'dots', n: p.n, emoji: '🍓' }, one + ' ' + seq(1, p.n) + '.'), H(U, L, stop, big(p.n), stop)],
        praise: praise0(U, L),
        key: { type: 'give' }
      };
    }
  });

  var SHAPES = ['circle', 'triangle', 'square'];
  var SHAPE_T = {
    circle: { p: { da: 'Find alle cirklerne', en: 'Find all the circles' }, all: { da: 'Her er alle cirklerne.', en: 'Here are all the circles.' }, rule: { da: 'En cirkel er helt rund.', en: 'A circle is round all the way.' } },
    triangle: { p: { da: 'Find alle trekanterne', en: 'Find all the triangles' }, all: { da: 'Her er alle trekanterne.', en: 'Here are all the triangles.' }, rule: { da: 'En trekant har 3 hjørner.', en: 'A triangle has 3 corners.' } },
    square: { p: { da: 'Find alle firkanterne', en: 'Find all the squares' }, all: { da: 'Her er alle firkanterne.', en: 'Here are all the squares.' }, rule: { da: 'En firkant har 4 hjørner.', en: 'A square has 4 corners.' } }
  };
  step({
    id: 't38', grade: 0, name: { da: 'Find figuren', sv: 'Hitta formen', no: 'Finn formen', en: 'Find the shape' },
    pick: function (U, L, E) {
      var want = U.pick(SHAPES), k = U.int(2, E ? 3 : 4), others = SHAPES.filter(function (s) { return s !== want; }), items = [];
      for (var i = 0; i < 8; i++) {
        var s = i < k ? want : others[i % 2];
        // squares turn a little (a square on its corner reads as another shape to a six-year-old); triangles any way
        var rot = s === 'triangle' ? U.int(0, 11) * 30 : s === 'square' ? U.pick([-20, -10, 0, 10, 20]) : 0;
        items.push({ s: s, z: U.int(0, 2), r: rot, c: U.int(0, 4) });
      }
      return { want: want, items: U.shuffle(items) };
    },
    key: function (p) { return p.want + ':' + p.items.map(function (x) { return x.s.charAt(0) + x.z + x.r + x.c; }).join(''); },
    make: function (p, L, U) {
      var T = SHAPE_T[p.want];
      if (!T) return null;
      var ask = tx(T.p, L);
      return {
        ui: 'shapes', prompt: ask, say: ask + '.',
        visual: null,
        shapes: { items: p.items, want: p.want },
        how: [H(U, L, tx(T.all, L), { type: 'shapes', items: p.items, want: p.want, mark: true }), H(U, L, tx(T.rule, L), { type: 'shapes', items: [{ s: p.want, z: 2, r: 0, c: 0 }], want: p.want })],
        praise: praise0(U, L),
        key: { type: 'shapes' }
      };
    }
  });

  /* ---------------- six steps for the gaps school-levels.md names (2026-12-27) ---------------- */
  // t52, class 0: which number is biggest or smallest, shown on the number line when he needs help
  step({
    id: 't52', grade: 0, name: { da: 'Størst og mindst', en: 'Biggest and smallest' },
    pick: function (U, L, E) {
      var ns = U.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 3), s = sortN(ns);
      if (E && (s[1] - s[0] < 2 || s[2] - s[1] < 2)) return null;
      return { n: ns, ask: E ? 'max' : U.pick(['max', 'min']) };
    },
    key: function (p) { return p.ask + ':' + p.n.join(','); },
    same: function (p) { return 'size:' + p.ask + sortN(p.n).join(','); },
    make: function (p, L, U) {
      var s = sortN(p.n), ans = p.ask === 'max' ? s[2] : s[0];
      var q = p.ask === 'max' ? tx({ da: 'Hvilket tal er størst?', en: 'Which number is biggest?' }, L) : tx({ da: 'Hvilket tal er mindst?', en: 'Which number is smallest?' }, L);
      return {
        ui: 'choice', prompt: q, say: q, visual: null,
        choice: U.choice({ label: String(ans) }, p.n.filter(function (x) { return x !== ans; }).map(function (x) { return { label: String(x) }; }), 3),
        how: [
          Wl(H(U, L, tx({ da: 'Find tallene på tallinjen.', en: 'Find the numbers on the number line.' }, L), { type: 'line', min: 0, max: 10, marks: s }), tx({ da: 'Jeg finder tallene på tallinjen.', en: 'I find the numbers on the line.' }, L)),
          H(U, L, is(L, ans), { type: 'line', min: 0, max: 10, marks: s, at: ans })
        ],
        praise: praise1(U, L), key: { type: 'size', ask: p.ask }
      };
    }
  });

  // t58, class 0: puts the numbers 1 to 9 in order, the smallest first (three, then four of them), one tile at a time
  step({
    id: 't58', grade: 0, name: { da: 'Tal i rækkefølge', en: 'Numbers in order' },
    pick: function (U, L, E) {
      var n = E ? 3 : 4, ns = U.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], n), s = sortN(ns);
      if (String(ns) === String(s)) return null;   // never laid out right from the start
      return { n: ns };
    },
    key: function (p) { return p.n.join(','); },
    same: function (p) { return 'order:' + sortN(p.n).join(','); },
    make: function (p, L, U) {
      var s = sortN(p.n), q = tx({ da: 'Sæt tallene i rækkefølge', en: 'Put the numbers in order' }, L);
      return {
        ui: 'spell', prompt: q, say: q + '. ' + tx({ da: 'Start med det mindste.', en: 'Start with the smallest.' }, L), visual: null,
        spell: { word: s.join(''), tiles: p.n.map(String) },
        how: [
          Wl(H(U, L, tx({ da: 'Find tallene på tallinjen.', en: 'Find the numbers on the number line.' }, L), { type: 'line', min: 0, max: 10, marks: s }), tx({ da: 'Jeg finder tallene på tallinjen.', en: 'I find the numbers on the line.' }, L)),
          H(U, L, tx({ da: 'Tag dem fra venstre mod højre.', en: 'Take them from left to right.' }, L), { type: 'line', min: 0, max: 10, marks: s })
        ],
        praise: praise1(U, L), key: { type: 'order' }
      };
    }
  });

  // t53, class 2: half of a number and twice a number, tens first and then ones
  step({
    id: 't53', grade: 2, name: { da: 'Halvt og dobbelt', en: 'Halves and doubles' },
    pick: function (U, L, E) {
      var half = U.chance(0.5);
      if (half) return { f: 'half', n: E ? 2 * U.int(2, 10) : U.chance(0.2) ? 20 * U.int(1, 5) : 20 * U.int(1, 4) + 2 * U.int(1, 4) };
      return { f: 'twice', n: E ? U.int(3, 10) : U.int(11, 45) };
    },
    key: function (p) { return p.f + p.n; },
    make: function (p, L, U) {
      var n = p.n, half = p.f === 'half', ans = half ? n / 2 : n * 2, t = Math.floor(n / 10) * 10, o = n % 10;
      if (half && n > 100) return null;
      var q = half ? n + ' ' + DIV[L] + ' 2 = ▢' : n + ' + ' + n + ' = ▢';
      var say = half ? tx({ da: 'Hvad er halvdelen?', en: 'What is half of it?' }, L) : tx({ da: 'Hvad er det dobbelte?', en: 'What is double?' }, L);
      var how;
      if (n <= 20 || !o) {
        var one = half ? tx({ da: 'Del tallet i to lige store dele.', en: 'Split the number into two equal parts.' }, L) : tx({ da: 'Læg tallet sammen med sig selv.', en: 'Add the number to itself.' }, L);
        how = [H(U, L, one, big(q), one), H(U, L, q.replace('▢', ans), ans <= 20 && n <= 20 ? { type: 'dots', n: half ? n : ans, rows: half ? [ans, ans] : [n, n] } : big(q.replace('▢', ans)), tx({ da: 'Her er svaret.', en: 'Here is the answer.' }, L))];
      } else {
        var op = half ? function (x) { return x + ' ' + DIV[L] + ' 2 = ' + x / 2; } : function (x) { return x + ' + ' + x + ' = ' + 2 * x; };
        var tf = tx({ da: 'Tag tierne først.', en: 'Take the tens first.' }, L), of = tx({ da: 'Tag så enerne.', en: 'Then take the ones.' }, L);
        how = [H(U, L, tf, big(op(t)), tf), H(U, L, of, big(op(o)), of),
          H(U, L, (half ? t / 2 + ' + ' + o / 2 : 2 * t + ' + ' + 2 * o) + ' = ' + ans, big(q.replace('▢', ans)), tx(COMMON.both, L))];
      }
      return {
        ui: 'choice', prompt: say, say: say, visual: big(n),
        choice: U.numChoice(ans, half ? [ans + (n >= 20 ? 10 : 1), ans - 1, ans + 2, n - 2] : [ans - (n >= 10 ? 10 : 2), ans + 2, ans + 10, n + 2], L, 3, { min: 1, not: [n] }),
        how: how, praise: praise1(U, L), key: { type: 'eq', q: q }
      };
    }
  });

  // t54, class 2: read a small bar chart: how many, most, fewest, how many more
  var BAR_THINGS = ['🍎', '🍌', '🍓', '🐟', '🐸', '🐝', '🎈', '⭐', '🍄', '🐞'];
  step({
    id: 't54', grade: 2, name: { da: 'Læs et søjlediagram', en: 'Read a bar chart' },
    pick: function (U, L, E) {
      var f = U.pick(E ? ['many', 'most', 'least'] : ['many', 'most', 'least', 'more', 'more']), k = E ? 3 : 4, e = U.sample(BAR_THINGS, k), n = U.sample([1, 2, 3, 4, 5, 6, 7, 8], k), a = U.int(0, k - 1), b = (a + U.int(1, k - 1)) % k;
      if (n[a] < n[b]) { var t = a; a = b; b = t; }
      return { f: f, e: e, n: n, a: a, b: b };
    },
    key: function (p) { return p.f + ':' + p.e.map(function (x, i) { return x + p.n[i]; }).join('') + ':' + p.a + p.b; },
    make: function (p, L, U) {
      var bars = function (mark) { var v = { type: 'bars', items: p.e.map(function (x, i) { return { e: x, n: p.n[i] }; }) }; if (mark) v.mark = mark; return v; };
      var Q = {
        many: { da: 'Hvor mange er der af {e}?', en: 'How many {e} are there?' }, most: { da: 'Hvad er der flest af?', en: 'What is there most of?' },
        least: { da: 'Hvad er der færrest af?', en: 'What is there fewest of?' }, more: { da: 'Hvor mange flere {e} end {g}?', en: 'How many more {e} than {g}?' }
      };
      var S = { many: { da: 'Hvor mange er der?', en: 'How many are there?' }, more: { da: 'Hvor mange flere er der?', en: 'How many more are there?' } };
      var top = p.n.indexOf(Math.max.apply(null, p.n)), low = p.n.indexOf(Math.min.apply(null, p.n)), first, end, ch, mark = null;
      if (p.f === 'most' || p.f === 'least') {
        var r = p.f === 'most' ? top : low;
        ch = U.choice({ emoji: p.e[r] }, U.sample(p.e.filter(function (x, i) { return i !== r; }), 2).map(function (x) { return { emoji: x }; }), 3);
        first = p.f === 'most' ? tx({ da: 'Find den højeste søjle.', en: 'Find the tallest bar.' }, L) : tx({ da: 'Find den laveste søjle.', en: 'Find the shortest bar.' }, L);
        end = H(U, L, tx({ da: 'Den her.', en: 'This one.' }, L), bars([r]));
      } else {
        mark = p.f === 'many' ? [p.a] : [p.a, p.b];
        var ans = p.f === 'many' ? p.n[p.a] : p.n[p.a] - p.n[p.b];
        ch = U.numChoice(ans, p.f === 'many' ? [ans + 1, ans - 1, p.n[p.b]] : [p.n[p.a], ans + 1, ans - 1, p.n[p.b]], L, 3, { min: 1 });
        first = p.f === 'many' ? tx({ da: 'Se, hvor højt søjlen når op.', en: 'See how high the bar goes.' }, L) : tx({ da: 'Træk den lave søjle fra den høje.', en: 'Take the short bar away from the tall one.' }, L);
        end = H(U, L, p.f === 'many' ? String(ans) : p.n[p.a] + ' ' + MINUS + ' ' + p.n[p.b] + ' = ' + ans, bars(mark), tx({ da: 'Her er svaret.', en: 'Here is the answer.' }, L));
      }
      return {
        ui: 'choice', prompt: tx(Q[p.f], L, { e: p.e[p.a], g: p.e[p.b] }), say: tx(S[p.f] || Q[p.f], L), visual: bars(mark), choice: ch,
        how: [H(U, L, first, bars(mark || [p.f === 'most' ? top : low]), first), end],
        praise: praise1(U, L), key: { type: 'bars', f: p.f, a: p.a, b: p.b }
      };
    }
  });

  // t55, class 2: how long is it, on a ruler; later on it does not start at 0
  step({
    id: 't55', grade: 2, name: { da: 'Mål i centimeter', en: 'Measure in centimetres' },
    pick: function (U, L, E) { var a = E ? 0 : U.int(1, 5), n = U.int(3, E ? 12 : 12 - a); return { a: a, n: n }; },
    key: function (p) { return p.a + '-' + (p.a + p.n); },
    make: function (p, L, U) {
      var a = p.a, b = p.a + p.n, cm = function (x) { return { label: x + ' cm' }; }, c = U.numChoice(p.n, a ? [b, p.n + 1, p.n - 1] : [p.n + 1, p.n - 1, p.n + 2], L, 3, { min: 1 });
      c.options = c.options.map(function (o) { return cm(o.label); });
      var rule = function (steps) { var v = { type: 'ruler', from: a, to: b, max: 12 }; if (steps) v.steps = true; return v; };
      var q = tx({ da: 'Hvor lang er blyanten?', en: 'How long is the pencil?' }, L), h = tx({ da: 'Tæl centimeterne fra den ene ende til den anden.', en: 'Count the centimetres from one end to the other.' }, L);
      return {
        ui: 'choice', prompt: q, say: q, visual: rule(), choice: c,
        how: [H(U, L, h, rule(true), h), H(U, L, a ? b + ' ' + MINUS + ' ' + a + ' = ' + p.n + ' cm' : p.n + ' cm', rule(true), tx({ da: 'Så lang er blyanten.', en: 'That is how long the pencil is.' }, L))],
        praise: praise1(U, L), key: { type: 'ruler' }
      };
    }
  });

  // t56, class 3: chance: a bag of balls, and which colour is most likely, least likely or not possible
  step({
    id: 't56', grade: 3, name: { da: 'Hvad er mest sandsynligt?', en: 'What is most likely?' },
    pick: function (U, L, E) {
      var f = U.pick(E ? ['most', 'most', 'none'] : ['most', 'least', 'none']), c = U.sample([0, 1, 2, 3], 4), n = E ? [U.int(5, 6), U.int(1, 2), 3] : U.sample([1, 2, 3, 4, 5], 3);
      var balls = []; n.forEach(function (k, i) { for (var j = 0; j < k; j++) balls.push(c[i]); });
      return { f: f, b: U.shuffle(balls), z: c[3] };
    },
    key: function (p) { return p.f + ':' + p.b.join('') + ':' + p.z; },
    same: function (p) { return 'bag:' + p.f + p.b.slice().sort().join('') + p.z; },
    make: function (p, L, U) {
      var cnt = [0, 0, 0, 0]; p.b.forEach(function (c) { cnt[c]++; });
      var inBag = [0, 1, 2, 3].filter(function (c) { return cnt[c]; }).sort(function (x, y) { return cnt[y] - cnt[x]; }), r = p.f === 'most' ? inBag[0] : p.f === 'least' ? inBag[2] : p.z;
      var wr = p.f === 'none' ? U.sample(inBag, 2) : inBag.filter(function (c) { return c !== r; }), ball = function (c) { return { visual: { type: 'bag', balls: [c], one: true } }; };
      var Q = { most: { da: 'Du tager én uden at kigge. Hvad er mest sandsynligt?', en: 'You take one without looking. What is most likely?' },
        least: { da: 'Du tager én uden at kigge. Hvad er mindst sandsynligt?', en: 'You take one without looking. What is least likely?' },
        none: { da: 'Hvilken farve kan du ikke få?', en: 'Which colour is not possible?' } };
      var E2 = { most: { da: 'Den farve er der flest af.', en: 'There are most of that colour.' }, least: { da: 'Den farve er der færrest af.', en: 'There are fewest of that colour.' }, none: { da: 'Den farve er der ingen af.', en: 'That colour is not there at all.' } };
      var h = tx({ da: 'Tæl kuglerne i hver farve.', en: 'Count the balls of each colour.' }, L), q = tx(Q[p.f], L);
      return {
        ui: 'choice', prompt: q, say: q, visual: { type: 'bag', balls: p.b }, choice: U.choice(ball(r), wr.map(ball), 3),
        how: [H(U, L, h, { type: 'bag', balls: p.b, sort: true }, h), H(U, L, tx(E2[p.f], L), { type: 'bag', balls: [r], one: true })],
        praise: praise1(U, L), key: { type: 'bag', f: p.f }
      };
    }
  });

  // t57, class 3: round to the nearest ten, later to the nearest hundred; a number in the middle is never asked
  step({
    id: 't57', grade: 3, name: { da: 'Afrund tal', en: 'Round numbers' },
    pick: function (U, L, E) {
      var by = E ? 10 : U.pick([10, 100]), n = by === 100 ? U.int(110, 890) : U.int(11, E ? 98 : 989);
      return n % by === 0 || n % by === by / 2 || (by === 100 && Math.abs(n % 100 - 50) < 5) ? null : { n: n, by: by };
    },
    key: function (p) { return p.n + '~' + p.by; },
    make: function (p, L, U) {
      var lo = Math.floor(p.n / p.by) * p.by, hi = lo + p.by, ans = p.n - lo < hi - p.n ? lo : hi, ten = p.by === 10;
      var q = ten ? tx({ da: 'Hvilken tier er tættest på?', en: 'Which ten is closest?' }, L) : tx({ da: 'Hvilket hundredetal er tættest på?', en: 'Which hundred is closest?' }, L);
      return {
        ui: 'choice', prompt: q, say: q, visual: big(p.n),
        choice: U.numChoice(ans, [ans === lo ? hi : lo, ans === lo ? lo - p.by : hi + p.by], L, 3, { step: p.by, min: 0 }),
        how: [H(U, L, lo + ' … ' + p.n + ' … ' + hi, { type: 'line', min: lo, max: hi, marks: [lo, hi], at: p.n }, tx({ da: 'Find tallet på tallinjen.', en: 'Find the number on the number line.' }, L)),
          H(U, L, tx({ da: '{n} er tættest på {a}.', en: '{n} is closest to {a}.' }, L, { n: p.n, a: ans }), { type: 'line', min: lo, max: hi, marks: [lo, hi], at: p.n }, tx({ da: 'Vælg den ende, der er tættest på.', en: 'Choose the end that is closest.' }, L))],
        praise: praise1(U, L), key: { type: 'round', by: p.by }
      };
    }
  });

  /* ---------------- ladder order: easiest first inside each class ---------------- */
  // Slice 4 put the class 0 pack in among the class 0 steps; a save finds its step by id, so nobody moves.
  // Slice 11 put six class 1 steps (t39 to t44) in after t05; the old class 1 steps keep their order after them.
  // Slice 14 put five number-sense steps (t45 to t49) in after t07, before the two by-heart steps (Steve 2026-12-03: at
  // 70% right a child needed about 900 answers to reach them after t44, about 230 after t07; slice-14.md question 1).
  // Slice 15 put t51 (corners and edges) after t49 and t50 (use what you know) right after t11 (slice-15.md point 3).
  var ORDER = ['t01', 't36', 't37', 't38', 't02', 't03', 't52', 't58', 't04', 't05',
    't39', 't40', 't06', 't07',
    't45', 't46', 't47', 't48', 't49', 't51',
    't41', 't42', 't43', 't44',
    't18', 't08', 't11', 't50', 't34', 't09', 't10',
    't12', 't17', 't54', 't13', 't35', 't53', 't55', 't19', 't14', 't15', 't16',
    't20', 't57', 't22', 't56', 't25', 't23', 't24',
    't26', 't21', 't27', 't28', 't29',
    't30', 't31', 't32', 't33'];
  var byId = {};
  steps.forEach(function (s) { byId[s.id] = s; });
  if (ORDER.length !== steps.length || ORDER.some(function (id) { return !byId[id]; })) throw new Error('tal: ORDER does not match the steps');
  steps = ORDER.map(function (id) { return byId[id]; });

  var api = { steps: steps };
  G.Content.tal = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
