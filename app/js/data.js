// Dance Life — ігрові дані (контентні пакети стилів, локації, суперники, магазин)

// ---------- Пози танцівника ----------
// Кути в градусах: 0 = вниз, 90 = вправо, -90 = вліво, ±180 = вгору.
// la/ra — ліва/права рука [плече, передпліччя], ll/rl — ноги [стегно, гомілка]
export const POSES = {
  N:      { hx: 0, tor: 0, hd: 0, la: [-12, -6], ra: [12, 6], ll: [-6, -2], rl: [6, 2] },
  down:   { hx: 0, tor: 0, hd: 8, la: [-22, 28], ra: [22, -28], ll: [-26, 8], rl: [26, -8] },
  up:     { hx: 0, tor: 0, hd: -4, la: [-14, -2], ra: [14, 2], ll: [-8, -3], rl: [8, 3] },
  stepR:  { hx: 0.04, tor: 5, hd: 4, la: [-30, 15], ra: [40, 80], ll: [-10, -4], rl: [32, 12] },
  rockA:  { hx: -0.02, tor: -10, hd: 8, la: [-12, 30], ra: [45, 95], ll: [-18, 4], rl: [20, -4] },
  kneeR:  { hx: -0.02, tor: -6, hd: 4, la: [-40, -85], ra: [25, 60], ll: [-10, -4], rl: [70, 8] },
  wopA:   { hx: 0.03, tor: 12, hd: -10, la: [-60, -20], ra: [30, 110], ll: [-20, 2], rl: [22, -2] },
  freeze: { hx: -0.03, tor: -14, hd: -12, la: [-45, 50], ra: [150, 175], ll: [-30, -6], rl: [30, 14] },
  hit:    { hx: 0, tor: 0, hd: -10, la: [-90, -176], ra: [90, 176], ll: [-22, 6], rl: [22, -6] },
  hit2:   { hx: 0, tor: 0, hd: 10, la: [-60, -100], ra: [60, 100], ll: [-18, 4], rl: [18, -4] },
  waveA:  { hx: 0, tor: 0, hd: -6, la: [-80, -125], ra: [100, 70], ll: [-10, -2], rl: [10, 2] },
  waveB:  { hx: 0.02, tor: 4, hd: 6, la: [-100, -70], ra: [80, 125], ll: [-10, -2], rl: [10, 2] },
  robot:  { hx: 0, tor: 0, hd: 18, la: [-14, 90], ra: [14, 90], ll: [-10, -2], rl: [10, 2] },
  booga:  { hx: 0.05, tor: 14, hd: -8, la: [-40, 20], ra: [50, 10], ll: [-30, 10], rl: [14, -16] },
  rollA:  { hx: 0, tor: -6, hd: -8, la: [-170, -115], ra: [60, 150], ll: [-8, -3], rl: [10, 2] },
  rollB:  { hx: 0, tor: 6, hd: 8, la: [-60, -150], ra: [170, 115], ll: [-10, -2], rl: [8, 3] },
  point:  { hx: -0.03, tor: -8, hd: 12, la: [-45, 50], ra: [128, 128], ll: [-12, -4], rl: [22, 8] },
  vogue:  { hx: 0.02, tor: 10, hd: -14, la: [-150, -60], ra: [45, -50], ll: [-6, -2], rl: [28, -10] },
  whipUp: { hx: 0, tor: -4, hd: -10, la: [-20, 10], ra: [176, 176], ll: [-10, -3], rl: [10, 3] },
  dh1:    { hx: -0.05, tor: -12, hd: 6, la: [-65, -20], ra: [50, 100], ll: [-32, 10], rl: [24, -6] },
  shoA:   { hx: 0, tor: -8, hd: -6, la: [-30, 40], ra: [35, -40], ll: [-24, 6], rl: [24, -6] },
  winA:   { hx: 0.07, tor: -10, hd: 0, la: [-45, 50], ra: [45, -50], ll: [-22, 4], rl: [26, -6] },
  winB:   { hx: 0, tor: 0, hd: 0, la: [-45, 50], ra: [45, -50], ll: [-30, 8], rl: [30, -8] },
  swingA: { hx: -0.02, tor: -6, hd: 0, la: [-100, -120], ra: [30, 90], ll: [-24, 6], rl: [20, -4] },
  chest:  { hx: 0, tor: 0, hd: -12, la: [-35, -70], ra: [35, 70], ll: [-14, -2], rl: [14, 2] },
  lineA:  { hx: 0, tor: -8, hd: -10, la: [-135, -135], ra: [55, 55], ll: [-10, -2], rl: [36, 36] },
  lineB:  { hx: 0, tor: 0, hd: -14, la: [-176, -176], ra: [176, 176], ll: [-8, -2], rl: [8, 2] },
  rollBody:{ hx: 0.04, tor: 12, hd: 10, la: [-30, 30], ra: [140, -120], ll: [-20, 4], rl: [16, -2] },
  reach:  { hx: -0.03, tor: -16, hd: -10, la: [-150, -150], ra: [100, 125], ll: [-6, -4], rl: [42, 30] },
  bwA:    { hx: 0.03, tor: 10, hd: 12, la: [-50, -10], ra: [40, 10], ll: [-16, 6], rl: [14, -6] },
  bwB:    { hx: -0.02, tor: -6, hd: -12, la: [-30, 10], ra: [30, -10], ll: [-8, -2], rl: [8, 2] },
  devel:  { hx: -0.04, tor: -14, hd: -8, la: [-100, -100], ra: [125, 125], ll: [-4, -2], rl: [82, 84] },
  spiral: { hx: 0.03, tor: 20, hd: 16, la: [-120, -40], ra: [80, 160], ll: [-24, 10], rl: [10, -10] },
  passe:  { hx: 0, tor: 0, hd: -6, la: [-176, -176], ra: [176, 176], ll: [-4, -2], rl: [62, -24] },
  win:    { hx: 0, tor: 0, hd: -14, la: [-150, -170], ra: [150, 170], ll: [-12, -2], rl: [12, 2] },
  sad:    { hx: 0, tor: 0, hd: 22, la: [-6, -4], ra: [6, 4], ll: [-6, -2], rl: [6, 2] },
};

