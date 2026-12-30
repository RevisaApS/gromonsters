/* Title: the island at night under a full aurora, the logo, play, languages and the players. SPEC.md 7, screen 1; SPEC-2.md 6. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  // names are plain text typed by a child: escape them wherever they go into HTML
  G.esc = G.esc || function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  };
  G.i18n.add({
    da: { 'title.sub': 'Nordlysøen', 'title.play': 'Spil', 'title.new': 'Ny spiller', 'title.hi': 'Tryk på den gule knap og kom i gang!',
      'title.who': 'Hvem spiller?', 'title.playAs': 'Spil som {name}', 'title.manage': 'Ret spillere', 'title.aurora': 'Nordlys {n}' },
    en: { 'title.sub': 'Aurora Island', 'title.play': 'Play', 'title.new': 'New player', 'title.hi': 'Tap the yellow button to play.',
      'title.who': 'Who is playing?', 'title.playAs': 'Play as {name}', 'title.manage': 'Edit players', 'title.aurora': 'Aurora {n}' }
  });

  // for the grown-up who opens the link: put the game on the home screen like an app. Gone once it runs as one.
  G.i18n.add({
    da: { 'install.btn': 'Installer som app', 'install.title': 'Få GroMonsters som app',
      'install.android': 'Tabletten tilbyder ikke appen lige nu. Du kan spille i fuld skærm uden den.',
      'install.ios': 'Tryk på Del-knappen i Safari. Vælg "Føj til hjemmeskærm".',
      'install.other': 'Åbn siden i Chrome på tabletten. Så kan spillet installeres som app.', 'install.close': 'Luk',
      'install.inside': 'Kom du hertil fra en besked eller en anden app? Så åbn først siden i Chrome.', 'install.chrome': 'Åbn i Chrome',
      'install.b.adding': 'Henter appen', 'install.b.look': 'Se startskærmen', 'install.b.late': 'Ingen app endnu', 'install.full': 'Spil i fuld skærm', 'install.b.ready': 'Appen er klar',
      'install.h.adding': 'Appen er på vej', 'install.h.look': 'Kig på startskærmen', 'install.h.late': 'Vi kan ikke se appen endnu', 'install.h.ready': 'Appen er klar',
      'install.p.adding': 'Det tager nogle minutter.',
      'install.p.late': 'Du behøver den ikke. Spil her i fuld skærm.', 'install.stuck': 'Vil du have appen? Genstart tabletten, så kommer den som regel.',
      'install.p.look': 'Er GroMonsters der eller blandt dine apps? Så åbn spillet dér.',
      'install.p.ready': 'Luk browseren, og åbn GroMonsters på startskærmen eller blandt dine apps.',
      'install.files': 'Billeder og stemmer', 'install.all': 'Alt er hentet', 'install.rest': 'Resten hentes, når appen er åben på wifi.' },
    en: { 'install.btn': 'Install as app', 'install.title': 'Get GroMonsters as an app',
      'install.android': 'The tablet does not offer the app right now. You can play in full screen without it.',
      'install.ios': 'Tap the Share button in Safari. Choose "Add to Home Screen".',
      'install.other': 'Open the page in Chrome on the tablet. Then the game can be installed as an app.', 'install.close': 'Close',
      'install.inside': 'Did you come here from a message or another app? Then open the page in Chrome first.', 'install.chrome': 'Open in Chrome',
      'install.b.adding': 'Getting the app', 'install.b.look': 'Home screen', 'install.b.late': 'No app yet', 'install.full': 'Play in full screen', 'install.b.ready': 'App is ready',
      'install.h.adding': 'The app is on its way', 'install.h.look': 'Look at the home screen', 'install.h.late': 'We cannot see the app yet', 'install.h.ready': 'The app is ready',
      'install.p.adding': 'It takes a few minutes.',
      'install.p.late': 'You do not need it. Play here in full screen.', 'install.stuck': 'Want the app? Restart the tablet, then it usually comes.',
      'install.p.look': 'Is GroMonsters there or among your apps? Then open the game there.',
      'install.p.ready': 'Close the browser, and open GroMonsters on the home screen or among your apps.',
      'install.files': 'Pictures and voices', 'install.all': 'All here', 'install.rest': 'The rest comes while the app is open on wifi.' }
  });
  function installSteps(root) {
    var old = root.querySelector('.install-over'); if (old) old.remove();
    var over = G.el('div', 'install-over'), card = G.el('div', 'install-card panel pop-in');
    card.appendChild(G.el('div', 'install-title h', G.icon('download') + '<span>' + G.t('install.title') + '</span>'));
    card.appendChild(G.el('div', 'install-text', G.esc(G.t('install.' + G.install.platform()))));
    var tablet = G.install.platform() === 'android', big = G.install.canFull();
    var ok = G.el('button', 'btn btn-green install-close', G.t(big ? 'install.full' : 'install.close')); ok.type = 'button'; ok.dataset.act = 'install-close';
    G.tap(ok, function () { G.install.full(); over.remove(); });
    var keys = G.el('div', 'install-keys');
    // opened from a message or another app, the page runs in a small window that cannot install: over to Chrome itself
    if (tablet) {
      card.appendChild(G.el('div', 'install-more', G.esc(G.t('install.inside'))));
      var go = G.el('a', 'btn btn-gold install-chrome', G.t('install.chrome'));
      go.href = 'intent://' + location.host + location.pathname + '#Intent;scheme=' + location.protocol.slice(0, -1) +
        ';package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href.split('#')[0]) + ';end';
      go.dataset.act = 'install-chrome'; keys.appendChild(go);
    }
    keys.appendChild(ok); card.appendChild(keys); over.appendChild(card); root.appendChild(over);
  }
  // after his yes the tablet works in silence: this card says how far it is and what to do next, and follows G.install
  // While he waits a GroMonster keeps him company (Steve, 2026-12-29: not "play meanwhile", since the app then comes in the
  // middle of a battle). It hops and cries when touched, and after three touches the next one comes to say hello
  var PALS = ['mosli', 'kulli', 'crabbi', 'narli'], pal = null;
  function palGone() { if (pal) { pal.destroy(); pal = null; } }
  function palCome(host, i) {
    palGone();
    var pokes = 0, me = pal = G.Creature.mount(host, PALS[i % PALS.length]);
    me.on('poke', function () {
      if (++pokes !== 3) return;
      setTimeout(function () { if (pal === me && host.isConnected) { palCome(host, i + 1); pal.hop(); } }, 900);
    });
  }
  function installCard(root) {
    palGone();
    var old = root.querySelector('.install-over'); if (old) old.remove();
    var over = G.el('div', 'install-over is-app'), card = G.el('div', 'install-card panel pop-in');
    over.setAttribute('role', 'dialog'); over.setAttribute('aria-modal', 'true');
    card.innerHTML = '<div class="install-pal"></div><div class="install-app"><i class="install-ring"></i><img src="assets/ui/icon-192.png" alt=""><span class="install-tick">' + G.icon('check') + '</span></div>' +
      '<div class="install-title h" role="status"></div><div class="install-text"></div><div class="install-more"></div>' +
      '<div class="install-files"><span></span><div class="install-bar"><i></i></div><b class="num"></b></div>';
    var ok = G.el('button', 'btn btn-green install-close'); ok.type = 'button'; ok.dataset.act = 'install-close';
    G.tap(ok, function () { var st = G.install.app(); if (st === 'late' || st === 'look') G.install.full(); palGone(); over.remove(); });
    card.appendChild(ok); over.appendChild(card); root.appendChild(over);
    paintInstall(root);
  }
  function put(e, t) { if (e.textContent !== t) e.textContent = t; }
  // the button and the open card, as G.install says it is now
  function paintInstall(root) {
    var st = G.install.app(), b = root.querySelector('.install-btn'), over = root.querySelector('.install-over.is-app');
    if (b) {
      if (!G.install.offered()) b.remove();
      else if (b.dataset.app !== st) {
        b.dataset.app = st;
        b.innerHTML = (st === 'adding' ? '<i class="install-spin"></i>' : G.icon(st === 'ready' ? 'check' : 'download')) + '<span>' + G.t(st === 'none' ? 'install.btn' : 'install.b.' + st) + '</span>';
      }
    }
    if (!over || st === 'none') return;
    var o = G.install.offline(), pct = o.total ? Math.floor(100 * o.done / o.total) : 0, q = function (c) { return over.querySelector(c); };
    if (st !== 'adding') palGone(); else if (!pal) palCome(q('.install-pal'), 0);
    if (st === 'ready' && over.dataset.app === 'adding') G.sfx('win');
    over.dataset.app = st;
    put(q('.install-title'), G.t('install.h.' + st)); put(q('.install-text'), G.t('install.p.' + st));
    put(q('.install-more'), st === 'late' ? G.t('install.stuck') : st === 'ready' && o.total && o.state !== 'ready' ? G.t('install.rest') : '');
    q('.install-files').hidden = o.state !== 'working' || st === 'adding'; // all fetched: a full bar beside "on its way" only confuses
    put(q('.install-files span'), G.t('install.files')); put(q('.install-files b'), pct + '%');
    q('.install-bar i').style.transform = 'scaleX(' + pct / 100 + ')';
    put(q('.install-close'), G.t((st === 'late' || st === 'look') && G.install.canFull() ? 'install.full' : 'install.close'));
  }
  // in the app itself the rest of the pictures and voices come while he is here or plays: one small line says how far
  function paintRest(root) {
    if (!G.install || !G.install.inApp()) return;
    var o = G.install.offline(), e = root.querySelector('.install-rest'), on = o.state === 'working' && o.total > 0;
    if (!on) {
      if (e && !e.classList.contains('is-done')) {
        if (o.state !== 'ready') { e.remove(); return; }
        e.classList.add('is-done'); put(e.querySelector('span'), G.t('install.all')); put(e.querySelector('b'), '');
        setTimeout(function () { e.remove(); }, 4000);
      }
      return;
    }
    if (!e) {
      e = G.el('div', 'install-rest', '<div class="install-bar"><i></i></div><span></span><b class="num"></b>'); root.appendChild(e);
      put(e.querySelector('span'), G.t('install.files'));
    }
    var p = Math.floor(100 * o.done / o.total);
    put(e.querySelector('b'), p + '%'); e.querySelector('i').style.transform = 'scaleX(' + p / 100 + ')';
  }
  function installButton(root) {
    paintRest(root);
    if (!G.install || !G.install.offered()) return;
    var b = G.el('button', 'btn btn-green install-btn');
    b.type = 'button'; b.dataset.act = 'install';
    G.tap(b, function () {
      // an app that never came can be asked for again when the browser offers it anew
      if (G.install.app() !== 'none' && !(G.install.app() === 'late' && G.install.ready())) { installCard(root); return; }
      if (!G.install.ready()) { installSteps(root); return; }
      G.install.prompt().then(function (r) { if (!root.isConnected) return; if (r === 'accepted') installCard(root); else if (r === 'none') installSteps(root); });
    });
    root.appendChild(b); paintInstall(root);
  }

  var aur = null, stopInstall = null;
  function startProfile(slot) {
    if (G.install) G.install.full(); // the browser's bars go when the play starts, app or not
    if (!G.openProfile(slot)) return;
    if (!G.profile.introDone) G.go('battle', { wildId: 'crabbi', regionId: 'bay', mode: 'intro' });
    else G.go('camp');
  }

  function render(root) {
    palGone();
    if (aur) { aur.destroy(); aur = null; }
    root.innerHTML = '';
    root.appendChild(G.el('div', 'bg bg-title' + (G.cast3d ? ' is-3d' : '')));
    var cv = G.el('canvas', 'title-aurora'); root.appendChild(cv);
    aur = G.aurora(cv, 7);

    var langs = G.el('div', 'lang-row');
    // one language left (English parked): no flag row, since a lone flag switches nothing
    if (G.LANGS_SHOWN.length > 1) G.LANGS_SHOWN.forEach(function (l) {
      var b = G.el('button', 'lang-btn' + (l === G.lang ? ' on' : ''), G.flag(l));
      b.dataset.act = 'lang-' + l; b.setAttribute('aria-label', G.LANG_NAMES[l]);
      G.tap(b, function () { G.setLang(l); render(root); G.say(G.t('title.hi')); });
      langs.appendChild(b);
    });
    if (langs.children.length) root.appendChild(langs);
    var bInfo = G.buildInfo && G.buildInfo();
    var showPill = !!(bInfo && (bInfo.channel === 'test' || bInfo.channel === 'local'));
    root.classList.toggle('has-build-pill', showPill);
    if (showPill) {
      var pill = G.el('div', 'build-pill is-' + bInfo.channel);
      pill.dataset.act = 'build-pill';
      pill.textContent = G.buildLabel('pill');
      root.appendChild(pill);
    }
    installButton(root);
    G.musicButton(root, 'title'); // drawn here, since a language change draws the whole title again

    var profiles = G.data.profiles, any = profiles.some(Boolean);
    root.classList.toggle('has-players', any);

    var logo = G.el('div', 'logo pop-in');
    var word = new Image(); word.className = 'logo-img'; word.alt = 'GROMONSTERS'; word.draggable = false;
    word.onerror = function () { word.replaceWith(G.el('div', 'title logo-word', 'GROMONSTERS')); };
    word.src = 'assets/ui/logo.webp';
    logo.appendChild(word);
    logo.appendChild(G.el('div', 'title logo-sub', G.t('title.sub')));
    root.appendChild(logo);

    var lastSlot = profiles[G.data.last] ? G.data.last : profiles.findIndex(Boolean);
    var label = any ? G.t('title.playAs', { name: G.esc(G.profileName(profiles[lastSlot], lastSlot)) }) : G.t('title.play');
    var play = G.el('button', 'btn btn-gold btn-big play-btn' + (any ? ' play-as' : ''), G.icon('play') + '<span>' + label + '</span>');
    play.dataset.act = 'play';
    G.tap(play, function () {
      if (!any) { if (G.install) G.install.full(); G.go('setup'); return; }
      startProfile(lastSlot);
    });
    root.appendChild(play);

    if (any) {
      var who = G.el('div', 'who-wrap rise-in');
      var head = G.el('div', 'who-head');
      head.appendChild(G.el('div', 'who-title h', G.t('title.who')));
      var manage = G.el('button', 'btn manage-btn', G.icon('lock') + '<span>' + G.t('title.manage') + '</span>');
      manage.dataset.act = 'manage-players';
      G.tap(manage, function () { G.go('parent', { manage: true }); });
      head.appendChild(manage);
      who.appendChild(head);

      var row = G.el('div', 'profile-row');
      profiles.forEach(function (p, i) {
        if (!p) return;
        var card = G.el('button', 'profile-card' + (i === lastSlot ? ' last' : ''));
        card.dataset.act = 'profile-' + i;
        var name = G.profileName(p, i);
        card.setAttribute('aria-label', name);
        card.appendChild(G.picture(G.partnerId(p), 'profile-pic'));
        var info = G.el('div', 'profile-info');
        info.appendChild(G.el('div', 'profile-name', G.esc(name)));
        info.appendChild(G.el('div', 'profile-grade', G.esc(G.gradeLabel(p.grade | 0).full)));
        var lv = Math.max(0, (p.opened || ['bay']).length - 1), bands = G.el('div', 'mini-bands');
        for (var k = 0; k < 7; k++) bands.appendChild(G.el('i', k < lv ? 'lit b' + (k + 1) : ''));
        var aw = G.el('div', 'profile-aurora');
        aw.appendChild(G.el('span', 'pa-lv', G.t('title.aurora', { n: lv })));
        aw.appendChild(bands);
        info.appendChild(aw);
        card.appendChild(info);
        G.tap(card, function () { startProfile(i); });
        row.appendChild(card);
      });
      if (G.freeSlot() >= 0) {
        var nw = G.el('button', 'profile-card new', '<span class="new-plus">' + G.icon('plus') + '</span><span class="profile-name">' + G.t('title.new') + '</span>');
        nw.dataset.act = 'new-player';
        G.tap(nw, function () { G.go('setup'); });
        row.appendChild(nw);
      }
      who.appendChild(row);
      root.appendChild(who);
    }
    return any;
  }

  G.screens.title = {
    enter: function (root) {
      if (G.profile) G.closeProfile();
      G.music('title');
      if (render(root)) G.say(G.t('title.who'));
      // the button and the card follow the app and its files; one that the browser's own menu started shows too
      if (G.install) stopInstall = G.install.onChange(function () { paintInstall(root); paintRest(root); });
      setTimeout(G.preload, G.fast ? 0 : 900);
    },
    exit: function () { palGone(); if (aur) { aur.destroy(); aur = null; } if (stopInstall) { stopInstall(); stopInstall = null; } }
  };
})();
