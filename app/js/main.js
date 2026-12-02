// Dance Life — інтерфейс і ігровий цикл
import * as D from './data.js';
import { S, save, resetAll, addStyle, startGame, mastery, knownMoves, updateMastery, grant, bumpStat,
  lessonInfo, isUnlocked, checkUnlocks, storyStep, xpForLevel, styleXpForLevel, titleFor, defaultCombo, ACHIEVEMENTS } from './state.js';
import * as A from './audio.js';
import { runSession, calibrate } from './rhythm.js';
import { mountPreview, drawPrintSwatch } from './dancer.js';

const { STYLES, STYLE_ORDER, MOVES, MOVE_BY_ID, LESSONS, NPCS, LOCATIONS, SHOP, SHOP_CATS, SKINS, HAIR_STYLES, HAIR_COLORS, BODIES, MASTERY, CRITERIA, CRIT_TIPS, STORY } = D;
const app = document.getElementById('app');
let tab = 'map';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

// Перший дотик — вмикаємо аудіо (вимога мобільних браузерів)
window.addEventListener('pointerdown', () => A.init(), { once: true, capture: true });
document.addEventListener('click', (e) => { if (e.target.closest('button')) A.sfx('ui'); }, true);

// ---------- Іконки ----------
const ICON = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Zm0 2.2 6 2v11.6l-6-2V6.2Z"/>',
  train: '<path d="M12 3a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Zm-6 6h12l-1 2h-3.2l1.7 9h-2.3L12 15l-1.2 5H8.5l1.7-9H7z"/>',
  battle: '<path d="m4 3 7 7-2 2-2-2-2 2 2 2-1.5 1.5L3 13l-1 1V9l1-1 2 2 2-2-5-5h2Zm16 0h2v2l-5 5 2 2 2-2 1 1v5l-1-1-2.5 2.5L15 15l2-2-2-2-2 2-2-2 7-7Z"/>',
  style: '<path d="M8 3 3 6l2 5 2-1v11h10V10l2 1 2-5-5-3c0 2-1.5 3-4 3S8 5 8 3Z"/>',
  profile: '<path d="M12 3a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm-8 18c0-4 3.6-7 8-7s8 3 8 7H4Z"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" stroke="#7a4a00" stroke-width="1.6" fill="none"/>',
  rep: '<path d="m12 2 2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7L12 2Z"/>',
  lock: '<path d="M7 10V8a5 5 0 0 1 10 0v2h1v11H6V10h1Zm2 0h6V8a3 3 0 0 0-6 0v2Z"/>',
};
const ico = (k, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" fill="currentColor">${ICON[k]}</svg>`;
const TYPE_ICON = { tap: '●', swipe: '➜', hold: '▮▮' };

// ---------- Модалки й тости ----------
function modal(html, { onMount, cls = '', dismiss = true } = {}) {
  const el = document.createElement('div');
  el.className = 'modal ' + cls;
  el.innerHTML = `<div class="sheet">${dismiss ? '<button class="sheet-x" aria-label="Закрити">✕</button>' : ''}${html}</div>`;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('in'));
  const close = () => { el.classList.remove('in'); setTimeout(() => el.remove(), 220); };
  if (dismiss) {
    el.addEventListener('click', (e) => { if (e.target === el) close(); });
    $('.sheet-x', el).onclick = close;
  }
  onMount && onMount(el, close);
  return { el, close };
}
function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.innerHTML = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('in'), 10);
  setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, 2800);
}
const waitClose = (m) => new Promise((r) => { const obs = new MutationObserver(() => { if (!m.el.isConnected) { obs.disconnect(); r(); } }); obs.observe(document.body, { childList: true }); });

// ---------- Онбординг ----------
function onboarding() {
  let step = 0, nick = '', style = 'hiphop';
  const look = { body: 'm', hair: 'fade', hairColor: HAIR_COLORS[0], skin: SKINS[2] };
  const lookNow = () => ({ ...S.look, ...look });
  const draw = () => {
    if (step === 0) {
      app.innerHTML = `<div class="onb splash">
        <div class="onb-bg"></div>
        <div class="logo"><span>DANCE</span><b>LIFE</b></div>
        <p class="tagline">Від маленької студії — до світової сцени</p>
        <button class="btn primary big js-go">Почати шлях</button>
        <p class="muted small">Гра для танцівників · Hip-Hop · Dancehall · Popping · Waacking · Jazz-Funk · Contemporary</p>
      </div>`;
      $('.js-go').onclick = () => { step = 1; draw(); };
    } else if (step === 1) {
      app.innerHTML = `<div class="onb">
        <div class="onb-bg dim"></div>
        <h1 class="h-neon">Створи танцівника</h1>
        <canvas class="preview xl js-pv"></canvas>
        <label class="field"><span>Нікнейм</span><input class="js-nick" maxlength="16" placeholder="Напр. B-Flow" value="${esc(nick)}"></label>
        ${lookEditorHtml(look)}
        <button class="btn primary big js-next" ${nick.trim() ? '' : 'disabled'}>Далі</button>
      </div>`;
      mountPreview($('.js-pv'), () => ({ move: null, look: lookNow(), bpm: 92 }));
      const inp = $('.js-nick');
      inp.oninput = () => { nick = inp.value; $('.js-next').disabled = !nick.trim(); };
      bindLookEditor(app, look, () => { const v = inp.value; draw(); const i2 = $('.js-nick'); i2.value = v; });
      $('.js-next').onclick = () => { step = 2; draw(); };
    } else if (step === 2) {
      app.innerHTML = `<div class="onb">
        <div class="onb-bg dim"></div>
        <h1 class="h-neon">Обери основний стиль</h1>
        <p class="muted center">Він визначає твого тренера та програму. Інші стилі можна додати будь-коли.</p>
        <div class="style-grid">${STYLE_ORDER.map(id => { const s = STYLES[id]; return `
          <button class="style-card ${id === style ? 'on' : ''}" data-id="${id}" style="--a:${s.color};--b:${s.color2}">
            <canvas class="mini js-mini" data-id="${id}"></canvas>
            <b>${s.name}</b><small>${s.tag}</small>
          </button>`; }).join('')}</div>
        <button class="btn primary big js-next">Обрати ${STYLES[style].name}</button>
      </div>`;
      $$('.js-mini').forEach(cv => { const id = cv.dataset.id; mountPreview(cv, () => ({ move: D.movesOf(id)[0], look: lookNow(), bpm: STYLES[id].bpm, lowFx: true })); });
      $$('.style-card').forEach(b => b.onclick = () => { style = b.dataset.id; $$('.style-card').forEach(x => x.classList.toggle('on', x === b)); $('.js-next').textContent = 'Обрати ' + STYLES[style].name; });
      $('.js-next').onclick = () => { step = 3; draw(); };
    } else {
      app.innerHTML = `<div class="onb">
        <div class="onb-bg"></div>
        <div class="coach-intro">
          <div class="coach-ava">Р</div>
          <div class="bubble"><b>Тренер Рекс</b><p>Привіт, ${esc(nick)}! Бачив афішу джему? Кожна легенда колись прийшла в маленьку студію, як ти зараз. ${STYLES[style].name} — гарний вибір. Тут ти навчишся рухів, складеш свої комбінації й вийдеш на батли. Готовий?</p></div>
        </div>
        <button class="btn primary big js-go">Вперед до студії!</button>
      </div>`;
      $('.js-go').onclick = () => { startGame(nick.trim(), style, look); A.sfx('unlock'); tab = 'map'; render(); };
    }
  };
  draw();
}

