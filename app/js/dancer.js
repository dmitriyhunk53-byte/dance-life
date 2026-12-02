// Dance Life — реалістичний 2D-танцівник на canvas (анатомічні пропорції, світло й тінь, одяг, принти)
import { POSES, SHOP } from './data.js';

const KEYS = ['hx', 'tor', 'hd'];
const LIMBS = ['la', 'ra', 'll', 'rl'];
const D2R = Math.PI / 180;

// ---------- пози ----------
export function resolvePose(name) {
  if (typeof name !== 'string') return name;
  if (name.endsWith('!')) return mirror(POSES[name.slice(0, -1)]);
  return POSES[name] || POSES.N;
}
export function mirror(p) {
  const n = (a) => [-a[0], -a[1]];
  return { hx: -p.hx, tor: -p.tor, hd: -p.hd, la: n(p.ra), ra: n(p.la), ll: n(p.rl), rl: n(p.ll) };
}
export function lerpPose(a, b, f) {
  const o = {};
  for (const k of KEYS) o[k] = a[k] + (b[k] - a[k]) * f;
  for (const k of LIMBS) o[k] = [a[k][0] + (b[k][0] - a[k][0]) * f, a[k][1] + (b[k][1] - a[k][1]) * f];
  return o;
}
const smooth = (f) => f * f * (3 - 2 * f);
const snap = (f) => 1 - Math.pow(1 - Math.min(1, f * 2.2), 3);

export function poseAt(move, beat) {
  if (!move) {
    const f = (Math.sin(beat * Math.PI) + 1) / 2;
    return lerpPose(POSES.N, POSES.up, f * 0.6);
  }
  const keys = move.keys, n = keys.length;
  const b = ((beat % move.beats) + move.beats) % move.beats;
  let i = n - 1;
  for (let k = 0; k < n; k++) if (keys[k][0] <= b) i = k;
  const t0 = keys[i][0];
  const t1 = i + 1 < n ? keys[i + 1][0] : move.beats + keys[0][0];
  const f = Math.max(0, Math.min(1, (b - t0) / (t1 - t0)));
  const ease = move.style === 'popping' ? snap : smooth;
  return lerpPose(resolvePose(keys[i][1]), resolvePose(keys[(i + 1) % n][1]), ease(f));
}

