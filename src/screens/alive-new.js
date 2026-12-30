/* Life on the map and in the camp (?screens=new; Steve, 2026-12-27: "feel more alive", then the bolder round).
   G.alive.map(root, before): the painting moves a little, nothing else (Steve, 2026-12-28: no GroMonster walks on the
   map, and the wild ones stay in their frames, css/screens-new.css).   G.alive.camp(root, visit) -> { stop() }
   Everything that moves is a small sprite with transform or opacity, or a GroMonster that is there anyway (at most three
   living ones in the camp). Only the open places move; the closed ones stay calm. The styles are in
   css/alive-new.css. With calm motion (html.still) nothing here moves. No words, no spoken lines, a sound only on a tap,
   and no movement ever blocks a tap. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  function still() { return document.documentElement.classList.contains('still'); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  // a sprite: x, y = its middle on the stage
  function dot(host, cls, x, y, w, h, vars) {
    var e = G.el('i', cls); e.style.cssText = 'left:' + (x - w / 2) + 'px;top:' + (y - h / 2) + 'px;width:' + w + 'px;height:' + h + 'px;' + (vars || '');
    host.appendChild(e); return e;
  }
  function late(k, s) { return 'animation-delay:' + (-k * s).toFixed(2) + 's;'; }
  function glows(host, list) {
    list.forEach(function (g, k) { dot(host, 'al-glow ' + (g[4] || ''), g[0], g[1], g[2], g[2], '--c:' + g[3] + ';' + late(k, 0.83)); });
  }
  // a movement on the graphics card (transform and opacity only); an old browser simply stays still
  function move(e, frames, o) { try { return e.animate(frames, o); } catch (err) { return null; } }
  function end(a) { if (a) try { a.cancel(); } catch (e) { /* already over */ } }
  // the eyes follow the finger: every living one looks that way. Not with calm motion
  function watch(root, list) {
    if (still()) return;
    var last = 0;
    function on(ev) {
      var t = G.nowMs(); if (t - last < 90) return; last = t;
      list().forEach(function (h) {
        var l = h && h.living && h.living(); if (!l || !l.lookAt || l.state().sleeping) return;
        var r = h.el.getBoundingClientRect(), x = r.width ? (ev.clientX - r.left) / r.width : 0.5;
        if (r.width) l.lookAt([h.al_flip ? 1 - x : x, (ev.clientY - r.top) / r.height]);
      });
    }
    root.addEventListener('pointermove', on); root.addEventListener('pointerdown', on);
  }
  // one small thing at a time, at uneven times; nothing while the page is hidden
  function beat(least, most, fn) {
    var id = 0, off = false;
    (function next() { id = setTimeout(function () { if (off) return; if (!document.hidden) fn(); next(); }, rnd(least, most)); })();
    return function () { off = true; clearTimeout(id); };
  }
  // the time of day by the tablet's clock. On a try page or in a test &time=morning, day or evening sets it
  var ASKED = (function () {
    var t = new URLSearchParams(location.search).get('time');
    return (G.trying || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) && /^(morning|day|evening)$/.test(t || '') ? t : null;
  })();
  function hourName() { if (ASKED) return ASKED; var h = new Date().getHours(); return h >= 5 && h < 9 ? 'morning' : h >= 9 && h < 17 ? 'day' : 'evening'; }
  G.campHour = hourName;   // for src/ahead.js

  // ---------- the map ----------
  // pieces of the painting that sway or float: name, middle and half size in picture pixels (1920 wide)
  var PIECE = {
    'crown-home': [1130, 845, 215, 135], 'crown-left': [1430, 745, 185, 120], 'crown-right': [1755, 690, 200, 140], palm: [46, 668, 46, 60],
    'isle-small': [1074, 96, 72, 62], 'isle-mid': [1006, 268, 72, 48], 'isle-gate': [1296, 140, 180, 140]
  };
  function piece(al, name, cls, k) {
    var p = PIECE[name]; dot(al, 'al-piece ' + cls, p[0] / 1.5, p[1] / 1.5, p[2] / 0.75, p[3] / 0.75, 'background-image:url(assets/bg/screens/alive/' + name + '.webp);' + late(k, 1.3));
  }
  // something small that runs down a line of points, again and again
  function run(e, pts, ms, delay, size) {
    var sum = [0], k; for (k = 1; k < pts.length; k++) sum[k] = sum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    var all = sum[sum.length - 1];
    return move(e, pts.map(function (p, i) {
      return { offset: sum[i] / all, opacity: i === 0 || i === pts.length - 1 ? 0 : 1, transform: 'translate(' + (p[0] - pts[0][0]) + 'px,' + (p[1] - pts[0][1]) + 'px) scale(' + (size[0] + (size[1] - size[0]) * sum[i] / all).toFixed(2) + ')' };
    }), { duration: ms, delay: delay, iterations: Infinity });
  }
  // one clear thing for each open place
  var PLACE = {
    bay: function (al) {
      // a wave that comes in and breaks on the beach, and glitter behind it
      [0, 1, 2].forEach(function (k) { dot(al, 'al-surf', 227, 733, 267, 133, late(k, 1.9)); });
      dot(al, 'al-glitter', 165, 712, 220, 110); dot(al, 'al-glitter g1', 182, 726, 220, 110);
      piece(al, 'palm', 'is-sway', 0);
    },
    forest: function (al) {
      [[1010, 575, 74, 300, 15], [1105, 560, 104, 330, 11], [1196, 580, 64, 290, 7]].forEach(function (b, k) { dot(al, 'al-beam', b[0], b[1], b[2], b[3], '--r:' + b[4] + 'deg;' + late(k, 1.9)); });
      piece(al, 'crown-left', 'is-sway', 1); piece(al, 'crown-right', 'is-sway', 2);
      [[930, 500], [1010, 470], [1130, 455], [1220, 480], [1070, 500]].forEach(function (p, k) { dot(al, 'al-fall f' + k % 2, p[0], p[1], 20, 13, late(k, 1.45)); });
    },
    volcano: function (al) {
      glows(al, [[1112, 132, 170, '255,170,60', ''], [1010, 262, 90, '255,120,40', '']]);
      var A = [[1093, 140], [1082, 165], [1056, 192], [1034, 222], [1018, 246], [1000, 264]], B = [[1127, 143], [1130, 172], [1133, 200], [1146, 230], [1154, 258]], C = [[1103, 272], [1108, 290], [1127, 304], [1104, 316], [1078, 331]];
      // the painted streams light up from the top down: five soft slices that take turns, no clip
      for (var n = 0; n < 5; n++) dot(al, 'al-band', 1080, 129, 254, 233, 'background-position:' + -254 * n + 'px 0;animation-delay:' + (n * 0.42 - 6) + 's');
      [[A, 0], [B, 1.3], [C, 2.2]].forEach(function (s) { run(dot(al, 'al-lava', s[0][0][0], s[0][0][1], 34, 34), s[0], 3200, -s[1] * 1000, [0.6, 1.2]); });
      [0, 1].forEach(function (k) { dot(al, 'al-smoke', 1118, 92, 84, 84, late(k, 3.9)); });
      // sparks thrown out of the top: up in a curve and down again
      [[-74, -70, 26], [-38, -96, 10], [30, -88, 12], [66, -62, 34], [-10, -110, 20]].forEach(function (s, k) {
        var e = dot(al, 'al-spark', 1113, 126, 11, 11);
        move(e, [{ opacity: 0, transform: 'translate(0,0) scale(.6)', offset: 0, easing: 'cubic-bezier(.2,.6,.5,1)' }, { opacity: 1, transform: 'translate(' + s[0] * 0.2 + 'px,' + s[1] * 0.5 + 'px) scale(1.2)', offset: 0.1 },
          { opacity: 1, transform: 'translate(' + s[0] * 0.7 + 'px,' + s[1] + 'px) scale(1)', offset: 0.38, easing: 'cubic-bezier(.5,0,.8,.4)' }, { opacity: 0, transform: 'translate(' + s[0] + 'px,' + s[2] + 'px) scale(.5)', offset: 0.75 }, { opacity: 0, transform: 'translate(' + s[0] + 'px,' + s[2] + 'px) scale(.5)', offset: 1 }],
          { duration: 2300 + k * 170, delay: -k * 730, iterations: Infinity });
      });
    },
    snow: function (al) { for (var k = 0; k < 14; k++) dot(al, 'al-flake f' + k % 3, 490 + (k * 137) % 440, 240 + (k * 53) % 80, 12 + (k % 3) * 5, 12 + (k % 3) * 5, late(k, 0.61)); },
    swamp: function (al) {
      glows(al, [[288, 373, 170, '120,255,238', 'is-slow'], [251, 417, 90, '120,255,238', 'is-slow'], [311, 421, 90, '120,255,238', 'is-slow']]);
      [[372, 455, 96], [440, 522, 80], [330, 478, 64]].forEach(function (r, k) { dot(al, 'al-ring', r[0], r[1], r[2], r[2] * 0.36, late(k, 1.4)); });
    },
    cave: function (al) {
      glows(al, [[267, 207, 130, '214,150,255', 'is-slow'], [176, 220, 90, '214,150,255', 'is-slow']]);
      [[266, 196], [176, 206], [190, 146], [240, 146], [116, 236], [288, 214]].forEach(function (p, k) { dot(al, 'al-star', p[0], p[1], 30, 30, late(k, 0.7)); });
    },
    sky: function (al) { piece(al, 'isle-small', 'is-float', 0); piece(al, 'isle-mid', 'is-float', 1); piece(al, 'isle-gate', 'is-float', 2); }
  };
  function mapLife(root, before) {
    var calm = still(), al = G.el('div', 'al al-map'); al.setAttribute('aria-hidden', 'true');
    root.insertBefore(al, before);
    glows(al, [[751, 744, 84, '255,150,60', 'is-fire']]);   // the camp's fire
    if (!calm) {
      piece(al, 'crown-home', 'is-sway', 0);
      Object.keys(PLACE).forEach(function (rid) { if (G.unlocked(rid)) PLACE[rid](al); });
      var cl = G.el('div', 'al-cloud'); cl.appendChild(G.el('i', 'sh')); cl.appendChild(G.el('i', 'cl')); al.appendChild(cl);
      [0, 1].forEach(function (k) { al.appendChild(G.el('div', 'al-bird b' + k, '<svg viewBox="0 0 48 20" aria-hidden="true"><path d="M2 6 Q14 0 24 12 Q34 0 46 6 Q34 6 24 17 Q14 6 2 6z" fill="#3b2b4d"/></svg>')); });
    }
  }

  // ---------- the camp ----------
  // Three paintings of the same rooms: morning, day and evening. The one of the hour shows at once; when the hour
  // changes, the next one fades in over it.
  var ROOM = [[-96, 84], [-46, 44], [-50, 48]];   // how far each one may walk from the middle of its room
  var LAMP = '255,206,104';
  function campLife(root, visit) {
    var calm = still(), al = G.el('div', 'al al-camp'), bg = root.querySelector('.bg-camp-new'), hour = null; al.setAttribute('aria-hidden', 'true');
    root.insertBefore(al, visit.padLayer);
    function light(name, soft) {
      if (name === hour) return;
      hour = name; root.dataset.hour = name;
      if (G.Ambience) G.Ambience.set('camp', { light: name });   // the birds and the fire of this hour (off unless a grown-up turns it on)
      if (!bg) return;
      if (!soft) { if (name !== 'day') bg.style.backgroundImage = 'url(assets/bg/screens/camp-' + name + '.webp)'; return; }
      var src = 'assets/bg/screens/camp' + (name === 'day' ? '' : '-' + name) + '.webp';
      G.loadImg(src).then(function () {
        if (off) return;
        var n = G.el('div', 'bg bg-camp-new al-hour-in'); n.style.backgroundImage = 'url(' + src + ')'; bg.parentNode.insertBefore(n, bg.nextSibling);
        void n.offsetWidth; n.classList.add('is-in');
        later(function () { bg.style.backgroundImage = 'url(' + src + ')'; n.remove(); }, 4200);
      }).catch(function () { /* the old light stays */ });
    }
    var off = false, timers = new Set(), keep = 0;
    function later(f, ms) { var t = setTimeout(function () { timers.delete(t); f(); }, ms); timers.add(t); }
    light(hourName(), false);
    keep = setInterval(function () { if (!document.hidden) light(hourName(), !calm); }, 20000);
    // the lanterns (out in the morning) and the stove
    glows(al, [[620, 57, 150, LAMP, 'is-fire is-lamp'], [404, 203, 210, LAMP, 'is-fire is-lamp'], [943, 247, 210, LAMP, 'is-fire is-lamp'],
      [588, 495, 140, LAMP, 'is-fire is-lamp'], [771, 512, 230, LAMP, 'is-fire is-lamp'], [768, 326, 270, '255,140,50', 'is-fire']]);
    dot(al, 'al-glitter g2', 283, 372, 60, 60);
    dot(al, 'al-north is-night', 640, 200, 1280, 400, '--n:' + Math.min(1, 0.8 + 0.05 * (visit.sky | 0)));
    [[738, 38], [752, 66], [728, 74]].forEach(function (p, k) { dot(al, 'al-star is-night', p[0], p[1], 16, 16, late(k, 1.1)); });
    if (!calm) {
      [[60, 0, 9], [186, -5, 11], [1118, -3, 10], [1226, -7, 9]].forEach(function (f) { var e = G.el('i', 'al-leaf'); e.style.cssText = 'left:' + f[0] + 'px;animation-delay:' + f[1] + 's;animation-duration:' + f[2] + 's'; al.appendChild(e); });
      dot(al, 'al-mist', 70, 520, 420, 150); dot(al, 'al-mist m1', 1200, 470, 440, 160);
    }

    function pads() { return (visit.pads || []).filter(function (p) { return p && p.h && p.id; }); }
    watch(root, function () { return pads().map(function (p) { return p.h; }); });
    function quiet() { return visit.overlay || visit.resting || visit.treeBusy || root.classList.contains('celebrating') || G.limitReached(); }
    // the empty room invites: a firefly dances round the plus
    function invite() {
      (visit.pads || []).forEach(function (p) {
        if (calm || !p || p.id || p.slot.querySelector('.al-dance')) return;
        var d = G.el('span', 'al-dance', '<i class="d1"><b></b></i><i class="d2"><b></b></i>'); d.setAttribute('aria-hidden', 'true'); p.slot.insertBefore(d, p.slot.firstChild);
      });
    }
    invite();
    function hostOf(p) { return p.slot.querySelector('.pad-host'); }
    function act(p, cls, ms) { var h = hostOf(p); if (!h) return; h.classList.add(cls); later(function () { h.classList.remove(cls); }, ms); }
    function set(p, k, v) { p.slot.style.setProperty(k, v); }
    // a flat picture never turns edge-on: he ducks, and faces the other way when he is lowest
    function face(p, left) {
      if (!!p.h.al_flip === !!left || p.al_near) return;
      p.h.al_flip = left; set(p, '--al-f', left ? -1 : 1);
      var f = left ? -1 : 1, h = hostOf(p);
      if (h && !calm) move(h, [{ scale: -f + ' 1' }, { scale: -f * 1.07 + ' .84', offset: 0.5 }, { scale: f * 1.07 + ' .84', offset: 0.5 }, { scale: f + ' 1' }], { duration: 220, easing: 'ease-in-out' });
    }
    // a walk in the room: he turns that way and takes real steps
    function walkTo(p, x) {
      var r = ROOM[visit.pads.indexOf(p)] || [-20, 20], from = p.al_x || 0; x = Math.max(r[0], Math.min(r[1], x));
      var d = Math.abs(x - from); if (d < 12) return 0;
      var ms = Math.max(600, d * 13), n = Math.max(2, Math.round(ms / 300)); ms = n * 300;
      p.al_x = x; face(p, x < from); set(p, '--al-t', ms + 'ms'); set(p, '--al-x', Math.round(x) + 'px'); act(p, 'al-walk', ms);
      later(function () { if (p.h && !asleep(p)) face(p, false); }, ms + 700);
      return ms;
    }
    function asleep(p) { return !!p.al_sleep; }
    function sleep(p, ms) {
      if (asleep(p) || !p.h) return;
      p.al_sleep = true; p.h.sleep(); hostOf(p) && hostOf(p).classList.add('al-sleep');
      later(function up() { if (visit.resting || G.limitReached()) later(up, 5000); else wake(p, true); }, ms);
    }
    function wake(p, jump) {
      if (!asleep(p)) return;
      p.al_sleep = false; var h = hostOf(p); if (h) h.classList.remove('al-sleep');
      if (p.h) { p.h.wake(); if (jump && !quiet()) later(function () { if (p.h && !quiet()) p.h.hop(); }, 500); }
    }
    // the fighter comes forward to the child, is happy, and goes back
    function forward(p) {
      face(p, false); void p.slot.offsetWidth; p.al_near = true; set(p, '--al-t', '900ms'); set(p, '--al-x', '0px'); set(p, '--al-y', '26px'); set(p, '--al-s', '1.2'); set(p, '--al-ts', '900ms'); p.al_x = 0; act(p, 'al-walk', 900);
      var l = p.h.living(); if (l && l.lookAt) l.lookAt([0.5, 0.5]);
      later(function () { if (p.h && !quiet()) p.h.happy(); }, 1000);
      later(function () { set(p, '--al-y', '0px'); set(p, '--al-s', '1'); act(p, 'al-walk', 900); }, 3300);
      later(function () { set(p, '--al-ts', '0s'); p.al_near = false; }, 4300);
    }
    // two of them see each other: both walk to the side that is nearest, one waves, the other waves back
    function greet(p, q) {
      var dir = q.slot.offsetLeft > p.slot.offsetLeft ? 1 : -1;
      walkTo(p, dir * 90); walkTo(q, -dir * 90);
      later(function () { if (!p.h || !q.h || quiet()) return; face(p, dir < 0); face(q, dir > 0); act(p, 'al-wave-hi', 1300); heart(p); }, 1400);
      later(function () { if (!q.h || quiet()) return; act(q, 'al-wave-hi', 1300); heart(q); }, 2300);
      later(function () { if (p.h && !quiet()) p.h.hop(); if (q.h && !quiet()) q.h.hop(); }, 3700);
      later(function () { if (p.h) face(p, false); if (q.h) face(q, false); }, 4700);
    }
    function heart(p) { var e = G.el('i', 'al-heart', G.HEART || ''); p.slot.appendChild(e); later(function () { e.remove(); }, 1700); }
    // a tap wins at once: whatever it was doing stops, and one that slept wakes up
    root.addEventListener('pointerdown', function (ev) {
      var s = ev.target.closest && ev.target.closest('.pad-slot'); if (!s) return;
      pads().forEach(function (p) {
        if (p.slot !== s) return; wake(p, false);
        var h = hostOf(p); if (h) h.classList.remove('al-sit', 'al-stretch', 'al-wave-hi');
      });
    });
    function small(p) {
      if (!p.h || quiet() || asleep(p) || t0(p) > G.nowMs()) return;
      var r = Math.random(), l = p.h.living(), room = ROOM[visit.pads.indexOf(p)] || [-20, 20], ms = 700;
      if (r < 0.55) ms = walkTo(p, (p.al_x || 0) > 0 ? rnd(room[0], room[0] * 0.4) : rnd(room[1] * 0.4, room[1]));
      else if (r < 0.66) act(p, 'al-stretch', ms = 1500);
      else if (r < 0.79) act(p, 'al-sit', ms = 3600);
      else if (r < 0.93) p.h.hop();
      else if (l && l.lookAt) l.lookAt([rnd(-0.4, 1.4), rnd(0, 0.9)]);
      p.al_until = G.nowMs() + ms;
    }
    function t0(p) { return p.al_until || 0; }
    var busy = 0, beats = 0;
    var stopBeat = calm ? null : beat(1100, 2100, function () {
      invite();
      var ps = pads().filter(function (p) { return !asleep(p); }), t = G.nowMs();
      if (quiet()) { pads().forEach(function (p) { if (!visit.resting && !G.limitReached()) wake(p, false); }); return; }
      if (t < busy || !ps.length) return;
      beats++;
      var night = hour === 'evening', p = ps[Math.floor(Math.random() * ps.length)], r = Math.random(), main = ps.filter(function (x) { return visit.pads.indexOf(x) === 0; })[0];
      if (beats === 1 && main) { walkTo(main, -80); return; }
      // in the evening one of the others is soon asleep; by day only now and then
      var tired = ps.filter(function (x) { return x !== main; });
      if (tired.length && tired.length === pads().length - 1 && (night ? beats === 4 || beats > 4 && r < 0.12 : beats > 9 && r > 0.95)) { sleep(tired[0], rnd(9000, 14000)); return; }
      if (ps.length > 1 && (beats === 2 || r < 0.2)) { var q = ps[(ps.indexOf(p) + 1) % ps.length]; busy = t + 4800; greet(p, q); }
      else if (main && r < 0.32) { busy = t + 4400; forward(main); }
      // most of the time two of them do something small of their own
      else ps.sort(function () { return Math.random() - 0.5; }).slice(0, 2).forEach(function (x, n) { later(function () { small(x); }, n * rnd(250, 700)); });
    });
    return { stop: function () { off = true; clearInterval(keep); if (stopBeat) stopBeat(); timers.forEach(clearTimeout); }, light: light };
  }
  G.alive = { map: mapLife, camp: campLife };
})();
