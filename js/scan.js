// Распознавание схемы с клетчатого листа. Чистые функции над пикселями RGBA.

// Перспектива: отображение квадрата 1×1 в четырёхугольник [лв, пв, пн, лн] (Heckbert).
export function homography([[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x2, dx2 = x3 - x2, dx3 = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, dy3 = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1 || 1e-9;
  const g = (dx3 * dy2 - dx2 * dy3) / det, h = (dx1 * dy3 - dx3 * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3;
  return (u, v) => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w]; };
}

export const SIDE = 24;
// клетка, выпрямленная в квадрат SIDE × SIDE (RGB)
export function cellPatch(image, map, cols, rows, x, y) {
  const out = new Uint8ClampedArray(SIDE * SIDE * 3), { data, width, height } = image;
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const [px, py] = map((x + (i + 0.5) / SIDE) / cols, (y + (j + 0.5) / SIDE) / rows);
    const k = (Math.min(height - 1, Math.max(0, Math.round(py))) * width + Math.min(width - 1, Math.max(0, Math.round(px)))) * 4;
    out.set([data[k], data[k + 1], data[k + 2]], (j * SIDE + i) * 3);
  }
  return out;
}

const luma = (p, i) => 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
const MARGIN = 4; // края клетки заняты линиями сетки

// Знак ручкой: 0 пусто, 'v' палочка, 'h' черта или точка, 'o' кружок, '/' и '\' наклонные.
export function classify(patch) {
  const grey = [];
  for (let i = 0; i < SIDE * SIDE; i++) grey.push(luma(patch, i * 3));
  const paper = [...grey].sort((a, b) => a - b)[Math.floor(grey.length * 0.8)];
  const limit = paper - Math.max(35, paper * 0.22), dots = [];
  const inner = SIDE - 2 * MARGIN;
  // строка или столбец, залитые почти целиком у самого края, — это линия сетки
  const dark = (i, j) => grey[j * SIDE + i] < limit;
  const line = new Set();
  const rowsDark = [], colsDark = [];
  for (let k = MARGIN; k < SIDE - MARGIN; k++) {
    let row = 0, col = 0;
    for (let t = MARGIN; t < SIDE - MARGIN; t++) { row += dark(t, k); col += dark(k, t); }
    rowsDark[k] = row / inner; colsDark[k] = col / inner;
  }
  const side = k => k < MARGIN + 5 || k >= SIDE - MARGIN - 5; // в середине клетки линии сетки не бывает
  for (let k = MARGIN; k < SIDE - MARGIN; k++) if (side(k)) for (const [mark, share] of [['r', rowsDark], ['c', colsDark]])
    if (share[k] > 0.93) for (const n of [k - 1, k, k + 1]) if (share[n] > 0.4) line.add(mark + n);
  for (let j = MARGIN; j < SIDE - MARGIN; j++) for (let i = MARGIN; i < SIDE - MARGIN; i++)
    if (dark(i, j) && !line.has(`r${j}`) && !line.has(`c${i}`)) dots.push([i, j]);
  if (dots.length < 6) return 0;
  const cx = dots.reduce((a, p) => a + p[0], 0) / dots.length, cy = dots.reduce((a, p) => a + p[1], 0) / dots.length;
  let xx = 0, yy = 0, xy = 0;
  for (const [x, y] of dots) { xx += (x - cx) ** 2; yy += (y - cy) ** 2; xy += (x - cx) * (y - cy); }
  xx /= dots.length; yy /= dots.length; xy /= dots.length;
  const mid = (xx + yy) / 2, dev = Math.hypot((xx - yy) / 2, xy), big = mid + dev, small = Math.max(0.01, mid - dev);
  if (big / small > 3.5 && big > 5) {
    const angle = Math.atan2(2 * xy, xx - yy) / 2 * 180 / Math.PI; // y вниз
    if (Math.abs(angle) < 24) return 'h';
    if (Math.abs(angle) > 66) return 'v';
    return angle < 0 ? '/' : '\\';
  }
  const xs = dots.map(p => p[0]), ys = dots.map(p => p[1]);
  const w = Math.max(...xs) - Math.min(...xs) + 1, h = Math.max(...ys) - Math.min(...ys) + 1;
  const r = Math.min(w, h) / 2, mx = (Math.max(...xs) + Math.min(...xs)) / 2, my = (Math.max(...ys) + Math.min(...ys)) / 2;
  const centre = dots.filter(([x, y]) => Math.hypot(x - mx, y - my) < r * 0.45).length;
  if (r >= 3.5 && centre < dots.length * 0.05) return 'o';
  return 'h';
}

