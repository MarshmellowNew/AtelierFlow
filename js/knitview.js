// Экран вязаной вещи: мерки и пошаговое вязание с картинками и счётчиком рядов.
import { KNIT, buildKnit } from './knitmodels.js';
import { stepSvg, stepPattern } from './knitart.js';
import { PATTERNS, patternChart } from './patterns.js';
import { emptyChart, chartSvg, fabricSvg } from './chartlogic.js';
import { sizeSelect, fieldBox, helpToggle } from './modelview.js';
import { levelOf, LEVELS } from './help.js';
import { buildCustom, clean, stitchById } from './custom.js';
import { customStepSvg } from './customart.js';
import { yarnPanel } from './yarnpanel.js';
import { areaOf } from './yarnpick.js';
import { gauge } from './knitmodels.js';
import { setIcon } from './icons.js';
import { $, projectPanel } from './util.js';

const form = $('#km-form');
let current = 'hat', at = 0, rows = {}, garment = null, design = null;
const CUSTOM = { fields: gauge(20, 28) };
const model = () => (current === 'custom' ? CUSTOM : KNIT[current]);
const picture = (i, part, uid) => (current === 'custom' ? customStepSvg(design, garment.steps[i], part, uid) : stepSvg(current, i, part, uid));
const value = k => Number(form.elements.namedItem(k).value.replace(',', '.'));
const params = () => Object.fromEntries(model().fields.map(f => [f.key, form.elements.namedItem(f.key).value]));
const el = (tag, props) => Object.assign(document.createElement(tag), props);
const knitted = i => Math.min(rows[i] ?? 0, garment.steps[i].rows ?? 0);

function showStep() {
  const s = garment.steps[at], total = s.rows ?? 0, ready = knitted(at);
  $('#km-bar').replaceChildren(...garment.steps.map((x, i) => {
    const b = el('button', { type: 'button', className: i === at ? 'now' : i < at ? 'done' : '' });
    b.setAttribute('aria-label', `Шаг ${i + 1}: ${x.title}`);
    b.addEventListener('click', () => go(i));
    return b;
  }));
  $('#km-progress').textContent = `Шаг ${at + 1} из ${garment.steps.length}`;
  $('#km-step-title').textContent = s.title;
  $('#km-picture').innerHTML = picture(at, total ? ready / total : 1, 'main');
  $('#km-counter').hidden = !total;
  $('#km-row').textContent = ready;
  $('#km-total').textContent = `из ${total} рядов`;
  $('#km-text').textContent = s.text;
  const sample = swatch();
  $('#km-pattern').hidden = !sample;
  if (sample) {
    const [name, chart] = sample, cols = Math.min(chart.cols, 16), lines = Math.min(chart.rows, 16);
    // крупный фрагмент; 8 × 6 петель для простых узоров
    const w = name === 'моя схема' ? cols : 8, h = name === 'моя схема' ? lines : 6;
    const part = { ...chart, cols: w, rows: h, cells: Array.from({ length: w * h }, (_, i) => chart.cells[((i / w) | 0) * chart.cols + (i % w)]) };
    $('#km-pattern-name').textContent = `Узор на этом шаге: ${name}`;
    $('#km-pattern-fabric').innerHTML = fabricSvg(part, 1, 1);
    $('#km-pattern-chart').innerHTML = chartSvg(part, 16);
  }
  $('#km-prev').disabled = at === 0;
  const last = at === garment.steps.length - 1;
  setIcon($('#km-next'), last ? 'check' : 'next', last ? 'Всё готово' : 'Шаг готов');
}

// [название, схема] узора текущего шага
function swatch() {
  const make = i => [PATTERNS[i].name.toLowerCase(), { ...emptyChart(), ...patternChart(i) }];
  if (current !== 'custom') { const i = stepPattern(current, at); return i === null ? null : make(i); }
  const step = garment.steps[at], secs = design.pieces[step.piece]?.sections, sec = secs?.[Math.max(0, Math.min(secs.length - 1, step.section))];
  if (!sec || step.section === -2) return null;
  return sec.pat === 'my' ? ['моя схема', sec.chart] : make(stitchById(sec.pat).pattern);
}

function go(i) {
  at = Math.max(0, Math.min(garment.steps.length - 1, i));
  showStep(); panel.touch();
}
function count(delta) {
  rows[at] = Math.max(0, Math.min(garment.steps[at].rows, knitted(at) + delta));
  showStep(); panel.touch();
}