// ---------- Танцювальні напрямки ----------
export const STYLES = {
  hiphop: {
    id: 'hiphop', name: 'HIP-HOP', color: '#ffb02e', color2: '#ff5e3a',
    tag: 'Грув, баунс, кроки та фрістайл',
    coach: 'Рекс', bpm: 92,
    weights: { technique: 1, musicality: 1.2, creativity: 1, performance: 1, variety: 1.1 },
  },
  dancehall: {
    id: 'dancehall', name: 'DANCEHALL', color: '#2ee59d', color2: '#ffd23f',
    tag: 'Ритмічні акценти, ізоляції, характер',
    coach: 'Марлі', bpm: 100,
    weights: { technique: 0.9, musicality: 1.2, creativity: 1, performance: 1.2, variety: 0.9 },
  },
  popping: {
    id: 'popping', name: 'POPPING', color: '#38bdf8', color2: '#6366f1',
    tag: 'Хіти, хвилі, роботизація, контроль',
    coach: 'Тік', bpm: 98,
    weights: { technique: 1.3, musicality: 1.2, creativity: 0.9, performance: 0.9, variety: 0.8 },
  },
  waacking: {
    id: 'waacking', name: 'WAACKING', color: '#ff3df0', color2: '#a855f7',
    tag: 'Швидкі руки, пози, виразність',
    coach: 'Діва', bpm: 118,
    weights: { technique: 1, musicality: 1.1, creativity: 1, performance: 1.3, variety: 0.9 },
  },
  jazzfunk: {
    id: 'jazzfunk', name: 'JAZZ-FUNK', color: '#f472b6', color2: '#fb923c',
    tag: 'Лінії, акценти, сценічна подача',
    coach: 'Лана', bpm: 104,
    weights: { technique: 1.1, musicality: 1, creativity: 1, performance: 1.3, variety: 0.9 },
  },
  contemporary: {
    id: 'contemporary', name: 'CONTEMPORARY', color: '#a5b4fc', color2: '#22d3ee',
    tag: 'Плавність, баланс, контроль тіла',
    coach: 'Ірис', bpm: 76,
    weights: { technique: 1.2, musicality: 1.1, creativity: 1.1, performance: 1, variety: 0.8 },
  },
};
export const STYLE_ORDER = ['hiphop', 'dancehall', 'popping', 'waacking', 'jazzfunk', 'contemporary'];