// ---------- кольори ----------
const WHITE = [255, 255, 255];
export function toRGB(h) {
  if (Array.isArray(h)) return h;
  if (!h) return [120, 80, 200];
  if (h.startsWith('rgb')) return h.match(/[\d.]+/g).slice(0, 3).map(Number);
  let s = h.slice(1);
  if (s.length === 3) s = s.split('').map((x) => x + x).join('');
  const n = parseInt(s, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const cl = (v) => Math.round(Math.max(0, Math.min(255, v)));
const rgb = (a, al = 1) => (al < 1 ? `rgba(${cl(a[0])},${cl(a[1])},${cl(a[2])},${al})` : `rgb(${cl(a[0])},${cl(a[1])},${cl(a[2])})`);
const mul = (a, f) => a.map((v) => v * f);
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export function hexA(hex, a) { return rgb(toRGB(hex), a); }

// градієнт поперек кінцівки: світло зліва-згори, кольоровий контровий відблиск з протилежного боку
function shadeGrad(c, mx, my, nx, ny, r, base, glow) {
  const lit = (nx * -0.6 + ny * -0.8) > 0;
  const g = c.createLinearGradient(mx + nx * r, my + ny * r, mx - nx * r, my - ny * r);
  const L = rgb(mix(base, WHITE, 0.2)), M = rgb(base), D = rgb(mul(base, 0.58)), R = rgb(mix(mul(base, 0.6), glow, 0.55));
  if (lit) { g.addColorStop(0, L); g.addColorStop(0.42, M); g.addColorStop(0.86, D); g.addColorStop(1, R); }
  else { g.addColorStop(0, R); g.addColorStop(0.14, D); g.addColorStop(0.58, M); g.addColorStop(1, L); }
  return g;
}

// кінцівка з плавним звуженням і «мʼязом»
function limb(c, a, b, r1, r2, base, glow, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  const at = o.at ?? 0.4, rm = r1 + (r2 - r1) * at + (o.bulge || 0);
  const mx = a[0] + dx * at, my = a[1] + dy * at;
  const P = (px, py, s, r) => [px + nx * r * s, py + ny * r * s];
  const p0 = P(a[0], a[1], 1, r1), p1 = P(mx, my, 1, rm), p2 = P(b[0], b[1], 1, r2);
  const q0 = P(a[0], a[1], -1, r1), q1 = P(mx, my, -1, rm), q2 = P(b[0], b[1], -1, r2);
  const cp = (s, m, e) => [2 * m[0] - (s[0] + e[0]) / 2, 2 * m[1] - (s[1] + e[1]) / 2];
  const th = Math.atan2(ny, nx);
  c.beginPath();
  c.moveTo(p0[0], p0[1]);
  const c1 = cp(p0, p1, p2); c.quadraticCurveTo(c1[0], c1[1], p2[0], p2[1]);
  c.arc(b[0], b[1], r2, th, th - Math.PI, true);
  const c2 = cp(q2, q1, q0); c.quadraticCurveTo(c2[0], c2[1], q0[0], q0[1]);
  c.arc(a[0], a[1], r1, th - Math.PI, th - 2 * Math.PI, true);
  c.closePath();
  c.fillStyle = shadeGrad(c, mx, my, nx, ny, rm, base, glow);
  c.fill();
  return { ux, uy, nx, ny, L, rm };
}
// складки тканини біля суглоба
function folds(c, a, b, r, k, ts, alpha = 0.22) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  c.strokeStyle = `rgba(0,0,0,${alpha})`; c.lineWidth = 0.0045 * k; c.lineCap = 'round';
  for (const [t, s] of ts) {
    const px = a[0] + dx * t, py = a[1] + dy * t;
    c.beginPath();
    c.moveTo(px + nx * r * 0.75 * s, py + ny * r * 0.75 * s);
    c.quadraticCurveTo(px + ux * r * 0.35, py + uy * r * 0.35, px - nx * r * 0.2 * s, py - ny * r * 0.2 * s);
    c.stroke();
  }
}

// ---------- скелет ----------
function skeleton(p, u, f) {
  const sw = (f ? 0.088 : 0.102) * u, hw = (f ? 0.056 : 0.048) * u;
  const hip = [p.hx * u, 0];
  const tr = p.tor * D2R;
  const dir = [Math.sin(tr), -Math.cos(tr)], perp = [Math.cos(tr), Math.sin(tr)];
  const sc = [hip[0] + dir[0] * 0.28 * u, hip[1] + dir[1] * 0.28 * u];
  const add = (q, v, s) => [q[0] + v[0] * s, q[1] + v[1] * s];
  const shL = add(sc, perp, -sw), shR = add(sc, perp, sw);
  const pr = (p.tor * 0.5) * D2R, pp = [Math.cos(pr), Math.sin(pr)];
  const hpL = add(hip, pp, -hw), hpR = add(hip, pp, hw);
  const nk = add(sc, dir, 0.05 * u);
  const ha = (p.tor + p.hd * 0.6) * D2R;
  const head = [nk[0] + Math.sin(ha) * 0.058 * u, nk[1] - Math.cos(ha) * 0.058 * u];
  const pt = (q, ang, len) => [q[0] + Math.sin(ang * D2R) * len, q[1] + Math.cos(ang * D2R) * len];
  const elL = pt(shL, p.la[0], 0.165 * u), wrL = pt(elL, p.la[1], 0.145 * u);
  const elR = pt(shR, p.ra[0], 0.165 * u), wrR = pt(elR, p.ra[1], 0.145 * u);
  const knL = pt(hpL, p.ll[0], 0.24 * u), anL = pt(knL, p.ll[1], 0.23 * u);
  const knR = pt(hpR, p.rl[0], 0.24 * u), anR = pt(knR, p.rl[1], 0.23 * u);
  const sk = { hip, sc, shL, shR, hpL, hpR, nk, head, elL, wrL, elR, wrR, knL, anL, knR, anR, tr, ha, pr, sw, hw };
  const dy = -(Math.max(anL[1], anR[1]) + 0.03 * u);
  for (const key in sk) if (Array.isArray(sk[key])) sk[key] = [sk[key][0], sk[key][1] + dy];
  return sk;
}

// ---------- образ ----------
const item = (id) => SHOP.find((i) => i.id === id) || {};
export function lookColors(look) {
  if (look.resolved) return look;
  const npc = look.top && look.top.startsWith('#');
  const top = npc ? { color: look.top, kind: look.topKind || 'hoodie' } : item(look.top);
  const pants = npc ? { color: look.pants, kind: look.pantsKind || 'cargo' } : item(look.pants);
  const prt = npc ? { print: look.print || null } : item(look.print);
  return {
    resolved: true,
    body: look.body || 'm',
    skin: toRGB(look.skin || '#c68863'),
    hair: look.hair || (look.body === 'f' ? 'long' : 'fade'),
    hairColor: toRGB(look.hairColor || '#1b130e'),
    top: toRGB(top.color || '#7c3aed'), topKind: top.kind || 'hoodie',
    pants: toRGB(pants.color || '#1f2937'), pantsKind: pants.kind || 'cargo', stripe: pants.stripe ? toRGB(pants.stripe) : null,
    shoes: toRGB((npc ? look.shoes : item(look.shoes).color) || '#f8fafc'),
    cap: (npc ? look.cap : item(look.cap).color) || null,
    glow: toRGB((npc ? look.glow || look.top : item(look.glow).color) || '#a855f7'),
    print: prt.print || null,
  };
}

// ---------- принти ----------
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const CAMO = Array.from({ length: 26 }, () => ({ x: rnd() * 0.36 - 0.18, y: rnd() * 0.4 - 0.16, rx: 0.025 + rnd() * 0.03, ry: 0.012 + rnd() * 0.018, a: rnd() * 3, c: Math.floor(rnd() * 4) }));

export function drawPrint(c, p, k, top, glow, beat = 0) {
  if (!p) return;
  top = toRGB(top); glow = toRGB(glow);
  const lum = (0.299 * top[0] + 0.587 * top[1] + 0.114 * top[2]) / 255;
  const ink = lum > 0.6 ? '#1a0b2d' : '#faf8ff';
  c.save();
  c.lineJoin = 'round'; c.lineCap = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const font = (w, sz, it = '') => `${it}${w} ${sz * k}px "Arial Black", system-ui, sans-serif`;
  switch (p) {
    case 'dance': {
      c.font = font(900, 0.03, 'italic '); c.fillStyle = ink; c.fillText('DANCE', 0, -0.02 * k);
      c.font = font(900, 0.046, 'italic ');
      const g = c.createLinearGradient(0, 0, 0, 0.045 * k);
      g.addColorStop(0, '#fff3b0'); g.addColorStop(0.5, '#ffc94d'); g.addColorStop(1, '#ff7a2e');
      c.lineWidth = 0.008 * k; c.strokeStyle = 'rgba(20,10,40,0.85)'; c.strokeText('LIFE', 0, 0.02 * k);
      c.fillStyle = g; c.fillText('LIFE', 0, 0.02 * k);
      break;
    }
    case 'tag': {
      c.font = font(900, 0.062); c.lineWidth = 0.014 * k; c.strokeStyle = '#1a0b3d'; c.strokeText('DL', 0, -0.005 * k);
      const g = c.createLinearGradient(-0.04 * k, -0.03 * k, 0.04 * k, 0.03 * k);
      g.addColorStop(0, '#ff3df0'); g.addColorStop(1, '#38e1ff');
      c.fillStyle = g; c.fillText('DL', 0, -0.005 * k);
      c.strokeStyle = '#ff3df0'; c.fillStyle = '#ff3df0'; c.lineWidth = 0.005 * k;
      for (const [x, l] of [[-0.03, 0.03], [-0.01, 0.045], [0.02, 0.022], [0.034, 0.038]]) {
        c.beginPath(); c.moveTo(x * k, 0.02 * k); c.lineTo(x * k, (0.02 + l) * k); c.stroke();
        c.beginPath(); c.arc(x * k, (0.02 + l) * k, 0.0045 * k, 0, 7); c.fill();
      }
      break;
    }
    case 'stripes': {
      [WHITE, glow, [255, 201, 77]].forEach((col, i) => { c.fillStyle = rgb(col); c.fillRect(-0.3 * k, (-0.03 + i * 0.022) * k, 0.6 * k, 0.012 * k); });
      break;
    }
    case 'camo': {
      const cols = [mul(top, 0.55), mix(top, [90, 110, 40], 0.65), [32, 30, 24], mix(top, WHITE, 0.25)];
      for (const b of CAMO) { c.fillStyle = rgb(cols[b.c]); c.beginPath(); c.ellipse(b.x * k, b.y * k, b.rx * k, b.ry * k, b.a, 0, 7); c.fill(); }
      break;
    }
    case 'check': {
      const s = 0.016 * k;
      for (let i = -14; i < 14; i++) for (let j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#141414' : '#f5f5f5'; c.fillRect(i * s, -0.024 * k + j * s, s, s); }
      break;
    }
    case 'flames': {
      const base = 0.21 * k;
      const g = c.createLinearGradient(0, base, 0, base - 0.16 * k);
      g.addColorStop(0, '#d61f1f'); g.addColorStop(0.45, '#ff7a1a'); g.addColorStop(1, '#ffe14d');
      c.fillStyle = g;
      for (let i = 0; i < 8; i++) {
        const x0 = (-0.14 + i * 0.04) * k, h = (0.07 + ((i * 7) % 3) * 0.035) * k;
        c.beginPath(); c.moveTo(x0 - 0.028 * k, base);
        c.quadraticCurveTo(x0 - 0.03 * k, base - h * 0.6, x0 + 0.006 * k, base - h);
        c.quadraticCurveTo(x0 + 0.002 * k, base - h * 0.45, x0 + 0.028 * k, base);
        c.fill();
      }
      break;
    }
    case 'star': {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const r = (i % 2 ? 0.018 : 0.044) * k, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      c.closePath();
      c.fillStyle = rgb(glow, 0.3); c.fill();
      c.shadowColor = rgb(glow); c.shadowBlur = 0.02 * k;
      c.strokeStyle = rgb(mix(glow, WHITE, 0.4)); c.lineWidth = 0.006 * k; c.stroke();
      break;
    }
    case 'bolt': {
      const pts = [[-0.008, -0.052], [0.028, -0.052], [0.006, -0.01], [0.03, -0.01], [-0.022, 0.058], [-0.006, 0.008], [-0.03, 0.008]];
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.closePath();
      const g = c.createLinearGradient(0, -0.05 * k, 0, 0.06 * k); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#ff9a1f');
      c.fillStyle = g; c.fill(); c.strokeStyle = '#2a0d3d'; c.lineWidth = 0.005 * k; c.stroke();
      break;
    }
    case 'crown': {
      const pts = [[-0.038, 0.01], [-0.042, -0.03], [-0.02, -0.012], [0, -0.04], [0.02, -0.012], [0.042, -0.03], [0.038, 0.01]];
      c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.closePath();
      const g = c.createLinearGradient(0, -0.04 * k, 0, 0.01 * k); g.addColorStop(0, '#fff3b0'); g.addColorStop(1, '#f59e0b');
      c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(40,20,0,0.6)'; c.lineWidth = 0.003 * k; c.stroke();
      c.fillStyle = rgb(glow); for (const x of [-0.02, 0, 0.02]) { c.beginPath(); c.arc(x * k, -0.002 * k, 0.004 * k, 0, 7); c.fill(); }
      c.font = font(900, 0.017); c.fillStyle = ink; c.fillText('LEGEND', 0, 0.03 * k);
      break;
    }
    case 'num': {
      c.font = font(900, 0.072); c.lineWidth = 0.012 * k; c.strokeStyle = ink; c.strokeText('23', 0, 0.002 * k);
      c.fillStyle = rgb(glow); c.fillText('23', 0, 0.002 * k);
      break;
    }
    case 'eq': {
      const g = c.createLinearGradient(0, 0.035 * k, 0, -0.05 * k); g.addColorStop(0, '#38e1ff'); g.addColorStop(1, '#ff3df0');
      c.fillStyle = g;
      for (let i = 0; i < 9; i++) {
        const h = (0.018 + 0.045 * Math.abs(Math.sin(beat * Math.PI + i * 0.9))) * k;
        c.beginPath(); c.roundRect((-0.068 + i * 0.016) * k, 0.035 * k - h, 0.011 * k, h, 0.003 * k); c.fill();
      }
      break;
    }
    case 'tiedye': {
      const cols = ['#ff3df0', '#ffd84d', '#38e1ff', '#a855f7', '#ff3df0'];
      if (c.createConicGradient) {
        const g = c.createConicGradient(0.6, 0, 0.02 * k);
        cols.forEach((col, i) => g.addColorStop(i / (cols.length - 1), col));
        c.globalAlpha = 0.85; c.fillStyle = g; c.fillRect(-0.3 * k, -0.3 * k, 0.6 * k, 0.7 * k);
      }
      const r = c.createRadialGradient(0, 0.02 * k, 0, 0, 0.02 * k, 0.09 * k);
      r.addColorStop(0, 'rgba(255,255,255,0.75)'); r.addColorStop(1, 'rgba(255,255,255,0)');
      c.globalAlpha = 1; c.fillStyle = r; c.fillRect(-0.3 * k, -0.3 * k, 0.6 * k, 0.7 * k);
      break;
    }
  }
  c.restore();
}

// ---------- частини тіла ----------
function torsoShape(c, k, f, kind) {
  const sw = (f ? 0.088 : 0.102) * k, hw = (f ? 0.066 : 0.056) * k, top = -0.28 * k;
  const boxy = kind === 'hoodie' || kind === 'bomber';
  const hemY = kind === 'hoodie' ? 0.035 * k : kind === 'bomber' ? 0.02 * k : 0.014 * k;
  const hemX = boxy ? sw * 0.97 : f ? hw * 1.28 : sw * 0.88;
  const waistX = boxy ? sw * 0.99 : f ? hw * 1.02 : sw * 0.86;
  const neckW = kind === 'tank' ? 0.046 * k : 0.033 * k;
  const shX = sw + (boxy ? 0.016 * k : 0.006 * k);
  const tank = kind === 'tank';
  const arm = tank ? sw * 0.8 : shX * 0.97;
  const armY = top + (tank ? 0.095 : 0.075) * k;
  c.beginPath();
  c.moveTo(-neckW, top - 0.006 * k);
  c.quadraticCurveTo(-shX * 0.62, top - 0.01 * k, (tank ? -sw * 0.62 : -shX), top + 0.016 * k);
  if (tank) c.quadraticCurveTo(-sw * 0.6, top + 0.07 * k, -arm, armY); else c.lineTo(-arm, armY);
  c.quadraticCurveTo(-waistX, -0.13 * k, -hemX, hemY);
  c.quadraticCurveTo(0, hemY + 0.014 * k, hemX, hemY);
  c.quadraticCurveTo(waistX, -0.13 * k, arm, armY);
  if (tank) c.quadraticCurveTo(sw * 0.6, top + 0.07 * k, sw * 0.62, top + 0.016 * k); else c.lineTo(shX, top + 0.016 * k);
  c.quadraticCurveTo(shX * 0.62, top - 0.01 * k, neckW, top - 0.006 * k);
  c.quadraticCurveTo(0, top + (tank ? 0.055 : 0.024) * k, -neckW, top - 0.006 * k);
  c.closePath();
  return { sw, hemY, hemX };
}

function drawTorso(c, s, k, L, beat) {
  const f = L.body === 'f', kind = L.topKind;
  c.save();
  c.translate(s.hip[0], s.hip[1]); c.rotate(s.tr);
  const top = -0.28 * k;
  // капюшон (позаду шиї)
  if (kind === 'hoodie') {
    c.fillStyle = rgb(mul(L.top, 0.62));
    c.beginPath(); c.ellipse(0, top - 0.004 * k, 0.062 * k, 0.03 * k, 0, Math.PI, 0); c.fill();
  }
  c.restore();
  // шия
  limb(c, [s.sc[0], s.sc[1]], s.nk, 0.027 * k, 0.025 * k, L.skin, L.glow);
  c.save();
  c.translate(s.hip[0], s.hip[1]); c.rotate(s.tr);
  // тінь від підборіддя на шиї
  c.fillStyle = 'rgba(0,0,0,0.13)';
  c.beginPath(); c.ellipse(0, top - 0.044 * k, 0.026 * k, 0.008 * k, 0, 0, Math.PI); c.fill();
  // тулуб
  const t = torsoShape(c, k, f, kind);
  const g = c.createLinearGradient(-t.sw * 1.1, 0, t.sw * 1.1, 0);
  g.addColorStop(0, rgb(mix(L.top, WHITE, 0.16))); g.addColorStop(0.35, rgb(L.top));
  g.addColorStop(0.82, rgb(mul(L.top, 0.6))); g.addColorStop(1, rgb(mix(mul(L.top, 0.6), L.glow, 0.5)));
  c.fillStyle = g; c.fill();
  // принт
  if (L.print) {
    c.save(); torsoShape(c, k, f, kind); c.clip();
    c.translate(0, -0.175 * k); drawPrint(c, L.print, k, L.top, L.glow, beat);
    c.restore();
  }
  // вертикальне затінення та обʼєм
  c.save(); torsoShape(c, k, f, kind); c.clip();
  const vg = c.createLinearGradient(0, top, 0, t.hemY);
  vg.addColorStop(0, 'rgba(255,255,255,0.08)'); vg.addColorStop(0.5, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.25)');
  c.fillStyle = vg; c.fillRect(-0.2 * k, top - 0.02 * k, 0.4 * k, 0.4 * k);
  c.restore();
  c.lineCap = 'round'; c.lineJoin = 'round';
  const dark = rgb(mul(L.top, 0.45)), line = (w) => { c.strokeStyle = dark; c.lineWidth = w * k; };
  if (kind === 'hoodie') {
    // кишеня-кенгуру
    line(0.004); c.fillStyle = rgb(mul(L.top, 0.85), 0.5);
    c.beginPath(); c.moveTo(-0.05 * k, -0.075 * k); c.lineTo(0.05 * k, -0.075 * k); c.lineTo(0.068 * k, t.hemY - 0.022 * k); c.lineTo(-0.068 * k, t.hemY - 0.022 * k); c.closePath(); c.fill(); c.stroke();
    // резинка внизу
    line(0.004); c.beginPath(); c.moveTo(-t.hemX * 0.98, t.hemY - 0.014 * k); c.quadraticCurveTo(0, t.hemY - 0.004 * k, t.hemX * 0.98, t.hemY - 0.014 * k); c.stroke();
    // шнурки капюшона
    c.strokeStyle = rgb(mix(L.top, WHITE, 0.6)); c.lineWidth = 0.004 * k;
    for (const x of [-0.014, 0.014]) { c.beginPath(); c.moveTo(x * k, top + 0.01 * k); c.quadraticCurveTo(x * 1.3 * k, top + 0.05 * k, x * 1.1 * k, top + 0.075 * k); c.stroke(); }
    c.fillStyle = '#ddd'; for (const x of [-0.0154, 0.0154]) c.fillRect(x * k - 0.002 * k, top + 0.075 * k, 0.004 * k, 0.01 * k);
  } else if (kind === 'bomber') {
    line(0.012); c.strokeStyle = rgb(mul(L.top, 0.5));
    c.beginPath(); c.moveTo(-0.034 * k, top - 0.004 * k); c.quadraticCurveTo(0, top + 0.03 * k, 0.034 * k, top - 0.004 * k); c.stroke();
    c.strokeStyle = '#cfd3da'; c.lineWidth = 0.004 * k;
    c.beginPath(); c.moveTo(0, top + 0.02 * k); c.lineTo(0, t.hemY - 0.01 * k); c.stroke();
    line(0.012); c.strokeStyle = rgb(mul(L.top, 0.5));
    c.beginPath(); c.moveTo(-t.hemX, t.hemY - 0.008 * k); c.quadraticCurveTo(0, t.hemY + 0.004 * k, t.hemX, t.hemY - 0.008 * k); c.stroke();
  } else {
    // комір футболки / майки
    line(0.005); c.strokeStyle = rgb(mul(L.top, 0.55));
    const nw = kind === 'tank' ? 0.046 : 0.033, nd = kind === 'tank' ? 0.055 : 0.024;
    c.beginPath(); c.moveTo(-nw * k, top - 0.004 * k); c.quadraticCurveTo(0, top + nd * k, nw * k, top - 0.004 * k); c.stroke();
  }
  // складки на талії
  c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 0.004 * k;
  for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 0.07 * k, -0.11 * k); c.quadraticCurveTo(sx * 0.05 * k, -0.08 * k, sx * 0.06 * k, -0.05 * k); c.stroke(); }
  c.restore();
}

