import test from 'node:test';
import assert from 'node:assert/strict';
import { tilePosition, describe, turnPoint } from '../js/sheet.js';

test('положение листа по подписям у краёв', () => {
  const frame = { x: 0, y: 0, w: 540, h: 737 };
  assert.deepEqual(tilePosition([{ str: 'B2', x: 260, y: 735 }], frame), { row: 1, col: 1 });
  assert.deepEqual(tilePosition([{ str: 'D3', x: 260, y: 14 }, { str: 'E3', x: 530, y: 370 }], frame), { row: 4, col: 2 });
  assert.deepEqual(tilePosition([{ str: 'E3', x: 8, y: 370 }], frame), { row: 4, col: 3 });
});

test('надписи внутри детали: название, крой, сгиб сверху', () => {
  const t = (str, x, y) => ({ str, x, y, dx: 1, dy: 0 });
  const square = [[0, 0], [300, 0], [300, 400], [0, 400]];
  const d = describe(square, [t('Waistband', 100, 200), t('Cut 1x rib', 100, 214), t('Place this edge on the fold', 100, 20)]);
  assert.deepEqual([d.name, d.cut, d.count, d.material, d.turn], ['Пояс', 'fold', 1, 'rib', 1]);
  assert.equal(Math.min(...square.map(p => turnPoint(p, d.turn)[0])), turnPoint([0, 0], d.turn)[0]); // верх стал левым краем
  const e = describe(square, [t('Sleeve', 100, 200), t('Cut 2x fabric', 100, 214)]);
  assert.deepEqual([e.name, e.cut, e.count], ['Рукав', 'pair', 1]);
});
