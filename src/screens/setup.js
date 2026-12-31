/* Setup: a new player. Step 1 the name, step 2 the school year, step 3 how hard each topic starts, step 4 the starter, then the first battle. SPEC.md 7, screen 2; SPEC-2.md 6.
   Slice 9: a class tap goes straight to the starter with every topic at that class; step 3 is reached only through
   the quiet "Vælg niveau selv" button on the class screen, held 2 seconds (2026-11-29), which goes straight there with
   a class picker of its own (a robot: &levels=1, then a class tap). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'setup.grade': 'Hvilken klasse går du i?', 'setup.pick': 'Vælg dit GroMonster', 'setup.choose': 'Vælg {name}',
      'setup.level': 'Hvor svært skal det være?', 'setup.other': 'Vis en anden', 'setup.adults': 'Vælg niveau selv' },
    en: { 'setup.grade': 'Which grade are you in?', 'setup.pick': 'Choose your GroMonster', 'setup.choose': 'Choose {name}',
      'setup.level': 'How hard should it be?', 'setup.other': 'Show another', 'setup.adults': 'Choose level yourself' }
  });
  G.i18n.add({
    da: { 'setup.name': 'Hvad hedder du?', 'setup.next': 'Videre', 'setup.skip': 'Spring over', 'setup.namePh': 'Dit navn' },
    en: { 'setup.name': 'What is your name?', 'setup.next': 'Next', 'setup.skip': 'Skip', 'setup.namePh': 'Your name' }
  });
  var NAME_MAX = 12, WHO = 'gromonsters.who';   // WHO: what the grown-up answered in the welcome, on this device and for this visit only
  function asked() { if (G.trying || G.fast) return null; try { var w = JSON.parse(sessionStorage.getItem(WHO)); return w && G.START_GRADES.indexOf(w.grade) >= 0 ? w : null; } catch (e) { return null; } }
  var STARTERS = ['mosli', 'kulli', 'narli'];
  var hosts = [], grade = 0, levels = null, ons = null, picked = null, sid = 0, name = '';
  // the topics of this game language, from the brain's one list (Engelsk only in a Danish game)
  function topics() { return G.Brain && G.Brain.topicsFor ? G.Brain.topicsFor(G.lang) : ['tal', 'ord', 'logik']; }

  function clear() { hosts.forEach(function (h) { h.destroy(); }); hosts = []; }

  // the kind icon: the painted one when CORE has it, otherwise the old line icon
  function kindIcon(el) {
    if (typeof G.elIcon === 'function') { try { return G.elIcon(el); } catch (e) { console.error(e); } }
    return G.icon(el === 'leaf' ? 'forest' : el === 'fire' ? 'volcano' : el === 'water' ? 'bay' : 'star');
  }

  // step 1: the name. Field and button sit in the upper half: the tablet keyboard covers the lower half.
  function stepName(root, body) {
    clear(); body.innerHTML = ''; body.className = 'setup-body step-name'; name = '';
    body.appendChild(G.el('div', 'setup-q h rise-in', G.t('setup.name')));
    var form = G.el('form', 'name-form rise-in'); form.setAttribute('autocomplete', 'off');
    var field = G.el('input', 'name-field');
    field.type = 'text'; field.maxLength = NAME_MAX; field.dataset.act = 'name-field';
    field.placeholder = G.t('setup.namePh'); field.setAttribute('aria-label', G.t('setup.name'));
    field.setAttribute('autocomplete', 'off'); field.setAttribute('autocapitalize', 'words');
    field.setAttribute('autocorrect', 'off'); field.spellcheck = false; field.setAttribute('enterkeyhint', 'next');
    var next = G.el('button', 'btn btn-gold btn-big name-next is-off', '<span>' + G.t('setup.next') + '</span>' + G.icon('play'));
    next.type = 'submit'; next.dataset.act = 'name-next'; next.dataset.offOk = '1';
    function clean() { return field.value.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }
    field.addEventListener('input', function () {
      if (field.value.length > NAME_MAX) field.value = field.value.slice(0, NAME_MAX);
      next.classList.toggle('is-off', !clean());
    });
    var done = false;
    function go(n) {
      if (done) return; done = true;
      name = n; field.blur();
      G.sfx('pick');
      setTimeout(function () { if (sid === G.screenId) stepGrade(root, body); }, G.fast ? 10 : 180);
    }
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var n = clean();
      if (!n) { field.focus(); form.classList.remove('nope'); void form.offsetWidth; form.classList.add('nope'); return; }
      go(n);
    });
    form.appendChild(field); form.appendChild(next);
    body.appendChild(form);
    var skip = G.el('button', 'btn name-skip rise-in', G.t('setup.skip'));
    skip.type = 'button'; skip.dataset.act = 'name-skip';
    G.tap(skip, function () { go(''); });
    body.appendChild(skip);
    setTimeout(function () { if (sid === G.screenId && !done) { try { field.focus({ preventScroll: true }); } catch (e) { field.focus(); } } }, 450);
    G.say(G.t('setup.name'));
  }

  function stepGrade(root, body) {
    clear(); body.innerHTML = ''; body.className = 'setup-body step-grade';
    var q = G.el('div', 'setup-q h rise-in', G.t('setup.grade')); body.appendChild(q);
    var row = G.el('div', 'grade-row');
    G.START_GRADES.forEach(function (g) {
      var lb = G.gradeLabel(g);
      var b = G.el('button', 'grade-btn pop-in', '<span class="gb-big num">' + lb.big + '</span><span class="gb-small">' + lb.small + '</span>');
      b.style.animationDelay = (g * 0.05) + 's';
      b.dataset.act = 'grade-' + g; b.setAttribute('aria-label', lb.full);
      G.tap(b, function () {
        grade = g; levels = null; ons = null; b.classList.add('chosen'); G.sfx('pick');
        // slice 9: the class sets every topic and the child goes straight on to the starter. Step 3 is for grown-ups:
        // "For voksne" below the row (or &levels=1 for a robot) leads there instead.
        // "Vælg niveau selv" (held 2 seconds) goes straight to step 3 instead, with its own class picker.
        var toLevel = /[?&]levels=1(&|$)/.test(location.search);
        if (!toLevel) classDefaults();
        setTimeout(function () { if (sid === G.screenId) (toLevel ? stepLevel : stepStarter)(root, body); }, G.fast ? 10 : 220);
      }, 'none');
      row.appendChild(b);
    });
    body.appendChild(row);
    // a quiet button for grown-ups (2026-11-29): held 2 seconds, like the camp's lock, it opens step 3, where the class is
    // picked too. A short tap only shows the camp's "Hold knappen inde".
    var ad = G.el('button', 'btn setup-adults rise-in', '<span class="ab-fill"></span>' + G.icon('lock') + '<span class="ab-word">' + G.t('setup.adults') + '</span>');
    ad.type = 'button'; ad.dataset.act = 'setup-adults';
    var tip = G.el('div', 'lock-tip setup-tip', G.t('camp.hold'));
    body.appendChild(tip);
    G.holdButton(ad, tip, function () {
      if (sid !== G.screenId) return;
      grade = G.START_GRADES[0]; levels = null; ons = null;
      stepLevel(root, body);
    });
    body.appendChild(ad);
    G.say(G.t('setup.grade'));
  }

  // slice 9: a class tap without step 3: every topic starts at that class, and the switches are a new player's defaults
  // (Engelsk and Natur og teknik off, slice 8)
  function defaultOns(sample) {
    var out = {}, dflt = null;
    try { dflt = sample && sample.topicList ? sample.topicList() : null; } catch (e) { console.error(e); }
    topics().forEach(function (pw) { var x = (dflt || []).filter(function (d) { return d.id === pw; })[0]; out[pw] = x ? x.on : true; });
    return out;
  }
  function classDefaults() {
    levels = {}; topics().forEach(function (pw) { levels[pw] = grade; });
    var sample = null; try { sample = G.Brain.create(null, { grade: grade, lang: G.lang }); } catch (e) { console.error(e); }
    ons = defaultOns(sample);
  }

  // step 3: how hard. One row per topic, filled in from the class; tapping a level shows a task from it.
  // The game starts a little under the level and climbs to it within a few answers, then follows the child.
  function stepLevel(root, body) {
    clear(); body.innerHTML = ''; body.className = 'setup-body step-level';
    var TOPICS = topics(), turn = {}, lastId = null; // which kind of task of the level is on show; "Vis en anden" moves to the next kind
    levels = levels || {};
    TOPICS.forEach(function (pw) { if (levels[pw] == null) levels[pw] = grade; turn[pw] = 0; });
    body.appendChild(G.el('div', 'setup-q h rise-in', G.t('setup.level')));
    var rows = G.el('div', 'lv-rows rise-in n' + TOPICS.length), ex = G.el('div', 'lv-ex panel rise-in'), sample = null, shown = TOPICS[0], ui = null;
    try { sample = G.Brain.create(null, { grade: grade, lang: G.lang }); } catch (e) { console.error(e); }
    // slice 8: each topic's on/off switch, from a new player's defaults (Engelsk and Natur og teknik start off)
    if (!ons) ons = defaultOns(sample);
    function example() {
      if (ui && ui.destroy) { try { ui.destroy(); } catch (e) { /* gone */ } } ui = null;
      ex.innerHTML = ''; ex.className = 'lv-ex panel pow-' + shown;
      var e = null;
      try { e = sample && sample.example(shown, levels[shown], turn[shown], lastId); } catch (er) { console.error(er); }
      if (!e || !e.task) return;
      lastId = e.task.id;
      var head = G.el('div', 'lv-ex-head');
      head.appendChild(G.el('span', 'lv-ico', G.powers[shown].icon));
      var nm = G.el('b', 'lv-ex-name'); nm.textContent = e.name || G.tx(G.powers[shown].name); head.appendChild(nm);
      if (e.kinds > 1) { var cnt = G.el('span', 'lv-ex-count num'); cnt.textContent = (e.at + 1) + ' / ' + e.kinds; head.appendChild(cnt); }
      // a listening task's word is only in what the voice says: the grown-up can hear the example too
      var hear = G.el('button', 'btn btn-round lv-hear', G.icon('speaker')); hear.type = 'button'; hear.dataset.act = 'example-say';
      hear.setAttribute('aria-label', G.t('b.again') !== 'b.again' ? G.t('b.again') : 'Hør');
      (function (task) { G.tap(hear, function () { G.say(task.say || task.prompt, { cut: true }); }); })(e.task);
      head.appendChild(hear);
      var more = G.el('button', 'btn lv-more', G.t('setup.other')); more.type = 'button'; more.dataset.act = 'level-other';
      G.tap(more, function () { turn[shown]++; example(); });
      head.appendChild(more);
      ex.appendChild(head);
      var q = G.el('div', 'lv-ex-q h'); q.textContent = e.task.prompt || ''; ex.appendChild(q);
      var box = G.el('div', 'lv-ex-task'), host = G.el('div', 'bt-task'); box.appendChild(host); ex.appendChild(box);
      try { ui = G.TaskUI.render(host, e.task, { onAnswer: function () {}, solution: null }); ui.lock(); } catch (er2) { console.error(er2); }
    }
    TOPICS.forEach(function (pw) {
      var row = G.el('div', 'lv-row pow-' + pw);
      var lab = G.el('button', 'lv-topic', '<span class="lv-ico">' + G.powers[pw].icon + '</span><b>' + G.tx(G.powers[pw].name) + '</b><small>' + G.gradeLabel(0).small + '</small>');
      lab.type = 'button'; lab.dataset.act = 'level-topic-' + pw;
      G.tap(lab, function () { shown = pw; mark(); example(); });
      // on or off (slice 8): the same two buttons as on the grown-ups' page. The last topic that is on stays on.
      var head = G.el('div', 'lv-head'), sw = G.el('div', 'seg lv-switch');
      [[true, 'pa.on'], [false, 'pa.off']].forEach(function (o) {
        var b = G.el('button', 'seg-btn', G.t(o[1]));
        b.type = 'button'; b.dataset.act = 'topic-' + (o[0] ? 'on' : 'off') + '-' + pw; b.dataset.on = o[0] ? '1' : '0';
        G.tap(b, function () {
          if (ons[pw] === o[0]) return;
          if (!o[0] && TOPICS.filter(function (x) { return x !== pw && ons[x]; }).length === 0) { row.classList.remove('nope'); void row.offsetWidth; row.classList.add('nope'); return; }
          ons[pw] = o[0]; mark();
        }, 'pick');
        sw.appendChild(b);
      });
      head.appendChild(lab); head.appendChild(sw);
      row.appendChild(head);
      var chips = G.el('div', 'lv-chips');
      G.START_GRADES.forEach(function (g) {
        var lb = G.gradeLabel(g);
        // slice 9: the chip reads as a class ("1. kl."), and his own class has a small mark, so it is not read as a score
        var c = G.el('button', 'lv-chip num' + (g === grade ? ' is-mine' : ''), G.classChip(g));
        c.type = 'button'; c.dataset.act = 'level-' + pw + '-' + g; c.setAttribute('aria-label', G.tx(G.powers[pw].name) + ': ' + lb.full);
        G.tap(c, function () { levels[pw] = g; shown = pw; turn[pw] = 0; G.sfx('pick'); mark(); example(); }, 'none');
        chips.appendChild(c);
      });
      row.appendChild(chips);
      rows.appendChild(row);
    });
    // 2026-11-29: the class to start from, the same choices as the class screen, small. Reached by the hold, it starts at
    // the lowest class; a change fills every topic's row with the new class again (the on/off switches stay).
    var grades = G.el('div', 'lv-grades rise-in');
    G.START_GRADES.forEach(function (g) {
      var lb = G.gradeLabel(g);
      var b = G.el('button', 'grade-btn lv-grade', '<span class="gb-big num">' + lb.big + '</span><span class="gb-small">' + lb.small + '</span>');
      b.type = 'button'; b.dataset.act = 'level-grade-' + g; b.setAttribute('aria-label', lb.full);
      G.tap(b, function () {
        if (g === grade) return;
        grade = g; G.sfx('pick');
        TOPICS.forEach(function (pw) { levels[pw] = g; turn[pw] = 0; });
        try { sample = G.Brain.create(null, { grade: grade, lang: G.lang }); } catch (e) { console.error(e); }
        [].forEach.call(rows.querySelectorAll('.lv-chip'), function (c) { c.classList.toggle('is-mine', +c.dataset.act.split('-').pop() === g); });
        lastId = null; mark(); example();
      }, 'none');
      grades.appendChild(b);
    });
    function mark() {
      [].forEach.call(rows.children, function (row, i) {
        var pw = TOPICS[i];
        row.classList.toggle('on', pw === shown);
        row.classList.toggle('is-off', !ons[pw]);
        [].forEach.call(row.querySelectorAll('.lv-switch .seg-btn'), function (b) { b.classList.toggle('on', (b.dataset.on === '1') === !!ons[pw]); });
        [].forEach.call(row.querySelectorAll('.lv-chip'), function (c, g) { c.classList.toggle('on', g === levels[pw]); });
      });
      [].forEach.call(grades.children, function (b, i) { b.classList.toggle('chosen', G.START_GRADES[i] === grade); });
    }
    body.appendChild(rows); body.appendChild(ex); body.appendChild(grades);
    var next = G.el('button', 'btn btn-gold btn-big lv-next rise-in', '<span>' + G.t('setup.next') + '</span>' + G.icon('play'));
    next.type = 'button'; next.dataset.act = 'level-next';
    G.tap(next, function () { if (ui && ui.destroy) { try { ui.destroy(); } catch (e) { /* gone */ } } stepStarter(root, body); });
    body.appendChild(next);
    mark(); example();
    G.say(G.t('setup.level'));
  }

  // New screens: three stones in one picture, each in the land its GroMonster comes from. x: the middle of the stone.
  var STONES = { mosli: 220, narli: 638, kulli: 1062 };
  function starterLand(root, body) {
    var me = G.screens.setup;
    if (me.aur) { me.aur.destroy(); me.aur = null; }
    ['.bg-camp', '.bg-camp-new', '.bg-camp-fire', '.setup-shade', '.setup-aurora'].forEach(function (q) { var el = root.querySelector(q); if (el) el.remove(); });
    root.insertBefore(G.el('div', 'bg bg-starter-new'), body);
  }

  function stepStarter(root, body) {
    var stones = !!(G.screensNew && G.friendScene);
    clear(); body.innerHTML = ''; body.className = 'setup-body step-starter' + (stones ? ' has-stones' : ''); picked = null;
    if (stones) { starterLand(root, body); body.appendChild(G.el('div', 'starter-dusk')); }
    body.appendChild(G.el('div', 'setup-q h rise-in', G.t('setup.pick')));
    var choose = G.el('button', 'btn btn-gold btn-big choose-btn is-hidden');
    choose.dataset.act = 'choose-starter';
    var cards = [], my = G.screenId;
    // from left to right on the screen, so they also say hello in that order
    var order = stones ? STARTERS.slice().sort(function (a, b) { return STONES[a] - STONES[b]; }) : STARTERS;
    // one clear choice of three: equal cards side by side, each a single big tap area
    order.forEach(function (id, i) {
      var c = G.creatures[id];
      var card = G.el('button', 'starter-card el-' + c.element + ' rise-in');
      card.style.left = (stones ? STONES[id] - 195 : 60 + i * 400) + 'px'; card.style.animationDelay = (0.08 * i) + 's';
      card.dataset.act = 'starter-' + id; card.setAttribute('aria-label', c.name);
      card.appendChild(G.el('span', 'starter-pad'));
      var host = G.el('span', 'starter-host'); card.appendChild(host);
      card.appendChild(G.el('span', 'starter-tag', '<span class="st-name">' + c.name + '</span><span class="chip el-chip">' + '<span class="el-ico-wrap">' + kindIcon(c.element) + '</span><span class="el-word">' + G.t('el.' + c.element) + '</span>' + '</span>'));
      body.appendChild(card);
      if (stones) card.insertBefore(G.el('span', 'starter-shadow'), host);
      var h = stones ? G.friendScene.helpers.mountCreature(host, id, c.region, 'p', false).h : G.Creature.mount(host, id, { interactive: false });
      hosts.push(h); cards.push(card);
      // each says hello in turn when the screen opens
      setTimeout(function () { if (my === G.screenId && !picked) (i === 1 ? h.happy : h.hop)(); }, (G.fast ? 0 : 700) + i * 750);
      G.tap(card, function () {
        picked = id;
        cards.forEach(function (k) { k.classList.toggle('on', k === card); k.classList.toggle('dim', k !== card); });
        if (stones) body.classList.add('is-picked');
        h.happy(); G.sfx('pick'); G.say(c.name);
        choose.innerHTML = G.icon('check') + '<span>' + G.t('setup.choose', { name: c.name }) + '</span>';
        choose.style.left = (stones ? Math.max(260, Math.min(1020, STONES[id])) : 60 + i * 400 + 180) + 'px';
        choose.classList.remove('is-hidden');
      }, 'none');
    });
    G.tap(choose, function () {
      if (!picked) return;
      var p = G.newProfile({ grade: grade, starter: picked, levels: levels });
      if (name) p.name = name;
      try { sessionStorage.removeItem(WHO); } catch (e) { /* private mode */ }
      // the topic switches picked in step 3 (slice 8), or a new player's defaults when the class went straight on (slice 9)
      if (ons && G.brain && G.brain.setTopic) Object.keys(ons).forEach(function (pw) { if (ons[pw]) { try { G.brain.setTopic(pw, true); } catch (e) { console.error(e); } } });
      if (ons && G.brain && G.brain.setTopic) Object.keys(ons).forEach(function (pw) { if (!ons[pw]) { try { G.brain.setTopic(pw, false); } catch (e) { console.error(e); } } });
      STARTERS.forEach(function (s) { if (s !== picked) p.dex[s] = { stage: 'met', metDay: G.today(), caughtDay: null, grownDay: null }; });
      G.save();
      // play data (slice 6): the class and the starting class per topic; the name travels as the row's player
      G.plog('setup', { grade: grade, levels: levels || null, off: ons ? Object.keys(ons).filter(function (k) { return !ons[k]; }) : null, starter: picked, named: !!name, lang: G.lang, place: G.slot + 1 });
      function off() { if (my === G.screenId) G.go('battle', { wildId: 'crabbi', regionId: 'bay', mode: 'intro' }); }
      if (G.fast || G.isStill()) { off(); return; }
      // a short happy moment with the one he chose, before the battle
      body.classList.add('is-chosen'); G.sfx('win'); if (G.cry) G.cry(picked);
      var mine = hosts[order.indexOf(picked)], x = stones ? STONES[picked] : 240 + order.indexOf(picked) * 400;
      mine.happy(); setTimeout(function () { if (my === G.screenId) mine.hop(); }, 620);
      try { G.fx.burst(x, 420, { kind: 'star', count: 30, color: '#ffd34d' }); } catch (e) { /* effects never break the game */ }
      setTimeout(off, 1300);
    });
    body.appendChild(choose);
    G.say(G.t('setup.pick'));
  }

  G.screens.setup = {
    enter: function (root, params) {
      sid = G.screenId;
      if (G.profile) G.closeProfile();
      G.music('title');
      root.appendChild(G.el('div', 'bg ' + (G.fireCamp() ? 'bg-camp-fire' : G.screensNew ? 'bg-camp-new' : 'bg-camp')));   // the camp he is about to move into: an empty seat by the fire
      root.appendChild(G.el('div', 'setup-shade'));
      var cv = G.el('canvas', 'setup-aurora'); root.appendChild(cv);
      this.aur = G.aurora(cv, 3);
      var body = G.el('div', 'setup-body'); root.appendChild(body);
      var home = G.homeButton(root, function () { G.go('title'); });
      // the robot players run with ?fast=1: they start at the class step, as before (and with &levels=1 they also get
      // step 3, so a robot can turn topics on there, slice 8)
      ons = null;
      if (G.screensNew) G.loadImg('assets/bg/screens/starter.webp').catch(function () { /* its colour shows instead */ });
      // from the grown-up's welcome (onboarding.js): it has asked for the name and the class, so the child begins with the three
      // GroMonsters, coming out of the light the welcome ended in
      // Kept for this visit until the player is made: a reload in between must not end in a text field for a child who cannot read
      var who = params && params.grade != null ? params : G.data.profiles.some(Boolean) ? null : asked();
      if (who) {
        if (!G.trying) try { sessionStorage.setItem(WHO, JSON.stringify({ grade: who.grade, name: who.name || '' })); } catch (e) { /* private mode */ }
        // a small arrow back to the grown-up's answers, for a wrong class or name. All of them stand there as they were given
        home.remove(); var back = G.el('button', 'btn btn-round home-btn setup-back', '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>');
        back.dataset.act = 'setup-back'; back.setAttribute('aria-label', G.t('ob.back')); root.appendChild(back);
        G.tap(back, function () { if (!root.querySelector('.is-chosen')) G.go('onboarding', { who: { grade: grade, name: name } }); });
        params = who;
        name = params.name || ''; grade = params.grade; levels = null; classDefaults(); stepStarter(root, body);
        if (!G.isStill()) root.appendChild(G.el('div', 'setup-light'));
        return;
      }
      if (G.trying && params && params.step === 'starter') { name = ''; grade = 1; classDefaults(); stepStarter(root, body); return; }
      if (G.fast) { name = ''; stepGrade(root, body); }
      else stepName(root, body);
    },
    exit: function () { clear(); if (this.aur) { this.aur.destroy(); this.aur = null; } }
  };
})();