// ---------- Рухи ----------
// keys: [[біт у циклі, поза]], notes: [[біт, тип, напрям|тривалість]]
// типи: tap, swipe (l r u d), hold (тривалість у бітах)
const M = (id, style, name, diff, beats, keys, notes, desc) =>
  ({ id, style, name, diff, beats, keys, notes, desc });

export const MOVES = [
  // HIP-HOP
  M('hh_bounce', 'hiphop', 'Bounce', 1, 2,
    [[0, 'down'], [0.5, 'up'], [1, 'down'], [1.5, 'up']],
    [[0, 'tap'], [1, 'tap']],
    'Основа грув: коліна м\'яко пружать униз на кожен біт. Тапай точно в біт.'),
  M('hh_twostep', 'hiphop', 'Two Step', 1, 4,
    [[0, 'stepR'], [1, 'down'], [2, 'stepR!'], [3, 'down']],
    [[0, 'swipe', 'r'], [1, 'tap'], [2, 'swipe', 'l'], [3, 'tap']],
    'Крок убік і приставка. Свайп у бік кроку, тап — приставка.'),
  M('hh_rock', 'hiphop', 'Rock', 2, 2,
    [[0, 'rockA'], [1, 'rockA!']],
    [[0, 'tap'], [1, 'tap'], [1.5, 'tap']],
    'Корпус розгойдується з боку в бік. Зверни увагу на швидкий акцент на «і».'),
  M('hh_runman', 'hiphop', 'Running Man', 2, 2,
    [[0, 'kneeR'], [0.5, 'down'], [1, 'kneeR!'], [1.5, 'down']],
    [[0, 'swipe', 'u'], [1, 'swipe', 'u']],
    'Коліно вгору — нога ковзає назад. Свайп угору на кожне коліно.'),
  M('hh_wop', 'hiphop', 'Wop', 3, 2,
    [[0, 'wopA'], [0.5, 'down'], [1, 'wopA!'], [1.5, 'down']],
    [[0, 'tap'], [0.5, 'tap'], [1, 'swipe', 'd']],
    'Плечі й голова працюють у протифазі. Швидкі тапи та свайп униз на акцент.'),
  M('hh_freeze', 'hiphop', 'Freeze', 2, 4,
    [[0, 'down'], [0.5, 'freeze'], [3.5, 'freeze']],
    [[0, 'hold', 3]],
    'Фіксація пози. Утримуй, поки триває фриз.'),

  // DANCEHALL
  M('dh_step', 'dancehall', 'Dancehall Step', 2, 2,
    [[0, 'dh1'], [0.75, 'down'], [1, 'dh1!'], [1.75, 'down']],
    [[0, 'tap'], [0.75, 'tap'], [1, 'tap']],
    'Синкопований крок під ритм «три-три-два». Лови зміщений акцент.'),
  M('dh_shoulder', 'dancehall', 'Shoulder Pop', 1, 2,
    [[0, 'shoA'], [1, 'shoA!']],
    [[0, 'swipe', 'u'], [1, 'swipe', 'd']],
    'Плечі по черзі вгору-вниз. Свайп угору й униз.'),
  M('dh_wine', 'dancehall', 'Wine', 2, 4,
    [[0, 'winA'], [1, 'winB'], [2, 'winA!'], [3, 'winB']],
    [[0, 'hold', 1.5], [2, 'hold', 1.5]],
    'Плавне коло стегнами. Утримуй, поки рух триває.'),
  M('dh_swing', 'dancehall', 'Arm Swing', 1, 2,
    [[0, 'swingA'], [1, 'swingA!']],
    [[0, 'swipe', 'l'], [1, 'swipe', 'r']],
    'Широкі махи руками в такт. Свайп за напрямком руки.'),
  M('dh_pose', 'dancehall', 'Attitude Pose', 2, 4,
    [[0, 'down'], [0.5, 'freeze!'], [3.5, 'freeze!']],
    [[0, 'tap'], [0.5, 'hold', 2.5]],
    'Характерна поза з подачею. Тап і утримання.'),

  // POPPING
  M('pp_hit', 'popping', 'Hit', 1, 2,
    [[0, 'hit'], [0.4, 'N'], [1, 'hit2'], [1.4, 'N']],
    [[0, 'tap'], [1, 'tap']],
    'Різке скорочення м\'язів точно в біт. Найважливіше — точність.'),
  M('pp_wave', 'popping', 'Arm Wave', 2, 4,
    [[0, 'waveA'], [1, 'waveB'], [2, 'waveA'], [3, 'waveB']],
    [[0, 'hold', 3]],
    'Хвиля проходить через руки. Утримуй рівно, без обривів.'),
  M('pp_tick', 'popping', 'Ticking', 3, 2,
    [[0, 'hit'], [0.5, 'hit2'], [1, 'hit'], [1.5, 'hit2']],
    [[0, 'tap'], [0.5, 'tap'], [1, 'tap'], [1.5, 'tap']],
    'Дрібні хіти на кожну половину біта. Тримай темп.'),
  M('pp_robot', 'popping', 'Robot', 2, 4,
    [[0, 'robot'], [1, 'N'], [2, 'robot!'], [3, 'N']],
    [[0, 'swipe', 'r'], [1, 'tap'], [2, 'swipe', 'l'], [3, 'tap']],
    'Механічні рухи зі стопами. Свайп у бік повороту.'),
  M('pp_boogaloo', 'popping', 'Boogaloo Roll', 3, 4,
    [[0, 'booga'], [1, 'booga!'], [2, 'booga'], [3, 'down']],
    [[0, 'hold', 1.5], [2, 'swipe', 'r'], [3, 'swipe', 'l']],
    'Перекат стегон і колін. Утримання і два свайпи.'),

  // WAACKING
  M('wk_roll', 'waacking', 'Arm Roll', 1, 2,
    [[0, 'rollA'], [1, 'rollB']],
    [[0, 'swipe', 'l'], [1, 'swipe', 'r']],
    'Обертання рук над головою. Свайп у бік руки.'),
  M('wk_point', 'waacking', 'Point', 1, 2,
    [[0, 'point'], [1, 'N']],
    [[0, 'swipe', 'u'], [1, 'tap']],
    'Чіткий указ рукою на акцент. Свайп угору й тап.'),
  M('wk_pose', 'waacking', 'Pose', 2, 4,
    [[0, 'N'], [1, 'vogue'], [3.5, 'vogue']],
    [[0, 'tap'], [1, 'hold', 2]],
    'Поза з характером. Затримай погляд і позу.'),
  M('wk_whip', 'waacking', 'Whip', 3, 1,
    [[0, 'whipUp'], [0.5, 'rollB']],
    [[0, 'swipe', 'd'], [0.5, 'swipe', 'u']],
    'Швидкий «хлист» рукою. Два свайпи на кожен біт.'),

  // JAZZ-FUNK
  M('jf_chest', 'jazzfunk', 'Chest Pop', 1, 2,
    [[0, 'chest'], [0.5, 'N'], [1, 'chest'], [1.5, 'N']],
    [[0, 'tap'], [1, 'tap']],
    'Акцент грудною кліткою вперед. Тап у біт.'),
  M('jf_lines', 'jazzfunk', 'Lines', 2, 4,
    [[0, 'lineB'], [1, 'lineA'], [2, 'lineA!'], [3, 'N']],
    [[0, 'swipe', 'u'], [1, 'swipe', 'r'], [2, 'swipe', 'l'], [3, 'tap']],
    'Довгі чисті лінії рук. Свайп за напрямком лінії.'),
  M('jf_roll', 'jazzfunk', 'Body Roll', 2, 4,
    [[0, 'bwB'], [1, 'rollBody'], [2, 'bwA'], [3, 'bwB']],
    [[0, 'hold', 3]],
    'Хвиля тілом зверху вниз. Утримуй увесь рух.'),
  M('jf_pose', 'jazzfunk', 'Stage Pose', 3, 4,
    [[0, 'chest'], [0.5, 'rollBody'], [1, 'vogue'], [3.5, 'vogue']],
    [[0, 'tap'], [0.5, 'tap'], [1, 'hold', 2]],
    'Сценічна подача: два акценти й поза.'),

  // CONTEMPORARY
  M('ct_reach', 'contemporary', 'Reach', 1, 4,
    [[0, 'N'], [2, 'reach'], [3.5, 'reach']],
    [[0, 'hold', 3]],
    'Тягнися через простір. Плавне утримання.'),
  M('ct_wave', 'contemporary', 'Body Wave', 2, 4,
    [[0, 'bwA'], [1, 'bwB'], [2, 'bwA'], [3, 'bwB']],
    [[0, 'hold', 1.5], [2, 'hold', 1.5]],
    'Хвиля через корпус. Два довгі утримання.'),
  M('ct_devel', 'contemporary', 'Développé', 2, 4,
    [[0, 'passe'], [1, 'devel'], [3.5, 'devel']],
    [[0, 'swipe', 'u'], [1, 'hold', 2]],
    'Нога розкривається з пасе. Свайп угору й утримання.'),
  M('ct_spiral', 'contemporary', 'Spiral', 3, 4,
    [[0, 'spiral'], [2, 'spiral!']],
    [[0, 'swipe', 'l'], [2, 'swipe', 'r']],
    'Спіраль корпусу. Свайпи за напрямком обертання.'),
];
export const MOVE_BY_ID = Object.fromEntries(MOVES.map(m => [m.id, m]));
export const movesOf = (style) => MOVES.filter(m => m.style === style);

