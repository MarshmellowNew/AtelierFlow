// Расчёт основы прямой юбки. Номера шагов — по таблице «Построение прямой юбки» в ТЗ.
// Вход: мерки в см (обхваты ПОЛНЫЕ). Выход: см, ось x — от середины спинки к середине переда, y — вниз.

export const FIELDS = [
  // key, подпись, по умолчанию, мин, макс, обязательное
  ['waist', 'Обхват талии', 66, 40, 180, true],
  ['hips', 'Обхват бёдер', 88, 60, 200, true],
  ['floorSide', 'От талии до пола сбоку', 102, 60, 140, true],
  ['floorFront', 'От талии до пола спереди', 101, 60, 140, true],
  ['floorBack', 'От талии до пола сзади', 101.5, 60, 140, true],
  ['length', 'Длина юбки сбоку', 60, 30, 110, true],
  ['backLength', 'Спина до талии (Дтс2)', 40, 30, 55, false],
  ['easeW', 'Прибавка по талии Пт', 1, 0, 5, true],
  ['easeH', 'Прибавка по бёдрам Пб', 2, 0, 10, true],
  ['ventHeight', 'Высота шлицы от низа', 25, 10, 40, false],
];

export const DEFAULTS = Object.fromEntries(FIELDS.map(f => [f[0], f[2]]));
const LEN = { side: null, back: 13.5, front: 8.5 }; // середины диапазонов курса

