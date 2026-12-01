// Dance Life — синтезована музика (оригінальні біти, генеруються в реальному часі) та звукові ефекти
import { S } from './state.js';

const TRACKS = {
  hiphop: {
    bpm: 92, swing: 0.14,
    kick: [0, 7, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], ohat: [], clap: [], rim: [],
    bass: [[0, 0], [7, 0], [10, 7]], stab: [[0, 1.2], [11, 0.25]],
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [50, 53, 57, 60], [52, 55, 59, 62]],
  },
  dancehall: {
    bpm: 100, swing: 0,
    kick: [0, 8], snare: [3, 6, 11, 14], hat: [0, 2, 4, 6, 8, 10, 12, 14], ohat: [], clap: [], rim: [],
    bass: [[0, 0], [3, 0], [6, 0], [8, 0], [11, 0], [14, 0]], stab: [[3, 0.2], [6, 0.2], [11, 0.2], [14, 0.2]],
    chords: [[55, 58, 62], [51, 55, 58], [53, 57, 60], [50, 53, 57]],
  },
  popping: {
    bpm: 98, swing: 0.08,
    kick: [0, 3, 8, 10], snare: [4, 12], hat: [...Array(16).keys()], ohat: [], clap: [4, 12], rim: [],
    bass: [[0, 0], [2, 12], [3, 0], [8, 0], [10, 12], [11, 7]], stab: [[0, 0.3], [6, 0.2]],
    chords: [[52, 55, 59, 62], [57, 60, 64, 67], [48, 52, 55, 59], [47, 51, 54, 57]],
  },
  waacking: {
    bpm: 118, swing: 0,
    kick: [0, 4, 8, 12], snare: [], hat: [], ohat: [2, 6, 10, 14], clap: [4, 12], rim: [],
    bass: [[0, 0], [2, 12], [4, 0], [6, 12], [8, 0], [10, 12], [12, 0], [14, 12]], stab: [[2, 0.15], [6, 0.15], [10, 0.15], [14, 0.15]],
    chords: [[50, 53, 57, 60], [55, 59, 62, 65], [48, 52, 55, 59], [57, 60, 64, 67]],
  },
  jazzfunk: {
    bpm: 104, swing: 0.05,
    kick: [0, 6, 8, 11], snare: [4, 12], hat: [...Array(16).keys()], ohat: [14], clap: [], rim: [],
    bass: [[0, 0], [6, 0], [8, 5], [11, 7]], stab: [[0, 0.4], [7, 0.3]],
    chords: [[48, 51, 55, 58], [44, 48, 51, 55], [46, 50, 53, 57], [43, 47, 50, 53]],
  },
  contemporary: {
    bpm: 76, swing: 0, soft: true,
    kick: [0, 10], snare: [], hat: [], ohat: [], clap: [], rim: [8],
    bass: [[0, 0]], stab: [], pad: true, arp: [0, 3, 6, 8, 11, 14],
    chords: [[50, 54, 57, 61], [47, 50, 54, 57], [43, 47, 50, 54], [45, 49, 52, 57]],
  },
};
export const bpmOf = (style) => TRACKS[style].bpm;

let ctx = null, master = null, noise = null, comp = null;
let timer = null, track = null, startTime = 0, step = 0, nextTime = 0, opts = {};

export function init() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  ctx = new AC({ latencyHint: 'interactive' });
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.ratio.value = 4;
  master = ctx.createGain();
  master.gain.value = S.settings.volume;
  master.connect(comp); comp.connect(ctx.destination);
  const len = ctx.sampleRate;
  noise = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
export function setVolume(v) { if (master) master.gain.value = v; }

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function env(g, t, peak, attack, decay) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}
function noiseSrc(t, dur) {
  const s = ctx.createBufferSource();
  s.buffer = noise;
  s.start(t, Math.random() * 0.5, dur);
  return s;
}
function kick(t, v = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  env(g, t, 0.95 * v, 0.003, 0.38);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.45);
}
function snare(t, v = 1) {
  const s = noiseSrc(t, 0.25), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'highpass'; f.frequency.value = 1300;
  env(g, t, 0.45 * v, 0.002, 0.17);
  s.connect(f); f.connect(g); g.connect(master);
  const o = ctx.createOscillator(), g2 = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  env(g2, t, 0.35 * v, 0.002, 0.09);
  o.connect(g2); g2.connect(master); o.start(t); o.stop(t + 0.15);
}
function clap(t, v = 1) {
  const s = noiseSrc(t, 0.3), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9;
  g.gain.setValueAtTime(0.0001, t);
  for (let i = 0; i < 3; i++) {
    g.gain.exponentialRampToValueAtTime(0.5 * v, t + i * 0.011 + 0.002);
    g.gain.exponentialRampToValueAtTime(0.08, t + i * 0.011 + 0.009);
  }
  g.gain.exponentialRampToValueAtTime(0.4 * v, t + 0.036);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  s.connect(f); f.connect(g); g.connect(master);
}
function hat(t, open = false, v = 1) {
  const s = noiseSrc(t, open ? 0.35 : 0.08), f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'highpass'; f.frequency.value = 7500;
  env(g, t, (open ? 0.16 : 0.12) * v, 0.001, open ? 0.24 : 0.035);
  s.connect(f); f.connect(g); g.connect(master);
}
function rim(t, v = 1) {
  const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
  o.type = 'square'; o.frequency.value = 820; f.type = 'bandpass'; f.frequency.value = 1700;
  env(g, t, 0.25 * v, 0.001, 0.035);
  o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 0.06);
}
function bass(t, midi, dur, soft) {
  const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  o.type = soft ? 'sine' : 'sawtooth'; o.frequency.value = mtof(midi);
  f.type = 'lowpass'; f.Q.value = 6;
  f.frequency.setValueAtTime(soft ? 400 : 1100, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
  env(g, t, soft ? 0.4 : 0.3, 0.005, dur);
  o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function stab(t, notes, dur, v = 1) {
  const f = ctx.createBiquadFilter(), g = ctx.createGain();
  f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(700, t + dur);
  env(g, t, 0.07 * v, 0.006, dur);
  f.connect(g); g.connect(master);
  for (const n of notes) {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(n + 12); o.detune.value = det;
      o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }
}
function pad(t, notes, dur) {
  const g = ctx.createGain(), f = ctx.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = 1400;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.05, t + dur * 0.35);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  f.connect(g); g.connect(master);
  for (const n of notes) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(n + 12);
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
  }
}
function pluck(t, midi) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = mtof(midi);
  env(g, t, 0.12, 0.003, 0.5);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.6);
}
export function click(t, accent) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'sine'; o.frequency.value = accent ? 1760 : 1180;
  env(g, t, 0.35, 0.001, 0.06);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.1);
}

