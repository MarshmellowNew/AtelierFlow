// Свои детали из ткани: прямоугольник, трапеция, круг. Без DOM.
import { piece } from './models.js';

const n = (v, min, max, def) => { const x = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? Math.min(max, Math.max(min, x)) : def; };
export const SHAPES = [['rect', 'Прямоугольник'], ['trap', 'Трапеция'], ['circle', 'Круг']];

export function cleanCut(design) {
  const list = (Array.isArray(design?.pieces) ? design.pieces : []).slice(0, 20).map((p, i) => ({
    name: (typeof p?.name === 'string' && p.name.trim().slice(0, 40)) || `Деталь ${i + 1}`,
    shape: SHAPES.some(([id]) => id === p?.shape) ? p.shape : 'rect',
    w: n(p?.w, 2, 300, 40), top: n(p?.top, 1, 300, 30), h: n(p?.h, 2, 300, 50),
    count: Math.round(n(p?.count, 1, 20, 1)), fold: !!p?.fold,
  }));
  return {
    name: (typeof design?.name === 'string' && design.name.trim().slice(0, 60)) || 'Моё изделие',
    allow: n(design?.allow, 0.3, 5, 1.5),
    pieces: list.length ? list : [{ name: 'Деталь 1', shape: 'rect', w: 40, top: 30, h: 50, count: 1, fold: false }],
  };
}

const quarter = (r, k) => Array.from({ length: 25 }, (_, i) => { const a = (k + i / 24) * Math.PI / 2; return [r + r * Math.cos(a), r + r * Math.sin(a)]; });

export function buildCut(design) {
  const d = cleanCut(design), a = d.allow;
  const pieces = d.pieces.map((p, i) => {
    const opts = { count: p.count, fold: p.fold && p.shape !== 'circle' };
    if (p.shape === 'circle') return piece(`c${i}`, p.name, [0, 1, 2, 3].map(k => [quarter(p.w / 2, k), a]), opts);
    const top = p.shape === 'trap' ? p.top : p.w, full = Math.max(p.w, top);
    // со сгибом чертится половина от оси x = 0
    const [bl, br, tl, tr] = opts.fold ? [0, p.w / 2, 0, top / 2] : [(full - p.w) / 2, (full + p.w) / 2, (full - top) / 2, (full + top) / 2];
    return piece(`c${i}`, p.name, [[[[tl, 0], [tr, 0]], a], [[[tr, 0], [br, p.h]], a], [[[br, p.h], [bl, p.h]], a], [[[bl, p.h], [tl, 0]], opts.fold ? 0 : a]], opts);
  });
  return { title: d.name, pieces, info: [`Припуски ${String(a).replace('.', ',')} см уже добавлены.`], notes: [], steps: [], notions: 'нитки' };
}
