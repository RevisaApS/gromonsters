/* SCHOOL GOALS: what a child is expected to be able to do in each class, and which skills show it.
   Data only. The text a grown-up reads is Danish. Every skill of the ladders stands in exactly one goal (test/learning.mjs).
   The official plans set goals per phase (after class 2, 3, 6), never per class. The split into classes is our own reading of
   them, with the class 1 teacher's list and school-levels.md. src names the official text behind the goal:
     FM  Fælles Mål, in force now    UD  the draft subject plans of June 2026    eget  our own, no official goal names it
   must: our pick among the goals that rest on a binding point of attention ("opmærksomhedspunkt") in Fælles Mål: the ones
   the next class builds on. Their skills must be proved before the class counts as passed. */
(function () {
  'use strict';
  var W = typeof window !== 'undefined' ? window : globalThis;
  var G = W.G = W.G || {};
  var GOALS = [
    // ---- maths
    { topic: 'tal', klass: 0, must: true, text: 'Tælle op til 10 og vise antallet', src: 'FM børnehaveklassen, s. 4', skills: ['t01', 't37', 't02', 't03'] },
    { topic: 'tal', klass: 0, text: 'Kende det samme antal vist på flere måder', src: 'UD børnehaveklassen, s. 9', skills: ['t36', 't04'] },
    { topic: 'tal', klass: 0, text: 'Kende cirkel, trekant og firkant', src: 'FM børnehaveklassen, s. 4', skills: ['t38'] },
    { topic: 'tal', klass: 0, text: 'Finde det største og det mindste tal', src: 'FM børnehaveklassen, s. 4', skills: ['t52'] },
    { topic: 'tal', klass: 0, text: 'Sætte tallene i rækkefølge', src: 'FM børnehaveklassen, s. 4', skills: ['t58'] },

    { topic: 'tal', klass: 1, must: true, text: 'Lægge sammen og trække fra op til 10', src: 'FM matematik, s. 5', skills: ['t06', 't07'] },
    { topic: 'tal', klass: 1, text: "Kunne 10'er-venner og pluspar udenad", src: 'UD matematik, s. 7', skills: ['t05', 't40', 't41', 't42'] },
    { topic: 'tal', klass: 1, text: 'Kende tallene til 20 og deres rækkefølge', src: 'UD matematik, s. 7', skills: ['t45', 't46', 't47', 't48'] },
    { topic: 'tal', klass: 1, text: 'Bygge tal af en tier og enere', src: 'UD matematik, s. 7', skills: ['t43', 't44'] },
    { topic: 'tal', klass: 1, text: 'Regne til 20 med smarte genveje', src: 'UD matematik, s. 7', skills: ['t39', 't49', 't08', 't11', 't50', 't09', 't10'] },
    { topic: 'tal', klass: 1, text: 'Tælle kanter og hjørner på figurer', src: 'UD matematik, s. 8', skills: ['t51'] },
    { topic: 'tal', klass: 1, text: 'Læse hele og halve timer på uret', src: 'FM matematik, s. 5', skills: ['t18'] },
    { topic: 'tal', klass: 1, text: 'Betale med mønter op til 20 kroner', src: 'eget', skills: ['t34'] },

    { topic: 'tal', klass: 2, must: true, text: 'Lægge sammen og trække fra op til 100', src: 'FM matematik, s. 5', skills: ['t13', 't14', 't15'] },
    { topic: 'tal', klass: 2, text: 'Bygge tocifrede tal af tiere og enere', src: 'UD matematik, s. 7', skills: ['t12'] },
    { topic: 'tal', klass: 2, text: 'Tælle i spring og kende 2-, 5- og 10-tabellen', src: 'UD matematik, s. 7 og 8', skills: ['t17', 't16'] },
    { topic: 'tal', klass: 2, text: 'Læse kvart over og kvart i på uret', src: 'FM matematik, s. 5', skills: ['t35'] },
    { topic: 'tal', klass: 2, text: 'Betale med mønter op til 50 kroner', src: 'eget', skills: ['t19'] },
    { topic: 'tal', klass: 2, text: 'Finde halvdelen og det dobbelte', src: 'eget', skills: ['t53'] },
    { topic: 'tal', klass: 2, text: 'Læse et søjlediagram', src: 'FM matematik, s. 4', skills: ['t54'] },
    { topic: 'tal', klass: 2, text: 'Måle en længde i centimeter', src: 'FM matematik, s. 5', skills: ['t55'] },

    { topic: 'tal', klass: 3, must: true, text: 'Regne med trecifrede tal', src: 'FM matematik, s. 5', skills: ['t23', 't24'] },
    { topic: 'tal', klass: 3, text: 'Kende 3- og 4-tabellen og dele ligeligt', src: 'UD matematik, s. 7', skills: ['t20', 't22'] },
    { topic: 'tal', klass: 3, text: 'Læse uret med fem minutters nøjagtighed', src: 'FM matematik, s. 5', skills: ['t25'] },
    { topic: 'tal', klass: 3, text: 'Forstå, hvad der er mest sandsynligt', src: 'UD matematik, s. 9', skills: ['t56'] },
    { topic: 'tal', klass: 3, text: 'Afrunde til hele tiere og hundreder', src: 'eget', skills: ['t57'] },

    { topic: 'tal', klass: 4, text: 'Gange med 6 til 9 og med større tal', src: 'UD matematik, s. 7 og 10', skills: ['t21', 't28'] },
    { topic: 'tal', klass: 4, text: 'Kende brøker og tiendedele', src: 'UD matematik, s. 9', skills: ['t26', 't27', 't29'] },
    { topic: 'tal', klass: 5, text: 'Bruge brøker og procent', src: 'UD matematik, s. 10', skills: ['t30', 't31'] },
    { topic: 'tal', klass: 5, text: 'Kende minusgrader og regnearternes rækkefølge', src: 'UD matematik, s. 10', skills: ['t32', 't33'] },

    // ---- Danish
    { topic: 'ord', klass: 0, must: true, text: 'Kende bogstavernes form og lyd', src: 'FM børnehaveklassen, s. 4', skills: ['o01', 'o02'] },
    { topic: 'ord', klass: 0, text: 'Høre rim og stavelser', src: 'FM børnehaveklassen, s. 5 og UD, s. 8', skills: ['o14', 'o15'] },
    { topic: 'ord', klass: 0, text: 'Sætte bogstaver sammen til et ord', src: 'UD børnehaveklassen, s. 8', skills: ['o16'] },
    { topic: 'ord', klass: 0, text: 'Læse et kort, lydret ord', src: 'UD børnehaveklassen, s. 8', skills: ['o17'] },
    { topic: 'ord', klass: 1, must: true, text: 'Stave korte, lydrette ord', src: 'FM dansk, s. 5', skills: ['o03', 'o04'] },
    { topic: 'ord', klass: 1, text: 'Læse ord, der rimer', src: 'UD dansk, s. 7', skills: ['o06'] },
    { topic: 'ord', klass: 1, text: 'Læse ord og korte sætninger og forstå dem', src: 'FM dansk, s. 5', skills: ['o18', 'o19'] },
    { topic: 'ord', klass: 2, must: true, text: 'Stave længere ord', src: 'FM dansk, s. 5', skills: ['o05'] },
    { topic: 'ord', klass: 2, text: 'Forstå sammensatte og modsatte ord', src: 'UD dansk, s. 7 og 9', skills: ['o07', 'o11'] },
    { topic: 'ord', klass: 2, text: 'Læse to sætninger og bruge dem sammen', src: 'FM dansk, s. 5', skills: ['o20'] },
    { topic: 'ord', klass: 2, text: 'Stave almindelige ord, der ikke er lydrette', src: 'eget', skills: ['o21'] },
    { topic: 'ord', klass: 3, text: 'Stave lange ord', src: 'UD dansk, s. 8', skills: ['o08'] },
    { topic: 'ord', klass: 3, text: 'Kende navneord, udsagnsord og tillægsord', src: 'FM dansk, s. 7', skills: ['o12'] },
    { topic: 'ord', klass: 3, text: 'Læse en lille historie og svare på et spørgsmål', src: 'FM dansk, s. 5', skills: ['o22'] },

    // ---- patterns
    { topic: 'logik', klass: 0, text: 'Se et enkelt mønster og fortsætte det', src: 'UD børnehaveklassen, s. 9', skills: ['l01'] },
    { topic: 'logik', klass: 0, text: 'Finde det, der hører til, og det, der ikke gør', src: 'eget', skills: ['l02', 'l15'] },
    { topic: 'logik', klass: 1, text: 'Fortsætte længere og voksende mønstre', src: 'UD matematik, s. 8', skills: ['l03', 'l04', 'l05'] },
    { topic: 'logik', klass: 2, text: 'Finde reglen i en talfølge', src: 'UD matematik, s. 8', skills: ['l06'] },
    { topic: 'logik', klass: 2, text: 'Løse en lille sudoku', src: 'eget', skills: ['l07'] },
    { topic: 'logik', klass: 2, text: 'Bruge to spor til at udelukke svar', src: 'eget', skills: ['l16'] },
    { topic: 'logik', klass: 3, text: 'Finde det ukendte tal og regler i talfølger', src: 'UD matematik, s. 8', skills: ['l08', 'l09'] },
    { topic: 'logik', klass: 3, text: 'Sætte tre i rækkefølge ud fra to oplysninger', src: 'eget', skills: ['l17'] },
    { topic: 'logik', klass: 4, text: 'Løse en større sudoku', src: 'eget', skills: ['l10'] },
    { topic: 'logik', klass: 4, text: 'Finde reglen i en talmaskine', src: 'UD matematik, s. 10', skills: ['l11'] },
    { topic: 'logik', klass: 5, text: 'Løse opgaver med to ukendte og svære talfølger', src: 'UD matematik, s. 10', skills: ['l12', 'l13'] },
    { topic: 'logik', klass: 5, text: 'Læse og løse en gåde', src: 'eget', skills: ['l14'] }
  ];
  G.Engine = G.Engine || {};
  G.Engine.goals = GOALS;
  if (typeof module !== 'undefined' && module.exports) module.exports = GOALS;
})();
