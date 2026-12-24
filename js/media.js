// Загруженные лекала и схемы: картинка или PDF → холст, и картинки-миниатюры для проектов.
import { calculate, DEFAULTS } from './calc.js';
import { drawPieces } from './draw.js';
import { fabricSvg, validChart } from './chartlogic.js';
import { customThumb } from './customart.js';
import { circle, circleSvg, raglan, raglanSvg } from './crochet.js';
import { buildCut } from './cutlogic.js';
import { KNIT, buildKnit } from './knitmodels.js';
import { ART, stepSvg } from './knitart.js';
import { MODELS, buildModel, outlineSvg } from './models.js';
import { typeOf } from './util.js';

export const ACCEPT = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
import { analyse, assemble } from './sheet.js';

const MAX_AREA = 14e6; // больше не тянет холст на телефонах

async function pdfjs() {
  const lib = await import('../vendor/pdfjs/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;
  return lib;
}

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });

// open(n) → { canvas, widthMm } ; widthMm известна только для PDF.
export async function openSource(blob) {
  if (blob.type === 'application/pdf') {
    const lib = await pdfjs();
    const base = new URL('../vendor/pdfjs/', import.meta.url).href;
    const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), standardFontDataUrl: `${base}standard_fonts/`, wasmUrl: `${base}wasm/` }).promise;
    return {
      pages: doc.numPages,
      async open(n) {
        const page = await doc.getPage(n);
        const one = page.getViewport({ scale: 1 });
        const scale = Math.min(150 / 72, Math.sqrt(MAX_AREA / (one.width * one.height)));
        const viewport = page.getViewport({ scale });
        const c = canvas(viewport.width, viewport.height);
        await page.render({ canvas: c, viewport }).promise;
        return { canvas: c, widthMm: one.width / 72 * 25.4 };
      },
      analyse: () => analyse(doc),
      assemble: (plan, size, n) => assemble(doc, plan, size, n),
      close: () => doc.loadingTask.destroy(),
    };
  }
  const bitmap = await createImageBitmap(blob);
  const k = Math.min(1, Math.sqrt(MAX_AREA / (bitmap.width * bitmap.height)));
  const c = canvas(bitmap.width * k, bitmap.height * k);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  return { pages: 1, open: async () => ({ canvas: c, widthMm: null }), close() {} };
}

export function thumbOf(source) {
  const k = Math.min(1, 480 / Math.max(source.width, source.height));
  const c = canvas(source.width * k, source.height * k);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.82);
}

const svgUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

function skirtThumb(measures) {
  const c = calculate({ ...DEFAULTS, ...measures });
  if (!c.ok) return null;
  const { viewBox, body } = drawPieces(c, { splitBelt: false });
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><style>path{fill:none;stroke:#fff;stroke-width:4}.net,.guide{stroke-width:2;opacity:.45}text{display:none}</style>${body}</svg>`);
}

// Картинка расчёта: прямоугольник детали в пропорции, с размерами и петлями.
function calcThumb(yarn = {}) {
  const n = k => Number(String(yarn[k] ?? '').replace(',', '.')) || 0;
  const w = n('width') || 40, h = n('height') || 150;
  const k = Math.min(220 / w, 190 / h), W = Math.max(8, w * k), H = Math.max(8, h * k), x = 160 - W / 2, y = 112 - H / 2;
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" font-family="sans-serif">
    <defs><pattern id="p" width="10" height="9" patternUnits="userSpaceOnUse"><path d="M1 1L5 7L9 1" fill="none" stroke="#888" stroke-width="1.2"/></pattern></defs>
    <rect x="${x}" y="${y}" width="${W}" height="${H}" fill="url(#p)" stroke="#fff" stroke-width="2"/>
    <text x="160" y="232" text-anchor="middle" font-size="16" fill="#fff">${w} × ${h} см</text></svg>`);
}

// пастельные заливки для карточек каталога
export const PASTEL = ['#ff9a76', '#a99cff', '#6fd6c4', '#ffd36e', '#f58fc0', '#8ec5ff'];
export function paint(svg, color) {
  return svg.replace('>', `><style>path{fill:${color}!important;fill-opacity:.92;stroke:#2a2338!important}text{display:none}</style>`);
}
export const modelPicture = (id, color, params) => paint(outlineSvg(buildModel(id, params ?? Object.fromEntries((MODELS[id]?.fields ?? []).map(f => [f.key, f.def]))).pieces, 2), color);
export const skirtPicture = (measures, color) => {
  const c = calculate({ ...DEFAULTS, ...measures });
  if (!c.ok) return '';
  const { viewBox, body } = drawPieces(c, { splitBelt: false });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"><style>path{fill:none;stroke:#2a2338;stroke-width:3}.cut{fill:${color}}.net,.guide,.grain,.dot,text{display:none}</style>${body}</svg>`;
};
// готовая вещь в цвете — последняя картинка пошагового вязания
const WOOL = [['#6c5ce7', '#cfc8ff'], ['#c4543a', '#ffc4ad'], ['#1f8d7c', '#a9eadd'], ['#b07d12', '#ffe29a'], ['#b8437f', '#fac0dc'], ['#3670b8', '#bfdcff']];
export function knitPicture(id, tone = 0) {
  if (!ART[id]) return '';
  const last = buildKnit(id).steps.length - 1;
  const [bg, fg] = WOOL[tone % WOOL.length];
  return stepSvg(id, last, 1, `c-${id}`).replace(/#3d3a46|#8c3f2b/g, bg).replace(/#b9b3cc|#ffb08a/g, fg).replace(/<path class="seam"[^>]*\/>|<text[^>]*>[^<]*<\/text>/g, '');
}

export function thumbnail(p) {
  const type = typeOf(p);
  try {
    if (type === 'skirt') return skirtThumb(p.measures);
    if (type === 'calc') return calcThumb(p.yarn);
    if (type === 'chart') return validChart(p.chart) ? svgUrl(fabricSvg(p.chart, 2, 1)) : null;
    if (type === 'knitmodel') return svgUrl(p.model === 'custom' ? customThumb(p.design) : knitPicture(Object.hasOwn(KNIT, p.model) ? p.model : 'hat'));
    if (type === 'crochet') {
      const v = p.params ?? {};
      return svgUrl(v.item === 'raglan' ? raglanSvg(raglan(v)) : circleSvg(circle({ kind: v.kind, diameter: v.diameter, rows10: v.crows }), v.kind));
    }
    if (type === 'build') return svgUrl(customThumb(p.params?.design));
    if (type === 'cut') return svgUrl(paint(outlineSvg(buildCut(p.params).pieces, 2), PASTEL[0]));
    if (type === 'model') return svgUrl(modelPicture(p.model, PASTEL[2], p.params));
    return typeof p.thumb === 'string' && p.thumb.startsWith('data:image/') ? p.thumb : null;
  } catch { return null; }
}
