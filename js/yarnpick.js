// Подбор пряжи: толщина по стандарту Craft Yarn Council, плотность, спицы и оценка расхода. Без DOM.
// Диапазоны петель и спиц — из таблицы CYC (лицевая гладь, 10 см); метраж в 100 г — ориентировочный.
export const YARNS = [
  { id: 'lace', name: 'Паутинка (lace)', range: '33–40', st: 36, rows: 48, needles: '1,5–2,25', metres: [600, 900] },
  { id: 'fingering', name: 'Очень тонкая, носочная', range: '27–32', st: 29, rows: 40, needles: '2,25–3,25', metres: [350, 500] },
  { id: 'sport', name: 'Тонкая (sport)', range: '23–26', st: 24, rows: 33, needles: '3,25–3,75', metres: [280, 350] },
  { id: 'dk', name: 'Лёгкая (DK)', range: '21–24', st: 22, rows: 30, needles: '3,75–4,5', metres: [220, 280] },
  { id: 'aran', name: 'Средняя (worsted, aran)', range: '16–20', st: 18, rows: 25, needles: '4,5–5,5', metres: [160, 220] },
  { id: 'bulky', name: 'Толстая (bulky)', range: '12–15', st: 13, rows: 18, needles: '5,5–8', metres: [100, 160] },
  { id: 'super', name: 'Очень толстая', range: '7–11', st: 9, rows: 13, needles: '8–12,75', metres: [40, 100] },
];

export const yarnById = id => YARNS.find(y => y.id === id) ?? null;
// толщина по метражу в 100 г с этикетки
export const yarnByMetres = m => (m > 0 ? YARNS.find(y => m >= y.metres[0]) ?? YARNS.at(-1) : null);
// ближайшая категория по плотности образца
export const yarnByGauge = st => YARNS.reduce((best, y) => (Math.abs(y.st - st) < Math.abs(best.st - st) ? y : best));

// Расход: длина нити в петле по Мандену, l² ≈ 19 / S (S — петель в 1 см²), значит на 1 см² идёт √(19·S) см.
export const metresFor = (area, gaugeSt, gaugeRows) => area * Math.sqrt(19 * gaugeSt * gaugeRows / 100) / 100 * 1.1;

export function skeinsFor(metres, metresPer100, skeinWeight) {
  if (!(metres > 0 && metresPer100 > 0 && skeinWeight > 0)) return null;
  const grams = metres / metresPer100 * 100;
  return { grams: Math.ceil(grams / 10) * 10, skeins: Math.ceil(grams / skeinWeight - 1e-9) };
}

// площадь полотна в см² с поправкой на узор
const AREA = {
  hat: v => v.head * 0.9 * v.depth * 1.15,
  scarf: v => v.width * v.length * 1.25,
  snood: v => v.around * v.height * 1.15,
  socks: v => 2 * v.ankle * 0.9 * (v.leg + v.foot + 4),
  headband: v => v.head * 0.9 * v.height * 1.2,
  mittens: v => 2 * v.palm * (v.hand + v.cuff) * 1.15,
  legwarmers: v => 2 * v.calf * 0.9 * v.length * 1.15,
  mitts: v => 2 * v.palm * 0.9 * v.length * 1.2,
  beret: v => v.head * 20,
  shawl: v => v.width * v.width / 4 * 1.2,
  slippers: v => 2 * v.foot * v.ankle * 1.3,
  sweater: v => (v.chest + v.ease) * v.length + v.chest * 38,
  vest: v => (v.chest + v.ease) * v.length,
  cardigan: v => ((v.chest + v.ease) * v.length + v.chest * 38) * 1.05,
  blanket: v => v.width * v.length * 1.15,
  mug: v => v.around * v.height * 1.15,
};
export const areaOf = (id, v) => AREA[id]?.(v) ?? 0;

const ADVICE = {
  socks: 'Носочная пряжа: шерсть с 20–25 % нейлона, так пятки дольше не протираются.',
  hat: 'Меринос или шерсть с акрилом: тёплая, тянется и не колется.',
  scarf: 'Мягкая пряжа к коже: меринос, альпака или смесовая.',
  blanket: 'Практичнее всего акрил или смесовая пряжа, которую можно стирать в машине.',
  mug: 'Хлопок: выдерживает тепло и частую стирку.',
  shawl: 'Шерсть, шёлк или лён: готовую шаль намочите и растяните.',
  sweater: 'Шерсть или шерсть с альпакой. Для первого свитера удобна ровная смесовая нить средней толщины.',
};
ADVICE.cardigan = ADVICE.vest = ADVICE.sweater;
ADVICE.snood = ADVICE.headband = ADVICE.scarf;
ADVICE.beret = ADVICE.mittens = ADVICE.mitts = ADVICE.legwarmers = ADVICE.hat;
export const adviceFor = id => ADVICE[id] ?? 'Начинающим удобнее гладкая светлая нить: на ней хорошо видны петли.';
