/* Play data (slice 6, ../../slice-6.md): what happened in a real play, sent to the Supabase table public.play_events
   (../../supabase/001_play_events.sql). The game can only add rows: it cannot read, change or delete.

     one row: { id, player, kind, happened_at, game_version, test, data, family_code }
     family_code: the family's own code (G.settings.familyCode), so a parent can ask for a copy of the rows or have them
     deleted. Left out when there is none (a yes from before the code), and never there on `feedback` and `voice_flag` (NO_FAMILY).
     The table takes a request only when all its rows have the same fields, so rows with and without it never share one (shape)
     data always holds: tablet (a random id kept on this tablet), visit (a random id for this page load), ms (since load).
     Not on a `feedback` row: they would lead from a note to the rows that carry the name. Such a row goes in a request of its
     own too, and knows only its day: happened_at and received_at are both noon of that day (dayOnly; the table makes the second the same as the first, and at most noon tomorrow by its own clock), and its details say in
     which order things happened, not how many seconds apart

   Who: `player` is a random id kept on the player's own save (profile.logId, "p_" and 16 hex digits, made the first time
   a row needs it). Before a player is open (the title, setup) it is "-". Nothing else is ever let in there (playerId), so
   the typed name can not get in, and a row an older version left waiting on the tablet under a name goes as "-".
   A row of the kind `feedback` never has any player id at all: there `player` is always "-", and the names of the children
   on this tablet are taken out of what the grown-up typed (noNames).

   What is never sent: the name typed under "Dit navn", the words he spells, anything spoken, any
   picture or sound. The question text goes only with a note about it. What a child types goes only as a `child_note` (below), with the same switch as the rest. In the texts that can hold one (a grown-up's note, its details, the message
   of a script error) every player's name on this tablet is taken out first (withoutNames). Rows are built from named
   fields picked here (fromTask), never by copying a task, and every value in
   `data` must pass slim(): numbers, true/false and short tokens without spaces. Free text reaches a row only in the
   two grown-up kinds of slice 9 (FREE): `feedback` (data.text, a note from the grown-ups' page or one given as "Voksen"
   on the notes card, at most 1000 characters; the card adds data.thumb, up or down, data.screen and, with a thumb down,
   data.details: what was on the screen, the task's own words and the answers among it, only the fields named in DETAILS
   below and never a child's name) and `voice_flag` (data.line, a recorded sentence flagged on voice.html, at most 300).
   And in `child_note` (since 2027-01-01): a child's note from the card, with the thumb, the typed text and what happened in the
   last two minutes. Unlike a grown-up's note it is an ordinary row: the player's random id, the exact time and the family's
   code, so it can be held against the play before it and is found when a family asks for a copy or a deletion. The names of
   the players on this tablet are taken out. It never goes to PostHog.

   On only when the page carries window.GROMONSTERS_SYNC = { url, key, version } (publish.py writes it into the published
   page; a plain local run has none and sends nothing). Off with ?fast=1 (the robot players and first-loss.cjs),
   ?profile=new (every test run's throwaway player, the finger player too), ?nolog=1, and when the grown-ups' switch
   "Send spilledata" is off. It is off from the start: only G.settings.playData === true, a grown-up's own yes, lets
   anything queue or leave the tablet.
   A link with ?nolog=1 (slice 8, for the teachers) also turns that switch off on the tablet and saves it (nologSettle),
   so a later visit without the ending sends nothing either. A grown-up can turn it back on on the parent page.
   Rows from localhost, or with ?test=1, are marked test = true.

   The game never waits for it. Rows wait on the tablet (localStorage, at most 2000, the oldest dropped) and go in
   batches of up to 50, a few seconds after they were made. A batch keeps its exact rows until the server answers, so a
   second try is the same request: a 409 (these ids are there already) can only mean an earlier try landed. A batch is
   kept on the tablet too, so a reload sends it again as it was. No network: nothing is tried until the browser says it
   is back online. A fault on the server's side, 540 (the project is paused) among them: the same batch is tried again,
   more and more slowly. 401, 402, 403 or 404: the server turns this game away (a wrong key, no table, or the project is not
   itself just now). That may be put right again, so nothing is thrown away: the rows wait as they are, new ones join them,
   nothing more is tried today, and the first visit on a later day tries again. (Before 2026-12-28 the rows were thrown away and
   the tablet stayed silent for good, marked with OLD_DEAD. That mark is taken off, so such a tablet sends again.)
   When the page is closed or hidden, one batch goes with keepalive. Every entry point swallows its own faults. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var TABLE = 'play_events';
  var MAX_QUEUE = 2000;
  var BATCH = 50;
  var MAX_ERRORS = 8;
  var STORE = 'gromonsters.playlog';
  var TABLET = 'gromonsters.tablet';
  var OLD_DEAD = 'gromonsters.playdead';
  var REST = 'gromonsters.playrest';   // turned away: by which key, and on which day
  var ADOPT_MS = 30000;   // a visit's copy with no heartbeat for this long belongs to a visit that is gone
  var BEAT_MS = 5000;
  var TOKEN = /^[A-Za-z0-9_.:+-]{1,40}$/;
  var KINDS = ['open', 'close', 'screen', 'battle_start', 'answer', 'watch', 'battle_end', 'mini_start', 'mini_round', 'mini_end', 'friend', 'growth', 'step', 'setup', 'error', 'stall', 'feedback', 'voice_flag', 'consent', 'child_note'];
  // what a grown-up writes or flags never carries the family's code: it would tie the note to the family
  var NO_FAMILY = ['feedback', 'voice_flag'];
  var FAMILY = /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;   // as the table checks it (../../supabase/002_family_code_and_retention.sql)
  function familyId(v) { return typeof v === 'string' && FAMILY.test(v) ? v : null; }
  // slice 9: the only rows that carry free text, each in one named field, written by a grown-up: a note from the
  // grown-ups' page ("Skriv til Steve") or a note given as a grown-up on the notes card (src/feedback.js), and a voice line flagged on voice.html. Everything else still goes through slim().
  var FREE = { feedback: { field: 'text', max: 1000 }, voice_flag: { field: 'line', max: 300 }, child_note: { field: 'text', max: 1000 } };
  // PostHog never gets these (mirrorPosthog). Two children who play in one page load share them, so any of them would tie
  // the two together: the tablet, the visit, ms (happened_at minus ms is the moment the page loaded, the same for both),
  // the mark that one player took over from another, the window's size, and which place on the tablet a player has.
  // Supabase keeps them.
  var SHARED = ['tablet', 'visit', 'ms', 'handover', 'w', 'h', 'place'];
  // where one player can give way to another. How long such a screen was open began with the one before: a `screen` row
  // from there goes to PostHog without its secs (its time minus secs is the moment the other one's last row was made)
  var BETWEEN = ['title', 'setup', 'parent', 'onboarding'];
  var TOPICS = ['tal', 'ord', 'logik', 'engelsk', 'natur', 'hjerte'];
  var HEART = ['feel', 'help', 'breathe', 'grit', 'team'];

  function uuid() {
    try { if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* fall through */ }
    var b = [], i;
    for (i = 0; i < 16; i++) b.push(Math.floor(Math.random() * 256));
    try { var a = new Uint8Array(16); crypto.getRandomValues(a); b = Array.prototype.slice.call(a); } catch (e) { /* Math.random it is */ }
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    var h = b.map(function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  // Remove lone UTF-16 surrogates without RegExp lookbehind (Safari/iPadOS < 16.4 compatibility).
  function stripSurrogates(s) {
    var out = '', i, c, n;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDBFF) {
        n = i + 1 < s.length ? s.charCodeAt(i + 1) : 0;
        if (n >= 0xDC00 && n <= 0xDFFF) { out += s[i] + s[i + 1]; i++; }
      } else if (c < 0xDC00 || c > 0xDFFF) out += s[i];
    }
    return out;
  }

  // The only two things `player` can be: nobody yet, or a player's random id. Both fit the table's check (1 to 40 characters).
  var LOG_ID = /^p_[0-9a-f]{16}$/;
  function playerId(v) { return typeof v === 'string' && LOG_ID.test(v) ? v : '-'; }
  function newLogId() { var h = uuid().replace(/-/g, ''); return 'p_' + h.slice(0, 12) + h.slice(-4); }   // without the uuid's fixed digits
  function cleanName(v) {
    var s = typeof v === 'string' ? v : (v == null ? '' : String(v));
    try { s = s.normalize('NFC'); } catch (e) { /* keep as is */ }
    s = stripSurrogates(s)
      .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, 40).join('').trim();
  }

  // Every name in the list out of a text, also with an s after it, as whole words in small or capital letters
  function withoutNames(v, names) {
    var nfc = function (x) { x = String(x == null ? '' : x); try { return x.normalize('NFC'); } catch (e) { return x; } }, t = nfc(v);
    // the longest first, so a name inside a longer one leaves nothing of it behind
    (names || []).map(function (n) { return nfc(n).trim(); }).filter(Boolean).sort(function (a, b) { return b.length - a.length; }).forEach(function (n) {
      var body = n.split(/\s+/).map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('[\\s_]+');   // an error's token has _ for a space
      t = t.replace(new RegExp(body, 'giu'), function (m, off, str) {
        var before = off === 0 || !/[\p{L}\p{N}]$/u.test(str.slice(0, off));
        var after = /^s?(?![\p{L}\p{N}])/iu.test(str.slice(off + m.length));
        return before && after ? '(navn)' : m;
      });
    });
    return t;
  }

  // Numbers, true/false and short tokens without spaces; an object or list one level down. Anything else is left out,
  // and so is a token that is a player's name (case-insensitively).
  function isNamedToken(v, names) {
    if (!names || !names.length) return false;
    var lv = v; try { lv = lv.normalize('NFC'); } catch (e) {} lv = lv.toLowerCase();
    return names.some(function (n) { if (!n) return false; var ln = String(n).trim(); try { ln = ln.normalize('NFC'); } catch (e) {} return ln && ln.toLowerCase() === lv; });
  }
  function slim(v, depth, names) {
    depth = depth || 0;
    if (v == null) return undefined;
    if (typeof v === 'number') return isFinite(v) ? Math.round(v * 100) / 100 : undefined;
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') return TOKEN.test(v) && !isNamedToken(v, names) ? v : undefined;
    if (depth >= 2) return undefined;
    if (Array.isArray(v)) return v.slice(0, 12).map(function (x) { return slim(x, depth + 1, names); }).filter(function (x) { return x !== undefined; });
    if (typeof v === 'object') {
      var out = {}, n = 0;
      Object.keys(v).forEach(function (k) {
        if (n >= 30 || !/^[a-z_]{1,24}$/.test(k)) return;
        var s = slim(v[k], depth + 1, names);
        if (s !== undefined) { out[k] = s; n++; }
      });
      return out;
    }
    return undefined;
  }
  // Free text for the FREE fields: NFC, no control or invisible characters (a new line stays), no lone surrogates,
  // at most `max` characters as Postgres counts them. '' when nothing is left.
  function cleanText(v, max) {
    var s = typeof v === 'string' ? v : '';
    try { s = s.normalize('NFC'); } catch (e) { /* keep as is */ }
    s = stripSurrogates(s)
      .replace(/\r\n?/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .replace(/(?!\n)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, '')
      .replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
    return Array.from(s).slice(0, max).join('').trim();
  }
  // names go out before the text is cut to its length, so no half of one is left at the end
  function freeText(v, max, names) { return cleanText(withoutNames(noNames(cleanText(v, Infinity), names), names), max); }
  // The children's names out of a text: "(navn)" instead, also with an ending or a digit after it, and a name of more words
  // however they are parted. typed: a person wrote the text, child or grown-up (below). The game's own words and answers never hold a child's name on
  // purpose, so there a name of one or two characters is left alone: it is far more often an answer. A name that is a
  // common word too (WORDS) goes only where it has a capital first letter: "alt liv" stays, "Liv synes" does not.
  // A nickname or another spelling is not caught
  var WORDS = ('liv sol ask kat max per hans storm bjørn falk ravn svane lærke due birk pil rose rosa viola lilje iris linde mynte sten dag gry vår ' +
    'sommer vilje karma saga signe mark bille perle ulv lykke fryd glad april maj juni juli august lone mille sky rune').split(' ');
  // small words between names, never a name of their own
  var SMALL = 'af de den der van von el al la le da di du dos og and und'.split(' ');
  function noNames(text, names, typed) {
    var t = String(text == null ? '' : text), pats = [], DIGITS = "['’]?s?\\p{N}*";
    try { t = t.normalize('NFC'); } catch (e) { /* keep as is */ }
    function esc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }
    // a word with a capital first letter, the rest in any case
    function capital(w) { return Array.from(w).map(function (c, i) { var u = c.toUpperCase(), l = c.toLowerCase(); return u === l || u.length !== c.length || l.length !== c.length ? esc(c) : i ? '[' + u + l + ']' : u; }).join(''); }
    function add(n, tail, cap) { pats.push({ n: n.length, re: new RegExp(n.split(' ').map(cap ? capital : esc).join('[\\s-]+') + tail + '(?![\\p{L}\\p{N}])', cap ? 'gu' : 'giu') }); }
    // What a person typed: every part of every name goes, in any letters, since a child writes in small ones and only his first name.
    // A common word is lost with it when a player is called that ("alt liv"): better than a name that gets out (2027-01-01)
    if (typed) (names || []).forEach(function (v) {
      var ws = cleanName(v).split(/[^\p{L}]+/u).filter(function (w) { return Array.from(w).length > 1 && SMALL.indexOf(w.toLowerCase()) < 0; });
      function put(src, size, tail, cap) { pats.push({ n: size, re: new RegExp(src + tail + '(?![\\p{L}\\p{N}])', cap ? 'gu' : 'giu') }); }
      // parts written together: "emilhansen", "anna sofie", and two of three: "annasofie"
      for (var i = 0; i < ws.length; i++) for (var j = i + 2; j <= ws.length; j++) put(ws.slice(i, j).map(esc).join("[^\\p{L}\\p{N}]*"), ws.slice(i, j).join(' ').length, "['’]?[\\p{L}\\p{N}]*");
      ws.forEach(function (w) {
        var k = Array.from(w).length;
        put(esc(w), k, k > 4 ? "['’]?[\\p{L}\\p{N}]*" : k > 3 ? "(?:['’]?s|e|en|ens|er|ers|et)?\\p{N}*" : "['’]?s?\\p{N}*");
        if (k === 3) put(capital(w), k, '(?:[eE]|[eE][nN]|[eE][nN][sS]|[eE][rR]|[eE][rR][sS]|[eE][tT])\\p{N}*', true);   // "Timen", not "en time"
      });
    });
    else (names || []).forEach(function (v) {
      var n = cleanName(v), long = Array.from(n).length, parts = n.split(' ');
      if (!/\p{L}/u.test(n)) return;              // only digits or signs: that is a number, not a name
      if (long < 3) return;
      if (WORDS.indexOf(n.toLowerCase()) >= 0) add(n, "['’]?[sS]?\\p{N}*", true);
      else if (long > 4) add(n, '[\\p{L}\\p{N}]*');
      else { add(n, DIGITS); add(n, '(?:e|en|ens|er|ers|et)\\p{N}*', true); }   // a short one is the start of many words
      parts = n.split(/[\s-]+/); if (parts.length > 1) parts.forEach(function (w) { if (Array.from(w).length > 2 && /\p{L}/u.test(w)) add(w, "['’]?[sS]?\\p{N}*", true); });
    });
    pats.sort(function (a, b) { return b.n - a.n; }).forEach(function (p) {
      t = t.replace(p.re, function (m, off, str) {
        return off === 0 || !/[\p{L}\p{N}]$/u.test(str.slice(0, off)) ? '(navn)' : m;
      });
    });
    return t;
  }
  // a player's made-up id, saved with the profile: random, never made from the name. src/feedback.js marks his notes with it
  function idOf(p) { if (!TOKEN.test(p.nid || '')) p.nid = uuid(); return p.nid; }
  // What happened on the screen, for a note with a thumb down (src/feedback.js). Every field there is stands here by name;
  // anything else is dropped. 't': one short word of the game's own code. 'n': a number. 'b': true or false. A number: the
  // game's own words, at most that long. [what, most]: a list.
  var DETAILS = {
    version: 't', screen: 't', scene: 't', region: 't', wild: 't', fighter: 't', phase: 't', mode: 't', grade: 'n', power: 'n', secs: 'n',
    team: ['t', 6], seen: ['t', 40],
    task: { id: 120, step: 't', kind: 't', text: 200, shown: 300, choices: [40, 12], right: 80 },
    last: { id: 120, step: 't', text: 200, given: 80, right: 80, ok: 'b' },
    life: { mine: 'n', mine_max: 'n', wild: 'n', wild_max: 'n', streak: 'n', first_try: 'n', tasks: 'n' },
    on: { slips: 'b', finish: 'b', ask: 'b', line_turns: 'b', guardian: 'b', tree: 'b', nature: 'b', music: 'b', voice: 'b', still: 'b' },
    events: [{ ago: 'n', what: 't', name: 't', step: 't', text: 120, given: 80, right: 80, ok: 'b' }, 60]
  };
  function pick(v, as, names) {
    if (v == null) return undefined;
    if (as === 't') return typeof v === 'string' && /^[A-Za-z0-9_.:+-]{1,60}$/.test(v) ? (names && names.length && withoutNames(v, names) !== v ? undefined : v) : undefined;
    if (as === 'n') return typeof v === 'number' && isFinite(v) ? Math.round(v * 100) / 100 : undefined;
    if (as === 'b') return typeof v === 'boolean' ? v : undefined;
    if (typeof as === 'number') return typeof v === 'string' ? freeText(v, as, names) || undefined : undefined;
    if (Array.isArray(as)) return Array.isArray(v) ? v.slice(0, as[1]).map(function (x) { return pick(x, as[0], names); }).filter(function (x) { return x !== undefined; }) : undefined;
    if (typeof v !== 'object') return undefined;
    var out = {};
    Object.keys(as).forEach(function (k) { var x = pick(v[k], as[k], names); if (x !== undefined) out[k] = x; });
    return out;
  }
  function details(v, names) { return pick(v, DETAILS, names); }
  // the same without the seconds, for a note that is sent: how long he was on the screen, and how long ago each thing
  // happened, would fit the named rows of that visit and no other
  function sentDetails(v, names) {
    var d = details(v, names);
    if (d) { delete d.secs; if (d.events) d.events = d.events.slice(-15); (d.events || []).forEach(function (e) { delete e.ago; delete e.text; delete e.step; }); }
    return d;
  }
  // a child's note keeps its seconds, so a thumb can be held against what happened before it, but of the things that
  // happened only the last two minutes: that is what the grown-up said yes to
  var TWO_MIN = 120;
  function childDetails(v, names) {
    var d = details(v, names);
    if (d && d.events) d.events = d.events.filter(function (e) { return typeof e.ago === 'number' && e.ago <= TWO_MIN; });
    return d;
  }
  // noon of the day `ms` lies in where the tablet is: a note tells its day and no more
  function dayOnly(ms) {
    var d = new Date(ms), two = function (n) { return (n < 10 ? '0' : '') + n; };
    return isFinite(d) ? d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + 'T12:00:00.000Z' : null;
  }
  function oneOf(v, list) { return list.indexOf(v) >= 0 ? v : undefined; }
  function stepId(v) { return typeof v === 'string' && /^[a-z]{1,2}\d{1,3}$|^h[ABC]$/.test(v) ? v : undefined; }
  function uiKind(v) { return typeof v === 'string' && /^[a-z]{2,12}$/.test(v) ? v : undefined; }

  // The few things a task may tell: its topic, step, kind and class. Never its text, its picture or its answer.
  function fromTask(task) {
    task = task || {};
    var out = { topic: oneOf(task.power, TOPICS), step: stepId(task.step), task_kind: uiKind(task.ui) };
    if (typeof task.grade === 'number') out.grade = task.grade;
    if (task.cb === 'sib' || task.cb === 'same') out.comeback = task.cb;
    if (task.power === 'hjerte') {
      var m = /^hjerte\.([A-C]\d{1,3})$/.exec(String(task.id || ''));
      if (m) out.moment = m[1];
      if (task.key && oneOf(task.key.topic, HEART)) out.heart_topic = task.key.topic;
    }
    return out;
  }

  // a script error's message as one short token, without names
  function msgCode(m, names) { return withoutNames(m, names).replace(/[^A-Za-z0-9_.:-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || 'unknown'; }

  function hash(s) { var h = 5381; s = String(s || ''); for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36); }

  var NONE = { on: false, log: function () {}, answer: function () {}, watch: function () {}, flush: function () { return Promise.resolve(); },
    setOn: function () {}, close: function () {}, state: function () { return { on: false }; } };

  /* env: everything this needs from the page, so the test can hand in a fake one.
       cfg, fetch, storage (getItem/setItem/removeItem), search, hostname, online(), allowed() (the grown-ups' switch;
       left out, nothing is sent), player() (the random id, or "-"), names() (the names to keep out of every text),
       familyCode() (the family's code, or null),
       version, now() (Date ms), perf() (ms since load), setTimeout, clearTimeout,
       auto (true: send by itself a few seconds after a row; false: only when flush() is called) */
  function create(env) {
    env = env || {};
    var cfg = env.cfg || null;
    var okCfg = !!(cfg && /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url || '') && /^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.key || ''));
    var ph = cfg && cfg.posthog && typeof cfg.posthog === 'object' ? cfg.posthog : null;
    var okPh = !!(ph && /^https:\/\/eu\.i\.posthog\.com$/.test(ph.host || '') && /^phc_[A-Za-z0-9_-]+$/.test(ph.key || ''));
    var q = new URLSearchParams(env.search || '');
    var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(env.hostname || '');
    var testRun = q.get('fast') === '1' || q.get('profile') === 'new' || q.get('nolog') === '1' || (local && q.has('try'));
    if (!okCfg || testRun || typeof env.fetch !== 'function') { var n = Object.create(NONE); n.why = !okCfg ? 'no-sync' : testRun ? 'test-run' : 'no-fetch'; return n; }

    var store = env.storage, T = env.setTimeout || setTimeout, CT = env.clearTimeout || clearTimeout;
    var now = env.now || Date.now, perf = env.perf || function () { return 0; };
    var online = env.online || function () { return true; };
    var allowed = env.allowed || function () { return false; };
    var phAllowed = env.posthogAllowed || function () { return false; };
    var who = env.player || function () { return '-'; };
    var names = env.names || function () { return []; };
    var family = env.familyCode || function () { return null; };
    var test = q.get('test') === '1' || local;
    var version = typeof cfg.version === 'string' && TOKEN.test(cfg.version) ? cfg.version : null;
    var keyMark = hash(cfg.key);
    function get(k) { try { return store ? store.getItem(k) : null; } catch (e) { return null; } }
    function set(k, v) { try { if (!store) return false; store.setItem(k, v); return true; } catch (e) { return false; } }
    function del(k) { try { if (store) store.removeItem(k); } catch (e) { /* ignore */ } }

    var tablet = get(TABLET);
    if (!tablet || !TOKEN.test(tablet)) { tablet = uuid(); set(TABLET, tablet); }
    var visit = uuid().slice(0, 13), mine = STORE + '.' + visit;
    del(OLD_DEAD);
    var refused = get(REST);
    function today() { var d = new Date(now()); return keyMark + ':' + d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    // turned away today: nothing is tried before tomorrow. It lifts by itself, also in a page left open over night
    function resting() { return !!refused && refused === today(); }
    // batches: fixed batches waiting to go, the first one on its way. A batch never changes once made, and never mixes
    // rows of two visits, so a second try is the very same request and a 409 can only mean an earlier try landed.
    // queue: this visit's rows not yet in a batch. unsaved: rows made since the last save (see saveNow).
    var batches = [], queue = [], unsaved = [], stored = false, sending = false, timer = null, saveTimer = null, retryMs = 0, errors = 0;

    // Each visit keeps its own copy (gromonsters.playlog.<visit>) with a heartbeat. A copy whose heartbeat is older
    // than ADOPT_MS belongs to a visit that is gone: this visit takes its batches over, the same rows with the same
    // ids, and its loose rows as fixed batches. Only a name an older version put in a row is taken out (nameless).
    // Two tabs that take the same copy at once make the same batches, so a double is a 409, not a row.
    function storeKeys() {
      var out = [];
      try { for (var i = 0; store && i < store.length; i++) { var k = store.key(i); if (k && k.indexOf(STORE + '.') === 0 && k !== mine) out.push(k); } } catch (e) { /* none */ }
      return out;
    }
    // at most BATCH rows from the front, all of one shape: notes, rows with the family's code, or rows without it. The
    // table answers 400 to a mixed request, and the whole batch would be lost
    function isNote(r) { return !!r && r.kind === 'feedback'; }
    function shape(r) { return isNote(r) ? 'note' : r && r.family_code ? 'family' : 'plain'; }
    function front(rows) { var n = 1; while (n < rows.length && n < BATCH && shape(rows[n]) === shape(rows[0])) n++; return n; }
    function chunks(rows) { rows = rows.slice(); var out = []; while (rows.length) out.push(rows.splice(0, front(rows))); return out; }
    // clean any row an older version left waiting: strip typed names from player, errors, and notes; strip ids/seconds from notes
    function cleanOld(r) {
      if (!r || typeof r !== 'object') return r;
      if (NO_FAMILY.indexOf(r.kind) >= 0 || !familyId(r.family_code)) delete r.family_code;
      var oldPlayer = r.player;
      var allNames = names().concat(playerId(oldPlayer) === '-' && oldPlayer && oldPlayer !== '-' ? [oldPlayer] : []);
      if (isNote(r)) {
        var d = r.data = r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? r.data : {};
        if (typeof d.text === 'string') d.text = cleanText(withoutNames(noNames(cleanText(d.text, Infinity), allNames, true), allNames), FREE.feedback.max);
        r.player = '-'; delete d.tablet; delete d.visit; delete d.ms;
        if (d.details) d.details = sentDetails(d.details, allNames);
        r.happened_at = r.received_at = /T12:00:00\.000Z$/.test(r.happened_at) ? r.happened_at : dayOnly(Date.parse(r.happened_at)) || dayOnly(now());
        return r;
      }
      r.player = playerId(r.player);
      // a child's note that waited: a player may have come since it was written
      if (r.kind === 'child_note' && r.data && typeof r.data === 'object') {
        if (typeof r.data.text === 'string') r.data.text = cleanText(withoutNames(noNames(cleanText(r.data.text, Infinity), allNames, true), allNames), FREE.child_note.max);
        if (r.data.details) r.data.details = childDetails(r.data.details, allNames);
      }
      if (r.kind === 'error' && r.data && r.data.msg) r.data.msg = msgCode(r.data.msg, allNames);
      return r;
    }
    function adopt() {
      var n = 0;
      storeKeys().forEach(function (k) {
        var kept = null;
        try { kept = JSON.parse(get(k) || 'null'); } catch (e) { kept = null; }
        if (kept && typeof kept.beat === 'number' && now() - kept.beat < ADOPT_MS) return; // its visit is still alive
        del(k);
        if (!kept || typeof kept !== 'object') return;
        var bs = Array.isArray(kept.batches) ? kept.batches.filter(function (b) { return Array.isArray(b) && b.length; }) : [];
        if (Array.isArray(kept.queue)) bs = bs.concat(chunks(kept.queue));
        bs.forEach(function (b) { n += b.length; batches = batches.concat(chunks(b.map(cleanOld))); });
      });
      if (n) { trim(); saveNow(); later(1500); }
      return n;
    }
    function total() { return batches.reduce(function (a, b) { return a + b.length; }, 0) + queue.length; }
    // at most MAX_QUEUE rows wait: the oldest whole batches go first (a batch is never cut), then the oldest loose rows
    function trim() {
      while (total() > MAX_QUEUE && batches.length > (sending ? 1 : 0)) batches.splice(sending ? 1 : 0, 1);
      var over = total() - MAX_QUEUE;
      if (over > 0) queue.splice(0, over);
    }
    function saveNow() {
      CT(saveTimer); saveTimer = null;
      // this visit's copy is gone: a tab that thought this visit was over has taken what was saved. Keep only the rows
      // made since (wherever they are now, loose or already in a batch), so nothing is sent twice in two batches.
      if (stored && get(mine) === null) {
        var ids = {};
        unsaved.forEach(function (r) { ids[r.id] = 1; });
        queue = batches.reduce(function (a, b) { return a.concat(b); }, []).concat(queue).filter(function (r) { return ids[r.id]; });
        batches = [];
      }
      if (!queue.length && !batches.length) { del(mine); stored = false; unsaved = []; return; }
      var body = function (q, b) { return JSON.stringify({ v: 2, beat: now(), batches: b, queue: q }); };
      // storage full: keep a smaller copy (the newest half of the loose rows), so the game's own save is never squeezed
      // out. What waits in memory is never cut for it. No storage at all: the rows live in memory for this visit only.
      var okw = set(mine, body(queue, batches));
      if (!okw && store) okw = set(mine, body(queue.slice(Math.floor(queue.length / 2)), batches.slice(0, 1)));
      // only a copy really written can be taken over by another tab; until then, a missing copy means nothing
      if (!okw) del(mine); // an older copy left there would be stale: never let another tab take that
      stored = okw;
      if (okw) unsaved = [];
    }
    function save() { if (!saveTimer) saveTimer = T(saveNow, 1000); }
    function later(ms) { if (env.auto === false || timer || resting()) return; timer = T(function () { timer = null; flush(); }, ms); }

    // Optional zero-SDK PostHog EU mirror (OFF by default unless ?posthog=1 or explicit opt-in).
    // Mirrors only coded non-text events (never feedback, voice_flag, consent, or error with its message, and never the family's code), personless
    // ($process_person_profile: false) and without GeoIP ($geoip_disable: true; project 426060 also has anonymize_ips: true).
    // Two players on one tablet share no id there and no exact moment: nothing in SHARED goes, no row from before a player
    // is open, and no close row written because another took over (the other one's open row has the very same time). What
    // is left is that one stops a little before the other starts.
    // Best-effort: a PostHog failure never delays or breaks Supabase, and is tried again only when Supabase asks for the
    // batch again. Rows PostHog has answered for are skipped then (mirrored); after a reload its own uuid dedupe has to do.
    var mirrored = {}, mirroredN = 0;
    function mirrorPosthog(rows, keepalive, supaBytes) {
      try {
        if (!okPh || !phAllowed()) return;
        var batch = [];
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (!r || FREE[r.kind] || r.kind === 'error' || r.kind === 'consent' || mirrored[r.id]) continue;
          var d = r.data || {};
          if (r.player === '-' || (r.kind === 'close' && d.handover)) continue;
          if ((r.kind === 'open' || r.kind === 'close') && d.screen === 'parent') continue;   // a grown-up looks at a child there: nobody plays
          var props = Object.assign({}, d, { $process_person_profile: false, $geoip_disable: true, game_version: r.game_version, test: !!r.test });
          SHARED.forEach(function (k) { delete props[k]; });
          if (r.kind === 'screen' && BETWEEN.indexOf(d.from) >= 0) delete props.secs;
          batch.push({ event: r.kind, distinct_id: r.player, timestamp: r.happened_at, uuid: r.id, properties: props });
        }
        if (!batch.length) return;
        var body = JSON.stringify({ api_key: ph.key, batch: batch });
        if (keepalive && (supaBytes || 0) + body.length >= 60000) return;
        Promise.resolve(env.fetch(ph.host + '/batch/', {
          method: 'POST', keepalive: !!keepalive,
          headers: { 'Content-Type': 'application/json' },
          body: body
        })).then(function (res) {
          if (!res || !res.ok) return;
          if (mirroredN > MAX_QUEUE) { mirrored = {}; mirroredN = 0; }
          batch.forEach(function (e) { mirrored[e.uuid] = 1; mirroredN++; });
        }).catch(function () { /* never stops the game or Supabase */ });
      } catch (e) { /* ignore */ }
    }

    function post(rows, keepalive) {
      var body = JSON.stringify(rows), req;
      // started at once, not in a later tick: a page that is closing may not get one
      try {
        req = Promise.resolve(env.fetch(cfg.url + '/rest/v1/' + TABLE, {
          method: 'POST', keepalive: !!keepalive && body.length < 60000,
          headers: { 'Content-Type': 'application/json', apikey: cfg.key, Prefer: 'return=minimal' },
          body: body
        }));
      } catch (e) { req = Promise.reject(e); }
      mirrorPosthog(rows, keepalive, body.length);
      return req.then(function (r) {
        if (r.ok || r.status === 409) return 'done';
        if (r.status === 401 || r.status === 402 || r.status === 403 || r.status === 404) return 'refused';
        return r.status >= 400 && r.status < 500 && r.status !== 408 && r.status !== 429 ? 'drop' : 'retry';
      }, function () { return 'retry'; });
    }
    function wipe() { queue = []; batches = []; unsaved = []; CT(timer); timer = null; del(mine); stored = false; storeKeys().forEach(del); refused = null; del(REST); }
    function goRest() { refused = today(); set(REST, refused); CT(timer); timer = null; saveNow(); }
    function first() { if (!batches.length && queue.length) { batches.push(queue.splice(0, front(queue))); saveNow(); } return batches[0] || null; }

    // One batch at a time. Resolves with what happened: 'done', 'retry', 'refused', 'drop', or 'idle' / 'off' / 'offline' / 'rest'.
    function flush() {
      try {
        CT(timer); timer = null;
        if (!allowed()) { wipe(); return Promise.resolve('off'); }
        if (resting()) return Promise.resolve('rest');
        if (sending) return Promise.resolve('busy');
        if (stored && get(mine) === null) saveNow(); // taken over by another tab: forget what it took
        var batch = first();
        if (!batch) return Promise.resolve('idle');
        if (!online()) return Promise.resolve('offline');
        sending = true;
        return post(batch, false).then(function (res) {
          sending = false;
          if (res === 'refused') { goRest(); return res; }
          if (res === 'retry') { retryMs = Math.min(60000, retryMs ? retryMs * 2 : 15000); later(retryMs); saveNow(); return res; }
          if (batches[0] === batch) batches.shift();
          if (refused) { refused = null; del(REST); }
          retryMs = 0; saveNow();
          if (batches.length || queue.length) later(1500);
          return res;
        }).catch(function () { sending = false; return 'retry'; });
      } catch (e) { sending = false; return Promise.resolve('retry'); }
    }

    // `data` goes through slim(): only numbers, true/false and short tokens. `as` names the player of a row about
    // time already played (the close row when one player hands over to another). `at` (ms): when a child's note was written, for
    // one that lay on the tablet before the yes; it does not belong to this visit, so it goes without visit and ms.
    function log(kind, data, as, at, more) {
      try {
        if (!allowed() || KINDS.indexOf(kind) < 0) return null;
        var called = names().concat((more || []).filter(function (n) { return typeof n === 'string' && n.trim(); }).map(function (n) { return n.trim(); }));   // more: names the players had before
        var d = slim(data || {}, 0, called) || {};
        var free = FREE[kind];
        if (free) {
          // a flagged voice line is the game's own recorded sentence, from its public list: it is sent word for word
          var tx = kind === 'voice_flag' ? cleanText(data && data[free.field], free.max) : cleanText(withoutNames(noNames(cleanText(data && data[free.field], Infinity), called, true), called), free.max);
          if (!tx && !((kind === 'feedback' || kind === 'child_note') && (d.thumb === 'up' || d.thumb === 'down'))) return null; // an empty note is not sent; a thumb alone is one
          if (tx) d[free.field] = tx;
        }
        delete d.details;
        if (kind === 'feedback' && d.thumb === 'down' && data.details) d.details = sentDetails(data.details, called);
        if (kind === 'child_note' && data.details) d.details = childDetails(data.details, called);
        if (kind !== 'feedback') { d.tablet = tablet; d.visit = visit; d.ms = Math.round(perf()); }
        else { delete d.tablet; delete d.visit; delete d.ms; }
        var old = kind === 'child_note' && typeof at === 'number' && isFinite(at);
        if (old) { delete d.visit; delete d.ms; d.old = true; }
        var p = kind === 'feedback' ? '-' : playerId(as != null ? as : who());
        var row = { id: uuid(), player: p, kind: kind, happened_at: kind === 'feedback' ? dayOnly(now()) : new Date(old ? at : now()).toISOString(), game_version: version, test: test, data: d };
        if (kind === 'feedback') row.received_at = row.happened_at;   // the same noon as the table gives it (supabase/002)
        var fam = NO_FAMILY.indexOf(kind) < 0 ? familyId(family()) : null;
        if (fam) row.family_code = fam;
        queue.push(row); unsaved.push(row);
        if (unsaved.length > MAX_QUEUE) unsaved.splice(0, unsaved.length - MAX_QUEUE);
        if (total() > MAX_QUEUE) trim();
        save();
        later(kind === 'error' ? 1000 : 4000);
        return row;
      } catch (e) { return null; }
    }
    function withTask(kind, task, info) {
      try {
        var d = fromTask(task);
        Object.keys(info || {}).forEach(function (k) { if (d[k] === undefined) d[k] = info[k]; });
        return log(kind, d);
      } catch (e) { return null; }
    }
    // The page is going away: what waits is kept, and the batch on its way (or the next one) goes with keepalive.
    // It stays on the tablet, so whichever copy lands second gets a 409 and nothing doubles.
    function close() {
      try {
        if (!allowed()) return;
        var batch = first();
        saveNow();
        // a tab only hidden lives on and hears the answer: the batch is done then. A page really gone never hears it,
        // so a later visit sends the batch again and gets a 409 (one console line, nothing doubled).
        if (batch && online() && !resting()) post(batch, true).then(function (res) {
          if (batches[0] !== batch || sending) return;
          if (res === 'refused') goRest();
          else if (res === 'done' || res === 'drop') { batches.shift(); saveNow(); if (batches.length || queue.length) later(1500); }
        });
      } catch (e) { /* the log never breaks the game */ }
    }
    function setOn(on) {
      try { if (!on) wipe(); else { adopt(); later(1000); } } catch (e) { /* ignore */ }
    }
    // the heartbeat: a visit that still lives keeps its copy fresh, so no other tab takes it over
    function beat() { try { if (stored && !saveTimer) saveNow(); adopt(); } catch (e) { /* ignore */ } }
    // off: what an earlier visit left is thrown away now, so a yes later never sends it
    if (allowed()) adopt(); else wipe();
    return {
      on: true, log: log, flush: flush, close: close, setOn: setOn,
      answer: function (task, info) { return withTask('answer', task, info); },
      watch: function (task, info) { return withTask('watch', task, info); },
      beat: beat, adopt: adopt,
      state: function () { return { on: true, rest: resting(), test: test, queued: queue.length, pending: batches.length ? batches[0].length : 0, waiting: total(), batches: batches.length, tablet: tablet, visit: visit }; },
      _error: function (d) { if (errors++ >= MAX_ERRORS) return null; return log('error', d); }
    };
  }

  // Slice 8: a visit with ?nolog=1 turns the grown-ups' switch off and saves it. settings: G.settings; save: G.save;
  // storage: the tablet's localStorage. Like turning the switch off on the parent page, rows still waiting on the
  // tablet from earlier visits are thrown away, so turning it on again later never sends them. Returns true when it
  // changed the switch.
  function nologSettle(search, settings, save, storage) {
    var q = new URLSearchParams(search || '');
    if (q.get('nolog') !== '1' || !settings) return false;
    try {
      var keys = [];
      for (var i = 0; storage && i < storage.length; i++) { var k = storage.key(i); if (k && (k.indexOf(STORE + '.') === 0 || k === REST)) keys.push(k); }
      keys.forEach(function (k) { storage.removeItem(k); });
    } catch (e) { /* storage blocked: nothing waits there either */ }
    var changed = settings.playData !== false || settings.posthog === true;
    if (!changed) return false;
    settings.playData = false;
    if (settings.posthog === true) settings.posthog = false;
    try { if (typeof save === 'function') save(); } catch (e) { /* storage blocked: off for this visit anyway */ }
    return true;
  }

  // ?posthog=1 saves settings.posthog = true on this device and strips the parameter from the address bar so
  // copying the link never turns PostHog on for another family; ?posthog=0 turns it off and strips it too.
  // Ignored when ?nolog=1 is present (nologSettle always wins), and ?posthog=1 also while play data is off: it is
  // stripped and not kept, so a yes given later is never a yes to PostHog.
  function posthogSettle(search, settings, save, hist, href) {
    var q = new URLSearchParams(search || '');
    if (q.get('nolog') === '1') return null;
    var val = q.get('posthog');
    if (val !== '1' && val !== '0') return null;
    var on = val === '1';
    if (on && !(settings && settings.playData === true)) on = false;
    if (settings && settings.posthog !== on) {
      settings.posthog = on;
      try { if (typeof save === 'function') save(); } catch (e) { /* storage blocked: in-memory fallback stays */ }
    }
    try {
      if (hist && typeof hist.replaceState === 'function' && href) {
        var u = new URL(href);
        u.searchParams.delete('posthog');
        hist.replaceState(null, '', u.pathname + u.search + u.hash);
      }
    } catch (e) { /* ignore */ }
    return on;
  }

  // Shared helper for the 8 small games: one run id ties mini_start, mini_round and mini_end together.
  // Uses visible-only clock (G.visMs when available) so tablet sleep never inflates round or run secs.
  // Never takes names, words or task text — only numbers, booleans and fixed tokens that pass slim().
  function miniLog(game, info) {
    info = info || {};
    var clk = function () { return G.visMs ? G.visMs() : Date.now(); };
    var id = uuid().slice(0, 8), t0 = clk(), rt = t0, rounds = 0, clean = 0, slipsTotal = 0, scored = false;
    var step0 = typeof info.step === 'number' ? info.step : undefined, stepLast = step0, ended = false;
    function send(kind, d) { try { if (!G.trying && G.playlog && G.playlog.on) G.playlog.log(kind, d); } catch (e) { /* ignore */ } }
    var start = { mini: id, game: game, back: info.back, grade: info.grade, step: step0, reach: info.reach };
    if (info.again) start.again = true;
    send('mini_start', start);
    return {
      id: id,
      ask: function () { rt = clk(); },
      round: function (r) {
        r = r || {};
        rounds++;
        var sAfter = typeof r.step_after === 'number' ? r.step_after : (typeof r.step === 'number' ? r.step : undefined);
        if (sAfter !== undefined) stepLast = sAfter;
        var d = { mini: id, game: game, round: rounds, grade: r.grade != null ? r.grade : info.grade, step: r.step, step_after: sAfter, reach: r.reach != null ? r.reach : info.reach, secs: Math.round((clk() - rt) / 100) / 10 };
        if (typeof r.moves === 'number') d.moves = Math.max(0, r.moves | 0);
        if (typeof r.moves !== 'number' || typeof r.slips === 'number') {
          scored = true;
          var sl = Math.max(0, r.slips | 0);
          if (sl === 0) clean++;
          slipsTotal += sl;
          d.slips = sl;
          d.first_try = sl === 0;
        }
        if (r.hinted) d.hinted = true;
        send('mini_round', d);
        rt = clk();
      },
      end: function (completed) {
        if (ended) return;
        ended = true;
        var ed = { mini: id, game: game, completed: !!completed, rounds: rounds, step_from: step0, step_to: stepLast, secs: Math.round((clk() - t0) / 1000) };
        if (scored) { ed.clean_rounds = clean; ed.slips_total = slipsTotal; }
        send('mini_end', ed);
      }
    };
  }

  G.miniLog = miniLog;
  G.Playlog = { create: create, miniLog: miniLog, nologSettle: nologSettle, posthogSettle: posthogSettle, playerId: playerId, newLogId: newLogId, cleanName: cleanName, withoutNames: withoutNames, noNames: noNames, idOf: idOf, cleanText: cleanText, FREE: FREE, slim: slim, details: details, DETAILS: DETAILS, fromTask: fromTask, KINDS: KINDS, MAX_QUEUE: MAX_QUEUE, BATCH: BATCH };
  if (typeof module !== 'undefined' && module.exports) { module.exports = G.Playlog; return; }

  // ---------------- in the page ----------------
  function allowed() { return !!G.settings && G.settings.playData === true; }
  // PostHog EU mirror stays OFF by default (pending Steve's SECURITY.md carve-out): only active when playData is on AND, after that,
  // this device was explicitly opted in via ?posthog=1 (saved to settings.posthog and stripped from the URL; ?posthog=0 or ?nolog=1 clears it).
  try { nologSettle(location.search, G.settings, G.save, (function () { try { return window.localStorage; } catch (e) { return null; } })()); } catch (e) { /* never stops the game */ }
  try { posthogSettle(location.search, G.settings, G.save, window.history, location.href); } catch (e) { /* ignore */ }
  function posthogAllowed() { return allowed() && !!G.settings && G.settings.posthog === true; }
  // the open player's random id (or another's on this tablet), made and saved the first time it is needed. Without a grown-up's yes none is made
  function playerLabel(of) {
    var p = of || G.profile;
    if (!p || !allowed()) return '-';
    if (playerId(p.logId) === '-') { p.logId = newLogId(); G.save(); }
    return p.logId;
  }
  // every player's name on this tablet
  function namesHere() {
    var old = G.settings && Array.isArray(G.settings.oldNames) ? G.settings.oldNames : [];
    return ((G.data && G.data.profiles) || []).concat(G.profile || []).map(function (p) { return String((p && p.name) || '').trim(); }).concat(old);
  }
  var names = namesHere;
  G.Playlog.namesHere = namesHere;
  G.Playlog.idFor = playerLabel;
  var log;
  try {
    log = create({
      cfg: window.GROMONSTERS_SYNC || null,
      fetch: typeof fetch === 'function' ? fetch.bind(window) : null,
      storage: (function () { try { return window.localStorage; } catch (e) { return null; } })(),
      search: location.search, hostname: location.hostname,
      online: function () { return navigator.onLine !== false; },
      allowed: allowed, posthogAllowed: posthogAllowed,
      player: function () { return playerLabel(); }, names: namesHere,
      familyCode: function () { return (G.settings && G.settings.familyCode) || null; },
      now: Date.now, perf: function () { return performance.now(); }
    });
  } catch (e) { log = Object.create(NONE); }
  G.playlog = log;
  if (!log.on) return;

  // at: the player whose time runs since `opened`. live: that open row was really made, so the switch was on
  var opened = 0, closedAt = -1e9, hidden = false, at = null, live = false;
  function screenNow() { try { return G.current ? G.current() : null; } catch (e) { return null; } }
  function app() { try { return !document.fullscreenElement && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; } catch (e) { return false; } }
  function logOpen(back, handover) {
    opened = Date.now(); at = playerLabel();
    live = !!raw('open', { handover: handover, back: back, w: window.innerWidth, h: window.innerHeight, lang: G.lang, app: app(), screen: screenNow(), online: navigator.onLine !== false });
  }
  // after G.boot(), so a reload that resumes at camp carries the player's id
  window.addEventListener('load', function () { setTimeout(function () { try { logOpen(false); } catch (e) { /* ignore */ } }, 0); });
  function closing() {
    try {
      var t = performance.now();
      if (t - closedAt < 2000 || hidden) return; // pagehide right after the tab was hidden: one close row is enough
      if (!live) handover();
      closedAt = t; hidden = true;
      raw('close', { secs: opened ? Math.round((Date.now() - opened) / 1000) : null, screen: screenNow() }, at);
      log.close();
    } catch (e) { /* ignore */ }
  }
  window.addEventListener('pagehide', closing);
  // Another player takes over without a reload (the title, "switch player", a new player): the time so far is closed
  // under the one who played it, and a new open row starts the next one's time. Checked before every row and each second.
  var raw = log.log;
  function handover() {
    try {
      if (at === null || hidden) return;
      if (!allowed()) { live = false; return; }
      // turned on in the middle of a visit: the time counts from now, never from before the yes
      if (!live) { logOpen(false); return; }
      var w = playerLabel();
      if (w === at) return;
      raw('close', { secs: Math.round((Date.now() - opened) / 1000), screen: screenNow(), handover: true }, at);
      logOpen(false, true);
    } catch (e) { /* ignore */ }
  }
  var rawSetOn = log.setOn;
  log.setOn = function (on) { if (!on) live = false; return rawSetOn(on); };
  log.log = function (kind, data, as, at, more) { handover(); return raw(kind, data, as, at, more); };
  ['answer', 'watch'].forEach(function (k) { var f = log[k]; log[k] = function (task, info) { handover(); return f(task, info); }; });
  setInterval(handover, 1000);
  // the heartbeat that keeps this visit's waiting rows its own, and takes over what a closed visit left
  setInterval(function () { try { if (!document.hidden) log.beat(); } catch (e) { /* ignore */ } }, BEAT_MS);
  document.addEventListener('visibilitychange', function () {
    try {
      if (document.hidden) closing();
      else if (hidden) { hidden = false; logOpen(true); }
    } catch (e) { /* ignore */ }
  });
  window.addEventListener('online', function () { try { log.flush(); } catch (e) { /* ignore */ } });

  // script errors: where, not what the child saw
  function file(f) { return String(f || '').split('/').pop().split('?')[0].replace(/[^A-Za-z0-9_.-]/g, '').slice(0, 40); }
  window.addEventListener('error', function (e) {
    try { log._error({ msg: msgCode(e.message, names()), file: file(e.filename), line: e.lineno, col: e.colno, screen: screenNow() }); } catch (er) { /* ignore */ }
  });
  window.addEventListener('unhandledrejection', function (e) {
    try { log._error({ msg: msgCode(e.reason && e.reason.message || e.reason, names()), promise: true, screen: screenNow() }); } catch (er) { /* ignore */ }
  });

  // A stall: nothing on screen changed for 30 s while he tapped buttons at least three times. One row per stall.
  var progressAt = performance.now(), deadTaps = 0, lastTap = 0, stalled = false;
  function progress() { progressAt = performance.now(); deadTaps = 0; stalled = false; }
  window.addEventListener('load', function () {
    try { new MutationObserver(progress).observe(document.getElementById('stage') || document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] }); } catch (e) { /* no watchdog */ }
  });
  window.addEventListener('pointerup', function (e) {
    try { if (e.target && e.target.closest && e.target.closest('button,[data-act]')) { deadTaps++; lastTap = performance.now(); } } catch (er) { /* ignore */ }
  }, true);
  setInterval(function () {
    try {
      if (document.hidden) return;
      var t = performance.now(), idle = t - progressAt;
      if (!stalled && idle > 30000 && deadTaps >= 3 && t - lastTap < 60000) {
        stalled = true;
        log.log('stall', { idle_s: Math.round(idle / 1000), taps: deadTaps, screen: screenNow() });
      }
    } catch (e) { /* ignore */ }
  }, 5000);
})();
