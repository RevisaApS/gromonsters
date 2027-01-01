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
     lets the wild one take the first turn, friendFirst opens straight at the friendship story. mood: draws the first
     friendship story in that feeling and honours &wild=<id> in the address. cast: '3d' turns the 3D cast on through
     the address. world: every region is open and these wild ones are friends; met: seen, not caught; beaten: beaten
     today, so camp offers them as today's friend. line: the number line fight (src/numline.js) with a team of three;
     turns: the line as every other turn of an ordinary battle. all: every creature in G.creatures caught, with grown starter forms for the Gromodex.
     timer: the play timer is set, with this many minutes left (src/screens/timeup.js).
     card: the feedback card opens by itself once his first task is up. notes: made-up notes are ready on the grown-ups' page (src/feedback.js). */
  var PARTS = {
    'timer': { title: 'The play timer: 10 minutes left', look: 'The clock at the top left. Go to the map, a battle or a small game: it comes along, and nothing is shut.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo'], team: ['mosli', 'elko', 'kobbi'], timer: 9, go: 'camp' },
    'timer-soon': { title: 'The play timer: soon a break', look: 'Wait about ten seconds: the clock turns amber, "Snart pause" shows for five seconds, and there is a soft chime.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo'], team: ['mosli', 'elko', 'kobbi'], timer: 5.1, go: 'camp' },
    'timer-done': { title: 'The play timer: time is up', look: 'Wait about ten seconds. Then tap +5 min. and you are back in the camp. The gear at the top right is the way to the grown-ups\' page.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo'], team: ['mosli', 'elko', 'kobbi'], timer: .03, go: 'camp' },
    'timer-parent': { title: 'The play timer on the grown-ups\' page', look: 'At the right: set a time, give 15 minutes more, or stop the timer.',
      grade: 1, tal: 't10', timer: 8, go: 'parent', tab: 'steer' },
    'pixar-bakeoff': { title: 'Pixar 3D bake-off: Narli & Mosli', look: 'Side-by-side before vs after battle test for Pixar Narli (Koralbugten) and Mosli (Gammelskoven) with live FPS counter and synchronized Attack, Hit, Hop and Happy triggers.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', go: 'bakeoff' },
    'camp-home-games': { title: 'The waffle and the bridge in the camp', look: 'Tap the toys by the fire. The waffle (from class 1) and the bridge (from class 2) stand with the other small games, and playing each to its end counts towards its trophy in the tent.',
      cast: '3d', screens: 'new', grade: 2, tal: 't14', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'elko', 'kobbi'], go: 'camp' },
    'new-waffle': { title: 'Share the waffle (a test)', look: 'Draw a finger along a line to break the waffle. Not the same on both plates? Break a piece again with a short pull, or press, hold and move one over. Five waffles.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'new-bridge': { title: 'Build the bridge (a test)', look: 'Pull the tape across the gap and read the number. Drag the saw to the same number on the log, then rub it up and down. Try too short and too long as well. Five bridges.',
      cast: '3d', screens: 'new', grade: 2, tal: 't14', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'elko', null], go: 'bridge' },
    'camp-win': { title: 'The camp right after a win', look: 'The team\'s power comes down at the top and counts up. The newest friend sits on the grass by the fire. Tap it, or the one that fights: its card opens.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['crabbi', 'elko', 'kobbi', 'rimo'], team: ['mosli', 'crabbi', 'elko'], opened: ['bay', 'forest'], won: 3, go: 'camp' },
    'waffle-early': { title: 'The waffle, early in class 1', look: 'The same game for a child who works with numbers to 10: small waffles, 4 to 10 squares.',
      cast: '3d', screens: 'new', grade: 1, tal: 't06', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-step-1': { title: 'The waffle, step 1: uneven', look: 'The first harder step: the middle is wrong, so count the squares. Two right in a row go on to the next step, two bad breaks in one waffle go back.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', waffle: 2, friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-step-2': { title: 'The waffle, step 2: one friend already has some', look: 'The second: what is on the plate counts too. Two right in a row go on to the next step, two bad breaks in one waffle go back.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', waffle: 3, friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-step-3': { title: 'The waffle, step 3: uneven, and one has some', look: 'The third: both at once. Two right in a row go on to the next step, two bad breaks in one waffle go back.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', waffle: 4, friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-step-4': { title: 'The waffle, step 4: three friends', look: 'The fourth: at least two breaks. Two right in a row go on to the next step, two bad breaks in one waffle go back.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', waffle: 5, friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-step-5': { title: 'The waffle, step 5: three friends, uneven or one has some', look: 'The last and hardest. Two right in a row go on to the next step, two bad breaks in one waffle go back.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', waffle: 6, friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'waffle-class-2': { title: 'The waffle in class 2', look: 'A child in class 2 who never played it starts at the first harder step: uneven waffles.',
      cast: '3d', screens: 'new', grade: 2, tal: 't13', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'waffle' },
    'bridge-early': { title: 'The bridge with small numbers', look: 'A child in class 2 whose maths is still at numbers to 10: wide steps, and the tape and the log stop at 10.',
      cast: '3d', screens: 'new', grade: 2, tal: 't06', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'bridge' },
    'bridge-class-3': { title: 'The bridge in class 3', look: 'Longer gaps, 16 to 26. Only every fifth mark has its number, so he counts on from it.',
      cast: '3d', screens: 'new', grade: 3, tal: 't23', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'kobbi', 'rimo'], go: 'bridge' },
    'new-camp-3d': { title: 'The touchable camp (a test)', look: 'Touch everything. Tap a small one on the bench and it fights. Tap the bench to choose all three, the book, the tent. &day=7 and &day=30 in the address show it later on.', cast: '3d', grade: 1, tal: 't10', friends: ['kobbi', 'rimo', 'crabbi', 'elko', 'lovi', 'paddo', 'gnisti', 'boblo', 'kvisti'], team: ['mosli', 'crabbi', 'elko'], sounds: true, go: 'camp3d' },
    bay: { title: 'A battle in the bay', look: 'The bay, the two fighters, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'crabbi' } },
    forest: { title: 'A battle in the forest', look: 'The forest, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'elko' } },
    volcano: { title: 'A battle at the volcano', look: 'The lava, the embers, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'glodi' } },
    snow: { title: 'A battle in the snow', look: 'The falling snow, the northern light, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'rimo' } },
    cave: { title: 'A battle in the cave', look: 'The crystals, the light from the opening, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'glimra' } },
    sky: { title: 'A battle in the sky', look: 'The clouds, the floating rocks, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'tordi' } },
    swamp: { title: 'A battle in the swamp', look: 'The glowing mushroom, the fireflies, and how the task comes forward on your turn.',
      grade: 1, tal: 't10', battle: { wildId: 'paddo' } },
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
    level: { title: 'The child\'s own level', look: 'The star with the number at camp, after two weeks of play. Tap it to see his stars, class by class.',
      grade: 1, tal: 't06', played: 14, go: 'camp' },
    stars: { title: 'All his stars', look: 'A child who began in class 0 and moved up fast. Every star he earned is on the page, also from the lowest classes.',
      grade: 0, tal: 't25', stars: true, go: 'levels', view: 'stars' },
    cards: { title: 'The four subjects', look: 'A card for each subject: level, stars, its small games, and five quick tasks. Tap the stars to see every star. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', played: 14, go: 'levels' },
    'practice-tal': { title: 'Five quick maths tasks', look: 'Five tasks, then the bar fills. Answer one wrong: the friend shows how.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', go: 'practice', power: 'tal' },
    'practice-ord': { title: 'Five quick Danish tasks', look: 'Five tasks, then the bar fills. Answer one wrong: the friend shows how.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', go: 'practice', power: 'ord' },
    'practice-logik': { title: 'Five quick patterns', look: 'Five tasks, then the bar fills. Answer one wrong: the friend shows how.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', go: 'practice', power: 'logik' },
    'practice-trivsel': { title: 'Five quick Trivsel tasks', look: 'Five small stories about being a good friend, then the bar fills.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', go: 'practice', power: 'hjerte' },
    goals: { title: 'What school expects', look: 'The grown-ups\' page: pick a topic and a class, and see what holds and what it takes to pass.',
      grade: 1, tal: 't06', played: 14, go: 'parent', tab: 'goals' },
    levelup: { title: 'Going up a level', look: 'Answer the first task right and win. The card at the end shows his new level.',
      grade: 1, tal: 't06', proves: true, only: ['tal'], battle: { wildId: 'crabbi' } },
    hard: { title: 'The opponent shows what is hard', look: 'This child keeps missing minus. The opponent goes first and works one slowly, with the whole explanation.',
      grade: 1, tal: 't46', hard: 't07', only: ['tal'], battle: { wildId: 'crabbi', wildFirst: true } },
    onlymaths: { title: 'Only maths', look: 'A battle against Boblo, whose own subject is Danish. With only maths chosen, every task is maths. The choice is on the grown-ups\' page, Læring.',
      grade: 1, tal: 't07', only: ['tal'], battle: { wildId: 'boblo', wildKraft: 4 } },
    subjects: { title: 'Choose a subject', look: 'Grown-ups\' page: tap Kun matematik. The others wait with everything the child has learnt.',
      grade: 1, tal: 't43', played: 12, go: 'parent', tab: 'steer' },
    grownups: { title: 'The grown-ups\' page', look: 'Four made-up children. See what is new and what is hard, tap a step to see its task, and choose what to practise most.',
      family: true, go: 'parent', tab: 'overview' },
    everyone: { title: 'All players side by side', look: 'For a teacher: how far each child is, and who is stuck on what. Tap a child to see more.',
      family: true, go: 'parent', tab: 'all' },
    practise: { title: 'Practise one thing most', look: 'The grown-up picked the clock. The opponent shows it first, then about every other task is about it.',
      grade: 1, tal: 't10', focus: 't18', only: ['tal'], battle: { wildId: 'crabbi', wildFirst: true } },
    comeback: { title: 'A comeback', look: 'This child lost to Crabbi last time. Win now, and see the card at the end.',
      grade: 1, tal: 't06', lostTo: 'crabbi', only: ['tal'], battle: { wildId: 'crabbi' } },
    lose: { title: 'A battle that can be lost', look: 'This child has won 14 in a row, so Crabbi hits hard. See if you can still win. If not, try again: then it is kinder.',
      grade: 1, tal: 't06', nerve: 14, friends: ['boblo', 'elko'], team: ['mosli', 'boblo', 'elko'], only: ['tal'], battle: { wildId: 'crabbi' } },
    chest: { title: 'The chest with three locks', look: 'Tap cards that together make the number on the chest. Every lock needs a new way. This child is in class 1.',
      grade: 1, tal: 't10', go: 'chest' },
    chest0: { title: 'The chest, class 0', look: 'Small numbers with dots to count. Tap the GroMonster for help.',
      grade: 0, tal: 't04', go: 'chest' },
    chest2: { title: 'The chest, class 2', look: 'Tens and fives that make 50 or 100.',
      grade: 2, tal: 't14', go: 'chest' },
    chest3: { title: 'The chest, class 3', look: 'The same chest with times instead of plus.',
      grade: 3, tal: 't25', go: 'chest' },
    'ask-count': { title: 'Your turn to ask, counting', look: 'The first kind for the youngest: pick a card of dots, the opponent says how many. Is it right?',
      grade: 0, tal: 't03', ask: true, askKind: 5, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    'ask-more': { title: 'Your turn to ask, more or fewer', look: 'For the youngest: pick two groups of things, the opponent says which there is most of, or fewest. Is it right?',
      grade: 0, tal: 't52', ask: true, askKind: 7, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    'ask-five': { title: 'Your turn to ask, plus to 5', look: 'The same with small plus sums.',
      grade: 0, tal: 't04', ask: true, askKind: 4, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    ask0: { title: 'Your turn to ask, class 0', look: 'You make the sum, the opponent answers. Is it right?',
      grade: 0, tal: 't04', ask: true, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    ask: { title: 'Your turn to ask', look: 'You make a sum for the opponent from two cards. It answers, and you say if it is right. Catch it in a mistake and its hit is stopped.',
      grade: 1, tal: 't07', ask: true, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    ask2: { title: 'Your turn to ask, class 2', look: 'The same with tens and ones.',
      grade: 2, tal: 't14', ask: true, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    ask3: { title: 'Your turn to ask, class 3', look: 'The same with times.',
      grade: 3, tal: 't20', ask: true, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    finish: { title: 'Finish it', look: 'The opponent explains a task and stops before the answer. You find it. A right answer makes its hit half as hard.',
      grade: 1, tal: 't07', finish: true, only: ['tal'], battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    mistake: { title: 'Catch the mistake', look: 'The opponent goes first and gives an answer. Is it right? Tap the tick or the cross. When you judge right, its hit is only half as hard.',
      grade: 1, tal: 't07', slips: true, battle: { wildId: 'elko', wildFirst: true, wildKraft: 14 } },
    newreading: { title: 'New reading tasks', look: 'Read a word, a sentence, two clues or a small story, and pick what fits. Class 0 first, class 3 last.',
      grade: 1, tal: 't10', tour: ['o17', 'o18', 'o19', 'o20', 'o21', 'o22'], battle: { wildId: 'boblo', wildKraft: 14 } },
    newmaths: { title: 'New maths tasks', look: 'Biggest number, bar chart, halves and doubles, ruler, chance and rounding. Class 0 first, class 3 last.',
      grade: 1, tal: 't10', tour: ['t58', 't52', 't54', 't53', 't55', 't56', 't57'], battle: { wildId: 'elko', wildKraft: 14 } },
    newpuzzles: { title: 'New puzzles', look: 'Which one belongs, two clues, and three friends in order.',
      grade: 1, tal: 't10', tour: ['l15', 'l16', 'l17'], battle: { wildId: 'crabbi', wildKraft: 14 } },
    'class': { title: 'Moved up a class', look: 'This child is in class 0. Tap 1 in the Tal row and see which step he lands on.',
      grade: 0, tal: 't41', go: 'parent', tab: 'steer' },
    '3d-bay': { title: '3D cast: a battle in the bay', look: 'The bay with the 3D cast: Mosli and Crabbi in motion, attacks and faces.',
      cast: '3d', grade: 1, tal: 't10', battle: { wildId: 'crabbi' } },
    '3d-hit': { title: '3D cast: a hit', look: 'Answer right to hit Crabbi and see its surprised picture. Crabbi then takes its turn (tap the arrow to skip ahead) and strikes Mosli to show the same on Mosli.',
      cast: '3d', grade: 1, tal: 't10', battle: { wildId: 'crabbi' } },
    '3d-narval': { title: '3D cast: Narval', look: 'Answer right to hit Crabbi with Narval. Crabbi then takes its turn (tap the arrow to skip ahead) and strikes Narval.',
      cast: '3d', grade: 1, tal: 't10', starter: 'narli2', battle: { wildId: 'crabbi' } },
    '3d-forest': { title: '3D cast: a battle in the forest', look: 'The forest with the 3D cast: Mosli and Elko.',
      cast: '3d', grade: 1, tal: 't10', battle: { wildId: 'elko' } },
    '3d-super': { title: '3D cast: the super hit', look: 'Say yes to the super hit and answer right to see the 3D cast in a big hit.',
      cast: '3d', grade: 1, tal: 't46', only: ['tal'], battle: { wildId: 'crabbi', streak: 3 } },
    '3d-starters': { title: '3D cast: pick a starter', look: 'Skip the name and pick a class to see Mosli, Kulli and Narli in 3D.',
      cast: '3d', go: 'setup' },
    '3d-all': { title: '3D cast: the whole Gromodex', look: 'Every GroMonster in colour, with the 3D pictures and grown starter forms. Tap any one for its card.',
      cast: '3d', grade: 1, tal: 't10', go: 'dex', all: true },
    '3d-sad': { title: '3D cast: the friendship story, sad', look: 'Crabbi in the friendship story, sad. Add &wild=<id> for another wild one.',
      cast: '3d', grade: 1, tal: 't10', mood: 'sad', battle: { wildId: 'crabbi', friendFirst: true } },
    '3d-scared': { title: '3D cast: the friendship story, scared', look: 'Boblo in the friendship story, scared. Add &wild=<id> for another wild one.',
      cast: '3d', grade: 1, tal: 't10', mood: 'scared', battle: { wildId: 'boblo', friendFirst: true } },
    'tiers': { title: 'Tiers: the Gromodex', look: 'Every GroMonster has one sign: a pebble is common, a diamond rare, a crystal epic, a crown legendary. Tap one to read its tier. The dark ones are not met yet.',
      cast: '3d', grade: 1, tal: 't10', go: 'dex', world: ['crabbi', 'boblo', 'ondi', 'lovi', 'elko', 'glodi', 'gnisti', 'rimo', 'paddo', 'glimra', 'tordi'], met: ['kobbi', 'lygti'] },
    'tiers-friend': { title: 'Tiers: a new friend', look: 'Pick a rare, an epic or a legendary one as today\'s friend and see how it joins the camp.',
      cast: '3d', grade: 1, tal: 't10', go: 'camp', world: ['crabbi', 'elko'], beaten: ['kobbi', 'glimra', 'tordi'] },
    'tiers-battle': { title: 'Tiers: a legendary one steps in', look: 'Tordi, a legendary one, steps into the battle with its light behind it.',
      cast: '3d', grade: 1, tal: 't10', battle: { wildId: 'tordi' } },
    'tiers-map': { title: 'The map: a legendary one is out', look: 'It took 120 wins. It becomes a friend when he has beaten it on three different days. Its yellow number says he may lose.',
      cast: '3d', grade: 1, tal: 't10', go: 'map', world: ['crabbi', 'boblo', 'ondi', 'lovi', 'rimo', 'kobbi', 'paddo', 'lygti', 'glimra', 'krysto', 'lunni'], trail: 120, days: 1, strong: ['mosli', 'rimo', 'boblo'] },
    'tiers-near': { title: 'The map: a legendary one is near', look: 'Every win counts, also from day to day. At 120 the legendary one comes out. Nothing on the map shows the count.',
      cast: '3d', grade: 1, tal: 't10', go: 'map', world: ['crabbi', 'boblo', 'ondi', 'lovi', 'rimo', 'kobbi', 'paddo', 'lygti', 'glimra', 'krysto', 'lunni'], trail: 96 },
    'tiers-strong': { title: 'The map: one that is far too strong', look: 'A small team and a legendary one: its number is red. Tap it.',
      cast: '3d', grade: 1, tal: 't10', go: 'map', world: ['crabbi', 'boblo', 'ondi', 'lovi', 'rimo', 'kobbi', 'paddo', 'lygti', 'glimra', 'krysto', 'lunni'], trail: 120 },
    'tiers-epic': { title: 'The map: an epic one is out', look: 'All the common ones are friends, so they come out to train (the paw). An epic one has come.',
      cast: '3d', grade: 1, tal: 't10', go: 'map', world: ['crabbi', 'boblo', 'ondi', 'lovi', 'elko', 'kvisti', 'glodi', 'gnisti', 'rimo'], trail: 60, strong: ['mosli', 'rimo', 'boblo'] },
    'new-friend': { title: 'A new friend', look: 'The tier reveal, then the two meet in the forest and become friends. Add &wild=<id> for another one.',
      grade: 1, tal: 't10', meet: 'elko' },
    'new-title': { title: 'The first screen', look: 'The players hang as wooden signs under the big gold button.',
      grade: 1, tal: 't10', go: 'title' },
    'onboarding': { title: 'The welcome for the grown-up', look: 'The five steps before the first player: hello, the yes or no to play data, the camp, play time, all set. Nothing is saved or sent.',
      go: 'onboarding' },
    'ipad-first': { title: 'The welcome on an iPad', look: 'The card that comes before the welcome on an iPad or iPhone in the browser: put the game on the home screen first. "Fortsæt i browseren" goes on to the welcome.',
      go: 'onboarding', homeFirst: true },
    'new-starter': { title: 'Choosing the first one', look: 'Three stones, each in its own land. Tap one, then tap the gold button.',
      go: 'setup', step: 'starter' },
    'new-dex': { title: 'The Gromodex in the tree', look: 'Friends live in lit holes in the wood, the ones he only saw are grey, the rest are dark. Tap a friend, tap a dark one.',
      grade: 1, tal: 't10', go: 'dex', opened: ['bay', 'forest', 'volcano', 'snow', 'cave'],
      friends: ['crabbi', 'boblo', 'ondi', 'lovi', 'elko', 'kvisti', 'glodi', 'gnisti', 'rimo'], met: ['narli', 'kobbi', 'paddo'], power: { mosli: 99, crabbi: 14 } },
    'new-grow': { title: 'Growing up', look: 'Mosli grows into its next form. Add &from=narli or &from=kulli for the others.',
      grade: 1, tal: 't10', grow: 'mosli', friends: ['crabbi'], opened: ['bay', 'forest'], quietTips: true },
    'new-camp': { title: 'The camp in the tree house', look: 'Each GroMonster has its own room, and one room waits for a friend. Tap one, tap the empty room. Add &time=morning, day or evening for the three lights.',
      grade: 1, tal: 't10', go: 'camp',
      team: ['mosli', 'crabbi', null], friends: ['crabbi', 'elko'], opened: ['bay', 'forest'], quietTips: true },
    'tree-things': { title: 'What I can now, in the tree house', look: 'Each skill this child has proved hangs a small thing, one kind for each region. Tap one to see what it stands for. The one with the spark is the newest.',
      grade: 1, tal: 't05', go: 'camp', tree: 'hung', played: 4, seed: 5,
      team: ['mosli', 'crabbi', null], friends: ['crabbi', 'elko'], opened: ['bay', 'forest', 'volcano'], quietTips: true },
    'tree-new': { title: 'Something new for the tree house', look: 'The same child has just shown he can do one thing more. It floats in after a second.',
      grade: 1, tal: 't05', go: 'camp', tree: 'new', played: 4, seed: 5,
      team: ['mosli', 'crabbi', null], friends: ['crabbi', 'elko'], opened: ['bay', 'forest', 'volcano'], quietTips: true },
    'tree-first': { title: 'The tree house, the first time', look: 'A child who has played for weeks gets all his things in one shower.',
      grade: 1, tal: 't05', go: 'camp', tree: 'first', played: 20, seed: 5,
      team: ['mosli', 'crabbi', 'elko'], friends: ['crabbi', 'elko'], opened: ['bay', 'forest', 'volcano', 'snow', 'cave'], quietTips: true },
    'cast-book': { title: 'The Gromodex with all 115', look: 'One page for each place. Tap the round signs at the top. Tap a GroMonster to see its card. On the card, tap the picture: each one has its own cry.', cast: '3d', screens: 'new',
      grade: 1, tal: 't10', all: true, go: 'dex' },
    'play-name': { title: 'Spell the word', look: 'Real Danish word spelling game, opened from the toys in the camp. Hear the word, see the picture, put the letters on the sign. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', all: true, go: 'navn' },
    'play-numline': { title: 'The number line', look: 'The new number line game. The first time a friend shows it and he takes the last throw. Then pick a throw and tap where the wild one lands, down to 0. Right is safe, wrong costs a heart. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', all: true, go: 'numline' },
    'play-numline-again': { title: 'The number line, a later day', look: 'As a child meets it after the first time: three rounds with new numbers each time. The question mark shows how. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', all: true, go: 'numline', lineShown: true },
    'play-size': { title: 'Short to long', look: 'New maths game, opened from the seesaw in the camp. Tap them in order, the shortest first. Then see them in true size next to a child, and tap one to hear it. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', all: true, go: 'maal' },
    'play-seesaw': { title: 'The seesaw', look: 'New maths game, opened from the seesaw in the camp. Put stones on the right until it is level. Tap a stone to take it off. Add &grade=0, 2 or 3 for the other classes.', cast: '3d', screens: 'new',
      anyGrade: true, grade: 1, tal: 't10', all: true, go: 'vippe' },
    'cast-map': { title: 'The map with the new GroMonsters', look: 'Three on the map, as before. New ones now live in every place.', cast: '3d', screens: 'new',
      grade: 1, tal: 't10', go: 'map', team: ['mosli', 'crabbi', 'boblo'], friends: ['crabbi', 'boblo', 'ondi', 'pusto', 'maagi'], met: ['lovi'], opened: ['bay', 'forest', 'volcano'], power: { mosli: 24 } },
    'cast-boar': { title: 'The smelly boar', look: 'Flies circle it. Give a wrong answer, or let it hit back, and hear its attack.', cast: '3d',
      grade: 1, tal: 't10', power: { mosli: 60 }, battle: { wildId: 'boar', force: { life: 4 } } },
    'cast-chameleon': { title: 'The colour-changing chameleon', look: 'It runs through all its colours the whole time.', cast: '3d',
      grade: 1, tal: 't10', power: { mosli: 60 }, battle: { wildId: 'cham', force: { life: 4 } } },
    'cast-orca': { title: 'The killer whale', look: 'A legendary one in battle. Add &wild=skydrag (or any other name in the list) for another.', cast: '3d', anyWild: true,
      grade: 1, tal: 't10', power: { mosli: 90 }, battle: { wildId: 'orca', force: { life: 6 } } },
    'cast-trex': { title: 'The T-rex', look: 'A legendary one in battle, with its attack, its surprised face and its dizzy face.', cast: '3d',
      grade: 1, tal: 't10', power: { mosli: 90 }, battle: { wildId: 'trex', force: { life: 6 } } },
    'new-map': { title: 'The map with one path', look: 'One road goes through all seven places. Bay, forest and volcano are open, mist lies over the rest. Tap a GroMonster, a place and a lock.',
      grade: 1, tal: 't10', go: 'map',
      team: ['mosli', 'crabbi', 'boblo'], friends: ['crabbi', 'boblo', 'ondi'], met: ['lovi', 'pusto'], opened: ['bay', 'forest', 'volcano'] },
    '3d-line': { title: 'The number line fight, 0 to 20', look: 'Pick a friend, then tap the stone where Crabbi lands. Land it exactly on 0. The star makes it dizzy.',
      cast: '3d', grade: 1, tal: 't10', line: 20, battle: { wildId: 'crabbi' } },
    '3d-line-10': { title: 'The number line fight, 0 to 10', look: 'The same fight for class 0, on a short line.',
      cast: '3d', grade: 0, tal: 't10', line: 10, battle: { wildId: 'elko' } },
    '3d-line-100': { title: 'The number line fight, 0 to 100', look: 'For class 2 and 3. Tap near the place first, then the exact stone. From 20 and down it turns into the short line.',
      cast: '3d', grade: 2, tal: 't46', line: 100, battle: { wildId: 'crabbi' } },
    '3d-turns': { title: 'A normal battle with the number line, 0 to 20', look: 'The life bars are back. Every other turn is the number line: land right for a hit, exactly on 0 for a double one. The star makes Crabbi skip its turn.',
      cast: '3d', grade: 1, tal: 't10', line: 20, turns: true, battle: { wildId: 'crabbi' } },
    '3d-turns-10': { title: 'A normal battle with the number line, 0 to 10', look: 'The same for class 0, on a short line.',
      cast: '3d', grade: 0, tal: 't10', line: 10, turns: true, battle: { wildId: 'elko' } },
    '3d-turns-100': { title: 'A normal battle with the number line, 0 to 100', look: 'For class 2 and 3. Tap near the place first, then the exact stone.',
      cast: '3d', grade: 2, tal: 't46', line: 100, turns: true, battle: { wildId: 'crabbi' } },
    'guardian-gate': { title: 'The guardian of the bay, on the map', look: 'His team is strong enough for the forest, and Atoldon, the island turtle, stands on the road. Tap it, or tap the lock behind it.',
      grade: 1, tal: 't10', go: 'map', guardian: 'map', team: ['mosli', 'crabbi', 'boblo'], friends: ['crabbi', 'boblo'], opened: ['bay'], quietTips: true },
    'guardian-battle': { title: 'The guardian of the bay, the big battle', look: 'A longer battle with only what this child has already met. Lose it and try again: it costs nothing.',
      grade: 1, tal: 't10', go: 'battle', guardian: 'battle', team: ['mosli', 'crabbi', 'boblo'], friends: ['crabbi', 'boblo'], opened: ['bay'], quietTips: true },
    'guardian-won': { title: 'The guardian is beaten', look: 'It steps aside, light runs along the road and the forest opens.',
      grade: 1, tal: 't10', go: 'map', guardian: 'won', team: ['mosli', 'crabbi', 'boblo'], friends: ['crabbi', 'boblo'], opened: ['bay'], quietTips: true },
    'guardian-volcano': { title: 'The guardian of the volcano, on the map', look: 'Magrino holds the road to the snow. Tap it for the battle on the mountain.',
      grade: 1, tal: 't10', go: 'map', guardian: 'map', team: ['mosli', 'elko', 'glodi'], friends: ['crabbi', 'boblo', 'elko', 'glodi'], power: { mosli: 22, elko: 14, glodi: 12 }, opened: ['bay', 'forest', 'volcano'], quietTips: true },
    'camp-home-tent': { title: 'The trophy tent', look: 'Tap the tent in the camp. Tap the trophies to see how they were won, the friends who live there, and the Gromodex book. The arrow goes back to the fire.',
      grade: 0, tal: 't14', go: 'camp', played: 14, seed: 5, guardian: 'home', team: ['mosli', 'crabbi', 'elko'], opened: ['bay', 'forest', 'volcano', 'snow'], quietTips: true, whole: 'bay',
      friends: ['crabbi', 'elko', 'lovi', 'kvisti', 'glodi', 'gnisti', 'rimo', 'kobbi', 'lygti'], rounds: { vippe: 3, navn: 1, maal: 3 }, prizes: 5 },
    'story-book': { title: 'The Story Book', look: 'The shelf with two stories. The child reads. Tap any word to hear it, also in the choices. A choice is made on its picture or its ring. A hand shows the word tap once. The prize flies into the tent when you go back to the fire.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['crabbi', 'elko', 'kvisti', 'kobbi'], team: ['mosli', 'crabbi', 'elko'], go: 'story' },
    'story-camp': { title: 'The Story Book in the camp', look: 'Tap the book on its stump by the fire. The toys stand in front of the fire now.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['crabbi', 'elko', 'kvisti', 'kobbi', 'rimo'], team: ['mosli', 'crabbi', 'elko'], go: 'camp', quietTips: true },
    'story-tent': { title: 'The prizes of the stories in the tent', look: 'Tap the tent. The two prizes hang under the lanterns, and the golden book stands last on the low shelf.',
      cast: '3d', screens: 'new', grade: 1, tal: 't10', friends: ['crabbi', 'elko', 'kvisti', 'kobbi', 'rimo'], team: ['mosli', 'crabbi', 'elko'], stories: ['mosli-sten', 'kvisti-agern'], go: 'camp', quietTips: true },
    sounds: { title: 'Nature sounds in the camp and on the map', look: 'Listen in the camp, then open the map. They go quiet when the voice speaks, and the music button turns them off too.',
      grade: 1, tal: 't10', go: 'camp', team: ['mosli', 'crabbi', null], friends: ['crabbi', 'elko'], opened: ['bay', 'forest'], sounds: true, quietTips: true },
    feedback: { title: 'The feedback button', look: 'Give a thumb, or write. Then the green tick. The battle waits meanwhile.',
      grade: 1, tal: 't10', battle: { wildId: 'crabbi' }, card: true },
    notes: { title: 'The boys\' notes', look: 'Where you read what a child thinks, and delete it. Tap the line under the thumb down to see what happened on the screen. These three notes are made up.',
      grade: 1, tal: 't10', go: 'parent', tab: 'notes', notes: true }
  };
  // the link from before the subject was called Trivsel still opens it (not in the list)
  Object.defineProperty(PARTS, 'practice-hjerte', { value: PARTS['practice-trivsel'] });

  // new-grow: the starter that grows (&from=narli or &from=kulli)
  function growFor(part) {
    var f = new URLSearchParams(location.search).get('from');
    var c = f && G.creatures && Object.prototype.hasOwnProperty.call(G.creatures, f) ? G.creatures[f] : null;
    return c && c.starter && c.evolvesTo ? f : part.grow;
  }
  // The camp right after the win that made it grow: what a battle hands over, for this one step of power.
  function openGrow(part) {
    // &land=snow (or cave, sky, swamp): see another land's painting; only this page's creature moves there
    var land = new URLSearchParams(location.search).get('land');
    var id = growFor(part), p, top = G.LEVEL_XP[4], before, after;
    if (land && Object.prototype.hasOwnProperty.call(G.regions, land)) G.creatures[id].region = land;
    makeChild(Object.assign({}, part, { starter: id, team: [id, 'crabbi', null] }));
    p = G.profile;
    p.xp[id] = top - 1; before = { kraft: G.kraftOf(id, p), team: G.teamKraft(p) };
    p.xp[id] = top; p.evolved = true; G.save();
    after = { kraft: G.kraftOf(id, p), team: G.teamKraft(p) };
    G.go('camp', { celebrate: { team: [{ id: id, from: top - 1, to: top, kraftFrom: before.kraft, kraftTo: after.kraft, levelFrom: 4, levelTo: 5 }],
      teamFrom: before.team, teamTo: after.team, evolvedIds: [id], opened: [] } });
  }

  // the camp right after an ordinary win: his fighter got this much power
  function won(n) {
    var p = G.profile, id = p.team[0], from = p.xp[id] | 0, was = { k: G.kraftOf(id, p), t: G.teamKraft(p), l: G.levelFor(id) }; p.xp[id] = from + n;
    G.go('camp', { celebrate: { team: [{ id: id, from: from, to: from + n, kraftFrom: was.k, kraftTo: G.kraftOf(id, p), levelFrom: was.l, levelTo: G.levelFor(id) }], teamFrom: was.t, teamTo: G.teamKraft(p), evolvedIds: [], opened: [] } });
  }

  function meetFor(part) {
    var id = part.meet;
    var w = new URLSearchParams(location.search).get('wild');
    if (w && G.creatures && Object.prototype.hasOwnProperty.call(G.creatures, w) && !G.creatures[w].starter && !G.creatures[w].baseOf) id = w;
    return id;
  }

  function makeChild(part) {
    G.settings.subject = '';   // the part shows its own subjects, whatever is chosen for all players here
    var starter = part.starter || 'mosli';
    var base = (G.creatures && G.creatures[starter] && G.creatures[starter].baseOf) || starter;
    var cls = part.anyGrade ? /[?&]grade=([0-3])\b/.exec(location.search) : null;   // &grade=0 to 3, where the part allows it
    var p = G.newProfile({ grade: cls ? +cls[1] : part.grade, starter: base });
    p.name = part.name || 'Test'; p.introDone = true;
    if (part.lineShown) p.lineShown = 1;   // the number line game has been shown to him before
    if (part.lostTo) p.lostTo = part.lostTo;
    if (part.nerve) p.nerve = part.nerve;
    p.xp[base] = base !== starter ? G.LEVEL_XP[4] : 9; // power 10 normally, or level 5 for an evolved starter
    if (base !== starter) {
      p.dex[base].stage = 'grown';
      p.dex[base].grownDay = G.today();
      p.evolved = true;
    }
    if (part.line) ['kulli', 'narli'].forEach(function (id, i) { // three friends, one for each throw
      p.dex[id] = { stage: 'caught', metDay: G.today(), caughtDay: G.today(), grownDay: null }; p.xp[id] = 6; p.team[i + 1] = id;
    });
    if (part.all) {
      // Catch all 22 in G.creatures and put starters at level 5 so Gromodex shows their grown forms.
      var d = G.today();
      Object.keys(G.creatures).forEach(function (id) {
        var c = G.creatures[id], grown = !!c.evolvesTo;
        p.dex[id] = { stage: grown ? 'grown' : 'caught', metDay: d, caughtDay: d, grownDay: grown ? d : null };
        p.xp[id] = grown ? G.LEVEL_XP[4] : 0;
      });
      p.evolved = true;
    }
    if (part.world) {
      var now = G.today();
      p.opened = Object.keys(G.regions); p.peak = 200; // past every wild one's mark, so all of them are out
      part.world.forEach(function (id) { p.dex[id] = { stage: 'caught', metDay: now, caughtDay: now, grownDay: null }; p.xp[id] = 5; });
      (part.met || []).concat(part.beaten || []).forEach(function (id) { p.dex[id] = { stage: 'met', metDay: now, caughtDay: null, grownDay: null }; });
      if (part.strong) { p.team = part.strong.slice(); part.strong.forEach(function (id, i) { p.xp[id] = 50 - 12 * i; }); }
      // trail: his wins towards each tier; days: the days he has beaten a legendary one on
      p.trail = { days: {}, tired: {} }; [2, 3, 4].forEach(function (t) { p.trail[t] = Math.min(G.TIER_WINS[t], part.trail || 0); });
      if (part.days) p.trail.days.tordi = { n: part.days, day: now - 1 };
      (part.beaten || []).forEach(function (id) { if (G.tierOf(id) === 4) p.trail.days[id] = { n: G.LEGEND_DAYS, day: now }; });
      p.dayLog = { day: now, beaten: (part.beaten || []).slice(), friend: null };
    }
    if (part.friends) {
      var fd = G.today();
      if (part.opened) p.opened = part.opened.slice();
      part.friends.forEach(function (id) { p.dex[id] = { stage: 'caught', metDay: fd, caughtDay: fd, grownDay: null }; p.xp[id] = 5; });
      (part.met || []).forEach(function (id) { p.dex[id] = { stage: 'met', metDay: fd, caughtDay: null, grownDay: null }; });
      if (part.team) p.team = part.team.slice();
      p.dayLog = { day: fd, beaten: [], friend: null };
    }
    if (part.power) {
      Object.keys(part.power).forEach(function (id) { p.xp[id] = part.power[id]; });
      p.evolved = p.xp[base] >= G.LEVEL_XP[4];
    }
    if (part.quietTips) {
      p.oneADay = 1;
      p.tips = { fighter: 1 };
    }
    if (part.meet) {
      var mid = meetFor(part), mc = G.creatures[mid], md = G.today();
      if (mc) {
        if (mc.region && p.opened.indexOf(mc.region) < 0) p.opened.push(mc.region);
        if (mc.appears && (p.peak | 0) < mc.appears) p.peak = mc.appears;
        p.dex[mid] = { stage: 'met', metDay: md, caughtDay: null, grownDay: null };
        p.dayLog = { day: md, beaten: [mid], friend: null };
      }
    }
    G.openRegions(p);
    var ids = G.Content.tal.steps.map(function (s) { return s.id; }), talId = cls ? ['t04', 't10', 't14', 't24'][+cls[1]] : part.tal, at = Math.max(0, ids.indexOf(talId)), st = G.brain.toJSON(), tal = st.p.tal;
    tal.si = at; tal.sid = ids[at]; tal.a = 40;
    if (cls && st.p.ord) {
      var oids = G.Content.ord.steps.map(function (s) { return s.id; }), oi = Math.max(0, oids.indexOf(['o01', 'o03', 'o05', 'o08'][+cls[1]]));
      st.p.ord.si = oi; st.p.ord.sid = oids[oi];
    }
    tal.ft = [1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 1, 1]; // his last answers, for the grown-ups' page
    tal.c = tal.c || {}; tal.h = tal.h || {}; st.sh = st.sh || {};
    st.sh.tal = {}; // the steps the wild one has shown him
    ids.forEach(function (id, i) { if (i <= at) { tal.c[id] = 3; st.sh.tal[id] = 1; } });
    // the super hit is only offered when the wild one has shown him the step above
    if (part.battle && part.battle.streak && ids[at + 1]) st.sh.tal[ids[at + 1]] = 1;
    if (part.nearly) { tal.pl = 12; tal.h[ids[at]] = [0, 0, 0, 1, 1, 1, 1, 1, 1, 1]; }
    var today = G.today();
    if (part.proves || part.hard) { tal.pl = 12; tal.q = {}; tal.ld = {}; tal.d = {}; tal.pr = []; }
    // right yesterday: right once more today and the step is proved
    if (part.proves) { tal.q[part.tal] = [1, 1]; tal.d[part.tal] = [today - 1]; tal.ld[part.tal] = today - 1; }
    if (part.hard) tal.q[part.hard] = [1, 0, 0, 1, 0];
    st.cb = [];
    if (part.slips || part.stars) tal.pr = ids.slice(0, at);   // he has proved all below his step
    if (part.focus) { delete tal.c[part.focus]; delete st.sh.tal[part.focus]; tal.pl = 12; }   // new to him: the opponent shows it first
    if (part.seed) st.rng = part.seed;   // the same days every time the link opens
    if (part.waffle != null) st.mg = { waffle: { tier: part.waffle, anchor: 1, cleanRun: 0, missRun: 0, rounds: 9 } };
    p.brain = st; G.createBrain();
    if (part.played) playDays(part.played, part.right, part.min);
    if (part.focus) G.brain.setFocus('tal', part.focus);
    if (part.tree) treeUp(part);
    campUp(part);
    if (part.only) part.only.forEach(function (id) { G.brain.setTopic(id, true); });
    if (part.only) G.brain.topicList().forEach(function (t) { if (part.only.indexOf(t.id) < 0) G.brain.setTopic(t.id, false); });
    G.save();
  }

  // A made-up child who has played a while: four short battles a day, right about nine times in ten.
  // right: how often he is right. min: minutes on each of the last days, today last
  function playDays(days, often, min) {
    (min || []).forEach(function (m, i) { if (m) G.profile.stats.minutes[G.today() - (min.length - 1 - i)] = m; });
    var b = G.brain, today = G.today(), s = 7, rnd = function () { return (s = s * 48271 % 2147483647) / 2147483647; };
    for (var d = days; d > 0; d--) for (var n = 0; n < 24; n++) {
      var on = b.topics(), w;
      if (!b.needsShow()) { var t = b.next({ power: rnd() < 2 / 3 ? 'tal' : on[Math.floor(rnd() * on.length)], today: today - d, battle: d + '-' + (n >> 3) }), right = rnd() < (often || 0.88); b.record(t, { ok: right, firstTry: right, helped: !right, today: today - d, ms: 3000 }); }
      w = b.teach({ today: today - d }); if (w) b.shown(w);
    }
  }
  // The tree house (src/screens/tree.js): what he has proved already hangs, all of it or all but the newest one.
  function treeUp(part) {
    if (part.tree === 'first' || !G.Tree) return;
    var p = G.profile, all = G.Tree.proved(), upTo = all.length - (part.tree === 'new' ? 1 : 0);
    p.treeThings = all.slice(0, upTo).map(function (s, i) { return { id: 'skill-' + p.opened[i % p.opened.length] + '-' + s.topic + '-' + s.step, from: 'skill', at: s.day }; });
    if (part.tree === 'hung' && upTo) p.treeThings[upTo - 1].fresh = true;
  }
  // The trophy tent try link: completed regions, guardians, and small-game rounds.
  function campUp(part) {
    var p = G.profile, d = G.today();
    if (part.whole) G.wildIds(p).forEach(function (id) { if (G.creatures[id].region === part.whole) p.dex[id] = { stage: 'caught', metDay: d, caughtDay: d, grownDay: null }; });
    if (part.guardian === 'home') { p.guardian = { met: {}, who: {}, won: { bay: d - 6, forest: d - 2 }, tries: {}, seen: {} }; }
    if (part.stories) { p.story = { done: {} }; part.stories.forEach(function (id) { p.story.done[id] = G.today(); }); if (part.stories.length >= G.StoryBook.need()) p.story.cup = 1; }
    if (part.prizes) p.treeThings = (p.treeThings || []).concat(G.TREE_THINGS.slice(0, part.prizes).map(function (id, i) { return { id: id, from: 'chest', at: G.today() - part.prizes + i }; }));
    if (part.rounds) p.home = { games: Object.assign({}, part.rounds) };
  }
  // Four made-up children on one tablet, for the grown-ups' page.
  var FAMILY = [
    { name: 'Alma', seed: 11, starter: 'mosli', grade: 1, tal: 't07', played: 5, right: 0.86, min: [12, 20, 0, 15, 9, 22, 18] },
    { name: 'Karl', seed: 12, starter: 'kulli', grade: 1, tal: 't06', played: 6, right: 0.7, min: [0, 14, 11, 0, 21, 10, 15] },
    { name: 'Ida', seed: 13, starter: 'narli', grade: 2, tal: 't13', played: 7, right: 0.95, min: [18, 15, 20, 12, 16, 22, 15] },
    { name: 'Noah', seed: 14, starter: 'mosli', grade: 0, tal: 't01', played: 4, right: 0.8, min: [0, 0, 10, 8, 0, 12, 10] }];
  function makeFamily() {
    FAMILY.forEach(function (k) { makeChild(k); });
    G.openProfile(G.data.profiles.findIndex(function (p) { return p && p.name === 'Alma'; }));
  }
  // The opponent's first task: the step he finds hard.
  function hardFirst(id) {
    var brain = G.brain, teach = brain.teach;
    brain.teach = function (o) {
      brain.teach = teach;
      var t = teach.call(brain, o);
      for (var i = 0; i < 80 && t && t.step !== id; i++) t = teach.call(brain, o);
      return t;
    };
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

  // his own tasks are these steps in turn, whatever step he stands on; only this page's brain changes
  function tour(ids) {
    var brain = G.brain, next = brain.next, k = 0;
    brain.next = function (o) {
      var id = ids[k++ % ids.length], t = brain.sample({ t: 'tal', o: 'ord', l: 'logik' }[id.charAt(0)], id, k <= ids.length);
      return t || next.call(brain, o);
    };
  }

  // Draw the first friendship story again until its feeling matches the part's mood.
  // Only this page's brain changes, and only for its first heart call.
  function moodHeartFirst(mood) {
    var brain = G.brain, heart = brain.heart;
    brain.heart = function (o) {
      brain.heart = heart;
      var t = heart.call(brain, o);
      for (var i = 0; i < 80 && t && (!t.visual || t.visual.mood !== mood); i++) t = heart.call(brain, o);
      return t;
    };
  }

  function wildFor(part) {
    var id = part.battle.wildId;
    if (part.mood || part.anyWild) {
      var w = new URLSearchParams(location.search).get('wild');
      if (w && G.creatures && Object.prototype.hasOwnProperty.call(G.creatures, w)) id = w;
    }
    return id;
  }

  function open(part) {
    if (part.go === 'onboarding') { G.go('onboarding', { homeFirst: !!part.homeFirst }); return; }   // before any player, so none is made
    // setup has no param to skip straight to starters; open from step 1 with no saved player
    if (part.go === 'setup') { G.go('setup', { step: part.step }); return; }
    if (part.grow) { openGrow(part); return; }
    if (part.family) makeFamily(); else makeChild(part);
    if (part.sounds) G.settings.ambience = true;
    if (part.timer) G.setVisitTimer(part.timer);
    if (part.line) { G.lineFight = part.line; G.lineTurns = !!part.turns; }
    if (part.nearly || part.proves) ownStepFirst(part.tal);
    if (part.hard) hardFirst(part.hard);
    if (part.mood) moodHeartFirst(part.mood);
    if (part.tour) tour(part.tour);
    if (part.slips) G.slips = 'always';
    if (part.finish) G.finish = 'always';
    if (part.askKind != null) G.askKind = part.askKind;
    if (part.ask) G.ask = 'always';
    else if (part.battle && !G.everything) G.askOff = true;   // a battle link shows its own thing, not his turn to ask too (?all=1 has everything)
    if (part.battle) {
      var b = Object.assign({}, part.battle);
      b.wildId = wildFor(part);
      G.go('battle', Object.assign({ regionId: G.creatures[b.wildId].region, mode: 'catch' }, b));
    } else if (part.guardian && part.guardian !== 'home' && G.guardian) G.guardian.open(part.guardian);
    else if (part.meet) G.go('camp', { meet: meetFor(part) });
    else if (part.won) won(part.won);
    else if (part.beaten) G.go('camp', { celebrate: { canPick: true, team: [], teamTo: G.teamKraft() } });
    else if (part.notes) G.feedback.sample().catch(function (e) { console.error(e); }).then(function () { G.go(part.go, { tab: part.tab }); });
    else G.go(part.go, part.tab ? { tab: part.tab } : part.view ? { view: part.view } : part.go === 'practice' ? { power: part.power } : undefined);
    if (part.card) (function wait() {
      if (G.current() !== 'battle') return;
      var s = G.Battle.robot.state();
      if (s.phase === 'task' && s.taskUi && !s.busy) G.wait(900).then(function () { if (G.current() === 'battle') G.feedback.open(); });
      else setTimeout(wait, 200);
    })();
  }

  function partOf(name) {
    return Object.prototype.hasOwnProperty.call(PARTS, name) ? PARTS[name] : null;
  }

  function hrefFor(name, dropWild) {
    var q = new URLSearchParams(location.search); q.set('try', name);
    if (dropWild) { q.delete('wild'); q.delete('from'); q.delete('land'); q.delete('time'); }
    var part = partOf(name);
    if (part && part.cast && q.get('cast') !== 'old') q.set('cast', part.cast);
    if (part && part.screens && !q.get('screens')) q.set('screens', part.screens);
    return location.pathname + '?' + q.toString();
  }

  function needCast(part) {
    if (part && part.screens === 'new' && !G.screensNew && !new URLSearchParams(location.search).get('screens')) return true;
    if (!part || !part.cast) return false;
    var cast = new URLSearchParams(location.search).get('cast');
    if (cast === 'old' || cast === part.cast) return false;
    return part.cast === '3d' ? !G.cast3d : false;
  }

  // The card before the part. The browser plays no sound until the first tap, so the part starts on a tap.
  G.screens['try'] = {
    enter: function (root) {
      var part = partOf(G.trying);
      // Reload once with cast=3d before showing the card, so core.js and creatures.js boot in 3D mode.
      if (needCast(part)) {
        G.robot.screen = null;
        G.preload = function () {};
        location.replace(hrefFor(G.trying));
        return;
      }
      root.appendChild(G.el('div', 'bg pa-bg'));
      var box = G.el('div', 'try-card panel');
      box.lang = 'en';
      box.appendChild(G.el('h1', 'h', part ? part.title : 'What do you want to try?'));
      if (part) {
        box.appendChild(G.el('p', '', part.look));
        var b = G.el('button', 'btn btn-gold try-start', 'Start'); b.type = 'button'; b.dataset.act = 'try-start';
        G.tap(b, function () { open(part); });
        box.appendChild(b);
        var all = G.el('a', 'try-all', 'All parts'); all.href = hrefFor('list', true); box.appendChild(all);
      } else {
        var ul = G.el('div', 'try-list');
        Object.keys(PARTS).forEach(function (k) { var a = G.el('a', 'btn', PARTS[k].title); a.href = hrefFor(k, true); a.dataset.act = 'try-' + k; ul.appendChild(a); });
        box.appendChild(ul);
      }
      root.appendChild(box);
    },
    exit: function () {}
  };
  G.TRY_PARTS = Object.keys(PARTS);
  G.TRY_GO = {}; G.TRY_PARTS.forEach(function (k) { G.TRY_GO[k] = PARTS[k].battle ? 'battle' : PARTS[k].go || 'camp'; });
})();