export const MASTERY = ['Не знайомий', 'Початковий', 'Вивчений', 'Добре освоєний', 'Майстерний'];

// ---------- Уроки (генеруються для кожного стилю) ----------
function buildLessons(style) {
  const mv = movesOf(style);
  const L = [];
  const a = mv[0], b = mv[1], c = mv[2], d = mv[3], e = mv[4] || mv[0];
  L.push({
    id: `${style}_1`, style, stage: 'BASIC', title: style === 'hiphop' ? 'GROOVE' : 'ОСНОВИ',
    teach: [a.id, b.id],
    segments: [{ move: a.id, beats: 8 }, { move: b.id, beats: 8 }, { move: a.id, beats: 4 }, { move: b.id, beats: 4 }, { move: a.id, beats: 4, nohint: true }, { move: b.id, beats: 4, nohint: true }],
    reward: { xp: 100, coins: 30 },
  });
  L.push({
    id: `${style}_2`, style, stage: 'ELEMENTS', title: 'ЕЛЕМЕНТИ',
    teach: [c.id],
    segments: [{ move: c.id, beats: 8 }, { move: a.id, beats: 4 }, { move: c.id, beats: 4 }, { move: b.id, beats: 4 }, { move: c.id, beats: 4, nohint: true }],
    reward: { xp: 110, coins: 35 },
  });
  L.push({
    id: `${style}_3`, style, stage: 'ELEMENTS', title: 'ТЕХНІКА',
    teach: [d.id],
    segments: [{ move: d.id, beats: 8 }, { move: c.id, beats: 4 }, { move: d.id, beats: 4 }, { move: a.id, beats: 4 }, { move: d.id, beats: 4, nohint: true }],
    reward: { xp: 120, coins: 40 },
  });
  const combo = mv.length > 4 ? [a, b, c, d, e] : [a, b, c, d];
  L.push({
    id: `${style}_4`, style, stage: 'COMBINATIONS', title: 'КОМБІНАЦІЯ',
    teach: mv.length > 4 ? [e.id] : [],
    segments: combo.map(m => ({ move: m.id, beats: Math.max(4, m.beats) })).concat(combo.map(m => ({ move: m.id, beats: Math.max(4, m.beats), nohint: true }))),
    reward: { xp: 150, coins: 50 },
  });
  if (mv[5]) {
    L.push({
      id: `${style}_5`, style, stage: 'CHOREOGRAPHY', title: 'ХОРЕОГРАФІЯ',
      teach: [mv[5].id],
      segments: [mv[5], a, b, c, d, e, mv[5]].map((m, i) => ({ move: m.id, beats: 4, nohint: i > 1 })),
      reward: { xp: 180, coins: 60 },
    });
  }
  return L;
}
export const LESSONS = Object.fromEntries(STYLE_ORDER.map(s => [s, buildLessons(s)]));
export const LESSON_BY_ID = Object.fromEntries(Object.values(LESSONS).flat().map(l => [l.id, l]));

