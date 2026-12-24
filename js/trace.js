// Распознавание деталей: замкнутые контуры на светлом фоне → многоугольники.

function otsu(gray) {
  const hist = new Array(256).fill(0);
  for (const v of gray) hist[v]++;
  let sum = 0; hist.forEach((n, i) => { sum += n * i; });
  let wb = 0, sb = 0, best = 0, cut = 128;
  for (let t = 0; t < 256; t++) {
    wb += hist[t];
    const wf = gray.length - wb;
    if (!wb || !wf) continue;
    sb += t * hist[t];
    const v = wb * wf * (sb / wb - (sum - sb) / wf) ** 2;
    if (v > best) { best = v; cut = t; }
  }
  return cut;
}

// расширение (value = 1) или сужение (value = 0) маски на r пикселей, по осям раздельно
function morph(mask, w, h, r, value) {
  const pass = (src, horizontal) => {
    const out = src.slice(), lines = horizontal ? h : w, len = horizontal ? w : h;
    for (let l = 0; l < lines; l++) {
      const at = i => (horizontal ? l * w + i : i * w + l);
      let last = -1e9;
      for (let i = 0; i < len; i++) { if (src[at(i)] === value) last = i; if (i - last <= r) out[at(i)] = value; }
      last = 1e9;
      for (let i = len - 1; i >= 0; i--) { if (src[at(i)] === value) last = i; if (last - i <= r) out[at(i)] = value; }
    }
    return out;
  };
  return pass(pass(mask, true), false);
}

function flood(open, w, h, seeds, mark, label) {
  const stack = [];
  const push = i => { if (open(i) && !mark[i]) { mark[i] = label; stack.push(i); } };
  seeds.forEach(push);
  let count = 0;
  while (stack.length) {
    const i = stack.pop(), x = i % w;
    count++;
    if (x > 0) push(i - 1);
    if (x < w - 1) push(i + 1);
    if (i >= w) push(i - w);
    if (i < w * (h - 1)) push(i + w);
  }
  return count;
}

// обход границы области по соседям (алгоритм Мура)
function boundary(inside, start, w, h) {
  const around = [[-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1]];
  const has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(y * w + x);
  const sx = start % w, sy = Math.floor(start / w);
  const points = [[sx, sy]];
  let x = sx, y = sy, from = 0;
  for (let guard = 0; guard < w * h; guard++) {
    let found = false;
    for (let k = 1; k <= 8; k++) {
      const d = (from + k) % 8, nx = x + around[d][0], ny = y + around[d][1];
      if (!has(nx, ny)) continue;
      x = nx; y = ny; from = (d + 4) % 8; found = true;
      break;
    }
    if (!found || (x === sx && y === sy)) break;
    points.push([x, y]);
  }
  return points;
}

// упрощение ломаной (Дуглас — Пекер)
export function simplify(pts, eps) {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts.at(-1)], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  let far = 0, index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = Math.abs(dy * (pts[i][0] - a[0]) - dx * (pts[i][1] - a[1])) / len;
    if (d > far) { far = d; index = i; }
  }
  if (far <= eps) return [a, b];
  return [...simplify(pts.slice(0, index + 1), eps).slice(0, -1), ...simplify(pts.slice(index), eps)];
}

function find(ink, w, h, gap) {
  const closed = morph(ink, w, h, gap, 1);
  const outside = new Uint8Array(w * h), border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  flood(i => !closed[i], w, h, border, outside, 1);
  // всё, что не фон, возвращаем к исходной толщине
  const filled = morph(outside.map(v => (v ? 0 : 1)), w, h, gap, 0);
  const label = new Int32Array(w * h), found = [];
  for (let i = 0, n = 0; i < w * h; i++) {
    if (!filled[i] || label[i]) continue;
    const area = flood(j => filled[j], w, h, [i], label, ++n);
    if (area < w * h * 0.008) continue;
    const loop = boundary(j => label[j] === n, i, w, h);
    const half = loop.length >> 1;
    const poly = [...simplify(loop.slice(0, half + 1), 2.2).slice(0, -1), ...simplify([...loop.slice(half), loop[0]], 2.2).slice(0, -1)];
    for (let k = poly.length - 1; k >= 0 && poly.length > 3; k--) {
      const next = poly[(k + 1) % poly.length];
      if (Math.hypot(poly[k][0] - next[0], poly[k][1] - next[1]) < Math.max(w, h) * 0.012) poly.splice(k, 1);
    }
    const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    // сплошные буквы и тонкие черты не считаются деталями
    if (poly.length >= 3 && bw > w * 0.04 && bh > h * 0.04) found.push({ points: poly, area, frame: bw > w * 0.85 && bh > h * 0.85 && area > bw * bh * 0.96 });
  }
  return found;
}

// rgba — данные холста. Возвращает многоугольники в пикселях, крупные первыми.
export function detectPieces(rgba, w, h, gaps = [1, 3, 6, 10]) {
  const gray = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) gray[i] = (rgba[4 * i] * 3 + rgba[4 * i + 1] * 6 + rgba[4 * i + 2]) / 10;
  const cut = Math.min(otsu(gray), 215);
  let ink = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) ink[i] = gray[i] <= cut ? 1 : 0;
  let best = [];
  for (const gap of gaps) {
    let found = find(ink, w, h, gap);
    // рамка вокруг листа мешает увидеть детали внутри: стираем её и смотрим снова
    for (let peel = 0; peel < 2 && found.length === 1 && found[0].frame; peel++) {
      const xs = found[0].points.map(p => p[0]), ys = found[0].points.map(p => p[1]), m = Math.round(Math.max(w, h) * 0.012);
      const x0 = Math.min(...xs) + m, x1 = Math.max(...xs) - m, y0 = Math.min(...ys) + m, y1 = Math.max(...ys) - m;
      ink = ink.map((v, i) => (i % w > x0 && i % w < x1 && i / w > y0 && i / w < y1 ? v : 0));
      found = find(ink, w, h, gap);
    }
    const real = found.filter(f => !f.frame);
    if (real.length) found = real;
    const total = list => list.reduce((s, f) => s + f.area, 0);
    if (total(found) > total(best) * 1.15) best = found;
  }
  return best.sort((a, b) => b.area - a.area).slice(0, 12).map(f => f.points);
}
