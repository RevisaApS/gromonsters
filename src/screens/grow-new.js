/* Growing up, painted (?screens=new): the small form stands on a stone in its own land, turns to light, and the big
   form stands there. About 6 seconds. It shares its helpers with friend-new.js, which loads first.
   G.growScene(root, { from, to, line, onCover, onOut }, alive) -> Promise. onCover: the scene has faded in and hides
   what is under it. onOut: just before it fades out.
   G.growScene.prepare(id) loads the pictures ahead. G.growScene.stop() ends it at once. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, H = G.friendScene.helpers;

  // feet: where a GroMonster stands on the painted stone (stage px). The painting is its own, one for
  // each land. Only the three starters grow today, so the game itself shows forest, bay and volcano.
  var LANDS = { forest: { feet: 590 }, bay: { feet: 572 }, volcano: { feet: 594 },
    snow: { feet: 594 }, cave: { feet: 564 }, sky: { feet: 598 }, swamp: { feet: 556 } };
  var CX = 640, SMALL = 400, BIG = 640, FEET = 0.826;
  var CHANGE_MS = 2200, TAP_MS = 3200, END_MS = 5600, OUT_MS = 350, PREP_MS = 1200;

  function landOf(id) { var c = G.creatures[id]; return c && LANDS[c.region] ? c.region : 'forest'; }
  function urlOf(land) { return 'assets/bg/screens/grow-' + land + '.webp'; }

  // the painting and both forms, kept so that nothing is loaded in the middle of the change
  var ready = {};
  function prepare(id) {
    if (!ready[id]) {
      var c = G.creatures[id], next = c && G.creatures[c.evolvesTo];
      ready[id] = Promise.all([urlOf(landOf(id)), c && c.img, next && next.img].filter(Boolean).map(function (u) {
        return G.loadImg(u).catch(function () { return null; });
      }));
    }
    return ready[id];
  }

  // One ribbon of light that winds up around the big form: the back half behind it, the front half before it.
  function ribbon(side) {
    var d = side === 'back'
      ? ['M 492,435 C 524,394 426,354 300,358 C 176,362 96,386 106,348', 'M 488,286 C 516,228 446,158 320,136 C 248,123 198,110 164,78']
      : ['M 130,495 C 215,532 420,510 492,435', 'M 106,348 C 148,408 395,392 488,286'];
    var id = 'gr-' + side;
    return '<svg viewBox="0 0 600 560" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="12%" y1="92%" x2="88%" y2="10%">' +
      '<stop offset="0%" stop-color="#ffcf54" stop-opacity=".1"/><stop offset="22%" stop-color="#ffe07a" stop-opacity=".85"/>' +
      '<stop offset="64%" stop-color="#fffbe6"/><stop offset="100%" stop-color="#ffd05a" stop-opacity="0"/></linearGradient></defs>' +
      d.map(function (p) {
        return [[34, 0.1, '#ffc04a'], [24, 0.14, '#ffc04a'], [16, 0.22, '#ffd060'], [10, 0.95], [3, 1, '#fffef2']].map(function (w) {
          return '<path d="' + p + '" fill="none" stroke="' + (w[2] || 'url(#' + id + ')') + '" stroke-width="' + w[0] + '" stroke-opacity="' + w[1] + '" stroke-linecap="round"/>';
        }).join('');
      }).join('') + '</svg>';
  }
  // leaves (forest) and sparks that rise with it; the style and the motion are the friend scene's .fr-mote
  function motes(layer, front, feet, land) {
    for (var i = 0; i < 7; i++) {
      var m = G.el('span', 'fr-mote is-' + (i % 2 ? 'spark' : land === 'forest' ? 'leaf' : 'star'));
      var dir = front ? 1 : -1, y = feet - (front ? 20 : 190) - i * (front ? 26 : 34), r = 235 - i * 12;
      var v = { x0: CX - dir * r, y0: y, xm: CX + dir * 20 * (i % 3), ym: y + (front ? 14 : -46), x1: CX + dir * r, y1: y - 74 };
      Object.keys(v).forEach(function (k) { m.style.setProperty('--' + k, Math.round(v[k]) + 'px'); });
      m.style.setProperty('--r0', (i * 47) % 180 - 90 + 'deg');
      m.style.setProperty('--rm', (i * 47) % 180 - 30 + 'deg');
      m.style.setProperty('--r1', (i * 47) % 180 + 40 + 'deg');
      m.style.setProperty('--sc', (1.1 + (i % 3) * 0.25).toFixed(2));
      m.style.setProperty('--del', (i * 0.09).toFixed(2) + 's');
      layer.appendChild(m);
    }
  }
  function box(cls, size, feet) {
    var b = G.el('div', cls);
    b.style.cssText = 'left:' + (CX - size / 2) + 'px;top:' + Math.round(feet - size * FEET) + 'px;width:' + size + 'px;height:' + size + 'px';
    return b;
  }

  var stopActive = null;
  function stopScene() { if (stopActive) stopActive(); }

  G.growScene = async function (root, o, alive) {
    stopScene();
    var over = false, leaving = false, timers = [], ov = null, small = null, big = null, finish;
    var ended = new Promise(function (r) { finish = r; });
    function kill(rec) { if (rec && rec.h) rec.h.destroy(); }
    function end() {
      if (over) return;
      over = true;
      timers.forEach(clearTimeout);
      kill(small); kill(big);
      if (ov) ov.remove();
      if (stopActive === end) stopActive = null;
      finish();
    }
    function at(ms, fn) {
      timers.push(setTimeout(function () {
        if (over) return;
        if (!alive()) { end(); return; }
        try { fn(); } catch (e) { console.error('growScene', e); }
      }, H.dur(ms)));
    }
    function leave() {
      if (over || leaving) return;
      leaving = true;
      if (o.onOut) { try { o.onOut(); } catch (e) { console.error('growScene onOut', e); } }
      ov.classList.add('is-out');
      timers.push(setTimeout(end, H.dur(OUT_MS)));
    }
    stopActive = end;

    try {
      var land = landOf(o.from), feet = LANDS[land].feet, still = H.isStill();
      await Promise.race([prepare(o.from), ended, new Promise(function (r) { setTimeout(r, H.dur(PREP_MS)); })]);
      if (over) return;
      if (!alive()) { end(); return; }

      ov = G.el('div', 'gr-scene' + (still ? ' is-still' : ''));
      ov.style.backgroundImage = 'url("' + urlOf(land) + '")';
      // no tap before he has seen the change; after that a tap (that also began after it) ends the scene
      var open = false, downOpen = false;
      ov.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); downOpen = open; });
      ov.addEventListener('click', function (ev) { ev.stopPropagation(); if (open && (downOpen || ev.detail === 0)) leave(); });

      var glow = G.el('div', 'gr-glow'); glow.style.top = (feet - 210) + 'px'; ov.appendChild(glow);
      var layer = {};
      ['back', 'front'].forEach(function (side) {
        var l = layer[side] = G.el('div', 'gr-layer gr-' + side);
        var rib = G.el('div', 'gr-ribbon', '<div>' + ribbon(side) + '</div>'); rib.style.top = (feet - 622) + 'px';
        l.appendChild(rib); motes(l, side === 'front', feet, land);
      });
      ov.appendChild(layer.back);
      var sh = G.el('div', 'gr-shadow'); sh.style.top = feet + 'px'; ov.appendChild(sh);

      var smallBox = box('gr-small', SMALL, feet), smallHost = G.el('div', 'gr-host'), light = G.el('div', 'gr-light');
      light.appendChild(G.picture(o.from, '', true));
      smallBox.appendChild(smallHost); smallBox.appendChild(light); ov.appendChild(smallBox);
      var bigBox = box('gr-big', BIG, feet), bigHost = G.el('div', 'gr-host');
      bigBox.appendChild(bigHost); ov.appendChild(bigBox);
      ov.appendChild(layer.front);
      // the small one's shape, once more, at the big one's feet
      var echo = G.el('div', 'gr-echo'); echo.style.top = (feet - 178) + 'px';
      echo.appendChild(G.picture(o.from, '', true)); ov.appendChild(echo);

      var line = G.el('div', 'gr-line'); line.textContent = o.line; ov.appendChild(line);
      ov.appendChild(G.el('div', 'gr-tier', G.tierMark(o.to, '', true)));
      root.appendChild(ov);

      small = H.mountCreature(smallHost, o.from, land, 'p', false, {
        // the shape of light lies exactly over the living one: the same box as its picture gets from its rig
        onRig: function (cfg) {
          var s = (cfg && cfg.size) || 0.78, off = (cfg && cfg.offset) || [0, 0.03];
          light.style.cssText = 'width:' + s * 100 + '%;height:' + s * 100 + '%;left:' + (50 - s * 50 + off[0] * 100) + '%;top:' + (50 - s * 50 + off[1] * 100) + '%';
        }
      });
      H.holdHappy(small);

      if (o.onCover) at(280, o.onCover);
      if (!still) at(200, function () { small.h.hop(); });
      at(900, function () { ov.classList.add('is-light'); });
      // the big one is made while the light covers the small one, so the change itself has nothing to wait for
      at(1500, function () { big = H.mountCreature(bigHost, o.to, land, 'p', false); });
      at(CHANGE_MS, function () {
        ov.classList.add('is-grown');
        kill(small); small = null;
        G.sfx('evolve'); G.fxCall('flash', '#fff3cf', 420); G.fxCall('confetti', 2500);
        H.holdHappy(big);
      });
      at(CHANGE_MS + 200, function () { ov.classList.add('is-named'); G.say(o.line); });
      at(TAP_MS, function () { open = true; ov.dataset.act = 'grow-skip'; });
      if (!still) at(3700, function () { big.h.hop(); });
      at(END_MS, leave);
    } catch (e) { console.error('growScene', e); end(); }
    return ended;
  };
  G.growScene.prepare = prepare;
  G.growScene.stop = stopScene;
})();
