// Многолистовой PDF: выбор размера по слоям и склейка листов в одно полотно.

const SERVICE = /grid|mark|info|text|label|сетк|метк/i;
const SIZE = /^\s*((x{0,4}[sl]|m)(\s*\/\s*(x{0,4}[sl]|m))?|(size|размер|р\.?)?\s*\d{1,3}(\s*[-/]\s*\d{1,3})?|one size)\s*$/i;

// положение листа по подписям у краёв рамки: снизу и справа — свой номер, сверху и слева — соседа
export function tilePosition(labels, frame) {
  let row = null, col = null;
  const near = (a, b) => Math.abs(a - b) < 30;
  for (const { str, x, y } of labels) {
    const m = str.match(/^([A-Z])(\d{1,2})$/);
    if (!m) continue;
    const r = m[1].charCodeAt(0) - 65, c = Number(m[2]) - 1;
    if (near(y, frame.y + frame.h) || near(x, frame.x + frame.w)) return { row: r, col: c };
    if (near(y, frame.y)) { row = r + 1; col = c; }
    else if (near(x, frame.x)) { row = r; col = c + 1; }
  }
  return row === null ? null : { row, col };
}

// самые крайние длинные линии страницы — это рамка листа
export function findFrame(rgba, w, h) {
  const dark = (x, y) => rgba[4 * (y * w + x)] < 160;
  const xs = [], ys = [];
  for (let x = 0; x < w; x++) { let n = 0; for (let y = 0; y < h; y++) n += dark(x, y); if (n > h * 0.6) xs.push(x); }
  for (let y = 0; y < h; y++) { let n = 0; for (let x = 0; x < w; x++) n += dark(x, y); if (n > w * 0.6) ys.push(y); }
  if (xs.length < 2 || ys.length < 2 || xs.at(-1) - xs[0] < w / 2 || ys.at(-1) - ys[0] < h / 2) return null;
  return { x: xs[0], y: ys[0], w: xs.at(-1) - xs[0], h: ys.at(-1) - ys[0] };
}

async function render(page, scale, config, solid = false) {
  const viewport = page.getViewport({ scale });
  const c = Object.assign(document.createElement('canvas'), { width: Math.ceil(viewport.width), height: Math.ceil(viewport.height) });
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  // пунктир разных размеров рисуем сплошной линией, чтобы контур не «протекал»
  if (solid) ctx.setLineDash = () => {};
  await page.render({ canvasContext: ctx, viewport, ...(config && { optionalContentConfigPromise: Promise.resolve(config) }) }).promise;
  return c;
}

// Описание листов: { sizes, tiles, rows, cols } или null, если это не раскладка из листов с подписями.
export async function analyse(doc) {
  const oc = await doc.getOptionalContentConfig();
  const groups = oc ? [...oc] : [];
  const sizes = groups.filter(([, g]) => SIZE.test(g.name) && !SERVICE.test(g.name)).map(([, g]) => g.name);
  const tiles = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const items = (await page.getTextContent()).items.filter(i => /^[A-Z]\d{1,2}$/.test(i.str));
    if (!items.length) continue;
    const c = await render(page, 1);
    const frame = findFrame(c.getContext('2d').getImageData(0, 0, c.width, c.height).data, c.width, c.height);
    if (!frame) continue;
    const vp = page.getViewport({ scale: 1 });
    const labels = items.map(i => {
      const [x, y] = vp.convertToViewportPoint(i.transform[4], i.transform[5]);
      return { str: i.str, x, y };
    });
    const at = tilePosition(labels, frame);
    if (at) tiles.push({ n, frame, ...at });
  }
  if (tiles.length < 2) return sizes.length > 1 ? { sizes, tiles: [], rows: 0, cols: 0 } : null;
  return { sizes, tiles, rows: Math.max(...tiles.map(t => t.row)) + 1, cols: Math.max(...tiles.map(t => t.col)) + 1 };
}

