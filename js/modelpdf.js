// Раскладка на ткани и PDF для любого набора деталей (модели и распознанные лекала).
import { kit, tileGrid, PAGE, STEP } from './pdf.js';
import { nest } from './nest.js';

const PT = 72 / 25.4;
const mirror = pts => pts.map(([x, y]) => [-x, y]);
const unfold = pts => {
  const on = p => Math.abs(p[0]) < 0.01;
  const start = pts.findIndex((p, i) => on(p) && !on(pts[(i + 1) % pts.length]));
  if (start < 0) return pts;
  const half = [...pts.slice(start), ...pts.slice(0, start)];
  while (!on(half.at(-1))) half.pop();
  return [...half, ...mirror(half.slice(1, -1).reverse())];
};

export function layoutPieces(pieces, fabricWidth = 150, nap = false) {
  const many = (p, k, outline, extra = {}) => Array.from({ length: k }, (_, i) => ({ id: `${p.id}${i}`, name: p.name, outline: i % 2 && p.pair ? mirror(outline) : outline, ...extra }));
  // на сложенной ткани один крой даёт две детали
  const fold = pieces.flatMap(p => many(p, p.fold || p.pair ? p.count : Math.ceil(p.count / 2), p.cut, p.fold ? { onFold: true } : {}));
  const single = pieces.flatMap(p => many(p, p.pair ? 2 * p.count : p.count, p.fold ? unfold(p.cut) : p.cut));
  let best = null;
  for (const [mode, list, width] of [['fold', fold, fabricWidth * 5], ['single', single, fabricWidth * 10]]) {
    if (list.length > 24) continue;
    // несимметричную деталь в одном экземпляре на сложенной ткани не выкроить
    if (mode === 'fold' && pieces.some(p => p.exact)) continue;
    const r = nest(list, width, { rotate: !nap });
    if (r && (!best || r.length < best.length - 5)) best = { ...r, mode, width };
  }
  if (!best) return { ok: false, message: `Детали не помещаются по ширине ${fabricWidth} см: нужна ткань шире или шов посередине крупной детали.` };
  return { ok: true, ...best, fabricWidth, cm: Math.ceil(best.length / 10) };
}

const MATERIAL = { rib: 'рибаны', lining: 'подклада' };
export const mainPieces = pieces => { const main = pieces.filter(p => !p.material); return main.length ? main : pieces; };
export function extraText(pieces, fabricWidth, nap) {
  const main = mainPieces(pieces);
  return Object.entries(MATERIAL).flatMap(([key, label]) => {
    const list = pieces.filter(p => p.material === key && !main.includes(p));
    if (!list.length) return [];
    const fab = layoutPieces(list, fabricWidth, nap);
    return [`Отдельно из ${label}: ${list.map(p => p.name).join(', ')}${fab.ok ? ` — ${fab.cm} см при той же ширине` : ''}.`];
  }).join(' ');
}

export const modeText = fab => (fab.mode === 'fold' ? 'Ткань сложена вдоль вдвое.' : 'Ткань в один слой, детали со сгибом развернуть целиком.');

