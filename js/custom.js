// Конструктор своей вязаной вещи: детали из участков (высота, ширина в конце, узор). Без DOM.
import { PATTERNS } from './patterns.js';
import { validChart } from './chartlogic.js';
import { bodyTop, capTop } from './shaping.js';

export const STITCHES = [
  { id: 'st', name: 'Лицевая гладь', pattern: 0, rep: 1, tex: 'st' },
  { id: 'garter', name: 'Платочная вязка', pattern: 1, rep: 1, tex: 'garter' },
  { id: 'rib1', name: 'Резинка 1×1', pattern: 2, rep: 2, tex: 'rib' },
  { id: 'rib2', name: 'Резинка 2×2', pattern: 3, rep: 4, tex: 'rib' },
  { id: 'seed', name: 'Жемчужный узор', pattern: 4, rep: 2, tex: 'seed' },
  ...PATTERNS.slice(5).map((p, i) => ({ id: `p${i + 5}`, name: p.name, pattern: i + 5, rep: p.cells ? p.cols : p.rows[0].length, tex: 'seed' })),
  { id: 'my', name: 'Моя схема', pattern: null, rep: 1, tex: 'seed' },
];
export const stitchById = id => STITCHES.find(s => s.id === id) ?? STITCHES[0];

const S = (w, h, pat = 'st') => ({ w, h, pat });
const part = (name, cast, sections, { count = 1, round = false, top = null } = {}) => ({ name, cast, count, round, sections, top });
// верх детали: проймы с горловиной и плечами или окат рукава
export const TOPS = {
  body: { type: 'body', h: 20, arm: 4, neck: 18, drop: 2.5, slope: 2.5 },
  cap: { type: 'cap', h: 12, end: 10 },
};
const body = (drop, h = 21) => ({ ...TOPS.body, h, drop });
export const TEMPLATES = {
  blank: { name: 'Моя вещь', pieces: [part('Деталь 1', 30, [S(30, 30)])] },
  hat: { name: 'Моя шапка', pieces: [part('Шапка', 50, [S(50, 6, 'rib2'), S(50, 11), S(6, 7)], { round: true })] },
  scarf: { name: 'Мой шарф', pieces: [part('Шарф', 22, [S(22, 4, 'garter'), S(22, 162, 'seed'), S(22, 4, 'garter')])] },
  sweater: { name: 'Мой свитер', pieces: [
    part('Спинка', 54, [S(54, 6, 'rib2'), S(54, 34)], { top: body(2.5) }),
    part('Перед', 54, [S(54, 6, 'rib2'), S(54, 34)], { top: body(8) }),
    part('Рукав', 20, [S(20, 6, 'rib2'), S(40, 40)], { count: 2, top: { ...TOPS.cap } }),
  ] },
  vest: { name: 'Мой жилет', pieces: [
    part('Спинка', 50, [S(50, 6, 'rib1'), S(50, 30)], { top: { ...body(3, 22), arm: 7 } }),
    part('Перед', 50, [S(50, 6, 'rib1'), S(50, 30)], { top: { ...body(10, 22), arm: 7 } }),
  ] },
  bag: { name: 'Моя сумка', pieces: [
    part('Стенка', 36, [S(36, 34, 'garter'), S(36, 3, 'rib1')], { count: 2 }),
    part('Ручка', 4, [S(4, 60, 'garter')], { count: 2 }),
  ] },
  shawl: { name: 'Мой палантин', pieces: [part('Палантин', 6, [S(50, 45, 'garter'), S(50, 80, 'garter'), S(6, 45, 'garter')])] },
};

const clamp = (v, min, max, def) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.min(max, Math.max(min, n)) : def; };
const zero = (v, min, max, def) => (/^\s*0([.,]0*)?\s*$/.test(String(v ?? '')) ? 0 : clamp(v, min, max, def));
function cleanTop(t, round) {
  if (round || !t) return null;
  if (t.type === 'body') { const d = TOPS.body; return { type: 'body', h: clamp(t.h, 5, 60, d.h), arm: zero(t.arm, 0.5, 20, d.arm), neck: zero(t.neck, 2, 60, d.neck), drop: clamp(t.drop, 1, 40, d.drop), slope: zero(t.slope, 0.5, 12, d.slope) }; }
  if (t.type === 'cap') return { type: 'cap', h: clamp(t.h, 3, 30, TOPS.cap.h), end: clamp(t.end, 1, 60, TOPS.cap.end) };
  return null;
}
const text = (v, def) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : def);

// приводит любой ввод (в том числе из файла) к правильному виду
export function clean(design) {
  const pieces = (Array.isArray(design?.pieces) ? design.pieces : []).slice(0, 12).map((p, i) => ({
    name: text(p?.name, `Деталь ${i + 1}`),
    cast: clamp(p?.cast, 1, 250, 30),
    count: Math.round(clamp(p?.count, 1, 20, 1)),
    round: !!p?.round,
    top: cleanTop(p?.top, !!p?.round),
    sections: (Array.isArray(p?.sections) && p.sections.length ? p.sections : [{}]).slice(0, 12).map(s => {
      const out = { w: clamp(s?.w, 1, 250, 30), h: clamp(s?.h, 1, 300, 10), pat: stitchById(s?.pat).id };
      if (out.pat === 'my') { if (validChart(s?.chart)) out.chart = s.chart; else out.pat = 'st'; }
      return out;
    }),
  }));
  return { name: text(design?.name, 'Моя вещь'), pieces: pieces.length ? pieces : structuredClone(TEMPLATES.blank.pieces) };
}

