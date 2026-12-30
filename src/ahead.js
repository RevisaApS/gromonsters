/* Ahead: what a screen needs is made ready while the screen before it is still up, so the game does not stop when it
   opens (night of 28 December). On for everybody; ?ahead=0 on this Mac switches it off, to compare.
   1. The sound. Making the browser's sound machine takes up to half a second on a slow processor, and it used to happen
      inside the child's first tap. It is made in two steps while the first screen is up (audio.js: prepare). It stays
      silent until that first tap, as before.
   2. The big painting of the next likely screen is loaded and unpacked. Only those (from the camp two, the map and the
      Gromodex): the last one's is let go. A
      screen that is asked for before its painting is ready waits for it behind the old screen, 600 ms at the most, so
      the child never sees an empty one and a picture that fails never blocks.
   The GroMonsters' own pictures are not here: lib/living.js unpacks them itself when it sends them to the graphics
   chip, and unpacking them before that changes nothing (measured). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, WAIT = 600, B = 'assets/bg/screens/';
  var on = !(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) && /[?&]ahead=0/.test(location.search));
  var held = {};      // url -> { im, ready }: the paintings kept for the next screen
  var turn = 0;       // each call of G.go; a later one wins over one that waits

  function houseUrl() { var h = G.campHour ? G.campHour() : 'day'; return B + 'camp' + (h === 'day' ? '' : '-' + h) + '.webp'; }
  function campUrl() { return G.fireCamp && G.fireCamp() ? 'assets/camp3d/tree.webp' : houseUrl(); }
  function urlOf(name) {
    if (!G.screensNew) return null;
    return name === 'camp' ? campUrl() : name === 'setup' ? houseUrl() : name === 'map' ? B + 'map.webp' : name === 'starter' ? B + 'starter.webp' : name === 'dex' ? B + 'dex.webp' : null;
  }
  function unpack(im) { return im && im.decode ? im.decode().catch(function () { /* it is drawn later, as before */ }) : Promise.resolve(); }
  function get(url) {
    if (!held[url]) {
      var h = held[url] = { im: null, ready: false };
      h.done = G.loadImg(url).then(function (im) { h.im = im; return unpack(im); }).catch(function () { /* its colour shows instead */ }).then(function () { h.ready = true; });
    }
    return held[url];
  }
  // only these are kept from now on
  function keep(urls) {
    urls = urls.filter(Boolean);
    Object.keys(held).forEach(function (u) { if (urls.indexOf(u) < 0) delete held[u]; });
    urls.forEach(get);
  }
  // the next likely screens from each one: a small game goes back to where it was opened, all others to the camp
  function next(name, params) {
    if (name === 'title') return [(G.data && G.data.profiles || []).some(Boolean) ? 'camp' : 'setup'];
    return name === 'setup' ? ['starter'] : name === 'camp' ? ['map', 'dex'] : [params && params.back || 'camp'];
  }
  // while a screen waits the old one is still seen, but takes no taps: its button's work must not be done twice
  function taps(yes) { var st = document.getElementById('stage'); if (st) st.style.pointerEvents = yes ? '' : 'none'; }

  if (on) {
    var go = G.go;
    G.go = function (name, params) {
      var me = ++turn, args = arguments, self = this, url = urlOf(name), h = url && held[url];
      function now() {
        if (me !== turn) return;
        taps(true);
        go.apply(self, args);
        // when this screen has settled, the one after it (and this one's painting is let go: the page itself holds it now)
        setTimeout(function () { if (me === turn) keep(next(name, params).map(urlOf)); }, 900);
      }
      // nobody waits for the very first screen, and the fast robots never do
      if (!url || G.fast || !G.current() || (h && h.ready)) { now(); return; }
      taps(false);
      Promise.race([get(url).done, new Promise(function (r) { setTimeout(r, WAIT); })]).then(now, now);
    };
    // the two big scenes load their own pictures ahead already; now they are unpacked too
    [['friendScene', function (r) { return r && r.promise ? r.promise.then(function (x) { return [x.img]; }) : null; }], ['growScene', function (r) { return r; }]].forEach(function (s) {
      var scene = G[s[0]], prepare = scene && scene.prepare; if (!prepare) return;
      scene.prepare = function () {
        var r = prepare.apply(this, arguments), pics = s[1](r);
        if (pics) pics.then(function (l) { unpack(l[0]); }).catch(function () { /* as before */ });
        return r;
      };
    });
    // the sound, in two short steps, when the first screen has been drawn
    if (!G.fast) setTimeout(function step() { try { if (G.audio.prepare()) setTimeout(step, 150); } catch (e) { /* the first tap makes it, as before */ } }, 200);
  }
  G.Ahead = { on: on, held: function () { return Object.keys(held).map(function (u) { var im = held[u].im; return { url: u, ready: held[u].ready, mb: im ? +(im.naturalWidth * im.naturalHeight * 4 / 1048576).toFixed(1) : 0 }; }); } };
})();
