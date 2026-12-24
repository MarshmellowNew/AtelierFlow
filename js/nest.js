// Плотная раскладка: профиль каждой детали по полосам 5 мм опускается на «рельеф» уже уложенных.
// Долевая не поворачивается: деталь можно только перевернуть сверху вниз (head-to-tail).
export const CELL = 5;
const PAD = 2; // зазор между деталями: 2 полосы = 10 мм

export function box(pts) {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { x0, y0, w: Math.max(...xs) - x0, h: Math.max(...ys) - y0 };
}

// Приводит контур к началу координат; flip — перевернуть сверху вниз.
export function normalize(pts, flip) {
  const b = box(pts);
  return { w: b.w, h: b.h, pts: pts.map(([x, y]) => [x - b.x0, flip ? b.y0 + b.h - y : y - b.y0]) };
}

function profile({ w, pts }) {
  const n = Math.max(1, Math.ceil(w / CELL - 1e-9));
  const top = new Array(n).fill(Infinity), bottom = new Array(n).fill(-Infinity);
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const lo = Math.min(a[0], b[0]), hi = Math.max(a[0], b[0]);
    for (let c = Math.max(0, Math.floor(lo / CELL) - 1); c < n && c * CELL <= hi; c++) {
      const l = Math.max(lo, c * CELL), r = Math.min(hi, (c + 1) * CELL);
      if (l > r) continue;
      const ys = hi - lo < 1e-9 ? [a[1], b[1]] : [l, r].map(x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]));
      top[c] = Math.min(top[c], ...ys);
      bottom[c] = Math.max(bottom[c], ...ys);
    }
  });
  return { n, top, bottom };
}

const permutations = a => a.length < 2 ? [a] : a.flatMap((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

// pieces: [{ id, outline, onFold }]. Деталь onFold всегда лежит у сгиба (x = 0).
export function nest(pieces, width, { rotate = true } = {}) {
  const variants = new Map(pieces.map(p => [p, (rotate && pieces.length <= 8 ? [false, true] : [false]).map(flip => {
    const shape = normalize(p.outline, flip);
    return { flip, shape, ...profile(shape) };
  })]));
  if (pieces.some(p => variants.get(p)[0].shape.w > width + 1e-6)) return null;
  const cols = Math.ceil(width / CELL);
  let best = null;

  // при пяти и более деталях переставляем только три крупнейшие, остальные заполняют место по убыванию
  const area = p => { const q = variants.get(p)[0].shape; return q.w * q.h; };
  const sorted = pieces.length > 4 ? [...pieces].sort((a, b) => area(b) - area(a)) : pieces;
  const head = pieces.length > 4 ? sorted.slice(0, 3) : sorted;
  for (const order of permutations(head).map(o => [...o, ...sorted.slice(head.length)])) {
    order.sort((a, b) => !!b.onFold - !!a.onFold);
    const walk = (i, sky, placed, length, flips) => {
      if (best && length > best.length + 1e-6) return;
      if (i === order.length) {
        if (!best || length < best.length - 1e-6 || flips < best.flips) best = { length, flips, placed };
        return;
      }
      const p = order[i];
      for (const v of variants.get(p)) {
        let spot = null;
        const last = p.onFold ? 0 : Math.floor((width - v.shape.w) / CELL + 1e-9);
        for (let x = 0; x <= last; x++) {
          let y = 0;
          for (let c = 0; c < v.n; c++) y = Math.max(y, (sky[x + c] ?? 0) - v.top[c]);
          if (!spot || y < spot.y - 1e-6) spot = { x, y };
        }
        const next = sky.slice();
        for (let c = -PAD; c < v.n + PAD; c++) {
          const k = spot.x + c;
          if (k < 0 || k >= cols) continue;
          let low = -Infinity;
          for (let d = Math.max(0, c - PAD); d <= Math.min(v.n - 1, c + PAD); d++) low = Math.max(low, v.bottom[d]);
          next[k] = Math.max(next[k], spot.y + low + PAD * CELL);
        }
        const x = spot.x * CELL, y = spot.y;
        const item = { id: p.id, name: p.name, x, y, w: v.shape.w, h: v.shape.h, flip: v.flip,
          outline: v.shape.pts.map(q => [q[0] + x, q[1] + y]) };
        walk(i + 1, next, [...placed, item], Math.max(length, y + v.shape.h), flips + v.flip);
      }
    };
    walk(0, new Array(cols).fill(0), [], 0, 0);
  }
  return best && { length: best.length, items: best.placed };
}
