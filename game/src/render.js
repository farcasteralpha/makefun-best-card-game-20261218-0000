// render.js — every pixel of Lantern Tide: the night-market table,
// string lights, three awning stalls, the cards themselves (suit told by
// colour and shape), hands, scores, ribbons and the title / win / loss
// screens. Pure drawing: it reads state, rebuilds the hitbox list for
// input, and never mutates the game.

import { SUITS, ABILITIES } from './cards.js';
import { STALLS, stallScores, cardPower } from './rules.js';

export const W = 1280, H = 800;
const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = '"Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function text(ctx, s, x, y, font, color, align = 'center') {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- suit glyphs: shape first, colour second, word third -----------------
export function drawSuit(ctx, suit, x, y, size, color) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color;
  const s = size;
  if (suit === 'lantern') {
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.72, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.72, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-s * 0.3, -s * 1.25, s * 0.6, s * 0.22);
  } else if (suit === 'leaf') {
    ctx.rotate(-0.6);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.quadraticCurveTo(s * 0.95, -s * 0.2, 0, s);
    ctx.quadraticCurveTo(-s * 0.95, -s * 0.2, 0, -s);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, s * 0.14); ctx.strokeStyle = 'rgba(0,0,0,.35)';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.85); ctx.lineTo(0, s * 0.9); ctx.stroke();
  } else if (suit === 'wave') {
    ctx.lineWidth = s * 0.34; ctx.lineCap = 'round';
    for (const dy of [-0.45, 0.35]) {
      ctx.beginPath();
      ctx.arc(-s * 0.45, dy * s, s * 0.45, Math.PI, 0);
      ctx.arc(s * 0.45, dy * s, s * 0.45, Math.PI, 0);
      ctx.stroke();
    }
  } else { // star
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.45 : s;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// --- one card -------------------------------------------------------------
export function drawCard(ctx, x, y, w, h, card, opts = {}) {
  const suit = SUITS[card.suit];
  ctx.save();
  if (opts.lift) y -= opts.lift;
  ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, '#fff7e6'); grad.addColorStop(1, '#f3dfba');
  rr(ctx, x, y, w, h, 12); ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? '#ffd94d' : suit.deep;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  // suit band across the top
  ctx.save(); rr(ctx, x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = suit.color; ctx.fillRect(x, y, w, h * 0.30);
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + w * (0.12 + i * 0.19), y + h * 0.30, w * 0.09, 0, Math.PI); ctx.fill(); }
  ctx.restore();
  drawSuit(ctx, card.suit, x + w / 2, y + h * 0.16, w * 0.13, suit.deep);
  // power medallion, top-left — the biggest number on the card
  ctx.beginPath(); ctx.arc(x + w * 0.17, y + h * 0.15, w * 0.155, 0, 7);
  ctx.fillStyle = '#2a1a3e'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = '#ffd94d'; ctx.stroke();
  text(ctx, String(card.power), x + w * 0.17, y + h * 0.155, `bold ${w * 0.21}px ${SERIF}`, '#ffe9a8');
  // cost pips, top-right: filled lanterns you must pay
  for (let i = 0; i < 3; i++) {
    const px = x + w * 0.97 - i * w * 0.15, py = y + h * 0.085;
    ctx.beginPath(); ctx.arc(px, py, w * 0.055, 0, 7);
    ctx.fillStyle = i < card.cost ? '#ff8c1a' : 'rgba(42,26,62,.22)'; ctx.fill();
    ctx.lineWidth = 1.4; ctx.strokeStyle = '#7a3c00'; ctx.stroke();
  }
  text(ctx, 'cost', x + w * 0.82, y + h * 0.185, `bold ${Math.max(9, w * 0.075)}px ${SANS}`, suit.deep);
  // name + suit word + ability
  const nameSize = w * (card.name.length > 12 ? 0.105 : 0.125);
  text(ctx, card.name, x + w / 2, y + h * 0.42, `bold ${nameSize}px ${SERIF}`, '#2a1a3e');
  text(ctx, suit.name.toUpperCase(), x + w / 2, y + h * 0.53, `bold ${w * 0.085}px ${SANS}`, suit.deep);
  if (card.ability !== 'none') {
    rr(ctx, x + w * 0.08, y + h * 0.60, w * 0.84, h * 0.30, 8);
    ctx.fillStyle = 'rgba(42,26,62,.09)'; ctx.fill();
    text(ctx, ABILITIES[card.ability].name, x + w / 2, y + h * 0.675, `bold ${w * 0.105}px ${SANS}`, '#6b3410');
    wrapText(ctx, ABILITIES[card.ability].text, x + w / 2, y + h * 0.79, w * 0.8, w * 0.082, '#4a3560');
  } else {
    drawSuit(ctx, card.suit, x + w / 2, y + h * 0.74, w * 0.16, suit.color);
  }
  if (opts.eff !== undefined && opts.eff !== card.power) {
    rr(ctx, x + w * 0.55, y + h * 0.86, w * 0.42, h * 0.12, 7);
    ctx.fillStyle = '#1e7a3c'; ctx.fill();
    text(ctx, `now ${opts.eff}`, x + w * 0.76, y + h * 0.925, `bold ${w * 0.1}px ${SANS}`, '#eaffea');
  }
  if (opts.dim) { rr(ctx, x, y, w, h, 12); ctx.fillStyle = 'rgba(20,12,40,.45)'; ctx.fill(); }
  ctx.restore();
}

