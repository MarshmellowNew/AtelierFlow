import test from 'node:test';
import assert from 'node:assert/strict';
import { armSteps, neckSteps, bodyTop, capTop, sum } from '../js/shaping.js';
import { buildCustom, clean, TEMPLATES } from '../js/custom.js';
import { customStepSvg, customThumb } from '../js/customart.js';

test('убавки дают ровно нужное число петель', () => {
  for (let n = 1; n <= 40; n++) for (const limit of [1, 3, 8, Infinity]) {
    assert.equal(sum(armSteps(n, limit)), n);
    assert.equal(sum(neckSteps(n, limit)), n);
    assert.ok(armSteps(n, limit).length <= limit);
  }
});

test('спинка и перед: петли сходятся при любых размерах', () => {
  for (const gs of [10, 18, 22, 32]) for (const gr of [14, 28, 44]) for (const st of [30, 61, 118, 180])
    for (const top of [{ h: 20, arm: 4, neck: 18, drop: 2.5, slope: 2.5 }, { h: 8, arm: 8, neck: 30, drop: 20, slope: 6 }, { h: 24, arm: 0, neck: 16, drop: 9, slope: 0 }]) {
      const { info, list } = bodyTop(top, st, 2, gs, gr);
      assert.equal(info.A * 2 + info.width, st);
      if (info.neck) {
        assert.equal(info.shoulder * 2 + info.neck, info.width);
        assert.equal(info.side * 2 + info.middle, info.neck);
        assert.equal(sum(info.curve), info.side);
        if (info.portions) assert.equal(sum(info.slope), info.shoulder);
        assert.ok(info.curve.length * 2 <= info.split);
      }
      assert.ok(info.shoulder > 0 && info.arm.length * 2 + info.split <= info.rows);
      for (const x of list) { assert.ok(x.rows > 0); assert.ok(!/NaN|undefined|-\d+ п/.test(x.text), x.text); }
    }
});

test('окат рукава: убавки укладываются в ряды', () => {
  for (const gs of [10, 22, 32]) for (const gr of [14, 28, 44]) for (const st of [24, 61, 120]) for (const h of [3, 12, 30]) {
    const { info, list, left } = capTop({ h, end: 10 }, st, 2, gs, gr);
    const done = info.first + (info.seq ? sum(info.seq) : info.single + sum(info.tail));
    assert.equal(done, info.total);
    assert.equal(left + 2 * info.total, st);
    if (info.single) assert.ok(2 + info.every * info.single <= info.rows - 2 * info.tail.length);
    assert.ok(!/NaN|undefined/.test(list[0].text));
  }
});

test('заготовки с проймой строятся и рисуются', () => {
  for (const t of [TEMPLATES.sweater, TEMPLATES.vest]) {
    const made = buildCustom(t, 20, 28);
    assert.ok(made.steps.some(s => s.title.includes('второе плечо')));
    made.steps.forEach(s => assert.ok(!/NaN|undefined/.test(customStepSvg(made.design, s, 0.5) + s.text), s.title));
    assert.ok(!/NaN/.test(customThumb(t)));
  }
  assert.equal(clean({ pieces: [{ round: true, top: { type: 'body' } }] }).pieces[0].top, null);
  assert.equal(clean({ pieces: [{ top: { type: 'body', arm: '0', neck: 0, slope: '0' } }] }).pieces[0].top.neck, 0);
});
