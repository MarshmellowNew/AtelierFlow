// Загруженное лекало → листы A4 в нужном масштабе.
import { kit, PAGE, STEP } from './pdf.js';

const PT = 72 / 25.4;
export const MAX_SHEETS = 150;

export function sheetGrid(widthMm, heightMm) {
  const cols = Math.max(1, Math.ceil((widthMm - PAGE.overlap) / STEP.x - 1e-3));
  const rows = Math.max(1, Math.ceil((heightMm - PAGE.overlap) / STEP.y - 1e-3));
  return { cols, rows, count: cols * rows };
}

// jpeg — картинка всей страницы (для обзора и как запасной путь); pdfBytes — чтобы вставить PDF вектором.
export async function buildTiles(PDFLib, { jpeg, pdfBytes, page = 1, widthMm, heightMm, title }) {
  const { PDFDocument, PrintScaling, pushGraphicsState, popGraphicsState, rectangle, clip, endPath } = PDFLib;
  const grid = sheetGrid(widthMm, heightMm);
  if (grid.count > MAX_SHEETS) throw new Error(`Получается ${grid.count} листов. Проверьте масштаб.`);
  const doc = await PDFDocument.create();
  doc.catalog.getOrCreateViewerPreferences().setPrintScaling(PrintScaling.None);
  const { pen, ruler, grey } = kit(PDFLib);
  const image = await doc.embedJpg(jpeg);

  let vector = null;
  if (pdfBytes) {
    try {
      const src = await PDFDocument.load(pdfBytes);
      const p = src.getPage(page - 1);
      if (p.getRotation().angle % 360 === 0) {
        const b = p.getCropBox();
        vector = await doc.embedPage(p, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height });
      }
    } catch { vector = null; } // защищённый или необычный PDF печатается картинкой
  }
  const place = (pg, x, y, w, h, source) => {
    const box = { x: x * PT, y: (PAGE.h - y - h) * PT, width: w * PT, height: h * PT };
    if (source === vector && vector) pg.drawPage(vector, box); else pg.drawImage(image, box);
  };

  {
    const first = doc.addPage([PAGE.w * PT, PAGE.h * PT]);
    const g = pen(first), { path, text } = g;
    text(title.slice(0, 50), 15, 18, 6);
    text(`Размер: ${(widthMm / 10).toFixed(1)} × ${(heightMm / 10).toFixed(1)} см. Листов: ${grid.count}.`.replace(/(\d)\.(\d)/g, '$1,$2'), 15, 26, 3.8);
    const k = Math.min(180 / widthMm, 220 / heightMm), ox = 15, oy = 32;
    place(first, ox, oy, widthMm * k, heightMm * k, image);
    for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) {
      const x0 = c * STEP.x, y0 = r * STEP.y, x1 = Math.min(widthMm, x0 + STEP.x + PAGE.overlap), y1 = Math.min(heightMm, y0 + STEP.y + PAGE.overlap);
      path([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(p => [ox + p[0] * k, oy + p[1] * k]), { w: 0.15, color: grey }, true);
      text(`${r + 1}–${c + 1}`, ox + (x0 + 14) * k, oy + Math.min(y1 - 10, y0 + 40) * k, Math.min(3.2, 40 * k));
    }
    ruler(g, 30, 270);
  }

  for (let r = 0; r < grid.rows; r++) for (let c = 0; c < grid.cols; c++) {
    const pg = doc.addPage([PAGE.w * PT, PAGE.h * PT]);
    const { line, path, text } = pen(pg);
    const x0 = c * STEP.x, y0 = r * STEP.y, o = PAGE.overlap / 2;
    pg.pushOperators(pushGraphicsState(),
      rectangle(PAGE.margin * PT, PAGE.margin * PT, (PAGE.w - 2 * PAGE.margin) * PT, (PAGE.h - 2 * PAGE.margin) * PT), clip(), endPath());
    place(pg, PAGE.margin - x0, PAGE.margin - y0, widthMm, heightMm, vector);
    const cross = (x, y) => {
      const px = x - x0 + PAGE.margin, py = y - y0 + PAGE.margin;
      line([px - 5, py], [px + 5, py]); line([px, py - 5], [px, py + 5]);
    };
    for (const x of [x0 + o, x0 + STEP.x + o]) for (const f of [0.25, 0.75]) cross(x, y0 + (PAGE.h - 20) * f);
    for (const y of [y0 + o, y0 + STEP.y + o]) for (const f of [0.25, 0.75]) cross(x0 + (PAGE.w - 20) * f, y);
    pg.pushOperators(popGraphicsState());
    path([[10, 10], [200, 10], [200, 287], [10, 287]], { w: 0.1, color: grey }, true);
    text(`Лист ${r + 1}–${c + 1}  (ряд – колонка)`, 12, 293, 3.5);
  }
  return doc.save();
}
