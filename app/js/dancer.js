// Dance Life — процедурний неоновий танцівник на canvas
import { POSES, SHOP } from './data.js';

const KEYS = ['hx', 'tor', 'hd'];
const LIMBS = ['la', 'ra', 'll', 'rl'];
const D2R = Math.PI / 180;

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

const pt = (p, ang, len) => [p[0] + Math.sin(ang * D2R) * len, p[1] + Math.cos(ang * D2R) * len];

function skeleton(p, u) {
  const hip = [p.hx * u, 0];
  const tr = p.tor * D2R;
  const dir = [Math.sin(tr), -Math.cos(tr)];
  const perp = [Math.cos(tr), Math.sin(tr)];
  const sc = [hip[0] + dir[0] * 0.3 * u, hip[1] + dir[1] * 0.3 * u];
  const shL = [sc[0] - perp[0] * 0.085 * u, sc[1] - perp[1] * 0.085 * u];
  const shR = [sc[0] + perp[0] * 0.085 * u, sc[1] + perp[1] * 0.085 * u];
  const hpL = [hip[0] - perp[0] * 0.058 * u, hip[1] - perp[1] * 0.058 * u];
  const hpR = [hip[0] + perp[0] * 0.058 * u, hip[1] + perp[1] * 0.058 * u];
  const neck = [sc[0] + dir[0] * 0.045 * u, sc[1] + dir[1] * 0.045 * u];
  const ha = (p.tor + p.hd * 0.6) * D2R;
  const head = [neck[0] + Math.sin(ha) * 0.07 * u, neck[1] - Math.cos(ha) * 0.07 * u];
  const elL = pt(shL, p.la[0], 0.15 * u), haL = pt(elL, p.la[1], 0.14 * u);
  const elR = pt(shR, p.ra[0], 0.15 * u), haR = pt(elR, p.ra[1], 0.14 * u);
  const knL = pt(hpL, p.ll[0], 0.215 * u), ftL = pt(knL, p.ll[1], 0.215 * u);
  const knR = pt(hpR, p.rl[0], 0.215 * u), ftR = pt(knR, p.rl[1], 0.215 * u);
  const sk = { hip, sc, shL, shR, hpL, hpR, neck, head, elL, haL, elR, haR, knL, ftL, knR, ftR, ha };
  // ставимо найнижчу стопу на підлогу — без «ковзання» і левітації
  const dy = -Math.max(ftL[1], ftR[1]);
  for (const k in sk) if (Array.isArray(sk[k])) sk[k] = [sk[k][0], sk[k][1] + dy];
  return sk;
}

const colorOf = (id, fallback) => (SHOP.find(i => i.id === id) || {}).color ?? fallback;
export function lookColors(look) {
  if (look.top && look.top.startsWith('#')) return look; // уже кольори (NPC)
  return {
    skin: look.skin, top: colorOf(look.top, '#7c3aed'), pants: colorOf(look.pants, '#1f2937'),
    shoes: colorOf(look.shoes, '#f8fafc'), cap: colorOf(look.cap, null), glow: colorOf(look.glow, '#a855f7'),
  };
}
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.min(255, Math.max(0, Math.round(r * f))); g = Math.min(255, Math.max(0, Math.round(g * f))); b = Math.min(255, Math.max(0, Math.round(b * f)));
  return `rgb(${r},${g},${b})`;
}

