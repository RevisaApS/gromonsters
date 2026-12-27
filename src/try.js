/* Try links, for Steve's reviews: ?try=<name> opens one part of the game straight away, with no player to make first.
   ?try=list (or a name this file does not know) shows every part as a list. Names: PARTS below.
   Only on this Mac: core.js reads the address and sets G.trying on localhost alone, so the published game ignores it.
   A try link plays a made-up child held in memory. It never reads or writes the saved players, and sends no play data.
   Other switches still work next to it (?look=film&try=bay), and the same link on another build's port shows that
   build's version of the same part. New part to show: add a line to PARTS (test/try-links.cjs opens every one). */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  /* grade: the child's class. tal: the maths step he stands on, with every step up to it known and shown.
     nearly: one more right answer moves him up. only: the topics that are on (all when left out).
     go: the screen. battle: the params for G.screens.battle; streak 3 brings the super hit offer at once, wildFirst
     lets the wild one take the first turn. */
  var PARTS = {
    bay: { title: 'A battle in the bay', look: 'The bay, the two fighters, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'crabbi' } },
    forest: { title: 'A battle in the forest', look: 'The forest, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'elko' } },
    'super': { title: 'The super hit', look: 'Say yes to the super hit and answer right. The offer comes at once.',
      grade: 1, tal: 't46', only: ['tal'], battle: { wildId: 'crabbi', streak: 3 } },
    wild: { title: 'The wild one\'s turn', look: 'The wild one goes first and works a task while you watch.',
      grade: 1, tal: 't10', battle: { wildId: 'crabbi', wildFirst: true } },
    maths: { title: 'More maths in every battle', look: 'Elko is a Danish wild one. Count how many of your own tasks are maths: about 2 of 3.',
      grade: 1, tal: 't10', battle: { wildId: 'elko' } },
    gate: { title: 'Past his own class', look: 'Answer the first task right. The wild one then shows the first class 2 step, and you get it next.',
      grade: 1, tal: 't10', nearly: true, only: ['tal'], battle: { wildId: 'elko' } },
    tables: { title: 'The first times tables', look: 'Answer the first task right. The wild one then shows the 2, 5 and 10 tables, and you get them next.',
      grade: 1, tal: 't35', nearly: true, only: ['tal'], battle: { wildId: 'elko' } },
    step: { title: 'One maths step at a time', look: 'The Tal row on the grown-ups\' page says which step the child is on.',
      grade: 1, tal: 't10', go: 'parent' },
    'class': { title: 'Moved up a class', look: 'This child is in class 0. Tap 1 in the Tal row and see which step he lands on.',
      grade: 0, tal: 't41', go: 'parent' }
  };

  function makeChild(part) {
    var p = G.newProfile({ grade: part.grade, starter: 'mosli' });
    p.name = 'Test'; p.introDone = true;
    p.xp.mosli = 9; // power 10: the forest is open and a battle lasts a few turns
    G.openRegions(p);
    var ids = G.Content.tal.steps.map(function (s) { return s.id; }), at = Math.max(0, ids.indexOf(part.tal)), st = G.brain.toJSON(), tal = st.p.tal;
    tal.si = at; tal.sid = ids[at]; tal.a = 40;
    tal.ft = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1]; // his last answers, for the grown-ups' page
    tal.c = tal.c || {}; tal.h = tal.h || {}; st.sh = st.sh || {};
    st.sh.tal = {}; // the steps the wild one has shown him
    ids.forEach(function (id, i) { if (i <= at) { tal.c[id] = 3; st.sh.tal[id] = 1; } });
    // the super hit is only offered when the wild one has shown him the step above
    if (part.battle && part.battle.streak && ids[at + 1]) st.sh.tal[ids[at + 1]] = 1;
    if (part.nearly) { tal.pl = 12; tal.h[ids[at]] = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1]; }
    st.cb = [];
    p.brain = st; G.createBrain();
    if (part.only) part.only.forEach(function (id) { G.brain.setTopic(id, true); });
    if (part.only) G.brain.topicList().forEach(function (t) { if (part.only.indexOf(t.id) < 0) G.brain.setTopic(t.id, false); });
    G.save();
  }

  // The brain mixes in a review task now and then. When one more right answer is the point (nearly), the first task is
  // drawn again until it is from his own step. Only this page's brain changes, and only for its first task.
  function ownStepFirst(id) {
    var brain = G.brain, next = brain.next;
    brain.next = function (o) {
      brain.next = next;
      var t = next.call(brain, o);
      for (var i = 0; i < 60 && t && t.step !== id; i++) t = next.call(brain, o);
      return t;
    };
  }

  function open(part) {
    makeChild(part);
    if (part.nearly) ownStepFirst(part.tal);
    if (part.battle) G.go('battle', Object.assign({ regionId: G.creatures[part.battle.wildId].region, mode: 'catch' }, part.battle));
    else G.go(part.go);
  }

  function hrefFor(name) {
    var q = new URLSearchParams(location.search); q.set('try', name);
    return location.pathname + '?' + q.toString();
  }

  // The card before the part. The browser plays no sound until the first tap, so the part starts on a tap.
  G.screens['try'] = {
    enter: function (root) {
      var part = Object.prototype.hasOwnProperty.call(PARTS, G.trying) ? PARTS[G.trying] : null;
      root.appendChild(G.el('div', 'bg pa-bg'));
      var box = G.el('div', 'try-card panel');
      box.lang = 'en';
      box.appendChild(G.el('h1', 'h', part ? part.title : 'What do you want to try?'));
      if (part) {
        box.appendChild(G.el('p', '', part.look));
        var b = G.el('button', 'btn btn-gold try-start', 'Start'); b.type = 'button'; b.dataset.act = 'try-start';
        G.tap(b, function () { open(part); });
        box.appendChild(b);
        var all = G.el('a', 'try-all', 'All parts'); all.href = hrefFor('list'); box.appendChild(all);
      } else {
        var ul = G.el('div', 'try-list');
        Object.keys(PARTS).forEach(function (k) { var a = G.el('a', 'btn', PARTS[k].title); a.href = hrefFor(k); a.dataset.act = 'try-' + k; ul.appendChild(a); });
        box.appendChild(ul);
      }
      root.appendChild(box);
    },
    exit: function () {}
  };
  G.TRY_PARTS = Object.keys(PARTS);
})();
