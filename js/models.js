// Модели одежды, кроме прямой юбки: детали в миллиметрах. Все поля ввода — в сантиметрах.
import { offsetOutline } from './pieces.js';

const STEPS = 48;
const arc = (r, a0, a1) => Array.from({ length: STEPS + 1 }, (_, i) => {
  const a = a0 + (a1 - a0) * i / STEPS;
  return [r * Math.sin(a), r * Math.cos(a)];
});
const bez = (p0, p1, p2) => Array.from({ length: 25 }, (_, i) => {
  const t = i / 24;
  return [0, 1].map(k => (1 - t) ** 2 * p0[k] + 2 * t * (1 - t) * p1[k] + t * t * p2[k]);
});

// надсечки: at — расстояния в см от начала среза (отрицательные — от конца); отрезок идёт от линии кроя внутрь припуска
function notchesOf(edges) {
  const all = edges.flatMap(e => e.pts);
  const sign = all.reduce((s, p, i) => { const q = all[(i + 1) % all.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
  return edges.flatMap(({ pts, d, at }) => (d > 0 ? at : []).flatMap(cm => {
    const total = pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
    let left = cm < 0 ? total + cm * 10 : cm * 10;
    if (left <= 0 || left >= total) return [];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (left > l || !l) { left -= l; continue; }
      const p = [a[0] + (b[0] - a[0]) * left / l, a[1] + (b[1] - a[1]) * left / l];
      const n = [sign * (b[1] - a[1]) / l, -sign * (b[0] - a[0]) / l];
      return [[[p[0] + n[0] * d, p[1] + n[1] * d], [p[0] + n[0] * (d - Math.min(d, 6)), p[1] + n[1] * (d - Math.min(d, 6))]]];
    }
    return [];
  }));
}

// edges: [[точки в см, припуск в см, надсечки]] по кругу. fold — деталь со сгибом по x = 0, pair — две зеркальные.
export function piece(id, name, edges, { count = 1, fold = false, pair = false } = {}) {
  const mm = edges.map(([pts, d, at = []]) => ({ pts: pts.map(p => [p[0] * 10, p[1] * 10]), d: d * 10, at }));
  const net = mm.flatMap(e => e.pts);
  const xs = net.map(p => p[0]), ys = net.map(p => p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const gx = x0 + (x1 - x0) * (fold ? 0.12 : 0.5);
  return {
    id, name, count, fold, pair, net, cut: offsetOutline(mm), notches: notchesOf(mm),
    quantity: fold ? `${count} дет. со сгибом` : pair ? '2 зеркальные детали' : `${count} дет.`,
    grain: [[gx, y0 + (y1 - y0) * 0.55], [gx, y0 + (y1 - y0) * 0.9]],
    label: [x0 + Math.min(30, (x1 - x0) * 0.1), y0 + (y1 - y0) * 0.4],
  };
}

const rect = (w, h, a, top = a, bottom = a, fold = false) => [
  [[[0, 0], [w, 0]], top], [[[w, 0], [w, h]], a], [[[w, h], [0, h]], bottom], [[[0, h], [0, 0]], fold ? 0 : a],
];
const strip = (id, name, length, width, count) => piece(id, name, rect(width, length, 1), { count });

function circle(v, part) {
  const R = (v.waist + 1) / (part * Math.PI), L = v.length, T = part === 2 ? Math.PI / 2 : Math.PI / 4;
  const top = R * Math.cos(T), move = pts => pts.map(([x, y]) => [x, y - top]);
  const make = (id, name) => piece(id, name, [
    [move(arc(R, 0, T)), 1],
    [move([[R * Math.sin(T), R * Math.cos(T)], [(R + L) * Math.sin(T), (R + L) * Math.cos(T)]]), 1.5],
    [move(arc(R + L, T, 0)), 1.5],
    [move([[0, R + L], [0, R]]), 0],
  ], { fold: true });
  return {
    pieces: [make('front', 'Перед'), make('back', 'Спинка'), strip('belt', 'Пояс', v.waist + 4, 8, 1)],
    info: [`Радиус по талии ${(Math.round(R * 10) / 10).toString().replace('.', ',')} см.`],
    steps: ['Выкроить обе детали со сгибом, не растягивая косые участки.', 'Стачать боковые швы, в левый втачать молнию.',
      'Дать юбке отвисеться сутки и подровнять низ.', 'Притачать пояс, пришить застёжку.', 'Подшить низ узким швом.'],
    notions: 'молния, пуговица',
  };
}

const F = (key, label, def, min, max) => ({ key, label, def, min, max });
const WAIST = F('waist', 'Обхват талии', 66, 40, 160);
const CHEST = F('chest', 'Обхват груди', 92, 48, 160);
const NECK = F('neck', 'Обхват шеи', 36, 22, 50);

// мерки тела в комплекте вводятся один раз, остальное — отдельно для каждой вещи
const BODY = new Set(['chest', 'waist', 'hips', 'neck', 'arm', 'wrist', 'head']);
function set(name, parts) {
  const keyOf = (id, key) => (BODY.has(key) ? key : `${id}_${key}`);
  return {
    group: 'Комплекты', name,
    get fields() {
      const all = new Map();
      for (const [id, title] of parts) for (const f of MODELS[id].fields)
        if (!all.has(keyOf(id, f.key))) all.set(keyOf(id, f.key), { ...f, key: keyOf(id, f.key), label: BODY.has(f.key) ? f.label : `${title}: ${f.label.toLowerCase()}` });
      return [...all.values()];
    },
    build: v => {
      const built = parts.map(([id, title]) => ({ title, ...MODELS[id].build(Object.fromEntries(MODELS[id].fields.map(f => [f.key, v[keyOf(id, f.key)]]))), id }));
      return {
        pieces: built.flatMap(b => b.pieces.map(p => ({ ...p, id: `${b.id}-${p.id}`, name: p.name.startsWith(b.title) ? p.name : `${b.title}: ${p.name}` }))),
        info: built.flatMap(b => b.info),
        steps: built.flatMap(b => b.steps.map(s => `${b.title}. ${s}`)),
        notions: [...new Set(built.map(b => b.notions))].join(', '),
      };
    },
  };
}

// ---------- построения ----------
const len = pts => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
const ribStrip = (id, name, length, width, count = 1) => ({ ...strip(id, name, length, width, count), material: 'rib' });

// брюки и шорты на резинке: половины переда и задней части, x = 0 — боковой шов
function trousers(v, short) {
  const H = v.hips + 8, W = H / 4, D = v.hips / 4 + 3, L = Math.max(D + 5, v.length);
  const leg = (id, name, ext, rise, shift, b) => {
    const cx = (W + ext) / 2, top = [W - shift, -rise], knee = (D + L) / 2;
    const along = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]) * (knee - a[1]) / (b[1] - a[1]);
    return piece(id, name, [
      [[[0, 0], top], 4], [[top, [W, D - 8]], 1.5], [bez([W, D - 8], [W, D], [W + ext, D]), 1.5],
      [[[W + ext, D], [cx + b / 2, L]], 1.5, L - D > 20 ? [along([W + ext, D], [cx + b / 2, L])] : []], [[[cx + b / 2, L], [cx - b / 2, L]], 3], [[[cx - b / 2, L], [0, D]], 1.5], [[[0, D], [0, 0]], 1.5, [D / 2]],
    ], { pair: true });
  };
  return {
    pieces: [leg('tf', short ? 'Шорты: перед' : 'Брюки: перед', v.hips / 20, 0, 0, v.hem / 2 - 1), leg('tb', short ? 'Шорты: зад' : 'Брюки: зад', v.hips / 10 + 1, 3, 2, v.hem / 2 + 1)],
    info: [`Резинка: ${Math.round(v.waist - 3)} см плюс 2 см на соединение.`],
    steps: ['Стачать шаговые и боковые швы каждой половины.', 'Вложить одну брючину в другую и стачать средний шов одной строчкой.',
      'Настрочить кулиску по верху и вдеть резинку.', 'Подшить низ.'],
    notions: 'бельевая резинка',
  };
}

// капюшон из двух половин: нижний край равен половине горловины
function hood(v, half) {
  const H = v.chest / 8 + 23, D = Math.max(half + 3, v.chest / 8 + 14);
  return piece('hood', 'Капюшон', [
    [[[0, H], [half, H - 1]], 1], [bez([half, H - 1], [D + 1, H - 6], [D, H * 0.5]), 1], [bez([D, H * 0.5], [D, 0], [0, 0]), 1], [[[0, 0], [0, H]], 3],
  ], { pair: true, count: 2 });
}

// плечевое изделие: x = 0 — середина, рукав подгоняется по длине проймы
function top(v, o) {
  const { sleeve, hem = null, name = '', over = null, neckline = 'rib', cuffs = false, band = false, deeper = 0, woven = false } = o;
  const w = (v.chest + v.ease) / 4, n = v.neck / 6 + 1.5 + (woven ? 0 : deeper / 4), slope = 4, hole = v.chest / 8 + 10 + deeper;
  const shoulder = Math.min(w - 2, v.chest / 8 + 7 + deeper / 2), bottom = hem ?? w, L = Math.max(hole + 10, v.length - (band ? 6 : 0));
  const armhole = bez([shoulder, slope], [shoulder - 1.5, hole], [w, hole]);
  const necks = [];
  // контрольная точка проймы — на трети её длины от подмышки; та же на окате
  const third = Math.round(len(armhole) / 3 * 10) / 10, side = Math.round((L - hole) / 2 * 10) / 10;
  const body = (id, label, depth, open) => {
    const curve = bez([0, depth], [n, depth], [n, 0]), x = open ? -over : 0;
    necks.push(len(curve));
    return piece(id, name + label, [
      ...(open && over ? [[[[x, depth], [0, depth]], 1]] : []),
      [curve, 1], [[[n, 0], [shoulder, slope]], 1], [armhole, 1, sleeve >= 8 ? [-third] : []], [[[w, hole], [bottom, L]], 1.5, [side]], [[[bottom, L], [x, L]], band ? 1 : 3],
      [[[x, L], [x, depth]], open ? 4 : 0],
    ], open ? { pair: true } : { fold: true });
  };
  const pieces = [body('back', 'Спинка', 2.5, false), body('front', over === null ? 'Перед' : 'Полочка', n + 2, over !== null)];
  const around = len(armhole), half = necks[0] + necks[1];
  if (sleeve >= 8) {
    const cap = Math.min(8, around * 0.4), curve = a => Array.from({ length: 31 }, (_, i) => [a * i / 30, cap * (1 - Math.cos(Math.PI * i / 30)) / 2]);
    let lo = 1, hi = around;
    for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2; if (len(curve(mid)) < around) lo = mid; else hi = mid; }
    const long = sleeve > 30, S = Math.max(cap + 3, sleeve - (cuffs ? 5 : 0)), wr = long ? Math.min(lo, v.chest / 16 + 5) : lo - 1.5;
    pieces.push(piece('sleeve', name + 'Рукав', [
      [curve(lo), 1, [0.05, -third]], [[[lo, cap], [wr, S]], 1], [[[wr, S], [0, S]], cuffs ? 1 : 2.5], [[[0, S], [0, 0]], 0],
    ], { fold: true, count: 2 }));
    if (cuffs) pieces.push(woven ? piece('cuff', name + 'Манжета', rect(Math.round(wr * 1.5 + 2), 12, 1), { count: 2 }) : ribStrip('cuff', name + 'Манжета', Math.round(wr * 1.7), 12, 2));
  } else if (o.binding !== false) pieces.push(ribStrip('arm', name + 'Обтачка проймы', Math.round(around * 2 * 0.9), 4, 2));
  if (neckline === 'rib') pieces.push(ribStrip('collar', name + 'Горловина', Math.round(half * 2 * 0.85), 5));
  if (neckline === 'stand') pieces.push(ribStrip('collar', name + 'Воротник-стойка', Math.round(half * 2 * 0.9), 12));
  if (neckline === 'collar') pieces.push(piece('collar', name + 'Воротник', rect(half + (over ?? 0), woven && deeper ? 12 : 7, 1, 1, 1, true), { fold: true, count: 2 }));
  if (neckline === 'hood') pieces.push(hood(v, half));
  if (band) pieces.push(ribStrip('band', name + 'Пояс', Math.round((bottom * 4 + (over ?? 0) * 2) * 0.85), 14));
  return { pieces };
}

