/* "Hvem er det?": a small listening game in the Gromodex. A true thing about an animal is read aloud (data/facts.js), and the
   child taps the one of three friends it is about. Five in a row, then the five stand together and hop. It asks him to
   remember what his friends have told him, needs no reading, and gives no power, so it is played for its own sake.
   When it goes well the friends hide as shadows, and the right one bursts into colour: he has to know what the animal looks like.
   A wrong shadow also shows who it was. Three steps up and down, as in the other small games. Check: node test/guess.cjs.
   Opened by the round button in the Gromodex once he has three friends it can ask about. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, last = [], kept = {};
  G.i18n.add({ da: { 'guess.head': 'Hvem er det?', 'play.again': 'Igen' }, en: { 'guess.head': 'Who is it?', 'play.again': 'Again' } });
  // left out: those whose picture does not show what the fact is about, or where a friend beside it would fit as well
  var OUT = ' mosli lygti mudmon ispi iglo icedrag jokulo golem skydrag lindworm ildrak lavaslug magnox korallon vaetto kelpie ';
  // never side by side: a child can not be sure which one is meant
  var ALIKE = [['crabbi', 'crabking', 'lobster', 'boksi'], ['isbo', 'karlo', 'wolverine'], ['obsi', 'sabre', 'lyno', 'griffin'], ['raptor', 'trex', 'kluppo', 'trikko', 'anky', 'plesio', 'ptero'],
    ['glodi', 'krysto', 'boblo', 'cham', 'anky'], ['bull', 'boffo'], ['raven', 'eagle', 'maagi', 'spurvo', 'phoenix', 'lunni', 'tordi'], ['snowman', 'yeti'], ['eel', 'snake', 'hydri'], ['aggo', 'treant'], ['gnisti', 'kogli'], ['hippo', 'rhino'], ['ondi', 'svaerdo', 'orca', 'narli', 'kobbi', 'walrus']];
  // as shadows these are too close as well: only the colours tell them apart
  var SHADES = [['husky', 'rimo', 'obsi', 'sabre', 'lyno', 'hyena', 'wolverine', 'griffin', 'pandi', 'vasko', 'solsi', 'kvisti'], ['isbo', 'boar', 'bull', 'boffo', 'hippo', 'rhino', 'mammoth', 'trikko', 'kulli', 'gnisti', 'kogli', 'turtle'],
    ['spirri', 'elko', 'halmo', 'kulli'], ['paddo', 'krysto', 'glodi', 'boblo'], ['gorro', 'yeti', 'treant', 'isbo'], ['myro', 'blinko', 'mantis', 'skarabo', 'boksi', 'lobster'], ['pusto', 'lovi', 'boblo'], ['octo', 'gopla']];
  // their shadow does not tell what they are (a cloud, a corn cob), so they are never asked about as shadows
  var NO_SHADE = ' regni skyggo papiro popko halmo tandro aggo trilox snappo ';
  // three steps for each class. n: how many to choose from, shade: they are shadows. Everyone starts by seeing them
  var LADDER = [[{ n: 3 }, { n: 3 }, { n: 3, shade: true }], [{ n: 3 }, { n: 3, shade: true }, { n: 4, shade: true }]];
  function pair(l, a, b) { return l.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }
  function alike(a, b, shade) { return pair(ALIKE, a, b) || (!!shade && pair(SHADES, a, b)); }
  function pool() { return G.DEX_ORDER.filter(function (id) { return G.isCaught(id) && G.facts && G.facts[id] && OUT.indexOf(' ' + id + ' ') < 0; }); }
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  // one question: who it is about, and three or four to choose from, or null. With few friends it falls back to three
  function round(done, st) {
    st = st || LADDER[0][0];
    var all = pool(), left = mix(all.filter(function (id) { return done.indexOf(id) < 0 && !(st.shade && NO_SHADE.indexOf(' ' + id + ' ') >= 0); }));
    left.sort(function (a, b) { return (last.indexOf(a) >= 0) - (last.indexOf(b) >= 0); }); // not the same ones as last time
    for (var i = 0; i < left.length; i++) {
      var others = besides(left[i], mix(all), st.n - 1, st.shade);
      if (others) return { id: left[i], three: mix([left[i]].concat(others)), shade: !!st.shade };
    }
    return st.n > 3 ? round(done, { n: 3, shade: st.shade }) : st.shade ? round(done) : null;
  }
  // so many others that are not like it and not like each other, or null
  function besides(id, all, n, shade) {
    var ok = all.filter(function (x) { return x !== id && !alike(id, x, shade); });
    function more(got, from) {
      if (got.length === n) return got;
      for (var i = from; i < ok.length; i++) if (!got.some(function (g) { return alike(g, ok[i], shade); })) { var r = more(got.concat(ok[i]), i + 1); if (r) return r; }
      return null;
    }
    return more([], 0);
  }
  // The small games that can be opened from anywhere: G.smallButton('vippe', 'camp') is the button of one, ready to place, or
  // null when he cannot play it yet; its home button leads back to the screen named second. The class only draws the button
  // and sets its corner: a shared play place can give left, bottom and position its own values.
  G.smallGames = G.smallGames || [];
  G.smallButton = function (id, back, can) {   // can: a function that says if a tap counts right now
    var g = G.smallGames.filter(function (x) { return x.id === id; })[0]; if (!g || !g.ready()) return null;
    var b = G.el('button', g.cls, g.icon); b.type = 'button'; b.dataset.act = 'play-' + id; b.setAttribute('aria-label', G.t(g.label));
    G.tap(b, function () { if (!can || can()) G.go(id, { back: back }); }, 'open'); return b;
  };
  G.guess = { ready: function () { return !!round([]); }, round: round, pool: pool, ladder: LADDER, alike: alike };
  (G.smallGames = G.smallGames || []).push({ id: 'guess', cls: 'gs-open', icon: G.icon('speaker') + '<b>?</b>', label: 'guess.head', ready: G.guess.ready });

  function ask() {
    var q = S.q = round(S.done, LADDER[S.grade][S.step]); S.slip = 0;
    if (!q || S.done.length >= ROUNDS) { finish(); return; }
    if (S.log) S.log.ask();
    S.busy = false; S.row.innerHTML = ''; S.row.classList.toggle('is-four', q.three.length > 3); S.text.textContent = G.facts[q.id];
    q.three.forEach(function (id, i) {
      var form = G.formId(G.profile, id), b = G.el('button', 'gs-pick pop-in ' + (q.shade ? 'is-shade' : G.tierClass(form))); b.type = 'button';
      b.style.animationDelay = i * 0.09 + 's'; b.dataset.act = 'guess-' + id; b.setAttribute('aria-label', q.shade ? '?' : G.creatures[form].name);
      b.appendChild(G.picture(form, '', true)); b.appendChild(G.el('span', 'gs-name', G.creatures[form].name));
      G.tap(b, function () { pick(id, b); }, 'none');
      S.row.appendChild(b);
    });
    G.say((S.done.length ? '' : G.t('guess.head') + ' ') + G.facts[q.id]);
  }
  function pick(id, b) {
    if (S.busy || b.classList.contains('is-no')) return;
    if (S.q.shade) b.classList.add('was-shade'); b.classList.remove('is-shade'); b.classList.add(G.tierClass(G.formId(G.profile, id)));   // out of the shadow, right or wrong
    if (id !== S.q.id) { S.slip++; b.style.animationDelay = ''; b.classList.remove('pop-in'); b.classList.add('is-no'); G.sfx('miss'); G.say(G.facts[S.q.id], { cut: true }); return; }
    S.busy = true; b.classList.add('is-yes'); G.sfx('right'); G.say(G.creatures[G.formId(G.profile, id)].name + '.', { cut: true });
    S.done.push(id); S.stars.children[S.done.length - 1].classList.add('on');
    var prevStep = S.step;
    if (S.slip === 0) S.step = Math.min(2, S.step + 1); else if (S.slip > 1 || S.low) S.step = Math.max(0, S.step - 1);   // down after two misses, also when they come one at a time
    S.low = S.slip > 0;
    kept[G.profile.id + ':' + S.grade] = S.step;
    if (S.log) S.log.round({ grade: S.grade, step: prevStep, step_after: S.step, slips: S.slip });
    if (S.q.shade) wake(b, G.formId(G.profile, id));
    [].forEach.call(S.row.children, function (x) { if (x !== b) x.classList.add('is-off2'); });
    var my = S; S.timer = setTimeout(function () { if (S === my) ask(); }, G.fast ? 60 : S.q.shade ? 2300 : 1500);
  }
  // the right shadow: its happy picture, and its cry once its name is said
  function wake(b, form) {
    var o = G.creaturePoses(form), im = b.querySelector('img'), my = S;
    if (o && o.happy && im) { var n = new Image(); n.onload = function () { im.src = n.src; }; n.src = o.happy; }
    S.cry = setTimeout(function () { if (S === my) G.cry(form); }, G.fast ? 10 : 850);
  }
  function finish() { var b = S.back; last = S.done.slice(); S.busy = true; if (S.log) S.log.end(true); S.row.remove(); S.text.textContent = ''; G.playEnd(S.root, S.done, function () { G.go('guess', { back: b, again: true }); }); }
  // the end of a small game (also the seesaw, vippe.js): the friends he played with hop and can be tapped, the stars stay, and one button for again
  G.playEnd = function (root, ids, again) {
    root.classList.add('gs-done'); var row = G.el('div', 'gs-row');
    ids.forEach(function (id, i) {
      var form = G.formId(G.profile, id), w = G.el('button', 'gs-hop'); w.type = 'button'; w.dataset.act = 'play-friend-' + id; w.style.animationDelay = i * 0.12 + 's'; w.setAttribute('aria-label', G.creatures[form].name);
      w.appendChild(G.picture(form)); w.appendChild(G.el('span', 'gs-name', G.creatures[form].name)); row.appendChild(w);
      // a tap: its name comes up and is said, and then its cry. One at a time
      G.tap(w, function () {
        [].forEach.call(row.children, function (x) { x.classList.remove('is-up'); }); void w.offsetWidth; w.classList.add('is-up'); G.say(G.creatures[form].name + '.', { cut: true });
        clearTimeout(row._cry); row._cry = setTimeout(function () { if (row.isConnected) G.cry(form); }, G.fast ? 10 : 850);
      }, 'none');
    });
    root.appendChild(row);
    var b = G.el('button', 'gs-open gs-again', G.icon('again')); b.type = 'button'; b.dataset.act = 'play-again'; b.setAttribute('aria-label', G.t('play.again'));
    G.tap(b, again); root.appendChild(b); G.sfx('win');
  };
  G.playStars = function (root, n) {
    var s = G.el('div', 'gs-stars'); for (var i = 0; i < n; i++) s.appendChild(G.el('i', '', G.icon('star'))); root.appendChild(s); return s;
  };
  G.screens.guess = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'dex';
      if (!G.guess.ready()) { G.go(back); return; }
      var g = (G.profile.grade | 0) > 0 ? 1 : 0, st0 = kept[G.profile.id + ':' + g] || 0;
      S = { root: root, back: back, done: [], busy: false, grade: g, step: st0, log: G.miniLog ? G.miniLog('guess', { back: back, grade: g, step: st0, again: !!(params && params.again) }) : null };
      G.music('camp');
      root.appendChild(G.screensNew ? G.el('div', 'bg bg-dex-new') : G.el('div', 'bg bg-camp dex-bg'));
      root.appendChild(G.el('div', 'gs-shade'));
      var say = G.el('button', 'gs-say'); say.type = 'button'; say.dataset.act = 'guess-say'; say.innerHTML = G.icon('speaker') + '<span></span>';
      S.text = say.lastChild; G.tap(say, function () { if (S.q) G.say(G.facts[S.q.id], { cut: true }); }, 'none'); root.appendChild(say);
      S.row = G.el('div', 'gs-row'); root.appendChild(S.row);
      var all = pool(); S.stars = G.playStars(root, Math.min(ROUNDS, all.filter(function (id) { return besides(id, all, 2); }).length));
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); clearTimeout(S.timer); clearTimeout(S.cry); } S = null; if (G.voice && G.voice.stop) G.voice.stop(); }   // a long sentence does not follow him out
  };
})();
