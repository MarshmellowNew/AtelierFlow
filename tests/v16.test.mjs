import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCustom, TEMPLATES, clean, shape } from '../js/custom.js';
import { customStepSvg, customThumb } from '../js/customart.js';
import { buildCut } from '../js/cutlogic.js';
import { homography, scanChart, snapGrid } from '../js/scan.js';
import { metresFor, skeinsFor, yarnByMetres, areaOf } from '../js/yarnpick.js';
import { KNIT, buildKnit } from '../js/knitmodels.js';

test('заготовки конструктора дают шаги и картинки без ошибок', () => {
  for (const t of Object.values(TEMPLATES)) {
    const made = buildCustom(t, 20, 28);
    assert.ok(made.area > 0);
    for (const step of made.steps) {
      assert.ok(!/NaN|undefined/.test(step.text + step.title), step.text);
      for (const part of [0, 0.5, 1]) assert.ok(!/NaN|undefined/.test(customStepSvg(t, step, part)));
    }
    assert.ok(!/NaN|undefined/.test(customThumb(t)));
  }
});

test('изменение ширины распределяется по рядам и сходится', () => {
  for (const [from, to, rows, round] of [[40, 80, 100, false], [100, 12, 20, true], [20, 200, 4, false], [50, 51, 1, true]]) {
    const s = shape(from, to, rows, round);
    assert.equal(s.per * (s.times - 1) + s.last, Math.abs(to - from));
    assert.ok(s.times * s.every <= Math.max(rows, s.times));
  }
  assert.equal(shape(30, 30, 10, false), null);
});

test('мусорный ввод конструктора приводится к рабочему', () => {
  const d = clean({ name: 5, pieces: [{ cast: 'abc', sections: [{ pat: 'my', chart: {} }] }] });
  assert.equal(d.pieces[0].cast, 30);
  assert.equal(d.pieces[0].sections[0].pat, 'st');
  assert.ok(buildCustom(null, 20, 28).steps.length >= 3);
});

test('свои детали из ткани строятся с припусками', () => {
  const g = buildCut({ pieces: [{ shape: 'rect', w: 40, h: 50 }, { shape: 'trap', w: 50, top: 30, h: 40, fold: true }, { shape: 'circle', w: 30 }] });
  assert.equal(g.pieces.length, 3);
  for (const p of g.pieces) assert.ok(p.cut.length > 3 && p.cut.flat().every(Number.isFinite));
  const xs = g.pieces[0].cut.map(p => p[0]);
  assert.ok(Math.abs(Math.max(...xs) - Math.min(...xs) - 430) < 2);
});

test('расход пряжи в разумных пределах', () => {
  const area = areaOf('sweater', buildKnit('sweater').values);
  const metres = metresFor(area, 18, 25);
  assert.ok(metres > 800 && metres < 1400, String(metres));
  assert.deepEqual(skeinsFor(1000, 200, 100), { grams: 500, skeins: 5 });
  assert.equal(yarnByMetres(200).id, 'aran');
  for (const id of Object.keys(KNIT)) assert.ok(areaOf(id, buildKnit(id).values) > 0, id);
});

test('скан: перспектива и чтение значков с нарисованной сетки', () => {
  const size = 200, data = new Uint8ClampedArray(size * size * 4).fill(235);
  const dot = (x, y) => { const k = (y * size + x) * 4; data[k] = data[k + 1] = data[k + 2] = 30; };
  for (let t = 20; t <= 180; t++) for (const line of [20, 60, 100, 140, 180]) { dot(line, t); dot(t, line); }
  for (let t = -12; t <= 12; t++) for (let w = -1; w <= 1; w++) { dot(40 + w, 40 + t); dot(80 + t, 40 + w); dot(120 + t + w, 40 - t); }
  const image = { data, width: size, height: size };
  const rough = [[25, 16], [176, 22], [184, 176], [17, 183]];
  const corners = snapGrid(image, rough, 4, 4);
  assert.ok(corners.every((p, i) => Math.hypot(p[0] - [20, 180, 180, 20][i], p[1] - [20, 20, 180, 180][i]) < 2), JSON.stringify(corners));
  const { cells } = scanChart(image, corners, 4, 4);
  assert.deepEqual(cells.slice(0, 4), [0, 10, 30, 0]);
  assert.deepEqual(homography(corners)(0, 0).map(Math.round), corners[0].map(Math.round));
});

import { SYMBOLS, PART, put, repair, rowText, rowBalance, emptyChart, validChart, chartSvg, fabricSvg, resize } from '../js/chartlogic.js';
import { circle, raglan, filetRows, filetSvg, circleSvg, raglanSvg, CROCHET } from '../js/crochet.js';

