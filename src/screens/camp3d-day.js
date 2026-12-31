/* What happens in the camp by the fire on a real day (screens/camp3d.js draws the camp itself): what a battle gave, today's friend, a
   place that opens, the play place, the day's end, and the one line a visit. The rules, the words, the save fields and the
   order are those of the tree house camp (screens/camp.js); only the pictures are the camp's own. The whole list, ticked
   off: design/night-2026-12-29/camp-real/todays-camp.md.

   G.CampDay(H) -> { begin(params), busy(), limit(), mapTap(), openPlay(), games(), card(id), swapped(opened), endTip(), stop() }
   H is what the camp lends it: root, where(id) (a spot over its head, stage pixels, or null), glad(id), grow(id), hold(id, form)
   (show it as it was before), seats() (the team of the save sits down), asleep(yes), pin(el, slot) (an element over a seat; it
   follows the camera), guide() (a light from the bench to the stump), halt() and run(). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, PLAY = ['vippe', 'maal', 'navn', 'numline', 'chest', 'waffle', 'bridge'];   // the order of screens/camp.js; the last two only in the camp by the fire
  function name(id) { return G.creatures[id] ? G.creatures[id].name : ''; }

  G.CampDay = function (H) {
    var root = H.root, my = G.screenId, off = false, over = null, heart = null, tipOff = false, untip = null, tipped = false;
    var flash = G.el('div', 'camp-sky-flash'), banner = G.el('div', 'camp-banner');
    root.appendChild(flash); root.appendChild(banner);
    function on() { return !off && my === G.screenId; }
    function celebrating(yes) { root.classList.toggle('celebrating', yes); }
    function busy() { return !!over || root.classList.contains('celebrating'); }
    function closeOver() { if (over) { var o = over; over = null; o.close(); if (on()) H.run(); } }
    // a panel over the camp: the camp stands still behind it, a tap beside it closes it
    function panel(cls, act, closed) {
      closeOver(); H.halt();
      var veil = G.el('div', 'ov-veil'), box = G.el('div', cls + ' panel pop-in'), x = G.el('button', 'btn btn-round ov-close', G.icon('close'));
      x.dataset.act = act; box.appendChild(x); root.appendChild(veil); root.appendChild(box);
      over = { close: function () { if (closed) closed(); veil.remove(); box.remove(); } };
      G.tap(x, closeOver); G.tap(veil, closeOver, 'none');
      return box;
    }
    function line(html, cls) { var l = G.el('div', 'cel-line pop-in ' + (cls || ''), html); root.appendChild(l); return l; }

    // ---------- the small games ----------
    function games() { return PLAY.map(function (g) { return G.smallButton && G.smallButton(g, 'camp'); }).filter(Boolean); }
    function openPlay() {
      if (!busy() && on()) G.go('levels');   // the cards of his subjects, with every small game (screens/levels.js)
    }

    // ---------- the card of one GroMonster: the same as in the Gromodex (screens/dex.js) ----------
    function card(id) {
      if (busy() || !on() || !G.friendCard) return;
      closeOver(); H.halt();
      over = G.friendCard(root, id, { closeAct: 'card-close', onClose: function () { over = null; if (on()) H.run(); } });
    }

    // ---------- the team's power ----------
    // After a win the bolt and the number of the tree house (drawTeam in screens/camp.js) come down, count up and leave again. "17 / 20":
    // the second number is what the next place asks for; when the win reached it, the number stops right there or above it
    async function power(from, to, opened) {
      if (!(to > from)) return;
      var goal = (opened || [])[0] || G.nextRegion(), end = goal ? ' / ' + G.regions[goal].need : '', b = G.el('div', 'team-bar camp-team team-num panel c3-power', '<span class="tb-ico">' + G.icon('bolt') + '</span>'), n = G.el('b', 'num', from + end);
      b.appendChild(n); if (goal) b.insertAdjacentHTML('beforeend', G.icon(goal, 'np-ico')); b.setAttribute('aria-label', G.t('map.team') + ' ' + to + end); root.appendChild(b);
      await G.wait(420);
      for (var i = 1; i <= 10 && on() && !G.isStill(); i++) { n.textContent = Math.round(from + (to - from) * i / 10) + end; await G.wait(55); }
      if (!on()) return;
      n.textContent = to + end; b.classList.add('bump'); G.sfx('spark'); await G.wait(700); b.classList.add('is-off'); await G.wait(260); b.remove();
    }

    // ---------- the day's end ----------
    function limit() { return !!G.limitReached(); }
    function refresh() {
      var end = limit();
      friendHeart();
      banner.innerHTML = ''; banner.className = 'camp-banner';
      if (end) { banner.innerHTML = G.icon('moon') + '<span>' + G.t('camp.limit') + '</span>'; banner.classList.add('show', 'limit'); }
      H.asleep(end);
      return { limit: end, canPick: G.friendChoices().length > 0 };
    }
    // the sign asks: may he go? At the limit it tells why not
    function mapTap() { if (limit()) { G.say(G.t('camp.limit')); return false; } return true; }

    // ---------- today's friend ----------
    // the heart beats over the first free seat, or between the two on the bench, and only while there is somebody to pick
    function friendHeart() {
      if (heart) { heart.remove(); heart = null; }
      if (!G.friendChoices().length) return;
      var team = G.profile.team, b = heart = G.el('button', 'fr-heart', G.HEART);
      b.dataset.act = 'today-friend'; b.setAttribute('aria-label', G.t('fr.head'));
      G.tap(b, function () { if (!busy()) openPick(); }, 'open');
      H.pin(b, !team[1] ? 1 : !team[2] ? 2 : null);
    }
    function openPick() {
      var ids = G.friendChoices().slice(-3); if (!ids.length) return;   // the three he beat last, so the cards fit
      endTip();
      var row = G.el('div', 'fr-row'), box = panel('fr-pick', 'befriend-close', function () {
        [].forEach.call(row.children, function (c) { if (c._h) c._h.destroy(); }); if (on()) refresh();
      });
      box.insertBefore(G.el('div', 'fr-head title', G.t('fr.head')), box.firstChild);
      ids.forEach(function (id) {
        var c = G.creatures[id], card = G.el('div', 'fr-card' + (c.power ? ' pow-' + c.power : '') + ' ' + G.tierClass(id)), host = G.el('div', 'fr-host');
        card.dataset.id = id; card.appendChild(host);
        card.appendChild(G.el('div', 'fr-name h', c.name));
        card.insertAdjacentHTML('beforeend', G.tierMark(id, '', true));
        if (G.showsPower(id)) card.appendChild(G.el('span', 'fr-pow', G.powers[c.power].icon));
        var b = G.el('button', 'btn btn-gold fr-btn', G.icon('paw') + '<span>' + G.t('fr.pick') + '</span>'); b.dataset.act = 'befriend-' + id;
        G.tap(b, function () { choose(id, row); }, 'pick'); card.appendChild(b);
        row.appendChild(card);
        card._h = G.Creature.mount(host, id, { interactive: true });
      });
      box.insertBefore(row, box.lastChild);
      G.say(G.t('fr.say'));
    }
    // the pick is made and saved at once; those he did not pick sleep until tomorrow, and the first time a line says why
    async function choose(id, row) {
      if (!on() || root.classList.contains('celebrating')) return;
      var own = ownBefore(id), r = G.pickFriend(id); if (!r) return;
      celebrating(true);
      var asleep = 0, told = false;
      [].forEach.call(row.children, function (card) {
        if (card.dataset.id === id) { card.classList.add('is-picked'); if (card._h) card._h.happy(); return; }
        asleep++; if (card._h) card._h.sleep(); G.sleepMark(card);
        G.tap(card, function () { G.say(G.t('fr.oneADay') + ' ' + G.t('fr.train'), { skip: true }); }, 'none');
      });
      row.parentNode.classList.add('is-chosen');
      if (asleep && !G.profile.oneADay) { G.profile.oneADay = 1; G.save(); G.say(G.t('fr.oneADay') + ' ' + G.t('fr.train')); told = true; }
      await G.wait(asleep ? 2000 : 350);
      if (told && G.voice && G.voice.on && G.voice.on() && G.voice.idle) await G.voice.idle(9000);
      if (!on()) return;
      closeOver();
      befriend(id, r, own);
    }
    // who of his own meets the new one: his fighter, else the first one he ever had
    function ownBefore(id) {
      var p = G.profile, f = p.team[0] && p.team[0] !== id ? G.formId(p, p.team[0]) : G.formId(p, p.starter);
      return f && f !== id ? f : 'mosli';
    }
    async function befriend(id, r, own) {
      own = own || ownBefore(id); r = r || G.pickFriend(id); if (!r || !on()) return;
      celebrating(true);
      var region = G.creatures[id].region, seated = false;
      function seat() { if (seated || !on()) return; seated = true; H.seats(); H.run(); }
      if (G.friendScene) {
        if (G.friendScene.prepare) G.friendScene.prepare(id, region);
        var reveal = G.tierReveal(root, id, on);
        await G.wait(340); if (!on()) return;   // from here it covers the camp, which rests behind it
        H.halt();
        await G.friendScene(root, { own: own, friend: id, region: region, afterReveal: true, under: reveal, onOut: seat }, on);
        await reveal;
      } else await G.tierReveal(root, id, on);
      if (!on()) return;
      var wasSeated = seated;
      seat(); friendHeart();
      var joined = G.onTeam(id), msg = G.t(joined ? 'camp.joined' : 'camp.friend', { name: name(id) });
      if (!joined && !wasSeated) setTimeout(function () { if (on()) H.glad(id); }, 650);
      else H.glad(id);   // on its seat, or on the grass by the fire
      G.sfx('win'); G.fxCall('confetti', 1800);
      var l = line('<span class="cel-big">' + msg + '</span>', G.tierClass(id));
      G.say(msg);
      await G.wait(2200); l.remove(); if (!on()) return;
      await openedRegions(r.opened); if (!on()) return;
      celebrating(false); newPlace(r.opened); refresh();
    }

    // ---------- a place opens ----------
    async function openedRegions(list) {
      for (var k = 0; k < (list || []).length; k++) {
        var rid = list[k], n = Math.max(1, Math.min(7, G.profile.opened.indexOf(rid)));
        flash.style.setProperty('--band', 'var(--aur-' + n + ')');
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
        G.sfx('aurora');
        var msg = G.t('camp.unlocked', { place: G.tx(G.regions[rid].name) }), l = line('<span class="cel-big">' + G.icon(rid) + msg + '</span>', 'aurora');
        G.say(msg);
        await G.wait(2600); l.remove(); if (!on()) return;
      }
    }
    function newPlace(list) {
      if (!list || !list.length || !on()) return;
      var rid = list[list.length - 1], old = root.querySelector('.new-place'); if (old) old.remove();
      var b = G.el('button', 'new-place pop-in', G.icon(rid, 'np-ico') + '<span><small>' + G.t('camp.newPlace') + '</small>' + G.tx(G.regions[rid].name) + '</span>' + G.icon('map'));
      b.dataset.act = 'go-new-place';
      G.tap(b, function () { if (mapTap()) G.go('map', { highlight: rid }); });
      root.appendChild(b);
    }
    // a team he put together himself opened a place (a stronger friend came on it)
    async function swapped(opened) {
      if (!opened || !opened.length || !on()) return;
      celebrating(true); await openedRegions(opened); if (!on()) return;
      celebrating(false); newPlace(opened);
    }

    // ---------- after a battle: true when it announced something ----------
    async function celebrate(c) {
      var told = false; celebrating(true);
      await G.wait(500); if (!on()) return;
      // 1. "+1" over the one that won
      var gains = (c.team || []).filter(function (g) { return g.to > g.from && H.where(g.id); }), evo = c.evolvedIds || [];
      if (gains.length) {
        await Promise.all(gains.map(async function (g, k) {
          await G.wait(k * 160); var p = on() && H.where(g.id); if (!p) return;
          var chip = G.el('div', 'xp-fly num', G.icon('bolt') + '+' + (g.kraftTo - g.kraftFrom));
          chip.style.left = p.x + 'px'; chip.style.top = p.y + 'px'; root.appendChild(chip); void chip.offsetWidth;
          chip.classList.add('go'); chip.style.top = p.y - 50 + 'px'; G.sfx('spark'); H.glad(g.id);
          await G.wait(650); if (!on()) return;
          chip.classList.add('land'); await G.wait(900); chip.remove();
        }));
        if (!on()) return;
        await power(c.teamFrom, c.teamTo, c.opened); if (!on()) return;
      }
      // 2. the mark is reached: it grows
      var ups = gains.filter(function (g) { return g.levelFrom < 3 && g.levelTo >= 3 && evo.indexOf(g.id) < 0; });
      if (ups.length || evo.length || c.newFriend || (c.opened || []).length) told = true;
      for (var u = 0; u < ups.length; u++) { H.grow(ups[u].id); G.sfx('grow'); await G.wait(1600); if (!on()) return; }
      // 3. the next form
      for (var v = 0; v < evo.length; v++) {
        var base = G.creatures[evo[v]], next = base && G.creatures[base.evolvesTo]; if (!next) continue;
        var show = (function (id) { var done = false; return function () { if (done || !on()) return; done = true; H.hold(id, null); H.seats(); H.run(); }; })(base.id);
        if (G.growScene) {
          G.music(null);
          await G.growScene(root, { from: base.id, to: next.id, line: G.t('camp.evolved', { a: base.name, b: next.name }), onCover: H.halt, onOut: show }, on);
          if (!on()) return;
          show(); G.music('camp');
        } else show();
      }
      // 4. the first friend, from the first battle
      if (c.newFriend) {
        var here = G.onTeam(c.newFriend), msg = G.t(here ? 'camp.joined' : 'camp.friend', { name: name(c.newFriend) }), l = line('<span class="cel-big">' + msg + '</span>');
        if (here && !H.arrive(c.newFriend)) H.glad(c.newFriend);
        G.sfx('win'); G.say(msg); friendHeart();
        await G.wait(2200); l.remove(); if (!on()) return;
      }
      // 5. a place opened, 6. today's friend can be picked
      await openedRegions(c.opened); if (!on()) return;
      celebrating(false); newPlace(c.opened);
      if (c.canPick && G.friendChoices().length) { openPick(); told = true; }
      return told;
    }

    // ---------- the one tip, once in his life: a tap on a small one lets it fight (screens/camp.js, TIPS and deliverTip) ----------
    function tipList(p) { if (!p.tips || typeof p.tips !== 'object' || Array.isArray(p.tips)) p.tips = {}; }   // first, as the tree house does: the save is the same
    function giveTip() {
      var p = G.profile;
      if (tipped) return false;
      tipList(p);
      if (p.tips.fighter || (p.team || []).filter(Boolean).length < 2) return false;
      tipped = true; deliverTip(p); return true;
    }
    async function deliverTip(p) {
      var v = G.voice, heard = true;
      for (var w = 0; v && G.lang === 'da' && v.on && v.on() && !v.ready && w < 4000; w += 100) await G.wait(100);
      if (!on() || tipOff || over) return;
      G.say(G.t('tip.fighter')); H.guide();
      var again = setInterval(function () { if (on() && !tipOff) H.guide(); }, 4200); untip = function () { clearInterval(again); };
      if (v && v.on && v.on() && v.idle && v.log) {
        await v.idle(15000);
        var rec = v.log.filter(function (r) { return r.text === G.t('tip.fighter'); }).pop(); heard = !!(rec && rec.how === 'ended');
      }
      if (heard && G.profile === p) { p.tips.fighter = 1; G.save(); }   // kept only when he could hear it
      if (untip) setTimeout(endTip, 9000);
    }
    function endTip() { tipOff = true; if (untip) { var f = untip; untip = null; f(); } }

    // a fault in one of the day's scenes never leaves the camp shut: it is written down, and the camp goes on
    function safe(f) {
      return function () { return f.apply(null, arguments).catch(function (e) { 
        console.error('camp3d-day', e); if (!on()) return;
        // what the scene laid over the camp goes too, each by itself: one that fails does not keep the others
        [G.tierRevealStop, G.friendScene && G.friendScene.stop, G.growScene && G.growScene.stop, closeOver, function () { root.querySelectorAll('.cel-line').forEach(function (x) { x.remove(); }); G.music('camp'); (G.profile.team || []).forEach(function (id) { if (id) H.hold(id, null); }); }, H.seats, H.run]
          .forEach(function (g) { try { if (g) g(); } catch (x) { console.error('camp3d-day', x); } });
        celebrating(false);
      }); };
    }
    celebrate = safe(celebrate); choose = safe(choose); befriend = safe(befriend); swapped = safe(swapped);
    // only the first battle behind him: what comes next is the map. A hand taps its sign until he does, and the voice says it once
    // (a first battle he lost and took again counts too: he comes from it now, cel)
    function fresh(cel) { var s = G.profile && G.profile.stats; return !!s && ((s.battles | 0) <= 1 || !!(cel && cel.newFriend && cel.mode === 'intro')) && G.friendIds().length <= 2; }
    function lead(say) { tipList(G.profile); G.leadNext = G.slot; if (H.lead) H.lead();   // and on the map the hand goes on (screens/map.js)
      if (say) G.say(G.t('camp.go')); }
    return {
      busy: busy, limit: limit, mapTap: mapTap, openPlay: openPlay, games: games, card: card, swapped: swapped, endTip: endTip, refresh: refresh,
      begin: function (params) {
        var cel = params && params.celebrate, meet = G.trying && params && params.meet, st = refresh();
        G.leadNext = null;
        if (cel && cel.newFriend && cel.mode === 'intro') H.hide(cel.newFriend);
        if (cel && G.growScene) (cel.evolvedIds || []).forEach(G.growScene.prepare);
        if (meet) befriend(meet);
        else if (cel) celebrate(cel).then(function (told) { if (on() && cel.newFriend) H.arrive(cel.newFriend);   // nobody stays hidden, whatever happened
          if (!on() || refresh().limit || over) return; if (fresh(cel)) lead(true); else if (!told) giveTip(); });
        else if (st.limit) G.say(G.t('camp.limit'));
        else if (st.canPick) openPick();
        else if (fresh()) lead(true);
        else if (!giveTip()) G.say(G.t('camp.go'));   // one line a visit
      },
      stop: function () {
        endTip(); off = true; G.tierRevealStop();
        if (G.friendScene && G.friendScene.stop) G.friendScene.stop();
        if (G.growScene && G.growScene.stop) G.growScene.stop();
        closeOver();
      }
    };
  };
})();