// ---------- Суперники (NPC) ----------
export const NPCS = {
  nova:    { id: 'nova', name: 'NOVA', arche: 'Універсал', style: 'hiphop', skill: 0.55, bias: {}, look: { body: 'f', hair: 'curly', hairColor: '#2a1a10', top: '#0e9fb8', topKind: 'tee', print: 'star', pants: '#23262d', pantsKind: 'cargo', shoes: '#f5f5f5', cap: null, skin: '#a86e48', glow: '#22d3ee' },
             quote: 'Новенький? Покажи, що вмієш!' },
  maxvolt: { id: 'maxvolt', name: 'MAX VOLT', arche: 'Агресивний батлер', style: 'hiphop', skill: 0.62, bias: { performance: 0.12, creativity: -0.06 }, look: { body: 'm', hair: 'fade', hairColor: '#120c08', top: '#b91c1c', topKind: 'hoodie', print: 'bolt', pants: '#141414', pantsKind: 'track', shoes: '#facc15', cap: '#111111', skin: '#82522f', glow: '#facc15' },
             quote: 'Студійний хлопчик? Тут вулиця, не клас.' },
  robok:   { id: 'robok', name: 'ROBO-K', arche: 'Технічний танцівник', style: 'popping', skill: 0.68, bias: { technique: 0.14, creativity: -0.1 }, look: { body: 'm', hair: 'buzz', hairColor: '#2b2b2b', top: '#7c8594', topKind: 'bomber', print: null, pants: '#2d3440', pantsKind: 'cargo', shoes: '#e5e7eb', cap: null, skin: '#e5b994', glow: '#94a3b8' },
             quote: 'Кожен хіт — на своєму місці. А в тебе?' },
  lina:    { id: 'lina', name: 'LINA ECHO', arche: 'Майстер музикальності', style: 'waacking', skill: 0.7, bias: { musicality: 0.15, technique: -0.05 }, look: { body: 'f', hair: 'long', hairColor: '#120c08', top: '#d9468f', topKind: 'tank', print: 'tiedye', pants: '#3b1d6e', pantsKind: 'jeans', shoes: '#ffffff', cap: null, skin: '#f3d2b8', glow: '#ff3df0' },
             quote: 'Я чую кожен акцент. Послухаємо тебе.' },
  spark:   { id: 'spark', name: 'SPARK', arche: 'Імпровізатор', style: 'hiphop', skill: 0.72, bias: { creativity: 0.15, technique: -0.08 }, look: { body: 'm', hair: 'braids', hairColor: '#16100c', top: '#7aa62a', topKind: 'tee', print: 'tag', pants: '#1b3a24', pantsKind: 'cargo', shoes: '#a3e635', cap: null, skin: '#5a3820', glow: '#a3e635' },
             quote: 'Я ніколи не повторююсь. Зможеш так само?' },
  kingzero:{ id: 'kingzero', name: 'KING ZERO', arche: 'Чемпіон Underground', style: 'hiphop', skill: 0.8, bias: { technique: 0.05, performance: 0.06 }, look: { body: 'm', hair: 'fade', hairColor: '#0b0705', top: '#0d0d0d', topKind: 'hoodie', print: 'crown', pants: '#0d0d0d', pantsKind: 'track', shoes: '#fbbf24', cap: '#e8a317', skin: '#a86e48', glow: '#fbbf24' },
             quote: 'Underground — моя територія. Доведи, що ти гідний.' },
};