function drawPelvis(c, s, k, L) {
  c.save();
  c.translate(s.hip[0], s.hip[1]); c.rotate(s.pr);
  const w = s.hw + 0.05 * k;
  c.beginPath();
  c.moveTo(-w, -0.07 * k); c.lineTo(w, -0.07 * k);
  c.quadraticCurveTo(w * 1.05, 0.03 * k, w * 0.7, 0.06 * k);
  c.quadraticCurveTo(0, 0.04 * k, -w * 0.7, 0.06 * k);
  c.quadraticCurveTo(-w * 1.05, 0.03 * k, -w, -0.07 * k);
  c.closePath();
  const g = c.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, rgb(mix(L.pants, WHITE, 0.12))); g.addColorStop(0.5, rgb(L.pants)); g.addColorStop(1, rgb(mul(L.pants, 0.6)));
  c.fillStyle = g; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.004 * k;
  c.beginPath(); c.moveTo(0, -0.03 * k); c.lineTo(0, 0.04 * k); c.stroke();
  c.restore();
}

function drawShoe(c, an, side, k, L) {
  c.save();
  c.translate(an[0] + side * 0.012 * k, an[1] + 0.01 * k);
  c.rotate(side * 0.16);
  c.scale(1.22, 1.22);
  // підошва
  c.fillStyle = '#f2f2f2';
  c.beginPath(); c.roundRect(-0.042 * k, 0.004 * k, 0.084 * k, 0.016 * k, 0.007 * k); c.fill();
  c.fillStyle = '#b9b9b9'; c.fillRect(-0.04 * k, 0.015 * k, 0.08 * k, 0.004 * k);
  // верх
  c.beginPath();
  c.moveTo(-0.038 * k, 0.008 * k);
  c.bezierCurveTo(-0.042 * k, -0.026 * k, 0.042 * k, -0.026 * k, 0.038 * k, 0.008 * k);
  c.closePath();
  const g = c.createLinearGradient(-0.04 * k, -0.02 * k, 0.04 * k, 0.01 * k);
  g.addColorStop(0, rgb(mix(L.shoes, WHITE, 0.3))); g.addColorStop(0.6, rgb(L.shoes)); g.addColorStop(1, rgb(mul(L.shoes, 0.62)));
  c.fillStyle = g; c.fill();
  // акцентна смуга
  c.strokeStyle = rgb(L.glow); c.lineWidth = 0.005 * k; c.lineCap = 'round';
  c.beginPath(); c.moveTo(side * 0.008 * k, 0.002 * k); c.quadraticCurveTo(side * 0.025 * k, -0.004 * k, side * 0.034 * k, -0.012 * k); c.stroke();
  // шнурки
  c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.003 * k;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-0.01 * k, (-0.012 + i * 0.007) * k); c.lineTo(0.01 * k, (-0.012 + i * 0.007) * k); c.stroke(); }
  c.restore();
}

