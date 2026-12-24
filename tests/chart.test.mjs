import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyChart, validChart, resize, rowText, rowBalance, compress } from '../js/chartlogic.js';

test('чтение схемы: лицевые ряды справа налево, изнаночные слева направо и наоборот по знаку', () => {
  const c = emptyChart(4, 2);
  c.cells = [10, 0, 0, 0, /* нижний */ 0, 0, 0, 10];
  assert.deepEqual(rowText(c, 1), { face: true, text: '1 изн., 3 лиц.' });
  assert.deepEqual(rowText(c, 2), { face: false, text: '1 лиц., 3 изн.' });
  assert.equal(rowText({ ...c, round: true }, 2).text, '3 лиц., 1 изн.');
});

test('изменение размера держит правый нижний угол; проверка данных', () => {
  const c = emptyChart(3, 3);
  c.cells[8] = 2;
  assert.equal(resize(c, 5, 4).cells[19], 2);
  assert.ok(validChart(resize(c, 2, 2)));
  assert.ok(!validChart({ ...c, cells: [1] }));
  assert.ok(!validChart({ ...c, colors: ['"><script>', '#000000', '#000000', '#000000'] }));
});

import { PATTERNS, patternChart } from '../js/patterns.js';
test('повторы записываются звёздочками; в узорах сходится число петель', () => {
  assert.equal(compress(['2 лиц.', '2 изн.', '2 лиц.', '2 изн.', '2 лиц.', '2 изн.']), '*2 лиц., 2 изн.* × 3');
  PATTERNS.forEach((_, i) => {
    const c = { ...emptyChart(), ...patternChart(i) };
    assert.ok(validChart(c), PATTERNS[i].name);
    for (let n = 1; n <= c.rows; n++) assert.equal(rowBalance(c, n), 0, `${PATTERNS[i].name}, ряд ${n}`);
  });
});