// решение системы линейных уравнений методом Гаусса
function solve(m, v) {
  const n = v.length;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
    [m[i], m[p]] = [m[p], m[i]]; [v[i], v[p]] = [v[p], v[i]];
    if (Math.abs(m[i][i]) < 1e-12) return null;
    for (let r = 0; r < n; r++) if (r !== i) {
      const k = m[r][i] / m[i][i];
      for (let c = i; c < n; c++) m[r][c] -= k * m[i][c];
      v[r] -= k * v[i];
    }
  }
  return v.map((x, i) => x / m[i][i]);
}

// Подтягивает углы к нарисованным линиям сетки, так что ставить их можно примерно.
// Вдоль каждой линии ищем тёмную полоску поперёк неё и по всем найденным точкам заново строим перспективу.
export function snapGrid(image, corners, cols, rows) {
  const { data, width, height } = image;
  const at = (x, y) => {
    const k = (Math.min(height - 1, Math.max(0, Math.round(y))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))) * 4;
    return 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
  };
  const size = Math.hypot(width, height);
  const cell = Math.min(Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]) / cols,
    Math.hypot(corners[3][0] - corners[0][0], corners[3][1] - corners[0][1]) / rows);
  const d = Math.max(2, cell * 0.08), reach = cell * 0.4, along = 40;
  let best = corners;
  for (let round = 0; round < 3; round++) {
    const map = homography(best), found = [];
    for (const [n, vertical] of [[cols, true], [rows, false]]) for (let i = 0; i <= n; i++) for (let t = 0; t < along; t++) {
      const s = (t + 0.5) / along, u = i / n;
      const point = q => (vertical ? map(q, s) : map(s, q));
      const [x, y] = point(u), [ax, ay] = point(u + 0.01);
      const len = Math.hypot(ax - x, ay - y) || 1, nx = (ax - x) / len, ny = (ay - y) / len;
      let top = 14, off = null;
      for (let o = -reach; o <= reach; o++) {
        const px = x + nx * o, py = y + ny * o;
        const ridge = Math.min(at(px - nx * d, py - ny * d), at(px + nx * d, py + ny * d)) - at(px, py);
        if (ridge > top) { top = ridge; off = o; }
      }
      if (off !== null) found.push({ x: (x + nx * off) / size, y: (y + ny * off) / size, u, vertical });
    }
    if (found.length < 8 * (cols + rows)) return best;
    // обратная перспектива (пиксель → клетка) по наименьшим квадратам с отбрасыванием промахов
    let keep = found, h = null;
    for (const tolerance of [0.25, 0.12, 0.06, 0.04]) {
      const m = Array.from({ length: 8 }, () => new Array(8).fill(0)), v = new Array(8).fill(0);
      for (const p of keep) {
        const row = p.vertical ? [p.x, p.y, 1, 0, 0, 0, -p.u * p.x, -p.u * p.y] : [0, 0, 0, p.x, p.y, 1, -p.u * p.x, -p.u * p.y];
        for (let i = 0; i < 8; i++) { v[i] += row[i] * p.u; for (let j = 0; j < 8; j++) m[i][j] += row[i] * row[j]; }
      }
      h = solve(m, v);
      if (!h) return best;
      const next = found.filter(p => {
        const w = h[6] * p.x + h[7] * p.y + 1;
        const got = p.vertical ? (h[0] * p.x + h[1] * p.y + h[2]) / w : (h[3] * p.x + h[4] * p.y + h[5]) / w;
        return Math.abs(got - p.u) * (p.vertical ? cols : rows) < tolerance;
      });
      if (next.length < 4 * (cols + rows)) break;
      keep = next;
    }
    const [a, b, c, e, f, g, i, j] = h;
    const moved = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => {
      const sol = solve([[a - u * i, b - u * j], [e - v * i, f - v * j]], [u - c, v - g]);
      return sol && [sol[0] * size, sol[1] * size];
    });
    if (moved.some((p, k) => !p || Math.hypot(p[0] - corners[k][0], p[1] - corners[k][1]) > cell * 0.6)) return best;
    best = moved;
  }
  return best;
}