function wrapText(ctx, s, x, y, maxW, size, color) {
  ctx.font = `${size}px ${SANS}`; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const words = s.split(' '); const lines = []; let line = '';
  for (const word of words) {
    if (ctx.measureText(line + ' ' + word).width > maxW && line) { lines.push(line); line = word; }
    else line = line ? line + ' ' + word : word;
  }
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (lines.length - 1) / 2) * size * 1.25));
}

export function drawCardBack(ctx, x, y, w, h, tilt = 0) {
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(tilt);
  ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, '#5b2a86'); grad.addColorStop(1, '#2a1a3e');
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fillStyle = grad; ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = 3; ctx.strokeStyle = '#ffb347'; rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,217,77,.6)';
  rr(ctx, -w / 2 + 7, -h / 2 + 7, w - 14, h - 14, 9); ctx.stroke();
  drawSuit(ctx, 'lantern', 0, -h * 0.08, w * 0.2, '#ffd94d');
  text(ctx, 'LANTERN', 0, h * 0.2, `bold ${w * 0.13}px ${SERIF}`, '#ffe9a8');
  text(ctx, 'TIDE', 0, h * 0.33, `bold ${w * 0.13}px ${SERIF}`, '#ffe9a8');
  ctx.restore();
}

// --- the night-market backdrop -------------------------------------------
function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#160b2e'); sky.addColorStop(0.55, '#2c1450'); sky.addColorStop(1, '#123a4a');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // moon + stars
  ctx.beginPath(); ctx.arc(1180, 66, 30, 0, 7); ctx.fillStyle = '#ffeec2'; ctx.fill();
  ctx.beginPath(); ctx.arc(1166, 56, 26, 0, 7); ctx.fillStyle = '#1d0f3d'; ctx.fill();
  ctx.fillStyle = 'rgba(255,240,200,.8)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % W, y = (i * 97) % 300;
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 0.001 + i));
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  // distant rooftops + river sheen at the bottom
  ctx.fillStyle = '#1c0f38';
  for (let i = 0; i < 9; i++) {
    const x = i * 150 - 30, hgt = 60 + ((i * 53) % 70);
    ctx.fillRect(x, 210 - hgt, 130, hgt);
    ctx.beginPath(); ctx.moveTo(x - 8, 210 - hgt); ctx.lineTo(x + 65, 168 - hgt); ctx.lineTo(x + 138, 210 - hgt); ctx.fill();
    ctx.fillStyle = 'rgba(255,180,80,.85)';
    ctx.fillRect(x + 26, 196 - hgt, 12, 16); ctx.fillRect(x + 84, 186 - hgt, 12, 16);
    ctx.fillStyle = '#1c0f38';
  }
  // string lights, two sagging rows
  for (const [y0, sag, n] of [[26, 44, 17], [86, 34, 15]]) {
    ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, y0);
    ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 10, y0); ctx.stroke();
    const cols = ['#ffb347', '#ff6b9d', '#39c2d7', '#7ed957', '#ffd94d'];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const x = -10 + u * (W + 20);
      const y = y0 + sag * 2 * 2 * u * (1 - u) + 8;
      const glow = ctx.createRadialGradient(x, y, 1, x, y, 26);
      glow.addColorStop(0, cols[i % 5]); glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 0.003 + i * 1.7);
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 26, 0, 7); ctx.fill();
      ctx.globalAlpha = 1; ctx.fillStyle = cols[i % 5];
      ctx.beginPath(); ctx.ellipse(x, y + 5, 6, 8.5, 0, 0, 7); ctx.fill();
    }
  }
  // wooden table
  const wood = ctx.createLinearGradient(0, 470, 0, H);
  wood.addColorStop(0, 'rgba(74,44,24,.0)'); wood.addColorStop(1, 'rgba(74,44,24,.85)');
  ctx.fillStyle = wood; ctx.fillRect(0, 470, W, H - 470);
}

