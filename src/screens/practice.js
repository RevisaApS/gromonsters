/* Quick practice: five tasks from one subject, opened from its card on the level page (screens/levels.js). The battle's own
   tasks (src/taskui.js) in the battle's own panel, picked and recorded by the brain, so what he can here he can in a battle too.
   A friend stands above and cheers. A miss: the friend shows how, he follows the light, and the round still counts.
   No opponent, no life, no clock. Check: node test/practice.cjs */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, S = null, ROUNDS = 5, runs = 0;
  var PROBE = { build: [], fill: -1, choice: -1, spell: '', breathe: false, secret: '', match: -1, beats: -1, give: -1, shapes: [], test: -1, strings: -1, steps: [], place: -1 };
  var NEXT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var GONE = { gone: true };

  function voiceOn() { var v = G.voice; return !!(v && v.idle && v.on && v.on()); }
  function saying(text) { try { return !!(G.voice && G.voice.saying && G.voice.saying(text)); } catch (e) { return false; } }
  function unsay(text) { try { if (G.voice && G.voice.unsay) G.voice.unsay(text); } catch (e) { /* voice is optional */ } }
  function solutionOf(task) { try { var r = G.Brain.check(task, PROBE[task.ui]); return r ? r.solution : null; } catch (e) { console.error(e); return null; } }

  // one run of the screen: every wait ends quietly when he leaves (check)
  function run(v) {
    var used = {}, name = 'practice-' + G.today() + '-' + (++runs), waiter = null;
    function check() { if (S !== v) throw GONE; }
    function w(ms) { return G.wait(ms).then(check); }
    function spoken(max) { return voiceOn() ? G.voice.idle(max || 8000).then(check) : Promise.resolve(); }
    function input() { return new Promise(function (res) { waiter = res; }).then(function (a) { check(); return a; }); }
    v.input = function (a) { var f = waiter; waiter = null; if (f) f(a); };
    function seen(t) { return !!(used[t.id] || (t.sig && used[t.sig])); }
    function hop() { v.pic.classList.remove('is-hop'); void v.pic.offsetWidth; v.pic.classList.add('is-hop'); }
    function prompt(text, cls) { v.prompt.textContent = text || ''; v.prompt.className = 'bt-prompt h' + ((text || '').length > 34 ? ' is-long' : '') + (cls ? ' ' + cls : ''); }

    function draw() {
      if (v.power !== 'hjerte') return G.brain.practice({ power: v.power, today: G.today(), battle: name, skip: seen });
      // a story about a feeling needs a picture of the friend in that feeling, as in a battle
      var pre = 'mood:' + v.friend + ':', moods = Object.keys(G.PICS || {}).filter(function (k) { return k.indexOf(pre) === 0; }).map(function (k) { return k.slice(pre.length); });
      return G.brain.practice({ power: 'hjerte', today: G.today(), name: G.creatures[v.friend].name, moods: moods });
    }
    // the story's picture stands beside the friend (as in the battle's heart moment)
    function story(task) {
      v.story.className = 'bt-story'; v.story.innerHTML = ''; v.panel.classList.remove('has-story');
      if (task.power !== 'hjerte') return;
      var s = task.visual || {}, P = G.PICS || {}, id = String(task.id || '').replace(/^hjerte\./, ''), cls = 'is-scene';
      var u = (s.mood && ((G.cast3d && P['mood3d:' + v.friend + ':' + s.mood]) || P['mood:' + v.friend + ':' + s.mood])) || P['scene:' + id];
      if (!u && s.emoji) { u = G.TaskUI.pic(s.emoji); cls = 'is-thing'; }
      if (!u) return;
      var img = new Image(); img.alt = ''; img.draggable = false;
      img.onerror = function () { v.story.className = 'bt-story'; v.panel.classList.remove('has-story'); };
      img.src = u;
      v.story.appendChild(img); v.story.classList.add(cls); void v.story.offsetWidth; v.story.classList.add('is-on'); v.panel.classList.add('has-story');
    }
    function open(task, sol) {
      if (v.ui) v.ui.destroy();
      v.host.innerHTML = '';
      v.ui = G.TaskUI.render(v.host, task, { solution: sol == null ? null : sol, fighter: v.friend, onAnswer: function (a) { v.input(a); } });
      v.phase = sol == null ? 'task' : 'help';
      v.tag.classList.toggle('is-on', sol != null && task.power !== 'hjerte');
    }
    // on when the voice is done, or when he taps the arrow
    async function nextOr(line) {
      var tapped = false, est = Math.max(2200, Math.min(6000, 1300 + 62 * String(line || '').length));
      v.next = function () { tapped = true; };
      for (var at = 0; !tapped && at < 12000; at += 150) { await w(150); if (at >= (voiceOn() ? 1200 : est) && !saying(line)) break; }
      v.next = null;
      if (tapped) unsay(line);
    }
    // the friend shows how, one step at a time: its picture and its words
    async function showHow(task) {
      var steps = (task.how || []).filter(function (s) { return s && (s.text || s.visual); }).slice(0, 3);
      if (!steps.length) return;
      await spoken();
      var pics = G.Think.helpPics(task, steps);
      v.phase = 'how'; v.panel.classList.add('is-how'); hop();
      v.dots.innerHTML = steps.map(function () { return '<span class="bt-dot"></span>'; }).join('');
      for (var i = 0; i < steps.length; i++) {
        [].forEach.call(v.dots.children, function (d, k) { d.classList.toggle('is-on', k <= i); });
        v.howVis.innerHTML = ''; v.how.classList.toggle('has-vis', !!pics[i]);
        v.howVis.classList.toggle('is-wide', !!pics[i] && pics[i].type === 'figs' && (pics[i].items || []).length > 1);
        if (pics[i]) G.TaskUI.visual(v.howVis, pics[i], { fighter: v.friend });
        v.howText.textContent = G.Think.helpText(steps[i], pics[i]);
        v.how.classList.remove('is-step'); void v.how.offsetWidth; v.how.classList.add('is-step');
        v.line = steps[i].say || steps[i].text; G.say(v.line);
        await nextOr(v.line);
      }
      v.phase = 'busy'; v.panel.classList.remove('is-how');
    }

    // one round; true when he had it right at once
    async function round(task) {
      var first = true, sol = null, tries = 0, aloud = task.say || task.prompt, from = 0, ms = 0, heart = task.power === 'hjerte', why = '';
      v.task = task; v.panel.className = 'bt-panel panel pr-panel pow-' + task.power + (heart ? ' is-heart' : '');
      prompt(task.prompt); story(task);
      if (task.first) { first = false; sol = solutionOf(task); await showHow(task); }   // new to him: he is shown it first
      open(task, sol);
      v.line = aloud; G.say(aloud);
      // how long he takes, from when the question has been said (brain.record, by heart). Nothing on the screen depends on it
      (function heard() { if (S !== v || from) return; if (saying(aloud)) setTimeout(heard, 100); else from = G.nowMs(); })();
      for (;;) {
        var a = await input(), res = null;
        if (first) ms = from ? Math.max(0, G.nowMs() - from) : 0;
        from = from || 1;
        if (task.ui === 'breathe') res = { ok: true };
        else try { res = G.Brain.check(task, a); } catch (e) { console.error(e); res = { ok: false }; }
        try { if (G.feedback && G.feedback.answered) G.feedback.answered(task, a, res.solution, res.ok); } catch (e) { /* never stops the round */ }
        if (res.ok) break;
        tries++; first = false; v.phase = 'busy';
        unsay(aloud); if (why) unsay(why);   // the help starts now, not when the question has been read out
        sol = res.solution != null ? res.solution : solutionOf(task);
        v.ui.lock(); v.ui.el.classList.add('is-soft'); G.sfx(heart ? 'tap' : 'miss');
        await w(500);
        if (heart) {   // never "wrong": why the kinder choice is kind, then he picks again
          why = ((task.how || [])[0] || {}).text || G.t('b.kinder');
          if (task.key && task.key.topic === 'feel') why = G.t('b.feelToo') + ' ' + why;
          prompt(why, 'is-why'); v.line = why; G.say(why);
          await w(1500);
        } else if (tries === 1 && !task.first) await showHow(task);
        await spoken();
        open(task, sol);
        if (!heart && tries === 1) G.say(G.t('b.follow') + '.');
        v.line = heart ? why : aloud;
        if (tries >= 3) { v.phase = 'busy'; v.tag.classList.remove('is-on'); v.ui.lock(); v.ui.show(sol); await w(1400); break; }   // the friend does it with him
      }
      v.phase = 'busy'; v.tag.classList.remove('is-on');
      unsay(aloud); if (why) unsay(why);
      v.ui.lock(); v.ui.el.classList.add('is-right');
      G.sfx('right'); hop();
      if (task.first) {
        G.brain.shown(task);
        G.brain.recordGame({ game: false, topic: v.power, clean: false, today: G.today() });   // he followed the light: it counts as effort
      } else G.brain.record(task, { ok: true, firstTry: first && !task.again, helped: !first, today: G.today(), ms: ms });
      G.save();
      return first;
    }

    (async function () {
      while (v.done < ROUNDS) {
        var task = draw();
        if (!task || !task.ui) { G.go(v.back); return; }
        used[task.id] = 1; if (task.sig) used[task.sig] = 1;
        if (v.log) v.log.ask();
        var clean = await round(task);
        if (v.log) v.log.round({ slips: clean ? 0 : 1, hinted: !clean });
        v.stars.children[v.done].classList.add('on'); v.done++;
        await w(900); await spoken(4000);
      }
      if (v.log) v.log.end(true);
      v.over = true; v.ui.destroy(); v.ui = null; v.task = null;
      v.panel.remove(); v.story.remove(); v.pic.remove();
      G.playEnd(v.root, G.smallFriends(5), function () { G.go('practice', { power: v.power, back: v.back, again: true }); });
    })().catch(function (e) { if (e !== GONE) { console.error(e); if (S === v) G.go(v.back); } });
  }

  G.screens.practice = {
    enter: function (root, params) {
      params = params || {};
      if (!G.profile || !G.brain) { G.go('title'); return; }
      var power = G.powers[params.power] ? params.power : 'tal', back = params.back || 'levels', list = G.smallFriends(5);
      var base = list[Math.floor(Math.random() * list.length)] || 'mosli';
      var v = S = { root: root, power: power, back: back, friend: G.formId(G.profile, base), done: 0, phase: 'busy', ui: null, task: null, line: '',
        log: G.miniLog ? G.miniLog('practice-' + power, { back: back, grade: G.profile.grade | 0, again: !!params.again }) : null };
      G.music('camp');
      root.appendChild(G.el('div', 'bg ' + (G.fireCamp() ? 'bg-camp-fire' : G.screensNew ? 'bg-camp-new' : 'bg-camp')));
      root.appendChild(G.el('div', 'gs-shade'));
      v.pic = G.el('div', 'pr-friend'); v.pic.appendChild(G.picture(v.friend)); root.appendChild(v.pic);
      v.story = G.el('div', 'bt-story'); root.appendChild(v.story);
      v.stars = G.playStars(root, ROUNDS);
      v.panel = G.el('div', 'bt-panel panel pr-panel pow-' + power); root.appendChild(v.panel);
      var head = G.el('div', 'bt-head'), speak = G.el('button', 'btn btn-round bt-speak', G.icon('speaker')), body = G.el('div', 'bt-body');
      v.prompt = G.el('div', 'bt-prompt h'); v.tag = G.el('div', 'bt-tag', G.t('b.follow')); v.host = G.el('div', 'bt-task');
      speak.type = 'button'; speak.dataset.act = 'practice-say'; speak.setAttribute('aria-label', G.t('b.again'));
      G.tap(speak, function () { if (v.line) G.say(v.line, { cut: true }); }, 'none');
      head.appendChild(G.el('span', 'bt-powchip', G.powers[power].icon)); head.appendChild(speak); head.appendChild(v.prompt); head.appendChild(v.tag);
      body.appendChild(v.host); v.panel.appendChild(head); v.panel.appendChild(body);
      v.how = G.el('div', 'bt-how'); v.howVis = G.el('div', 'bt-how-vis'); v.howText = G.el('div', 'bt-how-text'); v.dots = G.el('div', 'bt-how-dots');
      var main = G.el('div', 'bt-how-main'), on = G.el('button', 'btn btn-green btn-round bt-how-next', NEXT);
      on.type = 'button'; on.dataset.act = 'how-next'; on.setAttribute('aria-label', G.t('b.next'));
      G.tap(on, function () { if (v.next) v.next(); });
      main.appendChild(v.howText); main.appendChild(v.dots);
      v.how.appendChild(v.howVis); v.how.appendChild(main); v.how.appendChild(on); v.panel.appendChild(v.how);
      G.homeButton(root, function () { G.go(back); });
      run(v);
    },
    exit: function () {
      var v = S; if (!v) return;
      S = null;
      if (v.log) v.log.end(false);
      if (v.ui) { try { v.ui.destroy(); } catch (e) { /* gone */ } }
      if (G.voice && G.voice.stop) G.voice.stop();
    }
  };
  // for the tests: where he is, and the robot's hand (it presses the task's own buttons)
  G.practice = {
    rounds: ROUNDS,
    state: function () { return S && { power: S.power, phase: S.phase, done: S.done, over: !!S.over, task: S.task }; },
    solution: function () { return S && S.task ? solutionOf(S.task) : null; },
    answer: function (a) { if (S && S.ui) S.ui.answer(a); }
  };
})();