// x — центр, floorY — рівень підлоги, h — висота персонажа в пікселях
export function drawDancer(c, x, floorY, h, pose, look, o = {}) {
  const L = lookColors(look);
  const glow = o.glowColor || L.glow || '#a855f7';
  const u = h / 0.95;
  const s = skeleton(pose, u);
  c.save();
  c.translate(x, floorY);
  if (o.flip) c.scale(-1, 1);

  // тінь
  c.fillStyle = 'rgba(0,0,0,0.45)';
  c.beginPath(); c.ellipse(s.hip[0], 0, 0.2 * u, 0.035 * u, 0, 0, Math.PI * 2); c.fill();
  // аура
  const pulse = o.pulse || 0;
  const rg = c.createRadialGradient(s.hip[0], -0.45 * u, 0.05 * u, s.hip[0], -0.45 * u, 0.6 * u);
  rg.addColorStop(0, hexA(glow, 0.28 + pulse * 0.35));
  rg.addColorStop(1, hexA(glow, 0));
  c.fillStyle = rg;
  c.fillRect(s.hip[0] - 0.7 * u, -1.15 * u, 1.4 * u, 1.2 * u);

  c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (a, b, w, col) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  const poly = (pts, w, col) => { c.strokeStyle = col; c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); c.stroke(); };

  const body = (pass) => {
    const ext = pass === 0 ? 0.022 * u : 0;
    const col = (cc) => pass === 0 ? glow : cc;
    // ноги
    line(s.hpL, s.knL, 0.078 * u + ext, col(L.pants)); line(s.knL, s.ftL, 0.064 * u + ext, col(shade(L.pants, 0.85)));
    line(s.hpR, s.knR, 0.078 * u + ext, col(L.pants)); line(s.knR, s.ftR, 0.064 * u + ext, col(shade(L.pants, 0.85)));
    // взуття
    for (const [f, k] of [[s.ftL, s.knL], [s.ftR, s.knR]]) {
      c.fillStyle = col(L.shoes);
      c.beginPath();
      const side = f[0] < s.hip[0] ? -1 : 1;
      c.ellipse(f[0] + side * 0.02 * u, f[1] - 0.012 * u, 0.055 * u + ext / 2, 0.03 * u + ext / 2, 0, 0, Math.PI * 2);
      c.fill();
    }
    // корпус
    poly([s.shL, s.shR, s.hpR, s.hpL], 0.07 * u + ext, col(L.top));
    // шия + голова
    line(s.sc, s.neck, 0.05 * u + ext, col(L.skin));
    c.fillStyle = col(L.skin);
    c.beginPath(); c.arc(s.head[0], s.head[1], 0.068 * u + ext / 2, 0, Math.PI * 2); c.fill();
    // руки
    line(s.shL, s.elL, 0.058 * u + ext, col(L.top)); line(s.elL, s.haL, 0.048 * u + ext, col(shade(L.top, 0.82)));
    line(s.shR, s.elR, 0.058 * u + ext, col(L.top)); line(s.elR, s.haR, 0.048 * u + ext, col(shade(L.top, 0.82)));
    c.fillStyle = col(L.skin);
    c.beginPath(); c.arc(s.haL[0], s.haL[1], 0.03 * u + ext / 2, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(s.haR[0], s.haR[1], 0.03 * u + ext / 2, 0, Math.PI * 2); c.fill();
  };
  // неоновий контур
  c.save();
  if (!o.lowFx) { c.shadowColor = glow; c.shadowBlur = 18 + pulse * 25; }
  body(0);
  c.restore();
  body(1);

  // волосся / кепка
  const hx = s.head[0], hy = s.head[1], hr = 0.068 * u;
  c.save();
  c.translate(hx, hy); c.rotate(s.ha);
  if (L.cap) {
    c.fillStyle = L.cap;
    c.beginPath(); c.arc(0, -0.008 * u, hr * 1.04, Math.PI, 0); c.fill();
    c.fillRect(-hr * 1.04, -0.012 * u, hr * 2.08, 0.016 * u);
    c.fillStyle = shade(L.cap, 0.7);
    c.beginPath(); c.ellipse(hr * 0.55, -0.002 * u, hr * 0.9, 0.012 * u, 0, 0, Math.PI * 2); c.fill();
  } else {
    c.fillStyle = L.hair || '#1a1022';
    c.beginPath(); c.arc(0, -0.004 * u, hr * 1.05, Math.PI * 0.95, Math.PI * 2.05); c.fill();
  }
  // відблиск на обличчі
  c.fillStyle = 'rgba(255,255,255,0.18)';
  c.beginPath(); c.arc(-hr * 0.35, hr * 0.15, hr * 0.28, 0, Math.PI * 2); c.fill();
  c.restore();

  // світлові акценти на одязі
  c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 0.012 * u;
  c.beginPath(); c.moveTo(s.shL[0], s.shL[1] + 0.03 * u); c.lineTo(s.hpL[0] + 0.01 * u, s.hpL[1] - 0.02 * u); c.stroke();
  c.restore();
}

export function hexA(hex, a) {
  if (!hex || hex[0] !== '#') return `rgba(168,85,247,${a})`;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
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
    drawDancer(c, w / 2, h * 0.93, h * 0.82, poseAt(st.move, beat), st.look, { lowFx: st.lowFx });
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => { alive = false; cancelAnimationFrame(raf); };
}