// --- HUD pieces ------------------------------------------------------------
function ribbons(ctx, x, y, won, color) {
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.translate(x + i * 34, y);
    ctx.fillStyle = i < won ? color : 'rgba(255,255,255,.16)';
    ctx.beginPath();
    ctx.moveTo(-9, -12); ctx.lineTo(9, -12); ctx.lineTo(9, 14); ctx.lineTo(0, 6); ctx.lineTo(-9, 14);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}
function energyPips(ctx, x, y, energy, label) {
  text(ctx, label, x, y - 16, `bold 12px ${SANS}`, '#ffe9a8', 'left');
  for (let i = 0; i < 6; i++) {
    const px = x + 12 + i * 26;
    drawSuit(ctx, 'lantern', px, y + 6, 10, i < energy ? '#ffb347' : 'rgba(255,255,255,.18)');
  }
}
function button(ctx, state, x, y, w, h, label, action, primary = false) {
  const hover = state.hoverAction === action;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = primary ? (hover ? '#ffc21a' : '#ffb347') : (hover ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.12)');
  ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = primary ? '#7a3c00' : 'rgba(255,233,168,.7)'; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, `bold 17px ${SANS}`, primary ? '#3a1c00' : '#ffe9a8');
  state.hits.push({ x, y, w, h, action });
}

// --- screens ---------------------------------------------------------------
function drawTitle(ctx, state, t) {
  drawBackdrop(ctx, t);
  // a fan of hero cards behind the title
  const hero = state.heroCards;
  hero.forEach((card, i) => {
    ctx.save();
    ctx.translate(640 + (i - 2) * 148, 470); ctx.rotate((i - 2) * 0.14);
    drawCard(ctx, -78, -112, 156, 224, card, {});
    ctx.restore();
  });
  ctx.fillStyle = 'rgba(16,8,36,.55)'; ctx.fillRect(0, 108, W, 238);
  text(ctx, 'LANTERN TIDE', 640, 196, `bold 92px ${SERIF}`, '#ffd94d');
  text(ctx, '— a night-market card duel —', 640, 262, `italic 30px ${SERIF}`, '#ffe9a8');
  text(ctx, 'Outbid Mbak Sari at three market stalls. Suits counter, pairs bloom, lanterns are money.',
    640, 308, `19px ${SANS}`, '#e8ddff');
  button(ctx, state, 520, 640, 240, 58, '▶  PLAY THE DUEL', 'play', true);
  text(ctx, 'Mouse: click a card, click a stall   ·   Keys: ← → choose, 1-3 stall, Enter play, P pass',
    640, 738, `16px ${SANS}`, '#cfc3f5');
  text(ctx, 'First to 3 ribbons wins the market.  Lantern ▸ Leaf ▸ Wave ▸ Lantern · Star beats all.',
    640, 766, `16px ${SANS}`, '#cfc3f5');
}