const SEW = {
  knit: { info: ['Для трикотажа (кулирка, интерлок, футер).'], notions: 'трикотажные иглы' },
  steps: sleeve => ['Стачать плечевые швы.', sleeve >= 8 ? 'Втачать рукава в открытую пройму.' : 'Обработать проймы трикотажной обтачкой.', 'Стачать боковые швы и швы рукавов.',
    'Притачать горловину из кашкорсе, слегка растягивая.', 'Подшить низ двойной иглой.'],
};
const jersey = (v, o) => ({ ...top(v, o), ...SEW.knit, steps: SEW.steps(o.sleeve) });

function shirt(v) {
  return { ...top(v, { sleeve: v.sleeve, over: 1.5, neckline: 'collar', cuffs: true, woven: true, deeper: 2 }),
    info: ['Для тканей без растяжения: хлопок, лён, фланель.'], notions: 'пуговицы, дублерин для планки, воротника и манжет',
    steps: ['Продублировать и подвернуть планки полочек.', 'Стачать плечевые швы.', 'Стачать воротник, вывернуть, отстрочить и втачать в горловину.',
      'Втачать рукава, затем стачать боковые швы и швы рукавов одной строчкой.', 'Притачать манжеты.', 'Подшить низ, обметать петли, пришить пуговицы.'] };
}

