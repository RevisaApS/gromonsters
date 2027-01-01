/* Install as app. On the published page the game can be put on the tablet's home screen: Chrome and Samsung Internet
   on Android send `beforeinstallprompt` once the page has a manifest, and this keeps that offer so one tap on the
   title's green button shows the browser's own install dialog. Where no offer comes (an iPad, an older browser), the
   button shows the two written steps instead. Once the game runs as an app the button is gone.
     G.install.offered()   true on the published page (or with ?install=1) when not already running as an app
     G.install.ready()     true when the browser's own install dialog can be shown now
     G.install.prompt()    shows it -> Promise of 'accepted' | 'dismissed' | 'none'
     G.install.app()       how far the app itself is: 'none' | 'adding' (he said yes, the tablet is at work) | 'look' (it should
                           be on the home screen, but this browser cannot say so) | 'late' (the browser can say, and it is not there)
                           | 'ready' (the browser sees it there)
     G.install.canFull()   true where full() has something to give: an Android tablet or phone, in the browser
     G.install.full()      the whole screen for the game without any app, from a tap; nothing where it is not wanted
     G.install.platform()  'ios' | 'android' | 'other'
     G.install.onChange(fn) -> a function that stops the calls
   It also starts sw.js there, which keeps a copy of what the tablet has loaded so the game still opens without a network. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, offer = null, state = 'none', subs = [], R = G.clock.real;
  var qs = new URLSearchParams(location.search);
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  var onSite = !local || qs.get('install') === '1';
  function tell() { subs.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; tell(); });
  /* The browser says `accepted` at once, and then the tablet works in silence for up to some minutes before the icon is on
     the home screen (Steve, 2026-12-29: "nothing tells me what's going on"). `appinstalled` may come before the icon does.
     The sure sign is getInstalledRelatedApps: it names this app (manifest, related_applications) once it is really there.
     Where the browser has no such list, or it stays empty, the state goes to 'look': the title then asks him to look himself. */
  // Steve's tablet, 2026-12-29: two minutes, then "look at the home screen", and nothing there. An empty list is now 'late',
  // which never sends him looking: he plays in full screen, and the state still turns 'ready' if the app comes after all.
  // On the boys' tablet it did come, after some minutes: five before it is called missing.
  var LOOK_AFTER = 300000, STOP_AFTER = 900000, EVERY = 3000, began = 0, asking = 0;
  function to(s) { if (state !== s) { state = s; tell(); } }
  function there() {
    try { return navigator.getInstalledRelatedApps ? navigator.getInstalledRelatedApps().then(function (a) { return !!(a && a.length); }, function () { return false; }) : Promise.resolve(false); }
    catch (e) { return Promise.resolve(false); }
  }
  // only Chrome on a tablet or phone can be trusted when it names no app: elsewhere the list is empty though the app is there
  function canTell() { return !!navigator.getInstalledRelatedApps && G.install.platform() === 'android' && !/SamsungBrowser/.test(navigator.userAgent); }
  function follow() {
    R.clearTimeout(asking);
    there().then(function (yes) {
      if (state === 'ready') return;
      if (yes) { offer = null; to('ready'); return; }
      var t = R.now() - began;
      if (t > LOOK_AFTER) to(canTell() ? 'late' : 'look');
      if (t < STOP_AFTER) { R.clearTimeout(asking); asking = R.setTimeout(follow, EVERY); }
    });
  }
  // a new yes starts the wait again; the event only starts it when the browser's own menu did the asking
  function adding() { offer = null; began = R.now(); to('adding'); follow(); }
  window.addEventListener('appinstalled', function () { if (state === 'ready') return; if (state === 'none' || R.now() - began > STOP_AFTER) adding(); });
  if (onSite && !standalone()) there().then(function (yes) { if (yes) { offer = null; to('ready'); } });
  function standalone() {
    // the page in full screen from a tap looks like an app to the browser, but is none
    if (document.fullscreenElement) return false;
    try { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; }
    catch (e) { return false; }
  }
  G.install = {
    offered: function () { return onSite && !standalone(); },
    app: function () { return state; },
    canFull: function () { return onSite && !standalone() && !!document.documentElement.requestFullscreen && G.install.platform() === 'android'; },
    full: function () {
      var d = document.documentElement;
      if (document.fullscreenElement || !G.install.canFull()) return;
      try {
        Promise.resolve(d.requestFullscreen({ navigationUI: 'hide' })).then(function () {
          return screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape');
        }).catch(function () { /* the browser says no: the game plays in its window */ });
      } catch (e) { /* same */ }
    },
    ready: function () { return !!offer; },
    platform: function () {
      var ua = navigator.userAgent || '';
      if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
      // Chrome on a big tablet asks for the computer version of a page and then calls itself Linux: a finger tells them apart
      return /Android/.test(ua) || (/Linux|CrOS/.test(ua) && navigator.maxTouchPoints > 0) ? 'android' : 'other';
    },
    prompt: function () {
      if (!offer) return Promise.resolve('none');
      var e = offer; offer = null; // the browser lets an offer be shown once
      try {
        return Promise.resolve(e.prompt()).then(function () { return e.userChoice; })
          .then(function (c) { if (c && c.outcome === 'accepted') adding(); else tell(); return (c && c.outcome) || 'dismissed'; }, function () { tell(); return 'none'; });
      } catch (er) { tell(); return Promise.resolve('none'); }
    },
    onChange: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; }
  };
  if (onSite && 'serviceWorker' in navigator && (location.protocol === 'https:' || local)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function () { setTimeout(keepAll, standalone() || (local && !qs.get('keepafter')) ? KEEP_AFTER : IN_BROWSER); })
        .catch(function () { /* the game runs fine without it */ });
    });
  }

  /* Everything, kept for a day without a network. The published site has offline.json (gromonsters/publish.py): every
     file the game may load, with a hash. While the tablet has a network, this fetches each file the offline copy does
     not have yet, or has in an older version, one at a time, and puts it in the same store the worker answers from
     (sw.js, CACHE). Before 2026-11-22 only the start-up files were kept and the rest only once used, so the boys'
     tablets, offline on a trip, opened the game with no creatures and no voice.
       G.install.offline()  { state: 'none' | 'working' | 'ready' | 'partial', done, total }  for the grown-ups' page */
  var CACHE = 'gromonsters-v1', KEPT = 'offline-kept.json', KEEP_AFTER = 2500, AT_ONCE = 6, WHILE_PLAYING = 3;
  // The app first, the 5,500 files after (Steve, 2026-12-29: "why does it take this long"). They share his network, so in the
  // browser the files wait a little for him to ask for the app, and stand still while the tablet fetches it. In the app they
  // go on where they stopped, and the title shows how far they are. Fewer at a time while he plays
  var IN_BROWSER = +qs.get('keepafter') || 20000;
  function held() { return state === 'adding'; }
  function turn(k, over) { // over(): nothing left to fetch, so nobody is kept waiting for his turn
    return new Promise(function (go) {
      (function look() {
        if (over() || (!held() && (k < WHILE_PLAYING || !G.current || G.current() === 'title'))) go(); else R.setTimeout(look, 500);
      })();
    });
  }
  var off = { state: 'none', done: 0, total: 0 };
  function abs(u) { return new URL(u, location.href).href; }
  function readKept(cache) {
    return cache.match(abs(KEPT)).then(function (r) { return r ? r.json() : null; }).catch(function () { return null; }).then(function (j) {
      return j && typeof j === 'object' && j.files && typeof j.files === 'object' ? j : { files: {}, total: 0 };
    });
  }
  function writeKept(cache, kept) {
    return cache.put(abs(KEPT), new Response(JSON.stringify(kept), { headers: { 'Content-Type': 'application/json' } })).catch(function () { /* storage full */ });
  }
  function settle(kept, list) {
    var total = list ? list.length : kept.total, done = 0;
    if (list) list.forEach(function (f) { if (kept.files[f[0]] === f[1]) done++; });
    else done = Object.keys(kept.files).length;
    off = { state: !total ? 'none' : done >= total ? 'ready' : 'partial', done: done, total: total };
    tell();
  }
  var keeping = false;
  function keepAll() {
    if (keeping || !window.caches || !window.fetch) return;
    keeping = true;
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {}); } catch (e) { /* not offered */ }
    caches.open(CACHE).then(function (cache) {
      return readKept(cache).then(function (kept) {
        settle(kept, null);
        return fetch(abs('offline.json'), { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }, function () { return null; }).then(function (j) {
          var list = j && Array.isArray(j.files) ? j.files.filter(function (f) { return Array.isArray(f) && typeof f[0] === 'string' && typeof f[1] === 'string' && !/^\/|\.\./.test(f[0]); }) : null;
          if (!list) return; // offline, or a copy of the game without the list (a local run): what was kept stays
          kept.total = list.length;
          return cache.keys().then(function (reqs) {
            var have = new Set(reqs.map(function (q) { return q.url.split('?')[0]; }));
            // a file the list no longer names is forgotten in the record (the worker's copy of it does no harm)
            var names = new Set(list.map(function (f) { return f[0]; }));
            Object.keys(kept.files).forEach(function (k) { if (!names.has(k)) delete kept.files[k]; });
            Object.keys(kept.files).forEach(function (k) { if (!have.has(abs(k))) delete kept.files[k]; });
            var todo = list.filter(function (f) { return kept.files[f[0]] !== f[1]; });
            settle(kept, list);
            if (!todo.length) return;
            off.state = 'working'; tell();
            var i = 0, sinceSave = 0, failed = 0;
            function over() { return i >= todo.length || failed > 20; }
            function one(k) { return turn(k, over).then(function () { return next(k); }); }
            function next(k) {
              if (over()) return Promise.resolve();
              var f = todo[i++], url = abs(f[0]);
              // the header tells the worker that this fetch is kept here, so it does not store it a second time
              return fetch(url, { cache: 'no-cache', headers: { 'X-Gromonsters-Keep': '1' } }).then(function (res) {
                if (!res.ok) { failed++; return; }
                // a full tablet refuses the put: that file counts as failed, and after enough of them the job stops
                return cache.put(url, res).then(function () {
                  kept.files[f[0]] = f[1]; off.done++; tell();
                  if (++sinceSave >= 40) { sinceSave = 0; return writeKept(cache, kept); }
                }, function () { failed++; });
              }, function () { failed++; }).then(function () { return one(k); });
            }
            var runs = [];
            for (var k = 0; k < AT_ONCE; k++) runs.push(one(k));
            return Promise.all(runs).then(function () { return writeKept(cache, kept); }).then(function () { settle(kept, list); });
          });
        });
      });
    }).catch(function () { /* storage refused: the game still runs with a network */ }).then(function () {
      keeping = false;
      // whatever stopped the job, the grown-ups' page is never left saying it is still fetching
      if (off.state === 'working') { off.state = off.total && off.done >= off.total ? 'ready' : 'partial'; tell(); }
    });
  }
  G.install.offline = function () { return { state: off.state, done: off.done, total: off.total }; };
  G.install.keepAll = keepAll;
  G.install.inApp = function () { return onSite && standalone(); };
  // an iPad or iPhone still in the browser: the game on the home screen keeps its own save, so that comes first (screens/onboarding.js)
  G.install.homeFirst = function () { return G.install.offered() && G.install.platform() === 'ios'; };
  // a network that comes back mid-visit finishes the job
  window.addEventListener('online', function () { if (onSite) setTimeout(keepAll, KEEP_AFTER); });
})();