test('косы ставятся целиком, читаются одной записью и не ломаются', () => {
  const c = emptyChart(8, 2), cable = 20;
  c.cells = put(c, 7, 1, cable, 0);
  assert.deepEqual(c.cells.slice(8).map(v => v / 10), [0, 0, 0, 0, cable, PART, PART, PART]);
  assert.match(rowText(c, 1).text, /^2 п\. на вспом\. спицу за работой.*4 лиц\.$/);
  c.cells = put(c, 5, 1, 0, 0);
  assert.ok(c.cells.every(v => v === 0));
  c.cells = put(c, 0, 1, cable, 0);
  assert.ok(validChart(resize(c, 3, 2)) && resize(c, 3, 2).cells.every(v => v === 0));
});

test('все знаки рисуются; баланс петель считается', () => {
  const c = emptyChart(8, SYMBOLS.length);
  SYMBOLS.forEach((s, i) => { if (i !== PART) c.cells = put(c, 0, i, i, 0); });
  assert.ok(validChart(c));
  for (const svg of [chartSvg(c), fabricSvg(c, 1, 1)]) assert.ok(!/NaN|undefined/.test(svg));
  const one = emptyChart(4, 2); one.cells = put(one, 0, 1, 10, 0);
  assert.equal(rowBalance(one, 1), -2);
});

test('идеальный круг: число столбиков в ряду растёт ровно', () => {
  for (const kind of ['sc', 'hdc', 'dc']) {
    const made = circle({ kind, diameter: 30 });
    for (const { r, stitches, text } of made.rounds.slice(2)) {
      // из прошлого ряда используется ровно столько петель, сколько в нём было
      const nums = [...text.matchAll(/(\d+) ст\./g)].map(m => Number(m[1]));
      const reps = Number(text.match(/× (\d+)/)[1]);
      const used = r % 2 ? (nums[0] + 1) * reps : (text.startsWith('прибавка') ? 0 : nums[0]) + 1 + (nums.at(text.startsWith('прибавка') ? 0 : 1) + 1) * reps + (text.endsWith('ст.') ? nums.at(-1) : 0);
      assert.equal(used, stitches - made.base, `${kind} ${r}: ${text}`);
    }
    assert.ok(!/NaN|undefined/.test(circleSvg(made, kind)));
  }
});

test('реглан и филе сходятся', () => {
  const m = raglan({});
  assert.equal(m.back + 2 * m.front + 2 * m.sleeve, m.start + 8 * m.yoke);
  assert.ok(!/NaN|undefined/.test(raglanSvg(m) + m.steps.map(s => s.text).join()));
  const c = emptyChart(3, 2); c.cells[3] = 1;
  assert.match(filetRows(c).rows[0], /2 пуст\., 1 закр\./);
  assert.ok(!/NaN|undefined/.test(filetSvg(c)));
  assert.ok(CROCHET.every(x => !/NaN|undefined/.test(x.draw)));
});

import { exampleChart, GROUPS } from '../js/chartlogic.js';
import { crochetExample } from '../js/crochet.js';
import { countCells } from '../js/scan.js';

test('у каждого знака есть раздел и пример с ровным числом петель', () => {
  const grouped = Object.values(GROUPS).flat();
  SYMBOLS.forEach((s, i) => {
    if (i === PART) return;
    assert.ok(grouped.includes(i), s.name);
    const c = exampleChart(i);
    assert.ok(validChart(c) && c.cells.some(v => Math.floor(v / 10) === i), s.name);
    for (let n = 1; n <= c.rows; n++) assert.equal(rowBalance(c, n), 0, s.name);
  });
  CROCHET.forEach((s, i) => assert.ok(!/NaN|undefined/.test(crochetExample(i)), s.name));
  assert.equal(new Set(CROCHET.map(c => c.name)).size, CROCHET.length);
});

test('число клеток считается по линиям сетки', () => {
  const W = 400, H = 300, data = new Uint8ClampedArray(W * H * 4).fill(235);
  const dot = (x, y) => { const k = (y * W + x) * 4; data[k] = data[k + 1] = data[k + 2] = 60; };
  for (let i = 0; i <= 12; i++) for (let y = 30; y <= 270; y++) { dot(20 + i * 30, y); dot(21 + i * 30, y); }
  for (let j = 0; j <= 8; j++) for (let x = 20; x <= 381; x++) { dot(x, 30 + j * 30); dot(x, 31 + j * 30); }
  const got = countCells({ data, width: W, height: H }, [[21, 31], [380, 30], [381, 270], [20, 271]]);
  assert.deepEqual(got, { cols: 12, rows: 8 });
});
