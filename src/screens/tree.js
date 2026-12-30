/* "What I can now" (night of 28 December, behind ?tree=1): every skill the child has proved hangs one small thing in the
   tree house at camp. The proof is the brain's own (brain.progress), read here and never written. Each region has its own
   kind of thing, so he sees where he learned it. A tap asks him one task of that skill again,
   for its own sake: his record is not touched. Nothing is counted and nothing is ever taken down.
   The only save data is p.treeThings: { id, from, at, fresh } as in plans/2026-12-28-one-version-merge-notes.md.
   A skill's id is skill-<region>-<topic>-<step>. fresh (may be missing): the newest one, until he has tapped it. The
   chest's things (from: 'chest', picture assets/tree/<id>.webp) hang among them. Entries are only ever added at the end,
   never moved or built again: the order decides which peg a thing hangs on. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  var ROWS = ['bay', 'forest', 'volcano', 'snow', 'swamp', 'cave', 'sky'], KINDS = 4;   // the picture sheet: a row for each region
  var W = 75, H = 94.5, PEG = 4;
  // where the pegs sit in the painting (stage px), the best places first. All of them are in the tree itself, and clear of
  // plates and buttons. A GroMonster that hops reaches into the place of the thing above it, and so do the flies round the
  // boar, so the things hang in front of the GroMonsters and their place takes the tap (test/tree-things.cjs).
  // Never more than these: a full tree folds its older things together (fold)
  var HOOKS = [[566, 56], [868, 96], [262, 572], [330, 500], [940, 500], [592, 214], [1018, 108], [676, 30], [244, 118], [684, 214], [1030, 430], [250, 440], [424, 70], [800, 40]];
  // a skill that has got a new id in the learning system: 'topic/old step': 'topic/new step'. Empty so far. The thing that
  // hangs stands for the new one then, and no twin comes
  var RENAMED = {};
  // an empty answer of each kind, to ask the brain for the right one
  var PROBE = { build: [], fill: -1, choice: -1, spell: '', breathe: false, secret: '', match: -1, beats: -1, give: -1, shapes: [], test: -1, strings: -1, steps: [], place: -1 };
  var learnedIn = {};   // topic/step -> the region of the battle that proved it, until it hangs

  function on() { return !!(G.isOn('tree') && G.screensNew && G.profile && G.brain && G.brain.progress); }
  function still() { return G.isStill() || G.fast; }
  function list(p) { return Array.isArray(p.treeThings) ? p.treeThings.filter(function (t) { return t && typeof t.id === 'string' && !(t.pos && G.campHome && G.campHome()) && !/^camp-/.test(t.id); }) : []; }   // what stands in the camp by the fire (camp-home.js) does not hang here too
  function parse(id) { var m = /^skill-([a-z]+)-([a-z]+)-(.+)$/.exec(id); if (!m) return null;
    var key = m[2] + '/' + m[3]; if (Object.prototype.hasOwnProperty.call(RENAMED, key)) key = RENAMED[key];
    return { region: m[1], topic: m[2], step: key.slice(m[2].length + 1), key: key }; }

  // every skill he has proved, the oldest proof first
  function proved() {
    var out = [], seen = {}, day = {};
    try { G.brain.report(G.today(), 1e6).fresh.forEach(function (f) { day[f.power + '/' + f.id] = f.day; }); } catch (e) { console.error(e); }
    G.brain.progress().topics.forEach(function (t) {
      t.classes.forEach(function (c) { c.goals.forEach(function (g) { g.skills.forEach(function (s) {
        var key = t.id + '/' + s.id;
        if (s.proved && !seen[key]) { seen[key] = 1; out.push({ key: key, topic: t.id, step: s.id, day: day[key] || 0 }); }
      }); }); });
    });
    return out.sort(function (a, b) { return a.day - b.day; });
  }
  function waiting(p) {
    var hung = {}; list(p).forEach(function (t) { var s = parse(t.id); if (s) hung[s.key] = 1; });
    return proved().filter(function (s) { return !hung[s.key]; });
  }
  // a battle is over: what it proved was learned in this region
  function after(region) {
    if (!on()) return;
    try { waiting(G.profile).forEach(function (s) { if (!learnedIn[s.key]) learnedIn[s.key] = region; }); } catch (e) { console.error(e); }
  }
  function add(p, s, k) {
    var open = ROWS.filter(function (r) { return (p.opened || ['bay']).indexOf(r) >= 0; });
    // proved before the tree house was there, or before he closed the game: shared out over the places he has opened
    var region = ROWS.indexOf(learnedIn[s.key]) >= 0 ? learnedIn[s.key] : open[k % open.length] || 'bay';
    var t = { id: 'skill-' + region + '-' + s.topic + '-' + s.step, from: 'skill', at: s.day || G.today() };
    if (!Array.isArray(p.treeThings)) p.treeThings = [];
    p.treeThings.push(t); delete learnedIn[s.key];
    return t;
  }
  // which things share a peg: one list for each peg, the newest last. Worked out from the list alone, so it is the same
  // every time as long as entries are only ever added at the end. While there is room each thing has its own peg. Then a
  // new one goes to the peg of its own kind that has the fewest; a kind without a peg gets one from the kind with most
  function kindOf(t) { var s = parse(t.id); return s ? s.region : 'chest'; }
  function fold(all) {
    var pegs = [];
    function of(kind) { return pegs.filter(function (g) { return g.kind === kind; }); }
    function least(gs) { return gs.reduce(function (a, g) { return g.things.length < a.things.length ? g : a; }); }
    all.forEach(function (t) {
      var kind = kindOf(t), own = of(kind);
      if (pegs.length < HOOKS.length) { pegs.push({ kind: kind, things: [t] }); return; }
      if (own.length) { least(own).things.push(t); return; }
      var most = pegs.map(function (g) { return of(g.kind); }).reduce(function (a, gs) { return gs.length > a.length ? gs : a; }), last = most[most.length - 1], to = least(most.slice(0, -1));
      to.things = last.things.concat(to.things).sort(function (x, y) { return all.indexOf(x) - all.indexOf(y); });
      last.kind = kind; last.things = [t];
    });
    return pegs.map(function (g) { return g.things; });
  }
  // a task of the skill a thing stands for, or null: the chest's things have none, nor has a step the game no longer knows.
  // The brain has no way to ask for one skill he knows, and its record would count a miss here against him. So this task
  // comes from a fresh brain that is thrown away: it is a replay, and his own record never hears of it
  function taskOf(t) {
    var s = parse(t.id); if (!s) return null;
    try { return G.Brain.create(null, { grade: G.profile.grade | 0, lang: G.lang }).sample(s.topic, s.step, true) || null; } catch (e) { console.error(e); return null; }
  }
  function pictureOf(t, all) {
    var s = parse(t.id);
    if (!s) return { url: 'url(assets/tree/' + encodeURIComponent(t.id) + '.webp)' };
    var n = 0; for (var i = 0; i < all.length && all[i] !== t; i++) { var o = parse(all[i].id); if (o && o.region === s.region) n++; }
    return { col: n % KINDS, row: Math.max(0, ROWS.indexOf(s.region)) };
  }
  function dress(e, pic, k) {
    k = k || 1;
    if (pic.url) { e.classList.add('is-own'); e.style.backgroundImage = pic.url; }
    else e.style.backgroundPosition = -pic.col * W * k + 'px ' + -pic.row * H * k + 'px';
    return e;
  }
  function move(e, f, o) { try { return e.animate(f, o); } catch (err) { return null; } }

  // the camp shows them. visit: camp.js's S. Returns { stop }
  function hang(root, visit) {
    if (!on()) return null;
    var p = G.profile, calm = still(), layer = G.el('div', 'tree-layer'), timers = [], off = false, spots = [], card = null, told = {};   // told: what he has answered on this visit, thing id -> its task
    layer.setAttribute('aria-hidden', 'true'); root.insertBefore(layer, visit.padLayer.nextSibling);
    function later(f, ms) { timers.push(setTimeout(function () { if (!off) f(); }, ms)); }
    // the newest on each peg is the one he sees. More behind it: a small bead sits on the thread. coming: those that are on
    // their way; the one they will cover stays until they are there
    function show(all, coming) {
      fold(all).forEach(function (things, i) {
        // the two pegs beside the nest move aside while a friend sits in it (camp.js, drawNest)
        var aside = visit.nest ? { 0: -38, 7: 50 }[i] || 0 : 0, at = [HOOKS[i][0] + aside, HOOKS[i][1]], sp = spots[i], front = things[things.length - 1];
        if (!sp) { sp = spots[i] = { x: at[0], y: at[1], el: G.el('div', 'tt-spot') }; sp.el.style.cssText = 'left:' + (at[0] - W / 2) + 'px;top:' + (at[1] - PEG) + 'px'; layer.appendChild(sp.el); }
        sp.things = things.map(function (t) { return { t: t, pic: pictureOf(t, all) }; });
        if (sp.front !== front) {
          var e = dress(G.el('i', 'tt'), sp.things[things.length - 1].pic), old = sp.pic;
          sp.el.appendChild(e); sp.front = front; sp.pic = e;
          if (old && coming && coming.indexOf(front) >= 0) (sp.old = sp.old || []).push(old); else if (old) old.remove();
        }
        if (things.length > 1 && !sp.bead) sp.bead = sp.el.appendChild(G.el('u', 'tt-bead'));
        else if (things.length < 2 && sp.bead) { sp.bead.remove(); sp.bead = null; }
      });
    }
    function tidy() { spots.forEach(function (sp) { (sp.old || []).forEach(function (e) { e.remove(); }); sp.old = null; sp.el.classList.remove('is-coming'); }); }
    function spark() {
      layer.querySelectorAll('.tt-spark').forEach(function (e) { e.remove(); });
      spots.forEach(function (sp) { if (sp.things.some(function (x) { return x.t.fresh; })) sp.el.appendChild(G.el('b', 'tt-spark', '<svg viewBox="0 0 40 40"><path d="M20 1l4.2 14.8L39 20l-14.8 4.2L20 39l-4.2-14.8L1 20l14.8-4.2z"/></svg>')); });
    }
    show(list(p));
    spark();

    // ---------- something new: it floats in from in front of the child to its peg, and the GroMonsters look at it ----------
    function look(x, y) {
      (visit.pads || []).forEach(function (pd) {
        var host = pd && pd.h && pd.slot.querySelector('.pad-host'), l = host && pd.h.living && pd.h.living(); if (!l || !l.lookAt) return;
        var r = host.getBoundingClientRect(), b = root.getBoundingClientRect(), k = b.width / 1280 || 1;
        var u = (b.left + x * k - r.left) / r.width, v = (b.top + y * k - r.top) / r.height;
        l.lookAt([Math.max(-1, Math.min(2, pd.h.al_flip ? 1 - u : u)), Math.max(-1, Math.min(2, v))]);
      });
    }
    function busy() { return visit.overlay || visit.resting || root.classList.contains('celebrating'); }
    function swing(e, much, ms) { return move(e, [{ transform: 'rotate(0)' }, { transform: 'rotate(' + much + 'deg)', offset: 0.22 }, { transform: 'rotate(' + -much * 0.8 + 'deg)', offset: 0.55 }, { transform: 'rotate(' + much * 0.35 + 'deg)', offset: 0.8 }, { transform: 'rotate(0)' }], { duration: ms, easing: 'ease-in-out' }); }
    function arrive() {
      var news = waiting(p); if (!news.length) return;
      if (busy()) { later(arrive, 500); return; }
      var first = !Array.isArray(p.treeThings), many = first || news.length > 3, had = list(p).length;
      list(p).forEach(function (t) { delete t.fresh; });
      var added = news.map(function (s, k) { return add(p, s, had + k); });
      added[added.length - 1].fresh = true;
      G.save();
      var all = list(p);
      visit.treeBusy = true;
      G.sfx('spark');
      show(all, added);
      added.forEach(function (t, k) {
        var sp = spots.filter(function (x) { return x.front === t; })[0], e = sp && sp.pic;
        if (calm || !e) return;
        // many at once (his first visit, or a long time away): one short shower from above. A few: one after the other
        if (many) {
          move(e, [{ opacity: 0, transform: 'translateY(-150px) rotate(-14deg)' }, { opacity: 1, transform: 'translateY(6px) rotate(9deg)', offset: 0.6 }, { opacity: 1, transform: 'translateY(0) rotate(-5deg)', offset: 0.8 }, { opacity: 1, transform: 'none' }],
            { duration: 900, delay: Math.min(spots.indexOf(sp), 13) * 70, easing: 'ease-out', fill: 'backwards' });
        } else {
          var dx = 640 - sp.x, dy = 330 - sp.y;
          sp.el.classList.add('is-coming');
          move(e, [{ opacity: 0, transform: 'translate(' + dx + 'px,' + (dy + 90) + 'px) scale(.7)', easing: 'ease-out' },
            { opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.9) rotate(-5deg)', offset: 0.26, easing: 'ease-in-out' }, { opacity: 1, transform: 'translate(' + dx + 'px,' + (dy - 8) + 'px) scale(1.9) rotate(5deg)', offset: 0.5, easing: 'cubic-bezier(.5,0,.3,1)' },
            { opacity: 1, transform: 'none', offset: 0.82, easing: 'ease-out' }, { opacity: 1, transform: 'rotate(8deg)', offset: 0.89 }, { opacity: 1, transform: 'rotate(-4deg)', offset: 0.95 }, { opacity: 1, transform: 'none' }],
            { duration: 2500, delay: k * 700, fill: 'backwards' });
          later(function () { look(640, 330); }, k * 700 + 150);
          later(function () { look(sp.x, sp.y + 40); }, k * 700 + 1500);
        }
      });
      if (many) look(640, 60);
      later(function () {
        tidy(); spark(); visit.treeBusy = false;
        if (!calm && !busy()) (visit.pads || []).forEach(function (pd) { if (pd && pd.h) pd.h.hop(); });
      }, calm ? 0 : many ? 2000 : 2500 + (added.length - 1) * 700);
    }
    later(arrive, 1300);

    // his own things move a little on their threads, three at a time; the painted lanterns hang still
    var turn = 0;
    if (!calm) (function sway() {
      later(function () {
        if (!document.hidden && !visit.overlay && !visit.treeBusy && !visit.resting) {
          var here = spots;
          for (var k = 0; k < Math.min(3, here.length); k++) { var sp = here[(turn += 5) % here.length]; swing(sp.el, 5 + k, 3200 + k * 300); }
        }
        sway();
      }, 1500);
    })();

    // ---------- a tap ----------
    function at(ev) {
      var b = root.getBoundingClientRect(), k = b.width / 1280 || 1, x = (ev.clientX - b.left) / k, y = (ev.clientY - b.top) / k, best = null, near = 46;
      spots.forEach(function (sp) { var d = Math.hypot(sp.x - x, sp.y + 42 - y); if (d < near) { near = d; best = sp; } });
      return best && { sp: best, on: Math.abs(best.x - x) <= 34 && y >= best.y - 6 && y <= best.y + 92 };
    }
    // a GroMonster's room is bigger than it is: a thing gets the tap there only when the finger is right on it. It hangs in
    // front, so that holds where a GroMonster reaches behind it too. Every other button keeps its taps
    function tapped(ev) {
      if (busy() || visit.treeBusy) return;
      var el = ev.target.closest && ev.target.closest('button,[data-act],.panel'), pad = el && el.classList.contains('pad-slot') ? el : null;
      if (el && !pad) return;
      var hit = at(ev); if (!hit || pad && !hit.on) return;
      ev.stopPropagation(); ev.preventDefault();
      open(hit.sp);
    }
    root.addEventListener('click', tapped, true);

    // what it stands for: one task of that skill, asked as in a battle. He answers once. Right: the thing swings and the
    // GroMonsters look. Wrong: the soft sound of a miss, and the answer falls into place. Nothing is won, lost or kept
    function open(sp) {
      var tasks = sp.things.map(function (x) { return told[x.t.id] || taskOf(x.t); }), said = '', n = tasks.length, i = n - 1, ui = null, done = false, over = true, free = true, glad = false, tm = 0, tf = 0;
      if (sp.things.some(function (x) { return x.t.fresh; })) { sp.things.forEach(function (x) { delete x.t.fresh; }); G.save(); spark(); }
      if (!calm) swing(sp.el, 12, 1300);
      G.sfx('pick');
      if (!tasks.some(Boolean)) return;   // nothing to ask: it swings
      var veil = G.el('div', 'ov-veil'), box = G.el('div', 'tt-card panel pop-in'); box.dataset.act = 'tree-card';
      function clear() { clearTimeout(tm); clearTimeout(tf); if (ui) { try { ui.destroy(); } catch (e) { /* gone */ } } ui = null; }
      // the card's own line ends with it. A line of the camp is never touched
      function quiet() { var v = G.voice; if (!said || !v || !v.saying) return; v.unsay(said); if (v.saying(said)) v.stop(); said = ''; }
      function draw() {
        clear(); quiet(); box.innerHTML = ''; over = free = true;
        var x = sp.things[i], s = parse(x.t.id), task = tasks[i], big = dress(G.el('i', 'tt tt-big'), x.pic, 1.5);
        box.appendChild(big);
        box.dataset.step = task ? s.step : '';
        if (task) {
          var line = task.prompt || '', aloud = task.say || line, clip = !!(G.voice && G.voice.has && G.voice.has(aloud)), known = told[x.t.id] === task, head = G.el('div', 'tt-head'), again = G.el('button', 'btn btn-round tt-say', G.icon('speaker')), q = G.el('div', 'bt-prompt h' + (line.length > 34 ? ' is-long' : ''));
          q.textContent = line; again.dataset.act = 'tree-say'; G.tap(again, function () { said = aloud; G.say(aloud, { cut: true }); });
          if (clip) head.appendChild(again);   // only our own voice: a line without a clip is not said, and has no speaker
          head.appendChild(q); box.appendChild(head);
          var tb = G.el('div', 'tt-task'), host = G.el('div', 'bt-task'); tb.appendChild(host); box.appendChild(tb);
          try { ui = G.TaskUI.render(host, task, { solution: null, onAnswer: function (a) { answered(a, task, big); } }); over = free = known; } catch (e) { console.error(e); }
          G.Tree.now = { task: task, ui: ui };   // for the tests
          // one try on each visit: a thing he has answered shows its answer, with nothing left to pick
          if (known && ui) { ui.show(G.Brain.check(task, PROBE[task.ui]).solution); ui.el.classList.add('is-can', 'is-told'); }
          else if (clip) { said = aloud; G.say(aloud); }
        }
        if (n > 1) {
          // the others on this peg, seven at a time round the one he looks at
          var row = G.el('div', 'tt-row'), from = Math.max(0, Math.min(i - 3, n - 7));
          sp.things.slice(from, from + 7).forEach(function (o, j) { var k = from + j, b = G.el('button', 'tt-pick' + (k === i ? ' is-on' : '')); b.dataset.act = 'tree-pick-' + k; b.appendChild(dress(G.el('i', 'tt'), o.pic)); G.tap(b, function () { i = k; draw(); }); row.appendChild(b); });
          box.appendChild(row);
        }
        var x0 = G.el('button', 'btn btn-round ov-close', G.icon('close')); x0.dataset.act = 'tree-close'; G.tap(x0, function () { ctl.close(); }); box.appendChild(x0);
      }
      function answered(a, task, big) {
        if (done || over) return;
        var mine = ui, res = null; over = true; ui.lock(); told[sp.things[i].t.id] = task;
        tf = setTimeout(function () { free = true; }, 1500);   // not with the tap that answered
        try { res = G.Brain.check(task, a); } catch (e) { console.error(e); }
        if (res && res.ok) {
          glad = true; ui.el.classList.add('is-right', 'is-can'); G.sfx('right');
          if (!calm) swing(big, 16, 1500);
          return;
        }
        ui.el.classList.add('is-soft'); G.sfx('miss');
        tm = setTimeout(function () {
          if (done || ui !== mine) return;
          var sol = res && res.solution != null ? res.solution : G.Brain.check(task, PROBE[task.ui]).solution;
          ui.el.classList.remove('is-soft'); ui.show(sol); ui.el.classList.add('is-can');
        }, calm ? 400 : 900);
      }
      var ctl = { el: box, close: function () {
        if (done) return; done = true; clear(); quiet(); veil.remove(); box.remove(); if (visit.overlay === ctl) visit.overlay = null;
        // he could do it: back in the tree the thing swings once more, and the GroMonsters look at it
        if (glad && !off && !calm) { swing(sp.el, 18, 1700); look(sp.x, sp.y + 40); }
      } };
      draw();
      // a tap beside the card closes it; on the card only when there is nothing left to answer
      G.tap(veil, function () { ctl.close(); }, 'none');
      G.tap(box, function (ev) { if (free && !(ev && ev.target.closest && ev.target.closest('button'))) ctl.close(); }, 'none');
      root.appendChild(veil); root.appendChild(box); visit.overlay = card = ctl;
    }
    return { stop: function () { off = true; timers.forEach(clearTimeout); if (card) card.close(); root.removeEventListener('click', tapped, true); }, spots: function () { return spots; } };
  }
  G.Tree = { hang: hang, after: after, proved: proved, HOOKS: HOOKS, PROBE: PROBE, RENAMED: RENAMED, fold: fold };
})();
