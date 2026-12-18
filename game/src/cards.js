// cards.js — the Lantern Tide deck: four suits, their counter cycle,
// card names, costs, powers and the three keyword abilities.
//
// Suits are told apart by colour AND shape, never by text alone:
//   lantern  amber diamond   beats leaf
//   leaf     green leaf      beats wave
//   wave     teal wave       beats lantern
//   star     violet star     beats every suit, but is beaten by none —
//                            rare, pricey, and weak for its cost.

export const SUITS = {
  lantern: { name: 'Lantern', color: '#ffb347', deep: '#8a4b12', beats: 'leaf' },
  leaf:    { name: 'Leaf',    color: '#7ed957', deep: '#2e6b1e', beats: 'wave' },
  wave:    { name: 'Wave',    color: '#39c2d7', deep: '#14586b', beats: 'lantern' },
  star:    { name: 'Star',    color: '#c39bff', deep: '#4b2a85', beats: 'all' },
};

export const ABILITIES = {
  surge:  { name: 'SURGE',  text: '+3 power while losing this stall' },
  bloom:  { name: 'BLOOM',  text: '+2 per allied card of the same suit here' },
  anchor: { name: 'ANCHOR', text: 'Immune to suit counters' },
  none:   { name: '',       text: '' },
};

// [name, suit, power, cost, ability, flavour glyph seed]
const CARD_TABLE = [
  ['Ember Kite',      'lantern', 5, 2, 'surge'],
  ['Paper Sun',       'lantern', 4, 1, 'none'],
  ['Festival Drum',   'lantern', 7, 3, 'none'],
  ['Candle Thief',    'lantern', 3, 1, 'surge'],
  ['Grand Lantern',   'lantern', 8, 3, 'anchor'],
  ['Spark Vendor',    'lantern', 4, 2, 'bloom'],
  ['Firefly Jar',     'lantern', 6, 2, 'bloom'],
  ['Banyan Shade',    'leaf',    6, 2, 'anchor'],
  ['Banana Boat',     'leaf',    4, 1, 'none'],
  ['Monsoon Bloom',   'leaf',    5, 2, 'bloom'],
  ['Cricket Choir',   'leaf',    3, 1, 'bloom'],
  ['Old Teak Gate',   'leaf',    8, 3, 'anchor'],
  ['Sprout Runner',   'leaf',    5, 1, 'surge'],
  ['Pandan Ribbon',   'leaf',    7, 3, 'none'],
  ['Tide Serpent',    'wave',    7, 3, 'surge'],
  ['Ferry Bell',      'wave',    4, 1, 'none'],
  ['Coral Fan',       'wave',    5, 2, 'bloom'],
  ['Rain Barrel',     'wave',    6, 2, 'anchor'],
  ['Silver Eel',      'wave',    3, 1, 'surge'],
  ['Harbour Wave',    'wave',    8, 3, 'none'],
  ['Moonlit Net',     'wave',    4, 2, 'bloom'],
  ['Falling Star',    'star',    6, 3, 'surge'],
  ['Comet Tailor',    'star',    5, 2, 'none'],
  ['Night Market',    'star',    7, 3, 'bloom'],
  ['Little Comet',    'star',    4, 2, 'surge'],
  ['Star Cart',       'star',    5, 3, 'anchor'],
  ['Dawn Herald',     'star',    6, 2, 'bloom'],
  ['Ember Auntie',    'lantern', 6, 3, 'surge'],
  ['Rice Terrace',    'leaf',    6, 3, 'bloom'],
  ['Storm Lantern',   'wave',    5, 1, 'surge'],
];

export function buildDeck() {
  return CARD_TABLE.map(([name, suit, power, cost, ability], i) => ({
    id: i, name, suit, power, cost, ability,
  }));
}

// Deterministic PRNG so a seed always deals the same match — screenshots,
// replays and the AI's tie-breaking all rely on it.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffled(deck, rng) {
  const out = deck.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
