/* The encounter (milestone-1.md, storyboard version 4): wear down a wild Gromonster's life with tasks, watch how it
   thinks on its turn (it is always right), win its trust, make it a friend. Every hit and life bar comes from the two power numbers.
   G.Battle.start(root, {wildId, partnerId, regionId, mode, brain, today, onDone}) -> {destroy()}
   G.Battle.robot = {state(), answer('right'|'wrong'), strike(), next(), quit()}
   Every delay goes through G.wait (fast for robots) and nothing waits on a creature's own events,
   so a slow or missing picture can never hang a battle. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/src\/battle\.js.*$/, '') : ''; })();

  var STR = {
    da: {
      'b.appears': 'En vild {name} dukker op!', 'b.breakShield': 'Knus skjoldet med dine kræfter!', 'b.super': 'Super!', 'b.idk': 'Ved ikke',
      'b.strike': 'Kraftslag', 'b.strikeReady': 'Dit kraftslag er klar! Tryk på det når du vil.', 'b.shows': '{name} viser dig hvordan', 'b.follow': 'Følg lyset',
      'b.thatsIt': 'Flot!', 'b.wildTurn': '{name} angriber!', 'b.calm': '{name} er faldet til ro. Vis den at du er en ven.',
      'b.heartIntro': 'Skjoldet er væk! Nu skal den lære at stole på dig.', 'b.kinder': 'Prøv det mest venlige svar.', 'b.friend': '{name} er blevet din ven!',
      'b.trained': 'Flot træning!', 'b.bye': 'Vi ses!', 'b.slip': '{name} smutter væk. Den kommer igen i morgen.',
      'b.slipTrain': '{name} trænger til en pause. I kan træne igen senere.', 'b.newFriend': 'Ny ven!', 'b.nextTime': 'Det lykkes næste gang!',
      'b.keep': 'Du beholder alt det du har fået.', 'b.sparks': 'Gnister', 'b.shield': 'Skjold', 'b.stars': 'Rigtigt i første forsøg', 'b.toCamp': 'Til lejren',
      'b.quitAsk': 'Vil du stoppe kampen?', 'b.quitYes': 'Ja, stop', 'b.quitNo': 'Spil videre', 'b.again': 'Hør igen', 'b.next': 'Videre',
      'b.energy': 'Energi', 'b.charge': 'Kraft', 'b.home': 'Hjem', 'b.holdOn': '{name} klarer den!', 'b.heal': 'Du huskede det! +1 energi', 'b.feelToo': 'Sådan kan man også have det.', 'b.addedDex': 'Nu er den i din Gromodex',
      'b.plusXp': '+1 styrke', 'b.xpTeam': '+{n} styrke til holdet', 'b.level': 'Level {n}', 'b.team': 'Dit hold',
      'b.judge': 'Er det rigtigt?', 'b.superAsk': 'Superslag?', 'b.goodEye': 'Godt set!', 'b.yes': 'Rigtigt', 'b.no': 'Forkert', 'b.showMe': 'Vis mig',
      'b.tryAgain': 'Prøv igen', 'b.life': 'Liv', 'b.kraft': 'Power', 'b.superYes': 'Superslag', 'b.superNo': 'Nej tak', 'b.xpGain': '+{n} power', 'b.turnOf': '{name}s tur', 'b.thinks': '{name} tænker', 'b.marks': '{a} af {b} rigtige selv'
    },
    en: {
      'b.appears': 'A wild {name} appears!', 'b.breakShield': 'Break its shield with your powers!', 'b.super': 'Super!', 'b.idk': "I don't know",
      'b.strike': 'Power strike', 'b.strikeReady': 'Your power strike is ready! Tap it when you want.', 'b.shows': '{name} shows how', 'b.follow': 'Follow the glow',
      'b.thatsIt': "That's it!", 'b.wildTurn': '{name} attacks!', 'b.calm': '{name} is calm now. Show it you are a friend.',
      'b.heartIntro': 'The shield is gone! Now win its trust.', 'b.kinder': 'Try the kindest choice.', 'b.friend': '{name} is your friend now!',
      'b.trained': 'Well trained!', 'b.bye': 'See you!', 'b.slip': '{name} slips away. It will come back tomorrow.',
      'b.slipTrain': '{name} wants to rest now. You can train again later.', 'b.newFriend': 'New friend!', 'b.nextTime': 'Next time!',
      'b.keep': 'You keep everything you earned.', 'b.sparks': 'Sparks', 'b.shield': 'Shield', 'b.stars': 'Right first time', 'b.toCamp': 'To camp',
      'b.quitAsk': 'Do you want to stop the battle?', 'b.quitYes': 'Yes, stop', 'b.quitNo': 'Keep playing', 'b.again': 'Hear again', 'b.next': 'Next',
      'b.energy': 'Energy', 'b.charge': 'Charge', 'b.home': 'Home', 'b.holdOn': '{name} holds on!', 'b.heal': 'You remembered! +1 energy', 'b.feelToo': 'It can feel that way too.', 'b.addedDex': 'Added to your Gromodex',
      'b.plusXp': '+1 strength', 'b.xpTeam': '+{n} strength for the team', 'b.level': 'Level {n}', 'b.team': 'Your team',
      'b.judge': 'Is it right?', 'b.superAsk': 'Super hit?', 'b.goodEye': 'Good eye!', 'b.yes': 'Right', 'b.no': 'Wrong', 'b.showMe': 'Show me',
      'b.tryAgain': 'Try again', 'b.life': 'Life', 'b.kraft': 'Power', 'b.superYes': 'Super hit', 'b.superNo': 'No thanks', 'b.xpGain': '+{n} power', 'b.turnOf': "{name}'s turn", 'b.thinks': '{name} is thinking', 'b.marks': '{a} of {b} right by himself'
    }
  };
  if (G.i18n && G.i18n.add) G.i18n.add(STR);

  function t(k, v) {
    var s;
    if (G.t) { s = G.t(k, v); if (s && s !== k) return s; }
    s = (STR[G.lang] || STR.en)[k] || STR.en[k] || k;
    return s.replace(/\{(\w+)\}/g, function (m, n) { return v && v[n] != null ? v[n] : m; });
  }
  function el(tag, cls, html, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    if (parent) parent.appendChild(e);
    return e;
  }
  function txt(tag, cls, text, parent) { var e = el(tag, cls, null, parent); e.textContent = text == null ? '' : String(text); return e; }
  function still() { return document.documentElement.classList.contains('still'); }
  function sfx(n) { try { if (G.audio && G.audio.sfx) G.audio.sfx(n); } catch (e) { /* never let sound break a battle */ } }
  function music(n) { try { if (G.audio && G.audio.music) G.audio.music(n); } catch (e) { /* idem */ } }
  function say(s, opt) { try { if (s && G.say) G.say(s, opt); } catch (e) { /* voice is optional */ } }
  function fx(name) {
    var args = Array.prototype.slice.call(arguments, 1);
    try { if (G.fx && G.fx[name]) return G.fx[name].apply(G.fx, args); } catch (e) { console.error('fx.' + name, e); }
    return null;
  }
  function rawWait(ms) { return G.wait ? G.wait(ms) : new Promise(function (r) { setTimeout(r, ms); }); }
  function pick(a) { return G.pick ? G.pick(a) : a[Math.floor(Math.random() * a.length)]; }
  function loc(v) { return v && typeof v === 'object' ? (v[G.lang] || v.en || v.da || '') : (v || ''); }

  var ELEM = {
    leaf: { kind: 'leaf', color: '#7ad63a' }, fire: { kind: 'ember', color: '#ff8a2a' },
    water: { kind: 'drop', color: '#49c6f5' }, plain: { kind: 'star', color: '#ffd166' }
  };
  var ICON = {
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.2L12 4l8.5 7.2M6 9.6V20h4.4v-5.4h3.2V20H18V9.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    speak: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5h3.5L12.5 5v14l-5-4.5H4z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    bolt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.6 2.5L4.8 13.4h6.1l-1.5 8.1 8.8-11h-6.1z" fill="currentColor" stroke="#0b1430" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h12.5M12.5 6.5L18 12l-5.5 5.5" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    spark: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.8c.7 5 2.2 7.3 8.6 10.2-6.4 2.9-7.9 5.2-8.6 10.2-.7-5-2.2-7.3-8.6-10.2 6.4-2.9 7.9-5.2 8.6-10.2z" fill="currentColor" stroke="#0b1430" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    hex: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l8.5 4.9v9.8L12 21.8l-8.5-4.9V7.1z" fill="currentColor" stroke="#0b1430" stroke-width="1.8" stroke-linejoin="round"/><path d="M12 5.6l5.5 3.2" stroke="rgba(255,255,255,.75)" stroke-width="1.8" stroke-linecap="round"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" fill="currentColor" stroke="#0b1430" stroke-width="1.6" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.2 15 3.2 8.9A4.6 4.6 0 0112 6.6a4.6 4.6 0 018.8 2.3c0 6.1-8.8 11.6-8.8 11.6z" fill="currentColor" stroke="#0b1430" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    wave: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M20 30V14a4 4 0 018 0v12-16a4 4 0 018 0v16-12a4 4 0 018 0v16-8a4 4 0 018 0v16c0 11-7 18-18 18h-2c-7 0-11-3-15-9l-8-12a4 4 0 016-5z" fill="#ffd9b3" stroke="#0b1430" stroke-width="3.5" stroke-linejoin="round"/><path d="M6 14q-3 6 0 12M12 8q-4 9 0 18" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4.5C6.5 3.4 9.4 3.6 12 5.2c2.6-1.6 5.5-1.8 8-.7v14.8c-2.5-1.1-5.4-.9-8 .7-2.6-1.6-5.5-1.8-8-.7z" fill="#ffd34d" stroke="#0b1430" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 5.2v14.8" stroke="#0b1430" stroke-width="1.7"/></svg>',
    up: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l7.6 8.2h-4.5v9.4H8.9v-9.4H4.4z" fill="currentColor" stroke="#0b1430" stroke-width="1.9" stroke-linejoin="round"/></svg>',
    again: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7 7 0 1 0 2.1-5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><path d="M4 3.5v5h5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.8l5 5L19.5 6.6" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cross: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
    guard: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.4l8 3v6.2c0 5-3.3 8.6-8 10-4.7-1.4-8-5-8-10V5.4z" fill="currentColor" stroke="#0b1430" stroke-width="1.7" stroke-linejoin="round"/></svg>',
    hand: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M24 6c3 0 5 2 5 5v17l2-1c3-1 6 0 7 3l1-1c3-1 6 0 7 3 3-1 6 1 6 4v12c0 9-6 15-15 15h-4c-6 0-10-3-13-8L12 41c-2-3-1-6 2-7 2-1 5 0 6 2l-1-1V11c0-3 2-5 5-5z" fill="#fff" stroke="#0b1430" stroke-width="3.5" stroke-linejoin="round"/></svg>'
  };

  // stage centre of an element; CORE's G.stageXY when present
  function xy(e) {
    if (G.stageXY) { try { var p = G.stageXY(e); if (p && isFinite(p.x)) return p; } catch (er) { /* fall through */ } }
    var st = document.getElementById('stage') || document.body, sr = st.getBoundingClientRect(), k = sr.width / (st.offsetWidth || sr.width || 1) || 1, r = e.getBoundingClientRect();
    return { x: (r.left - sr.left + r.width / 2) / k, y: (r.top - sr.top + r.height / 2) / k };
  }

  function hexHue(hex) {
    if (typeof hex !== 'string') return null;
    var s = hex.trim().replace(/^#/, '');
    if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
    if (s.length !== 6) return null;
    var n = parseInt(s, 16);
    if (isNaN(n)) return null;
    var r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d === 0) return null;
    var h = max === r ? ((g - b) / d + (g < b ? 6 : 0)) : max === g ? ((b - r) / d + 2) : ((r - g) / d + 4);
    return h * 60;
  }
  function hueDiff(a, b) {
    var ha = hexHue(a), hb = hexHue(b);
    if (ha == null || hb == null) return 180;
    var d = Math.abs(ha - hb) % 360;
    return d > 180 ? 360 - d : d;
  }
  function pickColors(pc, wc) {
    var pe = ELEM[pc && pc.element] || ELEM.plain;
    var we = ELEM[wc && wc.element] || ELEM.plain;
    var pCol = (pc && pc.color) || pe.color;
    var wCol = (wc && wc.color) || we.color;
    if (hueDiff(pCol, wCol) < 35 && wc && wc.color2) wCol = wc.color2;
    return { p: pCol, w: wCol };
  }

  function creature(id) {
    var c = (G.creatures || {})[id] || {};
    return { id: id, name: loc(c.name) || (id ? id.charAt(0).toUpperCase() + id.slice(1) : '?'), element: c.element || 'plain', power: c.power || 'tal', region: c.region, color: c.color || null, color2: c.color2 || null };
  }
  function mount(host, id, flip, extra) {
    var m = null;
    var opts = { flip: flip, interactive: true };
    if (extra) {
      if (extra.light) opts.light = extra.light;
      if (extra.noShadow) opts.noShadow = true;
      if (extra.hopScale != null) opts.hopScale = extra.hopScale;
      if (extra.noHappySpin) opts.noHappySpin = true;
      if (extra.hurtFlash) opts.hurtFlash = extra.hurtFlash;
      if (extra.onRig) opts.onRig = extra.onRig;
    }
    try { if (G.Creature && G.Creature.mount) m = G.Creature.mount(host, id, opts); } catch (e) { console.error('Creature.mount', id, e); }
    if (m) return m;
    // last resort: a plain picture, so a battle never stops for want of a creature host
    host.innerHTML = '<img class="bt-fallback" alt="" src="' + BASE + 'assets/creatures/' + id + '.webp">';
    if (flip) host.style.transform = 'scaleX(-1)';
    var img = host.firstChild; img.onerror = function () { img.remove(); host.classList.add('bt-blob'); };
    var nop = function () {};
    return { attack: nop, hit: nop, hop: nop, happy: nop, grow: nop, sleep: nop, wake: nop, on: nop, destroy: function () { host.innerHTML = ''; }, el: host };
  }
  function callM(m, name) { try { if (m && typeof m[name] === 'function') m[name](); } catch (e) { console.error('creature.' + name, e); } }

  /* ---------- answers worked out here too, so the how and the robot never depend on one source ---------- */
  function localSolution(task) {
    var u = task.ui;
    if (u === 'choice') return task.choice ? task.choice.correct : 0;
    if (u === 'fill') return task.fill ? task.fill.need : 1;
    if (u === 'spell') return task.spell ? String(task.spell.word).toUpperCase() : '';
    if (u === 'breathe') return true;
    // the class 0 pack (slice 4)
    if (u === 'secret') return task.secret ? String(task.secret.word).toUpperCase() : '';
    if (u === 'match') return task.match ? task.match.correct : 0;
    if (u === 'beats') return task.beats ? task.beats.n : 1;
    if (u === 'give' && task.give && task.give.plates === 2) return [task.give.n / 2, task.give.n / 2];   // slice 14, two plates
    if (u === 'give') return task.give ? task.give.n : 1;
    if (u === 'place') return task.place ? task.place.n : 0;   // slice 14, Tallinjen
    if (u === 'shapes') { var it = (task.shapes && task.shapes.items) || [], o = []; it.forEach(function (x, k) { if (x.s === task.shapes.want) o.push(k); }); return o; }
    // Natur og teknik (slice 5)
    if (u === 'test') return task.test ? task.test.correct : 0;
    if (u === 'strings') return task.strings ? task.strings.correct : 0;
    if (u === 'steps') return stepsRow(task.steps);
    if (u === 'build') {
      var b = task.build || {}, tiles = b.tiles || [], n = tiles.length;
      if (b.op === 'product') {
        for (var i = 0; i < n; i++) for (var j = i + 1; j < n; j++) if (tiles[i].v * tiles[j].v === b.target) return [i, j];
        return [];
      }
      var best = null;
      (function dfs(k, sum, path) {
        if (sum === b.target && path.length) { if (!best || path.length < best.length) best = path.slice(); return; }
        if (k >= n || sum > b.target || (best && path.length >= best.length)) return;
        path.push(k); dfs(k + 1, sum + (+tiles[k].v || 0), path); path.pop();
        dfs(k + 1, sum, path);
      })(0, 0, []);
      return best || [];
    }
    return null;
  }
  // a row of arrows that walks him to the berry (src/content/natur.js has the walk): the shortest, or the laid row mended
  function stepsRow(sg) {
    var N = G.Content && G.Content.natur;
    if (!sg || !N) return [];
    if (!sg.row) return N.shortest(sg) || [];
    for (var i = 0; i < sg.row.length; i++) for (var d in N.DIRS) { var r = sg.row.slice(); r[i] = d; if (N.walk(sg, r).ok) return r; }
    return sg.row.slice();
  }
  function localCheck(task, a) {
    var sol = localSolution(task), ok = false;
    if (task.ui === 'build') {
      var b = task.build || {}, tiles = b.tiles || [];
      if (Array.isArray(a)) {
        if (b.op === 'product') ok = a.length === 2 && tiles[a[0]] && tiles[a[1]] && tiles[a[0]].v * tiles[a[1]].v === b.target;
        else ok = a.length > 0 && a.reduce(function (s, i) { return s + (tiles[i] ? +tiles[i].v : 0); }, 0) === b.target;
      }
    } else if (task.ui === 'spell' || task.ui === 'secret') ok = String(a).toUpperCase() === sol;
    else if (task.ui === 'shapes') ok = Array.isArray(a) && a.slice().sort(function (x, y) { return x - y; }).join(',') === sol.join(',');
    else if (task.ui === 'breathe') ok = a === true;
    else if (task.ui === 'give' && task.give && task.give.plates === 2) ok = Array.isArray(a) && a.length === 2 && a[0] === a[1] && a[0] + a[1] === task.give.n;
    else if (task.ui === 'steps') {
      var N = G.Content && G.Content.natur, sg = task.steps;
      ok = !!N && Array.isArray(a) && a.length > 0 && a.length <= sg.max && N.walk(sg, a).ok && (!sg.row || a.filter(function (d, k) { return d !== sg.row[k]; }).length === 1);
    }
    else ok = a === sol;
    return { ok: !!ok, smart: false, smartKey: null, solution: sol };
  }
  function wrongAnswer(task) {
    var u = task.ui;
    if (u === 'choice') { var n = (task.choice.options || []).length; for (var i = 0; i < n; i++) if (i !== task.choice.correct) return i; return undefined; }
    if (u === 'fill') { var f = task.fill; return f.need + 1 <= f.total ? f.need + 1 : f.need > 1 ? f.need - 1 : undefined; }
    if (u === 'spell') {
      var w = String(task.spell.word).toUpperCase(), r = w.split('').reverse().join('');
      if (r !== w) return r;
      var extra = (task.spell.tiles || []).map(function (x) { return String(x).toUpperCase(); }).filter(function (L) { return w.indexOf(L) < 0; })[0];
      return extra ? extra + w.slice(1) : undefined;
    }
    if (u === 'secret') { var sw = String(task.secret.word).toUpperCase(), sr = sw.split('').reverse().join(''); if (sr !== sw) return sr; var sx = (task.secret.tiles || []).filter(function (L) { return sw.indexOf(L) < 0; })[0]; return sx ? sx + sw.slice(1) : undefined; }
    if (u === 'match') return task.match.correct === 0 ? 1 : 0;
    if (u === 'beats') return task.beats.n + 1;
    if (u === 'give' && task.give.plates === 2) return [task.give.n / 2 + 1, task.give.n / 2 - 1];   // every berry used, one plate one more
    if (u === 'give') return task.give.n < task.give.total ? task.give.n + 1 : task.give.n - 1;
    if (u === 'place') return task.place.n < task.place.max ? task.place.n + 1 : task.place.n - 1;   // the spot next to it
    if (u === 'shapes') { var ws = localSolution(task); return ws.slice(1); }
    if (u === 'test') return 1 - task.test.correct;
    if (u === 'strings') return 1 - task.strings.correct;
    if (u === 'steps') {
      // the laid row as it is, or a row of one way only that walks off the grid or into a stone
      var sg = task.steps;
      var N = G.Content && G.Content.natur;
      // a laid row: one arrow changed, to a way that still does not reach the berry (the row unchanged is not handed in)
      if (sg.row) {
        for (var wi = 0; N && wi < sg.row.length; wi++) for (var wd in N.DIRS) {
          if (wd === sg.row[wi]) continue;
          var wrow = sg.row.slice(); wrow[wi] = wd;
          if (!N.walk(sg, wrow).ok) return wrow;
        }
        return undefined;
      }
      for (var dk in { u: 1, r: 1, d: 1, l: 1 }) { var wr = []; for (var q2 = 0; q2 < sg.max; q2++) wr.push(dk); if (N && !N.walk(sg, wr).ok) return wr; }
      return undefined;
    }
    if (u === 'build' && task.build.op !== 'product' && task.build.confirm) {
      // a hidden target is pressed in with "Færdig", so one orb that is not the answer is a real wrong try
      var ct = task.build.tiles || [];
      for (var q = 0; q < ct.length; q++) if (+ct[q].v !== task.build.target) return [q];
    }
    if (u === 'build' && task.build.op === 'product') {
      var tl = task.build.tiles;
      for (var a = 0; a < tl.length; a++) for (var b = a + 1; b < tl.length; b++) if (tl[a].v * tl[b].v !== task.build.target) return [a, b];
    }
    return undefined; // a sum can not be built wrong by tapping: the robot presses "?" instead
  }
  function answerText(task, v) {
    try {
      if (task.ui === 'build') {
        var b = task.build;
        if (b.op === 'product') return v.map(function (i) { return b.tiles[i].v; }).join(' × ');
        return b.target + (b.unit ? ' ' + b.unit : '');
      }
      if (task.ui === 'fill') return String(v);
      if (task.ui === 'spell') return String(v);
      if (task.ui === 'choice') { var o = task.choice.options[v] || {}; return o.label != null && o.label !== '' ? String(o.label) : o.emoji || ''; }
    } catch (e) { /* no text then */ }
    return '';
  }

  /* ---------------- the rules: every number comes from the two power numbers ----------------
     Power is small: 1 for a new Gromonster, one more for every battle it wins. Life is worked out from power
     (lifeOf), and every hit is a share of the hitter's full life, so the same rules hold at power 1 and at power 60. */
  var RULES = {
    life0: 18,        // life at full = life0 + lifeStep for each point of power
    lifeStep: 2,
    hit: 0.20,        // his hit, as a share of his fighter's full life
    wildHit: 0.10,    // the wild one's hit, as a share of its full life. It always lands: the wild one is never wrong
    superHit: 2,      // a super hit does double
    helpHit: 0.05,    // an answer given after help: a quarter of his hit (Steve, 2026-11-22: every task moves the bar; a child who is never right still loses an even battle with one fighter alone, but with two or three on the team he outlasts a wild one of his own power, slowly: Steve accepted this, 2026-11-22. Since wildLife below, 2026-11-29, he often loses even with three)
    introLife: 0.80,  // the first wild one is a little shorter
    wildLife: 1.6,    // in a catch battle a wild one has 1.6 times its life, so a matched fight needs 8 or 9 first-try rights,
                      // not 5 or 6 (Steve, 2026-11-29: "Yes, 1.6 times life"; the boys' battles lasted 1.7 to 2.8 minutes
                      // against 3 to 9). Only its bar grows: its hit stays a share of lifeOf, as today. Not the intro, not training
    streak: 3         // first-try rights in a row that earn the super hit offer
  };
  function part(n, share) { return Math.max(1, Math.round(n * share)); }
  // what is left after a hit: a hit always takes off what it shows, in every battle, the first one too (Steve's play
  // notes 4: the first battle can be lost)
  function lifeAfter(life, hit) { return Math.max(0, (+life || 0) - Math.max(0, +hit || 0)); }
  function lifeOf(kraft) { return RULES.life0 + RULES.lifeStep * Math.max(1, Math.round(+kraft) || 1); }
  // what the wild one's hit costs: a share of lifeOf, never of the longer bar a catch battle gives it
  function wildDamage(wildKraft) { return part(lifeOf(wildKraft), RULES.wildHit); }
  // the wild one's full life bar in each kind of battle
  function wildLifeOf(wildKraft, mode) {
    if (mode === 'intro') return part(lifeOf(wildKraft), RULES.introLife);
    if (mode === 'train') return lifeOf(wildKraft);
    return Math.round(lifeOf(wildKraft) * RULES.wildLife);
  }

  /* ---------------- the battle ---------------- */
  var cur = null;

  function start(root, opts) {
    if (cur) cur.destroy();
    cur = makeBattle(root, opts || {});
    return { destroy: cur.destroy };
  }

  function makeBattle(root, o) {
    var mode = o.mode === 'intro' || o.mode === 'train' ? o.mode : 'catch';
    var brain = o.brain, today = o.today != null ? o.today : (G.today ? G.today() : 0);
    // the team: the fighter first, then the ones who step in when it faints. Each has its own power and life.
    var fighters = (Array.isArray(o.fighters) && o.fighters.length ? o.fighters : [{ id: o.partnerId || 'mosli', baseId: o.partnerId || 'mosli', kraft: 1 }])
      .filter(function (f) { return f && f.id; }).slice(0, 3)
      .map(function (f) { var k = Math.max(1, Math.round(+f.kraft) || 1); return { id: f.id, baseId: f.baseId || f.id, kraft: k, lifeMax: lifeOf(k), life: lifeOf(k), out: false }; });
    var wildKraft = Math.max(1, Math.round(+o.wildKraft) || 1);
    var wildC = creature(o.wildId), partC = creature(fighters[0].id);
    var region = (G.regions || {})[o.regionId || wildC.region] || {};
    var pE = ELEM[partC.element] || ELEM.plain, wE = ELEM[wildC.element] || ELEM.plain;
    var S = {
      phase: 'enter', busy: true, fi: 0, streak: o.streak | 0, xpBy: {}, xp: 0, sparks: 0, records: [], used: {},
      firstTry: 0, tasks: 0, broken: 0, heart: false, done: false, dead: false, result: null, task: null, solution: null, ui: null,
      waiter: null, nextWaiter: null, strikeTold: false, quitOpen: false, lastHit: null
    };
    S.wLifeMax = S.wLife = wildLifeOf(wildKraft, mode);
    function me() { return fighters[S.fi]; }
    // play data (slice 6, src/playlog.js): one id ties this battle's rows together. The log never stops the battle.
    var LOG = { battle: Math.random().toString(36).slice(2, 10), t0: Date.now() };
    function plog(kind, d) { try { if (G.playlog && G.playlog.on) G.playlog.log(kind, Object.assign({ battle: LOG.battle }, d)); } catch (e) { /* ignore */ } }
    function plogTask(kind, task, d) { try { if (G.playlog && G.playlog.on) G.playlog[kind](task, Object.assign({ battle: LOG.battle }, d)); } catch (e) { /* ignore */ } }
    function secsSince(t) { return Math.round((Date.now() - t) / 100) / 10; }
    // where he stands in a topic now (the step id), to log a step up or down
    function stepNow(power) { try { var sm = brain && brain.summary ? brain.summary() : null; return sm && sm[power] ? sm[power].stepId : null; } catch (e) { return null; } }
    function brainRecord(task, res) {
      var before = stepNow(task.power), r = null;
      try { if (brain && brain.record) r = brain.record(task, res); } catch (e) { console.error('brain.record', e); }
      if (r && (r.stepUp || r.stepDown)) plog('step', { topic: task.power, from: before, to: stepNow(task.power), dir: r.stepUp ? 'up' : 'down', by: res.super ? 'super' : 'answers' });
      return r;
    }
    var DEAD = { dead: true };
    function w(ms) { return rawWait(ms).then(function () { if (S.dead) throw DEAD; }); }
    function race(p, ms) { return Promise.race([Promise.resolve(p).catch(function () {}), rawWait(ms)]).then(function () { if (S.dead) throw DEAD; }); }

    // The voice always finishes its line. Before the battle itself brings a new spoken line (a task, a turn, a cheer),
    // it waits here until the one before has ended, so the screen and the voice stay together. At most `max` ms.
    function spoken(max) {
      var v = G.voice;
      if (!v || !v.idle || !v.on || !v.on()) return Promise.resolve();
      return v.idle(max == null ? 8000 : max).then(function () { if (S.dead) throw DEAD; });
    }
    // two tasks that look the same to him count as one, whatever step they came from
    function seen(task) { return !!(S.used[task.id] || (task.sig && S.used[task.sig])); }
    function use(task) { S.used[task.id] = 1; if (task.sig) S.used[task.sig] = 1; }

    /* ---- build the stage ---- */
    root.innerHTML = '';
    var regId = region.id || o.regionId || wildC.region || 'forest';
    var filmOn = !!(G.Film && G.Film.on && G.Film.on(regId));
    var R = el('div', 'bt bt-' + mode + ' bt-reg-' + regId + (filmOn ? ' look-film' : '') + ' is-enter', null, root);
    R.addEventListener('contextmenu', function (e) { e.preventDefault(); }); // a held finger must never open a menu
    var arena = el('div', 'bt-arena', null, R);
    if (!filmOn) arena.style.backgroundImage = 'url("' + BASE + 'assets/bg/' + (region.bg || 'arena-forest') + '.webp")';
    var wcan = el('canvas', 'bt-weather', null, arena); wcan.width = 1280; wcan.height = 470;
    el('div', 'bt-dim', null, R);
    var beam = el('div', 'bt-beam', '<i></i><i></i><i></i>', R);

    function monster(side, c, flip) {
      var wrap = el('div', 'bt-mon bt-' + side, null, R);
      var back = filmOn ? null : el('div', 'bt-back', null, wrap);
      var shadow = el('div', 'bt-shadow', null, wrap);
      var move = el('div', 'bt-move', null, wrap);
      if (filmOn) back = el('div', 'bt-back', null, move);
      var state = el('div', 'bt-state', null, move);
      var host = el('div', 'bt-host', null, state);
      var extra = filmOn && G.Film.creatureOpts ? G.Film.creatureOpts(regId, side, wrap, flip, c.id, BASE) : null;
      var m = mount(host, c.id, flip, extra);
      if (filmOn) {
        wrap._flHandle = m;
        if (wrap._flHopScale != null && m && m.setHopScale) m.setHopScale(wrap._flHopScale);
      }
      return { wrap: wrap, back: back, shadow: shadow, move: move, state: state, host: host, c: c, m: m, landTimer: 0, airTimer: 0, joyTimer: 0 };
    }
    var P = monster('p', partC, false), W = monster('w', wildC, true);
    P.e = pE; W.e = wE;
    function syncColors() {
      var cols = pickColors(partC, wildC);
      if (filmOn && G.Film && G.Film.attackColor) {
        cols.p = G.Film.attackColor(regId, partC, cols.p, cols.w);
        cols.w = G.Film.attackColor(regId, wildC, cols.w, cols.p);
      }
      P.color = cols.p; W.color = cols.w;
    }
    syncColors();

    var idleTimer = 0, idleEndTimer = 0, idleSide = null, idleMoveCls = '', hitActive = false, lastTapAt = nowMs();
    var IDLE_MOVES = ['is-idle-hop', 'is-idle-shake', 'is-idle-lean'];
    function fxLite() { return document.documentElement.classList.contains('fx-lite') || !!(G.fx && G.fx.level <= 1); }
    function onStageTap() { lastTapAt = nowMs(); }
    R.addEventListener('pointerdown', onStageTap, true);

    function clearIdleMove() {
      clearTimeout(idleEndTimer); idleEndTimer = 0;
      if (idleSide && idleMoveCls) idleSide.wrap.classList.remove(idleMoveCls);
      idleSide = null; idleMoveCls = '';
    }
    function stopIdleTimer() { clearTimeout(idleTimer); idleTimer = 0; clearIdleMove(); }
    function sideFreeForIdle(s) {
      var cl = s.wrap.classList;
      return !(cl.contains('is-dizzy') || cl.contains('is-faint') || cl.contains('is-out') || cl.contains('is-low') ||
        cl.contains('is-land') || cl.contains('is-joy') || cl.contains('is-air') || cl.contains('is-air-happy') ||
        cl.contains('is-windup') || cl.contains('is-charge') || cl.contains('is-lunge') || cl.contains('is-lunge-super') ||
        cl.contains('is-hurt') || cl.contains('is-hurt-super') || cl.contains('is-thinking') || cl.contains('is-teach'));
    }
    function scheduleIdle(delayMs) {
      clearTimeout(idleTimer); idleTimer = 0;
      if (S.dead || S.done || G.fast || still() || fxLite()) return;
      var waitMs = delayMs != null ? delayMs : Math.round(5000 + Math.random() * 4000);
      idleTimer = setTimeout(function () {
        idleTimer = 0;
        if (S.dead || S.done || G.fast || still() || fxLite()) return;
        var sinceTap = nowMs() - lastTapAt;
        if (hitActive || !(S.phase === 'task' || S.phase === 'help' || S.phase === 'fix' || S.phase === 'heart')) {
          scheduleIdle(); return;
        }
        if (sinceTap < 1500) {
          scheduleIdle(Math.max(400, 1500 - sinceTap) + Math.round(400 + Math.random() * 1200)); return;
        }
        var order = Math.random() < 0.5 ? [P, W] : [W, P];
        var target = sideFreeForIdle(order[0]) ? order[0] : (sideFreeForIdle(order[1]) ? order[1] : null);
        if (!target) { scheduleIdle(); return; }
        clearIdleMove();
        var cls = pick(IDLE_MOVES);
        idleSide = target; idleMoveCls = cls;
        target.wrap.classList.add(cls);
        idleEndTimer = setTimeout(function () {
          idleEndTimer = 0;
          clearIdleMove();
          scheduleIdle();
        }, cls === 'is-idle-lean' ? 660 : 580);
      }, waitMs);
    }
    function triggerLand(side) {
      if (!side || S.dead || G.fast || still()) return;
      clearTimeout(side.landTimer); side.landTimer = 0;
      side.wrap.classList.remove('is-land');
      void side.wrap.offsetWidth;
      side.wrap.classList.add('is-land');
      side.landTimer = setTimeout(function () {
        side.landTimer = 0;
        if (!S.dead) side.wrap.classList.remove('is-land');
      }, 600);
    }
    function triggerJoy(side) {
      if (!side || S.dead || G.fast || still()) return;
      clearTimeout(side.joyTimer); side.joyTimer = 0;
      side.wrap.classList.remove('is-joy');
      void side.wrap.offsetWidth;
      side.wrap.classList.add('is-joy');
      side.joyTimer = setTimeout(function () {
        side.joyTimer = 0;
        if (!S.dead) side.wrap.classList.remove('is-joy');
      }, 340);
    }
    function airShadow(side, cls, ms) {
      if (!side || S.dead || G.fast || still()) return;
      clearTimeout(side.airTimer); side.airTimer = 0;
      side.wrap.classList.remove('is-air', 'is-air-happy');
      void side.wrap.offsetWidth;
      side.wrap.classList.add(cls);
      side.airTimer = setTimeout(function () {
        side.airTimer = 0;
        if (!S.dead) side.wrap.classList.remove('is-air', 'is-air-happy');
      }, ms);
    }
    function call(m, name) {
      var side = (name === 'hop' || name === 'happy') ? (m === P.m ? P : m === W.m ? W : null) : null;
      if (filmOn && side && G.Film && G.Film.syncHopScale) G.Film.syncHopScale(side.wrap, R);
      callM(m, name);
      if (side) {
        var airMs = filmOn ? (name === 'happy' ? 1720 : 860) : (name === 'happy' ? 1420 : 740);
        airShadow(side, name === 'happy' ? 'is-air-happy' : 'is-air', airMs);
      }
    }
    var dizzy = el('div', 'bt-dizzy', ICON.star + ICON.star + ICON.star, W.move);
    // HUD
    var home = el('button', 'btn btn-round bt-home', ICON.home, R);
    home.type = 'button'; home.dataset.act = 'home'; home.setAttribute('aria-label', t('b.home'));
    if (G.musicButton) { try { G.musicButton(R, 'battle'); } catch (e) { console.error(e); } }
    function lifeHud(side) {
      var box = el('div', 'bt-hud bt-hud-' + side, null, R);
      var row = el('div', 'bt-hud-name h', null, box);
      var name = txt('span', 'bt-pname', '', row);
      var kr = el('span', 'bt-kraft', ICON.bolt + '<b class="num"></b>', row);
      kr.setAttribute('aria-label', t('b.kraft'));
      var bar = el('div', 'bt-life', '<span class="bt-ghost"></span><i></i><b class="num"></b>', box);
      bar.setAttribute('aria-label', t('b.life'));
      return { box: box, row: row, name: name, kraft: kr.querySelector('b'), bar: bar, ghost: bar.querySelector('.bt-ghost'), fill: bar.querySelector('i'), num: bar.querySelector('b'), lastF: 1, ghostF: 1, ghostTimer: 0 };
    }
    var hudL = lifeHud('l'), hudR = lifeHud('r');
    hudR.name.textContent = wildC.name; hudR.kraft.textContent = wildKraft;
    // the rest of the team: small still faces under the fighter's life bar
    var mates = el('div', 'bt-team', null, hudL.box);
    mates.setAttribute('aria-label', t('b.team'));
    function drawTeam() {
      hudL.name.textContent = partC.name; hudL.kraft.textContent = me().kraft;
      mates.innerHTML = '';
      fighters.forEach(function (f, i) {
        if (i === S.fi) return;
        var m = el('span', 'bt-mate' + (f.out ? ' is-out' : ''), null, mates), im = el('img', null, null, m);
        im.alt = ''; im.draggable = false; im.src = BASE + 'assets/creatures/' + f.id + '.webp';
        im.onerror = function () { m.remove(); };
      });
      hudL.box.classList.toggle('has-team', fighters.length > 1);
    }
    drawTeam();
    var sparkChip = el('div', 'bt-sparkchip', ICON.spark + '<span class="num">0</span>', R);
    var sparkNum = sparkChip.querySelector('span');

    // the task panel
    var panel = el('div', 'bt-panel panel', null, R);
    var head = el('div', 'bt-head', null, panel);
    var powChip = el('div', 'bt-powchip', null, head);
    var promptEl = el('div', 'bt-prompt h', null, head);
    var tagEl = el('div', 'bt-tag', null, head);
    var speak = el('button', 'btn btn-round bt-speak', ICON.speak, head);
    speak.type = 'button'; speak.dataset.act = 'speak'; speak.setAttribute('aria-label', t('b.again'));
    var body = el('div', 'bt-body', null, panel);
    var taskHost = el('div', 'bt-task', null, body);
    var side = el('div', 'bt-side', null, body);
    var idk = el('button', 'btn btn-round bt-idk', '<span class="h">?</span>', side);
    idk.type = 'button'; idk.dataset.act = 'idk'; idk.setAttribute('aria-label', t('b.idk'));
    // while the wild one thinks: the arrow that skips to its answer, where the "?" sits on his own turn
    var watchNext = el('button', 'btn btn-round bt-watch-next', ICON.next, side);
    watchNext.type = 'button'; watchNext.dataset.act = 'watch-next'; watchNext.setAttribute('aria-label', t('b.next'));
    watchNext.addEventListener('click', function () { if (S.phase === 'watch') next(); });
    // the super hit offer: two big buttons in place of a task
    var offer = el('div', 'bt-offer', null, panel);
    var offerYes = el('button', 'btn btn-gold bt-offer-yes', ICON.star + ICON.bolt, offer);
    offerYes.type = 'button'; offerYes.dataset.act = 'super-yes'; offerYes.setAttribute('aria-label', t('b.superYes'));
    txt('span', 'h', t('b.superYes'), offerYes);
    var offerNo = el('button', 'btn bt-offer-no', ICON.next, offer);
    offerNo.type = 'button'; offerNo.dataset.act = 'super-no'; offerNo.setAttribute('aria-label', t('b.superNo'));
    offerYes.addEventListener('click', function () { if (S.phase === 'offer' && !S.busy) { sfx('tap'); input({ kind: 'offer', value: true }); } });
    offerNo.addEventListener('click', function () { if (S.phase === 'offer' && !S.busy) { sfx('tap'); input({ kind: 'offer', value: false }); } });
    var how = el('div', 'bt-how', null, panel);
    var howVis = el('div', 'bt-how-vis', null, how);
    var howMain = el('div', 'bt-how-main', null, how);
    var face = el('div', 'bt-how-face', null, howMain);
    function drawFace(id, flip) { // the face of the one who explains, cut from its picture
      id = id || partC.id;
      face.innerHTML = '';
      var img = el('img', null, null, face), c = (G.creatures || {})[id] || {}, rig = window.STARTER_RIGS && c.rig ? STARTER_RIGS[c.rig] : null;
      var e = rig && rig.eyes && rig.eyes.length ? rig.eyes : [{ c: [0.58, 0.4] }], fx0 = 0, fy0 = 0;
      e.forEach(function (q) { fx0 += q.c[0]; fy0 += q.c[1]; }); fx0 /= e.length; fy0 /= e.length;
      img.alt = ''; img.draggable = false; img.src = BASE + 'assets/creatures/' + id + '.webp';
      img.style.transformOrigin = (fx0 * 100).toFixed(0) + '% ' + ((fy0 + 0.04) * 100).toFixed(0) + '%';
      face.classList.toggle('is-flip', !!flip);
      img.onerror = function () { img.remove(); };
    }
    drawFace();
    var howCol = el('div', 'bt-how-col', null, howMain);
    var howText = txt('div', 'bt-how-text', '', howCol);
    var howDots = el('div', 'bt-how-dots', null, howCol);
    var howNext = el('button', 'btn btn-green btn-round bt-how-next', ICON.next, how);
    howNext.type = 'button'; howNext.dataset.act = 'how-next'; howNext.setAttribute('aria-label', t('b.next'));

    var think = el('div', 'bt-think', '<i></i><i></i><i></i>', W.move); // three dots over the wild one while it works on its task
    var story = el('div', 'bt-story', null, R);
    var lineEl = el('div', 'bt-line', null, R);
    var bubble = el('div', 'bt-bubble', null, R);
    var banner = el('div', 'bt-banner title', null, R);
    var catchName = el('div', 'bt-catchname', null, R);
    var over = el('div', 'bt-over', null, R);

    function powIcon(p) { var pw = (G.powers || {})[p]; return pw && pw.icon ? pw.icon : ICON.spark; }

    /* ---- weather & arena depth ---- */
    var weather = null;
    if (!filmOn) {
      try { if (G.fx && G.fx.Weather && region.weather) weather = G.fx.Weather(wcan, region.weather); } catch (e) { console.error('Weather', e); }
    }
    var arenaCtl = null;
    if (filmOn && G.Film && G.Film.mount) {
      try {
        arenaCtl = G.Film.mount({
          regionId: regId, root: R, arena: arena, base: BASE
        });
      } catch (e) {
        console.error('Film', e);
        arenaCtl = null;
      }
      if (!arenaCtl) {
        filmOn = false;
        R.classList.remove('look-film', 'is-close', 'is-close-p', 'is-close-w', 'is-fit', 'fl-stack', 'fl-dusk-in', 'fl-opening', 'fl-paused', 'fl-fast', 'fl-day-fallback');
        arena.querySelectorAll('.fl-far-cam,.fl-wave-cam,.fl-dusk-cam,.fl-mid-cam').forEach(function (n) { n.remove(); });
        R.querySelectorAll('.fl-near,.fl-super-layer').forEach(function (n) { n.remove(); });
        arena.style.backgroundImage = 'url("' + BASE + 'assets/bg/' + (region.bg || 'arena-forest') + '.webp")';
      }
    }
    if (!arenaCtl) {
      if (!weather) {
        try { if (G.fx && G.fx.Weather && region.weather) weather = G.fx.Weather(wcan, region.weather); } catch (e) { console.error('Weather', e); }
      }
      try {
        if (G.Arena && G.Arena.mount) {
          arenaCtl = G.Arena.mount({
            regionId: regId, root: R, arena: arena, weatherCanvas: wcan, weather: weather, base: BASE,
            bgUrl: BASE + 'assets/bg/' + (region.bg || 'arena-forest') + '.webp'
          });
        }
      } catch (e) { console.error('Arena', e); }
    }

    /* ---- HUD state ---- */
    function lifeBar(h, now, max, opt) {
      var f = Math.max(0, Math.min(1, now / Math.max(1, max)));
      var sx = 'scaleX(' + f.toFixed(4) + ')';
      var isSuper = !!(opt && opt.superDrain);
      var snap = !!(opt && opt.snap);
      if (G.fast || snap) {
        clearTimeout(h.ghostTimer); h.ghostTimer = 0;
        h.bar.classList.remove('is-super-drain', 'is-heal-fill');
        h.bar.classList.add('is-snap');
        h.fill.style.transform = sx;
        h.ghost.style.transform = sx;
        if (!G.fast) {
          void h.bar.offsetWidth;
          h.bar.classList.remove('is-snap');
        }
        h.lastF = h.ghostF = f;
      } else if (f < h.lastF) {
        h.bar.classList.remove('is-snap', 'is-heal-fill');
        h.bar.classList.toggle('is-super-drain', isSuper);
        h.ghost.style.transform = 'scaleX(' + Math.max(h.ghostF, h.lastF).toFixed(4) + ')';
        h.fill.style.transform = sx;
        h.lastF = f;
        clearTimeout(h.ghostTimer);
        h.ghostTimer = setTimeout(function () {
          h.ghostTimer = 0;
          if (S.dead) return;
          h.ghostF = h.lastF;
          h.ghost.style.transform = 'scaleX(' + h.lastF.toFixed(4) + ')';
        }, isSuper ? 320 : 250);
      } else if (f > h.lastF) {
        clearTimeout(h.ghostTimer); h.ghostTimer = 0;
        h.bar.classList.remove('is-snap', 'is-super-drain');
        h.bar.classList.add('is-heal-fill');
        h.fill.style.transform = sx;
        h.ghost.style.transform = sx;
        h.lastF = h.ghostF = f;
      } else {
        h.fill.style.transform = sx;
        if (!h.ghostTimer) h.ghost.style.transform = sx;
      }
      h.bar.classList.toggle('is-mid', f <= 0.5 && f > 0.25);
      h.bar.classList.toggle('is-low', f <= 0.25);
      h.num.textContent = Math.max(0, now) + ' / ' + max;
    }
    function hud(opt) {
      lifeBar(hudL, me().life, me().lifeMax, opt && opt.side === P ? opt : null);
      lifeBar(hudR, S.wLife, S.wLifeMax, opt && opt.side === W ? opt : null);
      var pf = me().life / Math.max(1, me().lifeMax);
      var wf = S.wLife / Math.max(1, S.wLifeMax);
      P.wrap.classList.toggle('is-low', pf > 0 && pf <= 0.25);
      W.wrap.classList.toggle('is-low', wf > 0 && wf <= 0.25);
      sparkNum.textContent = S.sparks;
      idk.classList.toggle('is-off', !(S.phase === 'task' || S.phase === 'help' || S.phase === 'heart' || S.phase === 'fix') || S.busy);
    }
    function setPhase(p) {
      S.phase = p;
      S.busy = p === 'busy' || p === 'enter' || p === 'catch' || p === 'slip';
      panel.classList.toggle('is-busy', S.busy);
      panel.classList.toggle('is-watch', p === 'watch');
      panel.classList.toggle('is-offer', p === 'offer');
      hud();
    }

    /* ---- small effects ---- */
    var lineTimer = 0;
    function line(text, ms, cls) {
      clearTimeout(lineTimer);
      lineEl.className = 'bt-line ' + (cls || '');
      lineEl.textContent = text;
      void lineEl.offsetWidth; lineEl.classList.add('is-on');
      lineTimer = setTimeout(function () { lineEl.classList.remove('is-on'); }, ms || 2400);
    }
    var tempTimers = [];
    function addTempTimer(fn, ms) {
      var id = setTimeout(function () {
        var i = tempTimers.indexOf(id);
        if (i >= 0) tempTimers.splice(i, 1);
        if (!S.cleaned) fn();
      }, ms);
      tempTimers.push(id);
      return id;
    }
    function clearTempTimers() {
      tempTimers.forEach(clearTimeout);
      tempTimers.length = 0;
    }
    function isCalmMotion() {
      return still() || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    function showBanner(text, cls) {
      banner.className = 'bt-banner title ' + (cls || '');
      banner.textContent = text;
      void banner.offsetWidth; banner.classList.add('is-on');
      var hold = (filmOn && cls && cls.indexOf('is-gold') >= 0) ? 680 : 1200;
      addTempTimer(function () { banner.classList.remove('is-on'); }, hold);
    }
    function showBubble(html, cls) {
      bubble.className = 'bt-bubble ' + (cls || '');
      bubble.innerHTML = html;
      void bubble.offsetWidth; bubble.classList.add('is-on');
    }
    function hideBubble() { bubble.classList.remove('is-on'); }
    function filmClose(side, taskOrUi) { if (filmOn && arenaCtl && arenaCtl.close) arenaCtl.close(side, taskOrUi); }
    function filmOpen() { if (filmOn && arenaCtl && arenaCtl.open) arenaCtl.open(); }
    function filmSetFit(taskOrUi) { if (filmOn && arenaCtl && arenaCtl.setFit) arenaCtl.setFit(taskOrUi); }
    function filmHowVis(sv) { if (filmOn && arenaCtl && arenaCtl.setHowVis) arenaCtl.setHowVis(how, howVis, sv); }
    function sideXY(side) {
      if (filmOn && G.Film && G.Film.home && !R.classList.contains('is-close') &&
          !side.wrap.classList.contains('is-center') && !R.classList.contains('is-stagey')) {
        var h = G.Film.home(side);
        if (h && isFinite(h.x) && isFinite(h.y)) return h;
      }
      return xy(side.host);
    }
    function hitXY(side) { var p = sideXY(side); return { x: p.x + (side === W ? -12 : 12), y: p.y - 4 }; }
    function fromXY(side) {
      var p = sideXY(side);
      if (filmOn) return { x: p.x + (side === P ? 136 : -136), y: p.y - 44 };
      return { x: p.x + (side === P ? 80 : -80), y: p.y - 32 };
    }
    // a number that pops over the one who was hit; a shield when the hit was blocked
    function popNumber(side, html, cls) {
      var q = sideXY(side), f = el('div', 'bt-dmg ' + (cls || ''), html, R);
      var isSuper = !!(cls && cls.indexOf('is-super') >= 0);
      var isMark = !!(cls && cls.indexOf('is-mark') >= 0);
      if (filmOn && !isMark && !R.classList.contains('is-close')) {
        var lx = side === W ? (isSuper ? 815 : Math.min(q.x - 130, 860)) : Math.max(q.x + 150, 455);
        var ty = side === W ? (isSuper ? 206 : 190) : 196;
        f.style.left = lx + 'px';
        f.style.top = ty + 'px';
      } else {
        f.style.left = q.x + 'px';
        f.style.top = (q.y - 120) + 'px';
      }
      var ms = isSuper ? 1000 : (filmOn && !isMark ? 590 : 900);
      addTempTimer(function () { f.remove(); }, ms);
    }
    function flyText(text, from, to) {
      if (!text) return;
      var f = txt('div', 'bt-fly num', text, R);
      f.style.left = from.x + 'px'; f.style.top = from.y + 'px';
      void f.offsetWidth;
      f.style.transform = 'translate(' + (to.x - from.x) + 'px,' + (to.y - from.y) + 'px) scale(1.25)';
      addTempTimer(function () { f.classList.add('is-pop'); }, 280);
      addTempTimer(function () { f.remove(); }, 900);
    }
    function clearHitClasses() {
      R.classList.remove('is-striking');
      [P, W].forEach(function (s) {
        clearTimeout(s.joyTimer); s.joyTimer = 0;
        s.wrap.classList.remove('is-windup', 'is-charge', 'is-lunge', 'is-lunge-super', 'is-hurt', 'is-hurt-super', 'is-power', 'is-joy');
        if (filmOn && G.Film && G.Film.syncHopScale) G.Film.syncHopScale(s.wrap, R);
      });
      hudL.bar.classList.remove('is-super-drain', 'is-heal-fill');
      hudR.bar.classList.remove('is-super-drain', 'is-heal-fill');
    }

    /* ---- one attack, either way (three steps: build-up, hit, settle) ---- */
    async function strikeAnim(from, to, opt) {
      filmOpen();
      opt = opt || {};
      var isSuper = !!opt.isSuper;
      var isSmart = !isSuper && !!opt.smart;
      var kind = opt.hitKind || (isSuper ? 'super' : from === W ? 'wild' : 'normal');
      var t0 = opt.t0 != null ? opt.t0 : nowMs();
      var lh = { kind: kind, t0: t0, build: null, impact: null, settle: null, end: null };
      S.lastHit = lh;
      function markT() { return Math.round(nowMs() - t0); }
      var calm = isCalmMotion();
      var filmCalm = filmOn && calm;
      var filmFull = filmOn && !fxLite();
      var col = from.color || from.e.color;
      var a, b, postSuperDizzy = false, usedFilmWave = false;
      hitActive = true;
      clearIdleMove();

      try {
        if (isSuper) {
          // Step 1: Build-up (~560 ms) — panel sinks, camera pushes in, scene dims, fighter crouches & charges
          lh.build = markT();
          a = fromXY(from);
          if (!calm) {
            R.classList.add('is-striking');
            if (filmOn && G.Film && G.Film.syncHopScale) {
              G.Film.syncHopScale(P.wrap, R);
              G.Film.syncHopScale(W.wrap, R);
            }
            from.wrap.classList.add('is-charge');
          }
          sfx('charge');
          if (!filmCalm) {
            fx('gather', a.x + 12, a.y + 8, { kind: from.e.kind, color: col, count: 32, radius: 175, ms: 540, spiral: true, orb: true, orbSize: 80 });
          }
          await w(245);
          if (!filmCalm) {
            call(from.m, 'attack');
            if (filmFull && arenaCtl && arenaCtl.superCharge) arenaCtl.superCharge();
          }
          await w(315);

          // Step 2: Hit (~720 ms: 270 ms wave sweep + 110 ms hit-stop + 340 ms heavy knock-back & drain)
          from.wrap.classList.remove('is-charge');
          if (!calm) from.wrap.classList.add('is-lunge-super');
          sfx('whoosh');
          a = fromXY(from); b = hitXY(to);
          if (opt.text && !filmCalm) flyText(opt.text, opt.textFrom || a, b);
          if (!calm) {
            usedFilmWave = !!(filmOn && arenaCtl && arenaCtl.superWave && arenaCtl.superWave(a, b, {
              element: from === P ? partC.element : wildC.element,
              kind: from.e.kind,
              travelMs: 270,
              holdMs: 110,
              breakMs: 350
            }));
            if (!usedFilmWave) {
              fx('wave', a, b, { kind: from.e.kind, color: col, travelMs: 270, holdMs: 110, breakMs: filmFull ? 400 : 320, fullScreen: filmFull });
            }
          }
          await w(270);

          // Contact & hit-stop (110 ms where both fighters hold still)
          lh.impact = markT();
          b = hitXY(to);
          sfx(opt.blocked ? 'shield' : 'superhit');
          if (!calm) fx('ring', b.x, b.y, filmOn
            ? { color: opt.blocked ? '#9ee8ff' : col, double: false, soft: true, size: 32, grow: 220, ms: 260, thick: 15, alpha: 0.76 }
            : { color: opt.blocked ? '#9ee8ff' : col, double: true, size: 22, grow: 215, ms: 460, thick: 13 });
          await w(110);

          // Release hit-stop: hard knock-back with spin, big shake, soft glow as wave breaks, large bouncy number, long drain, and fighter happy
          if (!filmCalm) {
            if (!opt.blocked) {
              call(to.m, 'hit');
              if (!calm) { to.wrap.classList.remove('is-hurt-super'); void to.wrap.offsetWidth; to.wrap.classList.add('is-hurt-super'); }
              if (usedFilmWave) {
                var midX = a.x + (b.x - a.x) * 0.45, nearX = a.x + (b.x - a.x) * 0.75;
                fx('burst', midX, b.y + 36, { kind: from.e.kind, count: 28, color: col });
                fx('burst', nearX, b.y - 24, { kind: from.e.kind, count: 36, color: col });
                fx('burst', b.x, b.y, { kind: from.e.kind, count: 44, color: col });
              } else {
                fx('burst', b.x, b.y, { kind: from.e.kind, count: 28, color: col, maxLife: 0.85 });
              }
              if (!(arenaCtl && arenaCtl.shake && arenaCtl.shake(R, 0.9))) fx('shake', R, 0.9);
              if (arenaCtl && arenaCtl.superHit) arenaCtl.superHit(to === P ? 'p' : 'w', b);
            } else {
              fx('burst', b.x, b.y, { kind: 'shield', count: 24, color: '#bdf4ff', maxLife: 0.75 });
            }
          }
          if (!filmOn) {
            fx('impactGlow', b.x, b.y, { color: col, inMs: 360, holdMs: 40, outMs: 500, alpha: 0.40, radius: 320 });
          }
          if (opt.damage != null) takeLife(to, opt.damage, opt.blocked, true, false);
          if (!filmCalm) call(from.m, 'happy');
          // Living's happy action lasts 1.7 s; CSS fallback lasts 1.3 s. Wait for it to finish before the calm beat.
          var happyMs = from.m && from.m.living && from.m.living() ? 1720 : 1320;
          await w(340);

          // Step 3: Settle — ease camera, dim, panel, and lunge back; show brief dizzy on wild one, then finish happy & calm beat
          lh.settle = markT();
          from.wrap.classList.remove('is-lunge-super');
          R.classList.remove('is-striking');
          await w(510);
          to.wrap.classList.remove('is-hurt-super');
          if (!opt.blocked && to === W && !filmCalm) {
            postSuperDizzy = true;
            W.wrap.classList.add('is-dizzy');
            await w(600);
            W.wrap.classList.remove('is-dizzy');
            postSuperDizzy = false;
            var rem = happyMs - 850 - 600;
            if (rem > 0) await w(rem);
          } else {
            await w(Math.max(150, happyMs - 850));
          }
          if (filmOn && G.Film && G.Film.syncHopScale) {
            G.Film.syncHopScale(P.wrap, R);
            G.Film.syncHopScale(W.wrap, R);
          }
          lh.end = markT();
          await w(320);
          return;
        }

        // Normal hit & wild strike — Step 1: Build-up (165 ms player / 190 ms wild)
        lh.build = markT();
        a = fromXY(from); b = hitXY(to);
        if (!calm) from.wrap.classList.add('is-windup');
        if (!filmCalm) call(from.m, 'attack');
        if (!opt.quick) sfx('tap');
        var buildMs = opt.quick ? (filmOn ? 145 : 165) : 190;
        if (!filmCalm) {
          fx('gather', a.x, a.y, { kind: from.e.kind, color: col, count: isSmart ? 16 : 10, radius: isSmart ? 110 : 90, ms: buildMs, spiral: false, orb: false });
        }
        await w(buildMs);

        // Step 2: Hit — snap forward & element projectile on a slight arc (170 ms in film look, 190 ms default)
        from.wrap.classList.remove('is-windup');
        if (!calm) from.wrap.classList.add('is-lunge');
        sfx('whoosh');
        if (opt.text && !filmCalm) flyText(opt.text, opt.textFrom || a, b);
        var trailMs = filmOn ? 170 : 190;
        if (filmCalm) {
          await w(trailMs);
        } else {
          var tr = fx('trail', a, b, { kind: from.e.kind, color: col, ms: trailMs, bend: filmFull ? 0.20 : 0.14, short: true, elemShape: true, noEndBurst: true, big: filmFull });
          await race(tr, trailMs + 40);
        }

        // Contact & hit-stop (65 ms where both fighters hold still)
        lh.impact = markT();
        sfx(opt.blocked ? 'shield' : opt.hitSfx || 'hit');
        if (!calm) fx('ring', b.x, b.y, filmOn
          ? { color: opt.blocked ? '#9ee8ff' : col, double: false, soft: true, size: isSmart ? 28 : 24, grow: isSmart ? 200 : 170, ms: isSmart ? 240 : 220, thick: isSmart ? 14 : 13, alpha: 0.74 }
          : { color: opt.blocked ? '#9ee8ff' : col, double: isSmart, size: isSmart ? 20 : 18, grow: isSmart ? 155 : 125, ms: isSmart ? 320 : 300, thick: isSmart ? 12 : 11 });
        else fx('impactGlow', b.x, b.y, { color: col, inMs: 350, holdMs: 40, outMs: 500, alpha: isSmart ? 0.30 : 0.24, radius: isSmart ? 270 : 240 });
        await w(65);

        // Release hit-stop: tight element burst, knock-back & squash, target-only shake, overshoot number, ghost bar drain
        if (!filmCalm) {
          if (!opt.blocked) {
            call(to.m, 'hit');
            if (!calm) { to.wrap.classList.remove('is-hurt'); void to.wrap.offsetWidth; to.wrap.classList.add('is-hurt'); }
            fx('burst', b.x, b.y, { kind: from.e.kind, count: isSmart ? 26 : 16, color: col, tight: true, maxLife: 0.45 });
            fx('burst', b.x, b.y, { kind: 'spark', count: isSmart ? 14 : 8, color: col, tight: true, maxLife: isSmart ? 0.36 : 0.34 });
            fx('shake', to.wrap, isSmart ? 0.56 : 0.42);
            if (arenaCtl && arenaCtl.hit) arenaCtl.hit(to === P ? 'p' : 'w', b, { strong: isSmart });
          } else {
            fx('burst', b.x, b.y, { kind: 'shield', count: 16, color: '#bdf4ff', maxLife: 0.44 });
          }
        }
        if (opt.damage != null) takeLife(to, opt.damage, opt.blocked, false, isSmart);
        await w(160);

        // Step 3: Settle — attacker eases home, small joy hop for player, target springs back, particles fade out
        lh.settle = markT();
        from.wrap.classList.remove('is-lunge');
        if (from === P && !opt.blocked && !filmCalm) triggerJoy(P);
        await w(opt.quick ? 350 : 340);
        to.wrap.classList.remove('is-hurt');
        lh.end = markT();
      } finally {
        hitActive = false;
        if (postSuperDizzy) W.wrap.classList.remove('is-dizzy');
        if (S.dead && arenaCtl && arenaCtl.cancelHit) arenaCtl.cancelHit();
        clearHitClasses();
        lastTapAt = nowMs();
        scheduleIdle();
      }
    }
    function takeLife(to, n, blocked, isSuper, isSmart) {
      if (blocked || n <= 0) { popNumber(to, ICON.guard, 'is-block'); return; }
      if (to === W) S.wLife = lifeAfter(S.wLife, n);
      else me().life = lifeAfter(me().life, n);
      popNumber(to, '<span class="num">−' + n + '</span>', (to === W ? 'is-wild' : 'is-mine') + (isSuper ? ' is-super' : isSmart ? ' is-smart' : ''));
      hud({ side: to, superDrain: !!isSuper });
    }
    function sparksFly(n) {
      return; // milestone 1, slice 2: sparks no longer open anything, so they are not shown
      var from = hitXY(W), to = xy(sparkChip), k = Math.min(n, 5);
      for (var i = 0; i < k; i++) {
        (function (i) {
          setTimeout(function () {
            if (S.dead) return;
            Promise.resolve(fx('trail', { x: from.x + (Math.random() - 0.5) * 60, y: from.y - 40 }, to, { kind: 'spark', color: '#ffd34d', ms: 520 })).then(function () {
              if (i === k - 1) { sfx('spark'); hud(); sparkChip.classList.remove('is-bump'); void sparkChip.offsetWidth; sparkChip.classList.add('is-bump'); }
            });
          }, i * 90);
        })(i);
      }
      setTimeout(hud, 800); // the counter is right even if the trail never arrives
    }

    /* ---- input ---- */
    function waitInput() { return new Promise(function (res) { S.waiter = res; }); }
    function input(x) { lastTapAt = nowMs(); var f = S.waiter; if (!f || S.dead) return; S.waiter = null; f(x); }
    function waitNext(autoMs) {
      var p = new Promise(function (res) { S.nextWaiter = res; });
      if (G.fast && autoMs) rawWait(autoMs).then(function () { if (S.nextWaiter) next(); });
      return p.then(function () { if (S.dead) throw DEAD; });
    }
    function next() { var f = S.nextWaiter; if (!f) return false; S.nextWaiter = null; sfx('tap'); f(); return true; }

    idk.addEventListener('click', function () {
      if (S.busy || S.done || !(S.phase === 'task' || S.phase === 'help' || S.phase === 'heart' || S.phase === 'fix')) return;
      sfx('tap'); input({ kind: 'idk' });
    });
    speak.addEventListener('click', function () {
      sfx('tap');
      // his own "hear it again": the one tap that may stop the voice and start the line over
      if (S.phase === 'how' && S.howSay) say(S.howSay, { cut: true });
      else if (S.phase === 'watch' && S.watchSay) say(S.watchSay, { cut: true });
      else if (S.task) say(S.task.say || S.task.prompt, { cut: true });
    });
    howNext.addEventListener('click', next);
    home.addEventListener('click', function () { sfx('tap'); askQuit(); });

    /* ---- the task on screen ---- */
    // opt.quiet: the task opens without its instruction being asked for (the caller decides whether to say it)
    function openTask(task, sol, kind, opt) {
      // praise belongs to the task that earned it: it fades as the next instruction appears
      if (lineEl.classList.contains('is-praise')) { clearTimeout(lineTimer); lineEl.classList.remove('is-on'); }
      if (S.ui) S.ui.destroy();
      S.robotSent = false;
      taskHost.innerHTML = '';
      panel.className = 'bt-panel panel pow-' + (task.power || 'tal') + (kind === 'help' ? ' is-help' : '') + (kind === 'heart' ? ' is-heart' : '') + (kind === 'heart' && story.classList.contains('is-on') ? ' has-story' : '') + (S.busy ? ' is-busy' : '');
      powChip.innerHTML = powIcon(task.power);
      promptEl.textContent = task.prompt || '';
      promptEl.className = 'bt-prompt h' + ((task.prompt || '').length > 34 ? ' is-long' : '');
      tagEl.textContent = kind === 'help' ? t('b.follow') : '';
      tagEl.classList.toggle('is-on', kind === 'help');
      if (kind === 'heart' && S.heartWhy) { promptEl.textContent = S.heartWhy; promptEl.className = 'bt-prompt h is-why' + (S.heartWhy.length > 34 ? ' is-long' : ''); }
      var ghost = mode === 'intro' && kind === 'task' && task.ui === 'build' && !S.ghostShown ? (localSolution(task) || []).length : 0;
      if (ghost) S.ghostShown = true;
      filmSetFit(task);
      S.ui = G.TaskUI.render(taskHost, task, {
        onAnswer: function (a) { input({ kind: 'answer', value: a }); },
        solution: sol == null ? null : sol,
        onBreath: onBreath,
        ghost: ghost,
        fighter: me().id   // the one fighting now walks the arrow grid (after a step-in it is not team[0])
      });
      filmClose('p', task);
      if (!still()) { taskHost.classList.remove('rise-in'); void taskHost.offsetWidth; taskHost.classList.add('rise-in'); }
      if (!(opt && opt.quiet)) say(sayOf(task, kind));
    }
    // what the task says. In the help the rule sentence a first meeting starts with (task.intro) is left out: he has just
    // been shown how, so only the short instruction comes back (play review 2026-11-22)
    function sayOf(task, kind) {
      var s = task.say || task.prompt;
      if (kind === 'help' && task.intro && s && s.indexOf(task.intro + ' ') === 0) s = s.slice(task.intro.length + 1);
      return s;
    }
    // a line that waits its turn and is no longer needed (its task is answered) is not said; one being spoken ends its line
    function unsay(text) { try { if (G.voice && G.voice.unsay) G.voice.unsay(text); } catch (e) { /* voice is optional */ } }
    // is this line being spoken now or waiting its turn
    function saying(text) { try { return !!(G.voice && G.voice.saying && G.voice.saying(text)); } catch (e) { return false; } }
    function check(task, a) {
      var r = null;
      try { if (brain && brain.check) r = brain.check(task, a); } catch (e) { console.error('brain.check', e); }
      if (!r || typeof r.ok !== 'boolean') r = localCheck(task, a);
      if (r.solution == null) r.solution = localSolution(task);
      return r;
    }
    function solutionFor(task) {
      var probe = { build: [], fill: -1, choice: -1, spell: '', breathe: false, secret: '', match: -1, beats: -1, give: -1, shapes: [], test: -1, strings: -1, steps: [], place: -1 }[task.ui];
      try { var r = brain && brain.check ? brain.check(task, probe) : null; if (r && r.solution != null) return r.solution; } catch (e) { /* the local route covers it */ }
      return localSolution(task);
    }
    // ms: his answer time (slice 11's by-heart record reads it; nothing he sees or hears changes with it)
    function record(task, ok, helped, ms) {
      // a question he has had in this battle already (brain.fill, repeat) is never a first try
      var rec = { power: task.power, step: task.step, ok: !!ok, firstTry: !!ok && !task.again, helped: !!helped };
      S.records.push(rec);
      brainRecord(task, { ok: rec.ok, firstTry: rec.firstTry, helped: rec.helped, today: today, ms: ms });
    }
    /* Slice 11: how long he takes to answer, measured from the moment the spoken question has ended (with the voice off,
       from the moment the task is shown) to his first answer. 0 when he answers before the question ends. It is only
       data: no clock, timer, bar or word on the screen or in the voice depends on it. */
    function answerClock(task) {
      var text = sayOf(task, 'task'), on = false, end = null, timer = null;
      try { on = !!(G.voice && G.voice.on && G.voice.on() && G.voice.saying); } catch (e) { on = false; }
      if (!on || !saying(text)) end = Date.now();
      else timer = setInterval(function () { if (!saying(text)) { end = Date.now(); clearInterval(timer); timer = null; } }, 100);
      return function () { if (timer) { clearInterval(timer); timer = null; } return end == null ? 0 : Math.max(0, Date.now() - end); };
    }
    // the topics this battle may use: those that are on for this player (the parent page), from the brain
    function topics() {
      var all = (G.Brain && G.Brain.topicsFor && G.Brain.topicsFor(G.lang)) || ['tal', 'ord', 'logik'];
      try { if (brain && brain.topics) { var on = brain.topics(); if (on && on.length) return on; } } catch (e) { console.error('brain.topics', e); }
      return all;
    }
    function nextTask() {
      // a wild one that leans to a topic that is off simply draws from the others
      var hard = topics(), own = wildC.power, others = hard.filter(function (p) { return p !== own; });
      if (!others.length) others = hard;
      for (var tries = 0; tries < 10; tries++) {
        var p = hard.indexOf(own) < 0 ? pick(hard) : (S.tasks === 0 || Math.random() < 0.6) ? own : pick(others);
        if (tries > 5) p = pick(hard);
        var task = null;
        try { task = brain && brain.next ? brain.next({ power: p, today: today, battle: LOG.battle }) : null; } catch (e) { console.error('brain.next', e); }
        if (task && task.ui && !seen(task)) return task;
      }
      // every question of his steps has been asked in this battle (a step with few puzzles): the step
      // above in one of his topics, rather than a hit without a question
      var order = [own].concat(others).filter(function (p) { return hard.indexOf(p) >= 0; });
      for (var k = 0; k < order.length; k++) { var up = stretchTask(order[k]); if (up) return up; }
      // the class cap holds him at the top of his class (the step above is his own, asked already): a step he knows at
      // or below his own, never a hit without a question; when every one of those has been asked too, one again
      var skip = function (t) { return !t.ui || t.ui === 'breathe' || seen(t); };
      for (var again = 0; again < 2; again++) for (k = 0; k < order.length; k++) {
        task = null;
        try { task = brain && brain.fill ? brain.fill({ power: order[k], today: today, skip: skip, repeat: again === 1 }) : null; } catch (e) { console.error('brain.fill', e); }
        if (task && task.ui && task.ui !== 'breathe' && (again || !seen(task))) return task;
      }
      return null;
    }

    // the wild one's own task, picked to teach him: the step above his own or one he has found hard, more often from
    // the topic he misses most (brain.teach). An older brain without it gives a step above in the last topic.
    function teachTask() {
      if (!(brain && brain.teach)) return stretchTask(S.lastPower || wildC.power, true);
      for (var tries = 0; tries < 8; tries++) {
        var task = null;
        try { task = brain.teach({ today: today }); } catch (e) { console.error('brain.teach', e); }
        if (task && task.ui && task.ui !== 'breathe' && !seen(task)) return task;
      }
      return stretchTask(S.lastPower || wildC.power, true);
    }
    function canSuper() {
      try { return !(brain && brain.canStretch) || brain.canStretch(S.lastPower || wildC.power); } catch (e) { console.error('brain.canStretch', e); return true; }
    }
    // one step above his level, same topic: the super hit. It never moves his level. show: the wild one works it (its
    // own turn), so a step he has not been shown yet will do (slice 8); a task he answers must be from a step he knows.
    function stretchTask(power, show) {
      var hard = topics();
      if (hard.indexOf(power) < 0) power = pick(hard);
      for (var tries = 0; tries < 8; tries++) {
        var task = null;
        try { task = brain && brain.stretch ? brain.stretch({ power: power, show: !!show }) : brain && brain.next ? brain.next({ power: power, today: today }) : null; } catch (e) { console.error('brain.stretch', e); }
        if (task && task.ui && task.ui !== 'breathe' && !seen(task)) return task;
      }
      return null;
    }

    /* ---- the flow ---- */
    async function run() {
      plog('battle_start', { wild: wildC.id, mode: mode, wild_power: wildKraft, region: o.regionId || wildC.region || null,
        fighter: fighters[0].baseId, power: fighters[0].kraft, team: fighters.map(function (f) { return f.baseId; }),
        team_power: fighters.reduce(function (a, f) { return a + f.kraft; }, 0) });
      await entrance();
      while (!S.dead) {
        if (S.wLife <= 0) { await heartMoment(); S.result = mode === 'intro' ? 'caught' : 'won'; S.xp = 1; S.xpBy[me().baseId] = 1; await catchMoment(); break; }
        if (me().life <= 0 && !(await stepIn())) { S.result = 'slipped'; await faint(); await slipAway(); break; }
        await turn();
        if (!S.dead && S.wLife > 0 && me().life > 0) await wildTurn();
      }
      await resultCard();
    }

    async function entrance() {
      setPhase('enter');
      music('battle');
      sfx('open');
      await w(450);
      R.classList.remove('is-enter');
      triggerLand(P); triggerLand(W);
      call(W.m, 'hop');
      var hello = t('b.appears', { name: wildC.name });
      line(hello, 2600, 'is-big');
      say(hello);
      await w(400);
      sfx('shield');
      await w(mode === 'intro' ? 1900 : 1100);
      await spoken();
      lastTapAt = nowMs();
      scheduleIdle();
    }

    async function turn() {
      // slice 8: when he knows no step in any topic that is on (only Engelsk on in class 0, say), the wild one takes
      // its turn first and shows him one, so his first task is never one he has not seen
      var needs = false;
      try { needs = !!(brain && brain.needsShow && brain.needsShow()); } catch (e) { console.error('brain.needsShow', e); }
      if (o.wildFirst && !S.tasks) needs = true; // a try link (src/try.js)
      if (needs) { await wildTurn(); if (S.dead || S.wLife <= 0 || me().life <= 0) return; }
      // three right in a row: the wild one is dizzy and he may try a super hit on a harder task
      var superTry = false;
      // (slice 8: not offered while the step above is one the wild one has not shown him yet)
      if (S.streak >= RULES.streak) { S.streak = 0; if (canSuper()) superTry = await superOffer(); }
      var task = superTry ? stretchTask(S.lastPower || wildC.power) : null;
      if (superTry && !task) superTry = false;
      if (!task) task = nextTask();
      if (!task) { filmOpen(); takeLife(W, part(me().lifeMax, RULES.hit)); return; } // never stuck without a task
      S.task = task; use(task); S.tasks++; S.lastPower = task.power;
      S.solution = solutionFor(task);
      await spoken();
      setPhase('task');
      openTask(task, null, 'task');
      panel.classList.toggle('is-super', superTry);
      var hinted = mode === 'intro' && S.tasks === 1;
      if (hinted) rawWait(700).then(function () { if (S.ui && S.phase === 'task' && S.task === task) S.ui.hint(S.solution); });
      var asked = Date.now(), clock = answerClock(task);
      var inp = await waitInput();
      if (S.dead) throw DEAD;
      clearPointer();
      var secs = secsSince(asked), answerMs = clock();
      // he answered before the voice got to the question: it is no longer read out
      unsay(task.say || task.prompt);
      var res = inp.kind === 'answer' ? check(task, inp.value) : null;
      // one row per task he answers: right on the first try, or shown how (a miss or "?")
      // a question he has had in this battle already (brain.fill, repeat) is marked again and is never a first try
      plogTask('answer', task, { first_try: !!(res && res.ok) && !task.again, shown: !(res && res.ok), idk: inp.kind !== 'answer', secs: secs, answer_ms: answerMs, by_heart: task.bhCheck ? true : undefined, super: superTry, hinted: hinted || undefined, again: task.again ? true : undefined });
      if (res && res.ok) {
        if (superTry) {
          S.records.push({ power: task.power, step: task.step, ok: true, firstTry: false, helped: false, stretch: true, kind: 'super' });
          // a super hit is a task from the step above: getting it right moves him up to that step
          brainRecord(task, { ok: true, firstTry: true, helped: false, super: true, today: today });
        } else record(task, true, false, answerMs);
        await rightHit(task, res, inp.value, superTry);
        panel.classList.remove('is-super');
        return;
      }
      // a miss or "?": soft, no blame, then the how. A missed super hit costs only the chance. A question again
      // (brain.fill, repeat) leaves the streak as it was, right or missed
      if (!task.again) S.streak = 0;
      setPhase('busy');
      if (S.ui) { S.ui.lock(); S.ui.el.classList.add('is-soft'); }
      sfx('miss');
      if (res && res.solution != null) S.solution = res.solution;
      await w(450);
      await showHow(task);
      await helped(task, S.solution);
      if (superTry) {
        S.records.push({ power: task.power, step: task.step, ok: false, firstTry: false, helped: true, stretch: true, kind: 'super' });
        // slice 14: the brain hears of a missed super hit too, marked super, so only a fading picture's record changes
        // (t48's picture comes back); it moves no step and counts nothing else
        brainRecord(task, { ok: false, firstTry: false, helped: true, super: true, today: today });
      } else record(task, false, true, answerMs);
      panel.classList.remove('is-super');
      S.sparks += 1; sparksFly(1);
      // what he did with help still hits, small: a quarter of a normal hit (a missed super try too)
      await strikeAnim(P, W, { damage: part(me().lifeMax, RULES.helpHit), quick: true, hitKind: 'normal' });
      hud();
      await w(120);
    }

    async function superOffer() {
      await spoken();
      setPhase('offer');
      filmClose('p', true);
      if (filmOn && arenaCtl && arenaCtl.preloadSuper) arenaCtl.preloadSuper(partC.element || 'plain');
      if (S.ui) { S.ui.destroy(); S.ui = null; }
      taskHost.innerHTML = '';
      W.wrap.classList.add('is-dizzy');
      powChip.innerHTML = ICON.star.replace('currentColor', '#ffd34d');
      promptEl.textContent = t('b.superAsk'); promptEl.className = 'bt-prompt h';
      tagEl.classList.remove('is-on');
      sfx('ready');
      say(t('b.superAsk'));
      var inp = await waitInput();
      if (S.dead) throw DEAD;
      W.wrap.classList.remove('is-dizzy');
      return !!(inp && inp.kind === 'offer' && inp.value);
    }

    async function rightHit(task, res, value, superTry) {
      var t0 = nowMs();
      filmOpen();
      setPhase('busy');
      if (S.ui) { S.ui.lock(); S.ui.el.classList.add('is-right'); }
      var smart = !!res.smart, big = superTry || smart;
      sfx(big ? 'super' : 'right');
      if (!superTry && !task.again) { S.firstTry++; S.streak++; }
      S.sparks += 3 + (smart ? 2 : 0);
      var praise = res.praise || task.praise;
      // praise is shown; it is spoken only when the voice is free (he may have answered while the task was still being read)
      if (praise && !superTry) { line(praise, 2600, 'is-praise'); say(praise, { skip: true }); }
      if (big) showBanner(t('b.super'), 'is-gold');
      var hadComet = await comet(task, value, !!(superTry || filmOn));
      if (superTry && !hadComet) await w(180);
      await strikeAnim(P, W, {
        isSuper: !!superTry,
        smart: !superTry && smart,
        hitKind: superTry ? 'super' : 'normal',
        t0: t0,
        damage: part(me().lifeMax, RULES.hit) * (superTry ? RULES.superHit : 1),
        quick: true
      });
      sparksFly(3 + (smart ? 2 : 0));
      hud();
      if (!superTry) {
        var calmPad = filmOn ? Math.max(380, Math.round(1760 - (nowMs() - t0))) : 380;
        await w(calmPad);
      }
    }

    // finger to shield in one motion: what he built fuses, flies up to the starter as a comet, and the starter fires
    async function comet(task, value, quick) {
      if (filmOn && isCalmMotion()) return false;
      var src = S.ui && S.ui.built ? S.ui.built() : null;
      if (!src) return false;
      var st = document.getElementById('stage') || document.body, sr = st.getBoundingClientRect(), k = sr.width / (st.offsetWidth || sr.width || 1) || 1;
      var r = src.getBoundingClientRect(), from = xy(src), to = sideXY(P), col = getComputedStyle(panel).getPropertyValue('--pow').trim() || '#ffd34d';
      to = { x: to.x + 40, y: to.y - 30 };
      var c = el('div', 'bt-comet pow-' + (task.power || 'tal') + (quick ? ' is-quick' : ''), null, R);
      if (task.ui === 'build') {
        c.innerHTML = '<div class="orb bt-fused"><span class="orb-v num"></span></div>';
        c.querySelector('.orb-v').textContent = String(task.build.target) + (task.build.unit ? ' ' + task.build.unit : '');
      } else {
        var cl = src.cloneNode(true);
        cl.querySelectorAll('[data-act]').forEach(function (e) { e.removeAttribute('data-act'); }); cl.removeAttribute('data-act');
        cl.style.width = (r.width / k) + 'px'; cl.style.height = (r.height / k) + 'px'; cl.style.margin = '0';
        c.appendChild(cl);
      }
      c.style.left = from.x + 'px'; c.style.top = from.y + 'px';
      c.style.setProperty('--glow', col);
      src.style.visibility = 'hidden';
      void c.offsetWidth; c.classList.add('is-fuse');
      sfx('charge');
      try {
        await w(quick ? 60 : 140);
        c.classList.add('is-fly');
        c.style.transform = 'translate(' + (to.x - from.x).toFixed(0) + 'px,' + (to.y - from.y).toFixed(0) + 'px) scale(.32)';
        fx('trail', from, to, { kind: 'spark', color: col, ms: quick ? 140 : 260, short: true });
        await w(quick ? 140 : 280);
      } finally {
        c.remove();
      }
      fx('burst', to.x, to.y, { kind: 'spark', count: 10, color: col, maxLife: 0.32 });
      P.wrap.classList.add('is-power');
      addTempTimer(function () { if (!S.dead) P.wrap.classList.remove('is-power'); }, 520);
      return true;
    }

    // opt.wild: the wild one thinks aloud on its own turn (it moves on by itself; the arrow skips ahead).
    // opt.from / opt.to: only these steps of the how.
    async function showHow(task, opt) {
      opt = opt || {};
      var all = howSteps(task), wild = !!opt.wild;
      var from = Math.max(0, opt.from | 0), to = opt.to == null ? all.length : Math.min(all.length, opt.to);
      var steps = all.slice(from, to);
      if (!steps.length) return;
      await spoken();
      setPhase('how');
      panel.classList.add('is-how');
      filmClose(wild ? 'w' : 'p', task);
      how.classList.toggle('is-wild', wild);
      drawFace(wild ? wildC.id : partC.id, wild);
      if (wild) powChip.innerHTML = '<img class="bt-wface" alt="" src="' + BASE + 'assets/creatures/' + wildC.id + '.webp">';
      else powChip.innerHTML = ICON.heart.replace('currentColor', pE.color);
      promptEl.textContent = wild ? t('b.thinks', { name: wildC.name }) : t('b.shows', { name: partC.name });
      promptEl.className = 'bt-prompt h';
      tagEl.classList.remove('is-on');
      var who = wild ? W : P;
      if (!wild) P.wrap.classList.add('is-teach');
      call(who.m, 'hop');
      howDots.innerHTML = '';
      var pics = G.Think.helpPics(task, steps);   // the picture of each step (src/think.js)
      var dots = steps.map(function () { return el('span', 'bt-dot', null, howDots); });
      for (var i = 0; i < steps.length; i++) {
        var st = steps[i];
        if (task.ui === 'spell' && from + i === all.length - 1 && task.spell && task.spell.word) {
          dots.forEach(function (d, k) { d.classList.toggle('is-on', k <= i); });
          await spellHow(task, wild);
          continue;
        }
        dots.forEach(function (d, k) { d.classList.toggle('is-on', k <= i); });
        howVis.innerHTML = ''; howVis.classList.remove('is-dealt');
        // never text alone: the picture before stays (the dots stay while "3" is said), or the task's own picture
        // (the apple while "æb – le" is clapped). Play review 2026-11-22.
        var sv = pics[i];
        how.classList.toggle('has-vis', !!sv);
        // a row of shapes ("Find figuren") gets a wider picture, so each shape is drawn bigger (Steve, 2026-12-04, slice 15
        // answer 5)
        howVis.classList.toggle('is-wide', !!sv && sv.type === 'figs' && (sv.items || []).length > 1);
        if (sv) G.TaskUI.visual(howVis, sv, { fighter: wild ? wildC.id : me().id });
        filmHowVis(sv);
        howVis.classList.remove('is-anim'); void howVis.offsetWidth; howVis.classList.add('is-anim');
        var visAt = Date.now();
        howText.textContent = st.text || '';
        how.classList.remove('is-step'); void how.offsetWidth; how.classList.add('is-step');
        S.howSay = st.say || st.text;
        say(S.howSay);
        if (i) call(who.m, 'hop');
        if (wild) await nextOrSpoken(1200, sayMs(S.howSay)); else await waitNext(1800);
        // slice 14 (t49): a tap before the deal is done finishes the deal first, so both plates are seen full, then on
        var deal = howVis.querySelector('.vd-deal');
        if (deal) {
          var per = parseFloat(deal.style.getPropertyValue('--dl')) || 150, total = Math.max(0, howVis.querySelectorAll('.vd-on').length - 1) * per + 320;   // the last berry's pop-in ends
          if (Date.now() - visAt < total) { howVis.classList.add('is-dealt'); await w(700); }
        }
      }
      S.howSay = null;
      panel.classList.remove('is-how');
      filmHowVis(null);
      filmSetFit(task);
      P.wrap.classList.remove('is-teach');
    }

    // "b", "u", "s": each letter lights up as the voice says it, then the whole word with its picture
    async function spellHow(task, wild) {
      var word = String(task.spell.word), letters = word.split(''), lang = (task.key && task.key.lang) || G.lang;
      var pic = task.visual && task.visual.type === 'emoji' ? task.visual : null;
      howVis.innerHTML = ''; howVis.classList.remove('is-wide');
      filmHowVis(null);
      how.classList.toggle('has-vis', !!pic);
      if (pic) G.TaskUI.visual(howVis, { type: 'emoji', emoji: pic.emoji });
      howText.textContent = '';
      var row = el('div', 'bt-spell', null, howText);
      var cells = letters.map(function (L) { return txt('span', 'bt-sl num', L, row); });
      var whole = txt('div', 'bt-sw num', word.charAt(0) + word.slice(1).toLowerCase(), howText);
      how.classList.remove('is-step'); void how.offsetWidth; how.classList.add('is-step');
      // capital letters, one sentence each ("S. O. L. Sol."): the recorded voice has a clip per letter and per word
      // an English word is said by the English voice: "[en] Cat." (src/voice.js), never by the Danish one
      var lineSay = letters.join('. ') + '. ' + (lang === 'en' ? '[en] ' : '') + word.charAt(0) + word.slice(1).toLowerCase() + '.';
      var shown = -1;
      function light(i) {
        if (i <= shown || S.dead) return;
        shown = i;
        cells.forEach(function (c, k) { c.classList.toggle('is-on', k <= i); c.classList.toggle('is-now', k === i && i < cells.length); });
        if (i < cells.length) sfx('pick');
        if (i >= cells.length) { whole.classList.add('is-on'); call(P.m, 'hop'); }
      }
      // the voice tells us when each sentence starts; without a recorded voice a steady beat does the same job
      // the voice finishes the line before (it is never cut), so the letters wait for it: then this line starts at once,
      // and only this line's sentences light the letters
      await spoken();
      var heard = false;
      if (G.voice) G.voice.onSentence = function (i, s, said) { if (said !== lineSay) return; heard = true; light(i); };
      S.howSay = lineSay;
      say(lineSay);
      await w(500);
      for (var i = 0; i <= cells.length; i++) {
        if (!heard) light(i);
        else if (shown >= cells.length) break;
        await w(heard ? 900 : 750);
      }
      light(cells.length);
      if (G.voice) G.voice.onSentence = null;
      if (wild) await nextOrSpoken(900, 1500); else await waitNext(1200);
    }

    // "Find alle cirklerne": a miss in the help keeps the shapes he picked right, and only the wrong one goes
    // (play review 2026-11-29: one wrong tap cleared the right picks too)
    function keepRight(task, value, sol) {
      if (task.ui !== 'shapes' || !S.ui || !S.ui.keep || !Array.isArray(value) || !Array.isArray(sol)) return;
      var right = value.filter(function (i) { return sol.indexOf(i) >= 0; });
      if (right.length) S.ui.keep(right);
    }
    async function helped(task, sol) {
      // the help's tag is said with the instruction, as one line (so a busy voice never drops one of them): a child who
      // cannot read hears what the glow is for (Steve 2026-12-03, slice 14 play review: "Følg lyset" was never spoken;
      // Codex review of c6eb99a2: two lines queued at once could lose the first)
      // A retry says the instruction alone, and not while it is being said in any form (the speaker reads the task's own
      // line; Codex review of 3a51ff64)
      var follow = t('b.follow') + '.', tries = 0, again = false, instr = sayOf(task, 'help'), said = follow + ' ' + instr;
      var heard = function () { return saying(said) || saying(instr) || saying(task.say || task.prompt); };
      await spoken();
      setPhase('help');
      openTask(task, sol, 'help', { quiet: true });
      say(said);
      var auto = false;
      for (;;) {
        // the waiter is always set before anything can answer, so no tap is ever lost
        var p = waitInput();
        if (auto) { auto = false; rawWait(350).then(function () { if (S.ui && !S.dead && S.phase === 'help') S.ui.answer(sol); }); }
        var inp = await p;
        if (S.dead) throw DEAD;
        if (inp.kind === 'idk') { auto = true; continue; } // he asks again: the starter does it with him
        var res = check(task, inp.value);
        if (res.ok) break;
        tries++;
        sfx('miss');
        setPhase('busy');
        await w(500);
        setPhase('help');
        // a miss in the help opens the task again, but its instruction is said again at most once, and never while it is
        // still being said or waits its turn (one short instruction per task, spoken once; play review 2026-11-22)
        openTask(task, sol, 'help', { quiet: true });
        keepRight(task, inp.value, sol);
        if (!again && !heard()) { again = true; say(instr); }
        if (tries >= 2) auto = true;
      }
      // solved: the instruction no longer waits for its turn, so the game does not sit on a solved screen
      unsay(said); unsay(instr);
      setPhase('busy');
      S.ui.lock(); S.ui.el.classList.add('is-right');
      sfx('right');
      line(t('b.thatsIt'), 1500, 'is-praise');
      say(t('b.thatsIt'), { skip: true }); // a child who cannot read hears it too (play review 2026-11-22)
      call(P.m, 'hop');
      await w(800);
    }

    /* The wild one's turn. It works a task and he watches how it thinks: the task, the steps one at a time, then the
       answer. It is always right, so everything he sees here is safe to learn from. The brain picks the task to teach
       him (teachTask). He judges nothing: it moves on by itself when the voice is done, and the arrow skips ahead. */
    function sayMs(text) { return Math.max(2200, Math.min(6000, 1300 + 62 * String(text || '').length)); }
    // waits for a tap on the arrow, or until the spoken line has ended (never less than minMs)
    function nextOrSpoken(minMs, estMs) {
      var over = false;
      var tap = new Promise(function (res) { S.nextWaiter = res; });
      var timed = (async function () {
        var at = 0, v = G.voice, talks = !!(v && v.idle && v.on && v.on());
        while (!over && !S.dead) {
          await rawWait(150); at += 150;
          // with the voice on: until it has said the line (never less than minMs, never more than 12 s);
          // with the voice off: the time it takes to read the line
          if (talks ? (at >= minMs && (!v.busy || at >= 12000)) : at >= estMs) break;
        }
        if (!over && !S.dead) await rawWait(250);
      })();
      return Promise.race([tap, timed]).then(function () { over = true; S.nextWaiter = null; if (S.dead) throw DEAD; });
    }
    function howSteps(task) { return (task.how || []).filter(function (s) { return s && (s.text || s.visual); }).slice(0, 3); }
    function mark(side, ok) { popNumber(side, ok ? ICON.check : ICON.cross, 'is-mark ' + (ok ? 'is-yes' : 'is-no')); }
    async function wildTurn() {
      setPhase('busy');
      await spoken();
      var task = teachTask();
      if (S.ui) { S.ui.destroy(); S.ui = null; }
      taskHost.innerHTML = '';
      clearTimeout(lineTimer); lineEl.classList.remove('is-on'); // his praise ends where its turn begins
      R.classList.add('is-wildturn');
      panel.className = 'bt-panel panel is-busy pow-' + ((task && task.power) || 'tal');
      powChip.innerHTML = '<img class="bt-wface" alt="" src="' + BASE + 'assets/creatures/' + wildC.id + '.webp">';
      promptEl.textContent = ''; promptEl.className = 'bt-prompt h';
      tagEl.classList.remove('is-on');
      showBanner(t('b.turnOf', { name: wildC.name }), 'is-turn');
      sfx('open');
      call(W.m, 'hop');
      await w(250); // the banner stays up while its task appears and is read out: no waiting for it
      if (!task) { await w(500); await wildStrike(); R.classList.remove('is-wildturn'); return; }
      use(task);
      var sol = solutionFor(task);
      S.task = task; S.solution = sol; S.watch = { teach: task.teach || null };
      // its task, in the same picture he knows, locked: nothing here is his to tap but the arrow
      promptEl.textContent = task.prompt || ''; promptEl.className = 'bt-prompt h' + ((task.prompt || '').length > 34 ? ' is-long' : '');
      filmSetFit(task);
      S.ui = G.TaskUI.render(taskHost, task, { onAnswer: function () {}, solution: null, fighter: wildC.id });
      S.ui.lock(); S.ui.el.classList.add('is-theirs');
      S.robotSent = false;
      setPhase('watch');
      filmClose('w', task);
      W.wrap.classList.add('is-thinking');
      // its question is read out once, then a short pause, so he knows what it is solving before it thinks
      // (Steve, 2026-11-23: with no voice-over a child who cannot read did not know the question). The arrow skips ahead.
      // A tap on the arrow while it is read skips the thinking too (beatWait marks S.thinkSkip).
      S.watchSay = task.say || task.prompt;
      S.thinkSkip = false;
      say(S.watchSay);
      await beatWait(S.watchSay, G.fast ? { min: 125, pause: 75 } : { min: 1500, pause: 900 });   // G.fast: the robot players
      // how it thinks, one small step at a time, on the task itself; the old how is the fallback
      if (!(await thinkTurn(task, sol))) await showHow(task, { wild: true });
      setPhase('busy');
      promptEl.textContent = task.prompt || ''; promptEl.className = 'bt-prompt h' + ((task.prompt || '').length > 34 ? ' is-long' : '');
      W.wrap.classList.remove('is-thinking');
      S.ui.show(sol);
      S.ui.el.classList.add('is-right');
      // slice 8: he has now seen a task of this step worked, solved right with its steps: he may get it himself
      try { if (brain && brain.shown) brain.shown(task); } catch (e) { console.error('brain.shown', e); }
      sfx('right'); mark(W, true);
      call(W.m, 'hop');
      await w(750);
      await wildStrike();
      S.records.push({ power: task.power, step: task.step, ok: true, firstTry: false, helped: false, stretch: true, kind: 'watch', teach: task.teach || null,
        firstWatch: S.lastThink ? S.lastThink.first : null, thinkMs: S.lastThink ? S.lastThink.ms : null, beats: S.lastThink ? S.lastThink.beats : null, skipped: S.lastThink ? S.lastThink.skipped : null });
      // the wild one's teaching turn: he only watches, so it is its own kind of row, never an answer
      plogTask('watch', task, { teach: task.teach || null, first_watch: S.lastThink ? S.lastThink.first : null,
        secs: S.lastThink ? Math.round(S.lastThink.ms / 100) / 10 : null, skipped: S.lastThink ? S.lastThink.skipped : null });
      S.lastThink = null;
      R.classList.remove('is-wildturn');
      S.watch = null; S.watchSay = null;
    }
    /* The wild one thinks on its own task, step by step (src/think.js has the steps of every kind of task). Slow the
       first time he watches a step of the ladder: every step spoken, a pause after each. After he has watched it once:
       only the steps that carry the idea are spoken, with short pauses. "Watched" is kept per step in his save
       (o.watched). The arrow skips to its answer; a line being spoken is never cut (the next one waits its turn). */
    var watched = o.watched && typeof o.watched === 'object' ? o.watched : {};
    function estMs(text) { return Math.min(6000, 350 + 68 * String(text || '').replace(/\[en\]\s*/g, '').length); }
    // a Danish game speaks only steps that have a recorded clip (the rest are shown); an English game uses the device voice
    function hasClip(text) { var v = G.voice; return G.lang !== 'da' || !v || !v.ready || !v.has || v.has(text); }
    function nowMs() { return window.performance && performance.now ? performance.now() : Date.now(); }
    // waits for the spoken line to end (never less than pc.min), then the pause; a tap on the arrow skips ahead
    async function beatWait(text, pc) {
      var v = G.voice, talks = !!(text && v && v.on && v.on() && v.idle), at = 0, est = text ? Math.max(pc.min, estMs(text)) : pc.min, tap = false;
      S.nextWaiter = function () { tap = true; S.thinkSkip = true; };
      while (!tap && !S.dead) {
        await rawWait(50); at += 50;
        if (talks ? (at >= pc.min && (!v.busy || at >= 12000)) : at >= est) break;
      }
      for (var q = 0; !tap && !S.dead && q < pc.pause; q += 50) await rawWait(50);
      S.nextWaiter = null;
      if (S.dead) throw DEAD;
    }
    function thinkEls(list) {
      var out = [], root = S.ui && S.ui.el;
      (list || []).forEach(function (a) {
        var sel = typeof a === 'string' ? a : a.sel, i = typeof a === 'string' ? 0 : a.i;
        var all = root ? root.querySelectorAll(sel) : [];
        if (!all.length) all = R.querySelectorAll(sel);
        if (all[i]) out.push(all[i]);
      });
      return out;
    }
    async function thinkTurn(task, sol) {
      var plan = G.Think && G.Think.plan ? G.Think.plan(task, sol) : null, beats = plan ? plan.beats : [];
      if (!beats.length || !S.ui || !S.ui.el) return false;
      var stepId = task.step || task.id, first = !(watched[stepId] > 0), pace = G.Think.PACE[first ? 'first' : 'later'];
      var root = S.ui.el, vbox = root.querySelector('.tk-vis'), kept = null, lit = [], spokenN = 0;
      var prevSaid = S.watchSay || null, prevCount = false;   // its question was the last line said (wildTurn)
      // S.thinkSkip is cleared before its question is read (wildTurn), so a tap during the question skips here too
      R.classList.add('is-thinkturn');
      root.classList.add('is-thinking');
      var t0 = nowMs();
      function restoreVis() {
        if (!vbox || !kept) return;
        vbox.innerHTML = ''; kept.forEach(function (n) { vbox.appendChild(n); }); kept = null;
        vbox.classList.remove('is-thinkvis', 'is-wide');
      }
      try {
        for (var i = 0; i < beats.length; i++) {
          var b = beats[i];
          if (S.thinkSkip && i < beats.length - 1) continue;   // the arrow: straight to its answer
          lit.forEach(function (e) { e.classList.remove('is-think'); });
          // a picture of its how, drawn where the question's picture is (the question's own comes back after)
          if (b.vis && vbox) {
            if (!kept) kept = Array.prototype.slice.call(vbox.childNodes);
            vbox.innerHTML = '';
            vbox.classList.add('is-thinkvis');
            var sv = b.vis.type === 'big' && String(b.vis.text).trim() === String(b.text || '').trim() ? null : b.vis;
            // a row of shapes ("Find figuren") gets a wider picture while the wild one works it, as in the help (Steve,
            // 2026-12-05); the answer cards beside it narrow for that time
            vbox.classList.toggle('is-wide', !!sv && sv.type === 'figs' && (sv.items || []).length > 1);
            if (sv) G.TaskUI.visual(vbox, sv, { fighter: wildC.id, fast: !first });   // a repeat watch: the fast swap
            if (b.text) txt('div', 'tk-thinktext', b.text, vbox);
          } else if (!b.hold) restoreVis();   // a count keeps the picture it counts on (slice 12)
          // the part of the answer first (a berry on the plate, a letter in its box), then what it looks at lights up
          if (b.show !== undefined) { try { S.ui.show(b.show); } catch (e) { console.error('think show', e); } }
          // the secret word's chest opens on its last step (the whole word), not with the last letter
          if (task.ui === 'secret' && i < beats.length - 1) root.querySelectorAll('.sw-chest.is-open').forEach(function (e) { e.classList.remove('is-open'); });
          lit = thinkEls(b.light);
          lit.forEach(function (e) { e.classList.remove('is-think'); void e.getBoundingClientRect(); e.classList.add('is-think'); });
          if (b.pluck != null) { var str = root.querySelector('[data-act="string-' + b.pluck + '"]'); if (str) str.click(); }
          var speak = b.say && (first || b.key) && hasClip(b.say) ? b.say : null;
          // never the same word twice in a row: a skip or a later watch leaves steps out (slice 13, src/think.js)
          if (speak && !(prevCount && b.pace === 'count')) speak = G.Think.unrepeat(prevSaid, speak);
          if (speak) { say(speak); spokenN++; }
          else if (b.pace === 'count') sfx('pick');
          prevSaid = speak; prevCount = !!speak && b.pace === 'count';   // a step shown in silence breaks the row
          if (b.pace !== 'count' || i === beats.length - 1) call(W.m, 'hop');
          // slice 14: a beat may set its own pace (t49's deal), unless the house pace is faster (a later watch)
          // the real time of a silent beat: beatWait counts in 50 ms ticks
          var hp = pace[b.pace] || pace.step, tk = function (q) { return Math.ceil(q.min / 50) * 50 + Math.ceil(q.pause / 50) * 50; };
          var pc = b.wait && tk(b.wait) < tk(hp) ? b.wait : hp;
          // a step that must be seen in full (a ten-frame swapping into a bar) waits that long, shorter on a repeat watch,
          // and not at all with still motion, where the bar is there at once (src/think.js)
          var need = document.documentElement.classList.contains('still') ? 0 : first ? b.min : b.minLater;
          if (need > pc.min) pc = { pause: pc.pause, min: need };
          await beatWait(speak, pc);
        }
      } finally {
        lit.forEach(function (e) { e.classList.remove('is-think'); });
        restoreVis();
        root.classList.remove('is-thinking');
        R.classList.remove('is-thinkturn');
      }
      var ms = Math.round(nowMs() - t0);
      S.lastThink = { first: first, ms: ms, beats: beats.length, spoken: spokenN, skipped: !!S.thinkSkip, step: stepId };
      watched[stepId] = (watched[stepId] | 0) + 1;
      try { if (o.onWatched) o.onWatched(stepId); } catch (e) { console.error('onWatched', e); }
      return true;
    }
    async function wildStrike() {
      await strikeAnim(W, P, { hitSfx: 'wildhit', damage: wildDamage(wildKraft), hitKind: 'wild' });
      await w(150);
    }
    // his last Gromonster is out of life: it faints where it stands (no one is left to step in)
    async function faint() {
      filmOpen();
      me().out = true;
      setPhase('busy');
      P.wrap.classList.add('is-faint');
      call(P.m, 'sleep');
      sfx('slip');
      await w(1100);
    }
    // the fighter is out of life: the next one on the team steps in with a full bar of its own
    async function stepIn() {
      filmOpen();
      me().out = true;
      var nx = -1;
      for (var i = 0; i < fighters.length; i++) if (!fighters[i].out && fighters[i].life > 0) { nx = i; break; }
      if (nx < 0) return false;
      setPhase('busy');
      P.wrap.classList.add('is-out');
      sfx('slip');
      await w(600);
      try { if (P.m && P.m.destroy) P.m.destroy(); } catch (e) { /* already gone */ }
      S.fi = nx;
      partC = creature(me().id); pE = ELEM[partC.element] || ELEM.plain;
      P.c = partC; P.e = pE; P.host.innerHTML = '';
      syncColors();
      P.m = mount(P.host, partC.id, false, filmOn && G.Film.creatureOpts ? G.Film.creatureOpts(regId, 'p', P.wrap, false, partC.id, BASE) : null);
      if (filmOn) {
        P.wrap._flHandle = P.m;
        if (P.wrap._flHopScale != null && P.m && P.m.setHopScale) P.m.setHopScale(P.wrap._flHopScale);
      }
      drawTeam(); drawFace(); hud({ side: P, snap: true });
      P.wrap.classList.remove('is-out');
      triggerLand(P);
      sfx('open');
      await w(300);
      call(P.m, 'hop');
      await w(700);
      return true;
    }

    function onBreath(done, total) {
      W.wrap.style.setProperty('--calm', (done / total).toFixed(2));
      var q = hitXY(W);
      fx('burst', q.x, q.y - 60, { kind: 'heart', count: 6, color: '#ff8fb8' });
      if (done >= total) dizzy.classList.add('is-gone');
    }

    // The friendship task reads its choices one by one ("Ked af det? Glad? Eller vred?"): each choice's button lights
    // while its words are said (play review 2026-11-29). Each sentence is its own recorded clip and the voice tells when
    // each one starts (G.voice.onSentence, as in the spelling help). The same goes for his hear-again tap and a row's
    // own speaker. Without recorded clips (the device voice, an English game) nothing lights: there is no timing to
    // light by, and a guessed beat would light the wrong button.
    function readAlong(task) {
      var opts = (task.choice && task.choice.options) || [];
      if (!G.voice || !opts.length) return function () {};
      var lines = [sayOf(task)].concat(opts.map(function (o) { return o.say || o.label; })), lit = null, turnN = 0;
      function norm(s) { return String(s || '').toLocaleLowerCase().replace(/[.!?…]+$/, '').replace(/^(eller|or)\s+/, '').trim(); }
      // a choice of two sentences ("Den her var til øvelse. Den næste bliver bedre.") is lit by either of them
      function parts(t) { return (G.voice.split ? G.voice.split(t) : [String(t || '')]).map(norm).filter(Boolean); } // as the voice splits
      function isOpt(o, s) { var n = norm(s); return parts(o.label).indexOf(n) >= 0 || (!!o.say && parts(o.say).indexOf(n) >= 0); }
      function off() { if (lit) lit.classList.remove('is-think'); lit = null; }
      function onSentence(i, s, said) {
        if (S.dead || lines.indexOf(said) < 0) return;
        var mine = ++turnN, k = -1;
        off();
        opts.forEach(function (o, j) { if (k < 0 && isOpt(o, s)) k = j; });
        if (k < 0 || S.phase !== 'heart' || !S.ui || !S.ui.el) return;
        lit = S.ui.el.querySelector('[data-act="opt-' + k + '"]');
        if (!lit) return;
        lit.classList.add('is-think');
        // lit until the next sentence starts, the line has ended, or he has answered
        (async function () {
          while (mine === turnN && !S.dead && S.phase === 'heart' && saying(said)) await rawWait(120);
          if (mine === turnN) off();
        })();
      }
      G.voice.onSentence = onSentence;
      return function () { turnN++; off(); if (G.voice && G.voice.onSentence === onSentence) G.voice.onSentence = null; };
    }
    async function heartMoment() {
      setPhase('busy');
      clearPointer();
      if (S.ui) { S.ui.destroy(); S.ui = null; }
      W.wrap.classList.add('is-dizzy');
      music('heart');
      await w(700);
      await spoken();
      var calmLine = t('b.calm', { name: wildC.name });
      line(calmLine, 3200, 'is-heart is-big');
      say(calmLine);
      await w(mode === 'intro' ? 3000 : 2200);
      await spoken();
      var task = null;
      // the feelings this wild one has a painted picture of: only those stories may ask how it feels
      var moodPre = 'mood:' + wildC.id + ':', moods = Object.keys(G.PICS || {}).filter(function (k) { return k.indexOf(moodPre) === 0; }).map(function (k) { return k.slice(moodPre.length); });
      try { task = brain && brain.heart ? brain.heart({ today: today, name: wildC.name, moods: moods }) : null; } catch (e) { console.error('brain.heart', e); }
      if (!task || !task.ui) { W.wrap.classList.remove('is-dizzy'); return; }
      S.task = task; S.solution = solutionFor(task); S.heartWhy = null;
      showStory(task);
      clearTimeout(lineTimer); lineEl.classList.remove('is-on');
      var first = true, firstOk = false, asked = Date.now(), endRead = readAlong(task);
      try {
        for (;;) {
          setPhase('heart');
          // a retry opens the task again without reading the whole story again: the kinder choice glows, and the
          // speaker button still reads it on a tap (one short instruction, spoken once; play review 2026-11-22)
          openTask(task, first ? null : S.solution, 'heart', { quiet: !first });
          var inp = await waitInput();
          if (S.dead) throw DEAD;
          var res = inp.kind === 'answer' ? check(task, inp.value) : null;
          if (task.ui === 'breathe' || (res && res.ok)) { firstOk = first; break; }
          first = false;
          if (res && res.solution != null) S.solution = res.solution;
          // never "wrong": the kinder choice in one line, then he picks again
          setPhase('busy');
          if (S.ui) { S.ui.lock(); S.ui.el.classList.add('is-soft'); }
          sfx('tap');
          var h = (task.how || [])[0] || {}, why = h.text || t('b.kinder');
          // naming a feeling is not a test: another feeling is fine too, here is what many would feel
          if (task.key && task.key.topic === 'feel') why = t('b.feelToo') + ' ' + why;
          S.heartWhy = why;
          promptEl.textContent = why; promptEl.className = 'bt-prompt h is-why' + (why.length > 34 ? ' is-long' : '');
          say(why);
          await w(2600);
          await spoken();
        }
      } finally { endRead(); }
      S.heartWhy = null;
      plogTask('answer', task, { first_try: firstOk, shown: !firstOk, secs: secsSince(asked), heart: true });
      record(task, firstOk, !firstOk);
      S.heart = true;
      S.sparks += 3;
      setPhase('busy');
      if (S.ui) { S.ui.lock(); S.ui.el.classList.add('is-right'); }
      sfx('right');
      var q = hitXY(W);
      fx('burst', q.x, q.y - 40, { kind: 'heart', count: 26, color: '#ff6b9d' });
      W.wrap.classList.remove('is-dizzy');
      call(W.m, 'happy');
      sparksFly(3);
      await w(1300);
      story.classList.remove('is-on');
    }
    // the heart moment's picture, big on the stage between the two
    function showStory(task) {
      var v = task.visual || {}, id = String(task.id || '').replace(/^hjerte\./, ''), u = null, cls = 'is-scene';
      var moodKey = v.mood ? 'mood:' + wildC.id + ':' + v.mood : null;
      if (moodKey && G.PICS && G.PICS[moodKey]) u = BASE + G.PICS[moodKey];
      else if (G.PICS && G.PICS['scene:' + id]) u = BASE + G.PICS['scene:' + id];
      else if (v.text && wildC.name && String(v.text).indexOf(wildC.name) >= 0) { u = BASE + 'assets/creatures/' + wildC.id + '.webp'; cls = 'is-wild'; }
      else if (v.emoji && G.TaskUI.pic) { u = G.TaskUI.pic(v.emoji); cls = 'is-thing'; }
      story.innerHTML = '';
      story.className = 'bt-story ' + cls;
      if (u) {
        var img = el('img', null, null, story); img.alt = ''; img.draggable = false;
        img.onerror = function () { img.remove(); if (v.emoji) txt('div', 'bt-story-e', v.emoji, story); };
        img.src = u;
      } else if (v.emoji) txt('div', 'bt-story-e', v.emoji, story);
      else return;
      void story.offsetWidth; story.classList.add('is-on');
      panel.classList.add('has-story');
    }

    async function catchMoment() {
      filmOpen();
      setPhase('catch');
      closeQuit();
      S.sparks += mode === 'train' ? 5 : 10;
      R.classList.add('is-finale');
      hideBubble();
      R.classList.add('is-stagey');
      // only the first battle ends in a friend here; any other win is a win, and the friend is picked at camp
      if (mode !== 'intro') {
        W.wrap.classList.add('is-center');
        sfx('win');
        call(W.m, 'happy'); call(P.m, 'happy');
        fx('confetti', 1800);
        var cheer = mode === 'train' ? t('b.trained') : t('b.super');
        showCatchName(cheer, '');
        say(cheer);
        await w(2600);
        await spoken();
        return;
      }
      W.wrap.classList.add('is-center');
      R.classList.add('is-beam');
      sfx('catch');
      await w(500);
      var q = hitXY(W);
      fx('burst', q.x, q.y - 80, { kind: 'star', count: 40, color: '#5df2b0' });
      W.wrap.classList.add('is-turn');
      await w(800);
      call(W.m, 'hop');
      await w(700);
      call(W.m, 'happy'); call(P.m, 'happy');
      fx('confetti', 2600);
      q = hitXY(W);
      fx('burst', q.x, q.y - 60, { kind: 'heart', count: 20, color: '#ff6b9d' });
      var friend = t('b.friend', { name: wildC.name });
      showCatchName(wildC.name, friend.replace(wildC.name, '').trim());
      say(friend);
      await w(2900);
      await spoken();
    }
    function showCatchName(big, small) {
      catchName.innerHTML = '';
      txt('div', 'bt-cn-big title', big, catchName);
      if (small) txt('div', 'bt-cn-small h', small, catchName);
      catchName.classList.add('is-on');
    }

    async function slipAway() {
      filmOpen();
      setPhase('slip');
      closeQuit();
      R.classList.add('is-finale');
      sfx('slip');
      call(W.m, 'hop');
      showBubble(ICON.wave + '<span></span>', 'is-bye');
      bubble.querySelector('span').textContent = t('b.bye');
      await w(800);
      call(W.m, 'hop');
      // it stays on the map, so he can try again whenever he likes. In the first battle a new player has nothing to
      // keep yet, and the wild one waits for the try again on the card
      var s = mode === 'train' ? t('b.slipTrain', { name: wildC.name }) + ' ' + t('b.keep') : mode === 'intro' ? '' : t('b.keep');
      if (s) { line(s, 4200, 'is-big'); say(s); }
      await w(1600);
      hideBubble();
      if (mode !== 'train' && mode !== 'intro') W.wrap.classList.add('is-leave');
      await w(1300);
      await spoken();
    }

    async function collectCard() {
      // the new friend as a card that flips in, then tucks itself into the Gromodex
      var reg = (G.regions || {})[o.regionId || wildC.region] || {}, pw = (G.powers || {})[wildC.power] || {};
      var cc = el('div', 'bt-collect pow-' + wildC.power, null, R);
      var face = el('div', 'bt-collect-pic', null, cc), img = el('img', null, null, face);
      img.alt = ''; img.draggable = false; img.onerror = function () { img.remove(); face.classList.add('bt-blob'); };
      img.src = BASE + 'assets/creatures/' + wildC.id + '.webp';
      txt('div', 'bt-collect-name title', wildC.name, cc);
      var meta = el('div', 'bt-collect-meta', null, cc);
      el('span', 'bt-powi', powIcon(wildC.power), meta);
      txt('span', null, loc(pw.name) + (loc(reg.name) ? ' · ' + loc(reg.name) : ''), meta);
      var book = el('div', 'bt-book', ICON.book, R);
      void cc.offsetWidth; cc.classList.add('is-in');
      sfx('open');
      await w(1700);
      book.classList.add('is-on');
      await w(250);
      cc.classList.add('is-stash');
      line(t('b.addedDex'), 1800, 'is-gold'); say(t('b.addedDex'));
      await w(650);
      book.classList.add('is-gulp'); sfx('spark');
      await w(600);
      cc.remove(); book.remove();
    }

    async function resultCard() {
      filmOpen();
      setPhase('result');
      closeQuit();
      catchName.classList.remove('is-on');
      clearTimeout(lineTimer); lineEl.classList.remove('is-on'); hideBubble();
      story.classList.remove('is-on');
      var res = S.result;
      if (res === 'caught') { S.phase = 'collect'; await collectCard(); S.phase = 'result'; clearTimeout(lineTimer); lineEl.classList.remove('is-on'); }
      var card = el('div', 'bt-card panel pop-in', null, over);
      txt('div', 'bt-card-title title', res === 'caught' ? t('b.newFriend') : res === 'won' ? (mode === 'train' ? t('b.trained') : t('b.super')) : t('b.nextTime'), card);
      var pic = el('div', 'bt-card-pic' + (res === 'slipped' ? ' is-away' : ''), null, card);
      var img = el('img', null, null, pic); img.alt = '';
      img.onerror = function () { img.remove(); pic.classList.add('bt-blob'); };
      img.src = BASE + 'assets/creatures/' + wildC.id + '.webp';
      txt('div', 'bt-card-name h', wildC.name, card);
      // Today's friend (Steve's play notes 4): one new friend a day. After a win in the wild, the same mark as on the map
      // and at camp sits in the card's corner. Today's friend still open: the ring glows gold with this one's face in it
      // (it can be picked at camp). Already chosen: today's friend's face and a moon (a new one tomorrow), and this one
      // waves goodbye, faded, so nothing on the card looks like a catch. The first battle's Crabbi is today's friend.
      var todayMark = null;
      if (G.todayMark && ((res === 'won' && mode === 'catch') || res === 'caught')) {
        var taken = res === 'caught' ? wildC.id : o.friendToday || null;
        // a visitor (G.visitorOf, 2026-12-04) can not be picked yet: the ring stays empty. Nothing else can be picked on a
        // visitor's day (none is out by the pace), so empty is what camp shows too
        var visitor = !taken && res === 'won' && o.canBeFriend === false;
        todayMark = G.todayMark(el('div', 'bt-today'), taken ? { state: 'filled', id: taken } :
          visitor ? { state: 'open', id: null } : { state: 'ready', id: wildC.id });
        card.appendChild(todayMark);
        if (res === 'won' && taken) {
          pic.classList.add('is-away', 'is-bye');
          el('span', 'bt-bye', ICON.wave, pic);
          // slice 9: said every time it waves goodbye, so he hears why (the line and its clip are camp.js's fr.oneADay)
          say(t('fr.oneADay'));
        }
      }
      // his own tasks in the order he met them: a green tick for one he got right by himself, a soft question mark for
      // one where his Gromonster showed him how. No words and no score to work out (Steve, 2026-11-15: the stars and
      // "Rigtigt i første forsøg" made no sense).
      var mine = S.records.filter(function (r) { return r.kind !== 'watch' && r.power !== 'hjerte'; }).slice(-12);
      if (mine.length) {
        var marks = el('div', 'bt-marks', null, card), rights = mine.filter(function (r) { return r.ok && !r.helped; }).length;
        marks.setAttribute('aria-label', t('b.marks', { a: rights, b: mine.length }));
        mine.forEach(function (r, i) {
          var good = r.ok && !r.helped;
          el('span', 'bt-mark ' + (good ? 'is-yes' : 'is-help') + (r.kind === 'super' && good ? ' is-super' : ''), good ? ICON.check : '<b class="h">?</b>', marks).style.setProperty('--d', (300 + i * 110) + 'ms');
        });
      }
      if (S.xp > 0) {
        // what the team earned, with the same count CORE adds to every member
        var xr = el('div', 'bt-xprow', null, card), faces = el('div', 'bt-xpfaces', null, xr);
        fighters.filter(function (f) { return S.xpBy[f.baseId]; }).map(function (f) { return f.id; }).forEach(function (id) {
          var f = el('span', 'bt-mate', null, faces), im = el('img', null, null, f);
          im.alt = ''; im.draggable = false; im.src = BASE + 'assets/creatures/' + id + '.webp';
          im.onerror = function () { f.remove(); };
        });
        el('span', 'bt-xpico', ICON.up, xr);
        txt('span', 'bt-xptext h', t('b.xpGain', { n: S.xp }), xr);
      }
      // a lost battle has a clear way to try again. The first battle has no camp yet: trying again is the only way on.
      var lost = res === 'slipped', again = false, row = el('div', 'bt-card-btns', null, card);
      if (!lost || mode !== 'intro') {
        var go = el('button', 'btn btn-gold btn-big bt-done', null, row);
        go.type = 'button'; go.dataset.act = 'battle-done';
        txt('span', null, t('b.toCamp'), go);
        go.addEventListener('click', next);
      }
      if (lost) {
        var re = el('button', 'btn ' + (mode === 'intro' ? 'btn-gold btn-big bt-done' : 'btn-green') + ' bt-again', ICON.again, row);
        re.type = 'button'; re.dataset.act = mode === 'intro' ? 'battle-done' : 'battle-again';
        txt('span', null, t('b.tryAgain'), re);
        re.addEventListener('click', function () { if (!S.nextWaiter) return; again = true; next(); });
      }
      over.classList.add('is-on');
      sfx(res === 'slipped' ? 'step' : 'win');
      await waitNext();
      // the first battle's card has only "try again", so its one button (and a robot's next) always means that
      if (lost && mode === 'intro') again = true;
      finish(res, again);
    }

    /* ---- quitting, kindly ---- */
    // once the shield or the energy is gone the battle is finishing: Home then leads to the result, never to a dialog
    function finishing() { return !!S.result || S.phase === 'catch' || S.phase === 'slip' || S.phase === 'result' || (S.wLife <= 0 && S.phase !== 'heart'); }
    function closeQuit() {
      var q = over.querySelector('.bt-quit');
      if (q) q.remove();
      S.quitOpen = false;
      if (!over.querySelector('.bt-card')) over.classList.remove('is-on');
    }
    function askQuit() {
      if (S.done || S.quitOpen) return;
      if (S.phase === 'result') { next(); return; }
      if (finishing()) { sfx('locked'); return; }
      S.quitOpen = true;
      var card = el('div', 'bt-card bt-quit panel pop-in', null, over);
      txt('div', 'bt-card-title h', t('b.quitAsk'), card);
      txt('div', 'bt-quit-keep', t('b.keep'), card);
      var row = el('div', 'bt-quit-row', null, card);
      var yes = el('button', 'btn bt-quit-yes', ICON.home, row); yes.type = 'button'; yes.dataset.act = 'quit-yes';
      txt('span', null, t('b.quitYes'), yes);
      var no = el('button', 'btn btn-green bt-quit-no', ICON.next, row); no.type = 'button'; no.dataset.act = 'quit-no';
      txt('span', null, t('b.quitNo'), no);
      over.classList.add('is-on');
      say(t('b.quitAsk'));
      no.addEventListener('click', function () { sfx('tap'); closeQuit(); });
      yes.addEventListener('click', function () { if (!S.quitOpen) return; sfx('tap'); S.dead = true; finish('quit'); });
    }

    /* ---- pointing hand for the first battle ---- */
    var hand = null;
    function pointAt(target) {
      clearPointer();
      var p = xy(target);
      hand = el('div', 'bt-hand', ICON.hand, R);
      hand.style.left = p.x + 'px'; hand.style.top = p.y + 'px';
    }
    function clearPointer() { if (hand) { hand.remove(); hand = null; } }

    /* ---- the end ---- */
    function cleanup() {
      if (S.cleaned) return; // destroy() after finish(): a later battle's hooks are not this one's to clear
      S.cleaned = true;
      clearTimeout(lineTimer);
      clearTempTimers();
      clearTimeout(hudL.ghostTimer); hudL.ghostTimer = 0;
      clearTimeout(hudR.ghostTimer); hudR.ghostTimer = 0;
      stopIdleTimer();
      R.removeEventListener('pointerdown', onStageTap, true);
      clearHitClasses();
      R.querySelectorAll('.bt-dmg,.bt-fly,.bt-comet').forEach(function (n) { n.remove(); });
      [P, W].forEach(function (s) {
        clearTimeout(s.landTimer); s.landTimer = 0;
        clearTimeout(s.airTimer); s.airTimer = 0;
        clearTimeout(s.joyTimer); s.joyTimer = 0;
        s.wrap.classList.remove('is-land', 'is-air', 'is-air-happy', 'is-joy', 'is-dizzy', 'is-low', 'is-idle-hop', 'is-idle-shake', 'is-idle-lean');
        s.wrap._flHandle = null;
      });
      fx('clearHits', filmOn);
      try { if (arenaCtl && arenaCtl.destroy) arenaCtl.destroy(); } catch (e) { /* already gone */ }
      arenaCtl = null;
      try { if (weather && weather.destroy) weather.destroy(); } catch (e) { /* already gone */ }
      weather = null;
      [P, W].forEach(function (s) { try { if (s.m && s.m.destroy) s.m.destroy(); } catch (e) { /* CORE may have destroyed it already */ } s.m = null; });
      if (S.ui) { try { S.ui.destroy(); } catch (e) { /* gone */ } S.ui = null; }
      S.waiter = null; S.nextWaiter = null;
      // a battle left mid-line (quit, or the read-along of a friendship task) leaves no sentence hook behind
      if (G.voice) G.voice.onSentence = null;
    }
    function finish(result, again) {
      if (S.done) return;
      S.done = true; S.dead = true; S.phase = 'done'; S.result = result;
      try {
        // the same count as the marks on the result card: a tick for one he got right by himself, a question mark for one he was shown
        var mine = S.records.filter(function (r) { return r.kind !== 'watch' && r.power !== 'hjerte'; });
        var right = mine.filter(function (r) { return r.ok && !r.helped; }).length;
        plog('battle_end', { result: result, won: result === 'won' || result === 'caught', wild: wildC.id, mode: mode,
          mins: Math.round((Date.now() - LOG.t0) / 6000) / 10, tasks: mine.length, right: right, shown: mine.length - right,
          super_right: mine.filter(function (r) { return r.kind === 'super' && r.ok; }).length,
          watched: S.records.filter(function (r) { return r.kind === 'watch'; }).length, heart: !!S.heart,
          power_gained: S.xp | 0, fighter: me().baseId, again: !!again });
      } catch (e) { /* the log never breaks the battle */ }
      cleanup();
      var out = { result: result, wildId: wildC.id, sparks: S.sparks, heart: S.heart, records: S.records.slice(), xpBy: Object.assign({}, S.xpBy), again: !!again };
      try { if (o.onDone) o.onDone(out); } catch (e) { console.error('Battle onDone', e); }
    }
    function destroy() {
      if (!S.done) { S.done = true; S.dead = true; S.phase = 'done'; }
      cleanup();
      if (cur && cur.S === S) cur = null;
    }

    /* ---- robot ---- */
    var robot = {
      state: function () {
        return {
          phase: S.phase, busy: S.busy, life: me().life, lifeMax: me().lifeMax, wildLife: S.wLife, wildLifeMax: S.wLifeMax, kraft: me().kraft, wildKraft: wildKraft,
          fighter: me().id, fighterIndex: S.fi, streak: S.streak, watch: S.watch ? { teach: S.watch.teach, say: S.watchSay, step: S.task && S.task.step } : null,
          // kept for older robots: shield and energy now mean the two life bars
          shield: S.wLife, shieldMax: S.wLifeMax, energy: me().life, energyMax: me().lifeMax, charge: S.streak,
          taskUi: S.phase === 'watch' ? 'watch' : S.phase === 'offer' ? 'offer' : S.task && S.ui && (S.phase === 'task' || S.phase === 'help' || S.phase === 'heart' || S.phase === 'fix') ? S.task.ui : null,
          taskId: S.task ? S.task.id : null, power: S.task ? S.task.power : null, mode: mode,
          sparks: S.sparks, firstTry: S.firstTry, xp: S.xp, xpBy: Object.assign({}, S.xpBy), tasks: S.tasks, heart: S.heart, result: S.result, done: S.done,
          canStrike: false, waitingNext: !!S.nextWaiter, quitOpen: S.quitOpen,
          colors: { p: P.color, w: W.color },
          arena: arenaCtl && arenaCtl.state ? arenaCtl.state() : { region: regId, layers: 1, moving: 0, near: [], events: 0 },
          lastHit: S.lastHit ? { kind: S.lastHit.kind, t0: S.lastHit.t0, build: S.lastHit.build, impact: S.lastHit.impact, settle: S.lastHit.settle, end: S.lastHit.end } : null,
          // a guess-then-test or an arrow walk is playing (Natur og teknik): his answer is in, it is handed in after
          testing: !!(S.ui && S.ui.el && S.ui.el.classList.contains('is-testing')),
          task: S.task ? JSON.parse(JSON.stringify(S.task)) : null // read-only copy, so a test can work out where a finger should go
        };
      },
      answer: function (kind) {
        if (S.busy || S.done || S.quitOpen) return false;
        // 'ask' taps the question mark wherever one is on screen
        if (S.phase === 'offer') { (kind === 'right' ? offerYes : offerNo).click(); return true; }
        if (S.phase === 'watch') return next();
        if (!S.ui || !S.task) return false;
        if (!(S.phase === 'task' || S.phase === 'help' || S.phase === 'heart' || S.phase === 'fix')) return false;
        if (S.robotSent) return false; // one answer per open task, like one finger
        S.robotSent = true;
        if (kind === 'ask') { idk.click(); return true; }
        var sol = S.solution;
        if (kind === 'wrong' && !(S.phase === 'heart' && S.task.ui === 'breathe')) {
          var wa = wrongAnswer(S.task);
          if (wa === undefined) { idk.click(); return true; }
          S.ui.answer(wa); return true;
        }
        S.ui.answer(sol);
        return true;
      },
      strike: function () { return false; },
      next: function () { return next(); },
      quit: function () { if (S.done) return false; askQuit(); var y = over.querySelector('[data-act="quit-yes"]'); if (y) y.click(); return S.done; }
    };

    run().catch(function (e) { if (e !== DEAD) { console.error('Battle', e); if (!S.done) { S.result = S.result || 'quit'; finish(S.result); } } });
    return { S: S, destroy: destroy, robot: robot };
  }

  var idleRobot = { phase: 'none', done: true };
  G.Battle = {
    start: start,
    RULES: RULES, wildDamage: wildDamage, lifeOf: lifeOf, wildLifeOf: wildLifeOf, lifeAfter: lifeAfter,
    stop: function () { if (cur) cur.destroy(); },
    robot: {
      state: function () { return cur ? cur.robot.state() : idleRobot; },
      answer: function (k) { return cur ? cur.robot.answer(k) : false; },
      strike: function () { return cur ? cur.robot.strike() : false; },
      next: function () { return cur ? cur.robot.next() : false; },
      quit: function () { return cur ? cur.robot.quit() : false; }
    }
  };
})();