function hoodie(v) {
  const g = top(v, { sleeve: v.sleeve, neckline: 'hood', cuffs: true, band: true, deeper: 3 });
  g.pieces.push(piece('pocket', 'Карман-кенгуру', [
    [[[0, 0], [(v.chest + v.ease) / 12 + 4, 0]], 1], [[[(v.chest + v.ease) / 12 + 4, 0], [(v.chest + v.ease) / 6, v.chest / 12]], 2.5],
    [[[(v.chest + v.ease) / 6, v.chest / 12], [(v.chest + v.ease) / 6, v.chest / 6 + 3]], 1], [[[(v.chest + v.ease) / 6, v.chest / 6 + 3], [0, v.chest / 6 + 3]], 1],
    [[[0, v.chest / 6 + 3], [0, 0]], 0],
  ], { fold: true }));
  return { ...g, info: ['Футер, манжеты и пояс из кашкорсе.'], notions: 'трикотажные иглы, шнур по желанию',
    steps: ['Настрочить карман на перед.', 'Стачать плечевые швы, втачать рукава, стачать боковые швы и швы рукавов.',
      'Стачать капюшон из двух пар деталей (верх и подклад), соединить по лицевому краю.', 'Втачать капюшон в горловину.', 'Притачать манжеты и пояс.'] };
}

