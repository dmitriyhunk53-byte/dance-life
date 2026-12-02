// Dance Life — танцювальна сесія (ритм-механіка tap / swipe / hold)
import * as A from './audio.js';
import { MOVE_BY_ID, STYLES } from './data.js';
import { drawDancer, poseAt, lerpPose, resolvePose, hexA } from './dancer.js';
import { S } from './state.js';

const WINDOWS = { arcade: { p: 0.055, g: 0.095, ok: 0.145 }, pro: { p: 0.038, g: 0.07, ok: 0.105 } };
const GRADE = {
  perfect: { label: 'PERFECT', val: 1, pts: 100, color: '#ffd84d' },
  great: { label: 'GREAT', val: 0.8, pts: 75, color: '#5eead4' },
  good: { label: 'GOOD', val: 0.5, pts: 40, color: '#c4b5fd' },
  miss: { label: 'MISS', val: 0, pts: 0, color: '#f87171' },
};
const COUNT_IN = 4;
const stageImg = new Image();
stageImg.src = 'assets/stage-bg.webp';

function buildChart(cfg) {
  const notes = [], timeline = [];
  let cur = COUNT_IN;
  if (cfg.freestyle) {
    for (let b = 0; b < cfg.beats; b++) {
      const beat = cur + b;
      const phraseEnd = b % 8 === 7;
      notes.push(phraseEnd ? { beat, type: 'swipe', dir: 'u', accent: true } : { beat, type: 'tap', accent: b % 2 === 1 || b % 8 === 0 });
    }
    cur += cfg.beats;
  } else if (cfg.segments) {
    for (const seg of cfg.segments) {
      const mv = MOVE_BY_ID[seg.move];
      timeline.push({ start: cur, end: cur + seg.beats, move: mv, nohint: seg.nohint });
      for (let r = 0; r * mv.beats < seg.beats; r++) {
        for (const [nb, type, x] of mv.notes) {
          const beat = cur + r * mv.beats + nb;
          if (beat >= cur + seg.beats) continue;
          const n = { beat, type, move: mv.id, accent: (beat - cur) === 0 || Math.abs(beat % 2 - 1) < 0.01 };
          if (type === 'swipe') n.dir = x;
          if (type === 'hold') n.len = x;
          notes.push(n);
        }
      }
      cur += seg.beats;
    }
  }
  return { notes, timeline, endBeat: cur };
}

const ARROW = { l: Math.PI, r: 0, u: -Math.PI / 2, d: Math.PI / 2 };

