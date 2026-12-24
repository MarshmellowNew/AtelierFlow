import test from 'node:test';
import assert from 'node:assert/strict';
import { KNIT, buildKnit } from '../js/knitmodels.js';

test('описания без NaN и отрицательных чисел на любых мерках', () => {
  for (const [id, m] of Object.entries(KNIT)) for (const pick of ['def', 'min', 'max']) for (const g of ['min', 'max']) {
    const params = Object.fromEntries(m.fields.map(f => [f.key, f.key.startsWith('gauge') ? f[g] : f[pick]]));
    const text = buildKnit(id, params).steps.map(s => s.text).join(' ');
    assert.ok(!/NaN|undefined|Infinity|(^|\s)-\d/.test(text), `${id} ${pick}/${g}: ${text}`);
  }
});

test('шапка и носки: петли сходятся', () => {
  const hat = buildKnit('hat').steps[0].text;
  assert.match(hat, /104 п\./);
  const socks = buildKnit('socks').steps.map(s => s.text).join(' '); // 22 см × 0,9 × 2,8 → 56 п.
  assert.match(socks, /Наберите 56 п\./);
  assert.match(socks, /9 \+ 10 \+ 9/);
  assert.match(socks, /всего 66 п\..*5 раз, пока не станет 56/);
});
