// main.js — Lantern Tide game flow: match and round state, turn order,
// mouse and keyboard input, the rival's animated replies, particles,
// banners, and the deterministic ?shot= staging used for screenshots.

import { buildDeck, makeRng, shuffled, SUITS } from './cards.js';
import { chooseRivalPlay, rivalQuip, roundWinner, suitBeats, STALLS } from './rules.js';
import { draw, W, H } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const state = {
  screen: 'title', hits: [], hoverCard: null, hoverStall: null, hoverAction: null,
  selected: null, stalls: [], youHand: [], rivalHand: [],
  youEnergy: 4, rivalEnergy: 4, ribbons: { you: 0, rival: 0 },
  round: 1, turn: 'you', quip: '', log: [], banner: null,
  flying: null, particles: [], heroCards: [], stats: { played: 0, counters: 0 },
  rng: makeRng(seed), busy: false, passes: 0,
};
state.heroCards = shuffled(buildDeck(), makeRng(seed + 99)).slice(0, 5);

function say(msg) { status.textContent = msg; }
function log(msg) { state.log.push(msg); if (state.log.length > 6) state.log.shift(); }

function startMatch() {
  state.ribbons = { you: 0, rival: 0 };
  state.round = 1;
  state.stats = { played: 0, counters: 0 };
  state.rng = makeRng(seed + Math.floor(Math.random() * 0)); // seeded: same deal every load
  startRound();
  state.screen = 'play';
}

function startRound() {
  const deck = shuffled(buildDeck(), state.rng);
  state.youHand = deck.slice(0, 5);
  state.rivalHand = deck.slice(5, 10);
  state.stalls = [0, 1, 2].map(() => ({ you: [], rival: [] }));
  state.youEnergy = 4; state.rivalEnergy = 4;
  state.selected = null; state.passes = 0; state.busy = false;
  // The second player can counter what they see, so first move alternates
  // by round — neither side keeps that edge for the whole match.
  state.turn = state.round % 2 === 1 ? 'you' : 'rival';
  state.quip = state.turn === 'you'
    ? '“Five cards each, dear. Mind my lanterns.”'
    : '“My stall, my first lantern.”';
  state.log = [`Round ${state.round} — win 2 stalls for the ribbon.`];
  if (state.turn === 'rival' && !shot) setTimeout(rivalTurn, 900);
  say(`Round ${state.round}. Your hand: ${state.youHand.map((c) => c.name).join(', ')}.`);
}

function burst(x, y, suit) {
  for (let i = 0; i < 22; i++) {
    state.particles.push({
      x, y, suit, color: SUITS[suit].color, size: 5 + state.rng() * 8,
      vx: (state.rng() - 0.5) * 5, vy: -1 - state.rng() * 3.4, life: 1,
    });
  }
}

function flyCard(card, from, stallIndex, done) {
  const x1 = 36 + stallIndex * 306 + 141, y1 = from === 'you' ? 372 + 130 : 372 - 40;
  state.flying = {
    card, u: 0,
    x0: from === 'you' ? 640 : 1010, y0: from === 'you' ? 700 : 60,
    x1, y1, done,
  };
}

function afterPlay() {
  state.selected = null;
  const handsEmpty = !state.youHand.length && !state.rivalHand.length;
  if (handsEmpty || state.passes >= 2) return endRound();
  if (state.turn === 'you') {
    state.turn = 'rival';
    state.rivalEnergy = Math.min(6, state.rivalEnergy + 2);
    setTimeout(rivalTurn, shot ? 0 : 780);
  } else {
    state.turn = 'you';
    state.youEnergy = Math.min(6, state.youEnergy + 2);
    say('Your turn.');
  }
}