function bomber(v) {
  return { ...top(v, { sleeve: v.sleeve, over: 0, neckline: 'stand', cuffs: true, band: true, deeper: 3 }),
    info: ['Плащёвка, джинса или плотный футер; воротник, манжеты и пояс из кашкорсе.'], notions: 'разъёмная молния, подклад по деталям спинки, полочек и рукавов',
    steps: ['Стачать плечевые швы, втачать рукава.', 'Стачать боковые швы и швы рукавов.', 'Так же сшить подклад.', 'Притачать воротник, манжеты и пояс из кашкорсе.',
      'Втачать молнию между верхом и подкладом, вывернуть и отстрочить.'] };
}

function coat(v) {
  const g = top(v, { sleeve: v.sleeve, hem: (v.chest + v.ease) / 4 + 4, over: 8, neckline: 'collar', woven: true, deeper: 4 });
  g.pieces.push(piece('pocket', 'Накладной карман', rect(v.chest / 8 + 6, v.chest / 8 + 8, 1, 4, 1), { pair: true }));
  return { ...g, info: ['Пальтовая ткань или плотная шерсть.'], notions: 'крупные пуговицы, дублерин, подклад по желанию',
    steps: ['Продублировать борта и воротник.', 'Настрочить карманы.', 'Стачать плечевые швы, втачать воротник.', 'Втачать рукава, стачать боковые швы и швы рукавов.',
      'Отвернуть подборта, подшить низ и рукава.', 'Обметать петли и пришить пуговицы.'] };
}

// брюки на притачном поясе с молнией: талия по мерке, сзади выше
function chinos(v) {
  const H = v.hips + 4, W = H / 4, D = v.hips / 4 + 3, L = Math.max(D + 5, v.length);
  const fw = Math.min(W, v.waist / 4 + 1), bw = Math.min(W, v.waist / 4 + 1.5);
  const leg = (id, name, ext, rise, b, waist, fly) => {
    const cx = (W + ext) / 2, side = W - waist;
    const center = fly ? [[[W, -rise], [W + 3.5, -rise], [W + 3.5, D - 11], [W, D - 8]], 1] : [[[W, -rise], [W, D - 8]], 1.5];
    return piece(id, name, [
      [[[side, 0], [W, -rise]], 1], center, [bez([W, D - 8], [W, D], [W + ext, D]), 1.5],
      [[[W + ext, D], [cx + b / 2, L]], 1.5], [[[cx + b / 2, L], [cx - b / 2, L]], 4], [[[cx - b / 2, L], [0, D]], 1.5],
      [bez([0, D], [0, D * 0.35], [side, 0]), 1.5],
    ], { pair: true });
  };
  return {
    pieces: [leg('cf', 'Брюки: перед', v.hips / 20, 0, v.hem / 2 - 1, fw, true), leg('cb', 'Брюки: зад', v.hips / 10 + 1, 3, v.hem / 2 + 1, bw, false),
      strip('belt', 'Пояс', Math.round(v.waist + 5), 8, 1)],
    info: ['Уступ на передней половине — припуск под молнию.'], notions: 'молния 16–18 см, пуговица, дублерин для пояса',
    steps: ['Стачать средний шов переда до низа молнии и втачать молнию по уступу.', 'Стачать средний шов задних половин.', 'Стачать боковые и шаговые швы.',
      'Притачать пояс, обметать петлю и пришить пуговицу.', 'Подшить низ.'],
  };
}

function robe(v) {
  const w = (v.chest + v.ease) / 4, n = v.neck / 6 + 2, hole = v.chest / 8 + 14, L = v.length, over = 12;
  return {
    pieces: [
      piece('back', 'Спинка', [[bez([0, 2.5], [n, 2.5], [n, 0]), 1], [[[n, 0], [w, 3]], 1.5], [[[w, 3], [w, L]], 1.5], [[[w, L], [0, L]], 3], [[[0, L], [0, 2.5]], 0]], { fold: true }),
      piece('front', 'Полочка', [[[[n, 0], [w, 3]], 1.5], [[[w, 3], [w, L]], 1.5], [[[w, L], [-over, L]], 3], [[[-over, L], [-over, 40]], 1], [[[-over, 40], [n, 0]], 1]], { pair: true }),
      piece('sleeve', 'Рукав', [[[[0, 0], [hole - 3, 0]], 1.5], [[[hole - 3, 0], [hole - 6, v.sleeve]], 1.5], [[[hole - 6, v.sleeve], [0, v.sleeve]], 3], [[[0, v.sleeve], [0, 0]], 0]], { fold: true, count: 2 }),
      strip('band', 'Планка-воротник', Math.round(L + 20), 12, 2), strip('belt', 'Пояс', 180, 10, 1),
    ],
    info: [], notions: 'нитки в тон',
    steps: ['Стачать плечевые швы.', 'Притачать рукава, совместив середину с плечевым швом.', 'Стачать боковые швы и швы рукавов.',
      'Стачать планку посередине спинки, сложить вдвое и притачать по бортам и горловине.', 'Подшить низ и рукава, стачать пояс.'],
  };
}

