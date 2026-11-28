/* The two question pages (laerer/, foraeldre/). One submission is ONE row in public.play_events
   (../supabase/001_play_events.sql), sent the way game/src/playlog.js sends:

     { id, player: "laerer" | "foraelder", kind: "page_feedback", happened_at, game_version, test,
       data: { page, answers: { q1: ..., ... }, about: { name, email, ... } } }

   The form says what goes where: every field and chip group has data-key and sits under [data-part="answers"] or
   [data-part="about"]. Empty fields are left out. Each text is cut at MAX characters, so a row stays far under 64 KB.

   Sends only when the page carries window.GROMONSTERS_SYNC = { url, key, version } (publish.py writes it into the
   published copy). Without it the Send button shows the failure state: nothing pretends to be sent.
   Rows from localhost, or with ?test=1, are marked test = true. A draft is kept in localStorage while typing and
   cleared after a successful send. The page's own words for the empty and failure hints sit on the form
   (data-msg-empty, data-msg-fail), so each page speaks to its reader (du or I). */
(function () {
  'use strict';
  var MAX = 2000;
  var form = document.getElementById('fb');
  if (!form) return;
  var page = form.getAttribute('data-page');            // laerer | foraeldre
  var player = form.getAttribute('data-player');        // laerer | foraelder
  var DRAFT = 'gromonsters.feedback.' + page;
  var msg = document.getElementById('fb-msg');
  var sendBtn = document.getElementById('fb-send');
  var thanks = document.getElementById('fb-thanks');
  var rowId = null;  // kept across retries of the same answers, so a retry after a lost reply is refused (409), not doubled

  function store(fn) { try { return fn(window.localStorage); } catch (e) { return null; } }

  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) { /* fall through */ }
    var b = new Uint8Array(16), i, h = '';
    try { crypto.getRandomValues(b); } catch (e) { for (i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256); }
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    for (i = 0; i < 16; i++) h += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  }

  function fields() { return form.querySelectorAll('input[data-key], textarea[data-key]'); }
  function groups() { return form.querySelectorAll('.chips[data-key]'); }
  function part(el) { var p = el.closest('[data-part]'); return p ? p.getAttribute('data-part') : 'answers'; }

  // Read the whole form: { answers: {...}, about: {...} } with empty values left out.
  function collect() {
    var out = { answers: {}, about: {} };
    fields().forEach(function (el) {
      var v = el.value.trim().slice(0, MAX);
      if (v) out[part(el)][el.getAttribute('data-key')] = v;
    });
    groups().forEach(function (g) {
      var picked = [];
      g.querySelectorAll('.chip[aria-pressed="true"]').forEach(function (c) { picked.push(c.getAttribute('data-value')); });
      if (!picked.length) return;
      out[part(g)][g.getAttribute('data-key')] = g.hasAttribute('data-multi') ? picked : picked[0];
    });
    return out;
  }

  function isEmpty(d) { return !Object.keys(d.answers).length && !Object.keys(d.about).length; }

  function grow(el) {
    if (window.CSS && CSS.supports && CSS.supports('field-sizing', 'content')) return;
    el.style.height = 'auto';
    el.style.height = Math.max(92, el.scrollHeight + 4) + 'px';
  }

  // The draft carries the row id of the last try with these exact answers, so a reload after a lost reply retries
  // with the same id (refused as 409, not doubled). Any change to the answers drops the id (changed()).
  function saveDraft() {
    var d = collect();
    if (rowId) d.rowId = rowId;
    store(function (s) { isEmpty(d) ? s.removeItem(DRAFT) : s.setItem(DRAFT, JSON.stringify(d)); });
  }

  function loadDraft() {
    var raw = store(function (s) { return s.getItem(DRAFT); }), d;
    if (!raw) return;
    try { d = JSON.parse(raw); } catch (e) { return; }
    if (!d || typeof d !== 'object') return;
    if (typeof d.rowId === 'string' && /^[0-9a-f-]{36}$/.test(d.rowId)) rowId = d.rowId;
    fields().forEach(function (el) {
      var v = (d[part(el)] || {})[el.getAttribute('data-key')];
      if (typeof v === 'string') { el.value = v.slice(0, MAX); grow(el); }
    });
    groups().forEach(function (g) {
      var v = (d[part(g)] || {})[g.getAttribute('data-key')];
      var list = Array.isArray(v) ? v : v == null ? [] : [v];
      g.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', String(list.indexOf(c.getAttribute('data-value')) >= 0)); });
    });
  }

  function say(text, bad) {
    msg.textContent = text || '';
    msg.hidden = !text;
    msg.classList.toggle('bad', !!bad);
  }

  function changed() { rowId = null; say(''); sendBtn.textContent = 'Send'; saveDraft(); }

  form.addEventListener('input', function (e) {
    if (e.target.tagName === 'TEXTAREA') grow(e.target);
    changed();
  });
  form.addEventListener('click', function (e) {
    var chip = e.target.closest('.chip');
    if (!chip) return;
    var g = chip.closest('.chips');
    var on = chip.getAttribute('aria-pressed') !== 'true';
    if (!g.hasAttribute('data-multi')) g.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    chip.setAttribute('aria-pressed', String(on));
    changed();
  });

  function isTest() {
    var h = location.hostname;
    return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || /[?&]test=1(&|$)/.test(location.search);
  }

  // While a send is out, nothing in the form can change: a newer edit would be lost when done() clears the draft.
  function lock(on) {
    form.setAttribute('aria-busy', String(on));
    form.querySelectorAll('input, textarea, button').forEach(function (el) { el.disabled = on; });
  }

  function failed() {
    lock(false);
    sendBtn.textContent = 'Prøv igen';
    say(form.getAttribute('data-msg-fail'), true);
  }

  function done() {
    store(function (s) { s.removeItem(DRAFT); });
    form.hidden = true;
    thanks.hidden = false;
    thanks.scrollIntoView({ block: 'start' });
    thanks.querySelector('h2').focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = collect();
    if (isEmpty(d)) { say(form.getAttribute('data-msg-empty')); return; }
    var cfg = window.GROMONSTERS_SYNC;
    if (!cfg || typeof cfg.url !== 'string' || typeof cfg.key !== 'string' || typeof fetch !== 'function') { failed(); return; }
    if (!rowId) { rowId = uuid(); saveDraft(); }
    var row = {
      id: rowId, player: player, kind: 'page_feedback', happened_at: new Date().toISOString(),
      game_version: typeof cfg.version === 'string' ? cfg.version.slice(0, 40) : null, test: isTest(),
      data: { page: page, answers: d.answers, about: d.about }
    };
    lock(true);
    sendBtn.textContent = 'Sender ...';
    say('');
    var req;
    try {
      req = fetch(cfg.url + '/rest/v1/play_events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: cfg.key, Prefer: 'return=minimal' },
        body: JSON.stringify([row])
      });
    } catch (err) { req = Promise.reject(err); }
    Promise.resolve(req).then(function (r) {
      // 409: this id is there already, so an earlier try with the same answers landed
      if (r.ok || r.status === 409) done(); else failed();
    }, failed);
  });

  form.querySelectorAll('textarea, input[type=text], input[type=email]').forEach(function (el) { el.setAttribute('maxlength', String(MAX)); });
  loadDraft();
  form.querySelectorAll('textarea').forEach(grow);
})();