function playCard(who, handIndex, stallIndex) {
  const hand = who === 'you' ? state.youHand : state.rivalHand;
  const card = hand[handIndex];
  if (!card) return;
  if (who === 'you') state.youEnergy -= card.cost; else state.rivalEnergy -= card.cost;
  hand.splice(handIndex, 1);
  state.passes = 0;
  if (who === 'you') state.stats.played++;
  const foes = state.stalls[stallIndex][who === 'you' ? 'rival' : 'you'];
  const counter = foes.some((f) => suitBeats(card.suit, f.suit) && f.ability !== 'anchor');
  if (counter && who === 'you') state.stats.counters++;
  state.busy = true;
  flyCard(card, who, stallIndex, () => {
    state.stalls[stallIndex][who].push(card);
    state.flying = null; state.busy = false;
    burst(36 + stallIndex * 306 + 141, who === 'you' ? 500 : 300, card.suit);
    log(`${who === 'you' ? 'You' : 'Sari'}: ${card.name} → ${STALLS[stallIndex].name}${counter ? ' (counter +2!)' : ''}`);
    if (counter) sfx.counter();
    afterPlay();
  });
  if (who === 'you') sfx.play(); else sfx.rival();
}

function rivalTurn() {
  if (state.screen !== 'play') return;
  const play = chooseRivalPlay(state, state.rng);
  state.quip = rivalQuip(play, state);
  if (!play) {
    state.passes++;
    log('Sari passes and banks lanterns.');
    sfx.pass();
    return afterPlay();
  }
  playCard('rival', play.handIndex, play.stallIndex);
}

function endRound() {
  const winner = roundWinner(state);
  if (winner !== 'draw') state.ribbons[winner]++;
  const title = winner === 'you' ? '🎀 RIBBON IS YOURS!' : winner === 'rival' ? 'SARI TAKES THE RIBBON' : 'A DRAWN ROUND';
  state.banner = { title, sub: `Ribbons — You ${state.ribbons.you} · ${state.ribbons.rival} Sari` };
  if (winner === 'you') sfx.stall();
  say(title);
  setTimeout(() => {
    state.banner = null;
    if (state.ribbons.you >= 3) { state.screen = 'win'; sfx.win(); }
    else if (state.ribbons.rival >= 3) { state.screen = 'loss'; sfx.lose(); }
    else { state.round++; startRound(); }
  }, shot ? 0 : 2100);
}

function hint() {
  // Price your own options with the rival's brain, mirrored.
  const mirror = {
    stalls: state.stalls.map((s) => ({ you: s.rival, rival: s.you })),
    rivalHand: state.youHand, rivalEnergy: state.youEnergy,
  };
  const best = chooseRivalPlay(mirror, makeRng(1));
  if (!best) { log('Hint: pass and bank lanterns.'); return; }
  state.selected = best.handIndex;
  state.hoverStall = best.stallIndex;
  log(`Hint: ${best.card.name} → ${STALLS[best.stallIndex].name}.`);
  sfx.pick();
}

function act(hit) {
  if (!hit) return;
  if (hit.action === 'play') { sfx.pick(); startMatch(); return; }
  if (state.screen !== 'play' || state.busy || state.turn !== 'you') return;
  if (hit.action === 'card') {
    const card = state.youHand[hit.index];
    if (card.cost > state.youEnergy) { log(`Need ${card.cost} lanterns for ${card.name}.`); return; }
    state.selected = state.selected === hit.index ? null : hit.index;
    sfx.pick();
  } else if (hit.action === 'stall' && state.selected !== null) {
    if (state.stalls[hit.index].you.length >= 3) { log('That stall is full (3 cards).'); return; }
    playCard('you', state.selected, hit.index);
  } else if (hit.action === 'pass') {
    state.passes++; state.selected = null;
    log('You pass and bank lanterns.');
    sfx.pass(); afterPlay();
  } else if (hit.action === 'hint') hint();
}