function drawLeg(c, s, k, L, hp, kn, an, side) {
  const P = L.pants, G = L.glow;
  const kind = L.pantsKind;
  const cuff = kind === 'track' ? 0.03 : kind === 'jeans' ? 0.035 : 0.037;
  limb(c, kn, an, 0.04 * k, cuff * k, P, G, { bulge: 0.003 * k, at: 0.3 });
  const th = limb(c, hp, kn, 0.054 * k, 0.041 * k, P, G, { bulge: 0.003 * k, at: 0.35 });
  drawShoe(c, an, side, k, L);
  folds(c, hp, kn, 0.042 * k, k, [[0.84, 1]], 0.15);
  folds(c, kn, an, 0.038 * k, k, [[0.86, 1]], 0.13);
  // деталі
  const ox = th.nx * side > 0 ? 1 : -1; // зовнішній бік
  if (kind === 'cargo') {
    const t0 = 0.45, t1 = 0.7, r = 0.048 * k;
    const p = (t, o) => [hp[0] + (kn[0] - hp[0]) * t + th.nx * r * o * ox, hp[1] + (kn[1] - hp[1]) * t + th.ny * r * o * ox];
    const a = p(t0, 0.95), b = p(t1, 0.95), cc = p(t1, 0.25), d = p(t0, 0.25);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.closePath();
    c.fillStyle = rgb(mul(P, 0.82)); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 0.003 * k; c.stroke();
  }
  if (L.stripe) {
    c.strokeStyle = rgb(L.stripe); c.lineWidth = 0.008 * k; c.lineCap = 'butt';
    const r1 = 0.05 * k, r2 = 0.03 * k;
    const sh = limbNorm(kn, an);
    c.beginPath();
    c.moveTo(hp[0] + th.nx * r1 * ox, hp[1] + th.ny * r1 * ox);
    c.lineTo(kn[0] + th.nx * 0.038 * k * ox, kn[1] + th.ny * 0.038 * k * ox);
    c.lineTo(an[0] + sh[0] * r2 * ox * Math.sign(th.nx * sh[0] + th.ny * sh[1] || 1), an[1] + sh[1] * r2 * ox * Math.sign(th.nx * sh[0] + th.ny * sh[1] || 1));
    c.stroke();
  }
  if (kind === 'jeans') {
    c.strokeStyle = rgb(mix(P, [230, 190, 120], 0.5), 0.6); c.lineWidth = 0.0025 * k;
    c.beginPath(); c.moveTo(hp[0], hp[1]); c.lineTo(kn[0], kn[1]); c.lineTo(an[0], an[1]); c.stroke();
  }
}
const limbNorm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L, dx / L]; };