// ---------- Редактор зовнішності (онбординг + вкладка «Стиль») ----------
function lookEditorHtml(lk) {
  return `<div class="look-ed">
    <div class="field"><span>Тип персонажа</span><div class="seg wide">${Object.entries(BODIES).map(([k, n]) => `<button class="${lk.body === k ? 'on' : ''}" data-body="${k}">${n}</button>`).join('')}</div></div>
    <div class="field"><span>Тон шкіри</span><div class="swatches">${SKINS.map(c => `<button class="sw ${c === lk.skin ? 'on' : ''}" style="--c:${c}" data-skin="${c}"></button>`).join('')}</div></div>
    <div class="field"><span>Зачіска</span><div class="chips-row wrap">${Object.entries(HAIR_STYLES).map(([k, n]) => `<button class="chip ${lk.hair === k ? 'on' : ''}" data-hair="${k}">${n}</button>`).join('')}</div></div>
    <div class="field"><span>Колір волосся</span><div class="swatches">${HAIR_COLORS.map(c => `<button class="sw sm ${c === lk.hairColor ? 'on' : ''}" style="--c:${c}" data-hc="${c}"></button>`).join('')}</div></div>
  </div>`;
}
function bindLookEditor(root, lk, redraw) {
  $$('[data-body]', root).forEach(b => b.onclick = () => {
    lk.body = b.dataset.body;
    if (lk.body === 'f' && (lk.hair === 'fade' || lk.hair === 'buzz')) lk.hair = 'long';
    redraw();
  });
  $$('[data-skin]', root).forEach(b => b.onclick = () => { lk.skin = b.dataset.skin; redraw(); });
  $$('[data-hair]', root).forEach(b => b.onclick = () => { lk.hair = b.dataset.hair; redraw(); });
  $$('[data-hc]', root).forEach(b => b.onclick = () => { lk.hairColor = b.dataset.hc; redraw(); });
}

// ---------- Оболонка ----------
function render() {
  if (!S.created) return onboarding();
  const lvlPct = Math.round(S.xp / xpForLevel(S.level) * 100);
  app.innerHTML = `<div class="shell">
    <header class="hud">
      <button class="hud-ava js-prof" style="--c:${STYLES[S.activeStyle].color}">${esc(S.nickname[0] || '?').toUpperCase()}</button>
      <div class="hud-lvl"><b>${esc(S.nickname)}</b><small>Lv ${S.level} · ${titleFor(S.level)}</small><i class="bar"><em style="width:${lvlPct}%"></em></i></div>
      <div class="pill gold">${ico('coin')}<b>${S.coins}</b></div>
      <div class="pill violet">${ico('rep')}<b>${S.rep}</b></div>
    </header>
    <main class="screen js-screen"></main>
    <nav class="tabbar">${[['map', 'Карта'], ['train', 'Тренування'], ['battle', 'Батли'], ['style', 'Стиль'], ['profile', 'Профіль']].map(([k, n]) =>
      `<button class="${tab === k ? 'on' : ''}" data-tab="${k}">${ico(k)}<span>${n}</span></button>`).join('')}</nav>
  </div>`;
  $$('.tabbar button').forEach(b => b.onclick = () => { tab = b.dataset.tab; render(); });
  $('.js-prof').onclick = () => { tab = 'profile'; render(); };
  const scr = $('.js-screen');
  scr.className = 'screen js-screen scr-' + tab;
  ({ map: screenMap, train: screenTrain, battle: screenBattles, style: screenStyle, profile: screenProfile })[tab](scr);
  if (S.flags.storyNew && tab === 'map') { S.flags.storyNew = false; save(); setTimeout(coachPopup, 400); }
}

function coachPopup() {
  const st = storyStep();
  modal(`<div class="coach-intro in-modal"><div class="coach-ava">Р</div>
    <div class="bubble"><b>Тренер Рекс</b><p>${st.coach}</p></div></div>
    <div class="goal"><small>НОВА ЦІЛЬ</small><b>${st.text}</b></div>
    <button class="btn primary js-ok">Зрозумів</button>`, { onMount: (el, close) => { $('.js-ok', el).onclick = close; } });
}

// ---------- КАРТА ----------
function screenMap(scr) {
  const st = storyStep();
  const goalLoc = { 0: 'home', 1: 'home', 2: 'home', 3: 'yard', 4: 'yard', 5: 'under' }[S.story];
  scr.innerHTML = `
    <div class="map-wrap"><div class="map-img">
      ${LOCATIONS.map(l => {
        const un = isUnlocked(l);
        return `<button class="pin ${un ? '' : 'locked'} ${l.id === goalLoc ? 'goal' : ''} ${l.unlock?.soon ? 'soon' : ''}" style="left:${l.x * 100}%;top:${l.y * 100}%" data-id="${l.id}">
          <i class="pin-dot">${un ? '' : ico('lock')}</i>
          <span class="pin-lbl"><b>${l.name}</b><small>${un ? l.sub : l.unlock.text}</small></span>
        </button>`; }).join('')}
    </div></div>
    <button class="goal-card js-goal"><span class="coach-ava sm">Р</span><span><small>ЦІЛЬ</small><b>${st.text}</b></span></button>
    ${installBanner()}`;
  $$('.pin', scr).forEach(b => b.onclick = () => openLocation(LOCATIONS.find(l => l.id === b.dataset.id)));
  $('.js-goal', scr).onclick = coachPopup;
  bindInstall(scr);
  // прокручуємо карту до поточної цілі
  const w = $('.map-wrap', scr), g = $('.pin.goal', scr) || $('.pin', scr);
  requestAnimationFrame(() => {
    w.scrollLeft = (w.scrollWidth - w.clientWidth) / 2;
    if (g) w.scrollTop = g.offsetTop - w.clientHeight * 0.55;
  });
}

function openLocation(loc) {
  const un = isUnlocked(loc);
  let acts = '';
  if (!un) {
    const u = loc.unlock;
    acts = `<div class="locked-box">${ico('lock')}<div><b>Закрито</b><p>${u.text}</p>
      ${u.rep ? `<i class="bar"><em style="width:${Math.min(100, S.rep / u.rep * 100)}%"></em></i><small>REP ${S.rep} / ${u.rep}</small>` : ''}</div></div>`;
  } else {
    acts = loc.acts.map(a => {
      if (a === 'lessons') return `<button class="act js-act" data-a="lessons"><span class="act-ic">📚</span><span><b>Уроки в студії</b><small>Тренер ${STYLES[S.activeStyle].coach} · ${STYLES[S.activeStyle].name}</small></span><em>›</em></button>`;
      if (a === 'jam') return `<button class="act js-act" data-a="jam"><span class="act-ic">🎤</span><span><b>${S.flags.jamDone ? 'Відкритий джем' : 'Перший джем'}</b><small>Фрістайл у колі · суперник NOVA</small></span><em>›</em></button>`;
      if (a === 'tournament') return `<button class="act js-act hot" data-a="tournament"><span class="act-ic">🏆</span><span><b>Турнір Underground</b><small>Сітка на 4 учасники · фінал з KING ZERO</small></span><em>›</em></button>`;
      const npc = NPCS[a.split(':')[1]];
      const beat = S.flags['beat' + npc.id[0].toUpperCase() + npc.id.slice(1)];
      return `<button class="act js-act" data-a="${a}"><span class="act-ic">⚔️</span><span><b>Батл з ${npc.name}${beat ? ' ✓' : ''}</b><small>${npc.arche} · ${stars(npc.skill)}</small></span><em>›</em></button>`;
    }).join('');
  }
  modal(`<div class="loc-head"><small>${loc.sub}</small><h2>${loc.name}</h2><p>${loc.desc}</p></div>${acts}`, {
    onMount: (el, close) => $$('.js-act', el).forEach(b => b.onclick = () => {
      close();
      const a = b.dataset.a;
      if (a === 'lessons') { tab = 'train'; render(); }
      else if (a === 'jam') startBattle(NPCS.nova, { jam: true });
      else if (a === 'tournament') startTournament();
      else startBattle(NPCS[a.split(':')[1]]);
    }),
  });
}
const stars = (skill) => '★'.repeat(Math.max(1, Math.round((skill - 0.45) * 12))) ;

