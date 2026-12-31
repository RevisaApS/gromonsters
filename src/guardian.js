/* The guardian of each region (2026-12-28), behind its own switch ("Vogtere" on the grown-ups' page, or ?guardian=1; G.isOn in
   core.js). Off: every hook here steps aside, the ways open as they did, and nothing is noted in the save. When a child's team is strong enough for the next region, one big, calm GroMonster of the region he is in shows
   on the map in a round frame with a small shield, near the way on. One longer battle against it, only with skills he has met in that region, opens the way. It is not caught,
   it is no new friend, and it waits for as long as he likes: losing costs nothing.
   Hooks outside this file: battle.js reads o.guardian, map.js calls G.guardian.onMap, core.js has the switch. The rest is
   wrapped here: G.openRegions (the way stays shut until the guardian is beaten), G.applyOutcome (notes the skills he meets
   in each region), the battle screen (params.guardian) and the camp (shows afterwards what the win gave).
   In the save, only while the switch is on: p.guardian = { met: { region: { topic: [steps] } }, who: { region: id },
   won: { region: day }, tries: { region: losses in a row }, seen: { region: 1 } }. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;

  function on() { return G.isOn('guardian'); }

  /* ---- who, where and when ---- */
  function book(p) {
    var b = p.guardian && typeof p.guardian === 'object' ? p.guardian : (p.guardian = {});
    ['met', 'who', 'won', 'tries', 'seen'].forEach(function (k) { if (!b[k] || typeof b[k] !== 'object') b[k] = {}; });
    return b;
  }
  function has(p, k, rid) { return !!(p && p.guardian && p.guardian[k] && p.guardian[k][rid]); }
  function strength(p) { return Math.max(G.teamKraft(p), p.peak | 0); }
  // the region whose guardian holds the way on: the last one before the first region that is shut. null: every region is open
  function holder(p) {
    var next = p && G.nextRegion(p), all = G.regionOrder(), i = all.indexOf(next);
    return next && i > 0 ? { region: all[i - 1], next: next } : null;
  }
  // it stands there once his team is strong enough for the next region: the same moment the region would open without it,
  // so the pace of the world is as before
  function waiting(p) {
    if (!on()) return null;
    p = p || G.profile;
    var h = p && p.introDone ? holder(p) : null;
    return h && !has(p, 'won', h.region) && strength(p) >= G.regions[h.next].need ? h : null;
  }
  // The big, calm ones of each region, the first choice first. Never one on his team and never the grown form of his own
  // first one; the last word is the strongest wild one of the region. The old pictures (?cast=old) have only the later ones.
  var KEEPERS = { bay: ['turtle', 'narli2', 'ondi'], forest: ['treant', 'mosli2', 'kvisti'], volcano: ['rhino', 'kulli2', 'gnisti'],
    snow: ['icedrag', 'kobbi'], swamp: ['boffo', 'lygti'], cave: ['lindworm', 'krysto'] };
  function whoOf(rid, p) {
    function there(id) { var c = G.creatures[id]; return !!c && (G.cast3d || !c.only3d); }
    function his(id) { var c = G.creatures[id]; return p.starter === id || (c.baseOf && p.starter === c.baseOf) || (p.team || []).indexOf(c.baseOf || id) >= 0; }
    var kept = has(p, 'who', rid) ? p.guardian.who[rid] : null;
    if (kept && there(kept)) return kept;
    var wild = Object.keys(G.creatures).filter(function (id) { var c = G.creatures[id]; return c.region === rid && !c.starter && !c.baseOf && there(id); })
      .sort(function (a, b) { return G.wildKraft(b) - G.wildKraft(a) || (a < b ? -1 : 1); });
    var list = (KEEPERS[rid] || []).filter(there).concat(wild);
    return list.filter(function (id) { return !his(id); })[0] || list[0];
  }

  /* ---- the way on stays shut until it is beaten ---- */
  var openPlain = G.openRegions;
  G.openRegions = function (p) {
    if (!on()) return openPlain(p);
    p = p || G.profile; if (!p) return [];
    var tk = G.teamKraft(p), out = [], h;
    if (tk > (p.peak | 0)) p.peak = tk;
    (p.opened || []).forEach(function (o) { var n = G.regions[o] && G.regions[o].need; if (n > (p.peak | 0)) p.peak = n; });
    while ((h = holder(p)) && has(p, 'won', h.region) && G.regions[h.next].need <= p.peak) { p.opened.push(h.next); out.push(h.next); }
    return out;
  };

  /* ---- the skills he has met in each region ---- */
  var TOPICS = ['tal', 'ord', 'logik', 'natur', 'engelsk'];
  function known(power, step) { try { return G.brain.knows(power, step); } catch (e) { return false; } }
  function noteMet(rid, records, p) {
    var m = book(p).met, r = m[rid] || (m[rid] = {});
    (records || []).forEach(function (x) {
      if (!x || !x.step || ['watch', 'slip', 'finish', 'ask'].indexOf(x.kind) >= 0 || TOPICS.indexOf(x.power) < 0 || !known(x.power, x.step)) return;
      var a = r[x.power] || (r[x.power] = []);
      if (a.indexOf(x.step) < 0) a.push(x.step);
    });
  }
  // { topic: [steps] } for the battle: known ones below the step he stands on, so a review moves nothing. Few notes for the
  // region (a save from before the switch, or only his own step noted): then the last ones he knows in each topic as well.
  // own: he knows nothing but the steps he stands on. Then those are asked, and nothing is recorded (reviewBrain)
  var FEW = 4, LAST = 6;
  function skillsOf(rid, p) {
    var noted = (p.guardian && p.guardian.met && p.guardian.met[rid]) || {}, now = G.brain.summary(), out = {}, below = {}, own = {}, n = 0;
    G.brain.topics().forEach(function (w) {
      if (TOPICS.indexOf(w) < 0) return;
      var steps = ((G.Content[w] || {}).steps || []).map(function (s) { return s.id; }), at = steps.indexOf((now[w] || {}).stepId);
      below[w] = steps.slice(0, Math.max(0, at)).filter(function (s) { return known(w, s); });
      out[w] = (noted[w] || []).filter(function (s) { return below[w].indexOf(s) >= 0; }); n += out[w].length;
      if (at >= 0 && known(w, steps[at])) own[w] = [steps[at]];
    });
    Object.keys(out).forEach(function (w) {
      if (n < FEW) below[w].slice(-LAST).forEach(function (s) { if (out[w].indexOf(s) < 0) out[w].push(s); });
      if (!out[w].length) delete out[w];
    });
    return Object.keys(out).length ? out : own;
  }
  // One task from the wanted skills of a topic, by the learning system's own review (brain.fill). fill goes through all he
  // knows in a mixed order and tries each skill up to 90 times, so it is stopped at the first task of a skill that is not
  // wanted and asked again: one task made for each try, not 90 (2026-12-28, Fable's review)
  var TRIES = 300, DRAWS = 30, STOP = {};
  function take(w, list, today, skip) {
    var left = list.slice(), had = {}, t = null, i;
    function refuse(x) {
      var at = left.indexOf(x.step);
      if (at < 0) throw STOP;
      if (!skip || !skip(x)) return false;
      had[x.step] = (had[x.step] | 0) + 1;
      if (had[x.step] >= DRAWS) { left.splice(at, 1); throw STOP; }   // every question of it has been asked in this battle
      return true;
    }
    for (i = 0; i < TRIES && left.length && !t; i++) {
      try { t = G.brain.fill({ power: w, today: today, skip: refuse }); if (!t) break; } catch (e) { if (e !== STOP) throw e; }
    }
    return t;
  }
  // The learning system with one change: it is asked only for reviews (brain.fill) of these skills. The answers go to the
  // child's own record as in every battle. The guardian's own turn shows one of them again, never something new.
  function reviewBrain(skills) {
    var b = Object.create(G.brain), real = G.brain, last = null, now = real.summary();
    function draw(o, only) {
      o = o || {};
      var skip = typeof o.skip === 'function' ? o.skip : null, t = null;
      var order = (skills[o.power] ? [o.power] : []).concat(G.shuffle(Object.keys(skills).filter(function (w) { return w !== o.power; })));
      // a topic with more than one skill never asks the same one twice in a row. o.repeat: when all has been asked, one of
      // them again, marked again as fill does, so it counts nothing
      (o.repeat && skip ? [skip, null] : [skip]).some(function (no) {
        return order.some(function (w) {
          return [last, null].some(function (not) {
            var ok = skills[w].filter(function (s) { return w + s !== not && (!only || only(w, s)); });
            t = ok.length ? take(w, ok, o.today, no) : null;
            if (t && skip && !no && skip(t)) t.again = true;
            return !!t;
          });
        });
      });
      if (t) last = t.power + t.step;
      return t;
    }
    // the step he stands on is only asked when he knows no other, and then it moves nothing
    b.record = function (task, res) { return task && now[task.power] && now[task.power].stepId === task.step ? null : real.record(task && Object.assign({}, task, { visit: true }), res); };   // visit: an answer never moves the step he stands on (brain.js, record)
    b.next = draw;
    b.fill = draw;
    b.teach = function (o) { var t = draw(o); if (t) { t.stretch = true; t.teach = 'missed'; } return t; };
    // the super hit: the hardest skill of the region in that topic
    b.stretch = function (o) {
      var w = o && skills[o.power] ? o.power : Object.keys(skills)[0], steps = ((G.Content[w] || {}).steps || []).map(function (s) { return s.id; });
      var top = (skills[w] || []).slice().sort(function (x, y) { return steps.indexOf(y) - steps.indexOf(x); })[0];
      var t = draw({ power: w }, function (p2, s) { return p2 === w && s === top; }) || draw({ power: w });
      if (t) t.stretch = true;
      return t;
    };
    b.canStretch = function () { return true; };
    b.needsShow = function () { return false; };
    b.shown = function () { return false; };
    b.known = null;   // "catch the mistake" takes any proved skill, and his own sums are no skill of the region: neither is here
    return b;
  }

  /* ---- how long and how hard: the ordinary rules, with a longer bar ----
     An ordinary battle takes 8 or 9 right answers, this one 12 of his first one's hits. It hits as every wild one does now,
     harder after battles won in a row (src/nerve.js), and as there a lost try puts that back. Its power is set so that a team
     that is right 85 times in 100 has a third more than it needs. The harder it hits, the less is spare, down to just enough. */
  var HITS = 12, SPARE = 1.35, KINDER = 0.15;
  function nerveOf(p, team, tries) { return tries ? 1 : G.Nerve.of(p.nerve, G.Nerve.deep(team.map(function (f) { return G.Battle.lifeOf(f.kraft); }))); }
  function measure(team, tries, nerve) {
    var B = G.Battle, R = B.RULES, hit = function (f, s) { return Math.max(1, Math.round(B.lifeOf(f.kraft) * s)); };
    nerve = Math.max(1, +nerve || 1);
    var life = HITS * hit(team[0], R.hit), want = life * (Math.max(1, SPARE / nerve) + KINDER * Math.min(6, tries | 0)), kraft = Math.max(1, team[0].kraft);
    function can(k) {
      return team.reduce(function (sum, f) { return sum + Math.ceil(B.lifeOf(f.kraft) / B.wildDamage(k, nerve)) * (0.85 * hit(f, R.hit) + 0.15 * hit(f, R.helpHit)); }, 0);
    }
    while (kraft > 1 && can(kraft) < want) kraft--;
    if (can(kraft) < want) life = Math.floor(life * can(kraft) / want);   // a very small team: a shorter bar instead
    return { life: life, kraft: kraft, spare: can(kraft) / life };
  }

  /* ---- the battle ---- */
  var ctl = null, screen = G.screens.battle, enterBattle = screen.enter, exitBattle = screen.exit;
  function enter(root, rid) {
    var p = G.profile, h = waiting(p);
    if (!h || h.region !== rid || !G.Battle || !G.Battle.start) { G.go('map'); return; }
    if (G.limitReached()) { G.go('camp'); return; }
    var b = book(p), id = b.who[rid] = whoOf(rid, p), team = G.fighters(p), nerve = nerveOf(p, team, b.tries[rid] | 0), m = measure(team, b.tries[rid], nerve), my = G.screenId, done = false;
    G.save();
    G.guardian.fighting = true;   // film.js draws it larger
    try {
      ctl = G.Battle.start(root, {
        wildId: id, partnerId: G.partnerId(), fighters: team, wildKraft: m.kraft, regionId: rid, mode: 'catch', guardian: { life: m.life }, nerve: nerve,
        comeback: b.tries[rid] > 0, finish: G.isOn('finish') && (G.finish || true), watched: p.watched, onWatched: function () { G.save(); },
        brain: reviewBrain(skillsOf(rid, p)), today: G.today(),
        onDone: function (o) {
          if (done || my !== G.screenId) return;
          done = true; end(o || {}, h);
        }
      });
      dress(root, rid);
    } catch (e) { console.error('guardian', e); G.go('map'); }
  }
  // larger, on a ring of the region's light, and with no power number: its size says it
  function dress(root, rid) {
    var bt = root.querySelector('.bt'), w = root.querySelector('.bt-w'); if (!bt || !w) return;
    bt.classList.add('is-guardian');
    var ring = G.el('i', 'gd-ring'); ring.style.setProperty('--gd', LIGHT[rid] || LIGHT.bay);
    w.insertBefore(ring, w.firstChild);
  }
  function end(o, h) {
    var p = G.profile, b = book(p), won = o.result === 'won' || o.result === 'caught';
    if (won) { b.won[h.region] = G.today(); delete b.tries[h.region]; }
    else if (o.result === 'slipped') b.tries[h.region] = (b.tries[h.region] | 0) + 1;
    try { noteMet(h.region, o.records, p); } catch (e) { console.error(e); }   // its tasks are noted under its own region (apply is the plain one)
    // the win counts as every win does (power and the wins towards each tier). It is booked on his own first one, never on
    // the guardian: it is no wild one he has met, beaten or can pick
    var cel = apply(Object.assign({}, o, { wildId: p.starter, result: won ? 'won' : o.result }), { mode: 'guardian', wildId: p.starter });
    if (won) { pend = { slot: G.slot, cel: Object.assign({}, cel, { opened: [], unlocked: [] }) }; G.go('map', { highlight: cel.opened[0] || h.next, guardianWon: h.region }); }
    else if (o.again && o.result === 'slipped') G.go('battle', { guardian: h.region });
    else G.go('camp', { celebrate: cel });
  }
  screen.enter = function (root, params) { if (params && params.guardian) enter(root, params.guardian); else enterBattle.call(screen, root, params); };
  screen.exit = function () {
    if (ctl) { try { ctl.destroy(); } catch (e) { console.error(e); } ctl = null; }
    G.guardian.fighting = false;
    exitBattle.call(screen);
  };

  var apply = G.applyOutcome;
  G.applyOutcome = function (o, ctx) {
    var c = G.creatures[(o && o.wildId) || (ctx && ctx.wildId)];
    try { if (on() && c && G.profile) noteMet(c.region, o && o.records, G.profile); } catch (e) { console.error(e); }
    return apply(o, ctx);
  };

  /* ---- what the win gave is shown at camp, the next time he comes there ---- */
  var pend = null, camp = G.screens.camp, enterCamp = camp.enter;
  function join(a, c) {
    if (!c) return a;
    var team = (a.team || []).slice();
    (c.team || []).forEach(function (g) {
      var at = team.findIndex(function (x) { return x.id === g.id; });
      if (at < 0) team.push(g); else team[at] = Object.assign({}, g, { from: team[at].from, kraftFrom: team[at].kraftFrom, levelFrom: team[at].levelFrom });
    });
    return Object.assign({}, c, { team: team, teamFrom: a.teamFrom, evolved: a.evolved || c.evolved, evolvedIds: (a.evolvedIds || []).concat(c.evolvedIds || []), grown: (a.grown || []).concat(c.grown || []) });
  }
  camp.enter = function (root, params) {
    var q = pend; pend = null;
    if (q && q.slot === G.slot) params = Object.assign({}, params, { celebrate: join(q.cel, params && params.celebrate) });
    enterCamp.call(camp, root, params);
  };

  /* ---- on the map ---- */
  var LIGHT = { bay: '92,238,255', forest: '170,255,120', volcano: '255,170,72', snow: '190,232,255', swamp: '110,255,214', cave: '214,150,255', sky: '255,232,150' };
  // the middle of its frame on the painted map: beside the road to the next region, where the still shut region has nobody
  var GATE = { forest: [935, 648], volcano: [1214, 334], snow: [888, 350], swamp: [430, 366], cave: [84, 200], sky: [690, 130] };
  var SHIELD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2l8 2.7v6.3c0 5-3.3 8.7-8 10.6-4.7-1.9-8-5.6-8-10.6V4.9z" fill="currentColor"/><path d="M12 5.6v12.6c2.9-1.5 4.8-4 4.8-7.1V7.2z" fill="rgba(0,0,0,.22)"/></svg>';
  function onMap(root, layer, o) {
    if (!on()) return false;
    var p = G.profile, won = o.won && G.unlocked(o.highlight, p) ? { region: o.won, next: o.highlight } : null, h = won || waiting(p);
    if (!h) return false;   // it shows only while its battle is ready
    var a = o.placeOf(h.region, G.regions[h.region]), z = o.placeOf(h.next, G.regions[h.next]);
    var at = o.roadPath && GATE[h.next] ? { x: GATE[h.next][0], y: GATE[h.next][1] } : { x: (a.x + z.x) / 2, y: (a.y + z.y) / 2 + 60 };
    var id = whoOf(h.region, p), first = !won && !has(p, 'seen', h.region);
    var g = G.el('button', 'gd' + (won ? ' is-won' : '') + (first ? ' is-new' : ''));
    g.type = 'button'; g.dataset.act = 'guardian-' + h.region; g.style.setProperty('--gd', LIGHT[h.region]);
    g.style.left = at.x + 'px'; g.style.top = at.y + 'px';
    g.setAttribute('aria-label', G.tx(G.creatures[id].name));
    var body = G.el('span', 'gd-body'); var pic = G.picture(id); body.appendChild(pic); g.appendChild(body); G.fitRound(id, pic.querySelector('img'), pic, 96);
    g.appendChild(G.el('span', 'gd-badge', SHIELD));   // it guards the way
    layer.appendChild(g);
    var gate = layer.querySelector('[data-act="region-' + h.next + '"]');
    if (won) { g.disabled = true; opened(root, g, body, id, at, z, h, o); return true; }
    book(p).seen[h.region] = 1; if (first) G.save();
    var going = false;
    G.tap(g, function () {
      if (going) return; going = true; G.go('battle', { guardian: h.region });
    });
    // his team is strong enough, so the lock no longer tells a number: it points at the one that holds the way
    function nudge(ev) {
      ev.stopImmediatePropagation(); if (ev.type !== 'click') return;
      G.sfx('locked'); g.classList.remove('is-nudged'); void g.offsetWidth; g.classList.add('is-nudged');
    }
    if (gate) { gate.addEventListener('click', nudge, true); gate.addEventListener('pointerenter', nudge, true); }
    if (o.highlight !== h.next) return false;
    G.say(G.t('map.hint')); return true;
  }

  // The way opens: it is glad, a ring of light goes out from it, lights run along the road, the mist lifts (map.js) and it
  // steps aside. Transform and opacity only. Calm motion: the light and the open road at once, nothing moves.
  var LIGHTS = 9;
  function opened(root, g, body, id, at, z, h, o) {
    var my = G.screenId, on = function () { return my === G.screenId; };
    root.classList.add('gd-opening');
    G.say(G.t('guardian.won')); G.sfx('win');
    var poses = G.creaturePoses && G.creaturePoses(id), img = body.querySelector('img');
    if (poses && poses.happy && img) { var im = new Image(); im.onload = function () { if (on()) img.src = im.src; }; im.src = poses.happy; }
    if (G.isStill()) return;
    for (var k = 0; k < 2; k++) { var w = G.el('i', 'gd-wave'); w.style.animationDelay = (0.25 + k * 0.55) + 's'; g.insertBefore(w, body); }
    G.fxCall('confetti', 2200);
    road(at, z, h.next, o).then(function (pts) {
      for (var n = 0; n < LIGHTS && on(); n++) light(root, pts, n);
    });
    G.wait(1500).then(function () { if (on()) { G.sfx('open'); g.classList.add('is-aside'); } });
  }
  // the points of the road from the gate to the next region
  function road(at, z, next, o) {
    var pts = [[at.x, at.y - 10], [z.x, z.y]];
    if (o.roadPath) try {
      var line = document.createElementNS('http://www.w3.org/2000/svg', 'path'); line.setAttribute('d', o.roadPath(next));
      var len = line.getTotalLength(), all = [], near = 0, best = 1e9, k;
      for (k = 0; k <= 60; k++) { var q = line.getPointAtLength(len * k / 60), d = Math.hypot(q.x - at.x, q.y - at.y); all.push([q.x, q.y]); if (d < best) { best = d; near = k; } }
      if (near < 58) pts = [[at.x, at.y - 10]].concat(all.slice(near + 1));
    } catch (e) { console.error(e); }
    return Promise.resolve(pts);
  }
  function light(root, pts, n) {
    var e = G.el('i', 'gd-light'), x = pts[0][0], y = pts[0][1]; e.style.left = x + 'px'; e.style.top = y + 'px'; root.appendChild(e);
    if (!e.animate) { e.remove(); return; }
    e.animate(pts.map(function (p, i) {
      var t = i / (pts.length - 1);
      return { offset: t, opacity: t === 0 || t === 1 ? 0 : 1, transform: 'translate(' + (p[0] - x).toFixed(1) + 'px,' + (p[1] - y).toFixed(1) + 'px) scale(' + (0.7 + 0.6 * Math.sin(Math.PI * t)).toFixed(2) + ')' };
    }), { duration: 1300, delay: 350 + n * 130, easing: 'ease-in-out', fill: 'both' }).onfinish = function () { e.remove(); };
  }

  G.guardian = {
    // what a win over a guardian gave is still to be shown at the camp (the play timer waits for it)
    owed: function () { return !!pend && pend.slot === G.slot; },
    onMap: onMap, waiting: waiting, whoOf: whoOf, skillsOf: skillsOf, measure: measure, reviewBrain: reviewBrain,
    // a try link (src/try.js): straight to the battle or to the win
    open: function (part) {
      var p = G.profile, h = waiting(p);
      if (!h) { G.go('map'); return; }
      if (part === 'battle') G.go('battle', { guardian: h.region });
      else if (part === 'won') { book(p).won[h.region] = G.today(); var list = G.openRegions(p); G.go('map', { highlight: list[0], guardianWon: h.region }); }
      else G.go('map');
    }
  };
})();