function drawHand(c, wr, el, k, L, toward) {
  const dx = wr[0] - el[0], dy = wr[1] - el[1], len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
  const ts = Math.sign((toward[0] - wr[0]) * nx + (toward[1] - wr[1]) * ny) || 1;
  const sk = L.skin;
  // великий палець
  c.fillStyle = rgb(mul(sk, 0.88));
  c.beginPath(); c.ellipse(wr[0] + ux * 0.016 * k + nx * ts * 0.017 * k, wr[1] + uy * 0.016 * k + ny * ts * 0.017 * k, 0.015 * k, 0.0075 * k, Math.atan2(uy, ux) + ts * 0.6, 0, 7); c.fill();
  // долоня
  const cx = wr[0] + ux * 0.026 * k, cy = wr[1] + uy * 0.026 * k;
  const g = c.createLinearGradient(cx + nx * 0.02 * k, cy + ny * 0.02 * k, cx - nx * 0.02 * k, cy - ny * 0.02 * k);
  g.addColorStop(0, rgb(mix(sk, WHITE, 0.12))); g.addColorStop(1, rgb(mul(sk, 0.7)));
  c.fillStyle = g;
  c.beginPath(); c.ellipse(cx, cy, 0.027 * k, 0.016 * k, Math.atan2(uy, ux), 0, 7); c.fill();
  // пальці
  c.strokeStyle = rgb(mul(sk, 0.6)); c.lineWidth = 0.0022 * k;
  for (const o of [-0.007, 0, 0.007]) {
    const bx = cx + ux * 0.012 * k + nx * o * k, by = cy + uy * 0.012 * k + ny * o * k;
    c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + ux * 0.014 * k, by + uy * 0.014 * k); c.stroke();
  }
}

