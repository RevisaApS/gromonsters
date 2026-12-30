/* "Hvad mangler?": a friend tells something true, but one word is gone from its sign. He reads the sentence and taps the word that
   belongs. The wrong ones fit the sentence but not the world (an egern does not hide socks), so he has to read for the meaning, and
   may laugh. Then the whole sentence is read aloud. School goal: reading simple texts with understanding (FM-DA, after class 2).
   For classes 1 to 3; class 0 has "Hvem er det?" with the same facts read aloud. A wrong word stands in the sentence for a moment
   ("En blæksprutte har tre cykler") while the friend looks surprised, then it fades; trying
   every word makes the next round easier. No power. Words: src/data/gaps.js, facts:
   src/data/facts.js. Opened from the Gromodex. Check: node test/mangler.cjs. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, kept = {}, last = [];
  G.i18n.add({ da: { 'mangler.head': 'Hvad mangler?' }, en: { 'mangler.head': 'What is missing?' } });
  // three steps for each class. max: the longest sentence in letters, n: how many words to choose from
  var LADDER = [null,
    [{ max: 38, n: 2 }, { max: 42, n: 3 }, { max: 50, n: 3 }],
    [{ max: 50, n: 3 }, { max: 99, n: 3 }, { max: 99, n: 4 }],
    [{ max: 55, n: 3 }, { max: 99, n: 3 }, { max: 99, n: 4 }]
  ];
  function mix(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function pool() { return G.DEX_ORDER.filter(function (id) { return G.isCaught(id) && G.gaps && G.gaps[id] && G.facts[id] && make(id, 2); }); }
  // the sentence round the gap, and the words to choose from
  function make(id, n) {
    var w = G.gaps[id].split(' '), f = G.facts[id], m = new RegExp('(^|[^A-Za-zÆØÅæøåé])' + w[0] + '(?![A-Za-zÆØÅæøåé])').exec(f); if (!m) return null;
    var at = m.index + m[1].length;
    return { id: id, word: w[0], before: f.slice(0, at), after: f.slice(at + w[0].length), words: mix([w[0]].concat(mix(w.slice(1)).slice(0, n - 1))) };
  }
  G.mangler = { make: make, ladder: LADDER, ready: function () { return G.lang === 'da' && !!G.profile && (G.profile.grade | 0) > 0 && pool().length > 2; } };
  (G.smallGames = G.smallGames || []).push({ id: 'mangler', cls: 'gs-open is-fourth', icon: G.icon('gap'), label: 'mangler.head', ready: function () { return G.mangler.ready(); } });

  function head() { G.say(G.t('mangler.head'), { cut: true }); }
  function ask() {
    if (S.done.length >= S.rounds) { last = S.done.slice(); var b = S.back; if (S.log) S.log.end(true); S.box.remove(); G.playEnd(S.root, S.done, function () { G.go('mangler', { back: b, again: true }); }); return; }
    if (S.log) S.log.ask();
    var st = LADDER[S.grade][S.step], left = mix(pool().filter(function (id) { return S.done.indexOf(id) < 0; }));
    left.sort(function (a, b) { return (G.facts[a].length > st.max) - (G.facts[b].length > st.max) || (last.indexOf(a) >= 0) - (last.indexOf(b) >= 0); });
    var q = S.q = make(left[0], st.n), form = G.formId(G.profile, q.id); S.slip = 0; S.busy = false;
    S.pic.className = 'nv-pic mg-pic ' + G.tierClass(form); S.pic.innerHTML = ''; S.pic.appendChild(G.picture(form, '', true));
    S.sign.className = 'mg-sign' + (G.facts[q.id].length > 55 ? ' is-long' : ''); S.sign.innerHTML = '';
    S.gap = G.el('b', 'mg-gap'); S.gap.style.width = Math.max(5, Math.max.apply(null, q.words.map(function (w) { return w.length; }))) * 0.58 + 'em';   // as wide as the longest of the words, so the width never tells
    S.line = G.el('p', ''); S.line.appendChild(document.createTextNode(q.before)); S.line.appendChild(S.gap); S.line.appendChild(document.createTextNode(q.after)); S.sign.appendChild(S.line);
    S.tray.innerHTML = '';
    q.words.forEach(function (w, i) {
      var b = G.el('button', 'mg-word pop-in', w); b.type = 'button'; b.style.animationDelay = i * 0.08 + 's'; b.dataset.act = 'mangler-' + i;
      G.tap(b, function () { pick(w, b); }, 'none'); S.tray.appendChild(b);
    });
    // the sentence first, then the words, so he reads before he taps. A tap on the sentence brings them at once
    S.tray.classList.add('is-wait'); S.gap.classList.add('is-ask'); clearTimeout(S.words); var my = S;
    S.words = setTimeout(function () { if (S === my) words(); }, G.fast ? 0 : Math.min(2600, 900 + G.facts[q.id].length * 28));
    if (!S.done.length) head();
  }
  function words() { clearTimeout(S.words); S.tray.classList.remove('is-wait'); S.gap.classList.remove('is-ask'); }
  // a silly word goes into the sentence for a moment, so he can read what it says now, and the friend looks surprised
  function silly(w) {
    clearTimeout(S.odd); S.gap.textContent = w; S.gap.classList.remove('is-silly'); void S.gap.offsetWidth; S.gap.classList.add('is-silly'); S.pic.classList.remove('is-odd'); void S.pic.offsetWidth; S.pic.classList.add('is-odd'); pose('hurt');
    var my = S; S.odd = setTimeout(function () { if (S === my && !S.busy) { clear(); pose(''); } }, G.fast ? 30 : 1900);
  }
  function clear() { clearTimeout(S.odd); S.gap.textContent = ''; S.gap.classList.remove('is-silly'); S.pic.classList.remove('is-odd'); }
  // another picture of the friend, '' is the usual one. A late one never lands on the next friend
  function pose(name) {
    var im = S.pic.querySelector('img'), o = G.creaturePoses(G.formId(G.profile, S.q.id)); if (!im) return;
    if (!im._usual) im._usual = im.src; im._want = name;
    if (!name || name === 'happy') im.src = im._usual;   // never surprised while he is right, also when the happy picture is slow or missing
    if (name && o && o[name]) { var n = new Image(); n.onload = function () { if (im._want === name) im.src = n.src; }; n.src = o[name]; }
  }
  function pick(w, b) {
    if (S.busy || b.classList.contains('is-no')) return;
    b.style.animationDelay = ''; b.classList.remove('pop-in');
    if (w !== S.q.word) { S.slip++; b.classList.add('is-no'); b.disabled = true; G.sfx('miss'); silly(w); return; }
    clear(); pose('happy');
    S.busy = true; b.classList.add('is-used'); S.gap.textContent = w; S.gap.style.width = 'auto'; S.gap.classList.add('is-in'); S.sign.classList.add('is-done');
    S.pic.classList.add('is-happy'); G.sfx('right'); S.done.push(S.q.id); S.stars.children[S.done.length - 1].classList.add('on');
    // two clean ones in a row make it harder, trying every word makes it easier
    var prevStep = S.step;
    S.clean = S.slip ? 0 : S.clean + 1;
    if (S.clean > 1) { S.step = Math.min(2, S.step + 1); S.clean = 0; } else if (S.slip > S.q.words.length - 2) S.step = Math.max(0, S.step - 1);
    kept[G.profile.id + ':' + S.grade] = S.step;
    if (S.log) S.log.round({ grade: S.grade, step: prevStep, step_after: S.step, slips: S.slip });
    G.say(G.facts[S.q.id], { cut: true });
    // the next one when the sentence has been read; at least long enough to see it
    var my = S, go = function () { if (S === my) ask(); }, wait = G.fast ? 60 : 1800;
    S.timer = setTimeout(function () { if (S !== my) return; if (!G.fast && G.voice && G.voice.idle) G.voice.idle(9000).then(function () { S === my && (S.timer = setTimeout(go, 500)); }, go); else go(); }, wait);
  }
  G.screens.mangler = {
    enter: function (root, params) {
      if (!G.profile) { G.go('title'); return; }
      var back = (params && params.back) || 'dex';
      if (!G.mangler.ready()) { G.go(back); return; }
      var g = Math.max(1, Math.min(3, G.profile.grade | 0)), st0 = kept[G.profile.id + ':' + g] || 0;
      S = { root: root, back: back, grade: g, step: st0, done: [], clean: 0, rounds: Math.min(ROUNDS, pool().length), log: G.miniLog ? G.miniLog('mangler', { back: back, grade: g, step: st0, again: !!(params && params.again) }) : null };
      G.music('camp');
      root.appendChild(G.screensNew ? G.el('div', 'bg bg-dex-new') : G.el('div', 'bg bg-camp dex-bg')); root.appendChild(G.el('div', 'gs-shade'));
      S.box = G.el('div', 'mg-box'); root.appendChild(S.box);
      S.pic = G.el('div', 'nv-pic mg-pic'); S.box.appendChild(S.pic);
      S.sign = G.el('div', 'mg-sign'); S.box.appendChild(S.sign); S.sign.addEventListener('click', function () { if (S) words(); });
      S.tray = G.el('div', 'mg-tray'); S.box.appendChild(S.tray);
      S.stars = G.playStars(root, S.rounds);
      G.homeButton(root, function () { G.go(back); });
      ask();
    },
    exit: function () { if (S) { if (S.log) S.log.end(false); clearTimeout(S.timer); clearTimeout(S.odd); clearTimeout(S.words); } S = null; if (G.voice && G.voice.stop) G.voice.stop(); }   // a long sentence does not follow him out
  };
})();