function render() {
  const custom = current === 'custom';
  garment = custom ? buildCustom(design, value('gaugeSt') || 20, value('gaugeRows') || 28) : buildKnit(current, params());
  at = Math.min(at, garment.steps.length - 1);
  $('#km-title').textContent = garment.title;
  $('#km-notes').textContent = (garment.notes ?? []).join(' ');
  const tools = custom ? (design.pieces.some(p => p.round) ? 'круговые спицы' : 'прямые спицы') : garment.yarn.toLowerCase().replace(/\.$/, '');
  $('#km-need').replaceChildren(...[`Инструменты: ${tools}`, 'Игла для сшивания, ножницы, сантиметровая лента', custom ? 'Ваша вещь: изменить её можно кнопкой ниже' : `Сложность: ${LEVELS[levelOf(current)].toLowerCase()}`]
    .map(t => el('li', { textContent: t })));
  $('#km-edit').hidden = !custom;
  // все шаги одной лентой картинок
  $('#km-all').replaceChildren(...garment.steps.map((s, i) => {
    const b = el('button', { type: 'button', className: 'project' }), pic = el('span', { className: 'thumb' });
    pic.innerHTML = picture(i, 1, `t${i}`);
    b.append(pic, el('b', { textContent: `${i + 1}. ${s.title}` }));
    b.addEventListener('click', () => { go(i); $('#km-player').scrollIntoView(); });
    return b;
  }));
  yarn.update();
  showStep();
}

export function showKnit(id, values = {}, state = {}) {
  current = id === 'custom' || Object.hasOwn(KNIT, id) ? id : 'hat';
  design = current === 'custom' ? clean(state.design) : null;
  at = state.step ?? 0; rows = { ...state.rows };
  yarn.set(state.yarn);
  $('#km-fields').replaceChildren(...model().fields.map(f => fieldBox(f, values[f.key], f.unit)));
  $('#km-size-row').hidden = !model().fields.some(f => ['chest', 'neck', 'head'].includes(f.key));
  $('#km-size').value = '';
  render();
}

$('#km-prev').addEventListener('click', () => go(at - 1));
$('#km-next').addEventListener('click', () => {
  if (garment.steps[at].rows) rows[at] = garment.steps[at].rows;
  go(at + 1);
  if (at === garment.steps.length - 1 && $('#km-next').dataset.last === '1') $('#km-progress').textContent = 'Изделие готово! Поздравляем.';
  $('#km-next').dataset.last = at === garment.steps.length - 1 ? '1' : '';
});
$('#km-plus').addEventListener('click', () => count(1));
$('#km-ten').addEventListener('click', () => count(10));
$('#km-minus').addEventListener('click', () => count(-1));
helpToggle($('#km-help'), form);
// новые мерки — новое вязание, счётчик начинается заново
const restart = () => { at = 0; rows = {}; render(); };
sizeSelect($('#km-size'), form, () => model().fields, restart);
const yarn = yarnPanel($('#km-yarn'), {
  info: () => ({ id: current, area: current === 'custom' ? garment.area : areaOf(current, garment.values), gaugeSt: value('gaugeSt') || 20, gaugeRows: value('gaugeRows') || 28 }),
  onGauge: (st, lines) => { form.elements.namedItem('gaugeSt').value = st; form.elements.namedItem('gaugeRows').value = lines; restart(); },
});
document.addEventListener('knit-custom', e => {
  panel.fresh();
  const { design: d, gauge: g, yarn: y } = e.detail;
  showKnit('custom', g, { design: d, yarn: y });
  location.hash = '#/knit';
});
form.addEventListener('input', () => { $('#km-size').value = ''; restart(); });
form.addEventListener('submit', e => e.preventDefault());

export const panel = projectPanel($('#km-projects'), {
  kind: 'yarn', type: 'knitmodel',
  data: () => ({ model: current, params: params(), step: at, rows, yarn: yarn.get(), ...(design ? { design } : {}) }),
  apply: p => showKnit(p.model, p.params, p),
  reset: () => showKnit(current, {}, { design }),
});
showKnit('hat');
export const currentDesign = () => ({ design, gauge: { gaugeSt: value('gaugeSt'), gaugeRows: value('gaugeRows') }, yarn: yarn.get() });