function drawArm(c, s, k, L, sh, el, wr) {
  const T = L.top, S = L.skin, G = L.glow, kind = L.topKind;
  const center = [s.hip[0], s.hip[1] - 0.15 * k];
  const cuffPt = [el[0] + (wr[0] - el[0]) * 0.86, el[1] + (wr[1] - el[1]) * 0.86];
  if (kind === 'hoodie' || kind === 'bomber') {
    limb(c, cuffPt, wr, 0.017 * k, 0.016 * k, S, G);
    drawHand(c, wr, el, k, L, center);
    limb(c, el, cuffPt, 0.028 * k, 0.023 * k, T, G, { bulge: 0.002 * k });
    limb(c, sh, el, 0.034 * k, 0.028 * k, T, G, { bulge: 0.003 * k, at: 0.3 });
    // манжет
    limb(c, [el[0] + (wr[0] - el[0]) * 0.8, el[1] + (wr[1] - el[1]) * 0.8], cuffPt, 0.022 * k, 0.021 * k, mul(T, 0.78), G);
    folds(c, sh, el, 0.034 * k, k, [[0.86, 1]], 0.14);
    folds(c, el, cuffPt, 0.029 * k, k, [[0.5, 1]], 0.1);
  } else {
    limb(c, el, wr, 0.024 * k, 0.016 * k, S, G, { bulge: 0.004 * k, at: 0.3 });
    drawHand(c, wr, el, k, L, center);
    limb(c, sh, el, kind === 'tank' ? 0.034 * k : 0.03 * k, 0.023 * k, S, G, { bulge: 0.005 * k, at: 0.35 });
    if (kind === 'tee') {
      const sl = [sh[0] + (el[0] - sh[0]) * 0.48, sh[1] + (el[1] - sh[1]) * 0.48];
      limb(c, sh, sl, 0.041 * k, 0.036 * k, T, G);
    }
  }
}

// ---------- голова ----------
function drawHairBack(c, L, rx, ry, k) {
  const H = L.hairColor;
  const g = c.createLinearGradient(-rx * 1.3, 0, rx * 1.3, 0);
  g.addColorStop(0, rgb(mix(H, WHITE, 0.18))); g.addColorStop(0.5, rgb(H)); g.addColorStop(1, rgb(mul(H, 0.55)));
  c.fillStyle = g;
  if (L.hair === 'long') {
    c.beginPath();
    c.moveTo(-rx * 1.05, -ry * 0.4);
    c.bezierCurveTo(-rx * 1.4, ry * 0.8, -rx * 1.35, ry * 2.0, -rx * 0.9, ry * 2.2);
    c.lineTo(rx * 0.9, ry * 2.2);
    c.bezierCurveTo(rx * 1.35, ry * 2.0, rx * 1.4, ry * 0.8, rx * 1.05, -ry * 0.4);
    c.closePath(); c.fill();
  } else if (L.hair === 'braids') {
    for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) {
      c.beginPath(); c.ellipse(sx * rx * (0.95 + i * 0.03), ry * (0.1 + i * 0.25), rx * 0.2, ry * 0.15, sx * 0.3, 0, 7); c.fill();
    }
  } else if (L.hair === 'curly') {
    c.beginPath(); c.arc(0, -ry * 0.35, rx * 1.5, 0, 7); c.fill();
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * rx * 1.45, -ry * 0.35 + Math.sin(a) * rx * 1.45, rx * 0.28, 0, 7); c.fill(); }
  }
}
function drawHairFront(c, L, rx, ry, k, capped) {
  const H = L.hairColor;
  const g = c.createLinearGradient(-rx, -ry, rx, ry * 0.2);
  g.addColorStop(0, rgb(mix(H, WHITE, 0.22))); g.addColorStop(0.5, rgb(H)); g.addColorStop(1, rgb(mul(H, 0.55)));
  c.fillStyle = g;
  const cap = () => { // шапка волосся
    c.beginPath();
    c.moveTo(-rx * 1.02, -ry * 0.05);
    c.bezierCurveTo(-rx * 1.16, -ry * 1.42, rx * 1.16, -ry * 1.42, rx * 1.02, -ry * 0.05);
    c.quadraticCurveTo(rx * 0.95, -ry * 0.45, rx * 0.6, -ry * 0.55);
    c.quadraticCurveTo(0, -ry * 0.7, -rx * 0.6, -ry * 0.55);
    c.quadraticCurveTo(-rx * 0.95, -ry * 0.45, -rx * 1.02, -ry * 0.05);
    c.closePath();
  };
  switch (L.hair) {
    case 'fade': case 'buzz': {
      if (capped) break;
      c.globalAlpha = L.hair === 'buzz' ? 0.7 : 1;
      cap(); c.fill();
      c.globalAlpha = 1;
      if (L.hair === 'fade') { // текстура
        c.strokeStyle = rgb(mix(H, WHITE, 0.25), 0.5); c.lineWidth = 0.002 * k;
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(i * rx * 0.2, -ry * 0.62); c.lineTo(i * rx * 0.24, -ry * 0.95); c.stroke(); }
      }
      break;
    }
    case 'curly': {
      if (capped) break;
      cap(); c.fill();
      for (let i = 0; i < 9; i++) { const x = (-0.8 + i * 0.2) * rx; c.beginPath(); c.arc(x, -ry * 0.62 - Math.abs(x) * 0.1, rx * 0.2, 0, 7); c.fill(); }
      break;
    }
    case 'braids': {
      if (!capped) {
        cap(); c.fill();
        c.strokeStyle = rgb(mix(H, WHITE, 0.3), 0.55); c.lineWidth = 0.003 * k;
        for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * rx * 0.3, -ry * 0.58); c.quadraticCurveTo(i * rx * 0.4, -ry * 0.95, i * rx * 0.25, -ry * 1.05); c.stroke(); }
      }
      break;
    }
    case 'long': {
      c.beginPath();
      c.moveTo(-rx * 1.08, ry * 0.55);
      c.bezierCurveTo(-rx * 1.34, -ry * 1.72, rx * 1.34, -ry * 1.72, rx * 1.08, ry * 0.55);
      c.quadraticCurveTo(rx * 0.92, -ry * 0.2, rx * 0.35, -ry * 0.62);
      c.quadraticCurveTo(-rx * 0.25, -ry * 0.35, -rx * 0.85, -ry * 0.05);
      c.quadraticCurveTo(-rx * 0.95, ry * 0.2, -rx * 1.08, ry * 0.55);
      c.closePath(); c.fill();
      c.strokeStyle = rgb(mix(H, WHITE, 0.3), 0.45); c.lineWidth = 0.0025 * k;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(rx * (0.3 - i * 0.25), -ry * 0.85); c.quadraticCurveTo(rx * (-0.2 - i * 0.2), -ry * 0.4, -rx * (0.8 + i * 0.05), ry * 0.1); c.stroke(); }
      break;
    }
    case 'bun': {
      if (!capped) {
        cap(); c.fill();
        c.beginPath(); c.arc(0, -ry * 1.15, rx * 0.45, 0, 7); c.fill();
        c.strokeStyle = rgb(mul(H, 0.5)); c.lineWidth = 0.003 * k;
        c.beginPath(); c.arc(0, -ry * 1.15, rx * 0.28, 0.5, 4); c.stroke();
      }
      break;
    }
  }
}