const cm = n => String(Math.round(n * 10) / 10).replace('.', ',');
const repOf = s => (s.pat === 'my' ? s.chart.cols : stitchById(s.pat).rep);
export const nameOf = s => (s.pat === 'my' ? 'моя схема' : stitchById(s.pat).name.toLowerCase());

// как распределить изменение числа петель по рядам участка
export function shape(from, to, rows, round) {
  const delta = to - from, total = Math.abs(delta);
  if (!total) return null;
  const usual = round ? 8 : 2;
  let per = usual, times = Math.ceil(total / per);
  if (times > rows) { per = round ? Math.ceil(total / rows) : 2 * Math.ceil(total / 2 / rows); times = Math.ceil(total / per); }
  return { add: delta > 0, total, per, times, every: Math.max(1, Math.floor(rows / times)), last: total - per * (times - 1) };
}

function shapeText(s, round) {
  const verb = s.add ? 'прибавляйте' : 'убавляйте';
  const where = round ? `по ${s.per} п. равномерно по кругу` : `по ${s.per / 2} п. с каждой стороны`;
  const when = s.every === 1 ? `в каждом ${round ? 'круге' : 'ряду'}` : `в каждом ${s.every}-м ${round ? 'круге' : 'ряду'}`;
  const tail = s.last !== s.per ? ` В последний раз измените только ${s.last} п.` : '';
  return `${when[0].toUpperCase()}${when.slice(1)} ${verb} ${where}, всего ${s.times} раз.${tail}`;
}

export function buildCustom(design, gaugeSt, gaugeRows) {
  const d = clean(design), steps = [], P = c => Math.round(c * gaugeSt / 10), R = c => Math.max(1, Math.round(c * gaugeRows / 10));
  let area = 0;
  d.pieces.forEach((piece, i) => {
    const rep = repOf(piece.sections[0]);
    let st = Math.max(piece.round ? 8 : 3, Math.round(P(piece.cast) / rep) * rep), width = piece.cast;
    const edge = piece.round ? 0 : 2, label = piece.count > 1 ? `${piece.name} (${piece.count} шт.)` : piece.name;
    const note = piece.count > 1 ? ` Свяжите ${piece.count} одинаковые детали.` : '';
    steps.push({ piece: i, section: -1, title: `${label}: набор`, text: `Наберите ${st + edge} п.${edge ? ' (из них 2 кромочные)' : ''}${piece.round ? ' и замкните в круг, не перекручивая' : ''}.${note}` });
    piece.sections.forEach((sec, j) => {
      const rows = R(sec.h), same = sec.w === width;
      let target = same ? st : Math.max(2, P(sec.w));
      if (!same && !piece.round && (target - st) % 2) target += 1;
      const s = shape(st, target, rows, piece.round);
      const body = `Узор: ${nameOf(sec)}. ${piece.round ? 'Кругов' : 'Рядов'}: ${rows} (${cm(sec.h)} см).`;
      steps.push({ piece: i, section: j, rows, title: `${label}: ${s ? (s.add ? 'расширение' : 'сужение') : nameOf(sec)}`,
        text: s ? `${body} ${shapeText(s, piece.round)} Было ${st + edge} п., станет ${target + edge} п.` : `${body} На спицах ${st + edge} п.` });
      area += (width + sec.w) / 2 * sec.h * piece.count;
      st = target; width = sec.w;
    });
    let finished = false;
    if (piece.top) {
      const top = piece.top, sec = piece.sections.at(-1), j = piece.sections.length;
      const shaped = (top.type === 'body' ? bodyTop : capTop)(top, st, edge, gaugeSt, gaugeRows);
      for (const x of shaped.list) steps.push({ piece: i, section: j, rows: x.rows, title: `${label}: ${x.name}`, text: `Узор: ${nameOf(sec)}. Ряды считайте с начала этого шага. ${x.text}` });
      area += (width - (top.type === 'body' ? top.arm : (width - top.end) / 2)) * top.h * piece.count;
      finished = !!shaped.finished;
      if (shaped.left) st = shaped.left;
    }
    const gather = st <= 12 && !piece.top;
    if (!finished)
    steps.push({ piece: i, section: -2, title: `${label}: окончание`,
      text: gather ? `Оторвите нить с запасом, протяните через ${st + edge} п., стяните и закрепите с изнанки.` : `Закройте ${st + edge} п. по рисунку, не затягивая.` });
  });
  if (d.pieces.length > 1 || d.pieces[0].count > 1) steps.push({ piece: -1, section: -2, title: 'Сборка', text: 'Постирайте и расправьте детали по размерам, дайте высохнуть. Сшейте их трикотажным или матрасным швом, спрячьте концы.' });
  return { title: d.name, design: d, steps, area };
}
