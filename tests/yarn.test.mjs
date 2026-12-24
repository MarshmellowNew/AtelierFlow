import test from 'node:test';
import assert from 'node:assert/strict';
import { pieceSize, yarnAmount, spread, spreadText } from '../js/yarn.js';

test('петли и ряды по образцу, раппорт', () => {
  assert.deepEqual(pieceSize({ gaugeSt: 22, gaugeRows: 30, width: 40, height: 150 }), { stitches: 90, rows: 450, realWidth: 40 });
  assert.equal(pieceSize({ gaugeSt: 22, gaugeRows: 30, width: 40, height: 10, repeat: 12 }).stitches, 86);
  assert.equal(pieceSize({ gaugeSt: NaN, gaugeRows: 30, width: 40, height: 10 }), null);
});

test('расход: пример из статьи — 6722 см², образец 10 г, моток 300 м / 100 г', () => {
  const y = yarnAmount({ width: 67.22, height: 100, sampleWidth: 10, sampleHeight: 10, sampleWeight: 10, skeinWeight: 100, skeinLength: 300 });
  assert.equal(Math.round(y.metres), 2017);
  assert.equal(y.skeins, 7);
  assert.equal(y.withSpare, 8);
});

test('прибавки и убавки: петли сходятся для всех сочетаний', () => {
  for (const decrease of [false, true]) for (const round of [false, true])
    for (let stitches = 2; stitches <= 120; stitches++) for (let change = 1; change <= 40; change++) {
      const r = spread({ stitches, change, decrease, round });
      if (!r) continue;
      const used = r.groups.reduce((a, b) => a + b, 0) + (decrease ? 2 * change : 0);
      assert.equal(used, stitches);
      assert.equal(r.groups.length, round ? change : change + 1);
      assert.ok(Math.max(...r.groups) - Math.min(...r.groups) <= 1);
      assert.equal(r.result, stitches + (decrease ? -change : change));
    }
  assert.equal(spread({ stitches: 10, change: 6, decrease: true }), null);
});

test('текст инструкции', () => {
  assert.equal(spreadText(spread({ stitches: 40, change: 4, round: true }), { round: true }), '(10 п., прибавить) × 4.');
  assert.equal(spreadText(spread({ stitches: 12, change: 2, decrease: true }), { decrease: true }), '3 п., 2 вместе; 2 п., 2 вместе; 3 п.');
});