function panama(v) {
  const r = (v.head + 1) / (2 * Math.PI), R = r + v.brim;
  const circle = Array.from({ length: 73 }, (_, i) => [r * Math.cos(i * Math.PI / 36), r * Math.sin(i * Math.PI / 36)]);
  return {
    pieces: [
      piece('crown', 'Донышко', [[circle, 1]], { count: 2 }),
      piece('band', 'Тулья', rect((v.head + 1) / 2, 9, 1, 1, 1, true), { fold: true, count: 2 }),
      piece('brim', 'Поля', [[arc(R, 0, Math.PI), 1], [[[0, -R], [0, -r]], 0], [arc(r, Math.PI, 0), 1], [[[0, r], [0, R]], 0]], { fold: true, count: 2 }),
    ],
    info: ['Каждая деталь кроится из верха и из подклада.'], notions: 'дублерин для полей',
    steps: ['Сшить тулью в кольцо и притачать донышко.', 'Стачать поля по наружному краю, вывернуть, отстрочить.', 'Притачать поля к тулье.', 'Так же сшить подклад и соединить с верхом.'],
  };
}

// приблизительные мерки: женские 42–54 и детские по росту
const adult = (s, i) => [String(s), { label: `Размер ${s}`, height: 168, chest: 84 + 4 * i, waist: 66 + 4 * i, hips: 92 + 4 * i, neck: 35 + 0.5 * i, head: 56, arm: 58, wrist: 16 }];
const child = ([height, chest, waist, hips, neck, head, arm, wrist]) => [`h${height}`, { label: `Дети, рост ${height}`, height, chest, waist, hips, neck, head, arm, wrist }];
function sundress(v) {
  const w = (v.chest + v.ease) / 4, L = v.length, side = w + v.flare;
  const body = (id, name, top) => piece(id, name, [[bez([0, top + 2], [w * 0.7, top + 2], [w, top]), 4], [[[w, top], [side, L]], 1.5], [[[side, L], [0, L]], 3], [[[0, L], [0, top + 2]], 0]], { fold: true });
  return { pieces: [body('back', 'Спинка', 0), body('front', 'Перед', 0), strip('strap', 'Бретель', 45, 6, 2)], info: ['Длина считается от верхнего края на груди.'], notions: 'тонкая резинка для верха спинки',
    steps: ['Стачать боковые швы.', 'Подвернуть верх кулиской, в спинку вдеть резинку.', 'Сшить бретели, примерить и пришить.', 'Подшить низ.'] };
}

function waistcoat(v) {
  return { ...top(v, { sleeve: 0, over: 1.5, neckline: 'none', woven: true, deeper: 5, binding: false }), info: ['Верх и подклад кроятся по одним деталям.'], notions: 'подклад, пуговицы',
    steps: ['Стачать плечевые швы отдельно у верха и подклада.', 'Сложить верх с подкладом лицом к лицу, стачать борта, горловину, проймы и низ.', 'Вывернуть через боковой шов, стачать бока.', 'Обметать петли и пришить пуговицы.'] };
}

function beanie(v) {
  const w = v.head * 0.9 / 4, H = v.head / 4 + 6;
  return { pieces: [piece('cap', 'Шапка', [[bez([0, 0], [w, 0], [w, H * 0.55]), 1], [[[w, H * 0.55], [w, H]], 1], [[[w, H], [0, H]], 3], [[[0, H], [0, 0]], 0]], { fold: true, count: 2 })],
    info: ['Трикотаж, который тянется минимум в полтора раза.'], notions: 'трикотажная игла', steps: ['Стачать две детали по боковым швам и макушке.', 'Подвернуть низ и настрочить двойной иглой.'] };
}

const pouch = v => ({ pieces: [piece('out', 'Верх', rect(v.width + 2, v.height * 2, 1, 1, 1)), { ...piece('in', 'Подклад', rect(v.width + 2, v.height * 2, 1, 1, 1)), material: 'lining' }],
  info: [`Молния длиной ${Math.round(v.width + 2)} см.`], notions: 'молния, дублерин',
  steps: ['Продублировать верх.', 'Втачать молнию между верхом и подкладом по обоим коротким краям.', 'Открыть молнию, стачать боковые швы, вывернуть и зашить отверстие в подкладе.'] });

const backpack = v => ({ pieces: [piece('bag', 'Мешок', rect(v.width, v.height * 2 + 8, 1.5, 1, 1))], info: [`Нужно два шнура по ${Math.round(v.height * 4)} см.`], notions: 'шнур, два люверса',
  steps: ['Сложить деталь пополам, стачать бока, оставив сверху по 4 см под кулиску.', 'Подвернуть верх кулиской и отстрочить.', 'Вдеть шнуры навстречу и закрепить их в нижних углах.'] });

const scrunchie = v => ({ pieces: [strip('tube', 'Полоса', v.length, v.width, 1)], info: ['Резинка длиной 20 см.'], notions: 'резинка шириной 0,5–1 см',
  steps: ['Сложить полосу вдоль лицом внутрь и стачать.', 'Вывернуть, вдеть резинку и сшить её концы.', 'Спрятать резинку и зашить отверстие.'] });

