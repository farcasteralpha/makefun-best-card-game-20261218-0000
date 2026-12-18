// rules.js — how a stall is scored, who wins a round, and how the rival
// (Mbak Sari, keeper of the lantern stalls) chooses her plays.
//
// A stall total is the sum of its cards' effective power:
//   base power
//   +2 counter bonus when the card's suit beats any opposing suit present
//      (star beats all; anchor cards cannot be countered, so an opposing
//      counter bonus never triggers off an anchor alone)
//   +3 surge while its side is behind on raw power in that stall
//   +2 bloom for each allied card sharing its suit in that stall
//   +3 pair bonus once per suit held by two or more allied cards
// Win more stalls than the rival to take the round's ribbon; first to
// three ribbons takes the match. Energy refills +2 a turn (cap 6) and
// unspent energy carries, so saving for a Grand Lantern is a real line.

import { SUITS } from './cards.js';

export const STALLS = [
  { name: 'EMBER STALL', sub: 'grilled corn & sparks', tint: '#ff9a3c' },
  { name: 'TIDE STALL', sub: 'ferry tickets & nets', tint: '#39c2d7' },
  { name: 'BLOOM STALL', sub: 'flowers & pandan', tint: '#7ed957' },
];

export function suitBeats(a, b) {
  if (a === b) return false;
  const beats = SUITS[a].beats;
  return beats === 'all' || beats === b;
}

// Effective power of one card inside one stall, with the reasons listed
// so the UI can show its working instead of a mysterious number.
export function cardPower(card, allies, foes) {
  const notes = [];
  let total = card.power;
  const countered = foes.some((f) => suitBeats(card.suit, f.suit) && f.ability !== 'anchor');
  if (countered) { total += 2; notes.push('+2 counter'); }
  if (card.ability === 'surge') {
    const mine = allies.reduce((s, c) => s + c.power, 0);
    const theirs = foes.reduce((s, c) => s + c.power, 0);
    if (mine < theirs) { total += 3; notes.push('+3 surge'); }
  }
  if (card.ability === 'bloom') {
    const kin = allies.filter((c) => c !== card && c.suit === card.suit).length;
    if (kin > 0) { total += 2 * kin; notes.push(`+${2 * kin} bloom`); }
  }
  return { total, notes };
}

export function stallTotal(cards, foes) {
  let total = 0;
  for (const c of cards) total += cardPower(c, cards, foes).total;
  const bySuit = {};
  for (const c of cards) bySuit[c.suit] = (bySuit[c.suit] || 0) + 1;
  for (const n of Object.values(bySuit)) if (n >= 2) total += 3;
  return total;
}

export function stallScores(state) {
  return state.stalls.map((stall) => ({
    you: stallTotal(stall.you, stall.rival),
    rival: stallTotal(stall.rival, stall.you),
  }));
}

export function roundWinner(state) {
  const scores = stallScores(state);
  let you = 0, rival = 0;
  for (const s of scores) {
    if (s.you > s.rival) you++;
    else if (s.rival > s.you) rival++;
  }
  if (you === rival) {
    const ty = scores.reduce((a, s) => a + s.you, 0);
    const tr = scores.reduce((a, s) => a + s.rival, 0);
    if (ty === tr) return 'draw';
    return ty > tr ? 'you' : 'rival';
  }
  return you > rival ? 'you' : 'rival';
}

// The rival reads the board the way a person would: she prices every
// legal card x stall by the stall swing it creates, prefers flipping a
// stall she is losing, counters your suits, keeps cheap cards for later
// turns, and only passes when nothing she can afford helps. A whisper of
// seeded noise keeps her from being perfectly predictable.
export function chooseRivalPlay(state, rng) {
  const before = stallScores(state);
  let best = null;
  state.rivalHand.forEach((card, handIndex) => {
    if (card.cost > state.rivalEnergy) return;
    state.stalls.forEach((stall, stallIndex) => {
      if (stall.rival.length >= 3) return;
      const trial = {
        stalls: state.stalls.map((s, i) => i === stallIndex
          ? { you: s.you, rival: [...s.rival, card] } : s),
      };
      const after = stallScores(trial);
      let value = 0;
      after.forEach((s, i) => {
        const swing = (s.rival - s.you) - (before[i].rival - before[i].you);
        value += swing * 1.6;
        if (before[i].rival <= before[i].you && s.rival > s.you) value += 7; // flip
        if (s.rival > s.you) value += 1.2;                                    // hold
      });
      if (stall.you.some((c) => suitBeats(card.suit, c.suit))) value += 2.5;  // counter
      value -= card.cost * 0.9;                                               // thrift
      value += rng() * 1.4;
      if (!best || value > best.value) best = { handIndex, stallIndex, value, card };
    });
  });
  if (!best || best.value < 1.5) return null; // pass and bank energy
  return best;
}

export function rivalQuip(play, state) {
  if (!play) return 'Mbak Sari banks her lanterns…';
  const stall = state.stalls[play.stallIndex];
  if (stall.you.some((c) => suitBeats(play.card.suit, c.suit))) {
    return `“${SUITS[play.card.suit].name} counters that, dear.”`;
  }
  if (play.card.power >= 7) return '“Big lantern, big shadow.”';
  if (play.card.ability === 'bloom') return '“They bloom together.”';
  return `“${play.card.name}, to the ${STALLS[play.stallIndex].name.toLowerCase()}.”`;
}