function scheduleStep(st, t) {
  const tr = track, s = st % 16, bar = Math.floor(st / 16);
  const spb = 60 / tr.bpm, sd = spb / 4;
  const countIn = bar < (opts.countInBars || 0);
  const chord = tr.chords[(bar - (opts.countInBars || 0) + 400) % tr.chords.length];
  const inten = opts.intensity ? opts.intensity(bar) : 1;
  if (opts.click && s % 4 === 0) click(t, s === 0);
  if (opts.clickOnly) return;
  if (countIn) {
    if (s % 4 === 0) click(t, s === 0);
    if (tr.hat.includes(s)) hat(t, false, 0.7);
    return;
  }
  const brk = inten === 0;
  if (tr.kick.includes(s) && (!brk || s === 0)) kick(t, tr.soft ? 0.6 : 1);
  if (tr.snare.includes(s)) snare(t, brk ? 0.6 : 1);
  if (tr.clap.includes(s)) clap(t);
  if (tr.rim.includes(s)) rim(t);
  if (tr.hat.includes(s) && inten > 0) hat(t, false, s % 4 === 0 ? 1 : 0.6);
  if (tr.ohat.includes(s) && inten > 0) hat(t, true);
  if (inten >= 2 && s % 2 === 1) hat(t, false, 0.4);
  for (const [bs, off] of tr.bass) if (bs === s) bass(t, chord[0] - 24 + off, sd * 2.2, tr.soft);
  if (inten > 0) for (const [ss, dur] of tr.stab) if (ss === s) stab(t, chord, dur);
  if (tr.pad && s === 0) pad(t, chord, spb * 4);
  if (tr.arp && tr.arp.includes(s) && inten > 0) pluck(t, chord[tr.arp.indexOf(s) % chord.length] + 12);
}

function tick() {
  const tr = track; if (!tr) return;
  const sd = 60 / tr.bpm / 4;
  while (nextTime < ctx.currentTime + 0.15) {
    const swingOff = (step % 2 === 1) ? tr.swing * sd : 0;
    scheduleStep(step, nextTime + swingOff);
    step++;
    nextTime = startTime + step * sd;
  }
}

// Старт треку. Повертає ctx-час біта 0.
export function play(style, o = {}) {
  init();
  stop();
  opts = o;
  track = { ...TRACKS[style], bpm: o.bpm || TRACKS[style].bpm };
  startTime = ctx.currentTime + 0.25;
  step = 0; nextTime = startTime;
  tick();
  timer = setInterval(tick, 25);
  return startTime;
}
export function stop() { if (timer) clearInterval(timer); timer = null; track = null; }
export function pause() { if (ctx && ctx.state === 'running') ctx.suspend(); }
export function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

// Секунди від початку треку для моменту perfMs (performance.now) з урахуванням вихідної затримки
export function songTime(perfMs = performance.now()) {
  if (!ctx) return 0;
  let t;
  const ts = ctx.getOutputTimestamp ? ctx.getOutputTimestamp() : null;
  if (ts && ts.contextTime > 0 && ts.performanceTime > 0) t = ts.contextTime + (perfMs - ts.performanceTime) / 1000;
  else t = ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) + (perfMs - performance.now()) / 1000;
  return t - startTime;
}

export function sfx(kind) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.005;
  const blip = (f, d, type = 'sine', v = 0.18) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f; env(g, t, v, 0.002, d);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.05);
  };
  if (kind === 'ui') blip(880, 0.05, 'triangle', 0.12);
  else if (kind === 'miss') { const s = noiseSrc(t, 0.12), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'lowpass'; f.frequency.value = 400; env(g, t, 0.25, 0.002, 0.1); s.connect(f); f.connect(g); g.connect(master); }
  else if (kind === 'win' || kind === 'lose' || kind === 'unlock') {
    const notes = kind === 'lose' ? [67, 63, 60] : kind === 'unlock' ? [72, 76, 79, 84] : [60, 64, 67, 72, 76];
    notes.forEach((n, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = mtof(n);
      env(g, t + i * 0.09, 0.15, 0.005, 0.35);
      o.connect(g); g.connect(master); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.45);
    });
  }
}