// ---------- ТРЕНУВАННЯ ----------
function screenTrain(scr) {
  const style = S.activeStyle, s = STYLES[style], sp = S.styles[style];
  const lessons = LESSONS[style];
  const owned = Object.keys(S.styles);
  scr.innerHTML = `
    <div class="chips-row">${owned.map(id => `<button class="chip ${id === style ? 'on' : ''}" style="--c:${STYLES[id].color}" data-s="${id}">${STYLES[id].name}${id === S.primary ? ' ★' : ''}</button>`).join('')}
      ${owned.length < 6 ? '<button class="chip add js-add">+ Додати стиль</button>' : ''}</div>
    <div class="coach-card" style="--a:${s.color};--b:${s.color2}">
      <canvas class="preview js-pv"></canvas>
      <div><small>ТРЕНЕР</small><b>${s.coach}</b><span>${s.name} · рівень стилю ${sp.level}</span>
        <i class="bar"><em style="width:${Math.round(sp.xp / styleXpForLevel(sp.level) * 100)}%"></em></i>
        <div class="row-btns"><button class="btn sm js-mb">MoveBook</button><button class="btn sm js-combo">Комбінації</button><button class="btn sm js-fs">Фрістайл</button></div>
      </div>
    </div>
    <h3 class="sec">Програма навчання</h3>
    <div class="lessons">${lessons.map((l, i) => {
      const info = lessonInfo(l.id), prevDone = i === 0 || lessonInfo(lessons[i - 1].id);
      const mvNames = [...new Set(l.segments.map(sg => MOVE_BY_ID[sg.move].name))].join(' · ');
      return `<button class="lesson ${prevDone ? '' : 'locked'} ${info ? 'done' : ''}" data-id="${l.id}" ${prevDone ? '' : 'disabled'}>
        <span class="l-num">${i + 1}</span>
        <span class="l-body"><small>${l.stage}</small><b>${l.title}</b><em>${mvNames}</em></span>
        <span class="l-side">${info ? `<i class="stars">${'★'.repeat(info.stars)}${'☆'.repeat(3 - info.stars)}</i>` : prevDone ? `<i class="rw">+${l.reward.xp} XP</i>` : ico('lock')}</span>
      </button>`; }).join('')}
    </div>`;
  mountPreview($('.js-pv', scr), () => ({ move: D.movesOf(style)[0], look: S.look, bpm: s.bpm, lowFx: S.settings.reduceFx }));
  $$('.chip[data-s]', scr).forEach(b => b.onclick = () => { S.activeStyle = b.dataset.s; save(); render(); });
  const add = $('.js-add', scr); if (add) add.onclick = addStyleSheet;
  $$('.lesson', scr).forEach(b => b.onclick = () => playLesson(D.LESSON_BY_ID[b.dataset.id]));
  $('.js-mb', scr).onclick = moveBook;
  $('.js-combo', scr).onclick = comboList;
  $('.js-fs', scr).onclick = practiceFreestyle;
}

function addStyleSheet() {
  const rest = STYLE_ORDER.filter(id => !S.styles[id]);
  modal(`<h2>Додати стиль</h2><p class="muted">Прогрес кожного стилю зберігається окремо. Основний стиль не зміниться.</p>
    <div class="style-grid">${rest.map(id => { const s = STYLES[id]; return `<button class="style-card" data-id="${id}" style="--a:${s.color};--b:${s.color2}"><b>${s.name}</b><small>${s.tag}</small><small>Тренер ${s.coach}</small></button>`; }).join('')}</div>`, {
    onMount: (el, close) => $$('.style-card', el).forEach(b => b.onclick = () => {
      addStyle(b.dataset.id); S.activeStyle = b.dataset.id; save(); close(); render();
      toast(`Стиль <b>${STYLES[b.dataset.id].name}</b> додано!`, 'ok');
    }),
  });
}

function patternHtml(m) {
  return `<span class="pattern">${m.notes.map(([b, t, x]) => `<i class="pt ${t}" title="${t}">${t === 'swipe' ? { l: '←', r: '→', u: '↑', d: '↓' }[x] : TYPE_ICON[t]}</i>`).join('')}</span>`;
}

function demoMoves(ids, title) {
  return new Promise((resolve) => {
    let i = 0;
    const m = modal('', { cls: 'demo', dismiss: false, onMount: (el, close) => {
      const draw = () => {
        const mv = MOVE_BY_ID[ids[i]];
        $('.sheet', el).innerHTML = `<small class="kicker">${title} · новий рух ${i + 1}/${ids.length}</small>
          <h2>${mv.name}</h2>
          <canvas class="preview tall js-pv"></canvas>
          <p>${mv.desc}</p>
          <div class="kv"><span>Складність</span><b>${'●'.repeat(mv.diff)}${'○'.repeat(5 - mv.diff)}</b></div>
          <div class="kv"><span>Рахунків у циклі</span><b>${mv.beats}</b></div>
          <div class="kv"><span>Ввід</span>${patternHtml(mv)}</div>
          <button class="btn primary big js-next">${i < ids.length - 1 ? 'Наступний рух' : 'Танцювати!'}</button>`;
        mountPreview($('.js-pv', el), () => ({ move: mv, look: S.look, bpm: A.bpmOf(mv.style), lowFx: S.settings.reduceFx }));
        $('.js-next', el).onclick = () => { if (++i < ids.length) draw(); else { close(); resolve(); } };
      };
      draw();
    } });
  });
}

async function playLesson(lesson) {
  if (lesson.teach.length) await demoMoves(lesson.teach, lesson.title);
  for (const id of lesson.teach) if (mastery(id).status < 1) { S.mastery[id] = { ...mastery(id), status: 1 }; }
  save();
  const res = await runSession({ style: lesson.style, title: lesson.title, subtitle: STYLES[lesson.style].name + ' · урок', segments: lesson.segments, look: S.look });
  if (res.quit) return render();
  const acc = res.accuracy;
  const starsN = acc >= 0.85 ? 3 : acc >= 0.7 ? 2 : acc >= 0.5 ? 1 : 0;
  const prev = lessonInfo(lesson.id);
  const ups = applyMastery(res);
  let rep = { xp: 0, coins: 0 };
  if (starsN > 0) {
    const f = prev ? 0.4 : 1;
    S.styles[lesson.style].lessons[lesson.id] = { stars: Math.max(starsN, prev?.stars || 0), best: Math.max(acc, prev?.best || 0) };
    rep = grant({ xp: Math.round(lesson.reward.xp * f), coins: Math.round(lesson.reward.coins * f), styleXp: Math.round(lesson.reward.xp * 0.8 * f), style: lesson.style });
  } else rep = grant({ xp: 20, styleXp: 15, style: lesson.style });
  bumpStat('technique', acc * 1.2); bumpStat('musicality', res.accentAcc * 0.9);
  recordSession(res);
  showResults(res, { title: lesson.title, stars: starsN, rep, ups, pass: starsN > 0,
    retry: () => playLesson(lesson), failText: 'Потрібно щонайменше 50% точності. Спробуй ще раз — ти зможеш!' });
}

