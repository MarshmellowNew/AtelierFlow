// Блок «Пряжа»: толщина → плотность и спицы, метраж с этикетки → мотки.
import { YARNS, yarnById, yarnByMetres, yarnByGauge, metresFor, skeinsFor, adviceFor } from './yarnpick.js';
import { stock } from './stash.js';
import { matchYarn } from './stashlogic.js';

const num = input => Number(input.value.trim().replace(',', '.')) || 0;

// info() → { id, area, gaugeSt, gaugeRows }; onGauge(st, rows) — подставить плотность выбранной пряжи
export function yarnPanel(root, { info, onGauge }) {
  root.innerHTML = `<h2>Пряжа и плотность</h2>
    <div class="fields two">
      <label class="stack full"><span>Толщина</span><select class="y-kind" aria-label="Толщина пряжи"><option value="">По моему образцу</option></select></label>
      <label class="stack"><span>Метров в 100 г</span><input class="y-metres" inputmode="decimal" autocomplete="off" placeholder="с этикетки"></label>
      <label class="stack"><span>Вес мотка, г</span><input class="y-weight" inputmode="decimal" autocomplete="off" value="100"></label>
    </div>
    <div class="facts" aria-live="polite"></div><p class="hint y-advice"></p><p class="y-stash" data-keep></p>
    <p class="hint">Плотность из таблицы — ориентир для лицевой глади (<a href="https://craftyarncouncil.com/standards/yarn-weight-system" target="_blank" rel="noopener">стандарт CYC</a>), расход — оценка с запасом 10 %. Свяжите образец и впишите свои петли и ряды: расчёт станет точнее.</p>`;
  const q = s => root.querySelector(s);
  const kind = q('.y-kind'), metres = q('.y-metres'), weight = q('.y-weight');
  kind.append(...YARNS.map(y => new Option(y.name, y.id)));

  function update() {
    const { id, area, gaugeSt, gaugeRows } = info();
    const yarn = yarnById(kind.value) ?? yarnByGauge(gaugeSt);
    const per100 = num(metres) || Math.round((yarn.metres[0] + yarn.metres[1]) / 2);
    const need = Math.ceil(metresFor(area, gaugeSt, gaugeRows) / 10) * 10;
    const s = skeinsFor(need, per100, num(weight));
    const facts = [['Спицы', `${yarn.needles} мм`], ['В 10 см', `${gaugeSt} п. × ${gaugeRows} р.`]];
    if (area > 0) facts.push(['Нужно нити', `≈ ${need} м`], ['Мотков', s ? `${s.skeins} (${s.grams} г)` : '—']);
    q('.facts').replaceChildren(...facts.map(([k, v]) => {
      const box = document.createElement('div');
      box.append(Object.assign(document.createElement('small'), { textContent: k }), Object.assign(document.createElement('b'), { textContent: v }));
      return box;
    }));
    q('.y-advice').textContent = adviceFor(id);
    const found = area > 0 ? matchYarn(stock.yarn, need, yarn.id, YARNS) : [], best = found[0];
    q('.y-stash').hidden = !best;
    if (best) q('.y-stash').textContent = best.enough ? `В запасах хватит: «${best.name}», ≈ ${best.metres} м.` : `В запасах «${best.name}»: ≈ ${best.metres} м, не хватает ≈ ${need - best.metres} м.`;
  }
  document.addEventListener('stash-loaded', () => { try { update(); } catch { /* вещь ещё не выбрана */ } });
  const pick = () => { const y = yarnById(kind.value); if (y) onGauge(y.st, y.rows); update(); };
  root.addEventListener('input', e => {
    e.stopPropagation();
    if (e.target === kind) return pick();
    if (e.target === metres) {
      const y = yarnByMetres(num(metres));
      if (y && y.id !== kind.value) { kind.value = y.id; return pick(); }
    }
    update();
  });
  root.addEventListener('change', e => e.stopPropagation());
  const get = () => ({ kind: kind.value, metres: metres.value, weight: weight.value });
  const set = (v = {}) => { kind.value = v.kind ?? ''; metres.value = v.metres ?? ''; weight.value = v.weight ?? '100'; };
  return { update, get, set };
}
