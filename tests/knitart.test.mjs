import test from 'node:test';
import assert from 'node:assert/strict';
import { KNIT, buildKnit } from '../js/knitmodels.js';
import { ART, stepSvg } from '../js/knitart.js';

test('у каждого шага каждой вещи есть своя картинка', () => {
  for (const id of Object.keys(KNIT)) {
    const { steps } = buildKnit(id);
    assert.equal(ART[id].steps.length, steps.length, id);
    steps.forEach((s, i) => {
      const cur = ART[id].steps[i];
      for (const name of cur.on) assert.ok(ART[id].views[cur.view][name], `${id} ${i} ${name}`);
      if (s.rows !== undefined) assert.ok(Number.isInteger(s.rows) && s.rows >= 0, `${id} ${s.title} ${s.rows}`);
      for (const part of [0, 0.5, 1]) assert.ok(!/NaN|undefined/.test(stepSvg(id, i, part)), `${id} ${i}`);
    });
  }
});