function drawHead(c, s, k, L, o) {
  const f = L.body === 'f';
  const rx = (f ? 0.044 : 0.047) * k, ry = 0.06 * k;
  const S = L.skin, H = L.hairColor;
  c.save();
  c.translate(s.head[0], s.head[1]); c.rotate(s.ha);
  // вуха
  c.fillStyle = rgb(mul(S, 0.85));
  for (const sx of [-1, 1]) { c.beginPath(); c.ellipse(sx * rx * 0.98, 0.004 * k, 0.009 * k, 0.015 * k, 0, 0, 7); c.fill(); }
  // обличчя
  c.beginPath();
  c.moveTo(0, -ry);
  c.bezierCurveTo(rx * 0.75, -ry, rx * 1.02, -ry * 0.55, rx, -ry * 0.05);
  c.bezierCurveTo(rx * 0.98, ry * 0.35, rx * (f ? 0.72 : 0.8), ry * 0.72, rx * 0.42, ry * 0.92);
  c.quadraticCurveTo(0, ry * 1.04, -rx * 0.42, ry * 0.92);
  c.bezierCurveTo(-rx * (f ? 0.72 : 0.8), ry * 0.72, -rx * 0.98, ry * 0.35, -rx, -ry * 0.05);
  c.bezierCurveTo(-rx * 1.02, -ry * 0.55, -rx * 0.75, -ry, 0, -ry);
  c.closePath();
  const fg = c.createRadialGradient(-rx * 0.3, -ry * 0.25, rx * 0.1, 0, 0, rx * 1.25);
  fg.addColorStop(0, rgb(mix(S, WHITE, 0.16))); fg.addColorStop(0.6, rgb(S)); fg.addColorStop(1, rgb(mix(mul(S, 0.62), L.glow, 0.25)));
  c.fillStyle = fg; c.fill();
  // вилиці / тінь щелепи
  c.fillStyle = rgb(mul(S, 0.8), 0.16);
  c.beginPath(); c.ellipse(rx * 0.66, ry * 0.38, rx * 0.2, ry * 0.26, -0.3, 0, 7); c.fill();
  // брови
  c.strokeStyle = rgb(mul(H, 0.9)); c.lineCap = 'round'; c.lineWidth = (f ? 0.0045 : 0.0062) * k;
  for (const sx of [-1, 1]) {
    c.beginPath(); c.moveTo(sx * 0.008 * k, -0.013 * k); c.quadraticCurveTo(sx * 0.02 * k, -0.019 * k, sx * 0.031 * k, -0.014 * k); c.stroke();
  }
  // очі (з моргання)
  const blink = ((o.time || 0) % 3.7) < 0.12;
  for (const sx of [-1, 1]) {
    const ex = sx * 0.019 * k, ey = -0.001 * k;
    if (blink) {
      c.strokeStyle = rgb(mul(S, 0.4)); c.lineWidth = 0.0025 * k;
      c.beginPath(); c.moveTo(ex - 0.009 * k, ey); c.quadraticCurveTo(ex, ey + 0.003 * k, ex + 0.009 * k, ey); c.stroke();
      continue;
    }
    c.fillStyle = '#f3eee8';
    c.beginPath(); c.ellipse(ex, ey, 0.0095 * k, 0.0048 * k, 0, 0, 7); c.fill();
    c.fillStyle = f ? '#4a2c1a' : '#3a2416';
    c.beginPath(); c.arc(ex + sx * 0.0005 * k, ey + 0.0004 * k, 0.0044 * k, 0, 7); c.fill();
    c.fillStyle = '#0b0705';
    c.beginPath(); c.arc(ex + sx * 0.0005 * k, ey + 0.0004 * k, 0.002 * k, 0, 7); c.fill();
    c.fillStyle = '#fff';
    c.beginPath(); c.arc(ex - 0.0015 * k, ey - 0.0012 * k, 0.0011 * k, 0, 7); c.fill();
    c.strokeStyle = rgb(mul(S, 0.35)); c.lineWidth = (f ? 0.0035 : 0.0025) * k;
    c.beginPath(); c.moveTo(ex - 0.0105 * k, ey + 0.0005 * k); c.quadraticCurveTo(ex, ey - 0.0075 * k, ex + 0.0105 * k, ey - 0.0005 * k); c.stroke();
    if (f) { c.beginPath(); c.moveTo(ex + sx * 0.0095 * k, ey - 0.001 * k); c.lineTo(ex + sx * 0.0125 * k, ey - 0.004 * k); c.stroke(); }
  }
  // ніс
  c.strokeStyle = rgb(mul(S, 0.68)); c.lineWidth = 0.0028 * k;
  c.beginPath(); c.moveTo(-0.004 * k, 0.002 * k); c.quadraticCurveTo(-0.007 * k, 0.014 * k, -0.005 * k, 0.02 * k); c.stroke();
  c.fillStyle = rgb(mul(S, 0.62));
  c.beginPath(); c.ellipse(0, 0.022 * k, 0.009 * k, 0.003 * k, 0, 0, Math.PI); c.fill();
  c.fillStyle = rgb(mix(S, WHITE, 0.25), 0.7);
  c.beginPath(); c.arc(-0.001 * k, 0.016 * k, 0.0022 * k, 0, 7); c.fill();
  // губи
  const lip = mix(mul(S, 0.72), [200, 80, 90], f ? 0.35 : 0.15);
  const mood = o.mood || 'neutral';
  const my = 0.035 * k, mw = 0.013 * k, curve = mood === 'happy' ? 0.006 * k : mood === 'sad' ? -0.004 * k : 0.001 * k;
  c.fillStyle = rgb(mul(lip, 0.85));
  c.beginPath(); c.moveTo(-mw, my); c.quadraticCurveTo(-mw * 0.4, my - 0.005 * k, 0, my - 0.003 * k); c.quadraticCurveTo(mw * 0.4, my - 0.005 * k, mw, my); c.quadraticCurveTo(0, my + curve, -mw, my); c.fill();
  c.fillStyle = rgb(lip);
  c.beginPath(); c.moveTo(-mw * 0.9, my + 0.0005 * k); c.quadraticCurveTo(0, my + curve + 0.008 * k, mw * 0.9, my + 0.0005 * k); c.quadraticCurveTo(0, my + curve * 0.8, -mw * 0.9, my + 0.0005 * k); c.fill();
  c.strokeStyle = rgb(mul(S, 0.4)); c.lineWidth = 0.0018 * k;
  c.beginPath(); c.moveTo(-mw, my); c.quadraticCurveTo(0, my + curve, mw, my); c.stroke();
  // волосся спереду та кепка
  drawHairFront(c, L, rx, ry, k, !!L.cap);
  if (L.cap) {
    const C = toRGB(L.cap);
    const g = c.createLinearGradient(-rx, -ry, rx, -ry * 0.3);
    g.addColorStop(0, rgb(mix(C, WHITE, 0.25))); g.addColorStop(0.6, rgb(C)); g.addColorStop(1, rgb(mul(C, 0.55)));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-rx * 1.08, -ry * 0.3); c.bezierCurveTo(-rx * 1.15, -ry * 1.3, rx * 1.15, -ry * 1.3, rx * 1.08, -ry * 0.3); c.closePath(); c.fill();
    c.fillStyle = rgb(mul(C, 0.6));
    c.beginPath(); c.ellipse(0, -ry * 0.3, rx * 1.2, ry * 0.12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = rgb(L.glow);
    c.beginPath(); c.arc(0, -ry * 0.72, rx * 0.16, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 0.002 * k;
    c.beginPath(); c.moveTo(0, -ry * 1.05); c.lineTo(0, -ry * 0.82); c.stroke();
  }
  c.restore();
}

// ---------- головна функція ----------
// x — центр, floorY — рівень підлоги, h — висота персонажа в пікселях
export function drawDancer(c, x, floorY, h, pose, look, o = {}) {
  const L = lookColors(look);
  const k = h / 0.95;
  const s = skeleton(pose, k, L.body === 'f');
  const pulse = o.pulse || 0;
  c.save();
  c.translate(x, floorY);
  if (o.flip) c.scale(-1, 1);
  c.lineCap = 'round'; c.lineJoin = 'round';
  // тінь на підлозі
  const sg = c.createRadialGradient(s.hip[0], 0, 0, s.hip[0], 0, 0.22 * k);
  sg.addColorStop(0, 'rgba(0,0,0,0.55)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sg; c.beginPath(); c.ellipse(s.hip[0], 0, 0.24 * k, 0.04 * k, 0, 0, Math.PI * 2); c.fill();
  // м'яке кольорове підсвічування ззаду
  const rg = c.createRadialGradient(s.hip[0], -0.5 * k, 0.05 * k, s.hip[0], -0.5 * k, 0.62 * k);
  rg.addColorStop(0, rgb(L.glow, 0.2 + pulse * 0.3)); rg.addColorStop(1, rgb(L.glow, 0));
  c.fillStyle = rg; c.fillRect(s.hip[0] - 0.7 * k, -1.15 * k, 1.4 * k, 1.2 * k);
  const env = { time: performance.now() / 1000, mood: o.mood };
  // довге волосся позаду тіла
  if (L.hair === 'long' || L.hair === 'braids' || L.hair === 'curly') {
    c.save(); c.translate(s.head[0], s.head[1]); c.rotate(s.ha);
    drawHairBack(c, L, (L.body === 'f' ? 0.044 : 0.047) * k, 0.06 * k, k);
    c.restore();
  }
  drawLeg(c, s, k, L, s.hpL, s.knL, s.anL, -1);
  drawLeg(c, s, k, L, s.hpR, s.knR, s.anR, 1);
  drawPelvis(c, s, k, L);
  drawTorso(c, s, k, L, o.beat || env.time * 1.5);
  drawArm(c, s, k, L, s.shL, s.elL, s.wrL);
  drawArm(c, s, k, L, s.shR, s.elR, s.wrR);
  drawHead(c, s, k, L, env);
  c.restore();
}

// Невеликий «живий» превʼю-канвас для меню
export function mountPreview(canvas, getState) {
  const c = canvas.getContext('2d');
  let raf = 0, alive = true;
  const t0 = performance.now();
  const frame = () => {
    if (!alive || !canvas.isConnected) { alive = false; return; }
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const st = getState();
    const beat = (performance.now() - t0) / 1000 * (st.bpm || 92) / 60;
    const dh = Math.min(h * 0.86, w * 1.6);
    drawDancer(c, w / 2, h * 0.95, dh, poseAt(st.move, beat), st.look, { mood: st.mood || 'happy', beat });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

// Мініатюра принта для магазину
export function drawPrintSwatch(canvas, printId, topColor, glow) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth || 44, h = canvas.clientHeight || 44;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const c = canvas.getContext('2d');
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.fillStyle = rgb(toRGB(topColor)); c.beginPath(); c.roundRect(0, 0, w, h, 10); c.fill();
  c.save(); c.beginPath(); c.roundRect(0, 0, w, h, 10); c.clip();
  c.translate(w / 2, h / 2);
  drawPrint(c, printId, w * 4.6, topColor, glow, 0.3);
  c.restore();
}