function toCanvas(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (W / r.width), y: (e.clientY - r.top) * (H / r.height) };
}
function hitAt(x, y) {
  // Later hits (hand cards) sit above earlier ones (stalls).
  for (let i = state.hits.length - 1; i >= 0; i--) {
    const h = state.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}
canvas.addEventListener('pointermove', (e) => {
  const { x, y } = toCanvas(e);
  const hit = hitAt(x, y);
  state.hoverCard = hit?.action === 'card' ? hit.index : null;
  state.hoverStall = hit?.action === 'stall' ? hit.index : state.hoverStall;
  state.hoverAction = hit?.action || null;
  canvas.style.cursor = hit ? 'pointer' : 'default';
});
canvas.addEventListener('pointerdown', (e) => {
  const { x, y } = toCanvas(e);
  act(hitAt(x, y));
});
window.addEventListener('keydown', (e) => {
  if (state.screen !== 'play') {
    if (e.key === 'Enter' || e.key === ' ') act({ action: 'play' });
    return;
  }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    const d = e.key === 'ArrowRight' ? 1 : -1;
    const n = state.youHand.length;
    if (n) state.selected = ((state.selected ?? -d) + d + n) % n;
    sfx.pick();
  } else if (['1', '2', '3'].includes(e.key) && state.selected !== null) {
    act({ action: 'stall', index: Number(e.key) - 1 });
  } else if (e.key === 'Enter' && state.selected !== null) {
    act({ action: 'stall', index: state.hoverStall ?? 0 });
  } else if (e.key.toLowerCase() === 'p') act({ action: 'pass' });
  else if (e.key.toLowerCase() === 'h') act({ action: 'hint' });
});

// --- deterministic screenshot staging -------------------------------------
function stageShot() {
  startMatch();
  const byName = Object.fromEntries(buildDeck().map((c) => [c.name, c]));
  if (shot === 'title') { state.screen = 'title'; return; }
  if (shot === 'win' || shot === 'loss') {
    state.ribbons = shot === 'win' ? { you: 3, rival: 1 } : { you: 1, rival: 3 };
    state.round = 4; state.stats = { played: 17, counters: 6 };
    state.screen = shot;
    return;
  }
  // play: a rich mid-round board — counters, a bloom pair, ribbons split.
  state.ribbons = { you: 1, rival: 1 }; state.round = 3;
  state.stalls = [
    { you: [byName['Firefly Jar'], byName['Spark Vendor']], rival: [byName['Banyan Shade']] },
    { you: [byName['Tide Serpent']], rival: [byName['Grand Lantern'], byName['Candle Thief']] },
    { you: [byName['Monsoon Bloom']], rival: [byName['Harbour Wave']] },
  ];
  state.youHand = [byName['Falling Star'], byName['Ember Kite'], byName['Sprout Runner'], byName['Coral Fan']];
  state.rivalHand = [byName['Old Teak Gate'], byName['Silver Eel'], byName['Night Market']];
  state.youEnergy = 5; state.rivalEnergy = 3;
  state.selected = 0; state.hoverStall = 1;
  state.quip = '“Lantern counters that, dear.”';
  state.log = ['Sari: Grand Lantern → TIDE STALL', 'You: Firefly Jar → EMBER STALL (counter +2!)'];
  burst(177, 500, 'lantern'); burst(483, 300, 'wave');
  state.particles.forEach((p) => { p.life = 0.85; });
}
if (shot) stageShot();

function fit() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = W; canvas.height = H;
  canvas.style.width = `${W * scale}px`;
  canvas.style.height = `${H * scale}px`;
}
window.addEventListener('resize', fit);
fit();

let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  if (state.flying) {
    state.flying.u += dt / 520;
    if (state.flying.u >= 1 && state.flying.done) {
      const done = state.flying.done; state.flying.done = null; done();
    }
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const p of state.particles) {
    if (!shot) { p.x += p.vx; p.y += p.vy; p.vy += 0.06; p.life -= dt / 900; }
  }
  draw(ctx, state, shot ? 4200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
