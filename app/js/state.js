// Dance Life — стан гравця, збереження, прогресія
import { MOVES, MOVE_BY_ID, LESSONS, TITLES, STORY, LOCATIONS, STYLE_ORDER } from './data.js';

const KEY = 'dancelife.save.v1';

export function xpForLevel(l) { return 100 + (l - 1) * 70; }
export function styleXpForLevel(l) { return 80 + (l - 1) * 50; }
export function titleFor(level) { return TITLES[Math.min(TITLES.length - 1, Math.floor((level - 1) / 5))]; }

function fresh() {
  return {
    v: 1,
    created: false,
    nickname: '',
    primary: null,
    activeStyle: null,
    level: 1, xp: 0, coins: 50, rep: 0,
    styles: {},          // styleId -> {level, xp, lessons:{id:{stars,best}}}
    mastery: {},         // moveId -> {status, count, best, hist:[]}
    combos: [],          // {id, name, style, moves:[ids]}
    stats: { technique: 5, musicality: 5, power: 5, creativity: 5, battleiq: 5 },
    record: { battles: 0, wins: 0, perfects: 0, sessions: 0, bestCombo: 0 },
    look: { body: 'm', hair: 'fade', hairColor: '#16100c', skin: '#c98f68', top: 'top_purple', print: 'print_dance', pants: 'pants_dark', shoes: 'shoes_white', cap: 'cap_none', glow: 'glow_violet' },
    owned: ['top_purple', 'top_black_tee', 'top_white_tee', 'print_none', 'print_dance', 'pants_dark', 'shoes_white', 'cap_none', 'cap_black', 'glow_violet'],
    flags: {},
    story: 0,
    settings: { mode: 'arcade', latency: 0, reduceFx: false, volume: 0.8 },
    achievements: [],
  };
}

export let S = load();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const f = fresh(), s = Object.assign(f, JSON.parse(raw));
      // міграція старих збережень: нові поля зовнішності й безкоштовні речі
      s.look = { ...fresh().look, ...s.look };
      for (const id of fresh().owned) if (!s.owned.includes(id)) s.owned.push(id);
      return s;
    }
  } catch (e) { /* ігноруємо */ }
  return fresh();
}
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ігноруємо */ }
}
export function resetAll() {
  S = fresh();
  save();
}

export function addStyle(id) {
  if (!S.styles[id]) S.styles[id] = { level: 1, xp: 0, lessons: {} };
  // перші два рухи стилю — «Початковий» не ставимо, поки не пройдено урок
  save();
}

export function startGame(nickname, style, look) {
  S.created = true;
  S.nickname = nickname;
  S.primary = style;
  S.activeStyle = style;
  Object.assign(S.look, look);
  addStyle(style);
  save();
}

export function mastery(id) { return S.mastery[id] || { status: 0, count: 0, best: 0, hist: [] }; }
export function knownMoves(style) { return MOVES.filter(m => m.style === style && mastery(m.id).status >= 1); }

export function updateMastery(moveId, acc) {
  const m = S.mastery[moveId] || { status: 0, count: 0, best: 0, hist: [] };
  m.count++;
  m.best = Math.max(m.best, acc);
  m.hist = (m.hist || []).concat(Math.round(acc * 100)).slice(-10);
  const good = m.hist.filter(h => h >= 80).length;
  let st = Math.max(m.status, 1);
  if (acc >= 0.6) st = Math.max(st, 2);
  if (good >= 2) st = Math.max(st, 3);
  if (acc >= 0.92 && m.count >= 3) st = 4;
  const up = st > m.status;
  m.status = st;
  S.mastery[moveId] = m;
  return up;
}

// Нарахування нагород; повертає звіт для екрана результатів
export function grant({ xp = 0, coins = 0, rep = 0, styleXp = 0, style = S.activeStyle }) {
  const report = { xp, coins, rep, levelUp: false, styleUp: false };
  S.xp += xp; S.coins += coins; S.rep += rep;
  while (S.xp >= xpForLevel(S.level) && S.level < 50) { S.xp -= xpForLevel(S.level); S.level++; report.levelUp = S.level; }
  const st = S.styles[style];
  if (st && styleXp) {
    st.xp += styleXp;
    while (st.xp >= styleXpForLevel(st.level) && st.level < 50) { st.xp -= styleXpForLevel(st.level); st.level++; report.styleUp = st.level; }
  }
  checkUnlocks();
  save();
  return report;
}

export function bumpStat(key, amt) { S.stats[key] = Math.min(100, Math.round((S.stats[key] + amt) * 10) / 10); }

export function lessonInfo(id, style = S.activeStyle) { return (S.styles[style]?.lessons || {})[id]; }
export function lessonsDone(style) { return Object.keys(S.styles[style]?.lessons || {}).length; }
export function totalLessonsDone() { return STYLE_ORDER.reduce((a, s) => a + lessonsDone(s), 0); }

export function isUnlocked(loc) {
  if (!loc.unlock) return true;
  if (loc.unlock.soon) return false;
  if (loc.unlock.flag && !S.flags[loc.unlock.flag]) return false;
  if (loc.unlock.rep && S.rep < loc.unlock.rep) return false;
  return true;
}

// Просування сюжету
export function checkUnlocks() {
  const prev = S.story;
  const done = totalLessonsDone();
  const steps = [
    () => done >= 1,
    () => done >= 3,
    () => !!S.flags.jamDone,
    () => !!S.flags.beatMaxvolt,
    () => isUnlocked(LOCATIONS[2]),
    () => !!S.flags.tournamentWon,
  ];
  while (S.story < steps.length && steps[S.story]()) S.story++;
  if (S.story !== prev) S.flags.storyNew = true;
  achievements();
}
export function storyStep() { return STORY[Math.min(S.story, STORY.length - 1)]; }

const ACH = [
  { id: 'first_lesson', name: 'Перший урок', test: () => totalLessonsDone() >= 1 },
  { id: 'combo50', name: 'Комбо ×50', test: () => S.record.bestCombo >= 50 },
  { id: 'first_win', name: 'Перша перемога', test: () => S.record.wins >= 1 },
  { id: 'two_styles', name: 'Два стилі', test: () => Object.keys(S.styles).length >= 2 },
  { id: 'master', name: 'Майстер руху', test: () => Object.values(S.mastery).some(m => m.status >= 4) },
  { id: 'rich', name: '500 монет', test: () => S.coins >= 500 },
  { id: 'underground', name: 'Король Underground', test: () => !!S.flags.tournamentWon },
];
export const ACHIEVEMENTS = ACH;
function achievements() {
  for (const a of ACH) if (!S.achievements.includes(a.id) && a.test()) S.achievements.push(a.id);
}

export function defaultCombo(style) {
  const known = knownMoves(style);
  const pool = known.length ? known : MOVES.filter(m => m.style === style).slice(0, 2);
  return pool.slice(0, 4).map(m => m.id);
}

export { MOVE_BY_ID, LESSONS };
