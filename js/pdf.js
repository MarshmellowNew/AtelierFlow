// PDF на A4. PDFLib передаётся параметром: в браузере это window.PDFLib, в тестах — модуль из npm.
import { GLYPHS, UNITS } from './font.js';
import { buildPieces, layout, bounds } from './pieces.js';
import { fabricLayout, layoutText, sewing, NO_VENT } from './guide.js';

const num = v => String(Math.round(v * 10) / 10).replace('.', ',');
const wrap = (str, n) => str.split(' ').reduce((l, w) => {
  if (l.length && (l.at(-1) + ' ' + w).length <= n) l[l.length - 1] += ' ' + w; else l.push(w);
  return l;
}, []);

export const PAGE = { w: 210, h: 297, margin: 10, overlap: 20 };
const CW = PAGE.w - 2 * PAGE.margin, CH = PAGE.h - 2 * PAGE.margin;
export const STEP = { x: CW - PAGE.overlap, y: CH - PAGE.overlap };
const PT = 72 / 25.4;

const inside = (p, poly) => poly.reduce((hit, a, i) => {
  const b = poly[(i + 1) % poly.length];
  return ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ? !hit : hit;
}, false);

function touches(poly, x, y) {
  for (let i = 0; i <= 19; i++) for (let j = 0; j <= 28; j++)
    if (inside([x + CW * i / 19, y + CH * j / 28], poly)) return true;
  return poly.some((a, i) => {
    const b = poly[(i + 1) % poly.length];
    for (let t = 0; t <= 1; t += 0.02) {
      const px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t;
      if (px >= x && px <= x + CW && py >= y && py <= y + CH) return true;
    }
    return false;
  });
}

export function tileGrid(sheet) {
  const cols = Math.max(1, Math.ceil((sheet.width - PAGE.overlap) / STEP.x));
  const rows = Math.max(1, Math.ceil((sheet.height - PAGE.overlap) / STEP.y));
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
    if (sheet.pieces.some(p => touches(p.cut, c * STEP.x, r * STEP.y))) tiles.push({ r, c });
  return { cols, rows, tiles };
}

// Рисование на странице: линии, текст контурами и проверочная линейка.
export function kit(PDFLib) {
  const { rgb } = PDFLib;
  const black = rgb(0, 0, 0), grey = rgb(0.45, 0.45, 0.45);
  // все координаты ниже — в мм от левого верхнего угла страницы
  const pen = page => {
    const Y = y => (PAGE.h - y) * PT;
    const line = (a, b, o = {}) => page.drawLine({
      start: { x: a[0] * PT, y: Y(a[1]) }, end: { x: b[0] * PT, y: Y(b[1]) },
      thickness: (o.w ?? 0.3) * PT, color: o.color ?? black, dashArray: o.dash?.map(v => v * PT),
    });
    const path = (pts, o = {}, closed = false) => {
      pts.slice(1).forEach((p, i) => line(pts[i], p, o));
      if (closed) line(pts[pts.length - 1], pts[0], o);
    };
    const text = (str, x, y, size = 4, vertical = false) => {
      const s = size / UNITS;
      let adv = 0;
      for (const ch of str) {
        const [w, d] = GLYPHS[ch] ?? GLYPHS['?'];
        if (d) page.drawSvgPath(d, {
          x: (vertical ? x : x + adv) * PT, y: Y(vertical ? y + adv : y), scale: s * PT,
          rotate: PDFLib.degrees(vertical ? -90 : 0), color: black, borderWidth: 0,
        });
        adv += w * s;
      }
    };
    return { line, path, text };
  };

  const ruler = ({ path, line, text }, x = 30, y = 275) => {
    line([x, y], [x + 150, y], { w: 0.3 });
    for (let i = 0; i <= 150; i++) {
      const h = i % 10 === 0 ? 5 : i % 5 === 0 ? 3.5 : 2;
      line([x + i, y], [x + i, y - h], { w: i % 10 === 0 ? 0.3 : 0.15 });
      if (i % 10 === 0) text(String(i / 10), x + i - (i < 100 ? 1 : 2), y + 4.5, 3.2);
    }
    text('Проверочная линейка, см. Приложите настоящую: 15 делений = 15,0 см.', x, y + 11, 3.5);
  };

  return { pen, ruler, black, grey };
}

