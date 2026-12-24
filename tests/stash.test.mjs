import test from 'node:test';
import assert from 'node:assert/strict';
import { matchYarn, matchFabric } from '../js/stashlogic.js';
import { YARNS } from '../js/yarnpick.js';
import { buildModel, outlineSvg, piece, MODELS } from '../js/models.js';

test('пряжа из запасов: та же толщина, хватает или нет', () => {
  const items = [{ name: 'a', params: { per100: '200', grams: '300' } }, { name: 'b', params: { per100: '800', grams: '900' } }, { name: 'пусто', params: {} }];
  const found = matchYarn(items, 500, 'aran', YARNS);
  assert.deepEqual(found.map(f => [f.name, f.metres, f.enough]), [['a', 600, true]]);
});

test('ткань из запасов: ширина и длина с запасом', () => {
  const items = [{ name: 'узкая', params: { width: 50, length: 500 } }, { name: 'годная', params: { width: 150, length: 200 } }];
  const found = matchFabric(items, w => (w < 100 ? null : 150));
  assert.equal(found[0].name, 'годная');
  assert.deepEqual(found.map(f => f.enough), [true, false]);
});

test('надсечки идут от линии кроя на 6 мм внутрь припуска', () => {
  const p = piece('r', 'р', [[[[0, 0], [20, 0]], 1.5, [5, -5]], [[[20, 0], [20, 30]], 1], [[[20, 30], [0, 30]], 1], [[[0, 30], [0, 0]], 0, [10]]]);
  assert.equal(p.notches.length, 2);
  assert.deepEqual(p.notches[0].map(q => q.map(v => Math.round(v))), [[50, -15], [50, -9]]);
  assert.equal(Math.round(p.notches[1][0][0]), 150);
});

test('у всех моделей надсечки числовые и лежат у контура', () => {
  for (const id of Object.keys(MODELS)) {
    const g = buildModel(id);
    if (!g) continue;
    for (const p of g.pieces) for (const [a] of p.notches ?? []) {
      assert.ok(a.every(Number.isFinite), id);
      assert.ok(p.cut.some((q, i) => { const r = p.cut[(i + 1) % p.cut.length], dx = r[0] - q[0], dy = r[1] - q[1], t = Math.max(0, Math.min(1, ((a[0] - q[0]) * dx + (a[1] - q[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] - q[0] - dx * t, a[1] - q[1] - dy * t) < 3; }), `${id}: ${p.name}`);
    }
    assert.ok(!/NaN/.test(outlineSvg(g.pieces)));
  }
});