// детали рядами не шире ~1,1 м, чтобы листов было меньше
function arrange(pieces) {
  let x = 0, y = 0, row = 0;
  const placed = pieces.map(p => {
    const xs = p.cut.map(q => q[0]), ys = p.cut.map(q => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (x && x + w > 1100) { x = 0; y += row + 15; row = 0; }
    const dx = x - Math.min(...xs), dy = y - Math.min(...ys), move = q => [q[0] + dx, q[1] + dy];
    x += w + 15; row = Math.max(row, h);
    return { ...p, cut: p.cut.map(move), net: p.net.map(move), grain: p.grain.map(move), label: move(p.label), notches: (p.notches ?? []).map(n => n.map(move)) };
  });
  return { pieces: placed, width: Math.max(...placed.flatMap(p => p.cut.map(q => q[0]))), height: y + row };
}

const FROM = { rib: 'из рибаны', lining: 'из подклада' };
// сторона сгиба — самая левая: середина её и длина
const foldEdge = p => {
  const x = Math.min(...p.net.map(q => q[0])), ys = p.net.filter(q => q[0] - x < 0.5).map(q => q[1]);
  return [x, (Math.min(...ys) + Math.max(...ys)) / 2];
};
const wrap = (str, n) => str.split(' ').reduce((l, w) => {
  if (l.length && (l.at(-1) + ' ' + w).length <= n) l[l.length - 1] += ' ' + w; else l.push(w);
  return l;
}, []);

export async function buildModelPdf(PDFLib, garment, { fabricWidth = 150, nap = false, title = garment.title } = {}) {
  const { PDFDocument, PrintScaling, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = PDFLib;
  const sheet = arrange(garment.pieces), grid = tileGrid(sheet);
  if (grid.tiles.length > 150) throw new Error(`Получается ${grid.tiles.length} листов. Проверьте масштаб.`);
  const doc = await PDFDocument.create();
  doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
  const { pen, ruler, grey } = kit(PDFLib);
  {
    const g = pen(doc.addPage([PAGE.w * PT, PAGE.h * PT])), { path, text } = g;
    text(title.slice(0, 45), 15, 18, 7);
    const k = Math.min(180 / sheet.width, 150 / sheet.height), m = p => [15 + p[0] * k, 28 + p[1] * k];
    for (const p of sheet.pieces) {
      path(p.cut.map(m), { w: 0.4 }, true);
      for (const n of p.notches) path(n.map(m), { w: 0.5 });
      const [x, y] = m(p.label);
      text(p.name, x, y, 2.8);
      if (p.fold) { const [fx, fy] = m(foldEdge(p)); text('сгиб', fx + 3, fy + 4, 2.5, true); }
    }
    let y = 190;
    for (const s of [`Листов с выкройкой: ${grid.tiles.length}, номер «ряд–колонка».`, ...(garment.info ?? []), garment.notions ? `Ещё нужны: ${garment.notions}.` : '',
      'Печатать на 100%, совместить кресты соседних листов.',
      garment.pieces.some(p => p.notches?.length) ? 'Короткие чёрточки на припуске — надсечки: перенесите их на ткань и совмещайте при сшивании.' : '',
      garment.pieces.some(p => p.cut.length !== p.net.length || p.cut.some((q, i) => Math.hypot(q[0] - p.net[i][0], q[1] - p.net[i][1]) > 0.5))
        ? 'Сплошная линия — резать, пунктир — шить.' : 'Линия — резать. Припуски не добавлялись: они должны уже быть в выкройке.'].filter(Boolean))
      for (const line of wrap(s, 85)) { text(line, 15, y, 3.8); y += 6; }
    ruler(g, 30, 271);
  }
  {
    const { path, text } = pen(doc.addPage([PAGE.w * PT, PAGE.h * PT]));
    text('Раскладка на ткани', 15, 18, 6);
    const fab = layoutPieces(mainPieces(garment.pieces), fabricWidth, nap);
    let y = 28;
    if (fab.ok) {
      const k = Math.min(180 / fab.length, 110 / fab.width), m = p => [15 + p[1] * k, 30 + p[0] * k];
      text(`Ширина ${fabricWidth} см, длина отреза ${fab.cm} см. ${modeText(fab)}`, 15, 26, 3.5);
      path([[0, 0], [fab.width, 0], [fab.width, fab.length], [0, fab.length]].map(m), { w: 0.2, color: grey }, true);
      for (const it of fab.items) {
        path(it.outline.map(m), { w: 0.35 }, true);
        const [x, ty] = m([it.x + it.w / 2, it.y + it.h / 2]);
        text(it.name, x - it.name.length, ty, 2.8);
      }
      y = 30 + fab.width * k + 12;
    } else for (const line of wrap(fab.message, 85)) { text(line, 15, y, 3.5); y += 5; }
    const extra = extraText(garment.pieces, fabricWidth, nap);
    if (extra) { for (const line of wrap(extra, 85)) { text(line, 15, y, 3.5); y += 5; } y += 6; }
    if (garment.steps?.length) {
      text('Порядок пошива', 15, y, 6); y += 9;
      let out = text;
      garment.steps.forEach((s, i) => {
        for (const line of wrap(`${i + 1}. ${s}`, 90)) {
          if (y > 282) { out = pen(doc.addPage([PAGE.w * PT, PAGE.h * PT])).text; y = 20; }
          out(line, 15, y, 3.5); y += 5;
        }
      });
    }
  }
  for (const { r, c } of grid.tiles) {
    const page = doc.addPage([PAGE.w * PT, PAGE.h * PT]);
    const { line, path, text } = pen(page);
    const ox = PAGE.margin - c * STEP.x, oy = PAGE.margin - r * STEP.y, at = p => [p[0] + ox, p[1] + oy];
    page.pushOperators(pushGraphicsState(), rectangle(PAGE.margin * PT, PAGE.margin * PT, (PAGE.w - 20) * PT, (PAGE.h - 20) * PT), clip(), endPath());
    for (const p of sheet.pieces) {
      path(p.cut.map(at), { w: 0.5 }, true);
      path(p.net.map(at), { w: 0.25, dash: [3, 2], color: grey }, true);
      for (const n of p.notches) path(n.map(at), { w: 0.6 });
      const [g0, g1] = p.grain.map(at);
      line(g0, g1);
      for (const [tip, k] of [[g0, 1], [g1, -1]]) { line(tip, [tip[0] - 2.5, tip[1] + 6 * k]); line(tip, [tip[0] + 2.5, tip[1] + 6 * k]); }
      const [x, y] = at(p.label);
      text(p.name, x, y, 4.5); text([p.quantity, FROM[p.material]].filter(Boolean).join(', '), x, y + 7, 4);
      if (p.fold) { const [fx, fy] = at(foldEdge(p)); text('СГИБ — не резать', fx + 6, fy + 20, 4.5, true); }
    }
    const cross = (x, y) => { const [px, py] = at([x, y]); line([px - 5, py], [px + 5, py]); line([px, py - 5], [px, py + 5]); };
    const x0 = c * STEP.x, y0 = r * STEP.y, o = PAGE.overlap / 2;
    for (const x of [x0 + o, x0 + STEP.x + o]) for (const f of [0.25, 0.75]) cross(x, y0 + (PAGE.h - 20) * f);
    for (const y of [y0 + o, y0 + STEP.y + o]) for (const f of [0.25, 0.75]) cross(x0 + (PAGE.w - 20) * f, y);
    page.pushOperators(popGraphicsState());
    path([[10, 10], [200, 10], [200, 287], [10, 287]], { w: 0.1, color: grey }, true);
    text(`Лист ${r + 1}–${c + 1}  (ряд – колонка)`, 12, 293, 3.5);
  }
  return doc.save();
}