// ---------- Локації ----------
// x, y — позиція маркера на фоні карти (частки ширини/висоти)
export const LOCATIONS = [
  { id: 'home', name: 'HOME BLOCK', sub: 'Студія', x: 0.3, y: 0.765, desc: 'Рідний район і невелика студія тренера Рекса. Тут починається твій шлях.',
    acts: ['lessons', 'jam'], unlock: null },
  { id: 'yard', name: 'STREET YARD', sub: 'Вуличний майданчик', x: 0.66, y: 0.6, desc: 'Відкриті джеми й локальні батли просто неба.',
    acts: ['battle:maxvolt', 'battle:nova'], unlock: { flag: 'jamDone', text: 'Візьми участь у першому джемі' } },
  { id: 'under', name: 'UNDERGROUND', sub: 'Підземна сцена', x: 0.68, y: 0.3, desc: 'Сильні суперники та турнірні сітки. Сцена, про яку говорить увесь район.',
    acts: ['battle:robok', 'battle:lina', 'battle:spark', 'tournament'], unlock: { flag: 'beatMaxvolt', rep: 60, text: 'Переможи MAX VOLT і набери 60 REP' } },
  { id: 'downtown', name: 'DOWNTOWN', sub: 'Скоро', x: 0.2, y: 0.2, desc: 'Центр міста, міський чемпіонат і команди. Відкриється в наступному оновленні.',
    acts: [], unlock: { soon: true, text: 'Скоро в оновленні' } },
];

