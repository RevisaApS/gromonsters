/* The camp that grows, the part without a picture (night of 29 December 2026, G.campHome in core.js; ?home=0 is without it).
   What a child has earned stands where he put it, and a chest comes when he has done something. The camp draws it
   (screens/camp3d.js, S.own), the room in the tent is screens/home.js.

   In the save:
   p.treeThings, the list the tree house already has, { id, from, at, fresh }. New: things for the camp, id 'camp-<name>', from
     'skill' | 'win' | 'region' | 'game', and one optional field, pos: { x, y }, on each thing that stands on the grass. A thing without it
     waits: one of the chest with three locks hangs in the tree, one of the camp lies in the chest in the home.
     Entries are only ever added at the end; a thing that is put away loses its pos and nothing else.
   p.home = { seen: { skill, win, region, game } what was done when the last chest came, day: the day it came, from and offer: the chest that waits
     and what is in it (so the same three are there after a reload), hand: the thing not put down yet, won: { wild id: 1 }, games: { game: rounds done } }.
   Never luck, money or days in a row: a chest comes for something new he has done, at most one a day, and one he has not opened waits. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, T = G.CAMP_THINGS, MAX = 8, FRONT = 3, ORDER = ['region', 'game', 'win', 'skill'];

  function rec(p) {
    var h = p.home; if (!h || typeof h !== 'object' || Array.isArray(h)) h = p.home = {};
    ['won', 'games'].forEach(function (k) { if (!h[k] || typeof h[k] !== 'object') h[k] = {}; });
    return h;
  }
  function list(p) { p = p || G.profile; return p && Array.isArray(p.treeThings) ? p.treeThings.filter(function (t) { return t && typeof t.id === 'string'; }) : []; }
  function keyOf(e) { return /^camp-/.test(e.id) ? e.id.slice(5) : 't-' + e.id; }
  function known(e) { return !!(G.campItem && G.campItem(keyOf(e))); }   // a thing this version has a picture of; another one is kept and not shown
  function stands(e) { return !!e.pos && isFinite(e.pos.x) && isFinite(e.pos.y) && e.pos.x !== null && e.pos.y !== null && known(e); }
  function isCamp(e) { return /^camp-/.test(e.id); }
  function has(p, k) { return list(p).some(function (e) { return e.id === 'camp-' + k; }); }

  // what he has done, counted from what the save already knows. won and games are noted from the day this is on
  function done(p) {
    var h = rec(p), beaten = Object.assign({}, h.won), lv = 0;
    Object.keys(p.dex || {}).forEach(function (id) { var e = p.dex[id]; if (id !== p.starter && e && (e.stage === 'caught' || e.stage === 'grown')) beaten[id] = 1; });
    try { lv = G.brain.progress().level - 1; } catch (x) { /* no learning yet */ }
    var chest = list(p).some(function (e) { return e.from === 'chest'; }) || !!(p.chest && p.chest.open);
    return { skill: lv, win: Object.keys(beaten).length, region: Math.max(0, (p.opened || []).length - 1), game: Object.keys(h.games).length + (chest && !h.games.chest ? 1 : 0) };
  }
  function left(p) { return T.kinds.map(function (ks) { return ks.filter(function (k) { return !has(p, k) && G.campItem(k); }); }); }
  // one of each kind, in a fixed order; the two he did not take come round again later. After a new place: something from there
  function offer(p, from) {
    var n = list(p).filter(isCamp).length, rest = left(p), out = [], here = (T.of[(p.opened || []).slice(-1)[0]] || []);
    rest.forEach(function (ks) { var local = from === 'region' && !out.some(function (k) { return here.indexOf(k) >= 0; }) && ks.filter(function (k) { return here.indexOf(k) >= 0; })[0]; if (ks.length) out.push(local || ks[n % ks.length]); });
    [].concat.apply([], rest).forEach(function (k) { if (out.length < 3 && out.indexOf(k) < 0) out.push(k); });
    return out;
  }
  // the chest that is there for him now, or null
  function due() {
    var p = G.profile; if (!p || !p.introDone) return null;
    var h = rec(p);
    if (h.from && Array.isArray(h.offer)) { h.offer = h.offer.filter(function (k) { return !has(p, k) && G.campItem(k); }); if (h.offer.length) return { from: h.from, offer: h.offer.slice() }; h.from = h.offer = null; }
    if (h.day === G.today() || hand()) return null;
    if (!G.campRoom() && list(p).filter(stands).length >= MAX) return null;   // no home to keep the next one in
    var now = done(p), was = h.seen || {}, from = ORDER.filter(function (k) { return now[k] > (was[k] | 0); })[0]; if (!from) return null;
    var o = offer(p, from); if (!o.length) return null;   // he has them all
    h.from = from; h.offer = o; G.save();
    return { from: from, offer: o.slice() };
  }
  // he picks one: it is his and saved before he has put it anywhere
  function take(k) {
    var p = G.profile, h = rec(p); if (has(p, k)) return null;
    if (!Array.isArray(p.treeThings)) p.treeThings = [];
    var e = { id: 'camp-' + k, from: h.from || 'win', at: G.today() };
    p.treeThings.push(e); h.seen = done(p); h.day = G.today(); h.hand = e.id; h.from = h.offer = null; G.save();
    return e;
  }
  function hand() { var p = G.profile, id = p && p.home && p.home.hand; return id && list(p).filter(function (e) { return e.id === id && !stands(e) && known(e); })[0] || null; }
  function toHand(id) { rec(G.profile).hand = id; G.save(); }
  function placed(e) { var h = rec(G.profile); if (h.hand === e.id) h.hand = null; G.save(); }
  function putAway(e) { delete e.pos; placed(e); }

  // at most MAX stand in the camp (Steve's answer on 29 December: eight, so it stays clean). A save with more, from when it was twelve: the
  // ones he earned last stay, the others wait in the tent. A thing is never lost, it only has no place in the grass
  function tidy() { var out = list().filter(stands), over = out.length - MAX; if (over <= 0) return; out.slice(0, over).forEach(function (e) { delete e.pos; }); G.save(); }

  // what he does is noted where it happens. Both are the game's own functions, called as before
  var outcome = G.applyOutcome;
  G.applyOutcome = function (o, ctx) {
    var r = outcome.apply(this, arguments), id = r && r.wildId;
    if (id && (r.result === 'won' || r.result === 'caught') && G.profile && id !== G.profile.starter) { rec(G.profile).won[id] = 1; G.save(); }
    return r;
  };
  var end = G.playEnd;   // a small game played to its end (screens/guess.js has the end they share)
  if (end) G.playEnd = function () { gameDone(G.current()); return end.apply(this, arguments); };
  function gameDone(g) { if (!G.profile || !g) return; var h = rec(G.profile); h.games[g] = (h.games[g] | 0) + 1; G.save(); }

  G.Home = {
    MAX: MAX, FRONT: FRONT, list: list, keyOf: keyOf, stands: stands, isCamp: isCamp, done: done, left: left, offer: offer, due: due, take: take, hand: hand, toHand: toHand, placed: placed, putAway: putAway, tidy: tidy, gameDone: gameDone,
    waiting: function (p) { return list(p).filter(function (e) { return isCamp(e) && !stands(e) && known(e); }); },
    // friends who are not on the team: they live in the home
    mates: function () { var p = G.profile; return G.friendIds(p).filter(function (id) { return id && (p.team || []).indexOf(id) < 0; }); }
  };
})();
