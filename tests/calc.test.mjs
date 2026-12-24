import test from 'node:test';
import assert from 'node:assert/strict';
import { calculate, DEFAULTS } from '../js/calc.js';
import { buildPieces, polylineLength, offsetOutline } from '../js/pieces.js';

import { fabricLayout, FABRIC_WIDTHS } from '../js/guide.js';
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} != ${b}`);
const SETS = [[66, 88], [60, 86], [70, 96], [74, 100], [80, 106], [68, 104], [90, 112], [100, 120], [62, 92], [84, 108]]
  .map(([waist, hips]) => ({ ...DEFAULTS, waist, hips }));

test('контрольный пример из ТЗ', () => {
  const c = calculate(DEFAULTS);
  assert.ok(c.ok);
  near(c.total, 12); near(c.side, 6); near(c.back, 4.2); near(c.front, 1.8);
  near(c.sideX, 23);
  const [b1, b2, f] = c.darts;
  near(b1.width, 2.1); near(b2.width, 2.1); near(f.width, 1.8);
  near(b1.axis, 9.2); near(c.width - f.axis, 9.2);
});

for (const m of SETS) test(`мерки ${m.waist}/${m.hips}: вытачки, швы, припуски`, () => {
  const c = calculate(m);
  assert.ok(c.ok, c.errors.join());
  near(c.side + c.darts.reduce((s, d) => s + d.width, 0), c.total);
  for (const d of c.darts) near(Math.hypot(d.a[0] - d.apex[0], d.a[1] - d.apex[1]), Math.hypot(d.b[0] - d.apex[0], d.b[1] - d.apex[1]));
  const [back, front] = buildPieces(c);
  near(polylineLength(back.edges[1].pts), polylineLength(front.edges[0].pts), 1);
  for (const p of buildPieces(c)) assert.ok(p.cut.flat().every(Number.isFinite));
});

test('эквидистанта прямоугольника с разными припусками', () => {
  const out = offsetOutline([
    { pts: [[0, 0], [100, 0]], d: 10 }, { pts: [[100, 0], [100, 200]], d: 15 },
    { pts: [[100, 200], [0, 200]], d: 40 }, { pts: [[0, 200], [0, 0]], d: 0 },
  ]);
  assert.deepEqual(out.map(p => p.map(v => Math.round(v) + 0)), [[0, -10], [115, -10], [115, 240], [0, 240]]);
});

test('метки пояса сходятся с линией талии деталей', () => {
  const c = calculate(DEFAULTS);
  const belt = buildPieces(c)[2];
  assert.deepEqual(belt.notches.filter(n => n[0] === 0).map(n => Math.round(n[1])), [158, 340, 522, 680]);
});

// точная проверка наложения: ни одна точка одной детали не лежит внутри другой
const inside = (p, poly) => poly.reduce((hit, a, i) => {
  const b = poly[(i + 1) % poly.length];
  return ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) ? !hit : hit;
}, false);
const dense = poly => poly.flatMap((a, i) => {
  const b = poly[(i + 1) % poly.length], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3) || 1;
  return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
});

test('раскладка: детали внутри ткани и не накладываются', () => {
  for (const m of [...SETS, { ...DEFAULTS, vent: true }]) for (const width of FABRIC_WIDTHS)
    for (const options of [{}, { splitBelt: true }, { nap: true }]) {
      const f = fabricLayout(calculate(m), width, options);
      if (!f.ok) continue;
      for (const a of f.items) {
        for (const [x, y] of a.outline) assert.ok(x >= -1e-6 && x <= f.width + 1e-6 && y >= -1e-6 && y <= f.length + 1e-6);
        if (options.nap) assert.ok(!a.flip);
        for (const b of f.items) if (a !== b)
          assert.ok(!dense(a.outline).some(p => inside(p, b.outline)), `${a.id} на ${b.id}, ${width}`);
      }
      if (f.mode === 'fold') near(f.items.find(i => i.id === 'front').x, 0);
    }
});

test('шов на поясе не удлиняет отрез, части пояса сходятся по длине', () => {
  const c = calculate(DEFAULTS);
  assert.ok(fabricLayout(c, 150, { splitBelt: true }).length < fabricLayout(c, 150).length);
  const [, , a, b] = buildPieces(c, { splitBelt: true });
  near(Math.max(...a.net.map(p => p[1])) + Math.max(...b.net.map(p => p[1])), c.belt.length * 10);
});

test('шлица расширяет спинку только ниже своего верха', () => {
  const plain = buildPieces(calculate(DEFAULTS))[0].cut, c = calculate({ ...DEFAULTS, vent: true, ventHeight: 20 });
  const cut = buildPieces(c)[0].cut;
  near(Math.min(...plain.map(p => p[0])), -20); near(Math.min(...cut.map(p => p[0])), -50);
  assert.ok(cut.filter(p => p[0] < -21).every(p => p[1] >= c.yVent * 10 - 1e-6));
  assert.ok(calculate({ ...DEFAULTS, length: 45, vent: true, ventHeight: 30 }).ventHeight < 30);
});

test('любые мерки дают чертёж без накладывающихся вытачек', () => {
  let seed = 1;
  const rnd = (a, b) => { seed = (seed * 16807) % 2147483647; return Math.round(a + (b - a) * seed / 2147483647); };
  const cases = [{ ...DEFAULTS, waist: 50, hips: 100 }, { ...DEFAULTS, waist: 100, hips: 90 }, { ...DEFAULTS, hips: NaN }, { ...DEFAULTS, length: 30, backLength: 55 }];
  for (let i = 0; i < 500; i++) cases.push({ ...DEFAULTS, waist: rnd(40, 180), hips: rnd(60, 200), length: rnd(30, 100),
    floorSide: rnd(80, 120), vent: i % 2 === 0, shape: ['straight', 'aline', 'pencil'][i % 3] });
  for (const m of cases) {
    const c = calculate(m);
    assert.equal(c.ok, true);
    for (const panel of ['back', 'front']) {
      const d = c.darts.filter(x => x.panel === panel).sort((a, b) => a.axis - b.axis);
      for (let i = 1; i < d.length; i++) assert.ok(d[i].axis - d[i - 1].axis >= (d[i].width + d[i - 1].width) / 2 - 1e-6, JSON.stringify(m));
    }
    for (const p of buildPieces(c)) assert.ok(p.cut.flat().every(Number.isFinite), JSON.stringify(m));
  }
});