function drawEnd(ctx, state, t, won) {
  drawBackdrop(ctx, t);
  ctx.fillStyle = won ? 'rgba(30,60,20,.45)' : 'rgba(40,10,50,.55)';
  ctx.fillRect(0, 0, W, H);
  const hero = state.heroCards;
  hero.slice(0, 3).forEach((card, i) => {
    ctx.save(); ctx.translate(640 + (i - 1) * 190, 520); ctx.rotate((i - 1) * 0.12);
    if (won) drawCard(ctx, -80, -115, 160, 230, card, {});
    else drawCardBack(ctx, -80, -115, 160, 230, 0);
    ctx.restore();
  });
  text(ctx, won ? '🏮 MARKET CHAMPION!' : 'THE LANTERNS DIM…', 640, 168, `bold 72px ${SERIF}`, won ? '#ffd94d' : '#c39bff');
  text(ctx, won ? 'You outbid Mbak Sari at her own stalls. The night market is yours.'
                : 'Mbak Sari keeps her stalls — this time. Shuffle up and counter her suits.',
    640, 232, `22px ${SANS}`, '#f3eaff');
  text(ctx, `FINAL RIBBONS   YOU ${state.ribbons.you}  —  ${state.ribbons.rival} RIVAL`,
    640, 292, `bold 30px ${SANS}`, '#ffe9a8');
  ribbons(ctx, 560, 340, state.ribbons.you, '#ffd94d');
  ribbons(ctx, 672, 340, state.ribbons.rival, '#ff6b9d');
  text(ctx, `Rounds played ${state.round} · Cards played ${state.stats.played} · Counters landed ${state.stats.counters}`,
    640, 392, `18px ${SANS}`, '#cfc3f5');
  button(ctx, state, 520, 668, 240, 56, won ? '↻  PLAY AGAIN' : '↻  REMATCH', 'play', true);
}