export function runSession(cfg) {
  return new Promise((resolve) => {
    const style = cfg.style;
    const st = STYLES[style];
    const bpm = cfg.bpm || A.bpmOf(style);
    const spb = 60 / bpm;
    const W = WINDOWS[S.settings.mode] || WINDOWS.arcade;
    const lowFx = S.settings.reduceFx;
    const latency = (S.settings.latency || 0) / 1000;
    const npcMode = !!cfg.npc;
    const chart = npcMode ? { notes: [], timeline: [], endBeat: COUNT_IN + cfg.npc.beats } : buildChart(cfg);
    for (const n of chart.notes) { n.t = n.beat * spb; if (n.len) n.endT = (n.beat + n.len) * spb; }
    window.__dlSession = { chart };

    // ---------- DOM ----------
    const root = document.createElement('div');
    root.className = 'session';
    root.style.setProperty('--sc', st.color);
    root.innerHTML = `
      <canvas class="sess-cv"></canvas>
      <div class="sess-top">
        <div class="sess-title"><b>${cfg.title || ''}</b><span>${cfg.subtitle || ''}</span></div>
        <div class="sess-score"><b class="js-score">0</b><span class="js-acc">—</span></div>
        <button class="icon-btn js-pause" aria-label="Пауза">❚❚</button>
      </div>
      <div class="sess-prog"><i class="js-prog"></i></div>
      ${npcMode ? `<button class="btn ghost sess-skip js-skip">Пропустити ▸</button>` : ''}
      ${cfg.freestyle ? `<div class="fs-chips js-chips"></div>` : ''}
      <div class="sess-pause hidden js-pmenu">
        <div class="panel">
          <h2>Пауза</h2>
          <button class="btn primary js-resume">Продовжити</button>
          <button class="btn js-restart">Почати знову</button>
          <button class="btn ghost js-quit">Вийти</button>
        </div>
      </div>`;
    document.body.appendChild(root);
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    const cv = root.querySelector('canvas'), c = cv.getContext('2d');
    const $ = (s) => root.querySelector(s);

    // ---------- стан ----------
    let W_, H_, dpr, L;
    const res = { notes: chart.notes.length, perfect: 0, great: 0, good: 0, miss: 0, combo: 0, maxCombo: 0, score: 0,
      sumVal: 0, accentN: 0, accentVal: 0, perMove: {}, movesUsed: {}, phraseSwitches: 0, phrases: 0, quit: false, diffSum: 0 };
    const fx = []; // частинки та тексти
    let pulse = 0, shake = 0, stumble = 0, paused = false, done = false, raf = 0;
    const pointers = new Map();
    let fsMove = cfg.freestyle ? MOVE_BY_ID[cfg.moves[0]] : null;
    let lastSwitchBeat = -99;
    const npcMoves = npcMode ? cfg.npc.moves.map(id => MOVE_BY_ID[id]) : [];

    if (cfg.freestyle) {
      const chips = $('.js-chips');
      chips.innerHTML = cfg.moves.map((id, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-id="${id}">${MOVE_BY_ID[id].name}</button>`).join('');
      chips.addEventListener('pointerdown', (e) => {
        const b = e.target.closest('.chip'); if (!b) return;
        e.stopPropagation();
        chips.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b));
        const nm = MOVE_BY_ID[b.dataset.id];
        if (nm !== fsMove) {
          const beat = A.songTime() / spb;
          const rel = (beat - COUNT_IN) % 8;
          if (beat > COUNT_IN && (rel > 7 || rel < 0.75)) res.phraseSwitches++;
          fsMove = nm; lastSwitchBeat = beat;
        }
      });
    }

    function layout() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W_ = window.innerWidth; H_ = window.innerHeight;
      cv.width = Math.round(W_ * dpr); cv.height = Math.round(H_ * dpr);
      cv.style.width = W_ + 'px'; cv.style.height = H_ + 'px';
      const land = W_ > H_ * 1.1;
      if (npcMode) {
        L = { land, dx: W_ / 2, floor: H_ * 0.84, dh: Math.min(H_ * 0.5, W_ * 0.95), stageH: H_, laneX: -999, top: 0, hit: 0 };
      } else if (land) {
        L = { land, dx: W_ * 0.3, floor: H_ * 0.9, dh: H_ * 0.68, stageH: H_, laneX: W_ * 0.72, top: H_ * 0.12, hit: H_ * 0.8 };
      } else {
        const fsPad = cfg.freestyle ? 70 : 0;
        L = { land, dx: W_ / 2, floor: H_ * 0.43, dh: H_ * 0.28, stageH: H_ * 0.47, laneX: W_ / 2, top: H_ * 0.5, hit: H_ * 0.84 - fsPad };
      }
      L.R = Math.max(22, Math.min(32, W_ * 0.07));
      L.approach = (S.settings.mode === 'pro' ? 1.0 : 1.35);
    }
    layout();
    window.addEventListener('resize', layout);

    // ---------- суддівство ----------
    function judge(n, grade, dt = 0) {
      if (n.judged) return;
      n.judged = grade; n.dt = dt; n.at = A.songTime();
      const g = GRADE[grade];
      res[grade]++;
      res.sumVal += g.val;
      if (n.accent) { res.accentN++; res.accentVal += g.val; }
      const mid = n.move || fsMove?.id;
      if (mid) {
        const pm = res.perMove[mid] || (res.perMove[mid] = { sum: 0, n: 0 });
        pm.sum += g.val; pm.n++;
        res.movesUsed[mid] = (res.movesUsed[mid] || 0) + 1;
        res.diffSum += MOVE_BY_ID[mid].diff;
      }
      if (grade === 'miss') {
        res.combo = 0; stumble = 1; if (!lowFx) shake = 6;
        A.sfx('miss');
      } else {
        res.combo++; res.maxCombo = Math.max(res.maxCombo, res.combo);
        res.score += Math.round(g.pts * (1 + Math.min(res.combo, 50) / 100));
        pulse = grade === 'perfect' ? 1 : 0.6;
        if (!lowFx) burst(L.laneX, L.hit, g.color, grade === 'perfect' ? 18 : 10);
      }
      for (let i = fx.length - 1; i >= 0; i--) if (fx[i].kind === 'txt') fx.splice(i, 1);
      fx.push({ kind: 'txt', text: g.label, color: g.color, x: L.laneX, y: L.hit - L.R * 2.2, life: 1, early: dt < -W.p ? 'рано' : dt > W.p ? 'пізно' : '' });
      $('.js-score').textContent = res.score;
      const judged = res.perfect + res.great + res.good + res.miss;
      $('.js-acc').textContent = judged ? Math.round(res.sumVal / judged * 100) + '%' : '—';
    }
    function gradeFor(dt) {
      const a = Math.abs(dt);
      return a <= W.p ? 'perfect' : a <= W.g ? 'great' : a <= W.ok ? 'good' : null;
    }
    function burst(x, y, color, k) {
      for (let i = 0; i < k; i++) {
        const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
        fx.push({ kind: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 1, color, r: 2 + Math.random() * 3 });
      }
    }
    function findNote(t, types) {
      let best = null, bd = 1e9;
      for (const n of chart.notes) {
        if (n.judged || n.claimed) continue;
        const d = Math.abs(t - n.t);
        if (d <= W.ok && d < bd && (!types || types.includes(n.type))) { best = n; bd = d; }
        if (n.t - t > W.ok) break;
      }
      return best;
    }

    // ---------- ввід ----------
    function press(id, x, y, perf, key) {
      if (paused || done || npcMode) return;
      const t = A.songTime(perf) - latency;
      const n = findNote(t);
      if (!n) { pointers.set(id, { x, y, note: null }); return; }
      const dt = t - n.t;
      if (n.type === 'tap') { judge(n, gradeFor(dt), dt); pointers.set(id, { x, y, note: null }); }
      else if (n.type === 'swipe') {
        if (key && key !== 'tap') { judge(n, key === n.dir ? gradeFor(dt) : 'miss', dt); return; }
        n.claimed = true; pointers.set(id, { x, y, note: n, dt });
      } else if (n.type === 'hold') {
        n.claimed = true; n.holding = true; n.headGrade = gradeFor(dt); n.headDt = dt;
        pointers.set(id, { x, y, note: n, hold: true });
      }
    }
    function move(id, x, y) {
      const p = pointers.get(id);
      if (!p || !p.note || p.note.type !== 'swipe' || p.note.judged) return;
      const dx = x - p.x, dy = y - p.y;
      if (Math.hypot(dx, dy) < 26) return;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : (dy > 0 ? 'd' : 'u');
      judge(p.note, dir === p.note.dir ? gradeFor(p.dt) : 'miss', p.dt);
      p.note = null;
    }
    function release(id) {
      const p = pointers.get(id);
      pointers.delete(id);
      if (!p || !p.note) return;
      const n = p.note;
      if (n.type === 'swipe' && !n.judged) judge(n, S.settings.mode === 'pro' ? 'miss' : 'good', p.dt);
      if (n.type === 'hold' && !n.judged) {
        const t = A.songTime() - latency;
        n.holding = false;
        if (t >= n.endT - 0.15) judge(n, n.headGrade, n.headDt);
        else {
          const held = (t - n.t) / (n.endT - n.t);
          judge(n, held > 0.5 && n.headGrade ? 'good' : 'miss', n.headDt);
        }
      }
    }
    const onDown = (e) => { e.preventDefault(); press(e.pointerId, e.clientX, e.clientY, e.timeStamp); };
    const onMove = (e) => move(e.pointerId, e.clientX, e.clientY);
    const onUp = (e) => release(e.pointerId);
    cv.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    const KEYDIR = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd' };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); press('kb', 0, 0, e.timeStamp, 'tap'); }
      else if (KEYDIR[e.code]) { e.preventDefault(); press('kb' + e.code, 0, 0, e.timeStamp, KEYDIR[e.code]); }
      else if (e.code === 'Escape') doPause();
    };
    const onKeyUp = (e) => { if (e.code === 'Space' || e.code === 'Enter') release('kb'); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);

    // ---------- пауза ----------
    function doPause() {
      if (done || paused) return;
      paused = true; A.pause();
      $('.js-pmenu').classList.remove('hidden');
    }
    const onVis = () => { if (document.hidden) doPause(); };
    document.addEventListener('visibilitychange', onVis);
    $('.js-pause').onclick = doPause;
    $('.js-resume').onclick = () => { $('.js-pmenu').classList.add('hidden'); paused = false; A.resume(); };
    $('.js-quit').onclick = () => { res.quit = true; finish(); };
    $('.js-restart').onclick = () => { cleanup(); A.resume(); runSession(cfg).then(resolve); };
    if (npcMode) $('.js-skip').onclick = () => { res.skipped = true; finish(); };

    function cleanup() {
      done = true;
      cancelAnimationFrame(raf);
      A.stop();
      cv.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', layout);
      document.removeEventListener('visibilitychange', onVis);
      root.remove();
    }
    function finish() {
      if (done) return;
      const judged = res.perfect + res.great + res.good + res.miss;
      res.accuracy = judged ? res.sumVal / Math.max(judged, res.notes) : 0;
      res.accentAcc = res.accentN ? res.accentVal / res.accentN : res.accuracy;
      res.avgDiff = judged ? res.diffSum / judged : 1;
      res.phrases = Math.max(1, Math.floor((chart.endBeat - COUNT_IN) / 8) - 1);
      cleanup();
      A.resume();
      resolve(res);
    }

    // ---------- музика ----------
    const intensity = cfg.freestyle
      ? (bar) => { const b = bar - 1; const total = Math.ceil(cfg.beats / 4); if (b >= total - 2) return 2; return b % 4 === 3 ? 0 : 1; }
      : undefined;
    A.play(style, { bpm, countInBars: 1, intensity });

    // ---------- рендер ----------
    function curMove(beat) {
      if (npcMode) return beat < COUNT_IN ? null : npcMoves[Math.floor((beat - COUNT_IN) / 4) % npcMoves.length];
      if (cfg.freestyle) return beat < COUNT_IN ? null : fsMove;
      const seg = chart.timeline.find(s => beat >= s.start && beat < s.end);
      return seg ? seg.move : null;
    }
    function segAt(beat) { return chart.timeline.find(s => beat >= s.start && beat < s.end); }

    function drawStage(beat) {
      const sh = L.stageH;
      c.fillStyle = '#0b0620'; c.fillRect(0, 0, W_, H_);
      if (stageImg.complete && stageImg.naturalWidth) {
        const ir = stageImg.naturalWidth / stageImg.naturalHeight;
        let dw = W_, dh = W_ / ir;
        if (dh < sh) { dh = sh; dw = sh * ir; }
        c.globalAlpha = 0.55;
        c.drawImage(stageImg, (W_ - dw) / 2, sh - dh, dw, dh);
        c.globalAlpha = 1;
        if (!L.land) {
          const fade = c.createLinearGradient(0, sh - 90, 0, sh);
          fade.addColorStop(0, 'rgba(11,6,32,0)'); fade.addColorStop(1, 'rgba(11,6,32,1)');
          c.fillStyle = fade; c.fillRect(0, sh - 90, W_, 91);
        }
      }
      const g = c.createLinearGradient(0, 0, 0, H_);
      g.addColorStop(0, 'rgba(11,6,32,0.55)'); g.addColorStop(0.5, 'rgba(11,6,32,0.25)'); g.addColorStop(1, 'rgba(11,6,32,0.95)');
      c.fillStyle = g; c.fillRect(0, 0, W_, H_);
      // світлові промені
      const bp = Math.max(0, 1 - ((beat % 1) + 1) % 1 * 2.5);
      const beams = [[0.15, st.color], [0.5, '#a855f7'], [0.85, st.color2]];
      c.save(); c.globalCompositeOperation = 'lighter';
      beams.forEach(([fx_, col], i) => {
        const sway = Math.sin(beat * Math.PI / 2 + i * 2) * 0.12;
        const x0 = W_ * fx_;
        const gr = c.createLinearGradient(x0, 0, x0, L.floor);
        const a = (lowFx ? 0.08 : 0.1 + bp * 0.12);
        gr.addColorStop(0, hexA(col, a * 1.6)); gr.addColorStop(1, hexA(col, 0));
        c.fillStyle = gr;
        c.beginPath(); c.moveTo(x0 - 8, -10); c.lineTo(x0 + 8, -10);
        c.lineTo(L.dx + (sway + 0.18) * W_ * 0.6, L.floor); c.lineTo(L.dx + (sway - 0.18) * W_ * 0.6, L.floor); c.closePath(); c.fill();
      });
      c.restore();
      // підлога
      const fy = L.floor;
      const fg = c.createRadialGradient(L.dx, fy, 10, L.dx, fy, L.dh * 0.9);
      fg.addColorStop(0, hexA(st.color, 0.35 + pulse * 0.25)); fg.addColorStop(1, hexA(st.color, 0));
      c.fillStyle = fg;
      c.beginPath(); c.ellipse(L.dx, fy, L.dh * 0.9, L.dh * 0.16, 0, 0, Math.PI * 2); c.fill();
    }

    function drawLane(now, beat) {
      const x = L.laneX, R = L.R, top = L.top, hit = L.hit;
      const speed = (hit - top) / L.approach;
      // доріжка
      const lg = c.createLinearGradient(0, top, 0, hit + R * 2);
      lg.addColorStop(0, 'rgba(168,85,247,0)'); lg.addColorStop(1, 'rgba(168,85,247,0.28)');
      c.fillStyle = lg;
      c.fillRect(x - R * 1.5, top, R * 3, hit - top + R * 1.6);
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1;
      // лінії бітів
      for (let b = Math.ceil(beat); b < beat + L.approach / spb + 1; b++) {
        const y = hit - (b * spb - now) * speed;
        if (y < top) continue;
        c.globalAlpha = b % 4 === 0 ? 0.5 : 0.18;
        c.beginPath(); c.moveTo(x - R * 1.5, y); c.lineTo(x + R * 1.5, y); c.stroke();
      }
      c.globalAlpha = 1;
      // кільце удару
      const bp = Math.max(0, 1 - ((now / spb) % 1) * 3);
      c.save();
      if (!lowFx) { c.shadowColor = st.color; c.shadowBlur = 16 + pulse * 20; }
      c.strokeStyle = st.color; c.lineWidth = 4 + bp * 2;
      c.beginPath(); c.arc(x, hit, R * 1.12 + bp * 3, 0, Math.PI * 2); c.stroke();
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(x, hit, R * 0.7, 0, Math.PI * 2); c.stroke();

      // ноти (від найпізнішої до найранішої)
      for (let i = chart.notes.length - 1; i >= 0; i--) {
        const n = chart.notes[i];
        if (n.judged && !(n.type === 'hold' && n.holding)) continue;
        if (n.t - now > L.approach + 0.05) continue;
        let y = hit - (n.t - now) * speed;
        if (n.type === 'hold') {
          const yEnd = hit - (n.endT - now) * speed;
          const yHead = n.holding ? hit : y;
          if (yHead < top) continue;
          const tg = c.createLinearGradient(0, Math.max(top, yEnd), 0, yHead);
          tg.addColorStop(0, 'rgba(192,132,252,0.15)'); tg.addColorStop(1, n.holding ? 'rgba(255,216,77,0.85)' : 'rgba(192,132,252,0.75)');
          c.fillStyle = tg;
          const tw = R * 0.9;
          c.beginPath(); c.roundRect(x - tw / 2, Math.max(top, yEnd), tw, yHead - Math.max(top, yEnd), tw / 2); c.fill();
          y = yHead;
        }
        if (y < top - R) continue;
        const fade = Math.min(1, (y - top) / (R * 2) + 0.15);
        c.globalAlpha = fade;
        noteGlyph(n, x, y, R);
        c.globalAlpha = 1;
      }
    }
    function noteGlyph(n, x, y, R) {
      const col = n.type === 'tap' ? '#ffc94d' : n.type === 'swipe' ? '#38e1ff' : '#c084fc';
      c.save();
      if (!lowFx) { c.shadowColor = col; c.shadowBlur = 14; }
      const g = c.createRadialGradient(x - R * 0.3, y - R * 0.3, 2, x, y, R);
      g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, hexA(col, 0.6));
      c.fillStyle = g;
      c.beginPath(); c.arc(x, y, R * 0.82, 0, Math.PI * 2); c.fill();
      c.restore();
      c.strokeStyle = '#fff'; c.lineWidth = 2.5;
      c.beginPath(); c.arc(x, y, R * 0.82, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#1a0b3d'; c.strokeStyle = '#1a0b3d'; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
      if (n.type === 'swipe') {
        c.save(); c.translate(x, y); c.rotate(ARROW[n.dir]);
        c.beginPath(); c.moveTo(-R * 0.38, 0); c.lineTo(R * 0.36, 0); c.stroke();
        c.beginPath(); c.moveTo(R * 0.42, 0); c.lineTo(R * 0.05, -R * 0.32); c.lineTo(R * 0.05, R * 0.32); c.closePath(); c.fill();
        c.restore();
      } else if (n.type === 'hold') {
        c.fillRect(x - R * 0.22, y - R * 0.28, R * 0.16, R * 0.56); c.fillRect(x + R * 0.06, y - R * 0.28, R * 0.16, R * 0.56);
      } else {
        c.beginPath(); c.arc(x, y, R * 0.2, 0, Math.PI * 2); c.fill();
      }
    }

    function drawHud(now, beat) {
      // відлік 5-6-7-8
      if (beat < COUNT_IN && beat >= 0) {
        const k = Math.floor(beat), f = beat - k;
        c.save();
        c.font = `900 ${Math.round(80 + (1 - f) * 30)}px system-ui, sans-serif`;
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.globalAlpha = 1 - f * 0.7;
        c.fillStyle = '#fff';
        if (!lowFx) { c.shadowColor = st.color; c.shadowBlur = 30; }
        c.fillText(String(5 + k), W_ / 2, npcMode ? H_ * 0.4 : (L.land ? H_ * 0.45 : H_ * 0.62));
        c.restore();
      }
      // назва руху / підказка
      if (!npcMode && !cfg.freestyle) {
        const seg = segAt(beat), next = segAt(beat + 2);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        const by = L.land ? L.top - 30 : L.top - 4;
        const bx = L.laneX;
        if (seg && !seg.nohint) {
          c.font = '800 20px system-ui, sans-serif'; c.fillStyle = '#fff';
          c.fillText(seg.move.name, bx, by);
        } else if (seg && seg.nohint) {
          c.font = '700 14px system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.65)';
          c.fillText('Без підказок', bx, by);
        }
        if (next && next !== seg && !next.nohint) {
          c.font = '700 13px system-ui, sans-serif'; c.fillStyle = st.color;
          c.fillText('Далі: ' + next.move.name, bx, by + 20);
        }
      }
      if (npcMode) {
        c.textAlign = 'center';
        c.font = '900 26px system-ui, sans-serif'; c.fillStyle = '#fff';
        c.fillText(cfg.npc.name, W_ / 2, H_ * 0.17);
        c.font = '700 14px system-ui, sans-serif'; c.fillStyle = st.color;
        c.fillText('Хід суперника · ' + cfg.npc.arche, W_ / 2, H_ * 0.17 + 24);
      }
      // комбо
      if (res.combo >= 5) {
        c.save(); c.textAlign = 'center';
        c.font = `900 ${L.land ? 34 : 30}px system-ui, sans-serif`;
        c.fillStyle = 'rgba(255,255,255,0.9)';
        if (!lowFx) { c.shadowColor = '#ffc94d'; c.shadowBlur = 18; }
        const cx = L.land ? L.laneX - L.R * 3.6 : W_ * 0.17;
        const cy = L.land ? L.hit - 20 : L.hit - 30;
        c.fillText(res.combo, cx, cy);
        c.font = '800 11px system-ui, sans-serif'; c.fillStyle = '#ffc94d';
        c.fillText('COMBO', cx, cy + 18);
        c.restore();
      }
      if (!npcMode && !L.land) {
        c.textAlign = 'center'; c.font = '600 12px system-ui, sans-serif'; c.fillStyle = 'rgba(255,255,255,0.45)';
        c.fillText('Тап · свайп · утримання — будь-де на екрані', W_ / 2, L.hit + L.R * 2.4);
      }
    }

    function drawFx(dt) {
      for (let i = fx.length - 1; i >= 0; i--) {
        const f = fx[i];
        f.life -= dt * (f.kind === 'txt' ? 1.6 : 2.2);
        if (f.life <= 0) { fx.splice(i, 1); continue; }
        if (f.kind === 'p') {
          f.x += f.vx; f.y += f.vy; f.vy += 0.15;
          c.globalAlpha = f.life; c.fillStyle = f.color;
          c.beginPath(); c.arc(f.x, f.y, f.r, 0, Math.PI * 2); c.fill();
        } else {
          c.globalAlpha = Math.min(1, f.life * 2);
          c.save(); c.textAlign = 'center';
          const sc = 1 + (1 - f.life) * 0.15;
          c.translate(f.x, f.y - (1 - f.life) * 20); c.scale(sc, sc);
          c.font = '900 26px system-ui, sans-serif'; c.fillStyle = f.color;
          if (!lowFx) { c.shadowColor = f.color; c.shadowBlur = 16; }
          c.fillText(f.text, 0, 0);
          if (f.early) { c.font = '700 12px system-ui, sans-serif'; c.shadowBlur = 0; c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillText(f.early, 0, 18); }
          c.restore();
        }
      }
      c.globalAlpha = 1;
    }

    let last = performance.now();
    function frame(ts) {
      if (done) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
      if (paused) return;
      const now = A.songTime();
      const beat = now / spb;
      // автопромахи та завершення утримань
      if (!npcMode) {
        for (const n of chart.notes) {
          if (n.judged) continue;
          if (n.type === 'hold' && n.holding) {
            if (now - latency >= n.endT) { n.holding = false; judge(n, n.headGrade || 'good', n.headDt); }
            continue;
          }
          if (now - latency - n.t > W.ok + (n.claimed ? 0.12 : 0)) judge(n, 'miss');
          if (n.t - now > 2) break;
        }
      }
      pulse = Math.max(0, pulse - dt * 3);
      stumble = Math.max(0, stumble - dt * 2.5);
      shake = Math.max(0, shake - dt * 30);

      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shake) c.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawStage(beat);
      // танцівник
      const mv = curMove(beat);
      const seg = npcMode || cfg.freestyle ? null : segAt(beat);
      let pose;
      if (beat >= chart.endBeat - 0.01) pose = resolvePose(npcMode || res.sumVal / Math.max(1, res.notes) > 0.6 ? 'win' : 'N');
      else {
        const mb = seg ? beat - seg.start : (cfg.freestyle ? beat - lastSwitchBeat : beat - COUNT_IN);
        pose = poseAt(mv, mv ? mb : beat);
      }
      if (stumble > 0) pose = lerpPose(pose, resolvePose('sad'), stumble * 0.6);
      const look = npcMode ? cfg.npc.look : cfg.look;
      const mood = stumble > 0.2 ? 'sad' : (npcMode || res.combo >= 8 || beat >= chart.endBeat) ? 'happy' : 'neutral';
      drawDancer(c, L.dx, L.floor, L.dh, pose, look, { pulse, lowFx, mood, beat });
      if (!npcMode) drawLane(now, beat);
      drawHud(now, beat);
      drawFx(dt);
      // прогрес
      $('.js-prog').style.width = Math.max(0, Math.min(100, beat / chart.endBeat * 100)) + '%';
      if (npcMode) {
        const hype = Math.min(99, Math.round((beat - COUNT_IN) / cfg.npc.beats * cfg.npc.score));
        $('.js-score').textContent = Math.max(0, hype);
      }
      if (beat > chart.endBeat + 1.5) finish();
    }
    raf = requestAnimationFrame(frame);
  });
}

// Калібрування затримки: гравець тапає під клік 8 разів
export function calibrate(onDone) {
  const root = document.createElement('div');
  root.className = 'session calib';
  root.innerHTML = `<div class="panel">
      <h2>Калібрування звуку</h2>
      <p>Тапай по кнопці точно в момент кліку. Потрібно 12 тапів.</p>
      <button class="calib-pad js-pad"><span class="js-n">0 / 12</span></button>
      <p class="muted js-out">Поточна затримка: ${S.settings.latency} мс</p>
      <button class="btn ghost js-close">Готово</button>
    </div>`;
  document.body.appendChild(root);
  const bpm = 100, spb = 60 / bpm;
  A.play('hiphop', { bpm, clickOnly: true, click: true });
  const offs = [];
  const pad = root.querySelector('.js-pad');
  pad.addEventListener('pointerdown', (e) => {
    const t = A.songTime(e.timeStamp);
    const b = t / spb;
    const off = (b - Math.round(b)) * spb * 1000;
    if (b < 2) return;
    offs.push(off);
    pad.classList.remove('hit'); void pad.offsetWidth; pad.classList.add('hit');
    root.querySelector('.js-n').textContent = `${offs.length} / 12`;
    if (offs.length >= 12) {
      const s = offs.slice(2).sort((a, b) => a - b);
      const med = Math.round(s[Math.floor(s.length / 2)]);
      S.settings.latency = Math.max(-150, Math.min(250, med));
      root.querySelector('.js-out').textContent = `Затримку встановлено: ${S.settings.latency} мс`;
      offs.length = 0;
    }
  });
  root.querySelector('.js-close').onclick = () => { A.stop(); root.remove(); onDone && onDone(); };
}