function applyMastery(res) {
  const ups = [];
  for (const [id, pm] of Object.entries(res.perMove)) if (pm.n >= 2 && updateMastery(id, pm.sum / pm.n)) ups.push(id);
  return ups;
}
function recordSession(res) {
  S.record.sessions++; S.record.perfects += res.perfect; S.record.bestCombo = Math.max(S.record.bestCombo, res.maxCombo);
  checkUnlocks(); save();
}
const gradeOf = (acc) => acc >= 0.95 ? 'S' : acc >= 0.85 ? 'A' : acc >= 0.7 ? 'B' : acc >= 0.5 ? 'C' : 'D';

function showResults(res, o) {
  const locBefore = o.locBefore;
  const g = gradeOf(res.accuracy);
  modal(`<div class="res">
    <small class="kicker">${o.title}</small>
    <div class="grade g-${g}">${g}</div>
    ${o.stars !== undefined ? `<div class="stars big">${'★'.repeat(o.stars)}${'☆'.repeat(3 - o.stars)}</div>` : ''}
    ${!o.pass && o.failText ? `<p class="warn">${o.failText}</p>` : ''}
    <div class="res-grid">
      <div><b class="c-p">${res.perfect}</b><small>PERFECT</small></div>
      <div><b class="c-g">${res.great}</b><small>GREAT</small></div>
      <div><b class="c-o">${res.good}</b><small>GOOD</small></div>
      <div><b class="c-m">${res.miss}</b><small>MISS</small></div>
    </div>
    <div class="kv"><span>Точність</span><b>${Math.round(res.accuracy * 100)}%</b></div>
    <div class="kv"><span>Макс. комбо</span><b>${res.maxCombo}</b></div>
    <div class="kv"><span>Очки</span><b>${res.score}</b></div>
    ${rewardsHtml(o.rep)}
    ${(o.ups || []).map(id => `<div class="up">⬆ ${MOVE_BY_ID[id].name}: <b>${MASTERY[mastery(id).status]}</b></div>`).join('')}
    <div class="row-btns"><button class="btn js-retry">Ще раз</button><button class="btn primary js-ok">Далі</button></div>
  </div>`, { dismiss: false, onMount: (el, close) => {
    if (o.pass !== false) A.sfx('win');
    $('.js-ok', el).onclick = () => { close(); render(); afterProgress(locBefore); };
    $('.js-retry', el).onclick = () => { close(); o.retry(); };
  } });
}
function rewardsHtml(r) {
  if (!r) return '';
  return `<div class="rewards">
    ${r.xp ? `<span class="rw-xp">+${r.xp} XP</span>` : ''}${r.coins ? `<span class="rw-c">${ico('coin')} +${r.coins}</span>` : ''}${r.rep ? `<span class="rw-r">${ico('rep')} +${r.rep} REP</span>` : ''}
  </div>${r.levelUp ? `<div class="lvlup">РІВЕНЬ ${r.levelUp}! · ${titleFor(r.levelUp)}</div>` : ''}${r.styleUp ? `<div class="lvlup alt">Рівень стилю ${r.styleUp}</div>` : ''}`;
}
function unlockedIds() { return LOCATIONS.filter(isUnlocked).map(l => l.id); }
function afterProgress(before) {
  if (!before) return;
  const now = unlockedIds().filter(id => !before.includes(id));
  for (const id of now) {
    const l = LOCATIONS.find(x => x.id === id);
    A.sfx('unlock');
    toast(`🔓 Відкрито нову локацію: <b>${l.name}</b>`, 'ok');
    tab = 'map'; render();
  }
}

