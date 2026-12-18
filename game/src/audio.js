// audio.js — tiny synthesised WebAudio sounds: card slides, lantern
// chimes, stall wins. No files, no network; created lazily on the first
// user gesture so browsers never block it.

let ctx = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  pick()  { tone(660, 0.08, 'sine', 0.05); },
  play()  { tone(320, 0.16, 'triangle', 0.09, 0, 540); tone(880, 0.1, 'sine', 0.04, 0.05); },
  rival() { tone(240, 0.18, 'triangle', 0.08, 0, 180); },
  counter() { tone(990, 0.12, 'square', 0.03); tone(1320, 0.16, 'square', 0.03, 0.07); },
  pass()  { tone(440, 0.12, 'sine', 0.04, 0, 330); },
  stall() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.06, i * 0.09)); },
  win()   { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, 0.34, 'triangle', 0.08, i * 0.13)); },
  lose()  { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.07, i * 0.16)); },
};
