/* The feedback button (night-queue.md line 2; Steve, 2026-12-23: "Simple way of giving feedback", "also give it for the
   kids"; 2026-12-28: thumbs on the button, no voice, the text field open from the start). One tap stands the game still
   (src/clock.js) and opens one card: a thumb up or down and a text field. A thumb alone or text alone is enough. The
   green tick keeps the note, the cross throws it away, and the game goes on where it was. The game never asks for the
   microphone. Old spoken notes kept on a device can still be played and deleted on the grown-ups' page.

   A thumb down also gathers what happened on the screen (details() below), so a fault can be found: named fields picked one
   by one, never a child's name, a player id, or anything typed. The last few things that happened wait in memory only
   (ring), and are gone as soon as another player is open or a player is deleted. Of a fault only that it happened. A thumb up keeps only the short line of where he was.

   Where a note goes depends on who gives it, and the card's `who` decides:
     child   the note is kept in this browser on this device (IndexedDB, `gromonsters-notes`). A grown-up reads it and deletes
             it on the grown-ups' page, tab "Beskeder". Deleting or resetting a player deletes that player's notes too. Since
             2027-01-01 (Steve) it also goes to us as one play data row of the kind `child_note` (sendChild), with
             the same switch as the rest ("Send spilledata"): off, nothing goes. It goes when it is written. What already lay
             on a device stays there, but for Steve's own two (sendOld).
     grown   the note is kept on this device in the same way, and its thumb, its typed text and (thumb down) those
             details go to Steve as one play data row of the kind `feedback` (sendGrown):
             the same road as "Skriv til Steve" on the grown-ups' page, with the same switch ("Send spilledata"), and
             without the child's name or any id: only the day it was written (src/playlog.js). Where
             nothing can be sent, the card says that the note stays on this device.
     steve   every note on localhost: serve.py saves it on this Mac in feedback/.
   Everywhere else a new note starts as the child's. The small lock "Voksen" makes it the grown-up's: a two-second hold and
   then a question a grown-up answers at once and a child of 9 does not (G.grownGate, src/screens/parent.js). It is only for that one note, and what is on the card then
   is thrown away: nothing typed as the child can ever be sent as the grown-up's. In doubt it is the child's.

   On from the start everywhere in the test phase (ON_FROM_START). A grown-up's choice on the grown-ups' page, tab Tablet
   (G.settings.feedback), is kept and wins on every visit but one with ?feedback=0: that one has no button, whatever is
   saved, and saves nothing. Never shown to robots (?fast=1). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, R = G.clock.real;
  var qs = new URLSearchParams(location.search);
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var MEMORY = !!G.trying || (qs.get('profile') === 'new' && qs.get('keep') !== '1'); // a made-up child's notes are never kept
  var BARS = 36, TEXT_MAX = 1000;       // BARS: how an old spoken note is drawn

  G.i18n.add({
    da: { 'fbk.open': 'Sig hvad du synes', 'fbk.up': 'God', 'fbk.down': 'Ikke god', 'fbk.pen': 'Skriv', 'fbk.send': 'Gem', 'fbk.close': 'Luk',
      'fbk.play': 'Hør', 'fbk.thanks': 'Tak!', 'fbk.whoSteve': 'Steve', 'fbk.whoGrown': 'Voksen', 'fbk.stays': 'Beskeden bliver på denne enhed.', 'fbk.sends': 'Sendes til Steve.', 'fbk.sendsAll': 'Sendes til Steve med det, der skete på skærmen.',
      'fbk.fail': 'Ikke gemt. Prøv igen.', 'fbk.ph': 'Skriv her',
      'gu.t.notes': 'Beskeder', 'gu.h.notes': 'Beskeder fra børnene', 'gu.h2.notes': 'Børnenes beskeder bliver på denne enhed.', 'gu.h2.notesSend': 'Børnenes beskeder gemmes på denne enhed, og nye sendes også til os.', 'fbk.none': 'Ingen beskeder endnu.', 'fbk.kids': 'Børnene',
      'fbk.steveNote': 'Dine egne beskeder ligger på denne Mac.', 'fbk.del': 'Slet', 'fbk.delSure': 'Tryk igen', 'fbk.noName': 'Uden navn', 'fbk.broken': 'Beskederne kunne ikke hentes.',
      'fbk.done': 'Klaret', 'fbk.more': 'Det skete på skærmen', 'fbk.said': 'svarede {x}', 'fbk.wasRight': 'rigtigt svar: {x}', 'fbk.ok': 'rigtigt',
      'fbk.d.task': 'Opgaven', 'fbk.d.choices': 'Muligheder', 'fbk.d.last': 'Sidste svar', 'fbk.d.life': 'Liv', 'fbk.d.team': 'Hold', 'fbk.d.on': 'Slået til', 'fbk.d.secs': 'Tid på skærmen', 'fbk.d.events': 'Lige før', 'fbk.d.seen': 'Kunne trykkes på', 'fbk.d.version': 'Udgave',
      'fbk.lifeOf': '{a} af {b}', 'fbk.secs': '{n} sek.', 'fbk.mins': '{n} min.', 'fbk.ago': '{t} før: {x}',
      'fbk.e.screen': 'åbnede {x}', 'fbk.e.tap': 'trykkede på {x}', 'fbk.e.idk': 'bad om hjælp', 'fbk.e.error': 'fejl i spillet', 'fbk.e.right': 'klarede en opgave', 'fbk.e.miss': 'ramte ved siden af',
      'fbk.a.home': 'Hjem', 'fbk.a.speak': 'Hør igen', 'fbk.a.idk': 'Hjælp', 'fbk.a.music': 'Musik', 'fbk.a.opt': 'svar {n}', 'fbk.a.tile': 'brik {n}', 'fbk.a.next': 'Videre',
      'fbk.sw': 'Knap til beskeder',
      'fbk.at.title': 'Forsiden', 'fbk.at.setup': 'Ny spiller', 'fbk.at.onboarding': 'Velkomsten', 'fbk.at.camp': 'Lejren', 'fbk.at.map': 'Kortet', 'fbk.at.dex': 'Gromodex', 'fbk.at.parent': 'Voksensiden', 'fbk.at.battle': 'Kamp', 'fbk.at.levels': 'Level og stjerner', 'fbk.at.practice': 'Fem hurtige', 'fbk.at.guess': 'Hvem er det?', 'fbk.at.vippe': 'Vippen', 'fbk.at.navn': 'Stav ordet', 'fbk.at.maal': 'Kort til lang', 'fbk.at.mangler': 'Hvad mangler?', 'fbk.at.chest': 'Kisten', 'fbk.at.numline': 'Tallinjen', 'fbk.at.waffle': 'Vaflen', 'fbk.at.bridge': 'Broen',
      'fbk.at.starter': 'Vælg GroMonster', 'fbk.at.friend': 'Ny ven', 'fbk.at.grow': 'Bliver stor', 'fbk.at.line': 'Tallinjen', 'fbk.at.other': 'I spillet' },
    en: { 'fbk.open': 'Say what you think', 'fbk.up': 'Good', 'fbk.down': 'Not good', 'fbk.pen': 'Type', 'fbk.send': 'Keep', 'fbk.close': 'Close',
      'fbk.play': 'Listen', 'fbk.thanks': 'Thanks!', 'fbk.whoSteve': 'Steve', 'fbk.whoGrown': 'Grown-up', 'fbk.stays': 'The note stays on this device.', 'fbk.sends': 'Sent to Steve.', 'fbk.sendsAll': 'Sent to Steve with what happened on the screen.',
      'fbk.fail': 'Not saved. Try again.', 'fbk.ph': 'Type here',
      'gu.t.notes': 'Notes', 'gu.h.notes': 'Notes from the children', 'gu.h2.notes': 'The children\'s notes stay on this device.', 'gu.h2.notesSend': 'The children\'s notes are kept on this device, and new ones are also sent to us.', 'fbk.none': 'No notes yet.', 'fbk.kids': 'The children',
      'fbk.steveNote': 'Your own notes are on this Mac.', 'fbk.del': 'Delete', 'fbk.delSure': 'Tap again', 'fbk.noName': 'No name', 'fbk.broken': 'The notes could not be read.',
      'fbk.done': 'Done', 'fbk.more': 'What happened on the screen', 'fbk.said': 'answered {x}', 'fbk.wasRight': 'right answer: {x}', 'fbk.ok': 'right',
      'fbk.d.task': 'The task', 'fbk.d.choices': 'Choices', 'fbk.d.last': 'Last answer', 'fbk.d.life': 'Life', 'fbk.d.team': 'Team', 'fbk.d.on': 'Turned on', 'fbk.d.secs': 'Time on the screen', 'fbk.d.events': 'Just before', 'fbk.d.seen': 'Could be tapped', 'fbk.d.version': 'Version',
      'fbk.lifeOf': '{a} of {b}', 'fbk.secs': '{n} sec.', 'fbk.mins': '{n} min.', 'fbk.ago': '{t} before: {x}',
      'fbk.e.screen': 'opened {x}', 'fbk.e.tap': 'tapped {x}', 'fbk.e.idk': 'asked for help', 'fbk.e.error': 'a fault in the game', 'fbk.e.right': 'solved one', 'fbk.e.miss': 'missed',
      'fbk.a.home': 'Home', 'fbk.a.speak': 'Listen again', 'fbk.a.idk': 'Help', 'fbk.a.music': 'Music', 'fbk.a.opt': 'answer {n}', 'fbk.a.tile': 'tile {n}', 'fbk.a.next': 'Next',
      'fbk.sw': 'Notes button',
      'fbk.at.title': 'Title', 'fbk.at.setup': 'New player', 'fbk.at.onboarding': 'The welcome', 'fbk.at.camp': 'Camp', 'fbk.at.map': 'Map', 'fbk.at.dex': 'Gromodex', 'fbk.at.parent': 'Grown-ups\' page', 'fbk.at.battle': 'Battle', 'fbk.at.levels': 'Level and stars', 'fbk.at.practice': 'Five quick ones', 'fbk.at.guess': 'Who is it?', 'fbk.at.vippe': 'The seesaw', 'fbk.at.navn': 'Spell the word', 'fbk.at.maal': 'Short to long', 'fbk.at.mangler': 'What is missing?', 'fbk.at.chest': 'The chest', 'fbk.at.numline': 'The number line', 'fbk.at.waffle': 'The waffle', 'fbk.at.bridge': 'The bridge',
      'fbk.at.starter': 'Choosing a GroMonster', 'fbk.at.friend': 'New friend', 'fbk.at.grow': 'Growing up', 'fbk.at.line': 'The number line', 'fbk.at.other': 'In the game' }
  });

  // ---------- pictures ----------
  var THUMB = '<rect x="1.9" y="10.1" width="4.9" height="11" rx="1.7" fill="currentColor"/><path d="M8.3 10.9L12 3.5c.4-.8 1.1-1.2 1.9-1 1.4.2 2.2 1.5 1.9 3l-.7 3.4h4.4c1.6 0 2.7 1.4 2.3 2.9l-1.8 7c-.3 1.3-1.4 2.2-2.7 2.2h-6.6c-1.3 0-2.4-1.1-2.4-2.4z" fill="currentColor"/>';
  var ART = {
    up: THUMB,
    down: '<g transform="matrix(1 0 0 -1 0 24)">' + THUMB + '</g>',
    bin: '<path d="M5.5 8h13l-1 12a1.8 1.8 0 0 1-1.8 1.6H8.3A1.8 1.8 0 0 1 6.5 20z" fill="currentColor"/><path d="M3.8 5.6h16.4M9.3 5.2l.7-2.4h4l.7 2.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 11.5v6.4M14 11.5v6.4" stroke="rgba(0,0,0,.4)" stroke-width="1.7" stroke-linecap="round"/>',
    pause: '<rect x="5.5" y="4" width="4.8" height="16" rx="1.6" fill="currentColor"/><rect x="13.7" y="4" width="4.8" height="16" rx="1.6" fill="currentColor"/>',
    fold: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    // the button: a thumb up and a thumb down together, each with a dark edge so they stay two at 34 px
    both: '<g stroke="#0b1430" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"><g transform="translate(-.6 -.4) scale(.66)" style="color:#b9ffc6">' + THUMB + '</g><g transform="translate(8.8 24.4) scale(.66 -.66)" style="color:#ffcf8f">' + THUMB + '</g></g>'
  };
  function art(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ART[n] + '</svg>'; }
  function btn(cls, html, label, act) {
    var b = G.el('button', cls, html);
    b.type = 'button'; b.dataset.act = act; b.dataset.sfx = 'none'; b.setAttribute('aria-label', G.t(label));
    return b;
  }
  function uid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function mins(ms) { var s = Math.max(ms > 0 ? 1 : 0, Math.round(ms / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* no motor */ } }

  // ---------- is it on ----------
  // For the test phase (Steve, 2026-12-28): on for everybody until a grown-up says no. false here brings back "off until a
  // grown-up turns it on". This is the only place that decides it.
  var ON_FROM_START = true, touched = false;   // touched: the switch was used in this visit, so it shows what it does
  // G.settings.feedback: null until a grown-up touches the switch, and only the switch ever writes true or false
  function on() {
    if (G.fast && !(LOCAL && qs.get('feedback') === '1')) return false;
    if (qs.get('feedback') === '0' && !touched) return false;   // for this visit (tests, films): wins over a saved Til, and nothing is saved
    return G.settings.feedback != null ? !!G.settings.feedback : ON_FROM_START;
  }

  // ---------- the notes kept on this device ----------
  var mem = [];
  function db() {
    return new Promise(function (res, rej) {
      var q = indexedDB.open('gromonsters-notes', 1);
      q.onupgradeneeded = function () { q.result.createObjectStore('notes', { keyPath: 'id' }); };
      q.onsuccess = function () { res(q.result); };
      q.onerror = q.onblocked = function () { rej(q.error || new Error('notes are blocked')); };
    });
  }
  // one step on the store; done only when the browser says it is written down
  function tx(mode, work) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        var t = d.transaction('notes', mode), r = work(t.objectStore('notes'));
        t.oncomplete = function () { d.close(); res(r && r.result); };
        t.onerror = t.onabort = function () { d.close(); rej(t.error || new Error('notes: not written')); };
      });
    });
  }
  var store = {
    put: function (n) {
      if (MEMORY) { mem = mem.filter(function (x) { return x.id !== n.id; }).concat(n); return Promise.resolve(); }
      return tx('readwrite', function (s) { return s.put(n); });
    },
    all: function () {
      return (MEMORY ? Promise.resolve(mem.slice()) : tx('readonly', function (s) { return s.getAll(); }))
        .then(function (a) { return a.sort(function (x, y) { return y.at - x.at; }); });
    },
    del: function (id) {
      if (MEMORY) { mem = mem.filter(function (x) { return x.id !== id; }); return Promise.resolve(); }
      return tx('readwrite', function (s) { return s.delete(id); });
    }
  };
  // a deleted or reset player: that player's notes go too
  function forget(p) {
    empty();
    if (!p || !p.nid) return Promise.resolve();
    return store.all().then(function (a) {
      return Promise.all(a.filter(function (n) { return n.owner === p.nid; }).map(function (n) { return store.del(n.id); }));
    }).catch(function (e) { console.error('notes not deleted', e); });
  }

  // ---------- where he was ----------
  var last = {};      // the screen he is on and what it was opened with
  function where() {
    var w = { screen: G.current(), query: location.search }, s = null, q = last.params || {};
    if (G.profile) { w.grade = G.profile.grade; w.power = G.teamKraft(); }
    if (w.screen === 'battle' && G.Battle && G.Battle.robot) { try { s = G.Battle.robot.state(); } catch (e) { s = null; } }
    if (w.screen === 'battle') { w.wild = q.wildId || null; w.region = q.regionId || (G.creatures[q.wildId] || {}).region || null; }
    if (s) {
      w.phase = s.phase; w.fighter = s.fighter;
      if (s.phase === 'line') w.scene = 'line';
      if (s.task) { w.step = s.task.step; w.task = String(s.task.prompt || ''); w.taskId = s.task.id; }
    }
    // a moment inside a screen that has a name of its own in the list
    var has = function (q) { return !!document.querySelector(q); };
    if (has('.gr-scene, .evolve')) w.scene = 'grow';
    else if (has('.fr-scene, .tier-reveal')) w.scene = 'friend';
    else if (w.screen === 'setup' && has('.step-starter')) w.scene = 'starter';
    return w;
  }
  // never a raw key: a screen without a name of its own is "in the game"
  function atName(k) { return G.t('fbk.at.' + (G.i18n.has('fbk.at.' + k) ? k : 'other')); }
  function placeName(w) {
    w = w || {};
    var t = atName(w.screen || 'title') + (w.scene ? ' · ' + atName(w.scene) : ''), c = w.wild && G.creatures[w.wild], r = w.region && G.regions[w.region];
    if (w.screen === 'battle') t = [t, c && (c.name && typeof c.name === 'object' ? G.tx(c.name) : c.name), r && G.tx(r.name)].filter(Boolean).join(' · ');
    return t;
  }

  // ---------- what happened on the screen ----------
  // The last things that happened, newest last. In memory only: a reload empties it, and nothing here is ever saved by
  // itself. It leaves this list only as part of a note (save). Another player starts with an empty one, also in the same place.
  // At least the last 15, and everything from the last two minutes, up to 60.
  var RING = 15, RING_MAX = 60, RING_MS = 120000, ring = [], lastAnswer = null, since = 0, whose = null, version = null;
  var SMALL = ['vippe', 'navn', 'maal', 'chest', 'waffle', 'bridge', 'numline', 'story'];   // practice is not one: it shows the brain's tasks, as a battle does   // their screens hold only the game's own words
  function empty() { ring = []; lastAnswer = null; }
  function sameChild() { if (whose !== G.profile) { whose = G.profile; empty(); } }
  function saw(what, more) {
    sameChild();
    ring.push(Object.assign({ at: G.clock.now(), what: what }, more));
    while (ring.length > RING_MAX || (ring.length > RING && G.clock.now() - ring[0].at > RING_MS)) ring.shift();
  }
  // no child's name in any text that is kept: every name on this device is taken out (src/playlog.js)
  function noNames(v) { return G.Playlog.noNames(v, G.Playlog.namesHere()).replace(/\s+/g, ' ').trim(); }
  function optText(o) { return o == null ? '' : typeof o !== 'object' ? String(o) : String(o.label || o.say || o.emoji || (o.v != null ? o.v : '')); }
  // what he could pick from in a task, and an answer as a grown-up reads it
  function choicesOf(t) {
    var a = t.ui === 'choice' ? (t.choice || {}).options : t.ui === 'match' ? (t.match || {}).options || (t.match || {}).pieces : (t[t.ui] || {}).tiles;
    return Array.isArray(a) ? a.map(function (o) { return noNames(optText(o)); }) : [];
  }
  function answerSaid(t, v) {
    if (v == null) return '';
    var c = choicesOf(t);
    if ((t.ui === 'choice' || t.ui === 'match') && typeof v === 'number') return c[v] || String(v + 1);
    if (t.ui === 'build' && Array.isArray(v)) return v.map(function (i) { return c[i]; }).join((t.build || {}).op === 'product' ? ' × ' : ' + ');
    return noNames(Array.isArray(v) ? v.join(', ') : typeof v === 'boolean' ? '' : v);
  }
  // called by src/battle.js for every answer: value is null when he asked for help
  function answered(task, value, right, ok) {
    var said = answerSaid(task, value), sol = answerSaid(task, right);
    sameChild();
    var asked = noNames(task.prompt);
    lastAnswer = { id: task.id, step: task.step, text: asked, given: said, right: sol, ok: !!ok };
    saw(value == null ? 'idk' : 'answer', { step: task.step, text: asked, given: said, right: sol, ok: !!ok });
  }
  function textOf(sel) { return noNames([].map.call(document.querySelectorAll(sel), function (e) { return e.innerText || ''; }).join(' ')); }
  // the named things on the screen now, by the code's own names (data-act), never by their labels
  function namedThings() {
    var out = [];
    [].forEach.call(document.querySelectorAll('.screens [data-act]'), function (e) {
      var r = e.getBoundingClientRect(), n = e.dataset.act;
      if (out.indexOf(n) < 0 && r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden') out.push(n);
    });
    return out;
  }
  // Built from named fields only, then held to the same list once more (G.Playlog.details, src/playlog.js).
  function details() {
    sameChild();
    var w = where(), now = G.clock.now(), s = null, d;
    d = { version: version, screen: w.screen, scene: w.scene, region: w.region, wild: w.wild, phase: w.phase, fighter: w.fighter, grade: w.grade, power: w.power,
      secs: Math.round((now - since) / 1000), last: lastAnswer, seen: namedThings(),
      team: G.profile ? (G.profile.team || []).filter(Boolean).map(function (id) { return G.formId(G.profile, id); }) : [],
      on: { slips: G.isOn('slips'), finish: G.isOn('finish'), ask: G.isOn('ask'), line_turns: G.isOn('lineTurns'), guardian: G.isOn('guardian'), tree: G.isOn('tree'),
        nature: G.isOn('ambience'), music: G.settings.musicOn !== false, voice: G.settings.voice !== false, still: document.documentElement.classList.contains('still') },
      events: ring.map(function (e) { return { ago: Math.round((now - e.at) / 1000), what: e.what, name: e.name, step: e.step, text: e.text, given: e.given, right: e.right, ok: e.ok }; }) };
    if (w.screen === 'battle' && G.Battle && G.Battle.robot) { try { s = G.Battle.robot.state(); } catch (e) { s = null; } }
    if (s && s.phase !== 'none') {
      d.mode = s.mode;
      d.life = { mine: s.life, mine_max: s.lifeMax, wild: s.wildLife, wild_max: s.wildLifeMax, streak: s.streak, first_try: s.firstTry, tasks: s.tasks };
      if (s.task && s.phase !== 'line' && s.phase !== 'offer' && s.phase !== 'result') d.task = { id: s.task.id, step: s.task.step, kind: s.task.ui, text: noNames(s.task.prompt),
        shown: textOf('.bt-panel'), choices: choicesOf(s.task), right: answerSaid(s.task, s.solution) };
    } else if (SMALL.indexOf(w.screen) >= 0) {
      d.task = { kind: w.screen, shown: textOf('.screen-' + w.screen), choices: [].map.call(document.querySelectorAll('.screen-' + w.screen + ' button[data-act]'), function (b) { return noNames(b.textContent); }).filter(function (t) { return t && t.length < 25; }) };
    }
    return G.Playlog.details(d);
  }
  // taps on named buttons, but not on this card, nor on the pages of the grown-ups and of a new player
  window.addEventListener('click', function (ev) {
    try {
      var b = ev.target.closest && ev.target.closest('[data-act]'), on = G.current && G.current();
      if (b && !b.closest('.fbk-root') && b.dataset.act !== 'feedback' && on !== 'parent' && on !== 'setup' && on !== 'title') saw('tap', { name: b.dataset.act });
    } catch (e) { /* the list never breaks the game */ }
  }, true);
  // faults: only that one happened, never a word of it
  function fault() { try { saw('error'); } catch (e) { /* nothing */ } }
  window.addEventListener('error', function (e) { if (e.message) fault(); });
  window.addEventListener('unhandledrejection', fault);
  var told = console.error;
  console.error = function () { fault(); return told.apply(console, arguments); };
  // the small games tell right and wrong only by their sound
  var sound = G.sfx;
  G.sfx = function (n) { if ((n === 'right' || n === 'miss') && SMALL.indexOf(G.current()) >= 0) saw(n); return sound.apply(G, arguments); };
  // which build this is: injected via GROMONSTERS_BUILD (prod, test, local serve.py) or GROMONSTERS_SYNC
  version = (window.GROMONSTERS_BUILD && (window.GROMONSTERS_BUILD.token || window.GROMONSTERS_BUILD.commit)) || (window.GROMONSTERS_SYNC || {}).version || null;
  if (!version && !LOCAL) window.addEventListener('load', function () {
    fetch('version.txt').then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { if (/^[0-9a-f]{40}\+?\s*$/.test(t)) version = t.trim().slice(0, 12); }).catch(function () { /* no net: no version */ });
  });

  // ---------- how an old spoken note is drawn ----------
  // many levels to BARS bars
  function toBars(list) {
    var out = [];
    for (var i = 0; i < BARS; i++) {
      var a = Math.floor(i * list.length / BARS), b = Math.max(a + 1, Math.floor((i + 1) * list.length / BARS)), m = 0;
      for (var k = a; k < b && k < list.length; k++) m = Math.max(m, list[k]);
      out.push(Math.round(m * 100) / 100);
    }
    return out;
  }
  function barsHtml(bars) { return bars.map(function (v) { return '<i style="--v:' + Math.max(0.08, Math.min(1, +v || 0)) + '"></i>'; }).join(''); }

  // ---------- playing a note: its parts one after another ----------
  var playing = null;
  function stopPlaying() { var p = playing; playing = null; if (p) p.end(); }
  // parts: [{blob or src, ms}]; b: the play button; bars: the row of bars that fills as it plays
  function playParts(parts, b, bars, onStart) {
    if (playing && playing.b === b) { stopPlaying(); return; }
    stopPlaying();
    var total = parts.reduce(function (a, p) { return a + (p.ms || 0); }, 0) || 1, before = 0, i = -1, au = new Audio(), url = null, raf = 0;
    var me = playing = { b: b, end: function () {
      R.cancelAnimationFrame(raf); au.onended = au.onerror = null; au.pause(); if (url) URL.revokeObjectURL(url);
      b.innerHTML = G.icon('play'); b.classList.remove('is-playing'); fill(0);
    } };
    function fill(f) { [].forEach.call(bars.children, function (x, n) { x.classList.toggle('on', f > 0 && n < f * bars.children.length); }); }
    function frame() { if (playing !== me) return; fill((before + au.currentTime * 1000) / total); raf = R.requestAnimationFrame(frame); }
    function fail(e) { if (e && e.name === 'AbortError') return; if (playing === me) stopPlaying(); console.warn('note could not be played', e); }
    function next() {
      if (playing !== me) return;
      if (i >= 0) before += parts[i].ms || 0;
      if (++i >= parts.length) { stopPlaying(); return; }
      if (url) URL.revokeObjectURL(url);
      url = parts[i].blob ? URL.createObjectURL(parts[i].blob) : null;
      au.src = url || parts[i].src; au.play().catch(fail);
    }
    au.onended = next; au.onerror = fail;
    b.innerHTML = art('pause'); b.classList.add('is-playing');
    next(); frame();
    if (onStart) onStart();
  }

  // ---------- the card ----------
  // a computer with a real keyboard and no touch: there the cursor stands in the field at once
  var KEYBOARD = !navigator.maxTouchPoints && !!window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  var P = null;       // the open card
  // the keys while the card is open, wherever the focus is: Escape closes it, and none reaches the game
  function keys(ev) {
    if (!P) return;
    if (ev.type === 'keydown' && ev.key === 'Escape') { ev.stopImmediatePropagation(); if (P.gate) P.gate(); else close(); }
    else if (!P.root.contains(ev.target)) ev.stopImmediatePropagation();
  }
  function open() {
    if (P) return;
    G.clock.pause();
    var stage = document.getElementById('stage'), root = G.el('div', 'fbk-root');
    root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', G.t('fbk.open'));
    P = { root: root, thumb: null, busy: false, who: LOCAL ? 'steve' : 'child', where: where(), details: null, timers: [] };
    try { P.details = details(); } catch (e) { /* a note without details is still a note */ }   // now: the card itself is not part of what happened
    var card = P.card = G.el('div', 'fbk-card panel');
    root.appendChild(G.el('div', 'fbk-veil'));
    // his own GroMonster looks over the edge
    P.friend = G.el('div', 'fbk-friend'); P.friend.appendChild(G.picture((G.profile && G.partnerId()) || 'mosli')); root.appendChild(P.friend);
    if (P.who !== 'steve') whoChip(card);
    var x = btn('btn btn-round fbk-close', G.icon('close'), 'fbk.close', 'fbk-close'); G.tap(x, close); card.appendChild(x);

    var thumbs = G.el('div', 'fbk-thumbs');
    P.thumbs = ['up', 'down'].map(function (k) {
      var b = btn('btn fbk-thumb is-' + k, art(k), 'fbk.' + k, 'fbk-' + k);
      G.tap(b, function () { if (P.busy) return; P.thumb = P.thumb === k ? null : k; buzz(12); paint(); if (KEYBOARD) P.text.focus({ preventScroll: true }); });
      thumbs.appendChild(b); return b;
    });
    card.appendChild(thumbs);

    var row = G.el('div', 'fbk-row');
    P.text = G.el('textarea', 'fbk-text'); P.text.maxLength = TEXT_MAX; P.text.rows = 3; P.text.placeholder = G.t('fbk.ph');
    P.text.setAttribute('aria-label', G.t('fbk.pen')); P.text.dataset.act = 'fbk-text';
    P.text.addEventListener('input', paint);
    P.text.addEventListener('focus', function () { root.classList.add('is-typing'); });
    // a moment later, so the card has not moved from under the finger that taps the tick
    P.text.addEventListener('blur', function () { if (P) later(function () { if (document.activeElement !== P.text) root.classList.remove('is-typing'); }, 300); });
    row.appendChild(P.text);
    P.send = btn('btn btn-green btn-round fbk-send', G.icon('check'), 'fbk.send', 'fbk-send');
    G.tap(P.send, save);
    row.appendChild(P.send);
    card.appendChild(row);
    P.note = G.el('div', 'fbk-note'); P.note.setAttribute('role', 'status'); card.appendChild(P.note);

    root.appendChild(card);
    // nothing typed or tapped here reaches the game under it
    ['keydown', 'keyup', 'keypress'].forEach(function (n) {
      root.addEventListener(n, function (ev) { ev.stopPropagation(); });
      window.addEventListener(n, keys, true);
    });
    root.addEventListener('contextmenu', function (ev) { if (!P || ev.target !== P.text) ev.preventDefault(); });
    P.inert = [].filter.call(stage.children, function (e) { return !e.inert; });
    P.inert.forEach(function (e) { e.inert = true; });
    stage.appendChild(root);
    root.tabIndex = -1;
    paint();
    (KEYBOARD ? P.text : root).focus({ preventScroll: true });   // on a tablet the keyboard comes only when the field is tapped
  }

  function paint() {
    if (!P) return;
    var go = !!(P.thumb || P.text.value.trim()) && !P.busy;
    P.root.dataset.thumb = P.thumb || '';
    ['up', 'down'].forEach(function (k, i) { P.thumbs[i].classList.toggle('on', P.thumb === k); P.thumbs[i].setAttribute('aria-pressed', String(P.thumb === k)); });
    P.send.classList.toggle('is-off', !go); P.send.setAttribute('aria-disabled', String(!go));
    tell(P.failed ? 'fbk.fail' : P.who === 'child' ? (canSend() ? 'fbk.sends' : 'fbk.stays') : P.who === 'steve' ? null : !canSend() ? 'fbk.stays' : P.thumb === 'down' ? 'fbk.sendsAll' : 'fbk.sends');
  }
  function tell(line) { P.note.textContent = line ? G.t(line) : ''; }
  function later(fn, ms) { var p = P, t = R.setTimeout(function () { if (P === p) fn(); }, ms); p.timers.push(t); return t; }

  // the grown-up's thumb and text can leave this device: src/playlog.js can send, and the switch "Send spilledata" is on
  function canSend() { return !!(G.playlog && G.playlog.on && G.settings.playData === true); }
  // a grown-up's note to Steve: one row, these fields picked by name. Never a child's note
  function sendGrown(n) {
    if (n.who !== 'grown' || !canSend() || !(n.text || n.thumb)) return;
    try { G.playlog.log('feedback', { text: n.text, thumb: n.thumb, screen: n.where.screen, details: n.details }); G.playlog.flush(); } catch (e) { /* the log never breaks the game */ }
  }

  // a child's note to us: one row of its own kind, where play data is on. What went is marked, so a note is never sent twice.
  // old: it was written before the children's notes went anywhere
  // names: what the players were called when the notes were written, so an older name goes out too
  function sendChild(n, old, names) {
    if (n.who === 'grown' || n.who === 'steve' || n.sent || !(n.text || n.thumb) || !canSend()) return false;
    try {
      var p = ((G.data && G.data.profiles) || []).concat(G.profile || []).filter(function (x) { return x && n.owner && x.nid === n.owner; })[0];
      if (!G.playlog.log('child_note', { text: n.text, thumb: n.thumb, screen: (n.where || {}).screen, details: n.details }, p ? G.Playlog.idFor(p) : '-', old ? n.at : undefined, [n.name].concat(names || []))) return false;
      n.sent = Date.now(); store.put(n).catch(function (e) { console.warn('note not marked', e); });
      return true;
    } catch (e) { return false; }
  }
  // Steve's own two tablets send the notes that already lie there, once (Steve, 2027-01-01). They are the only ones with play data
  // on and neither a yes nor a family code written down: it was turned on there before those were kept (2026-12-30), and every
  // family has both. A family's old notes stay where they are. The names on all notes here go out of the text, whoever wrote it
  var swept = false;
  function sweep() {
    var s = G.settings;
    if (swept || G.trying || !canSend()) return;
    swept = true;
    store.all().then(function (a) {
      var names = a.map(function (x) { return x.name; }), now = (G.data.profiles || []).map(function (p) { return p ? p.name : ''; }), n = 0;
      // a name from before names were kept (G.nameGone): the notes know it
      names.forEach(function (x) { if (x && now.indexOf(x) < 0) G.nameGone(x); });
      var mine = !s.oldNotes && !s.consent && !s.familyCode;
      if (mine) s.oldNotes = true;   // first, so a tablet that is shut here never sends them twice; the log keeps what waits
      G.save();
      if (mine) a.slice().reverse().forEach(function (x) { if (sendChild(x, true, names)) n++; });
      if (n) G.playlog.flush();
    }).catch(function () { swept = false; /* they stay where they are, and are looked for again */ });
  }

  // the way for a grown-up: a small lock. Two seconds of holding bring a question for grown-ups, and until it is right
  // nothing changes. Held once more, the note is the child's again.
  function whoChip(card) {
    var b = G.el('button', 'fbk-who', '<span class="fbk-fill"></span>' + G.icon('lock') + '<b></b>'), t = 0;
    b.type = 'button'; b.dataset.act = 'fbk-who'; b.dataset.sfx = 'none'; b.querySelector('b').textContent = G.t('fbk.whoGrown');
    function show() { b.classList.toggle('is-grown', P.who === 'grown'); b.setAttribute('aria-pressed', String(P.who === 'grown')); }
    function off() { R.clearTimeout(t); t = 0; b.classList.remove('holding'); }
    function down() {
      if (t || P.busy) return;
      b.classList.add('holding');
      t = later(function () {
        off();
        if (P.busy || P.gate) return;
        if (P.who === 'child') sum(b, turn); else turn();
      }, 2000);
    }
    function turn() {
      // what is already on the card was given by the other one: it is not carried over
      P.who = P.who === 'child' ? 'grown' : 'child';
      P.thumb = null; P.text.value = ''; P.noteId = null; P.failed = false; P.text.blur();
      buzz(30); show(); paint(); if (KEYBOARD) P.text.focus({ preventScroll: true });
    }
    b.addEventListener('pointerdown', down);
    b.addEventListener('keydown', function (ev) { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) down(); });
    ['pointerup', 'pointerleave', 'pointercancel', 'keyup', 'blur'].forEach(function (n) { b.addEventListener(n, off); });
    show(); card.appendChild(b);
  }

  // the question, over the card. The cross and Escape lead back to the card as it was
  function sum(from, yes) {
    var p = P, over = G.el('div', 'fbk-gate'), x = btn('btn btn-round fbk-close', G.icon('close'), 'fbk.close', 'fbk-gate-close');
    function away() { if (P === p) P.gate = null; over.remove(); p.card.inert = false; }
    P.gate = function () { away(); from.focus({ preventScroll: true }); };
    P.card.inert = true;
    G.grownGate(over, function () { if (P !== p || !p.gate) return; away(); yes(); }).appendChild(x);
    G.tap(x, p.gate);
    P.root.appendChild(over); x.focus({ preventScroll: true });
  }

  function nope(e) { e.classList.remove('nope'); void e.offsetWidth; e.classList.add('nope'); }

  // ---------- keep it ----------
  function sendToMac(n) {
    return fetch('/__feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: { id: n.id, at: n.at, who: 'steve', thumb: n.thumb, text: n.text, where: n.where, details: n.details } }) })
      .then(function (r) { if (!r.ok) throw new Error('serve.py answered ' + r.status); });
  }
  function save() {
    if (!P || P.busy) return;
    var text = P.text.value.trim();
    if (!P.thumb && !text) return;
    P.busy = true; P.failed = false; paint();
    var p = P, pr = G.profile, kept;
    var n = { id: P.noteId || (P.noteId = uid()), at: Date.now(), thumb: P.thumb, who: P.who, text: text.slice(0, TEXT_MAX), where: P.where };
    // a thumb up keeps only where he was. A child's words alone keep it too: they are mostly about something that went wrong
    if (P.details && (n.thumb === 'down' || (n.who === 'child' && !n.thumb))) n.details = P.details;
    if (n.who === 'steve') kept = sendToMac(n);
    else {
      if (pr && !pr.nid) { G.Playlog.idOf(pr); G.save(); }
      n.owner = pr ? pr.nid : null; n.name = pr ? pr.name || '' : ''; n.pic = pr ? G.partnerId() : null; n.heard = n.who === 'grown';
      kept = store.put(n);
      // ask the browser not to clear them when the tablet runs low on room
      if (!MEMORY) try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* not offered */ }
    }
    kept.then(function () { sendGrown(n); if (sendChild(n)) G.playlog.flush(); if (P === p) thanks(); }, function (e) {
      console.warn('note not saved', e);
      if (P !== p) return;
      P.busy = false; P.failed = true; nope(P.send); paint();
    });
  }
  function thanks() {
    buzz(40);
    P.root.classList.add('is-thanks');
    var t = G.el('div', 'fbk-thanks');
    for (var i = 0; i < 14; i++) {
      var s = G.el('i', 'fbk-star', G.icon('star'));
      s.style.setProperty('--a', (i * 360 / 14) + 'deg'); s.style.setProperty('--d', (230 + (i % 3) * 70) + 'px');
      s.style.setProperty('--h', ['var(--aur-1)', 'var(--aur-3)', 'var(--gold)', 'var(--aur-6)'][i % 4]);
      t.appendChild(s);
    }
    t.appendChild(P.friend);
    t.appendChild(G.el('div', 'title fbk-tak', G.t('fbk.thanks')));
    P.root.appendChild(t);
    later(close, 1500);
  }
  function close() {
    if (!P) return;
    var p = P; P = null;
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { window.removeEventListener(n, keys, true); });
    stopPlaying(); p.timers.forEach(function (t) { R.clearTimeout(t); });
    p.inert.forEach(function (e) { e.inert = false; });
    p.root.remove();
    G.clock.resume();
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stopPlaying(); });

  // ---------- the button ----------
  var button = null;
  // called by G.go for every screen: each has its own free corner (css/feedback.css)
  function place(screen) {
    if (P) close();       // the game went on by itself: never leave a card over another screen
    sweep();
    stopPlaying();
    // not on the grown-up's welcome, which shows the button itself. Not on the grown-ups' page: it is full to its corners, and a grown-up has "Skriv til Steve" there
    if (!on() || screen === 'try' || screen === 'parent' || screen === 'onboarding') { if (button) { button.remove(); button = null; } return; }
    if (!button) {
      button = btn('btn btn-round fbk-btn', art('both'), 'fbk.open', 'feedback');
      G.tap(button, open);
      document.getElementById('stage').appendChild(button);
    }
    button.dataset.on = screen;
  }

  // ---------- the grown-ups' page: read, and delete ----------
  var side = 'child';    // on the Mac the tab also has 'steve'
  function when(at) {
    try { return new Date(at).toLocaleString(G.LOCALE[G.lang], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return new Date(at).toDateString(); }
  }
  function line(text, cls) { var x = G.el('div', 'fbn-text' + (cls ? ' ' + cls : '')); x.textContent = text; return x; }
  // ----- the details of a thumb down: one readable line, and the rest behind a tap -----
  function creatureName(id) { var c = G.creatures[id]; return c ? (c.name && typeof c.name === 'object' ? G.tx(c.name) : c.name) : ''; }
  // a button's own name in the code, in words where it has some
  function actName(a) {
    if (G.i18n.has('fbk.a.' + a)) return G.t('fbk.a.' + a);
    var m = /^(opt|tile)-(\d+)$/.exec(a), id = a.split('-').pop();
    if (m) return G.t('fbk.a.' + m[1], { n: +m[2] + 1 });
    return /-next$/.test(a) ? G.t('fbk.a.next') : creatureName(id) || (G.regions[id] ? G.tx(G.regions[id].name) : a);
  }
  function answerLine(a) { return [a.given && G.t('fbk.said', { x: a.given }), a.ok ? G.t('fbk.ok') : a.right && G.t('fbk.wasRight', { x: a.right })].filter(Boolean).join(', '); }
  function eventLine(e) {
    if (e.what === 'answer') return answerLine(e);
    return G.t('fbk.e.' + e.what, { x: e.what === 'screen' ? atName(e.name) : e.what === 'tap' ? actName(e.name || '') : e.name || '' });
  }
  function howLong(s) { return s < 90 ? G.t('fbk.secs', { n: s }) : G.t('fbk.mins', { n: Math.round(s / 60) }); }
  var SWITCH = { slips: 'pa.slips', finish: 'pa.finish', ask: 'pa.ask', line_turns: 'pa.line', guardian: 'pa.guardian', tree: 'pa.tree', nature: 'pa.nature', music: 'fbk.a.music', voice: 'pa.voice' };
  function foldOut(mid, d) {
    var t = d.task || {}, last = d.last, on = d.on || {}, life = d.life, list = G.el('dl', 'fbn-more');
    var same = last && (!t.id || last.id === t.id), short = (t.text || t.shown || '').slice(0, 90);
    var one = [short, same && answerLine(last)].filter(Boolean).join(' · ') || howLong(d.secs || 0);
    var b = G.el('button', 'fbn-fold', art('fold') + '<span></span>'); b.type = 'button'; b.dataset.act = 'note-more'; b.dataset.sfx = 'none'; b.setAttribute('aria-expanded', 'false');
    b.querySelector('span').textContent = one;
    b.setAttribute('aria-label', G.t('fbk.more') + ': ' + one);
    [['task', [t.text, t.shown !== t.text && t.shown].filter(Boolean).join(' · ')], ['choices', (t.choices || []).join(', ')],
      ['last', last ? [last.text, answerLine(last)].filter(Boolean).join(' · ') : ''],
      ['life', life ? creatureName(d.fighter) + ' ' + G.t('fbk.lifeOf', { a: life.mine, b: life.mine_max }) + ', ' + creatureName(d.wild) + ' ' + G.t('fbk.lifeOf', { a: life.wild, b: life.wild_max }) : ''],
      ['team', (d.team || []).map(creatureName).filter(Boolean).join(', ')], ['secs', howLong(d.secs || 0)],
      ['events', (d.events || []).slice(-15).map(function (e) { return G.t('fbk.ago', { t: howLong(e.ago || 0), x: eventLine(e) }); }).join('\n')],
      ['on', Object.keys(SWITCH).filter(function (k) { return on[k]; }).map(function (k) { return G.t(SWITCH[k]); }).join(', ')],
      ['seen', (d.seen || []).map(actName).join(', ')], ['version', d.version || '']
    ].forEach(function (r) { if (!r[1]) return; var a = G.el('dt'), c = G.el('dd'); a.textContent = G.t('fbk.d.' + r[0]); c.textContent = r[1]; list.appendChild(a); list.appendChild(c); });
    list.hidden = true;
    G.tap(b, function () { list.hidden = !list.hidden; b.classList.toggle('is-open', !list.hidden); b.setAttribute('aria-expanded', String(!list.hidden)); });
    mid.appendChild(b); mid.appendChild(list);
  }
  function noteRow(n, steve, rerender) {
    var parts = n.parts || [], r = G.el('div', 'fbn-row' + (!steve && !n.heard ? ' is-new' : '') + (n.done ? ' is-done' : ''));
    r.dataset.note = n.id;
    r.appendChild(n.pic && G.creatures[n.pic] ? G.picture(n.pic, 'fbn-pic') : G.el('div', 'fbn-pic fbn-nopic', G.icon(steve ? 'star' : 'paw')));
    r.appendChild(G.el('div', 'fbn-thumb is-' + (n.thumb === 'up' || n.thumb === 'down' ? n.thumb : 'none'), n.thumb === 'up' || n.thumb === 'down' ? art(n.thumb) : ''));
    var mid = G.el('div', 'fbn-mid'), top = G.el('div', 'fbn-top'), nm = G.el('b'), wh = G.el('span');
    nm.textContent = steve ? 'Steve' : n.who === 'grown' ? G.t('fbk.whoGrown') : n.name || G.t('fbk.noName'); wh.textContent = when(n.at) + ' · ' + placeName(n.where);
    top.appendChild(nm); top.appendChild(wh); mid.appendChild(top);
    function heard() { if (steve || n.heard) return; n.heard = true; store.put(n).catch(function (e) { console.warn(e); }); }
    if (parts.length) {
      var row = G.el('div', 'fbn-sound'), b = btn('btn btn-round fbk-play', G.icon('play'), 'fbk.play', 'note-play'), bars = G.el('div', 'fbk-bars');
      bars.innerHTML = barsHtml(toBars(parts.reduce(function (a, p) { return a.concat(p.bars || []); }, [])));
      G.tap(b, function () { playParts(parts, b, bars, function () { heard(); r.classList.remove('is-new'); }); });
      row.appendChild(b); row.appendChild(bars); row.appendChild(G.el('span', 'fbk-time num', mins(parts.reduce(function (a, p) { return a + (p.ms || 0); }, 0))));
      mid.appendChild(row);
      if (n.words) mid.appendChild(line(n.words));   // an old note of Steve's that was written out
    } else heard();      // a thumb or a typed note is seen as soon as it is on the page
    if (n.text) mid.appendChild(line(n.text));
    if (n.details) foldOut(mid, n.details);
    if (n.done) mid.appendChild(line(G.t('fbk.done') + (n.done.what ? ': ' + n.done.what : ''), 'is-wait'));
    r.appendChild(mid);
    if (!steve) {
      var del = btn('btn btn-danger fbn-del', art('bin') + '<span></span>', 'fbk.del', 'note-delete'), lab = del.querySelector('span'), armed = false;
      lab.textContent = G.t('fbk.del');
      G.tap(del, function () {
        if (!armed) {
          armed = true; del.classList.add('armed'); lab.textContent = G.t('fbk.delSure');
          setTimeout(function () { armed = false; del.classList.remove('armed'); lab.textContent = G.t('fbk.del'); }, 4000);
          return;
        }
        stopPlaying(); store.del(n.id).then(rerender, function (e) { console.error(e); rerender(); });
      });
      r.appendChild(del);
    }
    return r;
  }
  function tab(body, rerender) {
    stopPlaying();
    var steve = LOCAL && side === 'steve', head = G.el('div', 'fbn-head');
    if (LOCAL) {
      var seg = G.el('div', 'seg');
      [['child', 'fbk.kids'], ['steve', 'fbk.whoSteve']].forEach(function (o) {
        var b = G.el('button', 'seg-btn' + (o[0] === side ? ' on' : ''), G.t(o[1])); b.type = 'button'; b.dataset.act = 'notes-' + o[0];
        G.tap(b, function () { side = o[0]; rerender(); }); seg.appendChild(b);
      });
      head.appendChild(seg);
    }
    if (steve) head.appendChild(G.el('div', 'set-note', G.t('fbk.steveNote')));
    if (LOCAL) body.appendChild(head);
    if (!steve) { var goes = document.querySelector('.gu-head .gu-h small'); if (goes) goes.textContent = G.t(canSend() ? 'gu.h2.notesSend' : 'gu.h2.notes'); }
    var list = G.el('div', 'fbn-list'); body.appendChild(list);
    var got = steve ? fetch('/__feedback-notes', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('serve.py answered ' + r.status); return r.json(); }).then(function (j) { return j.notes; }) : store.all();
    got.then(function (a) {
      if (!list.isConnected) return;
      if (!a.length) { list.appendChild(G.el('div', 'pa-empty', G.t('fbk.none'))); return; }
      a.forEach(function (n) { list.appendChild(noteRow(n, steve, rerender)); });
    }).catch(function (e) { console.warn('notes', e); if (list.isConnected) list.appendChild(G.el('div', 'pa-empty', G.t('fbk.broken'))); });
  }

  G.feedback = {
    on: on, place: place, open: open, close: close, tab: tab, forget: forget, placeName: placeName, where: where,
    // the switch on the tab Tablet
    setOn: function (v) { touched = true; G.settings.feedback = !!v; G.save(); place(G.current()); },
    entered: function (name, params) { last = { name: name, params: params || null }; since = G.clock.now(); saw('screen', { name: name }); },
    answered: answered, details: details, sendsChild: canSend,
    // does the grown-ups' page show the tab: the button is on, or there are notes from when it was
    wanted: function () { return on() ? Promise.resolve(true) : store.all().then(function (a) { return a.length > 0; }, function () { return false; }); },
    // made-up notes for the try link: an old spoken one (a recorded game line stands in for the child's voice), one with a thumb
    // down and what happened, and a typed one
    sample: function () {
      if (!MEMORY || mem.length) return Promise.resolve();
      var dir = 'assets/voice/da/';
      return fetch(dir + 'index.json').then(function (r) { return r.json(); }).then(function (ix) {
        var lines = Object.keys(ix).filter(function (s) { return s.length > 20 && s.length < 45 && s.indexOf('[en]') !== 0; }).slice(0, 1);
        return Promise.all(lines.map(function (s) { return fetch(dir + ix[s]).then(function (r) { return r.blob(); }); }));
      }).then(function (blobs) {
        function wave(k) { var a = []; for (var i = 0; i < BARS; i++) a.push(0.15 + 0.7 * Math.abs(Math.sin(i * 0.55 + k) * Math.cos(i * 0.21 + k))); return a; }
        var t = Date.now(), min = 60000;
        mem = [
          { id: 's1', who: 'child', at: t - 9 * min, name: 'Test', pic: 'mosli', thumb: 'up', text: '', heard: false, where: { screen: 'battle', wild: 'crabbi', region: 'bay' }, parts: [{ blob: blobs[0], ms: 2400, bars: wave(1) }] },
          { id: 's2', who: 'child', at: t - 55 * min, name: 'Test', pic: 'mosli', thumb: 'down', text: '', heard: false, where: { screen: 'battle', wild: 'crabbi', region: 'bay' },
            details: G.Playlog.details({ screen: 'battle', region: 'bay', wild: 'crabbi', fighter: 'mosli', phase: 'task', grade: 1, secs: 74, team: ['mosli', 'elko'], life: { mine: 12, mine_max: 20, wild: 8, wild_max: 20 },
              task: { id: 'a', step: 't10', kind: 'choice', text: 'Hvad er 7 + 5?', choices: ['11', '12', '13'], right: '12' }, last: { id: 'a', step: 't10', text: 'Hvad er 7 + 5?', given: '11', right: '12', ok: false },
              on: { ask: true, music: true, voice: true }, seen: ['home', 'speak', 'opt-0', 'opt-1', 'opt-2', 'idk'],
              events: [{ ago: 74, what: 'screen', name: 'battle' }, { ago: 31, what: 'answer', given: '9', right: '9', ok: true }, { ago: 9, what: 'tap', name: 'opt-0' }, { ago: 9, what: 'answer', given: '11', right: '12', ok: false }] }) },
          { id: 's3', who: 'child', at: t - 26 * 60 * min, name: 'Test', pic: 'mosli', thumb: 'up', text: 'jeg vil have en drage', heard: true, where: { screen: 'camp' } }
        ];
      });
    },
    _state: function () { return P && { thumb: P.thumb, steve: P.who === 'steve', who: P.who, busy: P.busy, gate: !!P.gate, details: !!P.details }; }
  };
})();