// ---------- MoveBook ----------
function moveBook() {
  const style = S.activeStyle;
  let filter = 'all';
  modal(`<h2>MoveBook · ${STYLES[style].name}</h2>
    <div class="chips-row small"><button class="chip on" data-f="all">Усі</button><button class="chip" data-f="known">Вивчені</button><button class="chip" data-f="new">Нові</button></div>
    <div class="mb-list js-list"></div>`, { cls: 'tall', onMount: (el) => {
    const draw = () => {
      const list = D.movesOf(style).filter(m => filter === 'all' || (filter === 'known' ? mastery(m.id).status >= 1 : mastery(m.id).status === 0));
      $('.js-list', el).innerHTML = list.map(m => { const ms = mastery(m.id); return `
        <button class="mb-item" data-id="${m.id}"><span><b>${m.name}</b><small>${'●'.repeat(m.diff)}${'○'.repeat(5 - m.diff)} · ${m.beats} рах.</small></span>
        <span class="ms ms-${ms.status}">${MASTERY[ms.status]}</span></button>`; }).join('') || '<p class="muted">Поки порожньо.</p>';
      $$('.mb-item', el).forEach(b => b.onclick = () => moveCard(MOVE_BY_ID[b.dataset.id]));
    };
    $$('.chip', el).forEach(b => b.onclick = () => { filter = b.dataset.f; $$('.chip', el).forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  } });
}
function moveCard(mv) {
  const ms = mastery(mv.id);
  modal(`<small class="kicker">${STYLES[mv.style].name}</small><h2>${mv.name}</h2>
    <canvas class="preview tall js-pv"></canvas>
    <p>${mv.desc}</p>
    <div class="kv"><span>Освоєння</span><b class="ms ms-${ms.status}">${MASTERY[ms.status]}</b></div>
    <div class="mastery-bar">${MASTERY.map((_, i) => `<i class="${i <= ms.status ? 'on' : ''}"></i>`).join('')}</div>
    <div class="kv"><span>Найкраща точність</span><b>${ms.best ? Math.round(ms.best * 100) + '%' : '—'}</b></div>
    <div class="kv"><span>Повторень</span><b>${ms.count}</b></div>
    <div class="kv"><span>Ввід</span>${patternHtml(mv)}</div>
    <button class="btn primary big js-go">Практика (16 рахунків)</button>`, { onMount: (el, close) => {
    mountPreview($('.js-pv', el), () => ({ move: mv, look: S.look, bpm: A.bpmOf(mv.style), lowFx: S.settings.reduceFx }));
    $('.js-go', el).onclick = async () => {
      close(); $$('.modal').forEach(m => m.remove());
      if (ms.status < 1) S.mastery[mv.id] = { ...ms, status: 1 };
      const res = await runSession({ style: mv.style, title: mv.name, subtitle: 'Практика', segments: [{ move: mv.id, beats: 16 }], look: S.look });
      if (res.quit) return render();
      const ups = applyMastery(res);
      const rep = grant({ xp: Math.round(30 * res.accuracy), styleXp: Math.round(25 * res.accuracy), style: mv.style });
      bumpStat('technique', res.accuracy * 0.6);
      recordSession(res);
      showResults(res, { title: mv.name + ' · практика', rep, ups, pass: true, retry: () => moveCard(mv) });
    };
  } });
}

// ---------- Комбінації ----------
function comboList() {
  const style = S.activeStyle;
  modal(`<h2>Комбінації · ${STYLES[style].name}</h2>
    <p class="muted">Складай власні зв'язки з вивчених рухів. Обрана комбінація використовується в першому раунді батлу.</p>
    <div class="js-list"></div>
    <button class="btn primary js-new">+ Нова комбінація</button>`, { cls: 'tall', onMount: (el, close) => {
    const draw = () => {
      const list = S.combos.filter(c => c.style === style);
      $('.js-list', el).innerHTML = list.map(c => `<div class="combo-item ${S.flags['combo_' + style] === c.id ? 'sel' : ''}">
        <div><b>${esc(c.name)}</b><small>${c.moves.map(m => MOVE_BY_ID[m.id].name).join(' → ')}</small></div>
        <div class="row-btns"><button class="btn sm js-sel" data-id="${c.id}">${S.flags['combo_' + style] === c.id ? '✓ Для батлу' : 'Для батлу'}</button><button class="btn sm ghost js-ed" data-id="${c.id}">✎</button></div>
      </div>`).join('') || '<p class="muted">Ще немає збережених комбінацій.</p>';
      $$('.js-sel', el).forEach(b => b.onclick = () => { S.flags['combo_' + style] = b.dataset.id; save(); draw(); });
      $$('.js-ed', el).forEach(b => b.onclick = () => { close(); comboEditor(S.combos.find(c => c.id === b.dataset.id)); });
    };
    draw();
    $('.js-new', el).onclick = () => { close(); comboEditor(null); };
  } });
}
function comboEditor(existing) {
  const style = S.activeStyle;
  const known = knownMoves(style);
  let name = existing?.name || 'Моя комбінація', seq = existing ? existing.moves.map(m => ({ ...m })) : [];
  const lvl = S.styles[style].level;
  modal('', { cls: 'tall', onMount: (el, close) => {
    const draw = () => {
      const warns = [];
      seq.forEach((m, i) => {
        const mv = MOVE_BY_ID[m.id];
        if (mv.diff > lvl + 1) warns.push(`${mv.name}: складний для рівня стилю ${lvl}`);
        if (i && seq[i - 1].id === m.id) warns.push(`${mv.name} двічі поспіль — це знизить Variety`);
      });
      const total = seq.reduce((a, m) => a + m.beats, 0);
      $('.sheet', el).innerHTML = `<button class="sheet-x">✕</button><h2>Редактор комбінації</h2>
        <label class="field"><span>Назва</span><input class="js-name" maxlength="24" value="${esc(name)}"></label>
        <small class="kicker">ДОСТУПНІ РУХИ (вивчені)</small>
        <div class="chips-row wrap">${known.map(m => `<button class="chip js-add" data-id="${m.id}">+ ${m.name}</button>`).join('') || '<p class="muted">Спершу вивчи рухи в уроках.</p>'}</div>
        <small class="kicker">ПОСЛІДОВНІСТЬ · ${total} рахунків</small>
        <div class="seq">${seq.map((m, i) => `<div class="seq-item"><span class="n">${i + 1}</span><b>${MOVE_BY_ID[m.id].name}</b>
          <button class="btn xs js-beats" data-i="${i}">${m.beats} рах.</button>
          <button class="btn xs ghost js-up" data-i="${i}">↑</button><button class="btn xs ghost js-dn" data-i="${i}">↓</button><button class="btn xs ghost js-del" data-i="${i}">✕</button></div>`).join('') || '<p class="muted">Додай рухи зверху (до 8).</p>'}</div>
        ${warns.map(w => `<p class="warn">⚠ ${w}</p>`).join('')}
        <div class="row-btns"><button class="btn js-test" ${seq.length ? '' : 'disabled'}>▶ Тест</button><button class="btn primary js-save" ${seq.length ? '' : 'disabled'}>Зберегти</button></div>`;
      $('.sheet-x', el).onclick = close;
      $('.js-name', el).oninput = (e) => { name = e.target.value; };
      $$('.js-add', el).forEach(b => b.onclick = () => { if (seq.length < 8) { seq.push({ id: b.dataset.id, beats: 4 }); draw(); } });
      $$('.js-beats', el).forEach(b => b.onclick = () => { const m = seq[+b.dataset.i]; m.beats = m.beats === 4 ? 8 : 4; draw(); });
      $$('.js-up', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; if (i) [seq[i - 1], seq[i]] = [seq[i], seq[i - 1]]; draw(); });
      $$('.js-dn', el).forEach(b => b.onclick = () => { const i = +b.dataset.i; if (i < seq.length - 1) [seq[i + 1], seq[i]] = [seq[i], seq[i + 1]]; draw(); });
      $$('.js-del', el).forEach(b => b.onclick = () => { seq.splice(+b.dataset.i, 1); draw(); });
      $('.js-test', el).onclick = async () => {
        el.style.display = 'none';
        const res = await runSession({ style, title: name, subtitle: 'Тест комбінації', segments: seq.map(m => ({ move: m.id, beats: m.beats })), look: S.look });
        el.style.display = '';
        if (!res.quit) { applyMastery(res); recordSession(res); toast(`Точність: <b>${Math.round(res.accuracy * 100)}%</b> · комбо ${res.maxCombo}`); }
      };
      $('.js-save', el).onclick = () => {
        if (existing) Object.assign(existing, { name, moves: seq });
        else { const c = { id: 'c' + Date.now(), name, style, moves: seq }; S.combos.push(c); if (!S.flags['combo_' + style]) S.flags['combo_' + style] = c.id; }
        save(); close(); toast('Комбінацію збережено', 'ok'); comboList();
      };
    };
    draw();
  } });
}
function battleCombo(style) {
  const c = S.combos.find(x => x.id === S.flags['combo_' + style] && x.style === style);
  if (c) return c.moves.map(m => ({ move: m.id, beats: m.beats }));
  return defaultCombo(style).map(id => ({ move: id, beats: Math.max(4, MOVE_BY_ID[id].beats) })).concat(
    defaultCombo(style).map(id => ({ move: id, beats: 4 })));
}
function fsMoves(style) {
  const k = knownMoves(style).map(m => m.id);
  return k.length >= 2 ? k : D.movesOf(style).slice(0, 2).map(m => m.id);
}
async function practiceFreestyle() {
  const style = S.activeStyle;
  const res = await runSession({ style, title: 'FREESTYLE', subtitle: 'Обирай рухи внизу та змінюй їх на початку фраз', freestyle: true, beats: 32, moves: fsMoves(style), look: S.look });
  if (res.quit) return render();
  const cr = criteria(res, 'freestyle', style);
  bumpStat('creativity', cr.creativity / 10 * 1.2); bumpStat('musicality', cr.musicality / 10 * 0.6);
  const rep = grant({ xp: 50, coins: 10, styleXp: 40, style });
  applyMastery(res); recordSession(res);
  showResults(res, { title: `Фрістайл · Creativity ${cr.creativity.toFixed(1)} · Variety ${cr.variety.toFixed(1)}`, rep, pass: true, retry: practiceFreestyle });
}

// ---------- Оцінювання батлів ----------
function criteria(res, mode, style) {
  const n = Math.max(1, res.notes);
  const counts = Object.values(res.movesUsed), total = counts.reduce((a, b) => a + b, 0) || 1;
  const distinct = counts.length, maxShare = counts.length ? Math.max(...counts) / total : 1;
  const dv = Math.min(1, distinct / 4);
  const clamp = (v) => Math.max(0, Math.min(10, v));
  const st = S.stats;
  return {
    technique: clamp(10 * (0.78 * res.accuracy + 0.22 * Math.min(1, res.avgDiff / 3.5)) + st.technique / 100 * 0.6),
    musicality: clamp(10 * (0.65 * res.accentAcc + 0.35 * Math.min(1, res.maxCombo / (n * 0.7))) + st.musicality / 100 * 0.6),
    creativity: clamp((mode === 'freestyle'
      ? 10 * (0.45 * dv + 0.35 * Math.min(1, res.phraseSwitches / res.phrases) + 0.2 * res.accuracy)
      : 10 * (0.6 * dv + 0.4 * res.accuracy)) + st.creativity / 100 * 0.6),
    performance: clamp(10 * (0.55 * (1 - res.miss / n) + 0.45 * Math.min(1, res.maxCombo / (n * 0.6))) + st.power / 100 * 0.6),
    variety: clamp(10 * dv * (1 - Math.max(0, maxShare - 0.4) * 0.8) + st.battleiq / 100 * 0.4),
  };
}
function npcCriteria(npc) {
  const o = {};
  for (const k of Object.keys(CRITERIA)) {
    const v = npc.skill + (npc.bias[k] || 0) + (Math.random() - 0.5) * 0.14;
    o[k] = Math.max(2, Math.min(9.8, v * 10));
  }
  return o;
}
function totalOf(cr, style) {
  const w = STYLES[style].weights;
  let s = 0, ws = 0;
  for (const k of Object.keys(CRITERIA)) { s += cr[k] * w[k]; ws += w[k]; }
  return s / ws * 10;
}
function sumCrit(a, b) { const o = {}; for (const k of Object.keys(CRITERIA)) o[k] = (a[k] + b[k]) / 2; return o; }

// ---------- Батл ----------
function npcLook(npc) { return npc.look; }

async function startBattle(npc, o = {}) {
  const style = S.activeStyle;
  const rounds = o.jam ? ['freestyle'] : ['combo', 'freestyle'];
  const locBefore = unlockedIds();
  const go = await new Promise((r) => modal(`<div class="vs">
      <small class="kicker">${o.jam ? 'OPEN JAM' : o.tour ? o.tour : 'SOLO BATTLE 1 НА 1'}</small>
      <div class="vs-row">
        <div class="vs-side"><canvas class="preview js-p1"></canvas><b>${esc(S.nickname)}</b><small>${STYLES[style].name}</small></div>
        <div class="vs-mid">VS</div>
        <div class="vs-side"><canvas class="preview js-p2"></canvas><b>${npc.name}</b><small>${npc.arche}</small></div>
      </div>
      <p class="quote">«${npc.quote}»</p>
      <div class="kv"><span>Формат</span><b>${rounds.length === 1 ? '1 раунд · фрістайл' : '2 раунди · комбінація + фрістайл'}</b></div>
      <div class="kv"><span>Критерії</span><b>Technique · Musicality · Creativity · Performance · Variety</b></div>
      <button class="btn primary big js-go">На майданчик!</button>
    </div>`, { onMount: (el, close) => {
      mountPreview($('.js-p1', el), () => ({ move: D.movesOf(style)[0], look: S.look, bpm: STYLES[style].bpm, lowFx: true }));
      mountPreview($('.js-p2', el), () => ({ move: D.movesOf(npc.style)[0], look: npcLook(npc), bpm: STYLES[npc.style].bpm, lowFx: true }));
      $('.js-go', el).onclick = () => { close(); r(true); };
      $('.sheet-x', el).addEventListener('click', () => r(false));
      el.addEventListener('click', (e) => { if (e.target === el) r(false); });
    } }));
  if (!go) return;

  const pc = [], nc = [];
  for (let i = 0; i < rounds.length; i++) {
    const ncr = npcCriteria(npc);
    const nScore = totalOf(ncr, npc.style);
    await runSession({ style: npc.style, title: `Раунд ${i + 1}`, subtitle: npc.name, npc: { name: npc.name, arche: npc.arche, look: npcLook(npc), beats: 12, moves: D.movesOf(npc.style).map(m => m.id).sort(() => Math.random() - 0.5), score: Math.round(nScore) } });
    const mode = rounds[i];
    const res = mode === 'combo'
      ? await runSession({ style, title: `Раунд ${i + 1} · Комбінація`, subtitle: 'Твій вихід!', segments: battleCombo(style), look: S.look })
      : await runSession({ style, title: `Раунд ${i + 1} · Фрістайл`, subtitle: 'Змінюй рухи на початку фраз', freestyle: true, beats: o.jam ? 32 : 24, moves: fsMoves(style), look: S.look });
    if (res.quit) { toast('Батл перервано'); return render(); }
    applyMastery(res); recordSession(res);
    pc.push(criteria(res, mode, style)); nc.push(ncr);
    if (i < rounds.length - 1) await roundCard(i + 1, pc[i], nc[i], style, npc);
  }
  // підсумок
  const pAll = pc.length > 1 ? sumCrit(pc[0], pc[1]) : pc[0];
  const nAll = nc.length > 1 ? sumCrit(nc[0], nc[1]) : nc[0];
  const pT = Math.round(totalOf(pAll, style) * 10) / 10, nT = Math.round(totalOf(nAll, npc.style) * 10) / 10;
  const win = pT > nT || (pT === nT && pAll.musicality >= nAll.musicality);
  S.record.battles++;
  if (win) S.record.wins++;
  bumpStat('battleiq', win ? 1.5 : 0.8); bumpStat('power', 0.8); bumpStat('creativity', pAll.creativity / 10 * 0.8);
  let rewards;
  if (o.jam) {
    S.flags.jamDone = true;
    rewards = grant({ xp: 120, coins: 40, rep: win ? 20 : 10, styleXp: 80, style });
  } else if (win) {
    S.flags['beat' + npc.id[0].toUpperCase() + npc.id.slice(1)] = true;
    rewards = grant({ xp: 150 + Math.round(npc.skill * 100), coins: 60, rep: Math.round(15 + npc.skill * 20), styleXp: 100, style });
  } else rewards = grant({ xp: 60, coins: 10, rep: 3, styleXp: 40, style });
  const weakest = Object.keys(CRITERIA).sort((a, b) => pAll[a] - pAll[b])[0];
  const result = { win, pT, nT };
  await new Promise((r) => modal(`<div class="res">
      <small class="kicker">${o.jam ? 'OPEN JAM' : 'РЕЗУЛЬТАТ БАТЛУ'}</small>
      <div class="verdict ${win ? 'win' : 'lose'}">${o.jam ? (win ? 'Публіка в захваті!' : 'Гарний старт!') : (win ? 'ПЕРЕМОГА!' : 'ПОРАЗКА')}</div>
      <div class="score-vs"><div><b>${pT.toFixed(1)}</b><small>${esc(S.nickname)}</small></div><em>:</em><div><b>${nT.toFixed(1)}</b><small>${npc.name}</small></div></div>
      ${critTable(pAll, nAll, npc)}
      ${rewardsHtml(rewards)}
      ${!win ? `<p class="tip">💡 Порада тренера: ${CRIT_TIPS[weakest]}</p>` : ''}
      ${o.jam && !win ? '<p class="muted">Поразка на джемі не блокує шлях — Street Yard уже чекає!</p>' : ''}
      <button class="btn primary big js-ok">Далі</button></div>`, { dismiss: false, onMount: (el, close) => {
    A.sfx(win ? 'win' : 'lose');
    $('.js-ok', el).onclick = () => { close(); r(); };
  } }));
  if (o.noRender) return result;
  render(); afterProgress(locBefore);
  return result;
}
function critTable(p, n, npc) {
  return `<div class="crit">${Object.entries(CRITERIA).map(([k, name]) => `
    <div class="crit-row"><span>${name}</span>
      <i class="cb you"><em style="width:${p[k] * 10}%"></em></i><b>${p[k].toFixed(1)}</b>
      <i class="cb npc"><em style="width:${n[k] * 10}%"></em></i><b class="muted">${n[k].toFixed(1)}</b></div>`).join('')}
    <div class="crit-legend"><span class="you">■ Ти</span><span class="npc">■ ${npc.name}</span></div></div>`;
}
function roundCard(i, p, n, style, npc) {
  return new Promise((r) => modal(`<div class="res"><small class="kicker">ПІСЛЯ РАУНДУ ${i}</small>
    <div class="score-vs"><div><b>${totalOf(p, style).toFixed(1)}</b><small>Ти</small></div><em>:</em><div><b>${totalOf(n, npc.style).toFixed(1)}</b><small>${npc.name}</small></div></div>
    ${critTable(p, n, npc)}
    <p class="muted">Наступний раунд — фрістайл. Обирай рухи кнопками внизу екрана та змінюй їх на початку кожної фрази (кожні 8 рахунків).</p>
    <button class="btn primary big js-ok">Раунд ${i + 1}</button></div>`, { dismiss: false, onMount: (el, close) => { $('.js-ok', el).onclick = () => { close(); r(); }; } }));
}

// ---------- Турнір ----------
async function startTournament() {
  const pool = ['robok', 'lina', 'spark'];
  const semi = NPCS[pool[Math.floor(Math.random() * pool.length)]];
  const other = pool.filter(x => x !== semi.id)[0];
  const locBefore = unlockedIds();
  const bracket = (stage) => new Promise((r) => modal(`<div class="res"><small class="kicker">ТУРНІР UNDERGROUND</small><h2>${stage === 0 ? 'Півфінал' : 'Фінал'}</h2>
      <div class="bracket">
        <div class="bm"><span class="${stage > 0 ? 'w' : ''}">${esc(S.nickname)}</span><span class="${stage > 0 ? 'l' : ''}">${semi.name}</span></div>
        <div class="bm"><span class="${stage > 0 ? 'w' : ''}">KING ZERO</span><span class="${stage > 0 ? 'l' : ''}">${NPCS[other].name}</span></div>
        <div class="bm final"><span>${stage > 0 ? esc(S.nickname) : '?'}</span><span>${stage > 0 ? 'KING ZERO' : '?'}</span></div>
      </div>
      <button class="btn primary big js-ok">${stage === 0 ? 'Почати півфінал' : 'До фіналу!'}</button></div>`, { dismiss: false, onMount: (el, close) => { $('.js-ok', el).onclick = () => { close(); r(); }; } }));
  await bracket(0);
  const r1 = await startBattle(semi, { tour: 'ТУРНІР · ПІВФІНАЛ', noRender: true });
  if (!r1) return render();
  if (!r1.win) { toast('Турнір завершено на півфіналі. Тренуйся й повертайся!'); render(); return; }
  await bracket(1);
  const r2 = await startBattle(NPCS.kingzero, { tour: 'ТУРНІР · ФІНАЛ', noRender: true });
  if (r2 && r2.win) {
    const first = !S.flags.tournamentWon;
    S.flags.tournamentWon = true;
    const rw = grant({ xp: first ? 400 : 150, coins: first ? 200 : 80, rep: first ? 50 : 20 });
    await new Promise((r) => modal(`<div class="res"><div class="trophy">🏆</div><div class="verdict win">ЧЕМПІОН UNDERGROUND!</div>
      <p>Ти виграв турнір і переміг KING ZERO. Про тебе тепер знає весь район.</p>${rewardsHtml(rw)}
      <button class="btn primary big js-ok">Супер!</button></div>`, { dismiss: false, onMount: (el, close) => { A.sfx('unlock'); $('.js-ok', el).onclick = () => { close(); r(); }; } }));
  }
  render(); afterProgress(locBefore);
}

// ---------- БАТЛИ (вкладка) ----------
function screenBattles(scr) {
  const style = S.activeStyle;
  const items = [];
  for (const l of LOCATIONS) {
    if (!isUnlocked(l)) continue;
    for (const a of l.acts) {
      if (a === 'jam') items.push({ a, loc: l, title: 'Open Jam', sub: 'Фрістайл · NOVA', ic: '🎤' });
      else if (a === 'tournament') items.push({ a, loc: l, title: 'Турнір Underground', sub: 'Сітка 4 учасники', ic: '🏆' });
      else if (a.startsWith('battle:')) { const n = NPCS[a.slice(7)]; items.push({ a, loc: l, title: n.name, sub: `${n.arche} · ${stars(n.skill)}`, ic: '⚔️', npc: n }); }
    }
  }
  const combo = S.combos.find(x => x.id === S.flags['combo_' + style] && x.style === style);
  scr.innerHTML = `<h2 class="page-h">Батли</h2>
    <div class="combo-sel"><small>КОМБІНАЦІЯ ДЛЯ 1-го РАУНДУ</small><b>${combo ? esc(combo.name) : 'Автоматична (з вивчених рухів)'}</b><button class="btn sm js-cmb">Змінити</button></div>
    <div class="list">${items.map((it, i) => `<button class="act" data-i="${i}"><span class="act-ic">${it.ic}</span><span><b>${it.title}</b><small>${it.loc.name} · ${it.sub}</small></span><em>›</em></button>`).join('')}</div>
    ${LOCATIONS.filter(l => !isUnlocked(l) && !l.unlock.soon).map(l => `<div class="locked-box">${ico('lock')}<div><b>${l.name}</b><p>${l.unlock.text}</p></div></div>`).join('')}
    <div class="stat-row"><div><b>${S.record.battles}</b><small>Батлів</small></div><div><b>${S.record.wins}</b><small>Перемог</small></div><div><b>${S.record.battles ? Math.round(S.record.wins / S.record.battles * 100) : 0}%</b><small>Вінрейт</small></div></div>`;
  $('.js-cmb', scr).onclick = comboList;
  $$('.act', scr).forEach(b => b.onclick = () => {
    const it = items[+b.dataset.i];
    if (it.a === 'jam') startBattle(NPCS.nova, { jam: true });
    else if (it.a === 'tournament') startTournament();
    else startBattle(it.npc);
  });
}

// ---------- СТИЛЬ (магазин) ----------
let shopCat = 'top', previewMove = false;
const KIND_NAMES = { hoodie: 'худі', tee: 'футболка', tank: 'майка', bomber: 'бомбер', cargo: 'карго', jeans: 'джинси', track: 'треники' };
function screenStyle(scr) {
  const topColor = (SHOP.find(i => i.id === S.look.top) || {}).color || '#6d28d9';
  const glow = (SHOP.find(i => i.id === S.look.glow) || {}).color || '#a855f7';
  const cats = { look: 'Зовнішність', ...SHOP_CATS };
  scr.innerHTML = `<div class="shop-top"><canvas class="preview xl js-pv"></canvas>
      <button class="btn sm ghost pv-move js-pvmove">${previewMove ? '⏸ Пауза' : '▶ Танець'}</button></div>
    <div class="chips-row">${Object.entries(cats).map(([k, n]) => `<button class="chip ${k === shopCat ? 'on' : ''}" data-c="${k}">${n}</button>`).join('')}</div>
    ${shopCat === 'look' ? lookEditorHtml(S.look) : `<div class="shop-grid">${SHOP.filter(i => i.cat === shopCat).map(i => {
      const own = S.owned.includes(i.id), eq = S.look[i.cat] === i.id;
      const sw = i.cat === 'print' ? `<canvas class="swatch pr" data-print="${i.print || ''}"></canvas>` : `<i class="swatch" style="--c:${i.color || 'transparent'}">${i.color ? '' : '∅'}</i>`;
      return `<button class="item ${eq ? 'eq' : ''}" data-id="${i.id}">${sw}
        <b>${i.name}</b>${i.kind ? `<em>${KIND_NAMES[i.kind]}${i.stripe ? ' · лампаси' : ''}</em>` : ''}<small>${eq ? 'Одягнено' : own ? 'Одягнути' : `${ico('coin')} ${i.price}`}</small></button>`; }).join('')}</div>`}
    <p class="muted center small">${shopCat === 'print' ? 'Принт друкується на верхньому одязі — спробуй з різними кольорами худі й футболок.' : 'Одяг лише косметичний — він не впливає на оцінки.'}</p>`;
  mountPreview($('.js-pv', scr), () => ({ move: previewMove ? D.movesOf(S.activeStyle)[0] : null, look: S.look, bpm: STYLES[S.activeStyle].bpm, lowFx: S.settings.reduceFx }));
  $('.js-pvmove', scr).onclick = () => { previewMove = !previewMove; render(); };
  $$('canvas.pr', scr).forEach(cv => drawPrintSwatch(cv, cv.dataset.print || null, topColor, glow));
  if (shopCat === 'look') bindLookEditor(scr, S.look, () => { save(); render(); });
  $$('.chips-row .chip[data-c]', scr).forEach(b => b.onclick = () => { shopCat = b.dataset.c; render(); });
  $$('.item', scr).forEach(b => b.onclick = () => {
    const it = SHOP.find(x => x.id === b.dataset.id);
    if (S.owned.includes(it.id)) { S.look[it.cat] = it.id; save(); render(); return; }
    if (S.coins < it.price) { toast(`Не вистачає монет: потрібно ${it.price}`, 'err'); return; }
    modal(`<h2>${it.name}</h2><p>Купити за <b>${it.price}</b> монет?</p><div class="row-btns"><button class="btn ghost js-no">Ні</button><button class="btn primary js-yes">Купити</button></div>`,
      { onMount: (el, close) => { $('.js-no', el).onclick = close; $('.js-yes', el).onclick = () => { S.coins -= it.price; S.owned.push(it.id); S.look[it.cat] = it.id; checkUnlocks(); save(); close(); A.sfx('unlock'); render(); }; } });
  });
}

// ---------- ПРОФІЛЬ ----------
function screenProfile(scr) {
  const statNames = { technique: 'Technique', musicality: 'Musicality', power: 'Power', creativity: 'Creativity', battleiq: 'Battle IQ' };
  scr.innerHTML = `<div class="prof-card"><canvas class="preview js-pv"></canvas>
      <div><h2>${esc(S.nickname)}</h2><span class="title-badge">${titleFor(S.level)}</span>
      <div class="kv"><span>Рівень</span><b>${S.level}</b></div><i class="bar"><em style="width:${Math.round(S.xp / xpForLevel(S.level) * 100)}%"></em></i><small class="muted">${S.xp} / ${xpForLevel(S.level)} XP</small></div></div>
    <h3 class="sec">Стилі</h3>
    <div class="list">${Object.entries(S.styles).map(([id, sp]) => `<div class="style-row" style="--c:${STYLES[id].color}"><b>${STYLES[id].name}</b><small>${id === S.primary ? 'основний' : 'додатковий'}</small><em>Lv ${sp.level}</em></div>`).join('')}</div>
    <h3 class="sec">Характеристики</h3>
    <div class="stats">${Object.entries(statNames).map(([k, n]) => `<div class="stat"><span>${n}</span><i class="bar"><em style="width:${S.stats[k]}%"></em></i><b>${Math.round(S.stats[k])}</b></div>`).join('')}</div>
    <div class="stat-row"><div><b>${S.record.sessions}</b><small>Сесій</small></div><div><b>${S.record.wins}/${S.record.battles}</b><small>Перемоги</small></div><div><b>${S.record.bestCombo}</b><small>Макс. комбо</small></div></div>
    <h3 class="sec">Досягнення</h3>
    <div class="ach">${ACHIEVEMENTS.map(a => `<span class="${S.achievements.includes(a.id) ? 'on' : ''}">${S.achievements.includes(a.id) ? '🏅' : '🔒'} ${a.name}</span>`).join('')}</div>
    <h3 class="sec">Налаштування</h3>
    <div class="settings">
      <div class="set"><span>Режим складності</span><div class="seg"><button class="${S.settings.mode === 'arcade' ? 'on' : ''}" data-m="arcade">ARCADE</button><button class="${S.settings.mode === 'pro' ? 'on' : ''}" data-m="pro">PRO</button></div></div>
      <div class="set"><span>Гучність</span><input type="range" min="0" max="1" step="0.05" value="${S.settings.volume}" class="js-vol"></div>
      <div class="set"><span>Менше спалахів і ефектів</span><button class="toggle ${S.settings.reduceFx ? 'on' : ''} js-fx"><i></i></button></div>
      <div class="set"><span>Затримка звуку: <b>${S.settings.latency} мс</b></span><button class="btn sm js-cal">Калібрувати</button></div>
      ${installBanner(true)}
      <button class="btn ghost danger js-reset">Скинути прогрес</button>
    </div>
    <p class="muted center small">Dance Life · v0.1 прототип</p>`;
  mountPreview($('.js-pv', scr), () => ({ move: null, look: S.look, bpm: 92, lowFx: S.settings.reduceFx }));
  $$('.seg button', scr).forEach(b => b.onclick = () => { S.settings.mode = b.dataset.m; save(); render(); });
  $('.js-vol', scr).oninput = (e) => { S.settings.volume = +e.target.value; A.setVolume(S.settings.volume); save(); };
  $('.js-fx', scr).onclick = () => { S.settings.reduceFx = !S.settings.reduceFx; save(); render(); };
  $('.js-cal', scr).onclick = () => { A.init(); calibrate(() => { save(); render(); }); };
  $('.js-reset', scr).onclick = () => modal(`<h2>Скинути прогрес?</h2><p>Буде видалено персонажа, рівні, рухи й покупки. Цю дію не можна скасувати.</p>
    <div class="row-btns"><button class="btn ghost js-no">Скасувати</button><button class="btn danger js-yes">Скинути</button></div>`,
    { onMount: (el, close) => { $('.js-no', el).onclick = close; $('.js-yes', el).onclick = () => { resetAll(); close(); location.reload(); }; } });
  bindInstall(scr);
}

// ---------- Встановлення (PWA) ----------
let deferredInstall = null;
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferredInstall = e; if (S.created && (tab === 'map' || tab === 'profile')) render(); });
function installBanner(inSettings) {
  if (isStandalone()) return '';
  if (!inSettings && S.flags.installHidden) return '';
  return `<div class="install ${inSettings ? 'in-set' : ''}"><span>📲 <b>Встанови Dance Life</b><small>Грай з головного екрана, навіть офлайн</small></span>
    <button class="btn sm primary js-install">Встановити</button>${inSettings ? '' : '<button class="x js-inst-x">✕</button>'}</div>`;
}
function bindInstall(scr) {
  const b = $('.js-install', scr); if (!b) return;
  b.onclick = async () => {
    if (deferredInstall) { deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; render(); return; }
    modal(isIOS()
      ? `<h2>Встановлення на iPhone</h2><ol class="steps"><li>Відкрий цю сторінку в <b>Safari</b></li><li>Натисни кнопку <b>Поділитися</b> (квадрат зі стрілкою)</li><li>Обери <b>«На початковий екран»</b></li><li>Натисни <b>«Додати»</b></li></ol>`
      : `<h2>Встановлення</h2><ol class="steps"><li>Відкрий меню браузера <b>⋮</b></li><li>Обери <b>«Встановити застосунок»</b> або <b>«Додати на головний екран»</b></li><li>Підтверди</li></ol>`);
  };
  const x = $('.js-inst-x', scr); if (x) x.onclick = () => { S.flags.installHidden = true; save(); render(); };
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

checkUnlocks();
render();