function drawTable(ctx, state, t) {
  drawBackdrop(ctx, t);
  const scores = stallScores(state);
  // top bar: score, round, rival
  rr(ctx, 18, 14, 700, 64, 14); ctx.fillStyle = 'rgba(16,8,36,.78)'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,217,77,.5)'; ctx.stroke();
  text(ctx, 'YOU', 52, 46, `bold 20px ${SANS}`, '#ffd94d', 'left');
  ribbons(ctx, 128, 46, state.ribbons.you, '#ffd94d');
  text(ctx, `${state.ribbons.you} — ${state.ribbons.rival}`, 268, 46, `bold 30px ${SERIF}`, '#ffffff');
  ribbons(ctx, 330, 46, state.ribbons.rival, '#ff6b9d');
  text(ctx, 'MBAK SARI', 452, 38, `bold 19px ${SANS}`, '#ff9ec4', 'left');
  text(ctx, `ROUND ${state.round} · first to 3 ribbons`, 452, 62, `bold 13px ${SANS}`, '#cfc3f5', 'left');
  // rival hand (backs) + quip
  state.rivalHand.forEach((_, i) => {
    const n = state.rivalHand.length;
    drawCardBack(ctx, 838 + i * 62 - n * 20, 8, 74, 106, (i - (n - 1) / 2) * 0.07);
  });
  if (state.quip) {
    rr(ctx, 812, 118, 440, 40, 12); ctx.fillStyle = 'rgba(255,247,230,.94)'; ctx.fill();
    text(ctx, state.quip, 1032, 139, `italic 16px ${SERIF}`, '#3a2158');
  }
  energyPips(ctx, 966, 196, state.rivalEnergy, 'RIVAL LANTERNS');
  // three stalls
  STALLS.forEach((stall, i) => {
    const x = 36 + i * 306, y = 168, w = 282, h = 408;
    const hover = state.selected !== null && state.hoverStall === i;
    rr(ctx, x, y, w, h, 18);
    ctx.fillStyle = hover ? 'rgba(255,217,77,.20)' : 'rgba(20,10,44,.72)'; ctx.fill();
    ctx.lineWidth = hover ? 4 : 2; ctx.strokeStyle = hover ? '#ffd94d' : stall.tint; ctx.stroke();
    // awning stripes
    ctx.save(); rr(ctx, x, y, w, 52, 18); ctx.clip();
    for (let s = 0; s < 8; s++) {
      ctx.fillStyle = s % 2 ? stall.tint : '#fff3d6';
      ctx.fillRect(x + s * (w / 8), y, w / 8, 40);
    }
    ctx.restore();
    text(ctx, stall.name, x + w / 2, y + 20, `bold 19px ${SANS}`, '#2a1a3e');
    text(ctx, stall.sub, x + w / 2, y + 64, `italic 13px ${SERIF}`, '#cfc3f5');
    // rival cards (top), your cards (bottom), totals in the middle
    const sc = scores[i];
    state.stalls[i].rival.forEach((card, j) => {
      const eff = cardPower(card, state.stalls[i].rival, state.stalls[i].you).total;
      drawCard(ctx, x + 18 + j * 84, y + 76, 78, 112, card, { eff });
    });
    state.stalls[i].you.forEach((card, j) => {
      const eff = cardPower(card, state.stalls[i].you, state.stalls[i].rival).total;
      drawCard(ctx, x + 18 + j * 84, y + 272, 78, 112, card, { eff });
    });
    if (!state.stalls[i].rival.length) text(ctx, 'rival plays here', x + w / 2, y + 132, `14px ${SANS}`, 'rgba(255,255,255,.35)');
    if (!state.stalls[i].you.length) text(ctx, state.selected !== null ? '▼ click to play here ▼' : 'your cards here', x + w / 2, y + 328, `bold 14px ${SANS}`, state.selected !== null ? '#ffd94d' : 'rgba(255,255,255,.35)');
    // score badge
    const lead = sc.you > sc.rival ? '#1e7a3c' : sc.rival > sc.you ? '#a4133c' : '#4a3560';
    rr(ctx, x + w / 2 - 86, y + 196, 172, 52, 14); ctx.fillStyle = lead; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#ffe9a8'; ctx.stroke();
    text(ctx, `${sc.rival}  vs  ${sc.you}`, x + w / 2, y + 216, `bold 27px ${SERIF}`, '#ffffff');
    text(ctx, sc.you > sc.rival ? 'YOU LEAD' : sc.rival > sc.you ? 'RIVAL LEADS' : 'TIED STALL',
      x + w / 2, y + 238, `bold 11px ${SANS}`, '#ffe9a8');
    state.hits.push({ x, y, w, h, action: 'stall', index: i });
  });
  // right rail: selected card / help / log / buttons
  rr(ctx, 966, 238, 296, 338, 16); ctx.fillStyle = 'rgba(16,8,36,.82)'; ctx.fill();
  ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(255,217,77,.45)'; ctx.stroke();
  const sel = state.selected !== null ? state.youHand[state.selected]
    : state.hoverCard !== null ? state.youHand[state.hoverCard] : null;
  if (sel) {
    drawCard(ctx, 986, 252, 96, 138, sel, {});
    text(ctx, sel.name, 1096, 272, `bold 18px ${SERIF}`, '#ffe9a8', 'left');
    text(ctx, `${SUITS[sel.suit].name} suit`, 1096, 300, `15px ${SANS}`, '#e8ddff', 'left');
    text(ctx, `power ${sel.power} · cost ${sel.cost}`, 1096, 324, `15px ${SANS}`, '#e8ddff', 'left');
    if (sel.ability !== 'none') {
      text(ctx, ABILITIES[sel.ability].name, 1096, 350, `bold 14px ${SANS}`, '#ffd94d', 'left');
    }
    text(ctx, 'Then click a stall (or press 1-3).', 1114, 428, `bold 14px ${SANS}`, '#7ed957');
  } else {
    text(ctx, 'HOW TO WIN A STALL', 1114, 268, `bold 16px ${SANS}`, '#ffd94d');
    const lines = [
      'Higher total takes the stall.',
      'Win 2+ stalls → ribbon.',
      'Suit counter: +2 power.',
      'Lantern▸Leaf▸Wave▸Lantern.',
      'Star beats every suit.',
      'Same-suit pair: +3 bonus.',
      'Lanterns refill +2 / turn.',
    ];
    lines.forEach((l, i) => text(ctx, l, 1114, 298 + i * 24, `15px ${SANS}`, '#e8ddff'));
  }
  state.log.slice(-3).forEach((l, i) =>
    text(ctx, l.length > 38 ? l.slice(0, 37) + '…' : l, 986, 478 + i * 22, `13px ${SANS}`, 'rgba(207,195,245,.9)', 'left'));
  button(ctx, state, 966, 592, 140, 48, 'PASS  (P)', 'pass');
  button(ctx, state, 1122, 592, 140, 48, 'HINT  (H)', 'hint');
  // your hand
  energyPips(ctx, 36, 612, state.youEnergy, 'YOUR LANTERNS');
  text(ctx, state.turn === 'you' ? 'YOUR TURN — pick a card, then a stall' : 'Mbak Sari is thinking…',
    36, 672, `bold 17px ${SANS}`, state.turn === 'you' ? '#ffd94d' : '#ff9ec4', 'left');
  text(ctx, 'keys: ← → · 1-3 · P pass · H hint', 36, 700, `13px ${SANS}`, '#cfc3f5', 'left');
  const n = state.youHand.length;
  state.youHand.forEach((card, i) => {
    const w = 132, h = 188;
    const x = 640 - (n * 118) / 2 + i * 118 - w / 2 + 59;
    const y = 794 - h;
    const afford = card.cost <= state.youEnergy;
    drawCard(ctx, x, y, w, h, card, {
      selected: state.selected === i,
      lift: state.selected === i ? 26 : state.hoverCard === i ? 14 : 0,
      dim: !afford || state.turn !== 'you',
    });
    text(ctx, String(i + 1), x + w / 2, y - (state.selected === i ? 40 : 14), `bold 13px ${SANS}`, 'rgba(255,233,168,.8)');
    state.hits.push({ x, y: y - 26, w, h: h + 26, action: 'card', index: i });
  });
  // flying card + particles + banner
  if (state.flying) {
    const f = state.flying, u = Math.min(1, f.u);
    const x = f.x0 + (f.x1 - f.x0) * u, y = f.y0 + (f.y1 - f.y0) * u - Math.sin(u * Math.PI) * 90;
    ctx.save(); ctx.translate(x, y); ctx.rotate((1 - u) * 0.5);
    drawCard(ctx, -52, -75, 104, 150, f.card, {});
    ctx.restore();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    drawSuit(ctx, p.suit, p.x, p.y, p.size, p.color);
  }
  ctx.globalAlpha = 1;
  if (state.banner) {
    ctx.fillStyle = 'rgba(16,8,36,.72)'; ctx.fillRect(0, 330, W, 130);
    text(ctx, state.banner.title, 640, 378, `bold 54px ${SERIF}`, '#ffd94d');
    text(ctx, state.banner.sub, 640, 428, `21px ${SANS}`, '#f3eaff');
  }
}

export function draw(ctx, state, t) {
  state.hits = [];
  if (state.screen === 'title') drawTitle(ctx, state, t);
  else if (state.screen === 'win') drawEnd(ctx, state, t, true);
  else if (state.screen === 'loss') drawEnd(ctx, state, t, false);
  else drawTable(ctx, state, t);
}
