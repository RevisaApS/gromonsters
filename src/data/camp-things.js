/* The things a child can earn for the camp (src/camp-home.js), not loaded with ?home=0. How each looks and answers a finger
   is an entry of ITEMS in screens/camp3d.js: w (width at the front), do (its two answers), lamp (where it shines), flat
   (lies on the ground). The first fourteen are in camp3d.js already; here are eighteen more, and the twelve of the chest
   with three locks (data/tree-things.js) as they look standing on the grass (t-<id>). Pictures: assets/camp-home/. */
window.G = window.G || {};
(function () {
  'use strict';
  var G = window.G, DIR = 'assets/camp-home/', ART = G.CAMP_HOME_ART || {}, items = {}, sizes = {};
  function add(id, o) { o.art = DIR + id + '.webp'; if (!o.flat) o.shadow = DIR + id + '_s.webp'; items[id] = o; }
  add('icelamp', { w: 130, lamp: [.5, .6], do: ['lamp', 'chime'] }); add('snowman', { w: 152, do: ['nod2', 'snow'] });
  add('birdhouse', { w: 148, do: ['peep', 'peek'] }); add('flowers', { w: 226, do: ['petals', 'spores'] });
  add('hive', { w: 140, do: ['bees', 'bounce'] }); add('cairn', { w: 110, do: ['tower', 'rumble'] });
  add('boat', { w: 190, do: ['rock', 'bubbles'] }); add('castle', { w: 208, do: ['salute', 'boing'] });
  add('kettle', { w: 190, do: ['steam', 'sway2'] }); add('gong', { w: 200, do: ['gong', 'gongBig'] });
  add('cart', { w: 200, do: ['shine', 'roll2'] }); add('xylo', { w: 230, do: ['scale', 'scaleDown'] });
  add('balloon', { w: 148, do: ['rise', 'sway2'] }); add('vane', { w: 160, do: ['turn', 'crow'] });
  add('log', { w: 208, do: ['peek', 'boing'] }); add('pumpkin', { w: 150, lamp: [.5, .6], do: ['lamp', 'boing'] });
  add('horse', { w: 208, do: ['rock', 'gallop'] }); add('well', { w: 190, do: ['wish', 'bounce'] });
  add('t-lantern', { w: 120, lamp: [.5, .6], do: ['lamp', 'sway2'] }); add('t-kite', { w: 170, do: ['sway2', 'rise'] });
  add('t-rug', { w: 320, flat: 1, do: ['roll', 'bump'] }); add('t-chime', { w: 170, do: ['chime', 'sway2'] });
  add('t-cushion', { w: 170, do: ['boing', 'bounce'] }); add('t-bunting', { w: 316, do: ['wave', 'bounce'] });
  add('t-plant', { w: 138, do: ['petals', 'boing'] }); add('t-stars', { w: 178, do: ['shine', 'chime'] });
  add('t-hammock', { w: 326, do: ['rock', 'bounce'] }); add('t-bell', { w: 188, do: ['gong', 'chime'] });
  add('t-map', { w: 178, do: ['wave', 'shine'] }); add('t-telescope', { w: 188, do: ['tilt', 'stars'] });
  Object.keys(ART).forEach(function (id) { sizes[DIR + id + '.webp'] = ART[id]; });
  G.CAMP_THINGS = {
    items: items, sizes: sizes,
    // three kinds, one of each in every choice: what shines, what plays, what grows. The order is the order they come in
    kinds: [['post', 'shell', 'pumpkin', 'crystal', 'flag', 'glow', 'cart', 'icelamp', 'well', 'lava', 'kettle'],
      ['drum', 'swing', 'boat', 'horse', 'wheel', 'castle', 'xylo', 'bridge', 'balloon', 'gong', 'vane'],
      ['mush', 'flowers', 'cairn', 'nest', 'rug', 'log', 'birdhouse', 'pond', 'hive', 'snowman']],
    // a place that opened: something from there is in the choice
    of: { bay: ['shell', 'boat', 'castle', 'cairn'], forest: ['mush', 'log', 'birdhouse', 'hive'], volcano: ['lava', 'kettle', 'gong'], snow: ['icelamp', 'snowman'], swamp: ['glow', 'pond'], cave: ['crystal', 'cart'], sky: ['balloon', 'vane', 'wheel'] }
  };
})();