// ---------- Магазин косметики ----------
export const SHOP = [
  { id: 'top_purple', cat: 'top', kind: 'hoodie', name: 'Худі Neon Violet', color: '#6d28d9', price: 0 },
  { id: 'top_black_tee', cat: 'top', kind: 'tee', name: 'Футболка Black', color: '#18181b', price: 0 },
  { id: 'top_white_tee', cat: 'top', kind: 'tee', name: 'Футболка White', color: '#ececec', price: 0 },
  { id: 'top_gold', cat: 'top', kind: 'hoodie', name: 'Худі Gold Rush', color: '#e8a317', price: 80 },
  { id: 'top_cyan', cat: 'top', kind: 'tee', name: 'Футболка Cyan Wave', color: '#0e9fb8', price: 60 },
  { id: 'top_pink', cat: 'top', kind: 'bomber', name: 'Бомбер Pink Flash', color: '#d9468f', price: 120 },
  { id: 'top_olive', cat: 'top', kind: 'bomber', name: 'Бомбер Olive', color: '#5b6b2f', price: 110 },
  { id: 'top_grey', cat: 'top', kind: 'hoodie', name: 'Худі Grey Melange', color: '#8a8f98', price: 70 },
  { id: 'top_red_tank', cat: 'top', kind: 'tank', name: 'Майка Red', color: '#c0262d', price: 50 },
  { id: 'top_white_tank', cat: 'top', kind: 'tank', name: 'Майка White', color: '#f1f1f1', price: 50 },
  { id: 'print_none', cat: 'print', print: null, name: 'Без принта', price: 0 },
  { id: 'print_dance', cat: 'print', print: 'dance', name: 'DANCE LIFE', price: 0 },
  { id: 'print_stripes', cat: 'print', print: 'stripes', name: 'Смуги', price: 40 },
  { id: 'print_check', cat: 'print', print: 'check', name: 'Шахівка', price: 50 },
  { id: 'print_star', cat: 'print', print: 'star', name: 'Неонова зірка', price: 60 },
  { id: 'print_bolt', cat: 'print', print: 'bolt', name: 'Блискавка', price: 60 },
  { id: 'print_num', cat: 'print', print: 'num', name: 'Номер 23', price: 70 },
  { id: 'print_tag', cat: 'print', print: 'tag', name: 'Графіті-тег', price: 90 },
  { id: 'print_camo', cat: 'print', print: 'camo', name: 'Камуфляж', price: 100 },
  { id: 'print_eq', cat: 'print', print: 'eq', name: 'Еквалайзер (живий)', price: 120 },
  { id: 'print_flames', cat: 'print', print: 'flames', name: 'Полум\'я', price: 140 },
  { id: 'print_tiedye', cat: 'print', print: 'tiedye', name: 'Тай-дай', price: 150 },
  { id: 'print_crown', cat: 'print', print: 'crown', name: 'Корона LEGEND', price: 200 },
  { id: 'pants_dark', cat: 'pants', kind: 'cargo', name: 'Карго Night', color: '#23262d', price: 0 },
  { id: 'pants_denim', cat: 'pants', kind: 'jeans', name: 'Джинси Denim', color: '#2f4f86', price: 70 },
  { id: 'pants_camo', cat: 'pants', kind: 'cargo', name: 'Карго Olive', color: '#556b2f', price: 90 },
  { id: 'pants_beige', cat: 'pants', kind: 'cargo', name: 'Карго Sand', color: '#b59b74', price: 80 },
  { id: 'pants_red', cat: 'pants', kind: 'track', name: 'Треники Red', color: '#a51d24', price: 100 },
  { id: 'pants_track_black', cat: 'pants', kind: 'track', stripe: '#f5f5f5', name: 'Треники з лампасами', color: '#141414', price: 120 },
  { id: 'pants_track_navy', cat: 'pants', kind: 'track', stripe: '#ffc94d', name: 'Треники Navy Gold', color: '#1e2a55', price: 130 },
  { id: 'shoes_white', cat: 'shoes', name: 'Кросівки Clean', color: '#f8fafc', price: 0 },
  { id: 'shoes_gold', cat: 'shoes', name: 'Кросівки Gold', color: '#fbbf24', price: 110 },
  { id: 'shoes_neon', cat: 'shoes', name: 'Кросівки Neon', color: '#a3e635', price: 90 },
  { id: 'cap_none', cat: 'cap', name: 'Без кепки', color: null, price: 0 },
  { id: 'cap_black', cat: 'cap', name: 'Кепка Black', color: '#111827', price: 0 },
  { id: 'cap_purple', cat: 'cap', name: 'Кепка Violet', color: '#9333ea', price: 50 },
  { id: 'cap_gold', cat: 'cap', name: 'Кепка Gold', color: '#f59e0b', price: 70 },
  { id: 'glow_violet', cat: 'glow', name: 'Аура Violet', color: '#a855f7', price: 0 },
  { id: 'glow_gold', cat: 'glow', name: 'Аура Gold', color: '#fbbf24', price: 150 },
  { id: 'glow_cyan', cat: 'glow', name: 'Аура Cyan', color: '#22d3ee', price: 150 },
  { id: 'glow_pink', cat: 'glow', name: 'Аура Pink', color: '#ff3df0', price: 200 },
];
export const SHOP_CATS = { top: 'Верх', print: 'Принти', pants: 'Низ', shoes: 'Взуття', cap: 'Кепки', glow: 'Аура' };
export const SKINS = ['#f3d2b8', '#e5b994', '#c98f68', '#a86e48', '#82522f', '#5a3820'];
export const HAIR_STYLES = { fade: 'Фейд', buzz: 'Коротка', curly: 'Кучері', braids: 'Коси', long: 'Довге', bun: 'Пучок' };
export const HAIR_COLORS = ['#16100c', '#3b2416', '#6b3f22', '#a8642c', '#d6b26a', '#c9c3bb', '#7c3aed', '#e83fa8'];
export const BODIES = { m: 'Хлопець', f: 'Дівчина' };