// Расчёт всегда даёт чертёж: невозможные значения подстраиваются, а что изменено — пишется в notes.
export function calculate(input) {
  const m = { ...input }, notes = [];
  const say = t => notes.push(t);
  const ru = v => String(Math.round(v * 10) / 10).replace('.', ',');
  for (const [key, label, def, min, max, required] of FIELDS) {
    if (key === 'ventHeight') continue;
    let v = m[key];
    if (v === null || v === undefined || v === '' || !Number.isFinite(v)) {
      if (!required) continue;
      say(`«${label}» не заполнено, пока считаю с ${ru(def)} см.`); v = def;
    } else if (v < min || v > max) {
      v = Math.min(max, Math.max(min, v)); say(`«${label}»: считаю с ${ru(v)} см.`);
    }
    m[key] = v;
  }
  const st = m.waist / 2, sb = m.hips / 2;
  for (const key of ['floorFront', 'floorBack']) m[key] = Math.min(m.floorSide + 6, Math.max(m.floorSide - 6, m[key]));
  if (m.length > m.floorSide - 3) { m.length = m.floorSide - 3; say(`Длина не больше расстояния до пола: взял ${ru(m.length)} см.`); }
  const delta = m.floorSide - m.length;
  const lengthFront = m.floorFront - delta, lengthBack = m.floorBack - delta;
  const hipDepth = Math.min(m.backLength ? m.backLength / 2 - 2 : 19, Math.min(lengthFront, lengthBack, m.length) - 4);

  let width = sb + m.easeH;
  let total = width - (st + m.easeW);
  if (total < 0.5) {
    if (total < 0) { width = st + m.easeW; say('Талия не уже бёдер: расширил юбку по бёдрам под талию, вытачки не нужны.'); }
    total = 0;
  }
  const k = sb <= 48 ? 0 : sb <= 52 ? 0.5 : 1;
  const sideX = width / 2 - (total ? k : 0);
  const side = Math.min(8, 0.5 * total);
  let back = (total - side) * 0.7, front = (total - side) * 0.3;
  let gather = 0;
  const backLimit = m.stiff ? 3 : 4;
  const yBack = 0;                          // T
  const yHem = lengthBack;                  // 2
  const yFront = yHem - lengthFront;        // 5
  const ySide = yHem - m.length;            // 7
  const hipY = yBack + hipDepth;

  // Талия: квадратичная кривая от середины (касательная горизонтальна) к вершине бокового среза.
  // Обе вершины берутся на уровне Т2, чтобы боковые швы были равны.
  const quad = (p0, c, p1) => ({ p0, c, p1 });
  const endB = [sideX - side / 2, ySide], endF = [sideX + side / 2, ySide];
  const waistBack = quad([0, yBack], [endB[0] / 2, yBack], endB);
  const waistFront = quad([width, yFront], [(width + endF[0]) / 2, yFront], endF);
  const yOn = (q, x) => { // y кривой при заданном x (x вдоль кривой монотонен и линеен по t)
    const t = (x - q.p0[0]) / (q.p1[0] - q.p0[0]);
    return (1 - t) ** 2 * q.p0[1] + 2 * t * (1 - t) * q.c[1] + t ** 2 * q.p1[1];
  };

  // Число вытачек растёт вместе с раствором; что не помещается, уходит в лёгкую сборку под пояс.
  const darts = (total, limit, center, sideEnd, curve, len, panel) => {
    if (total < 0.2) return [];
    const span = Math.abs(sideEnd - center), dir = Math.sign(sideEnd - center);
    const room = Math.max(0, span - 3.5);
    let n = Math.min(4, Math.ceil(total / limit - 1e-9));
    while (n > 1 && total + 1.2 * n > room) n--;
    const each = Math.min(total / n, limit * 1.3, room / n);
    if (total - each * n > 0.05) { gather += total - each * n; }
    const even = Array.from({ length: n }, (_, i) => center + dir * span * (i + 1) / (n + 1));
    let axes = even;
    if (n <= 2) {
      const first = center + (sideX - center) * 0.4;
      const book = n === 1 ? [first] : [first, (first + sideEnd) / 2];
      if (n === 1 || Math.abs(book[1] - book[0]) >= each + 1) axes = book;
    }
    return axes.map(x => {
      const a = [x - each / 2, yOn(curve, x - each / 2)], b = [x + each / 2, yOn(curve, x + each / 2)];
      const y = yOn(curve, x) + Math.min(len, Math.max(5, hipDepth - 2));
      const ax = ((b[0] ** 2 + b[1] ** 2) - (a[0] ** 2 + a[1] ** 2) - 2 * y * (b[1] - a[1])) / (2 * (b[0] - a[0]));
      return { panel, width: each, length: len, axis: x, a, b, apex: [ax, y] };
    });
  };
  const backDarts = darts(back, backLimit, 0, endB[0], waistBack, LEN.back, 'back');
  const frontDarts = darts(front, 2, width, endF[0], waistFront, LEN.front, 'front');
  if (backDarts.length > 2 || frontDarts.length > 2) say('Талия намного уже бёдер: добавил вытачки, чтобы каждая осталась аккуратной.');
  if (gather > 0.05) say(`Ещё ${ru(gather)} см на каждой половине слегка присоберите при притачивании пояса.`);

  // силуэт: на сколько низ шире (+) или уже (−) бёдер с каждой стороны бокового шва
  const flare = m.shape === 'aline' ? 6 : m.shape === 'pencil' ? -Math.min(2, sideX * 0.1) : 0;
  const yZip = Math.min(yBack + 18, yHem - 6);
  let vent = !!m.vent || m.shape === 'pencil';
  let ventHeight = Number.isFinite(m.ventHeight) && m.ventHeight ? Math.min(40, Math.max(8, m.ventHeight)) : 25;
  const highest = yHem - Math.max(yZip, hipY) - 3;
  if (vent && highest < 8) { vent = false; say('Юбка короткая, шлица не нужна: шаг и так свободный.'); }
  if (vent && ventHeight > highest) { ventHeight = Math.floor(highest); say(`Шлицу сделал высотой ${ventHeight} см: выше нельзя из-за молнии и бёдер.`); }
  if (m.shape === 'pencil' && vent && !m.vent) say('Зауженной юбке нужна шлица для шага, добавил её.');
  const yVent = yHem - ventHeight;
  const sideLen = Math.min(hipY - ySide, 20) || hipY - ySide;
  return {
    ok: true, errors: [], warnings: notes, length: m.length, vent, ventHeight, yVent, yZip, flare, gather,
    st, sb, easeW: m.easeW, delta, lengthFront, lengthBack, hipDepth, k, width, sideX, total,
    side, back, front, sideDartLength: Math.max(sideLen, hipDepth * 0.8),
    yBack, yFront, ySide, yHem, hipY,
    waistBack, waistFront, darts: [...backDarts, ...frontDarts],
    belt: { length: 2 * (st + m.easeW) + 3, width: 3 },
  };
}
