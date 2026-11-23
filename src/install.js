/* Install as app. On the published page the game can be put on the tablet's home screen: Chrome and Samsung Internet
   on Android send `beforeinstallprompt` once the page has a manifest, and this keeps that offer so one tap on the
   title's green button shows the browser's own install dialog. Where no offer comes (an iPad, an older browser), the
   button shows the two written steps instead. Once the game runs as an app the button is gone.
     G.install.offered()   true on the published page (or with ?install=1) when not already running as an app
     G.install.ready()     true when the browser's own install dialog can be shown now
     G.install.prompt()    shows it -> Promise of 'accepted' | 'dismissed' | 'none'
     G.install.platform()  'ios' | 'android' | 'other'
     G.install.onChange(fn) -> a function that stops the calls
   It also starts sw.js there, which keeps a copy of what the tablet has loaded so the game still opens without a network. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, offer = null, installed = false, subs = [];
  var qs = new URLSearchParams(location.search);
  var local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
  var onSite = !local || qs.get('install') === '1';
  function tell() { subs.slice().forEach(function (f) { try { f(); } catch (e) { console.error(e); } }); }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); offer = e; tell(); });
  window.addEventListener('appinstalled', function () { offer = null; installed = true; tell(); });
  function standalone() {
    try { return matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true; }
    catch (e) { return false; }
  }
  G.install = {
    offered: function () { return onSite && !installed && !standalone(); },
    ready: function () { return !!offer; },
    platform: function () {
      var ua = navigator.userAgent || '';
      if (/iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
      return /Android/.test(ua) ? 'android' : 'other';
    },
    prompt: function () {
      if (!offer) return Promise.resolve('none');
      var e = offer; offer = null; // the browser lets an offer be shown once
      try {
        return Promise.resolve(e.prompt()).then(function () { return e.userChoice; })
          .then(function (c) { tell(); return (c && c.outcome) || 'dismissed'; }, function () { tell(); return 'none'; });
      } catch (er) { tell(); return Promise.resolve('none'); }
    },
    onChange: function (fn) { subs.push(fn); return function () { subs = subs.filter(function (f) { return f !== fn; }); }; }
  };
  if (onSite && 'serviceWorker' in navigator && (location.protocol === 'https:' || local)) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function () { setTimeout(keepAll, KEEP_AFTER); })
        .catch(function () { /* the game runs fine without it */ });
    });
  }

  /* Everything, kept for a day without a network. The published site has offline.json (gromonsters/publish.py): every
     file the game may load, with a hash. While the tablet has a network, this fetches each file the offline copy does
     not have yet, or has in an older version, a few at a time, and puts it in the same store the worker answers from
     (sw.js, CACHE). Before 2026-11-22 only the start-up files were kept and the rest only once used, so the boys'
     tablets, offline on a trip, opened the game with no creatures and no voice.
       G.install.offline()  { state: 'none' | 'working' | 'ready' | 'partial', done, total }  for the grown-ups' page */
  var CACHE = 'gromonsters-v1', KEPT = 'offline-kept.json', KEEP_AFTER = 2500, AT_ONCE = 3;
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
            function one() {
              if (i >= todo.length || failed > 20) return Promise.resolve();
              var f = todo[i++], url = abs(f[0]);
              // the header tells the worker that this fetch is kept here, so it does not store it a second time
              return fetch(url, { cache: 'no-cache', headers: { 'X-Gromonsters-Keep': '1' } }).then(function (res) {
                if (!res.ok) { failed++; return; }
                // a full tablet refuses the put: that file counts as failed, and after enough of them the job stops
                return cache.put(url, res).then(function () {
                  kept.files[f[0]] = f[1]; off.done++; tell();
                  if (++sinceSave >= 40) { sinceSave = 0; return writeKept(cache, kept); }
                }, function () { failed++; });
              }, function () { failed++; }).then(one);
            }
            var runs = [];
            for (var k = 0; k < AT_ONCE; k++) runs.push(one());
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
  // a network that comes back mid-visit finishes the job
  window.addEventListener('online', function () { if (onSite) setTimeout(keepAll, KEEP_AFTER); });
})();