export const TITLES = ['Beginner', 'Rookie', 'Street Dancer', 'Advanced', 'Pro Dancer', 'Battle Master', 'Champion', 'International', 'Elite', 'Street Legend'];

export const CRITERIA = { technique: 'Technique', musicality: 'Musicality', creativity: 'Creativity', performance: 'Performance', variety: 'Variety' };
export const CRIT_TIPS = {
  technique: 'Попрацюй над точністю: більше PERFECT у тренуваннях і складніші рухи в комбінації.',
  musicality: 'Слухай акценти: тримай комбо і потрапляй у сильні долі.',
  creativity: 'Додай різних рухів у комбінацію і змінюй рух на початку музичної фрази.',
  performance: 'Менше помилок і довші комбо — це впевнена подача.',
  variety: 'Не повторюй один рух надто довго — вивчи більше рухів у MoveBook.',
};

// ---------- Сюжетні цілі ----------
export const STORY = [
  { id: 'lesson1', text: 'Пройди перший урок у студії', coach: 'Привіт! Я Рекс. Колись я вигравав батли по всій країні, а тепер навчаю таких, як ти. Почнімо з першого уроку!' },
  { id: 'lesson3', text: 'Пройди ще два уроки', coach: 'Непогано для початку! Ще кілька уроків, і ти готовий до першого джему.' },
  { id: 'jam', text: 'Виступи на першому джемі в Home Block', coach: 'У студії сьогодні джем. Вийди в коло і покажи себе. Не бійся помилок — усі з цього починали.' },
  { id: 'maxvolt', text: 'Переможи MAX VOLT у Street Yard', coach: 'Street Yard відкрито! Там тусується MAX VOLT — він думає, що студійні танцюристи слабкі. Доведи протилежне.' },
  { id: 'under', text: 'Набери 60 REP, щоб відкрити Underground', coach: 'Про тебе вже говорять! Набери репутацію в батлах, і тебе пустять в Underground.' },
  { id: 'tournament', text: 'Виграй турнір Underground', coach: 'Underground — справжня сцена. Виграй турнір і кинь виклик KING ZERO.' },
  { id: 'done', text: 'Ти — визнаний танцівник району! Downtown скоро', coach: 'Ти переміг KING ZERO! Про тебе дізнається все місто. Кажуть, Легенда Омега теж стежить за новими іменами…' },
];