export async function buildPdf(PDFLib, calc, { testOnly = false, title = 'Прямая юбка', fabricWidth = 150, splitBelt = false, nap = false } = {}) {
  const { PDFDocument, PrintScaling, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = PDFLib;
  const doc = await PDFDocument.create();
  doc.setTitle(`Atelier Flow — ${title}`);
  doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
  const fab = fabricLayout(calc, fabricWidth, { splitBelt, nap });
  const split = fab.ok && fab.split;
  const sheet = layout(buildPieces(calc, { splitBelt: split }));
  const grid = tileGrid(sheet);
  const { pen, ruler, grey } = kit(PDFLib);

  // первый лист: что получится и как склеивать
  {
    const pg = pen(doc.addPage([PAGE.w * PT, PAGE.h * PT]));
    const { path, line, text } = pg;
    text(title.slice(0, 50), 15, 18, 7);
    text(`Талия ${num(calc.st * 2)} · бёдра ${num(calc.sb * 2)} · длина сбоку ${num(calc.length)} см`, 15, 26, 3.8);

    // миниатюра всей выкройки с сеткой листов
    const gw = grid.cols * STEP.x + PAGE.overlap, gh = grid.rows * STEP.y + PAGE.overlap;
    const k = Math.min(180 / gw, 138 / gh), ox = 15 + (180 - gw * k) / 2, oy = 32;
    const m = p => [ox + p[0] * k, oy + p[1] * k];
    for (const { r, c } of grid.tiles) {
      // крайние листы дотягиваются до краёв, чтобы сетка накрывала всю выкройку
      const o = PAGE.overlap / 2;
      const x0 = c ? c * STEP.x + o : 0, x1 = c === grid.cols - 1 ? gw : (c + 1) * STEP.x + o;
      const y0 = r ? r * STEP.y + o : 0, y1 = r === grid.rows - 1 ? gh : (r + 1) * STEP.y + o;
      path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(m), { w: 0.15, color: grey }, true);
      const [tx, ty] = m([x0 + 8, y1 - 10]);
      text(`${r + 1}–${c + 1}`, tx, ty, 3);
    }
    for (const p of sheet.pieces) {
      path(p.cut.map(m), { w: 0.45 }, true);
      path(p.net.map(m), { w: 0.15, dash: [1.2, 1], color: grey }, true);
      p.darts.forEach(d => path(d.map(m), { w: 0.25 }));
      const b = bounds(p.cut);
      const [tx, ty] = m([(b.x0 + b.x1) / 2, (b.y0 + b.y1) * (p.id.startsWith('belt') ? 0.5 : 0.62)]);
      const short = { back: 'Спинка ×2', front: 'Перед ×1', belt: 'Пояс', belt2: 'Пояс' }[p.id];
      if (p.id.startsWith('belt')) text(short, tx - 1, ty - 4, 3.2, true);
      else text(short, tx - short.length, ty, 3.6);
    }

    text(`Листов с выкройкой: ${grid.tiles.length}. Номер листа — «ряд–колонка».`, 15, 178, 4);
    const darts = id => calc.darts.filter(d => d.panel === id).map(d => num(d.width)).join(' + ');
    [
      fab.ok ? `Ткань шириной ${fabricWidth} см: не меньше ${fab.cm} см, плюс запас на усадку.` : fab.message,
      `Ещё нужны: молния, пуговица, нитки в тон.`,
      `Вытачки, см: спинка ${darts('back')}; перед ${darts('front')} (на каждой половине).`,
      `Пояс: ${num(calc.belt.length)} × ${calc.belt.width} см в готовом виде.`,
      `Припуски уже добавлены: бока 1,5; верх 1; низ 4; середина спинки 2${calc.vent ? ', шлица 5' : ''} см.`,
    ].forEach((s, i) => text(s, 15, 188 + i * 7, 3.8));
    text('Как собрать', 15, 228, 5);
    [
      'Печать: «Реальный размер» (100%), не «По размеру страницы».',
      'Обрежьте поля, совместите кресты соседних листов и склейте.',
      'Сплошная линия — резать, пунктир — шить.',
    ].forEach((s, i) => text(s, 15, 236 + i * 6, 3.8));
    ruler(pg, 30, 271);
  }

  // второй лист: раскладка на ткани и порядок пошива
  if (!testOnly) {
    const { path, line, text } = pen(doc.addPage([PAGE.w * PT, PAGE.h * PT]));
    text('Раскладка на ткани', 15, 18, 6);
    let y = 26;
    if (fab.ok) {
      // ткань на схеме лежит горизонтально: долевая — слева направо
      const k = Math.min(180 / fab.length, 85 / fab.width), m = p => [15 + p[1] * k, 30 + p[0] * k];
      text(`Ткань ${fabricWidth} см, ${fab.mode === 'fold' ? 'сложена вдвое: сверху сгиб' : 'в один слой'}. Долевая — слева направо.`, 15, 26, 3.5);
      path([[0, 0], [fab.width, 0], [fab.width, fab.length], [0, fab.length]].map(m), { w: 0.2, color: grey }, true);
      for (const it of fab.items) {
        path(it.outline.map(m), { w: 0.35 }, true);
        const [tx, ty] = m([it.x + it.w / 2, it.y + it.h / 2]);
        text(it.name, tx - it.name.length * 0.9, ty + 1, 3);
      }
      y = 30 + fab.width * k + 6;
      for (const s of wrap(`Длина отреза ${fab.cm} см. ${layoutText(fab)}`, 88)) { text(s, 15, y, 3.5); y += 4.8; }
    } else text(fab.message, 15, y, 3.5);
    y += 7;
    text('Порядок пошива', 15, y, 6); y += 9;
    sewing(calc, { splitBelt: split }).forEach(([head, body], i) => {
      for (const s of wrap(`${i + 1}. ${head}. ${body}`, 92)) { text(s, 15, y, 3.3); y += 4.3; }
      y += 1.2;
    });
    y += 3;
    if (!calc.vent && !(calc.flare > 0)) for (const s of wrap(NO_VENT, 92)) { text(s, 15, y, 3.3); y += 4.3; }
    if (y > 297) throw new Error('Текст не поместился на втором листе.');
  }
  if (testOnly) return doc.save();

  for (const { r, c } of grid.tiles) {
    const page = doc.addPage([PAGE.w * PT, PAGE.h * PT]);
    const { line, path, text } = pen(page);
    const ox = PAGE.margin - c * STEP.x, oy = PAGE.margin - r * STEP.y;
    const at = p => [p[0] + ox, p[1] + oy];
    page.pushOperators(pushGraphicsState(),
      rectangle(PAGE.margin * PT, PAGE.margin * PT, CW * PT, CH * PT), clip(), endPath());
    for (const p of sheet.pieces) {
      path(p.cut.map(at), { w: 0.5 }, true);
      path(p.net.map(at), { w: 0.25, dash: [3, 2], color: grey }, true);
      p.darts.forEach(d => path(d.map(at), { w: 0.35 }));
      path(p.hip.map(at), { w: 0.25, dash: [8, 2, 1, 2], color: grey });
      p.notches.forEach(n => line(at([n[0] - 4, n[1]]), at([n[0] + 4, n[1]]), { w: 0.6 }));
      const [g0, g1] = p.grain.map(at);
      line(g0, g1);
      for (const [tip, k] of [[g0, 1], [g1, -1]]) {
        line(tip, [tip[0] - 2.5, tip[1] + 6 * k]); line(tip, [tip[0] + 2.5, tip[1] + 6 * k]);
      }
      if (p.edgeNote) text(p.edgeNote.text, ...at(p.edgeNote.at), 4.5, true);
      p.marks?.forEach(m => text(m.text, ...at(m.at).map((v, i) => i ? v - 1.5 : v), 3.2));
      const [lx, ly] = at(p.label);
      if (p.vertical) text(`${p.name} · ${p.quantity} · сгиб по середине`, lx + 6, ly, 4.5, true);
      else [p.name, p.quantity, 'Пунктир — линия шва', 'Стрелка — долевая нить']
        .forEach((s, i) => text(s, lx, ly + i * 7, 4.5));
    }
    // кресты стоят в общих координатах листа, поэтому совпадают на соседних страницах
    const cross = (x, y) => {
      const [px, py] = at([x, y]);
      line([px - 5, py], [px + 5, py]); line([px, py - 5], [px, py + 5]);
    };
    const x0 = c * STEP.x, y0 = r * STEP.y, o = PAGE.overlap / 2;
    for (const x of [x0 + o, x0 + STEP.x + o]) for (const f of [0.25, 0.75]) cross(x, y0 + CH * f);
    for (const y of [y0 + o, y0 + STEP.y + o]) for (const f of [0.25, 0.75]) cross(x0 + CW * f, y);
    page.pushOperators(popGraphicsState());
    path([[10, 10], [200, 10], [200, 287], [10, 287]], { w: 0.1, color: grey }, true);
    text(`Лист ${r + 1}–${c + 1}  (ряд – колонка)`, 12, 293, 3.5);
  }
  return doc.save();
}
