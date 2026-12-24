// Лекала: контуры деталей в миллиметрах и эквидистанта с разными припусками.
export const ALLOWANCE = { waist: 10, side: 15, hem: 40, center: 20, vent: 50, fold: 0, belt: 10 };
const STEPS = 40;

const bez = (pts, n = STEPS) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n;
  let p = pts;
  while (p.length > 1) p = p.slice(1).map((q, j) => [p[j][0] + (q[0] - p[j][0]) * t, p[j][1] + (q[1] - p[j][1]) * t]);
  return p[0];
});

// Боковой срез: выпуклая кривая от талии до конца боковой вытачки, дальше прямая вниз.
function sideEdge(c, dir) {
  const x0 = c.sideX + dir * c.side / 2, y0 = c.ySide, yEnd = y0 + c.sideDartLength;
  const curve = bez([[x0, y0], [x0 - dir * c.side / 2 * 0.6, y0 + c.sideDartLength * 0.35],
    [c.sideX, yEnd - c.sideDartLength * 0.35], [c.sideX, yEnd]]);
  return [...curve, [c.sideX - dir * (c.flare || 0), c.yHem]];
}

export function polylineLength(p) {
  return p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
}

const area = pts => pts.reduce((s, p, i) => { const q = pts[(i + 1) % pts.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

// edges: [{pts, d}] по кругу. Возвращает контур с припусками.
export function offsetOutline(edges) {
  const segs = [];
  for (const { pts, d } of edges)
    for (let i = 1; i < pts.length; i++)
      if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 1e-6) segs.push({ a: pts[i - 1], b: pts[i], d });
  const sign = area(segs.map(s => s.a)) > 0 ? 1 : -1;
  const moved = segs.map(({ a, b, d }) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const nx = sign * dy / l * d, ny = -sign * dx / l * d;
    return { a: [a[0] + nx, a[1] + ny], b: [b[0] + nx, b[1] + ny] };
  });
  const out = [];
  moved.forEach((s, i) => {
    const prev = moved[(i + moved.length - 1) % moved.length];
    const r = [prev.b[0] - prev.a[0], prev.b[1] - prev.a[1]], q = [s.b[0] - s.a[0], s.b[1] - s.a[1]];
    const den = r[0] * q[1] - r[1] * q[0];
    if (Math.abs(den) > 1e-6 * Math.hypot(...r) * Math.hypot(...q)) {
      const t = ((s.a[0] - prev.a[0]) * q[1] - (s.a[1] - prev.a[1]) * q[0]) / den;
      const x = [prev.a[0] + r[0] * t, prev.a[1] + r[1] * t];
      const corner = segs[i].a;
      if (Math.hypot(x[0] - corner[0], x[1] - corner[1]) < 120) { out.push(x); return; }
    }
    out.push(prev.b, s.a);
  });
  return out;
}

export function buildPieces(c, { splitBelt = false } = {}) {
  const mm = p => [p[0] * 10, p[1] * 10];
  const edge = (pts, d) => ({ pts: pts.map(mm), d });
  const waist = q => bez([q.p0, q.c, q.p1]);
  const dartLines = panel => c.darts.filter(d => d.panel === panel).map(d => [d.a, d.apex, d.b].map(mm));

  const make = (id, name, quantity, edges, extra) => ({
    id, name, quantity, edges, net: edges.flatMap(e => e.pts), cut: offsetOutline(edges), ...extra,
  });

  const back = make('back', 'Заднее полотнище', '2 детали', [
    edge(waist(c.waistBack), ALLOWANCE.waist),
    edge(sideEdge(c, -1), ALLOWANCE.side),
    edge([[c.sideX + (c.flare || 0), c.yHem], [0, c.yHem]], ALLOWANCE.hem),
    ...(c.vent
      ? [edge([[0, c.yHem], [0, c.yVent]], ALLOWANCE.vent), edge([[0, c.yVent], [0, c.yBack]], ALLOWANCE.center)]
      : [edge([[0, c.yHem], [0, c.yBack]], ALLOWANCE.center)]),
  ], {
    darts: dartLines('back'),
    hip: [[0, c.hipY], [c.sideX, c.hipY]].map(mm),
    grain: [[c.sideX * 0.9, c.hipY + 5], [c.sideX * 0.9, c.yHem - 6]].map(mm),
    label: mm([c.sideX * 0.08, c.hipY + 4]),
    notches: [[0, c.hipY], [c.sideX, c.hipY], [0, c.yZip], ...(c.vent ? [[0, c.yVent]] : [])].map(mm),
    marks: [{ at: mm([0.8, c.yZip + 0.2]), text: 'конец молнии' }, ...(c.vent ? [{ at: mm([0.8, c.yVent + 0.2]), text: 'верх шлицы' }] : [])],
    edgeNote: { at: mm([3.2, c.hipY + 12]), text: 'Середина спинки: шов с молнией' },
  });

  const front = make('front', 'Переднее полотнище', '1 деталь со сгибом', [
    edge(sideEdge(c, 1).slice().reverse(), ALLOWANCE.side),
    edge(waist(c.waistFront).slice().reverse(), ALLOWANCE.waist),
    edge([[c.width, c.yFront], [c.width, c.yHem]], ALLOWANCE.fold),
    edge([[c.width, c.yHem], [c.sideX - (c.flare || 0), c.yHem]], ALLOWANCE.hem),
  ], {
    darts: dartLines('front'),
    hip: [[c.sideX, c.hipY], [c.width, c.hipY]].map(mm),
    grain: [[c.sideX + (c.width - c.sideX) * 0.9, c.hipY + 5], [c.sideX + (c.width - c.sideX) * 0.9, c.yHem - 6]].map(mm),
    label: mm([c.sideX + 2, c.hipY + 4]),
    notches: [[c.sideX, c.hipY]].map(mm),
    edgeNote: { at: mm([c.width - 1.4, c.hipY + 12]), text: 'Сгиб ткани — не разрезать' },
  });

  // метки пояса от середины спинки: бок, середина переда, бок, середина спинки (дальше запас на застёжку)
  const backWaist = c.sideX - c.side / 2 - c.back, half = c.st + c.easeW;
  const marks = [backWaist, half, 2 * half - backWaist, 2 * half].map(v => v * 10);
  const L = c.belt.length * 10, W = c.belt.width * 20; // пояс складывается вдвое
  // часть пояса от from до to (мм от середины спинки); allowance 10 мм по всем срезам
  const strip = (id, name, from, to) => {
    const h = to - from;
    return make(id, name, '1 деталь', [
      { pts: [[0, 0], [W, 0]], d: ALLOWANCE.belt }, { pts: [[W, 0], [W, h]], d: ALLOWANCE.belt },
      { pts: [[W, h], [0, h]], d: ALLOWANCE.belt }, { pts: [[0, h], [0, 0]], d: ALLOWANCE.belt },
    ], {
      darts: [], hip: [[W / 2, 0], [W / 2, h]], hipName: 'сгиб',
      grain: [[W * 0.78, Math.min(60, h / 5)], [W * 0.78, h - Math.min(60, h / 5)]], label: [8, 20], vertical: true,
      notches: marks.filter(y => y > from + 1 && y < to - 1).flatMap(y => [[0, y - from], [W, y - from]]),
    });
  };
  // шов в боку: из двух боковых меток та, при которой длинная часть короче
  const cutAt = [marks[0], marks[2]].sort((a, b) => Math.max(a, L - a) - Math.max(b, L - b))[0];
  const belt = splitBelt
    ? [strip('belt', 'Пояс, часть 1', 0, cutAt), strip('belt2', 'Пояс, часть 2', cutAt, L)]
    : [strip('belt', 'Пояс', 0, L)];
  return [back, front, ...belt];
}

export function bounds(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

// Раскладывает детали в ряд на общем листе.
export function layout(pieces, gap = 15) {
  let x = 0;
  const placed = pieces.map(p => {
    const b = bounds(p.cut), dx = x - b.x0, dy = -b.y0;
    x += b.x1 - b.x0 + gap;
    const move = q => [q[0] + dx, q[1] + dy];
    return {
      ...p, cut: p.cut.map(move), net: p.net.map(move), darts: p.darts.map(l => l.map(move)),
      hip: p.hip.map(move), grain: p.grain.map(move), label: move(p.label), notches: p.notches.map(move),
      edgeNote: p.edgeNote && { ...p.edgeNote, at: move(p.edgeNote.at) },
      marks: p.marks?.map(m => ({ ...m, at: move(m.at) })),
    };
  });
  const all = bounds(placed.flatMap(p => p.cut));
  return { pieces: placed, width: all.x1, height: all.y1 };
}