const potholder = v => ({ pieces: [piece('square', 'Квадрат', rect(v.side, v.side, 0.5), { count: 2 }), strip('tape', 'Окантовка', v.side * 4 + 14, 5, 1)], info: ['Внутрь нужен теплоизолирующий слой по размеру квадрата.'], notions: 'хлопок, термоватин',
  steps: ['Сложить квадрат, прокладку и второй квадрат, простегать по диагоналям.', 'Обшить края косой полосой, оставив петельку.'] });

export const SIZES = Object.fromEntries([
  ...[42, 44, 46, 48, 50, 52, 54].map(adult),
  ...[[92, 52, 50, 54, 25, 50, 32, 12], [104, 56, 52, 58, 26, 52, 37, 12.5], [116, 60, 54, 63, 27, 53, 42, 13],
    [128, 64, 57, 69, 28, 54, 47, 13.5], [140, 70, 61, 76, 30, 55, 52, 14], [152, 78, 66, 85, 32, 56, 56, 15]].map(child),
]);

// мерки тела берутся из таблицы, длины изделия уменьшаются по росту
export function sizeValues(fields, size) {
  const s = SIZES[size];
  if (!s) return {};
  return Object.fromEntries(fields.flatMap(f => {
    if (BODY.has(f.key)) return [[f.key, s[f.key]]];
    if (/(^|_)(length|sleeve|hem)$/.test(f.key)) return [[f.key, Math.max(f.min, Math.round(f.def * s.height / 168))]];
    return [];
  }));
}

