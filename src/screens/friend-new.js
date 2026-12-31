/* The painted meeting of two GroMonsters (?screens=new):
   G.friendScene(root, { own, friend, region, tier, afterReveal, under, confetti, onOut }, alive) -> Promise
     confetti: rain it once when the two meet. onOut: called just before the scene fades, while it still covers the screen.
   G.friendScene.prepare(id, regionId) preloads the region's day painting.
   G.friendScene.stop() ends any active scene at once and frees its creatures and timers. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;

  // Per-region rock framing and creature landing spots (1280 x 800 stage px).
  // feetY: unscaled stage y of the left rock top; maps to screen y 600 at scale 1.7.
  var REGIONS = {
    bay:     { feetY: 415, ownX: 262, friendX: 588 },
    forest:  { feetY: 500, ownX: 262, friendX: 588 },
    volcano: { feetY: 490, ownX: 262, friendX: 588 },
    snow:    { feetY: 502, ownX: 262, friendX: 588 },
    cave:    { feetY: 538, ownX: 262, friendX: 588 },
    sky:     { feetY: 545, ownX: 262, friendX: 588 },
    swamp:   { feetY: 562, ownX: 262, friendX: 588 }
  };

  var CAM_SCALE = 1.7;
  var CROP_TOP = 53;
  var STAGE_H = 800;
  var HOST_SIZE = 540;
  var FEET_PX = Math.round(HOST_SIZE * 0.826); // 446 px from host top
  var OWN_FEET_Y = 604;
  var FRIEND_FEET_Y = 612;
  var SWIRL_Y = 558;
  var MAX_PREP_MS = 1200;
  var AUTO_END_MS = 4000;
  var FADE_OUT_MS = 250;

  var mqlReduce = null;
  try {
    if (window.matchMedia) mqlReduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  } catch (e) { mqlReduce = null; }

  function isStill() {
    return !!(G.isStill && G.isStill()) || !!(mqlReduce && mqlReduce.matches);
  }
  function dur(ms) { return G.fast ? ms / 12 : ms; }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  function regionOf(id, regionId) {
    if (regionId && REGIONS[regionId]) return regionId;
    var c = id && G.creatures && G.creatures[id];
    if (c && c.region && REGIONS[c.region]) return c.region;
    return 'forest';
  }

  function dayUrl(reg) { return 'assets/bg/film/' + reg + '-day.webp'; }
  function fallbackUrl(reg) {
    var r = G.regions && G.regions[reg];
    return 'assets/bg/' + ((r && r.bg) || ('arena-' + reg)) + '.webp';
  }

  // Keep loaded paintings in memory so the scene opens without a white moment.
  var prepared = {};
  function prepare(id, regionId) {
    var reg = regionOf(id, regionId);
    if (prepared[reg]) return prepared[reg];
    var primary = dayUrl(reg), fb = fallbackUrl(reg);
    var rec = { url: primary, img: null, ready: false, promise: null };
    if (G.loadImg) {
      rec.promise = G.loadImg(primary).then(function (im) {
        rec.url = primary; rec.img = im; rec.ready = true; return rec;
      }, function () {
        return G.loadImg(fb).then(function (im) {
          rec.url = fb; rec.img = im; rec.ready = true; return rec;
        }, function () {
          rec.url = fb; rec.ready = true; return rec;
        });
      });
    } else {
      rec.ready = true;
      rec.promise = Promise.resolve(rec);
    }
    prepared[reg] = rec;
    return rec;
  }

  // Painted light for this region and side, run through G.CastLook.light when 3D cast is on.
  function lightFor(reg, id, side, flip) {
    var base = G.Film && G.Film.lightFor ? G.Film.lightFor(reg, side, flip) : null;
    if (G.cast3d && G.CastLook && G.CastLook.light) {
      return G.CastLook.light(base, reg, id, side, flip, !!base);
    }
    return base || null;
  }

  function mountCreature(host, id, reg, side, flip, more) {
    var poses = G.creaturePoses ? G.creaturePoses(id) : null;
    var light = lightFor(reg, id, side, flip);
    var opts = {
      interactive: false,
      flip: flip,
      noShadow: true,
      noHappySpin: true
    };
    if (light) opts.light = light;
    if (poses) opts.poses = poses;
    Object.assign(opts, more);
    var h = G.Creature && G.Creature.mount ? G.Creature.mount(host, id, opts) : null;
    return { h: h, poses: poses };
  }

  function holdHappy(rec) {
    if (!rec || !rec.h) return;
    var st = rec.h.state ? rec.h.state() : null;
    if (rec.poses && rec.poses.happy && (!st || st.mode !== 'fallback')) rec.h.pose('happy');
    else rec.h.happy();
  }

  // Delicate tapering golden light ribbon: soft outer halo, slender gold-to-cream ribbon, thin core wisps.
  function swirlSvg(tag) {
    var g1 = 'fr-ga-' + tag, g2 = 'fr-gb-' + tag, g3 = 'fr-gc-' + tag;
    return '<svg class="fr-swirl-svg" viewBox="0 0 700 700" aria-hidden="true">' +
      '<defs>' +
        '<linearGradient id="' + g1 + '" x1="8%" y1="78%" x2="92%" y2="24%">' +
          '<stop offset="0%" stop-color="#ffd05a" stop-opacity="0"/>' +
          '<stop offset="30%" stop-color="#ffd96e" stop-opacity=".24"/>' +
          '<stop offset="68%" stop-color="#fff4c4" stop-opacity=".30"/>' +
          '<stop offset="100%" stop-color="#fffbe6" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + g2 + '" x1="12%" y1="82%" x2="90%" y2="20%">' +
          '<stop offset="0%" stop-color="#ffcf54" stop-opacity="0"/>' +
          '<stop offset="28%" stop-color="#ffde78" stop-opacity=".62"/>' +
          '<stop offset="62%" stop-color="#fff9df" stop-opacity=".90"/>' +
          '<stop offset="86%" stop-color="#ffe28a" stop-opacity=".48"/>' +
          '<stop offset="100%" stop-color="#ffd05a" stop-opacity="0"/>' +
        '</linearGradient>' +
        '<linearGradient id="' + g3 + '" x1="18%" y1="18%" x2="86%" y2="80%">' +
          '<stop offset="0%" stop-color="#ffe07d" stop-opacity="0"/>' +
          '<stop offset="48%" stop-color="#fff9db" stop-opacity=".62"/>' +
          '<stop offset="100%" stop-color="#ffd25c" stop-opacity="0"/>' +
        '</linearGradient>' +
      '</defs>' +
      '<path d="M 108,506 A 292,292 0 1,1 592,502 A 280,280 0 1,0 108,506 Z" fill="url(#' + g1 + ')"/>' +
      '<path d="M 100,492 A 289,289 0 1,1 588,488 A 284,284 0 1,0 100,492 Z" fill="url(#' + g2 + ')"/>' +
      '<path d="M 152,148 A 276,276 0 0,1 604,442" fill="none" stroke="url(#' + g3 + ')" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M 122,516 A 278,278 0 0,0 576,518" fill="none" stroke="url(#' + g3 + ')" stroke-width="3.2" stroke-linecap="round"/>' +
    '</svg>';
  }

  // Build 14 small leaves and sparks orbiting 120 deg (a third of a turn) around the pair.
  function addMotes(backEl, frontEl, cx, cy) {
    var specs = [
      // 7 behind the two (sweeping across the upper/back arc)
      { back: true,  kind: 'leaf',  a: 150, rx: 324, ry: 112, dy: -22, sc: 1.0,  op: .85, del: 0 },
      { back: true,  kind: 'spark', a: 164, rx: 288, ry: 96,  dy: -38, sc: .95,  op: .92, del: .08 },
      { back: true,  kind: 'star',  a: 178, rx: 336, ry: 118, dy: -14, sc: .85,  op: .88, del: .14 },
      { back: true,  kind: 'leaf',  a: 192, rx: 304, ry: 102, dy: -46, sc: 1.1,  op: .82, del: .04 },
      { back: true,  kind: 'spark', a: 206, rx: 276, ry: 92,  dy: -28, sc: 1.0,  op: .9,  del: .18 },
      { back: true,  kind: 'leaf',  a: 220, rx: 330, ry: 110, dy: -16, sc: .9,   op: .84, del: .1 },
      { back: true,  kind: 'star',  a: 234, rx: 294, ry: 98,  dy: -34, sc: .8,   op: .86, del: .22 },
      // 7 in front, sweeping low across their feet
      { back: false, kind: 'spark', a: -20, rx: 320, ry: 106, dy: 4,   sc: 1.05, op: .94, del: .02 },
      { back: false, kind: 'leaf',  a: -6,  rx: 296, ry: 98,  dy: 12,  sc: 1.1,  op: .88, del: .12 },
      { back: false, kind: 'star',  a: 8,   rx: 338, ry: 114, dy: -4,  sc: .9,   op: .92, del: .06 },
      { back: false, kind: 'spark', a: 22,  rx: 286, ry: 94,  dy: 16,  sc: 1.15, op: .95, del: .16 },
      { back: false, kind: 'leaf',  a: 36,  rx: 316, ry: 108, dy: 6,   sc: .95,  op: .86, del: .04 },
      { back: false, kind: 'star',  a: 50,  rx: 292, ry: 96,  dy: 14,  sc: .85,  op: .9,  del: .2 },
      { back: false, kind: 'leaf',  a: 64,  rx: 332, ry: 110, dy: -6,  sc: 1.0,  op: .84, del: .1 }
    ];
    var RAD = Math.PI / 180;
    specs.forEach(function (s, i) {
      var a0 = s.a * RAD, am = (s.a + 60) * RAD, a1 = (s.a + 120) * RAD;
      var el = G.el('span', 'fr-mote is-' + s.kind);
      el.style.setProperty('--x0', (cx + Math.cos(a0) * s.rx).toFixed(1) + 'px');
      el.style.setProperty('--y0', (cy + s.dy + Math.sin(a0) * s.ry).toFixed(1) + 'px');
      el.style.setProperty('--xm', (cx + Math.cos(am) * s.rx).toFixed(1) + 'px');
      el.style.setProperty('--ym', (cy + s.dy + Math.sin(am) * s.ry).toFixed(1) + 'px');
      el.style.setProperty('--x1', (cx + Math.cos(a1) * s.rx).toFixed(1) + 'px');
      el.style.setProperty('--y1', (cy + s.dy + Math.sin(a1) * s.ry).toFixed(1) + 'px');
      var r0 = (i * 29) % 180 - 90;
      el.style.setProperty('--r0', r0 + 'deg');
      el.style.setProperty('--rm', (r0 + 55) + 'deg');
      el.style.setProperty('--r1', (r0 + 115) + 'deg');
      el.style.setProperty('--sc', String(s.sc));
      el.style.setProperty('--op', String(s.op));
      el.style.setProperty('--del', s.del.toFixed(2) + 's');
      el.style.setProperty('--dur', (2.35 + (i % 3) * 0.18).toFixed(2) + 's');
      (s.back ? backEl : frontEl).appendChild(el);
    });
  }

  function makeCreatureWrap(cls, cx, feetY) {
    var wrap = G.el('div', 'fr-mon ' + cls);
    wrap.style.left = (cx - HOST_SIZE / 2) + 'px';
    wrap.style.top = (feetY - FEET_PX) + 'px';
    var step = G.el('div', 'fr-step');
    step.appendChild(G.el('div', 'fr-shadow'));
    var lean = G.el('div', 'fr-lean');
    var sway = G.el('div', 'fr-sway');
    var host = G.el('div', 'fr-host');
    sway.appendChild(host);
    lean.appendChild(sway);
    step.appendChild(lean);
    wrap.appendChild(step);
    return { wrap: wrap, host: host };
  }

  var stopActive = null;
  function stopScene() { if (stopActive) stopActive(); }

  G.friendScene = async function (root, o, alive) {
    stopScene();
    o = o || {};
    var checkAlive = typeof alive === 'function' ? alive : function () { return true; };
    var friendId = o.friend || 'elko';
    var ownId = o.own || (G.partnerId && G.partnerId()) || 'mosli';
    var reg = regionOf(friendId, o.region);
    var cfg = REGIONS[reg] || REGIONS.forest;
    var friendC = (G.creatures && G.creatures[friendId]) || { id: friendId, name: friendId };
    var tier = G.tierOf ? G.tierOf(friendId) : 1;
    var tierCls = G.tierClass ? G.tierClass(friendId) : ('tier-' + tier);
    var highTier = tier >= 3;
    var afterReveal = !!o.afterReveal;
    var under = o.under && typeof o.under.then === 'function' ? o.under : null;
    var underDone = false;
    if (under) under.then(function () { underDone = true; }, function () { underDone = true; });
    var t0 = G.nowMs();

    var stopped = false, dismissed = false, armed = false, downArmed = false;
    var timers = [], wake = null, waitTimer = 0, prepTimer = 0, aliveTimer = 0;
    var ov = null, ownRec = null, friendRec = null;

    function clearTimers() {
      timers.forEach(clearTimeout);
      timers.length = 0;
      if (waitTimer) { clearTimeout(waitTimer); waitTimer = 0; }
      if (prepTimer) { clearTimeout(prepTimer); prepTimer = 0; }
      if (aliveTimer) { clearInterval(aliveTimer); aliveTimer = 0; }
    }
    function wakeNow() {
      if (waitTimer) { clearTimeout(waitTimer); waitTimer = 0; }
      if (wake) { var fn = wake; wake = null; fn(); }
    }
    function at(ms, fn) {
      if (stopped || dismissed) return;
      var id = setTimeout(function () {
        var idx = timers.indexOf(id);
        if (idx >= 0) timers.splice(idx, 1);
        if (!stopped && !dismissed && checkAlive()) fn();
      }, dur(ms));
      timers.push(id);
    }
    function waitMs(ms) {
      if (stopped) return Promise.resolve();
      return new Promise(function (resolve) {
        wake = resolve;
        waitTimer = setTimeout(function () {
          waitTimer = 0;
          wake = null;
          resolve();
        }, dur(ms));
      });
    }
    function clean() {
      clearTimers();
      try { if (ownRec && ownRec.h) ownRec.h.destroy(); } catch (e) { /* already gone */ }
      try { if (friendRec && friendRec.h) friendRec.h.destroy(); } catch (e) { /* already gone */ }
      ownRec = null;
      friendRec = null;
      if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
      ov = null;
    }
    function stop() {
      if (stopped) return;
      stopped = true;
      wakeNow();
      clean();
    }
    function dismiss() {
      if (stopped || dismissed) return;
      dismissed = true;
      timers.forEach(clearTimeout);
      timers.length = 0;
      wakeNow();
    }
    function gone() { return stopped || !checkAlive(); }

    stopActive = stop;

    try {
      if (gone()) return;

      // Watch alive() so an external battle destroy() ends the scene promptly.
      aliveTimer = setInterval(function () {
        if (!checkAlive()) stop();
      }, 100);

      // Wait at most 1200 ms for the preloaded painting so there is no white moment.
      var prep = prepare(friendId, reg);
      if (!prep.ready && prep.promise && !underDone) {
        await new Promise(function (resolve) {
          var done = false;
          function fin() {
            if (done) return;
            done = true;
            if (prepTimer) { clearTimeout(prepTimer); prepTimer = 0; }
            if (wake === fin) wake = null;
            resolve();
          }
          wake = fin;
          prepTimer = setTimeout(fin, dur(MAX_PREP_MS));
          prep.promise.then(fin, fin);
          if (under) under.then(fin, fin);
        });
      }
      if (gone()) return;

      var still = isStill();
      var midX = Math.round((cfg.ownX + cfg.friendX) / 2);
      var waitingUnder = !!(under && !underDone);

      // Build the overlay. Clicks and pointerdowns stay inside so nothing reaches the screen below.
      ov = G.el('div', 'fr-scene ' + tierCls + (still ? ' is-still' : '') + (waitingUnder ? ' is-under' : ''));
      if (!waitingUnder) ov.dataset.act = 'friend-skip';
      ov.addEventListener('pointerdown', function (ev) {
        ev.stopPropagation();
        downArmed = armed;
      });
      ov.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (armed && (downArmed || ev.detail === 0)) dismiss();
      });

      var world = G.el('div', 'fr-world');

      // Camera: scale 1.7 from top-left, place (0, feetY - 353) at screen top-left, clamped to picture bounds.
      var camY = clamp(cfg.feetY - 353, -CROP_TOP, STAGE_H * (1 - 1 / CAM_SCALE));
      var ty = -(camY * CAM_SCALE);
      var cam = G.el('div', 'fr-cam');
      cam.style.transform = 'translate3d(0,' + ty.toFixed(1) + 'px,0) scale(' + CAM_SCALE + ')';
      var pic = document.createElement('img');
      pic.className = 'fr-pic';
      pic.alt = '';
      pic.draggable = false;
      pic.src = prep.url || dayUrl(reg);
      pic.onerror = function () {
        var fb = fallbackUrl(reg);
        if (pic.src.indexOf(fb) < 0) pic.src = fb;
      };
      cam.appendChild(pic);
      world.appendChild(cam);

      // Soft static tier glow behind the new friend (stronger with turning rays for epic and legendary)
      var glow = G.el('div', 'fr-glow' + (highTier ? ' is-high' : ''));
      glow.style.left = (cfg.friendX - 10) + 'px';
      glow.style.top = (FRIEND_FEET_Y - 175) + 'px';
      if (highTier && G.tierRays) glow.appendChild(G.tierRays('fr-tier-rays'));
      world.appendChild(glow);

      // Golden swirl back layer (behind creatures) + back sparks/leaves
      var swBack = G.el('div', 'fr-swirl-clip fr-swirl-back');
      swBack.style.left = (midX - 400) + 'px';
      swBack.style.top = (SWIRL_Y - 180) + 'px';
      swBack.innerHTML = '<div class="fr-swirl-tilt"><div class="fr-swirl-spin">' + swirlSvg('b') + '</div></div>';
      world.appendChild(swBack);

      var spBack = G.el('div', 'fr-sparks fr-sparks-back');
      world.appendChild(spBack);

      // The two GroMonsters facing each other (own on left unflipped, friend on right flipped)
      var ownEl = makeCreatureWrap('fr-own', cfg.ownX, OWN_FEET_Y);
      var friendEl = makeCreatureWrap('fr-friend' + (still ? '' : ' is-wait'), cfg.friendX, FRIEND_FEET_Y);
      world.appendChild(ownEl.wrap);
      world.appendChild(friendEl.wrap);

      // Golden swirl front layer (low across their feet) + front sparks/leaves
      var swFront = G.el('div', 'fr-swirl-clip fr-swirl-front');
      swFront.style.left = (midX - 400) + 'px';
      swFront.style.top = SWIRL_Y + 'px';
      swFront.innerHTML = '<div class="fr-swirl-tilt"><div class="fr-swirl-spin">' + swirlSvg('f') + '</div></div>';
      world.appendChild(swFront);

      var spFront = G.el('div', 'fr-sparks fr-sparks-front');
      world.appendChild(spFront);
      addMotes(spBack, spFront, midX, SWIRL_Y - 12);

      ov.appendChild(world);

      // Right-side header (large tier sign alone after a reveal; name and tier sign otherwise) and one button
      var ui = G.el('div', 'fr-ui');
      var head = G.el('div', 'fr-head' + (afterReveal ? ' is-sign-only' : ''));
      if (!afterReveal) head.appendChild(G.el('div', 'fr-name title', friendC.name));
      if (G.tierMark && !o.hold) {   // the very first friend: only its name
        head.appendChild(G.el('div', 'fr-tier', G.tierMark(friendId, '', !afterReveal)));
      }
      ui.appendChild(head);

      var btnWrap = G.el('div', 'fr-btn-wrap');
      var btn = G.el('button', 'btn btn-gold fr-done is-check', G.icon('check'));
      btn.setAttribute('aria-label', G.t('b.next'));
      btn.type = 'button';
      btn.dataset.act = 'friend-done';
      G.tap(btn, function (ev) { ev.stopPropagation(); dismiss(); });
      btnWrap.appendChild(btn);
      ui.appendChild(btnWrap);
      ov.appendChild(ui);

      root.appendChild(ov);

      // Mount both creatures with battle-identical facing and painted/3D light.
      ownRec = mountCreature(ownEl.host, ownId, reg, 'p', false);
      friendRec = mountCreature(friendEl.host, friendId, reg, 'w', true);

      if (still) {
        holdHappy(ownRec);
        holdHappy(friendRec);
        ov.classList.add('is-together', 'is-swirl', 'is-glow');
      }

      if (waitingUnder) {
        // Flip visible behind the opaque reveal once its 300 ms fade-in ends, so the reveal fades out onto this painting.
        var showTimer = 0;
        var rem = dur(320) - (G.nowMs() - t0);
        if (rem > 0) {
          showTimer = setTimeout(function () {
            showTimer = 0;
            if (ov && !stopped) ov.classList.add('is-under-ready');
          }, rem);
          timers.push(showTimer);
        } else {
          ov.classList.add('is-under-ready');
        }
        await new Promise(function (resolve) {
          function fin() {
            if (wake === fin) wake = null;
            resolve();
          }
          wake = fin;
          under.then(fin, fin);
        });
        if (showTimer) { clearTimeout(showTimer); showTimer = 0; }
        if (gone()) return;
        ov.classList.add('is-no-in');
        ov.classList.remove('is-under', 'is-under-ready');
        ov.dataset.act = 'friend-skip';
      }
      // A tap ends the scene only from the moment the button is there: by then he has seen the two meet, the name and the
      // tier sign, and a quick second tap from the battle or the reveal does nothing.
      at(still ? 400 : 1500, function () { armed = true; });

      function touchMoment() {
        holdHappy(ownRec);
        holdHappy(friendRec);
        ov.classList.add('is-together', 'is-swirl');
        G.sfx('win');
        G.fxCall('burst', midX, 360, { kind: 'heart', count: 14, color: '#ff6b9d', tight: true });
        G.fxCall('burst', midX, 360, { kind: 'star', count: 10, color: '#ffd34d', tight: true });
        if (o.confetti) G.fxCall('confetti', 2600);
      }

      if (still) {
        // Reduced motion: stand together with happy faces, static swirl and glow, no camera move or sway.
        at(120, function () {
          G.sfx('win');
          G.fxCall('burst', midX, 360, { kind: 'heart', count: 10, color: '#ff6b9d', tight: true });
          G.fxCall('burst', midX, 360, { kind: 'star', count: 8, color: '#ffd34d', tight: true });
          if (o.confetti) G.fxCall('confetti', 2600);
        });
        at(250, function () {
          ov.classList.add('is-named');
          if (!afterReveal && o.tier && G.tierBurst) G.tierBurst(friendId, 985, 340);
        });
        at(400, function () { ov.classList.add('is-btn'); });
      } else {
        // 150 ms: friend hops in (step 1), own does a small welcoming hop, and tier glow blooms behind the friend.
        at(150, function () {
          ov.classList.add('is-glow');
          friendEl.wrap.classList.remove('is-wait');
          friendEl.wrap.classList.add('is-hop1');
          if (ownRec && ownRec.h) ownRec.h.hop();
          if (friendRec && friendRec.h) friendRec.h.hop();
        });
        // 630 ms: friend hops into place beside own (step 2).
        at(630, function () {
          friendEl.wrap.classList.remove('is-hop1');
          friendEl.wrap.classList.add('is-hop2');
          if (friendRec && friendRec.h) friendRec.h.hop();
        });
        // 1150 ms: lean heads together with happy faces, golden swirl, hearts and sparks.
        at(1150, touchMoment);
        // 1350 ms: tier sign (and name when no reveal preceded) lands on the right.
        at(1350, function () {
          ov.classList.add('is-named');
          if (!afterReveal && o.tier && G.tierBurst) G.tierBurst(friendId, 985, 340);
        });
        // 1500 ms: big gold button lands under it.
        at(1500, function () { ov.classList.add('is-btn'); });
      }

      // End automatically 4.0 s after opening, or at once on any tap.
      await waitMs(o.hold ? dur(o.hold) : AUTO_END_MS);   // hold: longer, for the first friend of all
      if (gone()) return;

      // Clear choreography timers and fade out in 250 ms.
      timers.forEach(clearTimeout);
      timers.length = 0;
      if (o.onOut) { try { o.onOut(); } catch (e) { console.error('friendScene onOut', e); } }
      ov.classList.add('is-out');
      await waitMs(FADE_OUT_MS);
    } catch (e) {
      console.error('friendScene', e);
    } finally {
      clean();
      if (stopActive === stop) stopActive = null;
    }
  };

  G.friendScene.prepare = prepare;
  G.friendScene.stop = stopScene;
  G.friendScene.helpers = { dur: dur, isStill: isStill, mountCreature: mountCreature, holdHappy: holdHappy }; // for grow-new.js
})();
