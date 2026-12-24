import test from 'node:test';
import assert from 'node:assert/strict';
import { MODELS, buildModel, piece } from '../js/models.js';
import { layoutPieces } from '../js/modelpdf.js';
import { detectPieces } from '../js/trace.js';

test('все модели строятся и раскладываются; нелепые значения подправляются', () => {
  for (const id of Object.keys(MODELS)) for (const params of [{}, { waist: 9999, length: -5, width: 'abc' }]) {
    const g = buildModel(id, params);
    assert.ok(g.pieces.every(p => p.cut.flat().every(Number.isFinite)), id);
    if (!Object.keys(params).length) assert.ok(layoutPieces(g.pieces, 150).ok, id);
  }
});

test('солнце и полусолнце: дуги по талии дают обхват', () => {
  for (const id of ['sun', 'half']) {
    const [front] = buildModel(id, { waist: 66 }).pieces;
    const arc = front.net.slice(0, 49);
    const len = arc.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - arc[i][0], q[1] - arc[i][1]), 0);
    assert.ok(Math.abs(len * 4 - 670) < 1, `${id}: ${len * 4}`); // две детали со сгибом
  }
});

test('распознавание: две детали внутри рамки, одна пунктирная', () => {
  const w = 400, h = 300, data = new Uint8ClampedArray(w * h * 4).fill(255);
  const dot = (x, y) => { for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) data.set([0, 0, 0, 255], 4 * ((y + dy) * w + x + dx)); };
  const box = (x0, y0, x1, y1, dash = 0) => {
    for (let x = x0; x <= x1; x++) if (!dash || x % dash < dash - 3) { dot(x, y0); dot(x, y1); }
    for (let y = y0; y <= y1; y++) if (!dash || y % dash < dash - 3) { dot(x0, y); dot(x1, y); }
  };
  box(3, 3, 394, 294); box(30, 40, 170, 250); box(220, 40, 360, 180, 14);
  const found = detectPieces(data, w, h);
  assert.equal(found.length, 2);
  const size = p => [0, 1].map(k => Math.max(...p.map(q => q[k])) - Math.min(...p.map(q => q[k])));
  assert.ok(Math.abs(size(found[0])[0] - 141) <= 3 && Math.abs(size(found[0])[1] - 211) <= 3, String(size(found[0])));
});

test('все вещи всех размеров раскладываются и получают положительные детали', async () => {
  const { SIZES, sizeValues } = await import('../js/models.js');
  for (const [id, m] of Object.entries(MODELS)) for (const size of Object.keys(SIZES)) {
    const g = buildModel(id, sizeValues(m.fields, size));
    assert.deepEqual(g.notes, [], `${id} ${size}`); // таблица размеров не выходит за пределы полей
    assert.ok(layoutPieces(g.pieces, 150).ok, `${id} ${size}`);
    assert.equal(new Set(g.pieces.map(p => p.id)).size, g.pieces.length, id);
    for (const p of g.pieces) assert.ok(p.cut.flat().every(Number.isFinite), `${id} ${p.name}`);
  }
});

test('футболка: окат рукава равен пройме', () => {
  const [back, , sleeve] = buildModel('tee').pieces;
  const length = pts => pts.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0);
  const armhole = back.net.slice(25 + 2, 25 + 2 + 25), cap = sleeve.net.slice(0, 31);
  assert.ok(Math.abs(length(armhole) - length(cap)) < 2, `${length(armhole)} ${length(cap)}`);
});