export const MODELS = {
  sun: { group: 'Юбки', name: 'Юбка-солнце', fields: [WAIST, F('length', 'Длина юбки', 55, 20, 100)], build: v => circle(v, 2) },
  half: { group: 'Юбки', name: 'Юбка-полусолнце', fields: [WAIST, F('length', 'Длина юбки', 60, 20, 110)], build: v => circle(v, 1) },
  gathered: {
    group: 'Юбки',
    name: 'Юбка-татьянка на резинке',
    fields: [WAIST, F('hips', 'Обхват бёдер', 92, 48, 180), F('length', 'Длина юбки', 60, 20, 110), F('fullness', 'Пышность, во сколько раз шире бёдер', 1.6, 1.2, 3)],
    build: v => {
      const w = v.hips * v.fullness / 4, make = (id, name) => piece(id, name, rect(w, v.length, 1.5, 4, 4, true), { fold: true });
      return { pieces: [make('front', 'Перед'), make('back', 'Спинка')], info: [`Резинка: ${Math.round(v.waist - 3)} см плюс 2 см на соединение.`],
        steps: ['Стачать боковые швы.', 'Подвернуть верх на 4 см и настрочить кулиску, оставив отверстие.', 'Вдеть резинку, сшить концы, закрыть отверстие.', 'Подшить низ.'],
        notions: 'бельевая резинка' };
    },
  },
  oversize: {
    group: 'Верх',
    name: 'Кофта оверсайз',
    fields: [F('chest', 'Обхват груди', 92, 48, 160), F('neck', 'Обхват шеи', 36, 22, 50), F('arm', 'Длина руки от плеча', 58, 28, 75),
      F('wrist', 'Обхват запястья', 16, 10, 26), F('length', 'Длина кофты', 62, 30, 90), F('ease', 'Свобода по груди', 30, 16, 60)],
    build: v => {
      const w = (v.chest + v.ease) / 4, n = v.neck / 6 + 1.5, slope = 4, hole = v.chest / 8 + 13, shoulder = v.chest / 8 + 7.5;
      const body = (id, name, depth) => piece(id, name, [
        [bez([0, depth], [n, depth], [n, 0]), 1], [[[n, 0], [w, slope]], 1], [[[w, slope], [w, hole]], 1],
        [[[w, hole], [w, v.length - 6]], 1], [[[w, v.length - 6], [0, v.length - 6]], 1], [[[0, v.length - 6], [0, depth]], 0],
      ], { fold: true });
      const top = hole - slope, len = Math.max(15, v.arm - Math.max(0, w - shoulder) - 6), low = Math.min(top, v.wrist / 2 + 5);
      const rib = (id, name, length, width, count) => ({ ...strip(id, name, length, width, count), material: 'rib' });
      return {
        pieces: [body('back', 'Спинка', 2.5), body('front', 'Перед', n + 1),
          piece('sleeve', 'Рукав', [[[[0, 0], [top, 0]], 1], [[[top, 0], [low, len]], 1], [[[low, len], [0, len]], 1], [[[0, len], [0, 0]], 0]], { fold: true, count: 2 }),
          rib('hem', 'Пояс', Math.round(w * 4 * 0.85), 14, 1), rib('cuff', 'Манжета', v.wrist + 2, 14, 2), rib('collar', 'Горловина', Math.round(v.neck * 1.15), 6, 1)],
        info: ['Шьётся из трикотажа (футер), манжеты, пояс и горловина — из кашкорсе.'],
        steps: ['Стачать плечевые швы.', 'Притачать рукава к открытой пройме, совместив середину с плечевым швом.', 'Стачать боковые швы и швы рукавов одной строчкой.',
          'Сложить полосы из кашкорсе вдвое, стачать в кольца и притачать, слегка растягивая.', 'Отстрочить припуски.'],
        notions: 'трикотажная игла, нитки в тон',
      };
    },
  },
  apron: {
    group: 'Для дома и аксессуары',
    name: 'Фартук с нагрудником',
    fields: [F('width', 'Ширина внизу', 70, 40, 100), F('length', 'Длина от груди', 85, 55, 120)],
    build: v => {
      const w = v.width / 2;
      return { pieces: [
        piece('body', 'Полотнище', [
          [[[0, 0], [13, 0]], 2], [bez([13, 0], [14, 26], [w, 32]), 2], [[[w, 32], [w, v.length]], 2],
          [[[w, v.length], [0, v.length]], 3], [[[0, v.length], [0, 0]], 0],
        ], { fold: true }),
        strip('neck', 'Бретель на шею', 60, 8, 1), strip('tie', 'Завязка', 80, 8, 2),
      ], info: [], steps: ['Подвернуть и отстрочить боковые, верхний и нижний срезы.', 'Сложить бретель и завязки вдоль, стачать, вывернуть и отстрочить.', 'Пришить бретель к нагруднику, завязки — по бокам.'], notions: 'нитки в тон' };
    },
  },
  shopper: {
    group: 'Для дома и аксессуары',
    name: 'Сумка-шопер',
    fields: [F('width', 'Ширина сумки', 40, 20, 70), F('height', 'Высота сумки', 42, 20, 70)],
    build: v => ({
      pieces: [piece('body', 'Стенка', rect(v.width, v.height, 1.5, 4, 1.5), { count: 1, pair: true }), strip('handle', 'Ручка', 65, 10, 2)],
      info: [], steps: ['Стачать стенки по бокам и низу, обработать срезы.', 'Подвернуть верх дважды по 2 см и отстрочить.', 'Сложить ручки вчетверо вдоль, отстрочить и пришить с отступом 10 см от боков.'], notions: 'плотные нитки',
    }),
  },
  trousers: { group: 'Брюки', name: 'Брюки на резинке', build: v => trousers(v, false),
    fields: [WAIST, F('hips', 'Обхват бёдер', 96, 48, 160), F('length', 'Длина по боку', 100, 30, 120), F('hem', 'Ширина брючины внизу (обхват)', 38, 18, 70)] },
  shorts: { group: 'Брюки', name: 'Шорты на резинке', build: v => trousers(v, true),
    fields: [WAIST, F('hips', 'Обхват бёдер', 96, 48, 160), F('length', 'Длина по боку', 45, 20, 70), F('hem', 'Обхват штанины внизу', 60, 28, 90)] },
  tee: { group: 'Верх', name: 'Футболка', build: v => jersey(v, { sleeve: v.sleeve }),
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 62, 28, 90), F('sleeve', 'Длина рукава', 20, 8, 65), F('ease', 'Свобода по груди', 8, 0, 40)] },
  longsleeve: { group: 'Верх', name: 'Лонгслив', build: v => jersey(v, { sleeve: v.sleeve }),
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 64, 28, 90), F('sleeve', 'Длина рукава', 58, 20, 75), F('ease', 'Свобода по груди', 6, 0, 40)] },
  tank: { group: 'Верх', name: 'Топ без рукавов', build: v => jersey(v, { sleeve: 0 }),
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 56, 25, 90), F('ease', 'Свобода по груди', 2, 0, 30)] },
  chinos: { group: 'Брюки', name: 'Брюки с поясом и молнией', build: chinos,
    fields: [WAIST, F('hips', 'Обхват бёдер', 96, 48, 160), F('length', 'Длина по боку', 100, 30, 120), F('hem', 'Ширина брючины внизу (обхват)', 36, 18, 60)] },
  shirt: { group: 'Верх', name: 'Рубашка', build: shirt,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 70, 30, 100), F('sleeve', 'Длина рукава', 60, 20, 75), F('ease', 'Свобода по груди', 14, 8, 40)] },
  hoodie: { group: 'Верх', name: 'Худи с капюшоном', build: hoodie,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 66, 30, 90), F('sleeve', 'Длина рукава', 60, 20, 75), F('ease', 'Свобода по груди', 20, 8, 50)] },
  bomber: { group: 'Верхняя одежда', name: 'Куртка-бомбер', build: bomber,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 62, 30, 90), F('sleeve', 'Длина рукава', 61, 20, 75), F('ease', 'Свобода по груди', 24, 14, 50)] },
  coat: { group: 'Верхняя одежда', name: 'Пальто прямое', build: coat,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 105, 45, 140), F('sleeve', 'Длина рукава', 62, 22, 75), F('ease', 'Свобода по груди', 22, 14, 50)] },
  dress: { group: 'Платья и халаты', name: 'Платье-трапеция', build: v => jersey(v, { sleeve: v.sleeve, hem: (v.chest + v.ease) / 4 + v.flare }),
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 98, 40, 140), F('sleeve', 'Длина рукава (0 — без рукавов)', 20, 0, 65), F('ease', 'Свобода по груди', 8, 0, 30), F('flare', 'Расклешение с каждой стороны четверти', 8, 0, 30)] },
  robe: { group: 'Платья и халаты', name: 'Халат-кимоно', build: robe,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 110, 45, 140), F('sleeve', 'Длина рукава от плеча', 40, 16, 60), F('ease', 'Свобода по груди', 26, 14, 50)] },
  panama: { group: 'Для дома и аксессуары', name: 'Панама', build: panama,
    fields: [F('head', 'Обхват головы', 56, 40, 64), F('brim', 'Ширина полей', 6, 3, 12)] },
  pillow: { group: 'Для дома и аксессуары', name: 'Наволочка с запахом',
    fields: [F('width', 'Ширина подушки', 50, 30, 90), F('height', 'Высота подушки', 70, 30, 90)],
    build: v => ({ pieces: [piece('case', 'Наволочка', rect(v.height, v.width * 2 + 20, 1.5, 3, 3))], info: [], notions: 'нитки в тон',
      steps: ['Подшить обе короткие стороны.', 'Сложить лицом внутрь с запахом 20 см.', 'Стачать боковые стороны, обработать и вывернуть.'] }) },
  sundress: { group: 'Платья и халаты', name: 'Сарафан на бретелях', build: sundress,
    fields: [CHEST, F('length', 'Длина от груди', 80, 30, 120), F('ease', 'Свобода по груди', 6, 0, 30), F('flare', 'Расклешение с каждой стороны четверти', 10, 0, 30)] },
  culottes: { group: 'Брюки', name: 'Широкие брюки-кюлоты', build: v => trousers(v, false),
    fields: [WAIST, F('hips', 'Обхват бёдер', 96, 48, 160), F('length', 'Длина по боку', 78, 30, 110), F('hem', 'Ширина брючины внизу (обхват)', 70, 30, 100)] },
  waistcoat: { group: 'Верх', name: 'Жилет на подкладке', build: waistcoat,
    fields: [CHEST, NECK, F('length', 'Длина от плеча', 58, 28, 90), F('ease', 'Свобода по груди', 12, 6, 30)] },
  beanie: { group: 'Для дома и аксессуары', name: 'Шапка из трикотажа', build: beanie, fields: [F('head', 'Обхват головы', 56, 40, 64)] },
  pouch: { group: 'Для дома и аксессуары', name: 'Косметичка на молнии', build: pouch, fields: [F('width', 'Ширина', 22, 10, 40), F('height', 'Высота', 16, 8, 30)] },
  backpack: { group: 'Для дома и аксессуары', name: 'Рюкзак-мешок', build: backpack, fields: [F('width', 'Ширина', 34, 20, 50), F('height', 'Высота', 42, 25, 55)] },
  scrunchie: { group: 'Для дома и аксессуары', name: 'Резинка для волос', build: scrunchie, fields: [F('length', 'Длина полосы', 55, 35, 80), F('width', 'Ширина полосы', 10, 6, 16)] },
  potholder: { group: 'Для дома и аксессуары', name: 'Прихватка', build: potholder, fields: [F('side', 'Сторона квадрата', 20, 15, 30)] },
  pyjama: set('Пижама', [['tee', 'Футболка'], ['trousers', 'Брюки']]),
  summer: set('Летний комплект', [['tank', 'Топ'], ['shorts', 'Шорты']]),
  sport: set('Спортивный костюм', [['oversize', 'Кофта'], ['trousers', 'Брюки']]),
  romantic: set('Топ и юбка', [['tank', 'Топ'], ['gathered', 'Юбка']]),
};

