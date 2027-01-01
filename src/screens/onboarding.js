/* The grown-up's welcome, once before the first player (design/onboarding-wizard/mockup-opus.html, approved 2026-12-30):
     1 hello, 2 the family's data and the yes or no, 3a-3c the gear, the tent and the map on the camp itself,
     4 who plays (name, class) and play time for this visit, 5 the handover, then the child's own first screen: the three
     GroMonsters to choose from (setup.js). Shorter since 2026-12-31: the drawer of 3a opens by itself, and the first time
     goes from there straight to 4; the tent and the map (3b, 3c) are for a look from the grown-ups' page. The name and the
     class were the child's own first screens, and one who cannot read met a text field before a GroMonster.
   G.boot opens it when G.firstVisit() says so. The grown-ups' page opens it again with { replay: true, manage: ... }: then
   the last button is Færdig and leads back there, and no player is made or changed. Step 2 then says what is chosen now:
   Fortsæt leaves it as it is, and the calm button under it changes it on the spot. ?try=onboarding shows it with
   nothing saved. The parent sets the pace: only a button moves on, never a clock.
   On an iPad or iPhone in the browser one card comes before all this: put the game on the home screen and open it there, since
   the two keep their saves apart. "Fortsæt i browseren" goes on, nothing is asked, saved or sent (?try=ipad-first shows it).
   What it saves: G.setPlayData (the yes or no), G.setVisitTimer (in memory only) and settings.onboard. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G;
  G.i18n.add({
    da: { 'ob.home': 'Tryk på {icon}, vælg “Føj\u00a0til\u00a0hjemmeskærm”, og åbn spillet derfra.', 'ob.homeOn': 'Fortsæt i browseren', 'ob.share': 'Del', 'ob.on': 'Fortsæt', 'ob.next': 'Næste', 'ob.back': 'Tilbage', 'ob.shut': 'Luk',
      'ob.hi': 'Velkommen til GroMonsters', 'ob.hiText': 'Et eventyr, hvor børn i 0.⁠–⁠3. klasse lærer og får nye venner.',
      'ob.why1': 'Tal, dansk, mønstre og trivsel', 'ob.why2': 'Opgaver, der passer til dit barn', 'ob.why3': 'Du kan se, hvad dit barn lærer',
      'ob.safe': 'Vi passer godt på jeres data', 'ob.safe1': 'Ingen reklamer eller chat', 'ob.safe2': 'Spillernavne og skærmoptagelser sendes ikke', 'ob.safe3': 'Gemmes sikkert i EU og kan slettes igen',
      'ob.ask': 'Må vi få spilledata og børnenes beskeder, så vi kan gøre spillet bedre?', 'ob.yes': 'Ja, del spilledata og børnenes beskeder', 'ob.no': 'Nej tak', 'ob.none': 'Denne udgave sender ingen data',
      'ob.nowOn': 'Valgt nu: Deler spilledata og børnenes beskeder', 'ob.nowOff': 'Valgt nu: Ingen data sendes', 'ob.stop': 'Slå deling fra',
      'ob.read': 'Læs vilkår og privatliv', 'ob.legal': 'Vilkår og privatliv', 'ob.priv': 'Privatliv', 'ob.terms': 'Vilkår',
      'ob.round': 'Rundt i lejren', 'ob.gear': 'Indstillinger', 'ob.tent': 'Teltet', 'ob.map': 'Kortet',
      'ob.sayGear': 'Tryk på <b class="now">Indstillinger</b>.', 'ob.sayTent': 'I <b class="now">teltet</b> bor jeres GroMonsters og ting fra lejren.', 'ob.sayMap': 'Tryk på <b class="now">Kortet</b> for at finde nye GroMonsters.',
      'ob.music': 'Musik', 'ob.musicDoes': 'Tænd eller sluk', 'ob.fb': 'Feedback', 'ob.fbDoes': 'Giv os hurtig feedback', 'ob.adults': 'Voksne', 'ob.adultsDoes': 'Hold inde for Forældresiden',
      'ob.time': 'Spilletid i dag?', 'ob.noTimer': 'Ingen timer', 'ob.who': 'Hvem skal spille?', 'ob.name': 'Fornavn', 'ob.namePh': 'Fornavn (valgfrit)', 'ob.nameSafe': 'Navnet gemmes kun på enheden', 'ob.class': 'Hvilken klasse?', 'ob.turn': 'Nu er det {name} tur!', 'ob.give': 'Giv skærmen til dit barn', 'ob.go': 'Så begynder eventyret!',
      'ob.ready': 'Alt er klar!', 'ob.ready2': 'Nu er dit barn klar til at spille!', 'ob.start': 'Start eventyret', 'ob.done': 'Færdig' },
    en: { 'ob.home': 'Tap {icon}, choose “Add to Home Screen”, and open the game from there.', 'ob.homeOn': 'Go on in the browser', 'ob.share': 'Share', 'ob.on': 'Continue', 'ob.next': 'Next', 'ob.back': 'Back', 'ob.shut': 'Close',
      'ob.hi': 'Welcome to GroMonsters', 'ob.hiText': 'An adventure where children in grades 0 to 3 learn and make new friends.',
      'ob.why1': 'Numbers, Danish, patterns and well-being', 'ob.why2': 'Tasks that fit your child', 'ob.why3': 'You can see what your child learns',
      'ob.safe': 'We take good care of your data', 'ob.safe1': 'No ads or chat', 'ob.safe2': 'Never the child\'s name or screen recordings', 'ob.safe3': 'Kept safely in the EU and can be deleted again',
      'ob.ask': 'May we have play data and the children\'s notes, to make the game better?', 'ob.yes': 'Yes, share play data and the children\'s notes', 'ob.no': 'No thanks', 'ob.none': 'This version sends no data',
      'ob.nowOn': 'Chosen now: Sharing play data and the children\'s notes', 'ob.nowOff': 'Chosen now: No data is sent', 'ob.stop': 'Turn sharing off',
      'ob.read': 'Read terms and privacy', 'ob.legal': 'Terms and privacy', 'ob.priv': 'Privacy', 'ob.terms': 'Terms',
      'ob.round': 'Around the camp', 'ob.gear': 'Settings', 'ob.tent': 'The tent', 'ob.map': 'The map',
      'ob.sayGear': 'Tap <b class="now">Settings</b>.', 'ob.sayTent': 'Your GroMonsters and things from the camp live in <b class="now">the tent</b>.', 'ob.sayMap': 'Tap <b class="now">the map</b> to find new GroMonsters.',
      'ob.music': 'Music', 'ob.musicDoes': 'On or off', 'ob.fb': 'Feedback', 'ob.fbDoes': 'Give us quick feedback', 'ob.adults': 'Grown-ups', 'ob.adultsDoes': 'Hold for the grown-ups\' page',
      'ob.time': 'Play time today?', 'ob.noTimer': 'No timer', 'ob.who': 'Who is playing?', 'ob.name': 'First name', 'ob.namePh': 'First name (optional)', 'ob.nameSafe': 'The name stays on your device', 'ob.class': 'Which grade?', 'ob.turn': 'It is {name} turn!', 'ob.give': 'Give the screen to your child', 'ob.go': 'The adventure begins!',
      'ob.ready': 'All set!', 'ob.ready2': 'Your child is ready to play!', 'ob.start': 'Start the adventure', 'ob.done': 'Done' }
  });

  // The full text, in Danish only. No lawyer has read it yet: that comes before a wide launch (SECURITY.md section 6).
  var PRIV = '<h3>Hvem har ansvaret?</h3>' +
    '<p>Revisa ApS (CVR 39357755). Skriv til steven@revisa.dk, hvis I har spørgsmål om data.</p>' +
    '<h3>Hvis I ikke siger ja</h3>' +
    '<p>Der sendes ingen spilledata eller beskeder. Navn, fremskridt og børnenes beskeder bliver på jeres enhed. Hele spillet virker på samme måde.</p>' +
    '<h3>Hvis I siger ja</h3>' +
    '<p>Når I trykker ja, bekræfter I, at I er barnets forælder eller værge.</p>' +
    '<p>Spillet sender:</p>' +
    '<ul>' +
    '<li>hvilke opgaver barnet får (fag og trin), om svaret er rigtigt, og hvornår</li>' +
    '<li>kampe, nye GroMonsters, klassetrin, spilletid og hvilke skærme der bruges</li>' +
    '<li>fejl i spillet, skærmens størrelse og spillets udgave</li>' +
    '<li>tilfældige numre for barnet, enheden og besøget, og jeres familiekode</li>' +
    '<li>børnenes beskeder (tommel op eller ned og det, barnet har skrevet), sammen med det, der var på skærmen og skete der de sidste to minutter, det præcise tidspunkt, barnets tilfældige nummer og jeres familiekode</li>' +
    '<li>det, en voksen selv skriver til os, sammen med det, der skete på skærmen, hvis I giver tommel ned</li>' +
    '</ul>' +
    '<p>Spillet sender aldrig skærmoptagelser, lyd eller billeder, og spillernavne bliver på enheden. Skriver barnet et af navnene i en besked til os, fjernes det, før beskeden sendes. Andre navne, kælenavne og navne med stavefejl fanges ikke.</p>' +
    '<h3>Hvorfor?</h3>' +
    '<p>Kun for at gøre opgaverne og spillet bedre. Data sælges aldrig og bruges aldrig til reklame.</p>' +
    '<h3>Hvem læser data?</h3>' +
    '<p>Vi læser spilledata og beskeder med AI-værktøjerne Claude (Anthropic) og Gemini (Google). Hos dem kan data blive behandlet uden for EU. Vi bruger konti, hvor data ifølge vilkårene ikke bruges til at træne AI.</p>' +
    '<h3>Lovgrundlag</h3>' +
    '<p>Jeres samtykke (databeskyttelsesforordningen artikel 6 og 8). Når barnet er under 15 år, er det forælderen eller værgen, der giver det (databeskyttelsesloven § 6).</p>' +
    '<h3>Hvor ligger data?</h3>' +
    '<ul>' +
    '<li>Spilledata og børnenes beskeder gemmes hos Supabase på servere i Vesteuropa.</li>' +
    '<li>Selve spillet hentes fra GitHub Pages i USA. Når siden hentes, kan GitHub se jeres IP-adresse. Det sker, uanset om I siger ja til data.</li>' +
    '</ul>' +
    '<h3>Hvor længe?</h3>' +
    '<p>Data slettes automatisk, når der ikke er spillet i 12 måneder.</p>' +
    '<h3>Jeres rettigheder</h3>' +
    '<p>I kan trække samtykket tilbage på Forældresiden. Så stopper afsendelsen med det samme. Det, der allerede er sendt, bliver liggende, indtil I beder om at få det slettet, eller fristen på 12 måneder er gået.</p>' +
    '<p>I kan bede om indsigt, rettelse, en kopi eller sletning. Familiekoden finder I på Forældresiden under Indstillinger. Send den til steven@revisa.dk. Vi svarer senest efter 30 dage. I kan også klage til Datatilsynet på datatilsynet.dk.</p>';
  var VILK = '<h3>En testudgave</h3>' +
    '<p>GroMonsters er i en lukket test for inviterede familier. Der kan være fejl, og spillet kan ændre sig.</p>' +
    '<h3>Pris</h3>' +
    '<p>Det koster ikke noget at være med i testen, og der kan ikke købes noget i spillet.</p>' +
    '<h3>Jeres fremskridt</h3>' +
    '<p>Fremskridt gemmes i browseren på jeres enhed. Sletter I browserens data, forsvinder barnets GroMonsters, og de kan ikke hentes igen.</p>' +
    '<h3>Stemmen</h3>' +
    '<p>Stemmen i spillet er lavet med AI.</p>' +
    '<h3>Skolen</h3>' +
    '<p>Spillet er øvelse i fritiden. Det erstatter ikke undervisningen eller den daglige læsning, og overblikket på Forældresiden er ikke en prøve eller en bedømmelse.</p>' +
    '<h3>Stop når som helst</h3>' +
    '<p>I kan altid holde op med at bruge spillet. Bed om at få data slettet, hvis I har sagt ja til at sende dem.</p>';
  var PAGE = '<div id="ob-camp" aria-hidden="true">' +
    '<div class="ob-base"></div><div class="ob-base ob-patch"></div>' +
    '<div class="ob-th" id="ob-tent" style="left:380.4px;top:212.3px;width:420px;height:328px;transform:scale(.7978)"><div class="ob-b"><img class="ob-halo" src="assets/camp3d/halo.webp" alt="" style="left:100px;top:60px;width:260px;height:260px"><img src="assets/camp3d/tent.webp" alt=""><img class="ob-rim" src="assets/camp3d/tent_r.webp" alt=""></div></div>' +
    '<div class="ob-peek"><img id="ob-peek" src="assets/creatures/3d/kulli.webp" alt=""></div>' +
    '<div class="ob-glow"></div>' +
    '<div class="ob-th" id="ob-pit" style="left:590.2px;top:498.8px;width:330px;height:242px;transform:scale(.6411)"><img src="assets/camp3d/pit.webp" alt=""><canvas id="ob-flame" width="138" height="333"></canvas></div>' +
    '<div class="ob-th ob-mon" id="ob-crabbi" style="left:1016.3px;top:363.8px;width:390px;height:336px;transform:scale(-.4013,.4013)"><div class="ob-contact" style="left:40px;top:260px;width:310px;height:80px"></div><div class="ob-b" style="animation-delay:-1.1s"><img src="assets/camp3d/crabbi-sit.webp" alt=""><img src="assets/camp3d/crabbi-sit_c.webp" alt="" style="opacity:.16"><img src="assets/camp3d/crabbi-sit_g.webp" alt="" style="opacity:.6"><img class="ob-face l" src="assets/camp3d/crabbi-laugh.webp" alt=""></div></div>' +
    '<div class="ob-th ob-mon" id="ob-elko" style="left:1160.7px;top:286.6px;width:330px;height:416px;transform:scale(-.4769,.4769)"><div class="ob-contact" style="left:40px;top:370px;width:250px;height:64px"></div><div class="ob-b" style="animation-delay:-2.2s"><img src="assets/camp3d/elko-sit.webp" alt=""><img src="assets/camp3d/elko-sit_c.webp" alt="" style="opacity:.3"><img src="assets/camp3d/elko-sit_g.webp" alt="" style="opacity:.5"><img class="ob-face l" src="assets/camp3d/elko-laugh.webp" alt=""></div></div>' +
    '<div class="ob-th" style="left:32.5px;top:277px;width:120px;height:289px;transform:scale(1.4914)"><img class="ob-sh" src="assets/camp3d/pennant_s.webp" alt="" style="transform-origin:50% 321px;transform:matrix(1,0,.815,-.13,0,0)"><img src="assets/camp3d/pennant.webp" alt=""></div>' +
    '<div class="ob-th ob-mon" id="ob-mosli" style="left:172px;top:215.1px;width:390px;height:422px;transform:scale(.8103)"><div class="ob-contact" style="left:70px;top:384px;width:270px;height:56px"></div><div class="ob-b"><img src="assets/camp3d/mosli-sit.webp" alt=""><img src="assets/camp3d/mosli-sit_g.webp" alt="" style="opacity:.6"><img class="ob-face k" src="assets/camp3d/mosli-blink.webp" alt=""><img class="ob-face l" src="assets/camp3d/mosli-laugh.webp" alt=""></div></div>' +
    '<div class="ob-th" id="ob-toys" style="left:804.9px;top:610.5px;width:140px;height:134px;transform:scale(1.1307)"><img class="ob-sh" src="assets/camp3d/toys_s.webp" alt="" style="transform-origin:50% 166px;transform:matrix(1,0,-.368,-.241,0,0)"><img src="assets/camp3d/toys.webp" alt=""><img class="ob-rim" src="assets/camp3d/toys_r.webp" alt=""></div>' +
    '<div class="ob-th" id="ob-sign" style="left:1009.5px;top:484.1px;width:286px;height:293px;transform:scale(.98266)"><img class="ob-sh" src="assets/camp3d/sign_s.webp" alt="" style="transform-origin:50% 325px;transform:matrix(1,0,-.671,-.197,0,0)"><div class="ob-b"><img src="assets/camp3d/sign.webp" alt=""><img class="ob-halo" src="assets/camp3d/halo.webp" alt="" style="left:122px;top:78px;width:200px;height:200px"><img src="assets/camp3d/lantern.webp" alt="" style="left:204px;top:128px;width:40px;height:73px"><img class="ob-rim" src="assets/camp3d/sign_r.webp" alt=""><div class="ob-run" id="ob-run"></div></div></div>' +
    '<div style="position:absolute;left:-158px;bottom:-170px;width:560px;height:479px"><img src="assets/camp3d/leafL.webp" alt=""></div>' +
    '<div class="ob-warm"></div>' +
    '<div class="ob-pal" style="left:432px;top:470px;width:226px;height:226px"><div class="ob-contact" style="left:34px;top:172px;width:164px;height:44px"></div><div class="ob-b"><img src="assets/creatures/3d/narli.webp" alt=""></div></div>' +
    '<div class="ob-pal" style="left:764px;top:446px;width:236px;height:236px"><div class="ob-contact" style="left:26px;top:186px;width:184px;height:46px"></div><div class="ob-b"><img src="assets/creatures/3d/kulli.webp" alt=""></div></div>' +
    '<i class="ob-fly" style="left:350px;top:630px"></i><i class="ob-fly" style="left:840px;top:560px;animation-delay:-2.4s"></i><i class="ob-fly" style="left:120px;top:470px;animation-delay:-4.3s"></i>' +
    '</div>' +
    '<div id="ob-gear" class="ob-round" aria-hidden="true"><svg viewBox="0 0 24 24"><path id="ob-gearPath" fill="currentColor" fill-rule="evenodd" d=""/></svg></div>' +
    '<div id="ob-dim"></div>' +
    '<section id="ob-tour" aria-label="{round}" inert>' +
    '<button class="ob-hit" id="ob-hit" type="button" data-act="ob-hit"></button>' +
    '<div id="ob-drawer" aria-hidden="true">' +
    '<div class="ob-round ob-shut"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3.6" stroke-linecap="round"/></svg></div>' +
    '<div class="ob-row">' +
    '<div class="ob-round"><svg viewBox="0 0 24 24"><path d="M9 17.4V5.4l10-2.2v11.2" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><ellipse cx="6.2" cy="17.6" rx="3.1" ry="2.6" fill="currentColor"/><ellipse cx="16.2" cy="14.6" rx="3.1" ry="2.6" fill="currentColor"/></svg></div>' +
    '<div class="ob-round"><svg viewBox="0 0 24 24"><g stroke="#0b1430" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"><g transform="translate(-.6 -.4) scale(.66)" style="color:#b9ffc6"><rect x="1.9" y="10.1" width="4.9" height="11" rx="1.7" fill="currentColor"/><path d="M8.3 10.9L12 3.5c.4-.8 1.1-1.2 1.9-1 1.4.2 2.2 1.5 1.9 3l-.7 3.4h4.4c1.6 0 2.7 1.4 2.3 2.9l-1.8 7c-.3 1.3-1.4 2.2-2.7 2.2h-6.6c-1.3 0-2.4-1.1-2.4-2.4z" fill="currentColor"/></g><g transform="translate(8.8 24.4) scale(.66 -.66)" style="color:#ffcf8f"><rect x="1.9" y="10.1" width="4.9" height="11" rx="1.7" fill="currentColor"/><path d="M8.3 10.9L12 3.5c.4-.8 1.1-1.2 1.9-1 1.4.2 2.2 1.5 1.9 3l-.7 3.4h4.4c1.6 0 2.7 1.4 2.3 2.9l-1.8 7c-.3 1.3-1.4 2.2-2.7 2.2h-6.6c-1.3 0-2.4-1.1-2.4-2.4z" fill="currentColor"/></g></g></svg></div>' +
    '</div>' +
    '<div class="ob-line"></div>' +
    '<div class="ob-adults"><i></i><svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="12" cy="15.6" r="1.7" fill="rgba(0,0,0,.4)"/></svg><b>{adults}</b></div>' +
    '<div class="ob-ringed"></div><div class="ob-finger"></div>' +
    '</div>' +
    '<svg id="ob-arrow" viewBox="0 0 1280 800" aria-hidden="true">' +
    '<defs><linearGradient id="ob-gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="800"><stop offset="0" stop-color="#ffe487"/><stop offset=".5" stop-color="#ffcf47"/><stop offset="1" stop-color="#ffb01f"/></linearGradient></defs>' +
    '<g id="ob-bob"><path class="ob-o" pathLength="1"/><g class="ob-head"><g class="ob-pop"><path class="ob-ho" d="M0-19L31 0L0 19L6 0Z"/></g></g><path class="ob-g" pathLength="1"/><g class="ob-head"><g class="ob-pop"><path class="ob-hg" d="M1-16L28 0L1 16L7 0Z"/></g></g></g>' +
    '</svg>' +
    '<div id="ob-bubble" class="ob-paper">' +
    '<p id="ob-say" aria-live="polite"></p>' +
    '<div class="ob-foot"><button class="ob-back" type="button" id="ob-tourBack" data-act="ob-back" aria-label="{back}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ob-dots" aria-hidden="true"><i></i><i></i><i></i></div><button class="ob-btn ob-gold" type="button" id="ob-next" data-act="ob-next">{next}</button></div>' +
    '</div>' +
    '</section>' +
    '<section class="ob-card ob-paper" id="ob-c0" inert>' +
    '<h2 tabindex="-1">{home}</h2>' +
    '<button class="ob-btn ob-calm" type="button" data-go="1" data-act="ob-without">{homeOn}</button>' +
    '</section>' +
    '<section class="ob-card ob-paper" id="ob-c1" inert>' +
    '<img class="ob-star" src="assets/creatures/3d/narli.webp" alt="" style="width:330px;left:-32px;top:-222px;animation-delay:-1s">' +
    '<img class="ob-star" src="assets/creatures/3d/kulli.webp" alt="" style="width:330px;left:392px;top:-256px;animation-delay:-2s">' +
    '<img class="ob-star" src="assets/creatures/3d/mosli.webp" alt="" style="width:356px;left:178px;top:-272px">' +
    '<button class="ob-back" type="button" id="ob-leave" data-act="ob-leave" aria-label="{back}" hidden><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<h1 tabindex="-1">{hi}</h1>' +
    '<p>{hiText}</p>' +
    '<ul class="ob-why">' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l2.700 5.700 6.200.8-4.600 4.300 1.200 6.200L12 17l-5.500 3 1.200-6.200L3.100 9.500l6.200-.8z"/></svg></span>{why1}</li>' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4v-5h4v-5h4V5h4"/><path d="M16.500 5H20v3.500"/></svg></span>{why2}</li>' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/></svg></span>{why3}</li>' +
    '</ul>' +
    '<button class="ob-btn ob-gold" type="button" data-go="2" data-act="ob-on">{on}</button>' +
    '</section>' +
    '<section class="ob-card ob-paper" id="ob-c2" inert>' +
    '<button class="ob-back" type="button" data-go="1" data-act="ob-back" aria-label="{back}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<h2 tabindex="-1">{safe}</h2>' +
    '<ul class="ob-points">' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h16V16h-9l-4.500 3.800V16H4z"/><path d="M3 21L21 2.500"/></svg></span>{safe1}</li>' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.800l8 3v5.700c0 4.800-3.300 8.200-8 9.900-4.700-1.700-8-5.100-8-9.900V5.800z"/><path d="M8.300 12l2.700 2.700 4.900-5.200"/></svg></span>{safe2}</li>' +
    '<li><span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><rect x="4.500" y="10.500" width="15" height="10.500" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3M12 14.500v2.500"/></svg></span>{safe3}</li>' +
    '</ul>' +
    '<p class="ob-ask" id="ob-ask">{ask}</p>' +
    '<p class="ob-ask ob-now" id="ob-now" role="status" hidden></p>' +
    '<button class="ob-btn ob-calm" type="button" data-share="1" data-act="ob-yes">{yes}</button>' +
    '<button class="ob-btn ob-calm" type="button" data-share="0" data-act="ob-no">{no}</button>' +
    '<button class="ob-btn ob-gold" type="button" id="ob-pass" data-go="3a" data-act="ob-on" hidden>{on}</button>' +
    '<button class="ob-btn ob-calm" type="button" id="ob-switch" data-act="ob-switch" hidden></button>' +
    '<button class="ob-link" type="button" id="ob-read" data-act="ob-read">{read}</button>' +
    '</section>' +
    '<section class="ob-card ob-paper" id="ob-c4" inert>' +
    '<button class="ob-back" type="button" id="ob-c4back" data-act="ob-back" aria-label="{back}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
    '<div class="ob-clock" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.500" r="8"/><path d="M12 9v4.700l3 2M9.500 2.500h5"/></svg></div>' +
    '<div class="ob-who"><h2 tabindex="-1">{who}</h2>' +
    '<input class="ob-name" id="ob-name" type="text" maxlength="12" data-act="ob-name" placeholder="{namePh}" aria-label="{name}" autocomplete="off" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="done">' +
    '<p class="ob-nameSafe"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><rect x="4.500" y="10.500" width="15" height="10.500" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/></svg>{nameSafe}</p>' +
    '<h3 id="ob-classT">{class}</h3><div class="ob-times ob-classes" role="radiogroup" aria-labelledby="ob-classT"></div></div>' +
    '<h2 class="ob-timeT" tabindex="-1">{time}</h2>' +
    '<div class="ob-times ob-mins" role="radiogroup" aria-label="{time}">' +
    '<button type="button" role="radio" data-min="0" data-act="ob-min-0">{noTimer}</button><button type="button" role="radio" data-min="10" data-act="ob-min-10">10 min.</button><button type="button" role="radio" data-min="15" data-act="ob-min-15">15 min.</button><button type="button" role="radio" data-min="20" data-act="ob-min-20">20 min.</button><button type="button" role="radio" data-min="30" data-act="ob-min-30">30 min.</button>' +
    '</div>' +
    '<button class="ob-btn ob-gold" type="button" id="ob-c4on" data-act="ob-on">{on}</button>' +
    '</section>' +
    '<section class="ob-card" id="ob-c5" inert>' +
    '<h2 tabindex="-1"><b id="ob-ready">{ready}</b> <span id="ob-ready2">{ready2}</span></h2>' +
    '<div class="ob-chip" id="ob-chip" hidden><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13.500" r="8"/><path d="M12 9v4.700l3 2M9.500 2.500h5"/></svg><span id="ob-chipMin"></span></div>' +
    '<button class="ob-btn ob-gold" type="button" id="ob-start" data-act="ob-start"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.500v15a1 1 0 0 0 1.500.900l12-7.500a1 1 0 0 0 0-1.700l-12-7.500A1 1 0 0 0 7 4.500z" fill="currentColor"/></svg><span id="ob-startText">{start}</span></button>' +
    '</section>' +
    '<div class="ob-sun" aria-hidden="true"></div>' +
    '<div id="ob-over" inert>' +
    '<div class="ob-sheet ob-paper" role="dialog" aria-modal="true" aria-labelledby="ob-sheetT">' +
    '<header><h2 id="ob-sheetT">{legal}</h2>' +
    '<div class="ob-tabs" role="tablist"><button type="button" role="tab" data-tab="priv" data-act="ob-tab-priv" aria-controls="ob-priv">{priv}</button><button type="button" role="tab" data-tab="vilk" data-act="ob-tab-vilk" aria-controls="ob-vilk">{terms}</button></div>' +
    '<button class="ob-back" type="button" id="ob-close" data-act="ob-close" aria-label="{shut}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></button></header>' +
    '<div class="ob-body" id="ob-body" tabindex="0">' +
    '<div id="ob-priv">@PRIV@</div>' +
    '<div id="ob-vilk" hidden>@VILK@</div>' +
    '</div>' +
    '</div>' +
    '</div>';

  var SHARE = '<svg viewBox="0 0 24 24" role="img" aria-label="{share}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7.800 7L12 2.800 16.200 7"/><path d="M8 10.500H5.500V21h13V10.500H16"/></svg>';   // the sign on the Share button in Safari
  var FULL = ['1', '2', '3a', '3b', '3c', '4', '5'], FIRST = ['1', '2', '3a', '4', '5'];   // seen again, and the first time
  // the three places. on: what lights up. hit: where it can be tapped. spot: x, y, rx, ry of the light. at: the bubble's
  // left, top, width. line: the arrow, from the bubble (b) to the place
  var TOUR = {
    '3a': { n: 0, on: '#ob-gear', label: 'ob.gear', say: 'ob.sayGear', hit: [1178, 6, 96, 96], spot: [1226, 54, 130, 130], at: [384, 24, 398],
      line: function (b) { return 'M' + (b.r + 18) + ' ' + (b.t + 84) + 'C' + (b.r + 90) + ' 70 1010 34 1128 49'; } },
    '3b': { n: 1, on: '#ob-tent', label: 'ob.tent', say: 'ob.sayTent', hit: [424, 206, 284, 268], spot: [556, 346, 320, 270], at: [740, 60, 430],
      line: function (b) { return 'M' + (b.l + 84) + ' ' + (b.b + 18) + 'C' + (b.l + 62) + ' ' + (b.b + 104) + ' 792 424 726 394'; } },
    '3c': { n: 2, on: '#ob-sign', label: 'ob.map', say: 'ob.sayMap', hit: [1006, 482, 270, 292], spot: [1146, 626, 340, 320], at: [494, 282, 384],
      line: function (b) { return 'M' + (b.l + 200) + ' ' + (b.b + 18) + 'C' + (b.l + 222) + ' ' + (b.b + 126) + ' 830 648 942 612'; } }
  };
  var stop = null;   // takes this visit's clocks and key listener down

  function enter(root, params) {
    var replay = !!params.replay, still = G.isStill(), step = null, open = false, busy = false, gone = false, timers = [], clocks = [], runA = null;
    // a copy that can not send asks for nothing. A try link shows the real question: nothing it does is saved or sent
    var asks = !!(G.playlog && G.playlog.on) || !!G.trying;
    var who = !replay && params.who || null;   // back from the child's first choice: the answers stand there, to be put right
    var minutes = replay || who ? G.visitMinutes() : 0, picked = false, ORDER = replay ? FULL : FIRST, grade = who ? who.grade : null, leaving = false;
    root.classList.add('ob'); root.classList.toggle('is-first', !replay); root.dataset.step = '1';
    root.innerHTML = PAGE.replace(/\{(\w+)\}/g, function (m, k) { return G.t('ob.' + k); }).replace('{icon}', SHARE.replace('{share}', G.t('ob.share'))).replace('@PRIV@', PRIV).replace('@VILK@', VILK);
    function $(s) { return root.querySelector(s); }
    function all(s) { return [].slice.call(root.querySelectorAll(s)); }
    var dim = $('#ob-dim'), tour = $('#ob-tour'), bubble = $('#ob-bubble'), arrow = $('#ob-arrow'), drawer = $('#ob-drawer'), hit = $('#ob-hit'), gear = $('#ob-gear'), camp = $('#ob-camp'), over = $('#ob-over');

    function later(f, ms) { timers.push(setTimeout(f, ms)); }
    function every(f, ms) { if (!still) clocks.push(setInterval(f, ms)); }
    function anim(e, frames, o) { return still ? null : e.animate(frames, o); }

    if (!asks || replay) { all('[data-share]').forEach(function (b) { b.hidden = true; }); $('#ob-pass').hidden = false; }
    if (!asks) $('#ob-ask').textContent = G.t('ob.none');
    // seen again: what is chosen now stands there. Only the calm button changes it, and it stays on this step
    else if (replay) {
      var flipped = 0;
      $('#ob-ask').hidden = true; $('#ob-now').hidden = $('#ob-switch').hidden = false; paintNow();
      G.tap($('#ob-switch'), function () {
        if (Date.now() - flipped < 700) return;   // a double tap on "Slå deling fra" must never turn into a yes
        flipped = Date.now(); G.setPlayData(G.settings.playData !== true); paintNow();
      });
    }
    function paintNow() {
      var on = G.settings.playData === true;
      $('#ob-now').innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.500"/><path d="' + (on ? 'M7.500 12.300l3 3 6-6.300' : 'M7.500 12h9') + '"/></svg><span>' + G.t(on ? 'ob.nowOn' : 'ob.nowOff') + '</span>';
      $('#ob-now').dataset.on = on ? '1' : '0'; $('#ob-switch').textContent = G.t(on ? 'ob.stop' : 'ob.yes');
    }
    if (replay) { $('#ob-startText').textContent = G.t('ob.done'); $('#ob-start svg').remove(); $('#ob-leave').hidden = false; }

    // the game's own gear (screens/camp3d.js)
    (function () {
      var d = '', n = 8, i, a, r;
      for (i = 0; i < n * 4; i++) { a = (i - .5) / (n * 4) * 6.2832 + (i % 4 === 0 ? .03 : i % 4 === 1 ? -.03 : 0); r = i % 4 < 2 ? 10.6 : 7.9; d += (i ? 'L' : 'M') + (12 + Math.cos(a) * r).toFixed(2) + ' ' + (12 + Math.sin(a) * r).toFixed(2); }
      $('#ob-gearPath').setAttribute('d', d + 'ZM12 8.3a3.7 3.7 0 1 0 0 7.4a3.7 3.7 0 1 0 0-7.4Z');
    })();
    for (var em = 0; em < 12; em++) { var eb = G.el('i', 'ob-ember'); eb.style.cssText = 'left:' + (650 + em * 37 % 90) + 'px;animation-delay:' + -em * .43 + 's;--ob-dx:' + (em * 53 % 220 - 110) + 'px'; camp.appendChild(eb); }
    // the painted fire: 32 pictures in one sheet
    (function () {
      var sheet = new Image(), c = $('#ob-flame').getContext('2d'), n = 0;
      function burn() { var f = n++ % 32; c.clearRect(0, 0, 138, 333); c.drawImage(sheet, f % 8 * 138, Math.floor(f / 8) * 233, 138, 233, 0, 100, 138, 233); }
      sheet.onload = function () { if (gone) return; burn(); every(burn, 82); };
      sheet.src = 'assets/camp3d/fire-a.webp';
    })();
    every(function () { var m = $('#ob-mosli'); m.classList.add('blink'); setTimeout(function () { m.classList.remove('blink'); }, 150); }, 3700);

    function hop(e, h) { anim(e, [{ transform: 'scale(1.1,.86)' }, { transform: 'translateY(' + -h + 'px) scale(.94,1.08)', easing: 'ease-in' }, { transform: 'scale(1.12,.86)' }, { transform: 'translateY(' + -h * .3 + 'px)' }, { transform: 'none' }], { duration: 680, easing: 'ease-out' }); }
    function burst(x, y, n, r) {
      if (still) return;
      for (var i = 0; i < n; i++) (function () {
        var e = G.el('i', 'ob-bit'), a = Math.random() * 6.28, d = r * (.5 + Math.random() * .6), dx = Math.cos(a) * d, dy = Math.sin(a) * d * .8, s = .5 + Math.random() * .8;
        root.appendChild(e);
        e.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(.2)', opacity: 0 }, { transform: 'translate(' + (x + dx * .6) + 'px,' + (y + dy * .6 - 40) + 'px) scale(' + s + ') rotate(80deg)', opacity: 1, offset: .35 }, { transform: 'translate(' + (x + dx) + 'px,' + (y + dy) + 'px) scale(.3) rotate(200deg)', opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'ease-out' }).onfinish = function () { e.remove(); };
      })();
    }
    function cheer(on) { all('.ob-mon,.ob-pal').forEach(function (m, i) { m.classList.toggle('laugh', on); if (on) later(function () { hop(m.querySelector('.ob-b'), 60); }, 200 + i * 120); }); }

    // what is in the drawer: the same three signs as on the buttons beside it
    var signs = all('#ob-drawer .ob-row svg, #ob-drawer .ob-adults svg');
    function what(icon, cls, name) { return '<span class="ob-what"><span class="ob-round ' + cls + '">' + icon.outerHTML + '</span><span><strong>' + G.t(name) + '</strong>' + G.t(name + 'Does') + '</span></span>'; }
    var DRAWER = what(signs[0], '', 'ob.music') + what(signs[1], '', 'ob.fb') + what(signs[2], 'ob-gate', 'ob.adults');

    function light(x, y, rx, ry, a) { var s = dim.style; s.setProperty('--ob-x', x + 'px'); s.setProperty('--ob-y', y + 'px'); s.setProperty('--ob-rx', rx + 'px'); s.setProperty('--ob-ry', ry + 'px'); s.setProperty('--ob-a', a); }
    function point(line) {
      var b = { l: bubble.offsetLeft, t: bubble.offsetTop, r: bubble.offsetLeft + bubble.offsetWidth, b: bubble.offsetTop + bubble.offsetHeight }, d = line(b), p = $('#ob-arrow .ob-o');
      p.setAttribute('d', d); $('#ob-arrow .ob-g').setAttribute('d', d);
      var L = p.getTotalLength(), e = p.getPointAtLength(L), q = p.getPointAtLength(L - 14), a = Math.atan2(e.y - q.y, e.x - q.x);
      all('#ob-arrow .ob-head').forEach(function (h) { h.setAttribute('transform', 'translate(' + e.x + ' ' + e.y + ') rotate(' + a * 57.2958 + ')'); });
      $('#ob-bob').style.setProperty('--ob-dx', Math.cos(a) * 9 + 'px'); $('#ob-bob').style.setProperty('--ob-dy', Math.sin(a) * 9 + 'px');
      arrow.classList.remove('on'); void arrow.getBoundingClientRect(); arrow.classList.add('on');
    }

    function quiet() {
      timers.forEach(clearTimeout); timers = []; busy = false; open = false; delete root.dataset.open;
      drawer.classList.remove('on', 'hold'); arrow.classList.remove('on'); bubble.classList.remove('on');
      [gear, $('#ob-tent'), $('#ob-sign')].forEach(function (e) { e.classList.remove('lit'); });
      if (runA) { runA.cancel(); runA = null; }
    }

    function go(to) {
      var from = step, t = TOUR[to], card = $('#ob-c' + to);
      quiet(); step = to; root.dataset.step = to[0]; root.dataset.at = to;
      all('.ob-card').forEach(function (c) { c.classList.toggle('on', c === card); c.inert = c !== card; });
      tour.classList.toggle('on', !!t); tour.inert = !t;
      cheer(to === '5');
      if (t) {
        light.apply(null, t.spot.concat(.7));
        if (!TOUR[from]) all('.ob-mon').forEach(function (m, i) { later(function () { hop(m.querySelector('.ob-b'), 40); }, 150 + i * 110); });
        hit.style.cssText = 'left:' + t.hit[0] + 'px;top:' + t.hit[1] + 'px;width:' + t.hit[2] + 'px;height:' + t.hit[3] + 'px'; hit.setAttribute('aria-label', G.t(t.label)); hit.hidden = false;
        later(function () {
          bubble.style.cssText = 'left:' + t.at[0] + 'px;top:' + t.at[1] + 'px;width:' + t.at[2] + 'px'; $('#ob-say').innerHTML = G.t(t.say);
          all('.ob-dots i').forEach(function (d, i) { d.className = i === t.n ? 'now' : ''; });
          bubble.classList.add('on'); $(t.on).classList.add('lit'); point(t.line); $('#ob-next').focus({ preventScroll: true });
          if (to === '3c') path();
          if (to === '3a') later(openDrawer, 1100); else later(answer, 900);
        }, 260);
      } else {
        if (to === '5') light(660, 440, 980, 700, .5); else light(696, 560, 420, 320, .62);
        [].filter.call(card.querySelectorAll('h1,h2'), function (h) { return h.getClientRects().length; })[0].focus({ preventScroll: true });   // never on "Ja": a stray Enter is not a consent
      }
      if (to === '5') {
        // the first time it is a handover: whose turn it is, big enough to be seen by both
        if (!replay) { var n = nameNow(); $('#ob-ready').textContent = n ? G.t('ob.turn', { name: owner(n) }) : G.t('ob.ready'); $('#ob-ready2').textContent = G.t('ob.give'); }
        $('#ob-chip').hidden = !minutes; $('#ob-chipMin').textContent = minutes + ' min.';
        burst(330, 330, 14, 190); later(function () { burst(1010, 400, 14, 190); }, 180); later(function () { burst(640, 150, 18, 340); }, 320);
      }
    }

    // a light walks the path on the map, as in the game
    function path() {
      var way = [[96, 100], [106, 95], [124, 86], [134, 77], [138, 93], [150, 104], [166, 106], [184, 97], [195, 86], [201, 70]];
      runA = anim($('#ob-run'), way.map(function (p, i) { return { transform: 'translate(' + (p[0] - 27) + 'px,' + (p[1] - 27) + 'px) scale(' + (i === way.length - 1 ? 1.5 : 1) + ')', opacity: i && i < way.length - 1 ? 1 : 0 }; }), { duration: 2100, iterations: Infinity });
    }
    // the place answers: once by itself when the light gets there, and on every tap. It never moves the tour on
    function answer() {
      if (busy) return; busy = true; later(function () { busy = false; }, 1300);
      if (step === '3b') {
        anim($('#ob-tent .ob-b'), [{ transform: 'none' }, { transform: 'scale(1.05,1.03)' }, { transform: 'scale(1.01,1.06)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
        anim($('#ob-peek'), [{ transform: 'translateY(80px)', opacity: 0 }, { transform: 'translateY(-4px) rotate(-5deg)', opacity: 1, offset: .25 }, { transform: 'translateY(-4px) rotate(6deg)', opacity: 1, offset: .75 }, { transform: 'translateY(80px)', opacity: 0 }], { duration: 1300, easing: 'ease-in-out' });
        burst(568, 300, 9, 130);
      } else { hop($('#ob-sign .ob-b'), 34); burst(1146, 560, 12, 150); }
    }
    // the drawer opens and stays open. Only "Næste" moves on, and the half second of rest keeps a double tap from skipping it
    function openDrawer() {
      if (open) return;
      open = busy = true; root.dataset.open = '1'; later(function () { busy = false; }, 500);
      hit.hidden = true; arrow.classList.remove('on'); drawer.classList.add('on'); gear.classList.remove('lit'); light(800, 220, 720, 340, .7);
      $('#ob-say').innerHTML = DRAWER; bubble.classList.add('on'); $('#ob-next').focus({ preventScroll: true });
      later(function () { drawer.classList.add('hold'); }, 900);
    }
    function next() {
      if (step === '3a' && !open) openDrawer();
      else if (step !== '3a' || !busy) go(ORDER[ORDER.indexOf(step) + 1]);
    }

    G.tap(hit, function () { if (step === '3a') openDrawer(); else answer(); });
    G.tap($('#ob-next'), next);
    function prev() { go(ORDER[ORDER.indexOf(step) - 1]); }
    G.tap($('#ob-tourBack'), prev);
    G.tap($('#ob-c4back'), prev);
    // who plays: the name may be left empty, the class may not (it decides which tasks come)
    function nameNow() { return $('#ob-name').value.replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12); }
    function owner(n) { return G.lang === 'en' ? n + '\u2019s' : n + (/[sxz]$/i.test(n) ? '\u2019' : 's'); }
    var classes = replay ? [] : G.START_GRADES.map(function (g) {
      var b = G.el('button', '', G.classChip(g)); b.type = 'button'; b.dataset.act = 'ob-class-' + g; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', G.gradeLabel(g).full);
      $('.ob-classes').appendChild(b);
      G.tap(b, function () { grade = g; paintClass(); });
      return b;
    });
    function paintClass() { classes.forEach(function (b, i) { b.setAttribute('aria-checked', G.START_GRADES[i] === grade); }); $('#ob-c4on').classList.toggle('is-wait', !replay && grade == null); }
    if (who) $('#ob-name').value = who.name || '';
    paintClass();
    $('#ob-name').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); this.blur(); } });
    G.tap($('#ob-c4on'), function () {
      if (!replay && grade == null) { var r = $('.ob-classes'); r.classList.remove('nope'); void r.offsetWidth; r.classList.add('nope'); return; }
      $('#ob-name').blur(); go('5');
    });
    all('[data-go]').forEach(function (b) { G.tap(b, function () { go(b.dataset.go); }); });
    all('[data-share]').forEach(function (b) { G.tap(b, function () { G.setPlayData(b.dataset.share === '1'); go('3a'); }); });
    all('.ob-star').forEach(function (s) { s.addEventListener('click', function () { hop(s, 34); }); });
    function back() { G.go('parent', { tab: 'sound', manage: !G.profile, guided: true }); }
    G.tap($('#ob-leave'), back);
    G.tap($('#ob-start'), function () {
      if (picked || !replay) G.setVisitTimer(minutes);   // seen again and not touched: a running timer runs on
      if (replay) { back(); return; }
      if (leaving) return; leaving = true;
      G.settings.onboard = { v: 1, at: Date.now() }; G.save();
      if (G.install) G.install.full();   // as the title's own play button does
      depart();
      setTimeout(function () { if (!gone) G.go('setup', { grade: grade, name: nameNow() }); }, still ? 0 : 1900);
    }, 'pick');
    // the child's tap: the fire flares, everyone jumps, and the light takes the whole screen on the way to the three stones
    function depart() {
      root.classList.add('is-off'); G.sfx('win'); G.say(G.t('ob.go'));
      cheer(true); later(function () { cheer(true); }, 750);
      [[330, 330], [1010, 400], [640, 300], [560, 560], [860, 560]].forEach(function (p, i) { later(function () { burst(p[0], p[1], 16, 260); }, i * 130); });
      later(function () { G.sfx('whoosh'); }, 1000);
    }

    // play time: one of five, with the arrow keys too
    var times = all('[data-min]');
    function paintTimes() {
      var some = times.some(function (b) { return +b.dataset.min === minutes; });
      times.forEach(function (b, i) { var is = +b.dataset.min === minutes; b.setAttribute('aria-checked', is); b.tabIndex = is || (!some && !i) ? 0 : -1; });
    }
    times.forEach(function (b, i) {
      G.tap(b, function () { minutes = +b.dataset.min; picked = true; paintTimes(); });
      b.addEventListener('keydown', function (ev) { var k = ev.code, d = k === 'ArrowRight' || k === 'ArrowDown' ? 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? -1 : 0; if (!d) return; ev.preventDefault(); var n = times[(i + d + times.length) % times.length]; n.click(); n.focus(); });
    });
    paintTimes();

    // the full text
    function tab(id) { all('[data-tab]').forEach(function (x) { x.setAttribute('aria-selected', x.dataset.tab === id); }); $('#ob-priv').hidden = id !== 'priv'; $('#ob-vilk').hidden = id !== 'vilk'; $('#ob-body').scrollTop = 0; }
    function sheet(is) { over.classList.toggle('on', is); over.inert = !is; $('#ob-c2').inert = is; if (is) { tab('priv'); $('#ob-close').focus(); } else $('#ob-read').focus(); }
    all('[data-tab]').forEach(function (x) { G.tap(x, function () { tab(x.dataset.tab); }); });
    G.tap($('#ob-read'), function () { sheet(true); });
    G.tap($('#ob-close'), function () { sheet(false); });
    over.addEventListener('click', function (ev) { if (ev.target === over) sheet(false); });
    function key(ev) { if (ev.code === 'Escape' && over.classList.contains('on')) sheet(false); }
    document.addEventListener('keydown', key);

    stop = function () { gone = true; quiet(); clocks.forEach(clearInterval); document.removeEventListener('keydown', key); };
    G.music('title');
    go(who ? '4' : !replay && (params.homeFirst != null ? params.homeFirst : G.install && G.install.homeFirst()) ? '0' : '1');
  }

  G.screens.onboarding = { enter: enter, exit: function () { if (stop) stop(); stop = null; } };
})();
