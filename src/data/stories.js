/* The stories of the Story Book (src/screens/story.js). The text is Steve's approved text, design/story-book/stories-draft.md: change it there
   first. Each word needs its own clip (tools/make_voice.py): the child taps a word to hear it, and nothing else of a story is said (Steve, 2027-01-01).
   Each story: id (kept in the save, never changed), lv (stars: 1 is the easiest to read), prize, pages, party (the picture at its end).
   A page: t, its lines. art, the picture in assets/story/. ask: three choices [text, token, the help when it is wrong, or 1 for the right one].
   Places in a picture are per cent of its frame: sun, fire and gem (with its width in px) shine; who [left, top, right, bottom] answers a finger;
   things are what the choices show; then is the picture after the right choice. cam: how the picture drifts. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, IN = 'scale(1.01)';
  G.STORIES = [
    { id: 'mosli-sten', lv: 1, title: 'Mosli og den gule sten', cover: 's1-p1', prize: { id: 'solsten', name: 'Solsten', art: 'charm-solsten', size: [420, 958] },
      pages: [
        { t: ['Mosli går ned til vandet.', 'Solen er gul og varm.'], art: 's1-p1', sun: [97, 34], cam: [IN, 'scale(1.065) translate(-.6%,-.9%)'], who: { mosli: [10, 14, 84, 92] } },
        { t: ['I sandet ser Mosli en lille ven.', 'Det er Crabbi!'], art: 's1-p2', sun: [99, 26], cam: [IN, 'scale(1.045) translate(-1.5%,-.8%)'], who: { crabbi: [52, 49, 98, 84], mosli: [4, 29, 51, 81] } },
        { t: ['Crabbi er ked af det.', '”Min fine gule sten er væk!” siger Crabbi.'], art: 's1-p3', sun: [92, 22], cam: [IN, 'scale(1.07) translate(-1.2%,-1.4%)'], who: { crabbi: [42, 33, 97, 86], mosli: [4, 25, 50, 80] } },
        { t: ['Mosli ser tre ting i sandet.', 'Hvad leder Crabbi efter?'], art: 's1-p4', then: 's1-p4b', found: [47, 59], sun: [61, 27], cam: [IN, 'scale(1.045) translate(0,-1.4%)'], who: { crabbi: [48, 34, 94, 76], mosli: [6, 28, 50, 76] }, things: [[10, 78, 41, 91], [43, 76, 61, 86], [67, 80, 86, 91]],
          ask: [['En brun pind', 'stick', 'Det er en pind. Hvad savner Crabbi?'], ['Et rødt blad', 'leaf', 'Det er et blad. Hvad savner Crabbi?'], ['En gul sten', 'stone', 1]] },
        { t: ['Mosli giver den gule sten til Crabbi.', '”Tak, Mosli!” siger Crabbi og smiler.'], art: 's1-p5', sun: [62, 26], gem: [47, 59, 110], cam: ['scale(1.045) translate(0,-.6%)', IN], who: { crabbi: [51, 36, 98, 76], mosli: [4, 25, 51, 85] } },
        { t: ['Mosli og Crabbi går hjem til bålet.', 'Stenen lyser som en lille sol.'], art: 's1-p6', fire: [54, 50], gem: [50, 84, 250], cam: [IN, 'scale(1.06) translate(0,-1.6%)'], who: { crabbi: [48, 42, 95, 85], mosli: [4, 33, 49, 85] } }
      ],
      party: { art: 's1-reward', fire: [51, 71], gem: [59, 84, 170], cam: [IN, 'scale(1.055) translate(0,-1.6%)'], who: { mosli: [4, 40, 45, 85], crabbi: [56, 53, 96, 84] } } },
    { id: 'kvisti-agern', lv: 2, title: 'Kvisti og det grønne agern', cover: 's2-p2', prize: { id: 'agern', name: 'Lysende agern', art: 'charm-agern', size: [441, 958], green: true },
      pages: [
        { t: ['Det er efterår i Gammelskoven.', 'Røde og gule blade falder ned på stien.', 'Kvisti har travlt med at samle mad.'], art: 's2-p1', sun: [57, 15], fall: 7, cam: [IN, 'scale(1.06) translate(-.8%,-.4%)'], who: { kvisti: [16, 18, 82, 82] } },
        { t: ['Kvisti har fundet et helt særligt agern.', 'Det lyser grønt i poterne.', '”Jeg gemmer det ved det hule egetræ,” siger Kvisti.'], art: 's2-p2', sun: [78, 10], gem: [74, 39, 210, 'green'], fall: 3, cam: [IN, 'scale(1.06) translate(-1.4%,1%)'], who: { kvisti: [7, 22, 80, 92] } },
        { t: ['Næste morgen vil Kvisti hente sit agern.', 'Men vinden har blæst blade over hele skoven!', 'Hvor gemte Kvisti det grønne agern?'], art: 's2-p3', sun: [62, 22], fall: 9, cam: [IN, 'scale(1.045) translate(0,.8%)'], who: { kvisti: [13, 33, 72, 90] },
          ask: [['Ved det hule egetræ', 'oak', 1], ['Under en våd sten', 'rock', 'Ikke under en sten. Hvilket træ talte Kvisti om?'], ['Oppe på en høj gren', 'branch', 'Ikke oppe på en gren. Hvor gemte Kvisti det?']] },
        { t: ['Kvisti løber hen til det hule egetræ.', 'Der står Elko med blade i geviret.', '”Hej Kvisti! Jeg kan se noget grønt under roden,” siger Elko.'], art: 's2-p4', sun: [68, 18], gem: [82, 89, 150, 'green'], fall: 3, cam: [IN, 'scale(1.06) translate(-1.6%,-1.6%)'], who: { kvisti: [6, 57, 41, 85], elko: [40, 23, 93, 82] } },
        { t: ['Agernet ligger langt inde i et lille hul under roden.', 'Elko er for stor til at komme derind.', 'Hvad er den bedste idé nu?'], art: 's2-p5', sun: [32, 14], gem: [62, 74, 150, 'green'], fall: 2, cam: [IN, 'scale(1.06) translate(-1%,-1.6%)'], who: { kvisti: [63, 47, 99, 82], elko: [0, 7, 60, 91] },
          ask: [['Elko hopper på den tykke rod', 'jump', 'Roden er for hård! Hvem kan komme ind i hullet?'], ['Kvisti kravler ind i det lille hul', 'crawl', 1], ['De venter, til det bliver vinter', 'snow', 'Det er alt for længe! Hvem kan komme ind i hullet?']] },
        { t: ['Kvisti smutter ind under den store rod.', 'Haps! Kvisti får fat i det lysende grønne agern.', '”Tak for hjælpen, Elko!” siger Kvisti glad.'], art: 's2-p6', sun: [62, 23], gem: [46, 61, 180, 'green'], fall: 3, cam: ['scale(1.05) translate(.8%,-1.2%)', IN], who: { kvisti: [8, 55, 50, 89], elko: [46, 15, 95, 86] } },
        { t: ['Da aftenen kommer, sidder de ved lejrbålet.', 'Kvisti viser Mosli det grønne agern.', 'Det lyser varmt i mørket, og alle tre smiler.'], art: 's2-p7', fire: [64, 78], gem: [61, 64, 130, 'green'], cam: [IN, 'scale(1.06) translate(0,-1.6%)'], who: { kvisti: [44, 43, 63, 77], mosli: [67, 43, 99, 78], elko: [0, 23, 43, 80] } }
      ],
      party: { art: 's2-reward', fire: [42, 78], gem: [62, 88, 150, 'green'], cam: [IN, 'scale(1.055) translate(0,-1.6%)'], who: { mosli: [70, 56, 97, 86], kvisti: [46, 42, 70, 77], elko: [0, 25, 42, 80] } } }
  ];

  /* What is said. One place for the recorder (tools/voice-lines.mjs) and the book itself, so they can not differ. */
  var MARKS = /[”“"„]/g;
  G.StoryText = {
    said: function (line) { return line.replace(MARKS, '') + (/[.!?…]”?$/.test(line) ? '' : '.'); },   // a line as it is said: no quotation marks, and an end
    bare: function (w) { return w.replace(/[”“"„.,!?…:;]/g, ''); },                                       // a word as it looks alone
    word: function (w) { w = this.bare(w); return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() + '.'; },   // and as it is said alone: one clip, small or capital letter
    YES: 'Ja!',
    words: function (only) {   // every word the child can tap, in the text, the choices and the help, as it is said
      var out = [], self = this; function add(l) { l.split(' ').forEach(function (w) { w = self.word(w); if (out.indexOf(w) < 0) out.push(w); }); }
      G.STORIES.forEach(function (s) { if (only && s.id !== only) return; s.pages.forEach(function (p) { p.t.forEach(add); (p.ask || []).forEach(function (c) { add(c[0]); if (c[2] !== 1) add(c[2]); }); }); });
      return out;
    },
    whole: function () {   // the whole lines, as they were read aloud until 2027-01-01. Not said any more; their clips are kept
      var out = [], self = this; G.STORIES.forEach(function (s) { s.pages.forEach(function (p) {
        p.t.forEach(function (l) { out.push(self.said(l)); }); (p.ask || []).forEach(function (c) { out.push(self.said(c[0])); if (c[2] !== 1) out.push(self.said(c[2])); }); }); });
      return out.filter(function (x, i) { return out.indexOf(x) === i; });
    },
    pictures: function (s) { var out = []; s.pages.concat(s.party).forEach(function (p) { out.push(p.art); if (p.then) out.push(p.then); (p.ask || []).forEach(function (c) { out.push('prop-' + c[1]); }); }); out.push(s.prize.art); return out; }
  };
})();