// Склеенное полотно выбранного размера. Без листов — одна страница n с нужным слоем.
export async function assemble(doc, plan, size, n = 1) {
  const oc = await doc.getOptionalContentConfig();
  if (size) for (const [id, g] of oc) oc.setVisibility(id, g.name === size);
  if (!plan.tiles.length) {
    const page = await doc.getPage(n), one = page.getViewport({ scale: 1 });
    const canvas = await render(page, 2000 / Math.max(one.width, one.height), oc, !!size);
    return { canvas, texts: [], widthMm: one.width / 72 * 25.4 };
  }
  const f = plan.tiles[0].frame;
  const scale = 2000 / Math.max(plan.cols * f.w, plan.rows * f.h);
  const margin = 24, W = Math.round(plan.cols * f.w * scale), H = Math.round(plan.rows * f.h * scale);
  const canvas = Object.assign(document.createElement('canvas'), { width: W + 2 * margin, height: H + 2 * margin });
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.globalCompositeOperation = 'darken';
  const texts = [];
  // без слоя сетки рамки не рисуются; иначе срезаем их вместе с краем
  const cut = size ? 0 : 1.5;
  for (const t of plan.tiles) {
    const source = await doc.getPage(t.n), vp = source.getViewport({ scale: 1 });
    for (const i of (await source.getTextContent()).items) {
      if (!i.str.trim()) continue;
      const [x, y] = vp.convertToViewportPoint(i.transform[4], i.transform[5]);
      if (x < t.frame.x || x >= t.frame.x + t.frame.w || y < t.frame.y || y >= t.frame.y + t.frame.h) continue;
      const [a, b] = i.transform, len = Math.hypot(a, b) || 1;
      texts.push({ str: i.str, x: margin + (t.col * f.w + x - t.frame.x) * scale, y: margin + (t.row * f.h + y - t.frame.y) * scale, dx: a / len, dy: -b / len });
    }
    const c = await render(source, scale, size ? oc : null, !!size);
    ctx.drawImage(c, (t.frame.x + cut) * scale, (t.frame.y + cut) * scale, (t.frame.w - 2 * cut) * scale, (t.frame.h - 2 * cut) * scale,
      margin + (t.col * f.w + cut) * scale, margin + (t.row * f.h + cut) * scale, (f.w - 2 * cut) * scale, (f.h - 2 * cut) * scale);
  }
  return { canvas, texts, widthMm: canvas.width / scale / 72 * 25.4 };
}

const inside = ([x, y], poly) => poly.reduce((hit, a, i) => {
  const b = poly[(i + 1) % poly.length];
  return (a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] ? !hit : hit;
}, false);

const toSegment = ([x, y], a, b) => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y);
};

const NAMES = [[/waist|пояс/i, 'Пояс'], [/hood|капюш/i, 'Капюшон'], [/cuff|манжет/i, 'Манжета'], [/sleeve|рукав/i, 'Рукав'],
  [/pocket|карман/i, 'Карман'], [/collar|воротник/i, 'Воротник'], [/front|перед|полочк/i, 'Перед'], [/back|спинк/i, 'Спинка']];
// четверти оборота, после которых сторона со сгибом окажется слева
const TURN = { left: 0, top: 1, right: 2, bottom: 3 };

export const turnPoint = ([x, y], turn = 0) => [[x, y], [y, -x], [-x, -y], [-y, x]][turn];

// Что написано внутри детали: название, сколько кроить, из чего, где сгиб и долевая.
export function describe(points, texts) {
  const own = texts.filter(t => inside([t.x, t.y], points));
  const out = { cut: 'one', count: 1, turn: 0, name: '', material: '' };
  const cut = own.find(t => /cut\s*\d|\d\s*дет/i.test(t.str));
  if (cut) {
    out.count = Number(cut.str.match(/\d+/)[0]) || 1;
    out.material = /rib|рибан|кашкорс/i.test(cut.str) ? 'rib' : /lin|подклад/i.test(cut.str) ? 'lining' : '';
    let best = 40 * 2;
    for (const t of own) {
      const dx = t.x - cut.x, dy = t.y - cut.y, up = dx * cut.dy - dy * cut.dx, along = dx * cut.dx + dy * cut.dy;
      if (up > 2 && up < best && Math.abs(along) < 40 && !/model|sizes|#|allow|\.blog|\.com/i.test(t.str)) { best = up; out.name = t.str.trim(); }
    }
    out.name = NAMES.find(([re]) => re.test(out.name))?.[1] ?? out.name;
  }
  const fold = own.find(t => /fold|сгиб/i.test(t.str));
  if (fold) {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const box = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], size = Math.hypot(box[1] - box[0], box[3] - box[2]);
    let side = null, best = Infinity;
    points.forEach((a, i) => {
      const b = points[(i + 1) % points.length], dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
      if (Math.hypot(dx, dy) < size * 0.15 || Math.min(dx, dy) > Math.max(dx, dy) * 0.08) return;
      const name = dx < dy ? (Math.abs(a[0] - box[0]) < 8 ? 'left' : Math.abs(a[0] - box[1]) < 8 ? 'right' : null)
        : (Math.abs(a[1] - box[2]) < 8 ? 'top' : Math.abs(a[1] - box[3]) < 8 ? 'bottom' : null);
      const d = toSegment([fold.x, fold.y], a, b);
      if (name && d < best) { best = d; side = name; }
    });
    if (side) { out.cut = 'fold'; out.turn = TURN[side]; }
  }
  if (out.cut !== 'fold') {
    if (out.count % 2 === 0) { out.cut = 'pair'; out.count /= 2; }
    const grain = own.find(t => /grain|долев/i.test(t.str));
    if (grain && Math.abs(grain.dx) > Math.abs(grain.dy)) out.turn = 1;
  }
  return out;
}
