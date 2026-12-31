/* The play timer a grown-up sets (the welcome or the grown-ups' page, tab Opgaver), as the child meets it. The time itself is in
   core.js (G.setVisitTimer, G.addVisit, G.visitLeft, G.timeUp): for this visit only, never saved.
   Steve, 2026-12-31 (PRODUCT.md section 9), the pictures in design/play-timer/:
     10 minutes left: a clock with whole minutes, on every screen he plays on. Nothing is shut
     5 minutes left: the clock turns amber, "Snart pause" for five seconds and a soft chime. Once, no voice
     time is up: what he is in the middle of is played to its end. Then this page: "Flot spillet!", Mathias says it once, and one
       button, "+5 min.". The family makes the rules: he asks, gets a yes and taps it himself. No lock, no limit on how often. It
       goes to where he was, or was on his way to
   The daily limit (Spilletid om dagen) is another thing and wins: then the camp sleeps, "Vi ses i morgen!". */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, SHOW = 10 * 60000, SOON = 5 * 60000, MORE = 5;
  // where he plays: the clock is there, and a new one of these is not begun once the time is up
  var PLAY = ['camp', 'map', 'dex', 'home', 'levels', 'battle', 'practice', 'vippe', 'maal', 'navn', 'numline', 'chest', 'waffle', 'bridge', 'story'];
  // where he is between two things: the page can come by itself (the story book too, when no page of a story is open)
  var IDLE = ['camp', 'map', 'dex', 'home', 'levels'];
  G.i18n.add({
    da: { 'pt.done': 'Flot spillet!', 'pt.over': 'Tiden er gået. Vi ses snart igen!', 'pt.say': 'Flot spillet! Tiden er gået. Vi ses snart igen!', 'pt.soon': 'Snart pause', 'pt.min': '{n} min.', 'pt.left': '{n} minutter tilbage', 'pt.more': '+{n} min.', 'pt.moreA': 'Spil {n} minutter mere', 'pt.set': 'Indstillinger', 'fbk.at.timeup': 'Tiden er gået' },
    en: { 'pt.done': 'Well played!', 'pt.over': 'Time is up. See you soon!', 'pt.say': 'Well played! Time is up. See you soon!', 'pt.soon': 'Break soon', 'pt.min': '{n} min.', 'pt.left': '{n} minutes left', 'pt.more': '+{n} min.', 'pt.moreA': 'Play {n} more minutes', 'pt.set': 'Settings', 'fbk.at.timeup': 'Time is up' }
  });
  var FACE = '<svg viewBox="0 0 36 36" aria-hidden="true"><circle class="pt-track" cx="18" cy="18" r="14"/><circle class="pt-ring" cx="18" cy="18" r="14" transform="rotate(-90 18 18)"/><path class="pt-hand" d="M18 11v7l4.5 2.500"/></svg>';
  var GEAR = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5.200" stroke-width="4"/><path stroke-width="3.400" d="M12 1.500v4M12 18.500v4M1.500 12h4M18.500 12h4M4.600 4.600l2.800 2.800M16.600 16.600l2.800 2.800M19.400 4.600l-2.800 2.800M7.400 16.600l-2.800 2.800"/></g></svg>';
  var clock = null, toast = null, toastT = 0, last = { name: null, params: null }, since = 0, calm = 0, touched = 0;

  // whole minutes, rounded up: "1 min." is there until the time is up
  function minutes(ms) { return Math.max(0, Math.ceil(ms / 60000)); }
  function chime() { try { G.audio.pluck(76); setTimeout(function () { G.audio.pluck(72); }, 260); } catch (e) { /* no sound */ } }
  function noToast() { clearTimeout(toastT); if (toast) { toast.remove(); toast = null; } }
  function soon(name) {
    noToast();
    toast = G.el('div', 'pt-toast', '<span class="pt-ico">' + FACE + '</span><span>' + G.t('pt.soon') + '</span>'); toast.setAttribute('role', 'status'); toast.dataset.on = name;
    document.getElementById('stage').appendChild(toast); chime();
    toastT = setTimeout(noToast, 5000);
  }
  function paint() {
    var ms = G.visitLeft(), name = G.current(), on = ms != null && ms <= SHOW && !!G.profile && PLAY.indexOf(name) >= 0 && !G.limitReached();
    if (!on) { if (clock) { clock.remove(); clock = null; } noToast(); return; }
    if (!clock) { clock = G.el('div', 'pt-clock', FACE + '<b class="num"></b>'); clock.setAttribute('role', 'img'); document.getElementById('stage').appendChild(clock); }
    var n = minutes(ms), t = G.t('pt.min', { n: n }), b = clock.querySelector('b');
    if (b.textContent !== t) { b.textContent = t; clock.setAttribute('aria-label', G.t('pt.left', { n: n })); }
    clock.querySelector('.pt-ring').style.strokeDasharray = (88 * Math.max(0, Math.min(1, ms / SHOW))).toFixed(1) + ' 88';
    clock.classList.toggle('is-soon', ms <= SOON); clock.dataset.on = name; if (toast) toast.dataset.on = name;
    if (ms <= SOON && ms > 0 && G.visitWarn()) soon(name);
  }

  // Time is up and he stands between two things: the page comes. Never over a celebration or the feedback card. An open panel or
  // a finger just now is given a little time, and no more than that
  function look() {
    if (document.hidden) return;
    paint();
    var name = G.current();
    if (!G.timeUp()) { calm = since = 0; return; }
    var root = document.querySelector('.screen'), ended = !!root && root.classList.contains('gs-done'), book = name === 'story' && G.StoryBook.rest();   // a small game played to its end
    if (!root || (IDLE.indexOf(name) < 0 && !ended && !book)) { calm = since = 0; return; }
    if (root.classList.contains('celebrating') || document.querySelector('.fbk-root')) { calm = since = 0; return; }
    var now = Date.now(); if (!since) since = now;
    // in the camp a change of team can open a place, shown up to 2.6 seconds after the touch
    if ((root.querySelector('.ov-veil,.c3-sheet.is-on,.c3-room,.c3-story') || now - touched < (name === 'camp' ? 3500 : 1500)) && now - since < 45000) { calm = 0; return; }
    var gate = name === 'map' && !!(last.params && last.params.guardianWon);   // the guardian is beaten and the way opens
    if (++calm < (ended || gate || book === 'reward' ? 6 : 2)) return;
    if (owed()) { calm = since = 0; G.go('camp'); return; }   // first home, where the rest of that win is shown
    var p = last.name === name && !book ? last.params : null;   // the book opens on its shelf again
    G.go('timeup', ended ? { next: (p && p.back) || 'camp' } : { next: name, params: p });
  }

  function owed() { return !!(G.guardian && G.guardian.owed && G.guardian.owed()); }
  G.playTimer = {
    // every change of screen asks here (G.go): when the time is up, the start of something new becomes this page, which remembers what
    // it was. The way home from a battle is let through, and the map when a guardian is beaten: what he won is shown first
    reroute: function (name, params) {
      if (name !== 'timeup') last = { name: name, params: params || null };
      if (PLAY.indexOf(name) < 0 || !G.timeUp() || (name === 'camp' && (owed() || params && (params.celebrate || params.meet))) || (name === 'map' && params && params.guardianWon)) return null;
      if (owed()) return { name: 'camp', params: {} };
      return { name: 'timeup', params: { next: name, params: params || null } };
    },
    paint: paint, look: look
  };

  var S = null;
  G.screens.timeup = {
    enter: function (root, params) {
      calm = since = 0; paint();
      var mine = S = { next: PLAY.indexOf(params.next) >= 0 ? params.next : 'camp', params: Object.assign({}, params.params), hosts: [], timers: [] };
      delete mine.params.celebrate; delete mine.params.meet; delete mine.params.guardianWon;   // shown already
      root.innerHTML = '<div class="pt-bg"></div><img class="pt-tent" src="assets/camp3d/tent.webp" alt=""><div class="pt-glow"></div><div class="pt-veil"></div>';
      // his own team around the fire, glad
      var team = (G.profile && G.profile.team || []).filter(Boolean).slice(0, 3); if (!team.length && G.profile) team = [G.profile.starter];
      team.forEach(function (id, i) { var h = G.el('div', 'pt-mon is-' + (team.length === 1 ? 0 : i)); root.appendChild(h); mine.hosts.push(G.Creature.mount(h, G.formId(G.profile, id) || id)); });
      var card = G.el('div', 'pt-card', '<div class="pt-star">' + G.icon('star') + '</div><h1>' + G.t('pt.done') + '</h1><p>' + G.t('pt.over') + '</p>');
      var b = G.el('button', 'btn btn-gold pt-more', '<span class="pt-play">' + G.icon('play') + '</span><span class="num">' + G.t('pt.more', { n: MORE }) + '</span>'); b.type = 'button'; b.dataset.act = 'more-time'; b.setAttribute('aria-label', G.t('pt.moreA', { n: MORE }));
      var born = Date.now();
      G.tap(b, function () {
        if (S !== mine || mine.went || Date.now() - born < 700) return;   // a finger already on its way to something else is not a yes
        mine.went = true; G.addVisit(MORE); G.go(mine.next, mine.params);
        // the second tap of a double tap is not for what now lies under the finger (in the camp: the tent)
        var sh = G.el('div', 'pt-shield'); document.getElementById('stage').appendChild(sh); setTimeout(function () { sh.remove(); }, 600);
      }, 'open');
      card.appendChild(b); root.appendChild(card);
      // the way for grown-ups: the gear, and behind it the same two-second hold as in the camp, the thumbs and the music
      var gear = G.el('button', 'btn btn-round pt-gear', GEAR), a = G.el('button', 'adults-btn pt-adults', '<span class="ab-fill"></span>' + G.icon('lock') + '<span class="ab-word">' + G.t('camp.adults') + '</span>'), tip = G.el('div', 'lock-tip pt-tip', G.t('camp.hold'));
      gear.type = a.type = 'button'; gear.dataset.act = 'timeup-settings'; a.dataset.act = 'parent'; gear.setAttribute('aria-label', G.t('pt.set')); gear.setAttribute('aria-expanded', false); a.hidden = true;
      G.tap(gear, function () { a.hidden = !a.hidden; root.classList.toggle('pt-open', !a.hidden); gear.setAttribute('aria-expanded', !a.hidden); });
      root.appendChild(gear); root.appendChild(a); root.appendChild(tip); mine.cancel = G.holdButton(a, tip, function () { G.go('parent'); });
      function glad() { if (S !== mine) return; mine.hosts.forEach(function (h, i) { mine.timers.push(setTimeout(function () { if (S === mine) h.happy(); }, i * 260)); }); }
      if (!G.isStill()) { mine.timers.push(setTimeout(glad, 500)); mine.beat = setInterval(function () { if (!document.hidden) glad(); }, 5200); }
      G.music('camp');
      if (G.voice && G.voice.stop) G.voice.stop();   // a line from the screen before is not finished over this one
      if (G.visitSaid()) mine.timers.push(setTimeout(function () { if (S === mine) G.say(G.t('pt.say')); }, 450));
    },
    exit: function () { if (!S) return; var s = S; S = null; s.timers.forEach(clearTimeout); clearInterval(s.beat); if (s.cancel) s.cancel(); }
  };

  ['pointerdown', 'pointerup'].forEach(function (e) { document.addEventListener(e, function () { touched = Date.now(); }, true); });   // a slow drag counts from where it ends
  setInterval(function () { try { look(); } catch (e) { console.error(e); } }, 1000);
})();
