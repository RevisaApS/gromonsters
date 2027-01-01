/* Parent page: behind a gate (hold the lock in camp for 2 s, then a times-table answer).
   What the child has learned, in plain words, the settings and the test controls. SPEC.md 7, screen 6. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: {
      'pa.gate': 'For voksne', 'pa.gateQ': 'Skriv svaret for at åbne', 'pa.learn': 'Læring', 'pa.settings': 'Indstillinger', 'pa.test': 'Test',
      'pa.step': 'Trin {x} af {y}', 'pa.belongs': 'Passer til {grade}', 'pa.rate': 'Rigtigt i første forsøg, seneste 20', 'pa.proven': 'Trin der også lykkedes en anden dag',
      'pa.fixed': 'Fejl der senere blev rettet', 'pa.waiting': 'Fejl der skal øves igen', 'pa.none': 'Ingen svar endnu', 'pa.few': 'For få svar endnu', 'pa.moments': 'Trivsel',
      'pa.t.feel': 'Følelser', 'pa.t.help': 'At hjælpe', 'pa.t.breathe': 'Falde til ro', 'pa.t.grit': 'Ikke give op', 'pa.t.team': 'Samarbejde',
      'pa.today': 'Spilletid i dag', 'pa.week': 'De sidste 7 dage', 'pa.battles': 'Kampe', 'pa.sparks': 'Gnister', 'pa.min': '{n} min',
      'pa.lang': 'Sprog', 'pa.name': 'Navn', 'pa.grade': 'Klasse', 'pa.voice': 'Stemme', 'pa.music': 'Musik', 'pa.sfx': 'Lyde', 'pa.nature': 'Naturlyde', 'pa.still': 'Mindre bevægelse', 'pa.finish': 'Gør den færdig', 'pa.finishNote': 'Modstanderen forklarer og stopper før svaret. Barnet finder det.', 'pa.ask': 'Din tur til at spørge', 'pa.askNote': 'Barnet laver en opgave til modstanderen og siger, om svaret er rigtigt.', 'pa.line': 'Tallinjen', 'pa.lineNote': 'Hver anden tur i kampen er på tallinjen.', 'pa.guardian': 'Vogtere', 'pa.guardianNote': 'Et stort GroMonster vogter vejen til det næste sted.', 'pa.tree': 'Det kan jeg nu', 'pa.treeNote': 'Alt det, barnet har lært, hænger som små ting i træhuset.', 'pa.slips': 'Fang fejlen', 'pa.slipsNote': 'Modstanderen svarer nogle gange forkert. Barnet siger, om svaret er rigtigt.',
      'pa.limit': 'Daglig grænse', 'pa.off': 'Fra', 'pa.on': 'Til', 'pa.extra': 'Giv 15 minutter mere i dag',
      'pa.testNote': 'Kun til afprøvning. Det ændrer spillerens fremskridt.', 'pa.day': 'I spillet er det {n}', 'pa.nextDay': 'Spring til næste dag',
      'pa.reset': 'Slet denne spiller', 'pa.resetSure': 'Tryk igen for at slette alt', 'pa.switch': 'Skift spiller', 'pa.noBrain': 'Læringsdelen kunne ikke indlæses.'
    },
    en: {
      'pa.gate': 'For grown-ups', 'pa.gateQ': 'Type the answer to open', 'pa.learn': 'Learning', 'pa.settings': 'Settings', 'pa.test': 'Testing',
      'pa.step': 'Step {x} of {y}', 'pa.belongs': 'Belongs to {grade}', 'pa.rate': 'Right first time (last 20)', 'pa.proven': 'Steps that held on a later day',
      'pa.fixed': 'Misses later got right', 'pa.waiting': 'Misses coming back', 'pa.none': 'No answers yet', 'pa.few': 'Not enough play yet', 'pa.moments': 'Well-being',
      'pa.t.feel': 'Feelings', 'pa.t.help': 'Helping', 'pa.t.breathe': 'Calming down', 'pa.t.grit': 'Not giving up', 'pa.t.team': 'Together',
      'pa.today': 'Played today', 'pa.week': 'Last 7 days', 'pa.battles': 'Battles', 'pa.sparks': 'Sparks', 'pa.min': '{n} min',
      'pa.lang': 'Language', 'pa.name': 'Name', 'pa.grade': 'Grade', 'pa.voice': 'Voice', 'pa.music': 'Music', 'pa.sfx': 'Sounds', 'pa.nature': 'Nature sounds', 'pa.still': 'Less motion', 'pa.finish': 'Finish it', 'pa.finishNote': 'The opponent explains and stops before the answer. The child finds it.', 'pa.ask': 'Your turn to ask', 'pa.askNote': 'The child makes a sum for the opponent and says if the answer is right.', 'pa.line': 'The number line', 'pa.lineNote': 'Every other turn of the battle is on the number line.', 'pa.guardian': 'Guardians', 'pa.guardianNote': 'A big GroMonster guards the way to the next place.', 'pa.tree': 'What I can now', 'pa.treeNote': 'All that the child has learned hangs as small things in the tree house.', 'pa.slips': 'Catch the mistake', 'pa.slipsNote': 'The opponent sometimes answers wrong. The child says if the answer is right.',
      'pa.limit': 'Daily limit', 'pa.off': 'Off', 'pa.on': 'On', 'pa.extra': 'Give 15 more minutes today',
      'pa.testNote': 'For trying things out only. It changes the player\'s data.', 'pa.day': 'Game day: {n}', 'pa.nextDay': 'Jump to next day',
      'pa.reset': 'Reset this player', 'pa.resetSure': 'Tap again to delete everything', 'pa.switch': 'Switch player', 'pa.noBrain': 'The learning part is not loaded.'
    }
  });
  G.i18n.add({
    da: { 'pa.rateS': '{n} % rigtigt første gang', 'pa.provenS': '{n} trin holdt', 'pa.fixedS': '{n} fejl rettet', 'pa.waitingS': '{n} fejl øves igen',
      'pa.lastOn': 'Mindst ét emne skal være til.',
      // slice 11: the by-heart record, in the class 1 teacher's words
      'pa.tv': '10\'er-venner: {x} af {y} udenad', 'pa.pp': 'Pluspar: {x} af {y} udenad' },
    en: { 'pa.rateS': '{n} % right first time', 'pa.provenS': '{n} steps held', 'pa.fixedS': '{n} misses fixed', 'pa.waitingS': '{n} misses coming back',
      'pa.lastOn': 'At least one topic stays on.',
      'pa.tv': 'Pairs that make 10: {x} of {y} by heart', 'pa.pp': 'Doubles: {x} of {y} by heart' }
  });
  G.i18n.add({
    da: { 'pa.players': 'Spillere', 'pa.del': 'Slet spiller', 'pa.delQ': 'Slet {name}? Hele spillet for denne spiller forsvinder.', 'pa.delYes': 'Ja, slet', 'pa.delNo': 'Nej',
      'pa.aiVoice': 'Den danske stemme er lavet med AI.', 'pa.playing': 'Spiller nu',
      'pa.data': 'Send spilledata', 'pa.dataNote': 'Sender spilledata og børnenes beskeder til os, så vi kan gøre spillet bedre. Slår I fra, stopper det straks.', 'pa.dataNone': 'Denne udgave af spillet sender ingenting.', 'pa.code': 'Familiekode', 'pa.guide': 'Se velkomstguiden igen', 'pa.version': 'Version', 'pa.versionNote': 'Hvilken udgave af spillet der kører på denne enhed.' },
    en: { 'pa.players': 'Players', 'pa.del': 'Delete player', 'pa.delQ': 'Delete {name}? Everything in this game will be gone.', 'pa.delYes': 'Yes, delete', 'pa.delNo': 'No',
      'pa.aiVoice': 'The Danish voice is made with AI.', 'pa.playing': 'Playing now',
      'pa.data': 'Send play data', 'pa.dataNote': 'Sends play data and the children\'s notes to us, so we can make the game better. Turned off, it stops at once.', 'pa.dataNone': 'This copy of the game sends nothing.', 'pa.code': 'Family Code', 'pa.guide': 'See the welcome again', 'pa.version': 'Version', 'pa.versionNote': 'Which build of the game is running on this device.' }
  });
  // slice 9: "Skriv til Steve", a note from a grown-up to the play data (kind feedback), and the listening page
  G.i18n.add({
    da: { 'pa.write': 'Skriv til Steve', 'pa.fbHead': 'Skriv til Steve', 'pa.fbIntro': 'Ros, fejl, noget der var svært eller sjovt. Steve læser alt.',
      'pa.fbPh': 'Din besked', 'pa.fbSend': 'Send', 'pa.fbThanks': 'Tak! Beskeden bliver sendt.', 'pa.fbOff': '"Send spilledata" er slået fra under Lyd og skærm.',
      'pa.fbNoSync': 'Denne udgave af spillet sender ikke beskeder.', 'pa.fbWho': 'Skriv ikke barnets navn.',
      'pa.voicePage': 'Hør stemmen' },
    en: { 'pa.write': 'Write to Steve', 'pa.fbHead': 'Write to Steve', 'pa.fbIntro': 'Praise, bugs, something hard or fun. Steve reads everything.',
      'pa.fbPh': 'Your note', 'pa.fbSend': 'Send', 'pa.fbThanks': 'Thank you! The note will be sent.', 'pa.fbOff': '"Send play data" is off under Sound and screen.',
      'pa.fbNoSync': 'This copy of the game does not send notes.', 'pa.fbWho': 'Do not write the child\'s name.',
      'pa.voicePage': 'Hear the voice' }
  });
  G.i18n.add({
    da: { 'pa.offline': 'Uden net', 'pa.offReady': 'Klar', 'pa.offWorking': 'Henter {done} af {total}', 'pa.offPartial': 'Ikke klar endnu' },
    en: { 'pa.offline': 'Without a network', 'pa.offReady': 'Ready', 'pa.offWorking': 'Saving {done} of {total}', 'pa.offPartial': 'Not ready yet' }
  });
  // the learning system (../../../learning-system.md): what school expects in each class, and where he is
  G.i18n.add({
    da: { 'pa.goals': 'Mål', 'pa.only': 'Opgaver', 'pa.only.all': 'Alle fag', 'pa.only.tal': 'Kun matematik', 'pa.only.ord': 'Kun dansk', 'pa.only.logik': 'Kun mønstre', 'pa.only.engelsk': 'Kun engelsk', 'pa.only.natur': 'Kun natur', 'pa.only.me': 'Denne spiller', 'pa.only.everyone': 'Alle spillere', 'pa.only.held': 'Valget gælder alle spillere.', 'go.sum': '<b>{x} af {n} trin klaret.</b> {grade} kræver {need} trin og alle mål med stjerne.',
      'go.sum0': '<b>{x} af {n} trin klaret.</b> {grade} kræver {need} trin.', 'go.passed': '<b>Spillets trin for {grade} er klaret.</b> {x} af {n} trin.', 'go.again': '{n} andre var klaret og skal øves igen.', 'go.again1': 'Et andet var klaret og skal øves igen.', 'go.skip': 'Sprunget over',
      'go.over': '<b>Sprunget over.</b> Barnet begyndte i {grade}.', 'go.none': 'Ingen mål her.',
      'go.must': 'Skal klares', 'go.new': 'Ikke prøvet', 'go.close': 'På vej', 'go.hard': 'Svært lige nu', 'go.proved': 'Klaret' },
    en: { 'pa.goals': 'Goals', 'pa.only': 'Tasks', 'pa.only.all': 'All subjects', 'pa.only.tal': 'Only maths', 'pa.only.ord': 'Only Danish', 'pa.only.logik': 'Only patterns', 'pa.only.engelsk': 'Only English', 'pa.only.natur': 'Only nature', 'pa.only.me': 'This player', 'pa.only.everyone': 'All players', 'pa.only.held': 'The choice is for all players.', 'go.sum': '<b>{x} of {n} steps held.</b> {grade} is passed at {need} steps, with every starred goal among them.',
      'go.sum0': '<b>{x} of {n} steps held.</b> {grade} is passed at {need} steps.', 'go.passed': '<b>The steps in the game for {grade} are passed.</b> {x} of {n} steps held.', 'go.again': '{n} others were held and need practice again.', 'go.again1': 'One other was held and needs practice again.', 'go.skip': 'Passed over',
      'go.over': '<b>Passed over.</b> The child started in {grade}.', 'go.none': 'No goals here.',
      'go.must': 'Must hold', 'go.new': 'Not tried', 'go.close': 'On the way', 'go.hard': 'Hard right now', 'go.proved': 'Held' }
  });
  // the grown-ups' page for a parent and a teacher (Steve, 2026-12-27: "what a teacher and a parent would appreciate to look and steer")
  G.i18n.add({
    da: { 'gu.game': 'Til spillet', 'gu.today': 'i dag', 'gu.all': 'Alle', 'gu.tablet': 'Tablet', 'gu.close': 'Luk',
      'gu.t.overview': 'Overblik', 'gu.t.goals': 'Mål', 'gu.t.steer': 'Opgaver', 'gu.t.sound': 'Lyd og skærm', 'gu.t.players': 'Spillere', 'gu.t.write': 'Skriv til Steve', 'gu.t.test': 'Test',
      'gu.s.tal': 'Matematik', 'gu.s.ord': 'Dansk', 'gu.s.logik': 'Mønstre', 'gu.s.engelsk': 'Engelsk', 'gu.s.natur': 'Natur',
      'gu.h.new': '{name} har lært {n} nye ting den seneste uge', 'gu.h.new1': '{name} har lært en ny ting den seneste uge', 'gu.h.now': '{name} øver: {s}', 'gu.h.start': '{name} er ikke begyndt endnu',
      'gu.h.steer': 'Hvad skal {name} øve?', 'gu.h.goals': '{name} og skolens mål', 'gu.h.all': 'Alle spillere', 'gu.h.tablet': 'Tablet',
      'gu.h2.week': '{n} minutter de sidste 7 dage', 'gu.h2.steer': 'Spillet vælger selv, når du ikke vælger noget.', 'gu.h2.all': 'Tryk på et barn for at se mere.', 'gu.h2.tablet': 'Gælder for alle, der spiller her.',
      'gu.fresh': 'Nyt de sidste 7 dage', 'gu.now': 'Øver nu', 'gu.hard': 'Svært lige nu', 'gu.last': '{x} rigtige af de sidste {n}', 'gu.last1': '1 rigtig af de sidste {n}', 'gu.last0': 'ingen rigtige af de sidste {n}', 'gu.levelN': 'Niveau {n}', 'gu.moreAll': 'Se alle {n}', 'gu.more': 'Se {n} mere',
      'gu.none.fresh': 'Intet nyt endnu.', 'gu.none.now': 'Øver det, der er svært.', 'gu.none.hard': 'Intet er svært lige nu.', 'gu.none.start': 'Kommer efter den første kamp.',
      'gu.tip': 'Prøv derhjemme: {name}', 'gu.tip0': 'Prøv derhjemme', 'gu.home': 'Prøv derhjemme:', 'gu.see': 'Se opgaven', 'gu.time': 'Spilletid i minutter', 'gu.limitS': 'højst {n} om dagen',
      'gu.of': '{x} af {n} trin for {grade}', 'gu.ofS': '{x} af {n}',
      'gu.focus': 'Øv ekstra', 'gu.focusStop': 'Øves ekstra. Tryk for at stoppe', 'gu.focusAll': 'Øv ekstra for alle', 'gu.focusOn': 'øves ekstra', 'gu.focusQ': 'Øv ekstra', 'gu.paused': '{s} (venter: faget er slået fra)', 'gu.challenge': 'Udfordring: {s}', 'gu.focusNote': 'Cirka hver anden opgave handler om det, indtil barnet har lært det.', 'gu.focusNone': 'Spillet vælger', 'gu.focusMore': 'Se alle trin',
      'gu.proved': 'Barnet har lært det her.', 'gu.offNow': '{s} er slået fra under Opgaver.',
      'gu.subject': 'Fag', 'gu.onlyFor': 'Kun {name}', 'gu.level': 'Fag og klassetrin', 'gu.held': 'Fag er valgt for alle spillere.', 'gu.heldGo': 'Skift for alle', 'gu.limit': 'Spilletid om dagen', 'gu.timer': 'Spilletid lige nu', 'gu.timerNote': 'Gælder kun denne gang. En kamp bliver altid spillet færdig.', 'gu.timerNone': 'Ingen', 'gu.timerOff': 'Slået fra', 'gu.timerMin': '{n} min.', 'gu.timerLeft': 'tilbage', 'gu.timerUp': 'Tiden er gået', 'gu.timerMore': '5 minutter mere', 'gu.timerLess': '5 minutter mindre', 'gu.limitNote': 'Spillet {n} minutter i dag.', 'gu.free': 'Ingen grænse', 'gu.extraS': '{n} minutter ekstra i dag. Giv 15 mere',
      'gu.allQ': 'Fag for alle', 'gu.own': 'Som valgt for hvert barn', 'gu.extraQ': 'Øv ekstra for alle', 'gu.extraOnly': 'Kun børn omkring klassetrinnet får det.', 'gu.stuck': '{s}: svært for {n}', 'gu.pickStep': 'Vælg i målene', 'gu.eachUp': 'Giv børnene en udfordring', 'gu.undo': 'Fortryd', 'gu.undone': 'Fortrudt.', 'gu.tryOff': 'Prøv uden skærm:', 'gu.placing': '{s} (venter på de første 12 svar)', 'gu.stopAll': 'Stop for alle',
      'gu.set': '{w} fik det.', 'gu.set0': 'Ingen fik det.', 'gu.onlyHard': 'Kun dem, det er svært for', 'gu.wait': '{s} (venter)', 'gu.swap': 'Det afløser {s}.', 'gu.why.proved': 'Har lært det: {w}.', 'gu.why.far': 'Øver på et andet klassetrin: {w}.', 'gu.why.off': 'Faget er slået fra: {w}.', 'gu.why.hard': 'Har svære trin lige nu: {w}.', 'gu.why.none': 'Har mere at lære på eget klassetrin: {w}.', 'gu.why.busy': 'Øver allerede ekstra: {w}.', 'gu.why.done': 'Har klaret alle trin: {w}.', 'gu.why.fresh': 'Er ikke begyndt endnu: {w}.', 'gu.stopped': 'Stoppet for alle.',
      'gu.extra': 'Øver ekstra', 'gu.h.allgoals': 'Alle og skolens mål', 'gu.h2.allgoals': 'Tryk på et trin for at se opgaven eller øve det ekstra.', 'gu.step': 'Trin',
      'gu.askT': '{name}: {grade} i {s}?', 'gu.askTall': '{name}: {grade} i alle fag?', 'gu.askN': 'Spillet tilpasser opgaverne til det nye klassetrin. Det, barnet har lært, bliver husket.', 'gu.askYes': 'Ja, skift', 'gu.askNo': 'Nej', 'gu.player': 'Spiller', 'gu.days': '7 dage', 'gu.nothing': 'Intet', 'gu.notYet': 'Ikke begyndt', 'gu.lv': 'Niveau {l} ({a}/{b} XP)' },
    en: { 'gu.game': 'To the game', 'gu.today': 'today', 'gu.all': 'Everyone', 'gu.tablet': 'Tablet', 'gu.close': 'Close',
      'gu.t.overview': 'Overview', 'gu.t.goals': 'Goals', 'gu.t.steer': 'Tasks', 'gu.t.sound': 'Sound and screen', 'gu.t.players': 'Players', 'gu.t.write': 'Write to Steve', 'gu.t.test': 'Testing',
      'gu.s.tal': 'Maths', 'gu.s.ord': 'Danish', 'gu.s.logik': 'Patterns', 'gu.s.engelsk': 'English', 'gu.s.natur': 'Nature',
      'gu.h.new': '{name} has learned {n} new things in a week', 'gu.h.new1': '{name} has learned a new thing in a week', 'gu.h.now': '{name} is practising: {s}', 'gu.h.start': '{name} has not started yet',
      'gu.h.steer': 'What should {name} practise?', 'gu.h.goals': '{name} and the school goals', 'gu.h.all': 'All players', 'gu.h.tablet': 'Tablet',
      'gu.h2.week': '{n} minutes in the last 7 days', 'gu.h2.steer': 'The game chooses when you choose nothing.', 'gu.h2.all': 'Tap a child to see more.', 'gu.h2.tablet': 'For everyone who plays here.',
      'gu.fresh': 'New in the last 7 days', 'gu.now': 'Practising now', 'gu.hard': 'Hard right now', 'gu.last': '{x} right of the last {n}', 'gu.last1': '1 right of the last {n}', 'gu.last0': 'none right of the last {n}', 'gu.levelN': 'Level {n}', 'gu.moreAll': 'See all {n}', 'gu.more': 'See {n} more',
      'gu.none.fresh': 'Nothing new yet.', 'gu.none.now': 'Practising what is hard.', 'gu.none.hard': 'Nothing is hard right now.', 'gu.none.start': 'Comes after the first battle.',
      'gu.tip': 'Try at home: {name}', 'gu.tip0': 'Try at home', 'gu.home': 'Try at home:', 'gu.see': 'See the task', 'gu.time': 'Play time in minutes', 'gu.limitS': 'at most {n} a day',
      'gu.of': '{x} of {n} steps for {grade}', 'gu.ofS': '{x} of {n}',
      'gu.focus': 'Extra practice', 'gu.focusStop': 'Extra practice is on. Tap to stop', 'gu.focusAll': 'Extra practice for everyone', 'gu.focusOn': 'extra practice', 'gu.focusQ': 'Extra practice', 'gu.paused': '{s} (waits, the subject is off)', 'gu.challenge': 'Challenge: {s}', 'gu.focusNote': 'About every other task is about it, until the child has learned it.', 'gu.focusNone': 'The game chooses', 'gu.focusMore': 'See all steps',
      'gu.proved': 'The child has learned this.', 'gu.offNow': '{s} is off under Tasks.',
      'gu.subject': 'Subject', 'gu.onlyFor': 'Only {name}', 'gu.level': 'Subjects and class', 'gu.held': 'The subject is chosen for all players.', 'gu.heldGo': 'Change for everyone', 'gu.limit': 'Time a day', 'gu.timer': 'Time right now', 'gu.timerNote': 'For this time only. A battle is always played to its end.', 'gu.timerNone': 'None', 'gu.timerOff': 'Off', 'gu.timerMin': '{n} min.', 'gu.timerLeft': 'left', 'gu.timerUp': 'Time is up', 'gu.timerMore': '5 minutes more', 'gu.timerLess': '5 minutes less', 'gu.limitNote': 'Played {n} minutes today.', 'gu.free': 'No limit', 'gu.extraS': '{n} extra minutes today. Give 15 more',
      'gu.allQ': 'Subject for everyone', 'gu.own': 'As chosen for each child', 'gu.extraQ': 'Extra practice for everyone', 'gu.extraOnly': 'Only children at about that class get it.', 'gu.stuck': '{s}: hard for {n}', 'gu.pickStep': 'Pick from the goals', 'gu.eachUp': 'Give the children a challenge', 'gu.undo': 'Undo', 'gu.undone': 'Undone.', 'gu.tryOff': 'Try without a screen:', 'gu.placing': '{s} (waits for the first 12 answers)', 'gu.stopAll': 'Stop for everyone',
      'gu.set': '{w} got it.', 'gu.set0': 'Nobody got it.', 'gu.onlyHard': 'Only those it is hard for', 'gu.wait': '{s} (waits)', 'gu.swap': 'It takes the place of {s}.', 'gu.why.proved': 'Have learned it: {w}.', 'gu.why.far': 'Practise in another class: {w}.', 'gu.why.off': 'The subject is off: {w}.', 'gu.why.hard': 'Have something hard now: {w}.', 'gu.why.none': 'Have more to learn in their own class: {w}.', 'gu.why.busy': 'Already practise something extra: {w}.', 'gu.why.done': 'Hold every step: {w}.', 'gu.why.fresh': 'Have not started yet: {w}.', 'gu.stopped': 'Stopped for everyone.',
      'gu.extra': 'Extra practice', 'gu.h.allgoals': 'Everyone and the school goals', 'gu.h2.allgoals': 'Tap a step to see the task or practise it extra.', 'gu.step': 'Step',
      'gu.askT': '{name}: {grade} in {s}?', 'gu.askTall': '{name}: {grade} in every subject?', 'gu.askN': 'The game finds the right step again from that class. What the child has learned is remembered.', 'gu.askYes': 'Yes, change', 'gu.askNo': 'No', 'gu.player': 'Player', 'gu.days': '7 days', 'gu.nothing': 'Nothing', 'gu.notYet': 'Not started', 'gu.lv': 'Level {l} ({a}/{b} XP)' }
  });
  // The explanations, one card for each tab behind the small "i" (Steve, 2026-12-28: no long text on the page itself).
  // [what, in a word or two; one short line]. A line that starts with pa. or fbk. is the text of that switch.
  G.i18n.add({
    da: { 'gu.info': 'Forklaring', 'gu.g.sound': 'Lyd', 'gu.g.battle': 'I kampen', 'gu.g.world': 'I verdenen', 'gu.g.tablet': 'På tabletten', 'gu.howLoud': 'Hvor højt: {s}', 'pa.offNote': 'Når der står Klar, kan spillet spilles uden net. Hold det åbent med net, mens det henter.' },
    en: { 'gu.info': 'What it means', 'gu.g.sound': 'Sound', 'gu.g.battle': 'In the battle', 'gu.g.world': 'In the world', 'gu.g.tablet': 'On the tablet', 'gu.howLoud': 'How loud: {s}', 'pa.offNote': 'When it says Ready, the game plays without a network. Keep it open with a network while it saves.' }
  });
  var INFO = {
    da: {
      overview: [['Nyt', 'Barnet har svaret rigtigt i første forsøg på to forskellige dage.'], ['Øver nu', 'Det, spillet giver flest opgaver i lige nu.'], ['Svært lige nu', 'Barnet svarer tit forkert. Det kommer igen, til det sidder.']],
      goals: [['Klaret', 'Mindst tre svar: rigtigt i første forsøg på to forskellige dage, og højst én fejl i de sidste fem.'], ['Niveau', 'Stiger med ét for hvert klaret trin.'], ['Skal klares', 'Skal med, før klassetrinnet er klaret.'], ['Målene', 'Dækker det, spillet øver, ikke hele faget.'], ['Kilder', 'Fælles Mål og udkast til fagplaner, juni 2026. Vi har selv fordelt målene på klasser.']],
      steer: [['Klassetrin', 'Her starter barnet. Spillet går selv videre.'], ['Øv ekstra', 'Cirka hver anden opgave handler om det, til barnet har lært det.'], ['Spilletid', 'En kamp bliver altid spillet færdig.']],
      all: [['Fag for alle', 'Gælder alle børn her, også dem med deres eget valg.'], ['Øv ekstra for alle', 'Vælg det, I arbejder med nu. Kun børn omkring det klassetrin får det.']],
      notes: [['Børnenes beskeder', function () { return G.feedback.sendsChild() ? 'Gemmes på denne enhed, og nye sendes også til os. Her slettes de sammen med spilleren.' : 'Bliver på denne enhed. De slettes sammen med spilleren.'; }], ['Tommel ned eller kun tekst', function () { return G.feedback.sendsChild() ? 'Så sendes det også, hvad der skete på skærmen.' : 'Så gemmes det også, hvad der skete på skærmen.'; }], ['Skriv som voksen', function () { return 'Hold to sekunder på Voksen på beskedkortet, og løs regnestykket. ' + (sends() ? 'Så sendes din besked til Steve. Ved tommel ned følger det, der skete på skærmen, med.' : 'Din besked bliver på denne enhed.'); }]],
      sound: [['pa.voice', 'pa.aiVoice'], ['pa.nature', 'Naturen kan høres i lejren og på kortet, når musikken er til.'], ['pa.slips', 'pa.slipsNote'], ['pa.finish', 'pa.finishNote'], ['pa.ask', 'pa.askNote'], ['pa.line', 'pa.lineNote'], ['Midt i en kamp', 'Et nyt valg gælder fra den næste kamp.'],
        ['pa.guardian', 'pa.guardianNote'], ['pa.tree', 'pa.treeNote'], ['pa.data', 'pa.dataNote'], ['pa.code', 'Jeres egen tilfældige kode. Skriv den ned: den skal bruges, når I spørger os om jeres data.'], ['fbk.sw', function () { return 'Barnet kan give en tommel eller skrive. ' + (G.feedback.sendsChild() ? 'Det sendes også til os.' : 'Det bliver på denne enhed.'); }], ['pa.offline', 'pa.offNote'], ['pa.version', 'pa.versionNote']],
      write: [['Beskeden', function () { return sends() ? 'Sendes sammen med spilledata.' : G.t(canSend() ? 'pa.fbOff' : 'pa.fbNoSync'); }], ['Hør stemmen', 'Alle sætninger, stemmen siger. Tryk "Lyder forkert" ved en, der er gal.']]
    },
    en: {
      overview: [['New', 'Right on the first try on two different days.'], ['Practising now', 'What the game gives most tasks in right now.'], ['Hard right now', 'Often wrong. It comes back until it holds.']],
      goals: [['Held', 'At least three answers: right on the first try on two different days, with at most one miss in the last five.'], ['Level', 'Goes up by one for every step held.'], ['Must hold', 'Needed before the class is passed.'], ['The goals', 'Cover what the game practises, not the whole subject.'], ['Sources', 'The Danish school goals and the draft plans of June 2026. The split into classes is our own.']],
      steer: [['Class', 'Where the child starts. The game moves on by itself.'], ['Extra practice', 'About every other task is about it, until the child has learned it.'], ['Time', 'A battle is always played to its end.']],
      all: [['Subject for everyone', 'For every child here, also those with a choice of their own.'], ['Extra practice for everyone', 'Pick what you work on now. Only children at about that class get it.']],
      notes: [['The children\'s notes', function () { return G.feedback.sendsChild() ? 'Are kept on this device, and new ones are also sent to us. Here they are deleted with the player.' : 'Stay on this device. They are deleted with the player.'; }], ['Thumb down or only text', function () { return G.feedback.sendsChild() ? 'Then what happened on the screen is sent too.' : 'Then what happened on the screen is kept too.'; }], ['Write as a grown-up', function () { return 'Hold Grown-up on the notes card for two seconds and solve the sum. ' + (sends() ? 'Then your note is sent to Steve. With a thumb down, what happened on the screen goes with it.' : 'Your note stays on this device.'); }]],
      sound: [['pa.voice', 'pa.aiVoice'], ['pa.nature', 'Nature can be heard in the camp and on the map while the music is on.'], ['pa.slips', 'pa.slipsNote'], ['pa.finish', 'pa.finishNote'], ['pa.ask', 'pa.askNote'], ['pa.line', 'pa.lineNote'], ['In a battle', 'A new choice counts from the next battle.'],
        ['pa.guardian', 'pa.guardianNote'], ['pa.tree', 'pa.treeNote'], ['pa.data', 'pa.dataNote'], ['pa.code', 'Your own random code. Write it down: it is needed when you ask us about your data.'], ['fbk.sw', function () { return 'The child can give a thumb or type. ' + (G.feedback.sendsChild() ? 'It is also sent to us.' : 'It stays on this device.'); }], ['pa.offline', 'pa.offNote'], ['pa.version', 'pa.versionNote']],
      write: [['The note', function () { return sends() ? 'Is sent with the play data.' : G.t(canSend() ? 'pa.fbOff' : 'pa.fbNoSync'); }], ['Hear the voice', 'Every sentence the voice says. Tap "Sounds wrong" on one that is wrong.']]
    }
  };
  INFO.da.allgoals = INFO.da.goals; INFO.en.allgoals = INFO.en.goals;
  function infoCard(tab, title) {
    var o = overlay(title), head = G.el('div', 'gu-pophead', '<div><h2>' + title + '</h2></div>'), list = G.el('dl', 'gu-info');
    function say(v) { return typeof v === 'function' ? v() : /^(pa|fbk)\.[a-zA-Z]+$/.test(v) ? G.t(v === 'pa.dataNote' && !canSend() ? 'pa.dataNone' : v) : v; }
    head.appendChild(button('gu-x', G.icon('close'), 'info-close', o.close)).setAttribute('aria-label', G.t('gu.close'));
    (INFO[G.lang] || INFO.en)[tab].forEach(function (x) { if ((x[0] === 'pa.tree' && !G.screensNew) || !G.offered({ 'pa.line': 'lineTurns', 'pa.guardian': 'guardian', 'pa.tree': 'tree' }[x[0]])) return; list.appendChild(G.el('dt', '', esc(say(x[0])))); list.appendChild(G.el('dd', '', esc(say(x[1])))); });
    o.box.classList.add('is-info'); o.box.appendChild(head); o.box.appendChild(list);
  }
  var FB_MAX = 1000;
  var S = null;
  var NAME_MAX = 12;
  var esc = function (s) { return G.esc ? G.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function cleanName(v) { return String(v || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX); }

  // ---------- the gate: one from the 6 to 9 times tables, which most of the children who play can not do yet ----------
  function timesTable() { var a = 6 + G.rand(4), b = 6 + G.rand(4); return { q: a + ' × ' + b, a: a * b }; }
  // In front of a grown-up's note (src/feedback.js, and the field of "Skriv til Steve" below), which leaves the tablet: percent, which school teaches after class 3 and
  // which can not be counted out on fingers. Always 20 %, which the game itself does not teach (it has 25 and 50)
  function percent() { var n = 11 + G.rand(39); return { q: '20 % ' + (G.lang === 'da' ? 'af ' : 'of ') + n * 10, a: n * 2 }; }
  // A wrong answer there costs 3 seconds, also when the question is closed and opened again. On the real clock: under the
  // notes card the game's own stands still
  var restTill = 0;
  function gate(root, onOpen, make) {
    make = make || timesTable;
    var sum = make(), typed = '', slow = make === percent;
    var box = G.el('div', 'gate panel pop-in');
    box.appendChild(G.el('div', 'gate-head h', G.icon('lock') + G.t('pa.gate')));
    var q = G.el('div', 'gate-q num'); box.appendChild(q);
    box.appendChild(G.el('div', 'gate-note', G.t('pa.gateQ')));
    var pad = G.el('div', 'keypad');
    function show() { q.innerHTML = sum.q + ' = <span class="gate-ans">' + (typed || '?') + '</span>'; }
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(function (k) {
      var key = G.el('button', 'btn key' + (k === 'ok' ? ' btn-green' : ''), k === 'del' ? G.icon('del') : k === 'ok' ? G.icon('check') : k);
      key.dataset.act = 'key-' + k;
      G.tap(key, function () {
        if (pad.inert) return;
        if (k === 'del') typed = typed.slice(0, -1);
        else if (k === 'ok') {
          if (+typed === sum.a) { onOpen(); return; }
          box.classList.remove('nope'); void box.offsetWidth; box.classList.add('nope');
          sum = make(); typed = '';
          if (slow) { restTill = Date.now() + 3000; rest(); }
        } else if (typed.length < 3) typed += k;
        show();
      });
      pad.appendChild(key);
    });
    box.appendChild(pad);
    function rest() { var ms = restTill - Date.now(), on = ms > 0; pad.inert = on; pad.classList.toggle('is-resting', on); if (on) G.clock.real.setTimeout(rest, ms); }
    if (slow) rest();
    show();
    root.appendChild(box);
    return box;
  }

  // ---------- small controls ----------
  function seg(options, value, onPick, act) {
    var w = G.el('div', 'seg');
    options.forEach(function (o) {
      var b = G.el('button', 'seg-btn' + (o.v === value ? ' on' : ''), o.html);
      if (act) b.dataset.act = act + '-' + o.v;
      b.setAttribute('aria-pressed', o.v === value);
      G.tap(b, function () { [].forEach.call(w.children, function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', false); }); b.classList.add('on'); b.setAttribute('aria-pressed', true); onPick(o.v); });
      w.appendChild(b);
    });
    return w;
  }
  function row(label, ctl) {
    var r = G.el('div', 'set-row'); r.appendChild(G.el('div', 'set-label', label)); r.appendChild(ctl); return r;
  }
  function slider(v, on) {
    var s = G.el('input', 'set-range'); s.type = 'range'; s.min = 0; s.max = 100; s.value = Math.round(v * 100);
    s.addEventListener('input', function () { on(s.value / 100); });
    return s;
  }
  function onOff(v, on) { return seg([{ v: true, html: G.t('pa.on') }, { v: false, html: G.t('pa.off') }], v, on); }
  function volumes() { try { if (G.audio && G.audio.setVolume) G.audio.setVolume({ music: G.settings.music, sfx: G.settings.sfx }); } catch (e) { console.error(e); } }

  // ---------- the pages (learning-system.md, "The grown-ups' page") ----------
  // One child: overview, goals, steer. All: every player side by side. Tablet: sound, players, a note to Steve, test.
  var PAGES = { child: ['overview', 'goals', 'steer'], all: ['all', 'allgoals', 'notes'], tablet: ['sound', 'players', 'write'] };
  // the test tab moves the day and deletes: for building the game, not for families
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || /[?&]test=1(&|$)/.test(location.search)) PAGES.tablet.push('test');
  var WEEK = 7;
  function setForAll(v) { G.save(); G.settings.subject = v; G.createBrain(); G.save(); }
  function kids() { return G.data.profiles.map(function (p, i) { return p ? { p: p, i: i } : null; }).filter(Boolean); }
  // the brain of any player. For one who is not open it is a copy: what changes in it is kept only by keep()
  function brainOf(k) {
    if (k.i === G.slot) return G.brain;
    try { return G.Brain.create(k.p.brain || null, { grade: k.p.grade, lang: G.lang, levels: k.p.levels || null, subject: G.settings.subject || null }); } catch (e) { console.error(e); return null; }
  }
  function keep(k, b) { if (k.i !== G.slot) k.p.brain = b.toJSON(); G.save(); }
  // Looking at a child opens him, as every part of the page reads the open player. The one who was playing is put back on the way out.
  function look(slot) {
    if (slot === G.slot) return;
    G.save();
    var last = G.data.last;
    if (slot < 0 || !G.data.profiles[slot]) { if (G.profile) G.closeProfile(); }
    else G.openProfile(slot);
    G.data.last = last; goalAt = null; G.save();
  }
  function subject(id) { return G.t('gu.s.' + id); }
  function minutes(p, days) { var d = G.today(), n = 0, m = (p.stats && p.stats.minutes) || {}; for (var k = 0; k < days; k++) n += m[d - k] || 0; return n; }
  // the class a child works on in a subject: the first one from his own that is not passed
  function classNow(t) {
    var own = t.classes.filter(function (c) { return c.klass >= t.from; });
    return own.filter(function (c) { return !c.passed; })[0] || own[own.length - 1] || t.classes[t.classes.length - 1] || null;
  }
  function held(c) { return G.Levels.skillsOf(c).filter(function (s) { return s.state === 'proved'; }).length; }   // a step that turned hard again is not counted
  function bar(t, c) { return '<span class="gu-bar pow-' + t.id + '"><i style="width:' + (c && c.of ? Math.round(100 * held(c) / c.of) : 0) + '%"></i></span>'; }
  function card(cls, title) { var c = G.el('div', 'gu-card ' + (cls || '')); if (title) c.appendChild(G.el('div', 'gu-title', title)); return c; }
  function button(cls, html, act, fn) { var b = G.el('button', cls, html); b.type = 'button'; b.dataset.act = act; G.tap(b, fn); return b; }

  function lastText(x) { return G.t(x.right > 1 ? 'gu.last' : 'gu.last' + x.right, { x: x.right, n: x.of }); }
  function waits(f) { return f.paused || f.placing ? G.t(f.paused ? 'gu.paused' : 'gu.placing', { s: f.name }) : f.name; }
  function names(ks) { return ks.map(function (k) { return esc(G.profileName(k.p, k.i)); }).join(', '); }
  // a box over the page: closed with the cross, a tap beside it or Escape, and the keyboard goes back where it was
  function overlay(label) {
    var old = S.root.querySelector('.gu-over'); if (old) old.remove();
    var back = document.activeElement, over = G.el('div', 'gu-over'), box = G.el('div', 'gu-pop pop-in'); over.appendChild(box); S.root.appendChild(over);
    label = G.el('i', '', label || '').textContent;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', label || ''); box.tabIndex = -1; box.focus({ preventScroll: true });
    var o = { box: box, close: close, after: null };
    function close() { over.remove(); if (back && back.isConnected) back.focus({ preventScroll: true }); var f = o.after; o.after = null; if (f) f(); }
    over.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    G.tap(over, function (e) { if (e && e.target === over) close(); }, 'none');
    return o;
  }
  // one question before a tap that moves a child
  function ask(title, yes) {
    var o = overlay(title), foot = G.el('div', 'gu-popfoot');
    o.box.classList.add('is-ask'); o.box.appendChild(G.el('h2', '', title)); o.box.appendChild(G.el('p', 'gu-poptip', G.t('gu.askN')));
    foot.appendChild(button('gu-btn', G.t('gu.askYes'), 'ask-yes', function () { o.close(); yes(); }));
    foot.appendChild(button('gu-btn is-quiet', G.t('gu.askNo'), 'ask-no', function () { o.close(); }));
    o.box.appendChild(foot);
  }
  // The next step up: the first one not learned in the class above his own (or in the higher class he has already
  // reached), in the first subject where nothing is hard now and he holds most of his own class
  function challenge(pr, rep) {
    var out = null;
    pr.topics.forEach(function (t) {
      if (rep.hard.some(function (h) { return h.power === t.id; })) return;
      var c = classNow(t); if (!rep.answered || !c || out || !t.on || (c.klass <= t.from && held(c) < 0.6 * c.of)) return;
      var up = c.klass > t.from ? c : t.classes.filter(function (x) { return x.klass === c.klass + 1; })[0];
      var s = up && G.Levels.skillsOf(up).filter(function (x) { return x.state !== 'proved'; })[0];
      if (s) out = { power: t.id, id: s.id, name: s.name };
    });
    return out;
  }
  function find(pr, power, id) {
    var out = null; pr.topics.forEach(function (t) { if (t.id === power) t.classes.forEach(function (c) { c.goals.forEach(function (g) { g.skills.forEach(function (x) { if (x.id === id) out = { t: t, s: x, klass: c.klass }; }); }); }); });
    return out;
  }
  // a step under the class he started in and the one he is in, never answered: passed over, not "not tried"
  function over(f) { return f.s.state === 'new' && !f.s.proved && f.klass < Math.min(f.t.from, f.t.klass == null ? f.t.from : f.t.klass); }
  // Extra practice for everyone: only those at about the step's class (one class each way), and it says who did not get it and why
  function focusEveryone(power, id, onlyHard) {
    var why = { proved: [], far: [], off: [] }, got = [], ks = kids(), was = picks();
    ks.forEach(function (k) {
      var b = brainOf(k), f = b && find(b.progress(), power, id); if (!f) return;
      var here = f.t.klass == null ? f.t.from : f.t.klass;
      if (onlyHard && f.s.state !== 'hard') return;
      if (f.s.state === 'proved') why.proved.push(k);
      else if (!f.t.on) why.off.push(k);
      else if ((f.klass < f.t.from && here >= f.t.from && f.s.state !== 'hard') || f.klass > Math.max(f.t.from, here) + 1) why.far.push(k);
      else if (b.setFocus(power, id)) { keep(k, b); got.push(k); }
    });
    return receipt(got, why, was);
  }
  function challengeEveryone() {
    var why = { busy: [], hard: [], fresh: [], none: [], done: [] }, got = [], ks = kids(), was = picks();
    ks.forEach(function (k) {
      var b = brainOf(k); if (!b) return;
      var f = b.focus(), pr = b.progress(), rep = b.report(G.today(), WEEK), c = challenge(pr, rep);
      if (f) why.busy.push(k);   // what a grown-up picked for him stays, also while its subject is off
      else if (!c || !b.setFocus(c.power, c.id)) why[rep.hard.length ? 'hard' : !rep.answered ? 'fresh' : pr.topics.every(function (t) { return !t.on || !classNow(t) || held(classNow(t)) === classNow(t).of; }) ? 'done' : 'none'].push(k);
      else { keep(k, b); got.push(k); }
    });
    return receipt(got, why, was);
  }
  // what everyone practised before the last choice for everyone, for the undo
  var before = null, gave = false;
  function picks() { return kids().map(function (k) { var b = brainOf(k), f = b && b.focus(); return { i: k.i, f: f }; }); }
  function undo() {
    (before || []).forEach(function (x) { var k = kids().filter(function (y) { return y.i === x.i; })[0], b = k && brainOf(k); if (b) { b.setFocus(x.f ? x.f.power : null, x.f && x.f.step); keep(k, b); } });
    before = null; G.save();
  }
  function receipt(got, why, was) {
    gave = got.length > 0; if (gave) before = was;   // a tap that changed nothing leaves the undo of the one before it
    return (got.length ? G.t('gu.set', { w: names(got) }) : G.t('gu.set0')) + Object.keys(why).map(function (w) { return why[w].length ? ' ' + G.t('gu.why.' + w, { w: names(why[w]) }) : ''; }).join('');
  }
  var said = '';   // the receipt, shown once when the page is drawn again

  // ---------- one child: what is new, what he works on, what is hard ----------
  function overviewTab(body, rerender) {
    var p = G.profile, rep = null, pr = null, d = G.today();
    try { rep = G.brain.report(d, WEEK); pr = G.brain.progress(); } catch (e) { console.error(e); }
    if (!rep || !pr) { body.appendChild(G.el('div', 'pa-empty', G.t('pa.noBrain'))); return; }
    var focus = G.brain.focus(); if (focus && (focus.paused || focus.placing)) focus = null;   // it waits, so he does not practise it now
    var now = rep.now.filter(function (x) { return !focus || x.id !== focus.step || x.power !== focus.power; });
    if (focus && !rep.hard.some(function (x) { return x.id === focus.step && x.power === focus.power; })) now.unshift({ power: focus.power, id: focus.step, name: focus.name, klass: (find(pr, focus.power, focus.step) || {}).klass, focus: true });
    var three = G.el('div', 'gu-three');
    [['fresh', rep.fresh], ['now', now], ['hard', rep.hard]].forEach(function (x) {
      var c = card('gu-' + x[0], '<i></i>' + G.t('gu.' + x[0]));
      x[1].slice(0, x[1].length > 3 ? 2 : 3).forEach(function (s) {
        var f = s.focus || (focus && focus.step === s.id && focus.power === s.power);
        c.appendChild(button('gu-item', '<b>' + esc(s.name) + '</b><small>' + (x[0] === 'hard' ? subject(s.power) + ', ' + lastText(s) : subject(s.power) + (s.klass != null && s.klass !== (p.grade | 0) ? ', ' + G.gradeLabel(s.klass).full : '')) + (f ? ' · ' + G.t('gu.focusOn') : '') + '</small>', 'skill-' + s.power + '-' + s.id, function () { skillCard(s.power, s.id, rerender); }));
      });
      if (x[1].length > 3) c.appendChild(button('gu-more', G.t('gu.moreAll', { n: x[1].length }), 'more-' + x[0], function () {
        var o = overlay(G.t('gu.' + x[0])), h = G.el('div', 'gu-pophead', '<div><h2>' + G.t('gu.' + x[0]) + '</h2></div>'), l = G.el('div', 'gu-list gu-' + x[0]);
        h.appendChild(button('gu-x', G.icon('close'), 'list-close', o.close)).setAttribute('aria-label', G.t('gu.close')); o.box.appendChild(h);
        x[1].forEach(function (s) { l.appendChild(button('gu-item', '<b>' + esc(s.name) + '</b><small>' + (x[0] === 'hard' ? subject(s.power) + ', ' + lastText(s) : subject(s.power) + (s.klass != null ? ', ' + G.gradeLabel(s.klass).full : '')) + '</small>', 'list-' + s.power + '-' + s.id, function () { skillCard(s.power, s.id, rerender); })); });
        o.box.appendChild(l);
      }));
      if (!x[1].length) c.appendChild(G.el('div', 'gu-none', G.t(rep.answered ? 'gu.none.' + x[0] : 'gu.none.start')));
      three.appendChild(c);
    });
    body.appendChild(three);

    var two = G.el('div', 'gu-two'), on = rep.hard[0] || now[0], tip = on && G.lang === 'da' && G.Tips && G.Tips[on.power] && G.Tips[on.power][on.id];
    var tc = card('gu-tip', tip ? G.t('gu.tip', { name: esc(on.name) }) : G.t('gu.tip0'));
    if (tip) tc.appendChild(G.el('p', '', esc(tip))); else if (!on) tc.appendChild(G.el('div', 'gu-none', G.t('gu.none.start')));
    if (on) tc.appendChild(button('gu-btn', G.t('gu.see'), 'see-task', function () { skillCard(on.power, on.id, rerender); }));
    two.appendChild(tc);
    var week = [], top = 30;
    for (var k = WEEK - 1; k >= 0; k--) { week.push({ d: d - k, m: G.minutesOn(d - k) }); top = Math.max(top, G.minutesOn(d - k)); }
    var wc = card('gu-time', G.t('gu.time') + (p.limitMin ? '<small>' + G.t('gu.limitS', { n: p.limitMin }) + '</small>' : ''));
    wc.appendChild(G.el('div', 'gu-days', week.map(function (x) {
      return '<span><b class="num">' + (x.m || '') + '</b><i class="' + (x.m ? '' : 'is-none') + '" style="height:' + Math.max(4, Math.round(72 * x.m / top)) + 'px"></i>' + (x.d === d ? G.t('gu.today') : new Date(2026, 0, 1 + x.d).toLocaleDateString(G.LOCALE[G.lang], { weekday: 'short' }).replace('.', '')) + '</span>';
    }).join('')));
    two.appendChild(wc); body.appendChild(two);

    var bars = card('gu-bars');
    var catById = {};
    if (G.brain && G.brain.categories) G.brain.categories().forEach(function (x) { catById[x.id] = x; });
    pr.topics.forEach(function (t) {
      var c = classNow(t); if (!c) return;
      var cx = catById[t.id], lvTag = cx ? ' · ' + G.t('gu.lv', { l: cx.level, a: cx.into, b: cx.need }) : '';
      bars.appendChild(button('gu-line' + (t.on ? '' : ' is-off'), '<b>' + subject(t.id) + '</b>' + bar(t, c) + '<span>' + G.t('gu.of', { grade: G.gradeLabel(c.klass).full, x: held(c), n: c.of }) + lvTag + '</span>', 'goals-' + t.id, function () {
        goalAt = { slot: G.slot, topic: t.id, klass: c.klass }; page(S.root, 'goals');
      }));
    });
    var h = (G.brain.summary().hjerte) || { moments: 0, topics: {} }, hx = catById.hjerte;
    if (h.moments || (hx && hx.xp > 0)) {
      var hTag = hx ? G.t('gu.lv', { l: hx.level, a: hx.into, b: hx.need }) + ' · ' : '';
      bars.appendChild(G.el('div', 'gu-line gu-heart', '<b>' + G.t('pa.moments') + '</b><span class="gu-hl">' + hTag + ['feel', 'help', 'breathe', 'grit', 'team'].map(function (k) { return '<span>' + G.t('pa.t.' + k) + ' <b>' + ((h.topics && h.topics[k]) | 0) + '</b></span>'; }).join('') + '</span>'));
    }
    body.appendChild(bars);
  }

  // the play timer for right now (G.setVisitTimer): it stands still while this page is open, so the minutes shown are the minutes left
  // big in the middle: what is left now. -5 and +5 change it (none running: +5 starts one), below them the usual times in one tap
  function timerCard(rerender) {
    var left = G.visitLeft(), on = left != null, min = on ? Math.ceil(left / 60000) : 0, c = card('gu-timer', G.t('gu.timer')), row = G.el('div', 'gu-step');
    function step(n, act) {
      var b = button('gu-btn is-quiet', (n < 0 ? '\u2212' : '+') + '5', act, function () { G.addVisit(n); rerender(); }); b.setAttribute('aria-label', G.t(n < 0 ? 'gu.timerLess' : 'gu.timerMore')); row.appendChild(b); return b;
    }
    c.appendChild(G.el('div', 'gu-dim', G.t('gu.timerNote')));
    step(-5, 'timer-less').disabled = min <= 5;   // never down to nothing: "Ingen" is the way to stop it
    var now = G.el('div', 'gu-tnow' + (on && !min ? ' is-up' : ''), !on ? G.t('gu.timerOff') : min ? '<b>' + G.t('gu.timerMin', { n: min }) + '</b><small>' + G.t('gu.timerLeft') + '</small>' : G.t('gu.timerUp')); now.setAttribute('role', 'status'); row.appendChild(now);
    step(5, 'timer-more'); c.appendChild(row);
    c.appendChild(seg([0, 10, 15, 20, 30].map(function (m) { return { v: m, html: m ? G.t('pa.min', { n: m }) : G.t('gu.timerNone') }; }), on && !min ? -1 : min, function (m) { G.setVisitTimer(m); rerender(); }, 'timer'));
    return c;
  }

  // ---------- one step: the task as the child sees it, a tip, and "practise most" ----------
  function skillCard(power, id, rerender, group) {
    var n = 0, o = overlay(''), box = o.box, close = function (again) { if (again) o.after = rerender; o.close(); };
    var rows = group && kids().map(function (k) { var b = brainOf(k), f = b && find(b.progress(), power, id); return f && { k: k, f: f }; }).filter(Boolean);
    function draw() {
      box.innerHTML = '';
      var at = group ? rows[0] && rows[0].f : find(G.brain.progress(), power, id); if (!at) { close(); return; }
      var s = at.s, t = at.t, klass = at.klass, f = group ? null : G.brain.focus(), mine = !!f && f.power === power && f.step === id;
      var last = group ? null : G.brain.report(G.today(), WEEK).hard.filter(function (x) { return x.power === power && x.id === id; })[0];
      box.setAttribute('aria-label', s.name);
      var head = G.el('div', 'gu-pophead', '<div><h2>' + esc(s.name) + '</h2><small>' + subject(power) + ' · ' + G.gradeLabel(klass).full + '</small></div>' + (group ? '' : '<span class="go-skill is-st-' + s.state + '">' + (s.state === 'proved' ? G.icon('check') : '') + G.t('go.' + s.state) + '</span>'));
      head.appendChild(button('gu-x', G.icon('close'), 'skill-close', function () { close(); })).setAttribute('aria-label', G.t('gu.close'));
      box.appendChild(head);
      var task = null; try { task = G.Brain.create(null, { grade: klass, lang: G.lang }).sample(power, id, n < 3); } catch (e) { console.error(e); }
      if (task) {
        var ex = G.el('div', 'pa-ex panel pow-' + power), q = G.el('div', 'lv-ex-head'), nm = G.el('b', 'lv-ex-name'); nm.textContent = task.prompt || ''; q.appendChild(nm);
        var hear = button('btn btn-round lv-hear', G.icon('speaker'), 'example-say', function () { G.say(task.say || task.prompt, { cut: true }); }); hear.setAttribute('aria-label', G.t('b.again')); q.appendChild(hear);
        q.appendChild(button('btn lv-more', G.t('setup.other'), 'example-other', function () { n++; draw(); }));
        ex.appendChild(q);
        var tb = G.el('div', 'lv-ex-task'), host = G.el('div', 'bt-task'); tb.appendChild(host); ex.appendChild(tb); box.appendChild(ex);
        try { var ui = G.TaskUI.render(host, task, { onAnswer: function () {}, solution: null }); ui.lock(); } catch (e2) { console.error(e2); }
      }
      var lines = [], bh = null; if (last) lines.push(lastText(last));
      if (group) ['hard', 'close', 'new', 'proved'].forEach(function (k) { var w = rows.filter(function (r) { return r.f.s.state === k; }); if (k === 'new') w = w.filter(function (r) { return !over(r.f); }); if (w.length) lines.push('<b>' + G.t('go.' + k) + ':</b> ' + names(w.map(function (r) { return r.k; }))); });
      if (power === 'tal' && !group) { try { bh = G.brain.byHeart(); } catch (e3) { console.error(e3); } }
      if (bh && !group) ['tv', 'pp'].forEach(function (k) { if (bh[k] && bh[k].step === id) lines.push(G.t('pa.' + k, { x: bh[k].udenad, y: bh[k].of })); });
      if (lines.length) box.appendChild(G.el('div', 'gu-popline', lines.join(' · ')));
      var tip = G.lang === 'da' && G.Tips && G.Tips[power] && G.Tips[power][id];
      if (tip) box.appendChild(G.el('p', 'gu-poptip', '<b>' + G.t(group ? 'gu.tryOff' : 'gu.home') + '</b> ' + esc(tip)));
      var foot = G.el('div', 'gu-popfoot'), other = f && !mine ? ' ' + G.t('gu.swap', { s: esc(f.name) }) : '';
      if (group || (s.state !== 'proved' && t.on)) box.appendChild(G.el('div', 'gu-dim', '<b>' + G.t('gu.focusQ') + ':</b> ' + G.t('gu.focusNote') + (group ? ' ' + G.t('gu.extraOnly') : other)));
      if (!group) {
        if (s.state === 'proved') foot.appendChild(G.el('span', 'gu-dim', G.t('gu.proved')));
        else if (!t.on) foot.appendChild(G.el('span', 'gu-dim', G.t('gu.offNow', { s: subject(power) })));
        if (mine || (s.state !== 'proved' && t.on)) foot.appendChild(button('gu-btn' + (mine ? ' is-on' : ''), (mine ? G.icon('check') : '') + G.t(mine ? 'gu.focusStop' : 'gu.focus'), 'focus-toggle', function () {
          G.brain.setFocus(mine ? null : power, id); G.save(); close(true);
        }));
      }
      function forAll(onlyHard) {
        var text = focusEveryone(power, id, onlyHard); foot.innerHTML = '';
        foot.appendChild(G.el('span', 'gu-receipt' + (gave ? '' : ' is-none'), text)).setAttribute('role', 'status');
        if (gave) o.after = rerender;   // however the card is closed, the page behind shows the new picks
        if (gave) foot.appendChild(button('gu-btn is-quiet', G.t('gu.undo'), 'undo', function () { undo(); close(true); }));
        foot.appendChild(button('gu-btn', G.t('gu.close'), 'receipt-close', function () { close(gave); }));
      }
      if (group || kids().length > 1) foot.appendChild(button('gu-btn' + (group ? '' : ' is-quiet'), G.t('gu.focusAll'), 'focus-all', function () { forAll(false); }));
      if (group && rows.some(function (r) { return r.f.s.state === 'hard'; })) foot.appendChild(button('gu-btn is-quiet', G.t('gu.onlyHard'), 'focus-hard', function () { forAll(true); }));
      box.appendChild(foot);
    }
    draw();
  }

  // ---------- one child: what a grown-up decides ----------
  function steerTab(body, rerender) {
    var p = G.profile, list = null, rep = null, pr = null;
    try { list = G.brain.topicList(); rep = G.brain.report(G.today(), WEEK); pr = G.brain.progress(); } catch (e) { console.error(e); }
    if (!list || !pr) { body.appendChild(G.el('div', 'pa-empty', G.t('pa.noBrain'))); return; }
    var onCount = list.filter(function (x) { return x.on; }).length, name = esc(G.profileName(p, G.slot));
    var forAll = !!G.settings.subject, only = onCount === list.length ? 'all' : onCount === 1 ? list.filter(function (x) { return x.on; })[0].id : 'mix';
    // the subjects (a maths teacher wants only maths) and the class each one starts from
    var two = G.el('div', 'gu-two is-wide'), lc = card('gu-levels', G.t('gu.level')), note = G.el('div', 'gu-note');
    if (forAll) {
      var held = G.el('div', 'gu-held', '<span>' + G.t('gu.held') + '</span>');
      held.appendChild(button('gu-btn is-quiet', G.t('gu.heldGo'), 'held-go', function () { page(S.root, 'all'); })); lc.appendChild(held);
    } else {
      var pick = seg(subjects(list, true), only, function (v) {
        if (v === only) return;
        try { G.brain.setOnly(v === 'all' ? null : v); } catch (e) { console.error(e); }
        goalAt = null; G.save(); rerender();
      }, 'only');
      pick.classList.add('pa-only'); lc.appendChild(pick);
    }
    list.forEach(function (tp) {
      var pw = tp.id, r = G.el('div', 'gu-lrow' + (tp.on ? '' : ' is-off')); r.dataset.topic = pw;
      // on or off. The last topic that is on can not be switched off.
      var last = forAll || (tp.on && onCount <= 1), sw = button('gu-switch' + (tp.on ? ' on' : '') + (last ? ' is-locked' : ''), '<i></i>', 'topic-' + (tp.on ? 'off' : 'on') + '-' + pw, function () {
        var ok = false;
        try { ok = !forAll && G.brain.setTopic(pw, !tp.on); } catch (e) { console.error(e); }
        if (!ok) { note.textContent = G.t(forAll ? 'pa.only.held' : 'pa.lastOn'); note.classList.add('is-warn'); note.setAttribute('role', 'status'); return; }
        G.save(); rerender();
      });
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', tp.on); sw.setAttribute('aria-label', subject(pw));
      r.appendChild(sw); r.appendChild(G.el('b', '', subject(pw)));
      // the starting class (classes 0 to 3, and a higher one he has already). A new one can move the child, so it asks first.
      var chips = G.el('div', 'seg');
      G.startGrades(tp.grade, p.grade | 0).forEach(function (g) {
        var c = button('seg-btn' + (g === tp.grade ? ' on' : '') + (g === (p.grade | 0) ? ' is-mine' : ''), G.classChip(g), 'start-' + pw + '-' + g, function () {
          if (g === tp.grade) return;
          ask(G.t('gu.askT', { name: name, grade: G.gradeLabel(g).full, s: subject(pw).toLowerCase() }), function () {
            p.levels = Object.assign({}, p.levels || {}); p.levels[pw] = g; goalAt = allAt = null;
            G.save(); G.createBrain(); G.save(); rerender();
          });
        });
        c.setAttribute('aria-label', subject(pw) + ': ' + G.gradeLabel(g).full); c.setAttribute('aria-pressed', g === tp.grade); chips.appendChild(c);
      });
      r.appendChild(chips); lc.appendChild(r);
    });
    lc.appendChild(note); two.appendChild(lc);
    var tc = card('gu-limit', G.t('gu.limit')), today = G.today();
    tc.appendChild(G.el('div', 'gu-dim', G.t('gu.limitNote', { n: G.minutesOn(today) })));
    tc.appendChild(seg([0, 15, 30, 45].map(function (m) { return { v: m, html: m ? G.t('pa.min', { n: m }) : G.t('gu.free') }; }), p.limitMin, function (m) { p.limitMin = m; G.save(); rerender(); }, 'limit'));
    if (p.limitMin) {
      var more = p.extra && p.extra.day === today ? p.extra.min : 0;
      tc.appendChild(button('gu-btn is-quiet', G.icon('plus') + G.t(more ? 'gu.extraS' : 'pa.extra', { n: more }), 'extra', function () { p.extra = { day: today, min: more + 15 }; G.save(); rerender(); }));
    }
    var col = G.el('div', 'gu-timecol'); col.appendChild(timerCard(rerender)); col.appendChild(tc);
    two.appendChild(col); body.appendChild(two);

    // extra practice: what is hard, what he works on, the next steps of his class, and one from the class above as a challenge
    var fc = card('gu-focus', G.t('gu.focusQ')), f = G.brain.focus(), offer = [], up = challenge(pr, rep);
    function add(x) { if (offer.length < 4 && !offer.some(function (y) { return y.id === x.id && y.power === x.power; })) offer.push(x); }
    var isUp = f && up && up.id === f.step && up.power === f.power;
    if (f && !isUp) add({ power: f.power, id: f.step, name: waits(f) });
    rep.hard.slice(0, 2).forEach(add); rep.now.forEach(add);
    pr.topics.forEach(function (t) { var c = classNow(t); if (t.on && c) G.Levels.skillsOf(c).forEach(function (s) { if (s.state !== 'proved') add({ power: t.id, id: s.id, name: s.name }); }); });
    if (up && !offer.some(function (y) { return y.id === up.id && y.power === up.power; })) offer.push({ power: up.power, id: up.id, name: G.t('gu.challenge', { s: isUp ? waits(f) : up.name }), up: true });
    var fs = seg([{ v: 'none', html: G.t('gu.focusNone') }].concat(offer.map(function (x) { return { v: x.power + '-' + x.id, html: (x.up ? '<i class="gu-star">' + G.icon('star') + '</i>' : '') + esc(x.name) }; })), f ? f.power + '-' + f.step : 'none', function (v) {
      var x = offer.filter(function (y) { return y.power + '-' + y.id === v; })[0];
      G.brain.setFocus(x ? x.power : null, x && x.id); G.save(); rerender();
    }, 'focus');
    fs.appendChild(button('seg-btn gu-all', G.t('gu.focusMore'), 'focus-more', function () { goalAt = f ? { slot: G.slot, topic: f.power, klass: null } : null; page(S.root, 'goals'); }));
    fc.appendChild(fs); body.appendChild(fc);
  }
  function subjects(list, plain) {
    return [{ v: 'all', html: G.t('pa.only.all') }].concat(list.map(function (x) { return { v: x.id, html: (plain ? '' : '<span class="pa-ico pow-' + x.id + '">' + G.powers[x.id].icon + '</span>') + G.t('pa.only.' + x.id) }; }));
  }

  // ---------- every player side by side: the teacher's desk ----------
  function everyone() {
    return kids().map(function (k) { var b = brainOf(k); try { return b && { k: k, b: b, pr: b.progress(), rep: b.report(G.today(), WEEK), f: b.focus() }; } catch (e) { console.error(e); return null; } }).filter(Boolean);
  }
  var sortBy = 'hard';
  function allTab(body, rerender) {
    var rows = everyone(); if (!rows.length) { body.appendChild(G.el('div', 'pa-empty', G.t('pa.noBrain'))); return; }
    var topics = rows[0].pr.topics, sc = card('', G.t('gu.allQ'));
    var pick = seg([{ v: 'own', html: G.t('gu.own') }].concat(subjects(topics)), G.settings.subject || 'own', function (v) { setForAll(v === 'own' ? '' : v); rerender(); }, 'everyone');
    pick.classList.add('pa-only'); sc.appendChild(pick); body.appendChild(sc);

    // extra practice for everyone: the steps most are stuck on, any step from the goals, or a challenge for each
    var ec = card('gu-focus', G.t('gu.extraQ')), stuck = {}, line = G.el('div', 'seg');
    // the line under the title is the receipt right after a choice for everyone
    if (said) {
      var sl = G.el('div', 'gu-dim gu-receipt' + (gave ? '' : ' is-none'), '<span>' + said + '</span>'); sl.setAttribute('role', 'status'); said = ''; ec.appendChild(sl);
      if (before) sl.appendChild(button('gu-undo', G.t('gu.undo'), 'undo', function () { undo(); gave = true; said = G.t('gu.undone'); rerender(); }));
    } else before = null;
    rows.forEach(function (x) { x.rep.hard.forEach(function (h) { var id = h.power + '-' + h.id; (stuck[id] = stuck[id] || { h: h, n: 0 }).n++; }); });
    Object.keys(stuck).sort(function (a, b) { return stuck[b].n - stuck[a].n; }).slice(0, 2).forEach(function (id) {
      var h = stuck[id].h; line.appendChild(button('seg-btn', esc(G.t('gu.stuck', { s: h.name, n: stuck[id].n })), 'stuck-' + id, function () { skillCard(h.power, h.id, rerender, true); }));
    });
    line.appendChild(button('seg-btn', G.t('gu.pickStep'), 'pick-step', function () { page(S.root, 'allgoals'); }));
    line.appendChild(button('seg-btn', '<i class="gu-star">' + G.icon('star') + '</i>' + G.t('gu.eachUp'), 'each-up', function () { said = challengeEveryone(); rerender(); }));
    if (rows.some(function (x) { return x.f; })) ec.insertBefore(button('gu-more gu-stop', G.t('gu.stopAll'), 'focus-stop-all', function () { before = picks(); gave = true; kids().forEach(function (k) { var b = brainOf(k); if (b) { b.setFocus(null); keep(k, b); } }); said = G.t('gu.stopped'); rerender(); }), ec.firstChild);
    ec.appendChild(line);
    body.appendChild(ec);

    var tb = card('gu-table'), head = G.el('div', 'gu-tr gu-th');
    function th(by, text) {
      if (!by) { head.appendChild(G.el('span', '', text)); return; }
      head.appendChild(button('gu-sort' + (sortBy === by ? ' on' : ''), text + (sortBy === by ? ' ↓' : ''), 'sort-' + by, function () { sortBy = by; rerender(); })).setAttribute('aria-pressed', sortBy === by);
    }
    th('name', G.t('gu.player')); topics.forEach(function (t) { th('', subject(t.id)); }); th('hard', G.t('gu.hard')); th('', G.t('gu.extra')); th('days', G.t('gu.days'));
    head.style.setProperty('--n', topics.length); tb.appendChild(head);
    var val = { hard: function (x) { return -x.rep.hard.length; }, days: function (x) { return -minutes(x.k.p, WEEK); } }[sortBy];
    rows.sort(function (a, b) { return val ? val(a) - val(b) || a.k.i - b.k.i : G.profileName(a.k.p, a.k.i).localeCompare(G.profileName(b.k.p, b.k.i), 'da'); });
    rows.forEach(function (x) {
      var hard = x.rep.hard, r = button('gu-tr', '', 'kid-row-' + x.k.i, function () { look(x.k.i); page(S.root, 'overview'); });
      r.style.setProperty('--n', topics.length);
      var nm = G.el('span', 'gu-tn'); nm.appendChild(G.picture(G.partnerId(x.k.p), 'gu-pic')); nm.appendChild(G.el('span', '', '<b>' + esc(G.profileName(x.k.p, x.k.i)) + '</b><small>' + G.gradeLabel(x.k.p.grade).full + '</small>')); r.appendChild(nm);
      x.pr.topics.forEach(function (t) { var c = classNow(t); r.appendChild(G.el('span', 'gu-tb' + (t.on ? '' : ' is-off'), c ? '<b>' + c.klass + '. kl.</b><small>' + G.t('gu.ofS', { x: held(c), n: c.of }) + '</small>' + bar(t, c) : '')); });
      r.appendChild(G.el('span', 'gu-tag ' + (hard.length ? 'is-hard' : 'is-ok'), !x.rep.answered ? '<em>' + G.t('gu.notYet') + '</em>' : hard.length ? esc(hard[0].name) + (hard.length > 1 ? ' +' + (hard.length - 1) : '') : G.t('gu.nothing')));
      r.appendChild(G.el('span', 'gu-ex', x.f ? esc(x.f.paused || x.f.placing ? G.t('gu.wait', { s: x.f.name }) : x.f.name) : ''));
      r.appendChild(G.el('span', 'num', G.t('pa.min', { n: minutes(x.k.p, WEEK) })));
      tb.appendChild(r);
    });
    body.appendChild(tb);
  }
  // The school goals across children: one class and subject, a row for each step, a column for each child
  var allAt = null;   // {topic, klass}
  function allGoalsTab(body, rerender) {
    var rows = everyone(); if (!rows.length) { body.appendChild(G.el('div', 'pa-empty', G.t('pa.noBrain'))); return; }
    var topics = (rows.filter(function (r) { return r.k.i === G.slot; })[0] || rows[0]).pr.topics;   // the open child's class first
    if (!allAt || !topics.some(function (t) { return t.id === allAt.topic; })) allAt = { topic: topics[0].id, klass: (classNow(topics[0]) || { klass: topics[0].from }).klass };
    var wrap = G.el('div', 'pa-goals pow-' + allAt.topic), top = G.el('div', 'go-top');
    top.appendChild(seg(topics.map(function (x) { return { v: x.id, html: subject(x.id) }; }), allAt.topic, function (v) { allAt.topic = v; rerender(); }, 'all-topic'));
    top.appendChild(seg([0, 1, 2, 3, 4, 5].map(function (g) { return { v: g, html: G.classChip(g) }; }), allAt.klass, function (v) { allAt.klass = v; rerender(); }, 'all-class'));
    wrap.appendChild(top);
    var cols = rows.map(function (x) { var t = x.pr.topics.filter(function (y) { return y.id === allAt.topic; })[0]; return { k: x.k, f: x.f, t: t, c: t.classes.filter(function (c) { return c.klass === allAt.klass; })[0] }; });
    var grid = G.el('div', 'go-list gu-grid'), c0 = cols[0].c; grid.style.setProperty('--n', cols.length);
    grid.appendChild(G.el('div', 'gu-gr gu-gh', '<span>' + G.t('gu.step') + '</span>' + cols.map(function (x) { return '<span>' + esc(G.profileName(x.k.p, x.k.i)) + '<small>' + G.gradeLabel(x.k.p.grade).full + '</small></span>'; }).join('')));
    if (!c0) grid.appendChild(G.el('div', 'gu-goal', G.t('go.none')));
    (c0 ? c0.goals : []).forEach(function (g, gi) {
      grid.appendChild(G.el('div', 'gu-goal', esc(g.text) + (g.must ? ' <span class="go-must">' + G.icon('star') + G.t('go.must') + '</span>' : '')));
      g.skills.forEach(function (s, si) {
        var marks = cols.map(function (x) {
          var sk = x.c.goals[gi].skills[si], st = over({ s: sk, t: x.t, klass: allAt.klass }) ? 'skip' : sk.state, ex = x.f && x.f.power === allAt.topic && x.f.step === s.id;
          return '<span class="gu-mark is-st-' + st + '" role="img" aria-label="' + esc(G.profileName(x.k.p, x.k.i)) + ': ' + G.t('go.' + st) + '">' + (st === 'proved' ? G.icon('check') : st === 'hard' ? '!' : st === 'close' ? '…' : st === 'skip' ? '–' : '') + (ex ? '<i class="gu-plus">' + G.icon('plus') + '</i>' : '') + '</span>';
        }).join('');
        grid.appendChild(button('gu-gr', '<b>' + esc(s.name) + '</b>' + marks, 'all-skill-' + allAt.topic + '-' + s.id, function () { skillCard(allAt.topic, s.id, rerender, true); }));
      });
    });
    wrap.appendChild(grid);
    var legend = G.el('span', 'go-key');
    [['proved', G.icon('check') + ' '], ['close', '… '], ['hard', '! '], ['new', ''], ['skip', '– ']].forEach(function (k) { legend.appendChild(G.el('i', 'is-st-' + k[0], k[1] + G.t('go.' + k[0]))); });
    legend.appendChild(G.el('i', '', '<i class="gu-plus">' + G.icon('plus') + '</i>' + G.t('gu.extra')));
    var foot = G.el('div', 'go-foot'); foot.appendChild(legend); wrap.appendChild(foot); body.appendChild(wrap);
  }

  // The goals tab: a topic and a class, how much of the class is held and what it takes, then the goals with their steps
  var goalAt = null;   // {slot, topic, klass} on show
  function goalsTab(body, rerender) {
    var pr = G.Levels && G.Levels.now();
    if (!pr || !pr.topics.length) { body.appendChild(G.el('div', 'pa-empty', G.t('pa.noBrain'))); return; }
    if (!goalAt || goalAt.slot !== G.slot || !pr.topics.some(function (t) { return t.id === goalAt.topic; })) goalAt = { slot: G.slot, topic: (pr.topics.filter(function (x) { return x.on; })[0] || pr.topics[0]).id, klass: null };
    var t = pr.topics.filter(function (x) { return x.id === goalAt.topic; })[0];
    if (goalAt.klass == null) goalAt.klass = (classNow(t) || { klass: t.klass }).klass;   // the same class as on the overview
    var c = t.classes.filter(function (x) { return x.klass === goalAt.klass; })[0], wrap = G.el('div', 'pa-goals pow-' + t.id), top = G.el('div', 'go-top');
    top.appendChild(seg(pr.topics.map(function (x) { return { v: x.id, html: subject(x.id) }; }), t.id, function (v) { goalAt.topic = v; goalAt.klass = null; rerender(); }, 'goal-topic'));
    top.appendChild(seg([0, 1, 2, 3, 4, 5].map(function (g) { return { v: g, html: G.classChip(g) }; }), goalAt.klass, function (v) { goalAt.klass = v; rerender(); }, 'goal-class'));
    wrap.appendChild(top);
    var o = c && { x: held(c), n: c.of, need: c.need, grade: G.gradeLabel(c.klass).full };
    var sum = G.el('div', 'go-sum' + (c && c.passed ? ' is-passed' : ''), !c ? G.t('go.none') : c.passed ? G.t('go.passed', o) : c.over ? G.t('go.over', { grade: G.gradeLabel(t.from).full }) : G.t(c.must && c.need < c.of ? 'go.sum' : 'go.sum0', o));
    // a step that turned hard again still counts, and is said so
    var again = c ? G.Levels.skillsOf(c).filter(function (x) { return x.proved && x.state !== 'proved'; }).length : 0;
    if (again) sum.querySelector('b').insertAdjacentHTML('afterend', ' ' + G.t(again === 1 ? 'go.again1' : 'go.again', { n: again }));
    sum.dataset.klass = goalAt.klass; wrap.appendChild(sum);
    var list = G.el('div', 'go-list'), f = G.brain.focus();
    (c ? c.goals : []).forEach(function (g) {
      var r = G.el('div', 'go-row');
      r.appendChild(G.el('div', 'go-text', esc(g.text) + (g.must ? ' <span class="go-must">' + G.icon('star') + G.t('go.must') + '</span>' : '')));
      r.appendChild(G.el('div', 'go-skills', g.skills.map(function (s) {
        var fo = f && f.power === t.id && f.step === s.id;
        return '<button type="button" class="go-skill is-st-' + s.state + (s.here ? ' is-here' : '') + (fo ? ' is-focus' : '') + '" data-step="' + s.id + '">' + (fo ? '<i class="gu-plus">' + G.icon('plus') + '</i>' : '') + (s.state === 'proved' ? G.icon('check') : s.state === 'hard' ? '! ' : s.state === 'close' ? '… ' : '') + esc(s.name) + '</button>';
      }).join('')));
      list.appendChild(r);
    });
    [].forEach.call(list.querySelectorAll('.go-skill'), function (n) { n.dataset.act = 'skill-' + t.id + '-' + n.dataset.step; G.tap(n, function () { skillCard(t.id, n.dataset.step, rerender); }); });
    if (c) wrap.appendChild(list);
    var foot = G.el('div', 'go-foot'), key = G.el('span', 'go-key');
    ['proved', 'close', 'hard', 'new'].forEach(function (k) { key.appendChild(G.el('i', 'is-st-' + k, (k === 'proved' ? G.icon('check') : k === 'hard' ? '! ' : k === 'close' ? '… ' : '') + G.t('go.' + k))); });
    if (f) key.appendChild(G.el('i', '', '<i class="gu-plus">' + G.icon('plus') + '</i>' + G.t('gu.extra')));
    foot.appendChild(key); wrap.appendChild(foot);
    body.appendChild(wrap);
  }

  // what decides whether play data leaves the tablet: src/playlog.js is on (the page carries the data's address and this is
  // no test visit) and the switch is on. When the server can not take it just now, the rows wait and go later
  function canSend() { return !!(G.playlog && G.playlog.on); }
  function sends() { return canSend() && G.settings.playData === true; }
  // the tablet's own settings: sound and screen, the same for every player
  function soundTab(body, rerender) {
    var cols = G.el('div', 'set-cols'), a = G.el('div', 'set-col'), b = G.el('div', 'set-col');
    // the game language row only when there is a choice (English parked, 2026-12-04)
    if (G.LANGS_SHOWN.length > 1) a.appendChild(row(G.t('pa.lang'), seg(G.LANGS_SHOWN.map(function (l) { return { v: l, html: G.flag(l) + '<span>' + G.LANG_NAMES[l] + '</span>' }; }), G.lang, function (l) { G.setLang(l); rerender(); }, 'lang')));
    // every switch shows what the game does (get) and is asked again after a tap, so it can never show anything else
    function toggle(act, get, put) {
      var sw = onOff(get(), function (v) { put(v); show(); });
      function show() { var v = get(); [].forEach.call(sw.children, function (x, i) { var on = (i === 0) === v; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); }
      [].forEach.call(sw.children, function (x, i) { x.dataset.act = act + '-' + (i ? 'off' : 'on'); });
      return sw;
    }
    // name and switch only, in small groups; what each one does is behind the "i" (INFO.sound)
    function group(name, col) { var c = card('set-group', G.t('gu.g.' + name)); col.appendChild(c); return c; }
    function line(label, sw, to) { var x = row(label, sw); x.classList.add('is-line'); to.appendChild(x); return x; }
    var gs = group('sound', a), gt = group('tablet', a), gb = group('battle', b), gw = null;
    line(G.t('pa.voice'), toggle('voice', function () { return !!G.settings.voice; }, function (v) { G.settings.voice = v; G.save(); }), gs);
    // music: on or off (the same switch as the small button on the child's screens), and how loud
    var mus = G.el('div', 'set-music');
    function loud(key, k) { var x = slider(G.settings[k], function (v) { G.settings[k] = v; volumes(); G.save(); }); x.setAttribute('aria-label', G.t('gu.howLoud', { s: G.t(key).toLowerCase() })); return x; }
    mus.appendChild(loud('pa.music', 'music'));
    mus.appendChild(toggle('music', function () { return G.settings.musicOn !== false; }, function (v) { G.setMusicOn(v); }));
    line(G.t('pa.music'), mus, gs);
    line(G.t('pa.sfx'), loud('pa.sfx', 'sfx'), gs);
    // soft background sounds in the camp and on the map (src/ambience.js), off from the start; they follow the music button too
    if (G.Ambience) line(G.t('pa.nature'), toggle('nature', G.Ambience.on, G.Ambience.setOn), gs);
    line(G.t('pa.still'), toggle('still', G.isStill, function (v) { G.settings.still = v; G.applyStill(); G.save(); }), gt);
    // the turns of a battle (src/battle.js, src/numline.js), the guardians (src/guardian.js) and the things in the tree
    // house (src/screens/tree.js): off until a grown-up turns them on, but his turn to ask is on from the start (core.js). A battle takes them as they are when it starts
    [['slips', 'slips'], ['finish', 'finish'], ['ask', 'ask'], ['line', 'lineTurns'], ['guardian', 'guardian'], ['tree', 'tree']].forEach(function (k) {
      if (!G.offered(k[1]) || (k[0] === 'tree' && !G.screensNew)) return;   // only where it is tried out; and the old camp has no tree
      var world = k[0] === 'guardian' || k[0] === 'tree'; if (world && !gw) gw = group('world', b);
      line(G.t('pa.' + k[0]), toggle(k[0], function () { return G.isOn(k[1]); }, function (v) { G.setOn(k[1], v); }), world ? gw : gb);
    });
    // play data (slice 6, src/playlog.js): off until a grown-up turns it on, kept on the tablet with the other settings. Off: nothing queues or leaves.
    // A copy of the game that can not send (no address in the page: this Mac, the test address; or a test visit) says Fra, and the switch rests
    var dr = line(G.t('pa.data'), toggle('playdata', sends, function (v) {
      if (!canSend()) return;
      G.setPlayData(v); showCode();
    }), gt);
    // the family's own code: there from the first yes on, also when the switch is turned off again
    var code = G.el('div', 'set-code'), cr = line(G.t('pa.code'), code, gt); code.dataset.act = 'family-code';
    function showCode() { code.textContent = G.settings.familyCode || ''; cr.style.display = G.settings.familyCode ? '' : 'none'; }
    showCode();
    if (!canSend()) { dr.classList.add('is-rest'); [].forEach.call(dr.querySelectorAll('.seg-btn'), function (x) { x.setAttribute('aria-disabled', true); }); }
    // the button for the child's own notes (src/feedback.js)
    if (G.feedback) line(G.t('fbk.sw'), toggle('feedback', G.feedback.on, G.feedback.setOn), gt);
    // without a network (2026-11-22): whether every picture and voice clip is on the tablet yet (src/install.js)
    // The row is hidden while the state is 'none' (a local run, or the list not fetched yet) and shows as soon as it changes,
    // so a grown-up who opened the page early still sees it reach Klar.
    if (G.install && G.install.offline) {
      var offNote = G.el('div', 'set-note set-offline');
      var or = row(G.t('pa.offline'), offNote); or.classList.add('is-line');
      var showOff = function () {
        var o = G.install.offline();
        or.style.display = o.state === 'none' ? 'none' : '';
        offNote.textContent = o.state === 'ready' ? G.t('pa.offReady') : o.state === 'working' ? G.t('pa.offWorking', { done: o.done, total: o.total }) : G.t('pa.offPartial');
        offNote.dataset.state = o.state;
      };
      showOff();
      var stopOff = G.install.onChange(function () { if (!offNote.isConnected) { stopOff(); return; } showOff(); });
      gt.appendChild(or);
    }
    // the welcome once more. It makes and changes no player, and comes back here (src/screens/onboarding.js). In the right column: the left one is full
    b.appendChild(button('gu-btn is-quiet set-guide', G.t('pa.guide'), 'guide-again', function () { G.go('onboarding', { replay: true }); }));
    var verFull = G.buildLabel && G.buildLabel('full');
    if (verFull) {
      var bi = G.buildInfo && G.buildInfo();
      var vc = card('set-group set-ver-card');
      var verEl = G.el('div', 'set-ver'); verEl.dataset.act = 'build-version';
      var head = bi && bi.version ? 'v' + bi.version + (bi.codename ? ' "' + bi.codename + '"' : '') : verFull;
      var meta = bi ? [bi.channel && bi.channel !== 'prod' ? bi.channel.toUpperCase() : '', bi.channel && bi.channel !== 'prod' ? bi.branch : '', bi.commit ? bi.commit + (bi.dirty ? '*' : '') : ''].filter(Boolean).join(' · ') : '';
      verEl.appendChild(G.el('b', '', esc(head)));
      if (meta && meta !== head) verEl.appendChild(G.el('small', '', esc(meta)));
      line(G.t('pa.version'), verEl, vc);
      b.appendChild(vc);
    }
    cols.appendChild(a); cols.appendChild(b);
    body.appendChild(cols);
  }

  // the Spillere tab: every player, rename, change class, delete (with one more question)
  function playersTab(root, body, rerender) {
    var list = G.el('div', 'pl-list');
    G.data.profiles.forEach(function (p, i) {
      if (!p) return;
      var r = G.el('div', 'pl-row' + (i === G.slot ? ' open' : ''));
      r.appendChild(G.picture(G.partnerId(p), 'pl-pic'));
      var nm = G.el('div', 'pl-namebox');
      var name = G.el('input', 'set-text pl-name'); name.type = 'text'; name.maxLength = NAME_MAX; name.value = p.name || '';
      name.placeholder = G.profileName(null, i); name.dataset.act = 'rename-' + i;
      name.setAttribute('autocomplete', 'off'); name.setAttribute('autocapitalize', 'words'); name.spellcheck = false;
      name.setAttribute('aria-label', G.t('pa.name'));
      name.addEventListener('change', function () {
        var was = p.name; p.name = name.value = cleanName(name.value); if (was !== p.name) G.nameGone(was); G.save();
        var at = root.querySelector('[data-act=kid-' + i + '] span'); if (at) at.firstChild.textContent = G.profileName(p, i);   // the side keeps up
      });
      name.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') name.blur(); });
      nm.appendChild(name);
      if (i === G.slot) nm.appendChild(G.el('div', 'pl-now', G.t('pa.playing')));
      r.appendChild(nm);
      var cls = G.el('div', 'pl-class');
      cls.appendChild(G.el('div', 'pl-cap', G.t('pa.grade')));
      cls.appendChild(seg(G.startGrades(p.grade | 0).map(function (g) { return { v: g, html: G.gradeLabel(g).big }; }), p.grade | 0, function (g) {
        if (g === (p.grade | 0)) return;
        ask(G.t('gu.askTall', { name: esc(G.profileName(p, i)), grade: G.gradeLabel(g).full }), function () {
          p.grade = g; p.levels = null; goalAt = allAt = null; if (p.brain) delete p.brain.pg; G.save(); if (i === G.slot) G.createBrain(); rerender();
        });
        [].forEach.call(cls.querySelectorAll('.seg-btn'), function (x) { var on = x.dataset.act === 'class-' + i + '-' + (p.grade | 0); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });   // until it is a yes
      }, 'class-' + i));
      r.appendChild(cls);
      var del = G.el('button', 'btn btn-danger pl-del', G.icon('close') + '<span>' + G.t('pa.del') + '</span>');
      del.dataset.act = 'delete-player-' + i;
      G.tap(del, function () { askDelete(root, i, rerender); });
      r.appendChild(del);
      list.appendChild(r);
    });
    body.appendChild(list);
    body.appendChild(button('gu-btn is-quiet gu-switchp', G.icon('paw') + G.t('pa.switch'), 'switch-player', function () { G.go('title'); }));
  }

  function askDelete(root, i, rerender) {
    var p = G.data.profiles[i]; if (!p) return;
    root.querySelectorAll('.pl-ask-wrap').forEach(function (n) { n.remove(); });
    var wrap = G.el('div', 'pl-ask-wrap'); wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-modal', 'true'); wrap.setAttribute('aria-label', G.t('pa.del')); wrap.tabIndex = -1;
    wrap.addEventListener('keydown', function (e) { if (e.key === 'Escape') wrap.remove(); });
    var box = G.el('div', 'pl-ask panel pop-in');
    box.appendChild(G.picture(G.partnerId(p), 'pl-ask-pic'));
    box.appendChild(G.el('div', 'pl-ask-q h', G.t('pa.delQ', { name: esc(G.profileName(p, i)) })));
    var btns = G.el('div', 'pl-ask-btns');
    var yes = G.el('button', 'btn btn-danger', G.icon('close') + '<span>' + G.t('pa.delYes') + '</span>'); yes.dataset.act = 'delete-yes';
    var no = G.el('button', 'btn', G.t('pa.delNo')); no.dataset.act = 'delete-no';
    G.tap(no, function () { wrap.remove(); });
    G.tap(yes, function () {
      var wasOpen = i === G.slot;
      G.nameGone(p.name);
      if (G.feedback) G.feedback.forget(p); // the notes this player left (src/feedback.js) go with him
      G.data.profiles[i] = null;
      if (G.data.last === i || !G.data.profiles[G.data.last]) { var f = G.data.profiles.findIndex(Boolean); G.data.last = f < 0 ? 0 : f; }
      if (wasOpen) { G.profile = null; G.slot = -1; G.brain = null; }
      G.save();
      wrap.remove();
      if (S && S.home === i) S.home = -1;
      if (wasOpen || !G.data.profiles.some(Boolean)) { G.go('title'); return; }
      rerender();
    });
    btns.appendChild(no); btns.appendChild(yes);
    box.appendChild(btns);
    wrap.appendChild(box);
    root.appendChild(wrap); wrap.focus({ preventScroll: true });
  }

  function testTab(body) {
    var p = G.profile;
    var box = G.el('div', 'test-box');
    box.appendChild(G.el('div', 'test-note', G.t('pa.testNote')));
    function dayText() { var d = new Date(2026, 0, 1 + G.today()); return G.t('pa.day', { n: d.toLocaleDateString(G.LOCALE[G.lang], { weekday: 'long', day: 'numeric', month: 'long' }) }); }
    var day = G.el('div', 'test-day num', dayText());
    box.appendChild(day);
    var next = G.el('button', 'btn', G.icon('moon') + G.t('pa.nextDay')); next.dataset.act = 'next-day';
    G.tap(next, function () { p.dayOffset = (p.dayOffset | 0) + 1; G.ensureDaily(); G.save(); day.textContent = dayText(); });
    box.appendChild(next);
    var reset = G.el('button', 'btn btn-danger', G.icon('close') + '<span>' + G.t('pa.reset') + '</span>'); reset.dataset.act = 'reset-player';
    var armed = false;
    G.tap(reset, function () {
      if (!armed) { armed = true; reset.classList.add('armed'); reset.querySelector('span').textContent = G.t('pa.resetSure'); return; }
      G.nameGone(p.name);
      if (G.feedback) G.feedback.forget(p);
      G.data.profiles[G.slot] = null; G.profile = null; G.slot = -1; G.brain = null;
      var f = G.data.profiles.findIndex(Boolean); if (f >= 0) G.data.last = f;
      G.save(); G.go('title');
    });
    box.appendChild(reset);
    body.appendChild(box);
  }

  // the percent question over the page, before a grown-up's first word to Steve in this visit
  function askPercent(yes) {
    var root = S.root, pg = root.querySelector('.pa-page'), over = G.el('div', 'fbk-gate pa-gate');
    if (!pg || root.querySelector('.pa-gate')) return;
    function away() { over.remove(); pg.inert = false; }
    var x = button('btn btn-round fbk-close', G.icon('close'), 'write-gate-close', away); x.setAttribute('aria-label', G.t('gu.close'));
    G.grownGate(over, function () { away(); yes(); }).appendChild(x);
    over.addEventListener('keydown', function (e) { if (e.key === 'Escape') away(); });
    pg.inert = true; root.appendChild(over); x.focus({ preventScroll: true });
  }

  // slice 9: a note to Steve. It becomes one play data row (kind feedback, data.text), with no player at all and only its day.
  function writeTab(body) {
    var box = G.el('div', 'fb-box');
    box.appendChild(G.el('div', 'fb-head h', G.t('pa.fbHead')));
    box.appendChild(G.el('div', 'set-note fb-intro', G.t('pa.fbIntro')));
    var off = G.settings.playData !== true, noSync = !(G.playlog && G.playlog.on);
    var area = G.el('textarea', 'fb-text'); area.maxLength = FB_MAX; area.rows = 5; area.dataset.act = 'feedback-text';
    area.placeholder = G.t('pa.fbPh'); area.setAttribute('aria-label', G.t('pa.fbPh')); area.spellcheck = true;
    var foot = G.el('div', 'fb-foot'), count = G.el('span', 'fb-count num', '0 / ' + FB_MAX), status = G.el('div', 'fb-status');
    var send = G.el('button', 'btn btn-gold fb-send is-off', G.icon('check') + '<span>' + G.t('pa.fbSend') + '</span>');
    send.type = 'button'; send.dataset.act = 'feedback-send';
    function text() { return area.value.trim(); }
    // closed until the percent question is answered, once for each visit to the page
    area.readOnly = !S.mayWrite;
    area.addEventListener('focus', function () {
      if (S.mayWrite) return;
      area.blur(); askPercent(function () { S.mayWrite = true; area.readOnly = false; area.focus({ preventScroll: true }); });
    });
    area.addEventListener('input', function () {
      if (area.value.length > FB_MAX) area.value = area.value.slice(0, FB_MAX);
      count.textContent = area.value.length + ' / ' + FB_MAX;
      send.classList.toggle('is-off', !text() || off || noSync);
      status.textContent = ''; status.className = 'fb-status';
    });
    G.tap(send, function () {
      if (off || noSync || !S.mayWrite || !text()) return;
      var row = null;
      try { row = G.playlog.log('feedback', { text: area.value.slice(0, FB_MAX) }); } catch (e) { console.error(e); }
      if (!row) return;
      try { if (G.playlog.flush) G.playlog.flush(); } catch (e) { /* it goes with the next batch */ }
      area.value = ''; count.textContent = '0 / ' + FB_MAX; send.classList.add('is-off');
      status.textContent = G.t('pa.fbThanks'); status.className = 'fb-status is-done';
    });
    if (off || noSync) {
      area.disabled = true; box.classList.add('is-off');
      status.textContent = G.t(noSync ? 'pa.fbNoSync' : 'pa.fbOff'); status.className = 'fb-status is-off';
    } else foot.appendChild(G.el('span', 'set-note fb-who', esc(G.t('pa.fbWho'))));
    box.appendChild(area);
    foot.appendChild(count); foot.appendChild(send);
    box.appendChild(foot); box.appendChild(status);
    // the listening page: every recorded sentence, with "Lyder forkert" (voice.html, a page of its own)
    var vo = G.el('div', 'fb-voice');
    var link = G.el('a', 'btn fb-voice-link', G.icon('speaker') + '<span>' + G.t('pa.voicePage') + '</span>');
    link.href = 'voice.html' + (/[?&]test=1(&|$)/.test(location.search) ? '?test=1' : ''); link.dataset.act = 'voice-page';
    vo.appendChild(link);
    body.appendChild(box); body.appendChild(vo);
  }

  function page(root, tab) {
    root.querySelectorAll('.pa-page,.gu-over').forEach(function (n) { n.remove(); });
    var ks = kids(), child = PAGES.child.indexOf(tab) >= 0, tablet = PAGES.tablet.indexOf(tab) >= 0, all = PAGES.all.indexOf(tab) >= 0;
    if (child && !G.profile) { child = false; all = true; tab = 'all'; }
    if (!child) look(S.home);   // all and the tablet belong to nobody: the one who plays is the open one
    if (tablet && !G.profile && tab !== 'sound') tab = 'players';
    var pg = G.el('div', 'pa-page gu'); root.appendChild(pg);
    // the side: back to the game, everyone, each player, the tablet
    var side = G.el('div', 'gu-side');
    function item(cls, html, act, fn) { var b = button('gu-nav ' + cls, html, act, fn); side.appendChild(b); return b; }
    item('', '<i>' + G.icon('home') + '</i><span>' + G.t('gu.game') + '</span>', 'home', leave);
    item(all ? 'on' : '', '<i>' + G.icon('people') + '</i><span>' + G.t('gu.all') + '</span>', 'tab-all', function () { page(root, 'all'); });
    var many = G.el('div', 'gu-kids'); side.appendChild(many);   // scrolls when there are more than the side can hold
    ks.forEach(function (k) {
      var b = item(child && k.i === G.slot ? 'on' : '', '', 'kid-' + k.i, function () { look(k.i); page(root, child ? tab : 'overview'); });
      many.appendChild(b); b.appendChild(G.picture(G.partnerId(k.p), 'gu-pic')); b.appendChild(G.el('span', '', esc(G.profileName(k.p, k.i)) + '<small>' + G.gradeLabel(k.p.grade).full + '</small>'));
    });
    var tn = item(tablet ? 'on' : '', '<i>' + G.icon('sliders') + '</i><span>' + G.t('gu.tablet') + '</span>', 'tab-tablet', function () { page(root, 'sound'); }); tn.classList.add('is-last');
    var sideVer = G.buildLabel && G.buildLabel('short');
    if (sideVer) {
      var sv = G.el('div', 'gu-ver' + (G.buildInfo && G.buildInfo().channel && G.buildInfo().channel !== 'prod' ? ' is-' + G.buildInfo().channel : ''));
      sv.dataset.act = 'side-version'; sv.textContent = sideVer; sv.title = G.buildLabel('full');
      side.appendChild(sv);
    }
    pg.appendChild(side);
    var main = G.el('div', 'gu-main'), head = G.el('div', 'gu-head'), t1 = '', t2 = '', name = G.profile && esc(G.profileName(G.profile, G.slot)); pg.appendChild(main);
    if (child) {
      var rep = null; try { rep = G.brain && G.brain.report(G.today(), WEEK); } catch (e) { console.error(e); }
      var n = rep ? rep.fresh.length : 0, first = rep && (rep.hard[0] || rep.now[0]);
      t1 = tab === 'steer' ? G.t('gu.h.steer', { name: name }) : tab === 'goals' ? G.t('gu.h.goals', { name: name }) : n ? G.t(n === 1 ? 'gu.h.new1' : 'gu.h.new', { name: name, n: n }) : rep && rep.answered && first ? G.t('gu.h.now', { name: name, s: esc(first.name) }) : rep && rep.answered ? name : G.t('gu.h.start', { name: name });
      t2 = tab === 'steer' ? G.t('gu.h2.steer') : (tab === 'goals' && G.brain ? G.t('gu.levelN', { n: G.brain.progress().level }) + ' · ' : '') + G.gradeLabel(G.profile.grade).full + ' · ' + G.t('gu.h2.week', { n: minutes(G.profile, WEEK) });
    } else { t1 = G.t(all ? 'gu.h.' + tab : 'gu.h.tablet'); t2 = all ? G.t('gu.h2.' + tab) : tab === 'sound' ? G.t('gu.h2.tablet') : tab === 'test' ? G.t('pa.playing') + ': ' + name : ''; }
    head.appendChild(G.el('div', 'gu-h', '<h1>' + t1 + '</h1><small>' + t2 + '</small>'));
    var tabs = G.el('div', 'gu-tabs');
    (child ? PAGES.child : all ? PAGES.all : tablet ? PAGES.tablet.filter(function (t) { return G.profile || t === 'sound' || t === 'players'; }) : []).forEach(function (t) {
      tabs.appendChild(button('pa-tab' + (t === tab ? ' on' : ''), G.t(t === 'all' ? 'gu.t.overview' : t === 'allgoals' ? 'gu.t.goals' : 'gu.t.' + t), t === 'all' ? 'tab-all-over' : 'tab-' + t, function () { page(root, t); })).setAttribute('aria-pressed', t === tab);
    });
    // the children's notes: the tab shows once their button is on, or while there are notes
    var nt = tabs.querySelector('[data-act=tab-notes]');
    if (nt && tab !== 'notes' && !(G.feedback && G.feedback.on())) {
      nt.style.display = 'none';
      if (G.feedback) G.feedback.wanted().then(function (yes) { if (yes) nt.style.display = ''; }).catch(function () { /* no store here: no notes */ });
    }
    if ((INFO[G.lang] || INFO.en)[tab]) head.appendChild(button('gu-i', '<b>i</b>', 'info', function () { infoCard(tab, G.t('gu.t.' + (tab === 'all' ? 'overview' : tab === 'allgoals' ? 'goals' : tab))); })).setAttribute('aria-label', G.t('gu.info'));
    if (tabs.childNodes.length) head.appendChild(tabs);
    main.appendChild(head);
    var body = G.el('div', 'gu-body gu-is-' + tab), again = function () { page(root, tab); }; main.appendChild(body);
    if (tab === 'overview') overviewTab(body, again);
    else if (tab === 'goals') goalsTab(body, again);
    else if (tab === 'steer') steerTab(body, again);
    else if (tab === 'all') allTab(body, again);
    else if (tab === 'allgoals') allGoalsTab(body, again);
    else if (tab === 'notes') { if (G.feedback) G.feedback.tab(body, again); }
    else if (tab === 'sound') soundTab(body, again);
    else if (tab === 'players') playersTab(root, body, again);
    else if (tab === 'write') writeTab(body);
    else testTab(body);
  }
  // back to the game: the player who was playing is the open one again, whoever was looked at
  function leave() {
    look(S.home);
    G.go(G.profile ? 'camp' : 'title');
  }

  G.grownGate = function (root, onOpen) { return gate(root, onOpen, percent); };
  G.screens.parent = {
    enter: function (root, params) {
      // with no open player only the title's "Ret spillere" may come here
      var manage = !G.profile;
      if (manage && !(params && params.manage)) { G.go('title'); return; }
      S = { root: root, home: manage ? -1 : G.slot }; goalAt = allAt = null;
      G.music(null);
      root.appendChild(G.el('div', 'bg pa-bg'));
      // a try link (src/try.js) opens the page itself: its child is made up. And who comes back from the welcome was here already
      if (G.trying || (params && params.guided)) { page(root, (params && params.tab) || 'overview'); return; }
      var g = gate(root, function () { g.remove(); hb.remove(); page(root, manage ? 'players' : 'overview'); }), hb = G.homeButton(root, leave) || root.querySelector('[data-act=home]');
    },
    exit: function () { S = null; }
  };
})();