// Сколько клеток между отмеченными углами: ищем наибольшее число равных долей, на границах которых лежат тёмные линии.
export function countCells(image, corners) {
  const { data, width, height } = image, map = homography(corners), size = 600, across = 80;
  const at = (u, v) => {
    const [x, y] = map(u, v);
    const k = (Math.min(height - 1, Math.max(0, Math.round(y))) * width + Math.min(width - 1, Math.max(0, Math.round(x)))) * 4;
    return 0.299 * data[k] + 0.587 * data[k + 1] + 0.114 * data[k + 2];
  };
  const axis = vertical => {
    // профиль: доля точек поперёк листа, где здесь тёмная узкая полоска
    const profile = new Float64Array(size + 1);
    // отступ в стороны от линии: не меньше 2,5 пикселя снимка, иначе на мелком фото он остаётся внутри самой линии
    const [a0, a1] = [map(0, 0), vertical ? map(1, 0) : map(0, 1)];
    const d = Math.max(3 / size, 2.5 / Math.max(1, Math.hypot(a1[0] - a0[0], a1[1] - a0[1])));
    for (let i = 0; i <= size; i++) {
      const p = -0.04 + 1.08 * i / size;
      let hits = 0;
      for (let t = 0; t < across; t++) {
        const q = 0.02 + 0.96 * (t + 0.5) / across;
        const read = o => (vertical ? at(p + o, q) : at(q, p + o));
        if (Math.min(read(-d), read(d)) - read(0) > 10) hits++;
      }
      profile[i] = hits / across;
    }
    const value = p => {
      const i = Math.round((p + 0.04) / 1.08 * size);
      return Math.max(...[-3, -2, -1, 0, 1, 2, 3].map(o => profile[i + o] ?? 0));
    };
    const scores = [];
    for (let n = 2; n <= 80; n++) {
      let best = 0;
      for (let a = -0.03; a <= 0.0301; a += 0.005) for (let b = 0.97; b <= 1.0301; b += 0.005) {
        let sum = 0;
        for (let k = 0; k <= n; k++) sum += value(a + (b - a) * k / n);
        best = Math.max(best, sum / (n + 1));
      }
      scores[n] = best;
    }
    const top = Math.max(...scores.slice(2));
    if (top < 0.55) return null; // неуверенный ответ хуже, чем никакого
    for (let n = 80; n >= 2; n--) if (scores[n] >= top * 0.82) return n;
    return null;
  };
  return { cols: axis(true), rows: axis(false) };
}

const SIGN = { v: 0, h: 1, o: 2, '/': 3, '\\': 4 };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

// средний цвет середины клетки (медиана по каналам)
function middle(patch) {
  const ch = [[], [], []];
  for (let j = 7; j < SIDE - 7; j++) for (let i = 7; i < SIDE - 7; i++) for (let k = 0; k < 3; k++) ch[k].push(patch[(j * SIDE + i) * 3 + k]);
  return ch.map(c => c.sort((a, b) => a - b)[c.length >> 1]);
}

// не больше четырёх цветов: самые непохожие берутся за основу, близкие сливаются
function palette(colors) {
  const centres = [colors.reduce((a, b) => (a[0] + a[1] + a[2] >= b[0] + b[1] + b[2] ? a : b))];
  while (centres.length < 4) {
    let far = null, best = 60;
    for (const c of colors) { const d = Math.min(...centres.map(m => dist(m, c))); if (d > best) { best = d; far = c; } }
    if (!far) break;
    centres.push(far);
  }
  for (let pass = 0; pass < 6; pass++) {
    const sum = centres.map(() => [0, 0, 0, 0]);
    for (const c of colors) {
      const k = nearest(centres, c);
      sum[k][0] += c[0]; sum[k][1] += c[1]; sum[k][2] += c[2]; sum[k][3]++;
    }
    sum.forEach((s, k) => { if (s[3]) centres[k] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]]; });
  }
  return centres;
}
const nearest = (centres, c) => centres.reduce((best, m, k) => (dist(m, c) < dist(centres[best], c) ? k : best), 0);

// mode: 'signs' | 'colors'; empty: что означает пустая клетка в режиме знаков (0 лицевая, 1 изнаночная)
export function scanChart(image, corners, cols, rows, { mode = 'signs', empty = 0 } = {}) {
  const map = homography(corners), patches = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) patches.push(cellPatch(image, map, cols, rows, x, y));
  if (mode === 'colors') {
    const colors = patches.map(middle), centres = palette(colors);
    const cells = colors.map(c => nearest(centres, c));
    return { cells, colors: centres.map(hex), found: centres.length };
  }
  const signs = patches.map(classify);
  return { cells: signs.map(s => 10 * (s === 0 ? empty : SIGN[s])), colors: null, found: signs.filter(s => s !== 0).length };
}