export function buildModel(id, params = {}) {
  const model = MODELS[id];
  if (!model) return null;
  const v = {}, notes = [];
  for (const f of model.fields) {
    const raw = Number(String(params[f.key] ?? f.def).replace(',', '.'));
    v[f.key] = Number.isFinite(raw) && String(params[f.key] ?? f.def).trim() !== '' ? Math.min(f.max, Math.max(f.min, raw)) : f.def;
    if (v[f.key] !== raw) notes.push(`«${f.label}»: считаю с ${String(v[f.key]).replace('.', ',')}.`);
  }
  return { title: model.name, notes, values: v, ...model.build(v) };
}

export function outlineSvg(pieces, stroke = 4) {
  let x = 0, h = 0;
  const body = pieces.map(p => {
    const xs = p.cut.map(q => q[0]), ys = p.cut.map(q => q[1]), dx = x - Math.min(...xs), dy = -Math.min(...ys);
    x += Math.max(...xs) - Math.min(...xs) + 40;
    h = Math.max(h, Math.max(...ys) - Math.min(...ys));
    const at = q => `${(q[0] + dx).toFixed(1)} ${(q[1] + dy).toFixed(1)}`;
    return `<path d="M${p.cut.map(at).join('L')}Z${(p.notches ?? []).map(([a, b]) => `M${at(a)}L${at([b[0] * 3 - a[0] * 2, b[1] * 3 - a[1] * 2])}`).join('')}"/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 ${x} ${h + 40}" fill="none" stroke="#fff" stroke-width="${stroke}">${body}</svg>`;
}

export const modelThumb = (id, params) => outlineSvg((buildModel(id, params) ?? buildModel('sun')).pieces, 6);
