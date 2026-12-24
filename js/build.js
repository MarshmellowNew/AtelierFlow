// Конструктор своей вязаной вещи.
import { STITCHES, TEMPLATES, TOPS, clean, buildCustom } from './custom.js';
import { customThumb } from './customart.js';
import { setIcon } from './icons.js';
import { yarnPanel } from './yarnpanel.js';
import { validChart } from './chartlogic.js';
import { listProjects } from './store.js';
import { $, projectPanel } from './util.js';

const list = $('#b-pieces'), nameInput = $('#b-name'), gSt = $('#b-st'), gRows = $('#b-rows');
let design = structuredClone(TEMPLATES.hat), charts = [];
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const num = v => Number(String(v).replace(',', '.'));
export const gaugeOf = () => ({ gaugeSt: Math.min(50, Math.max(5, num(gSt.value) || 20)), gaugeRows: Math.min(70, Math.max(6, num(gRows.value) || 28)) });
export const yarnState = () => yarn.get();

const yarn = yarnPanel($('#b-yarn'), {
  info: () => ({ id: 'custom', area: buildCustom(design, gaugeOf().gaugeSt, gaugeOf().gaugeRows).area, ...gaugeOf() }),
  onGauge: (st, rows) => { gSt.value = st; gRows.value = rows; preview(); },
});

function preview() {
  const g = gaugeOf(), made = buildCustom(design, g.gaugeSt, g.gaugeRows);
  $('#b-preview').innerHTML = customThumb(design);
  $('#b-summary').textContent = `Деталей: ${made.design.pieces.reduce((a, p) => a + p.count, 0)}. Шагов вязания: ${made.steps.length}.`;
  yarn.update();
}

function field(label, value, set, unit = 'см') {
  const input = el('input', { inputMode: 'decimal', autocomplete: 'off', value: String(value).replace('.', ',') });
  input.addEventListener('input', () => { const n = num(input.value); if (n > 0 || input.value.trim() === '0') { set(n); preview(); } });
  return el('label', { className: 'stack' }, el('span', { textContent: unit ? `${label}, ${unit}` : label }), input);
}

function patternSelect(sec) {
  const select = el('select', { ariaLabel: 'Узор' });
  for (const s of STITCHES) if (s.id !== 'my') select.append(new Option(s.name, s.id));
  if (sec.pat === 'my') select.append(new Option('Моя схема (в этой вещи)', 'my'));
  for (const c of charts) select.append(new Option(`Моя схема: ${c.name}`, `chart:${c.id}`));
  select.value = sec.pat;
  select.addEventListener('change', () => {
    const own = charts.find(c => `chart:${c.id}` === select.value);
    if (own) { sec.pat = 'my'; sec.chart = structuredClone(own.chart); draw(); }
    else { sec.pat = select.value; if (sec.pat !== 'my') delete sec.chart; preview(); }
  });
  return el('label', { className: 'stack' }, el('span', { textContent: 'Узор' }), select);
}

const button = (name, label, onClick, className = 'small') => { const b = setIcon(el('button', { type: 'button' }), name, label); b.classList.add(className); b.addEventListener('click', onClick); return b; };

function topBlock(piece) {
  const select = el('select', { ariaLabel: 'Верх детали' });
  select.append(new Option('Прямой край', ''), new Option('Проймы, горловина, плечи', 'body'), new Option('Окат рукава', 'cap'));
  select.value = piece.top?.type ?? '';
  select.addEventListener('change', () => { piece.top = select.value ? structuredClone(TOPS[select.value]) : null; draw(); });
  const t = piece.top, f = (label, key) => field(label, t[key], v => { t[key] = v; });
  const fields = !t ? [] : t.type === 'cap' ? [f('Высота оката', 'h'), f('Ширина вверху', 'end')]
    : [f('Высота проймы', 'h'), f('Пройма с краю', 'arm'), f('Ширина горловины', 'neck'), f('Глубина горловины', 'drop'), f('Скос плеча', 'slope')];
  return el('div', { className: 'top-block' },
    el('label', { className: 'stack' }, el('span', { textContent: 'Верх детали' }), select),
    ...(t ? [el('div', { className: 'fields two' }, ...fields)] : []),
    ...(t?.type === 'body' ? [el('p', { className: 'hint', textContent: '0 — без проймы, горловины или скоса. Переду горловину делают глубже, чем спинке.' })] : []));
}

// редактор перерисовывается только когда меняется состав; при наборе цифр поля не трогаются
function draw() {
  list.replaceChildren(...design.pieces.map((piece, i) => {
    const title = el('input', { value: piece.name, maxLength: 60, ariaLabel: 'Название детали', className: 'title' });
    title.addEventListener('input', () => { piece.name = title.value; preview(); });
    const round = el('input', { type: 'checkbox', checked: piece.round });
    round.addEventListener('change', () => { piece.round = round.checked; if (piece.round) piece.top = null; draw(); });
    const sections = piece.sections.map((sec, j) => el('div', { className: 'seg' },
      el('b', { textContent: j + 1 }),
      field('Высота', sec.h, v => { sec.h = v; }),
      field('Ширина вверху', sec.w, v => { sec.w = v; }),
      patternSelect(sec),
      button('close', 'Удалить участок', () => { if (piece.sections.length > 1) { piece.sections.splice(j, 1); draw(); } }, 'icon')));
    return el('div', { className: 'panel piece' },
      el('div', { className: 'row' }, title, button('trash', 'Удалить деталь', () => { if (design.pieces.length > 1) { design.pieces.splice(i, 1); draw(); } })),
      el('div', { className: 'fields two' },
        field('Ширина низа', piece.cast, v => { piece.cast = v; }),
        field('Сколько таких', piece.count, v => { piece.count = Math.round(v); }, '')),
      el('label', { className: 'check' }, round, piece.round ? ' По кругу (ширина — весь обхват)' : ' По кругу (тогда ширина — весь обхват)'),
      ...sections,
      button('plus', 'Добавить участок', () => { const last = piece.sections.at(-1); piece.sections.push({ w: last.w, h: 10, pat: 'st' }); draw(); }),
      ...(piece.round ? [] : [topBlock(piece)]));
  }));
  preview();
}

function load(d, gauge, state) {
  design = clean(d); nameInput.value = design.name;
  if (gauge) { gSt.value = gauge.gaugeSt; gRows.value = gauge.gaugeRows; }
  yarn.set(state);
  draw();
}

$('#b-template').append(new Option('Начать с заготовки…', ''), ...Object.entries(TEMPLATES).map(([id, t]) => new Option(id === 'blank' ? 'Пустая деталь' : t.name.replace(/^Мо[йяё] /, ''), id)));
$('#b-template').addEventListener('change', e => { if (e.target.value) { panel.fresh(); load(TEMPLATES[e.target.value]); e.target.value = ''; } });
nameInput.addEventListener('input', () => { design.name = nameInput.value; });
$('#b-add').addEventListener('click', () => { if (design.pieces.length < 12) { design.pieces.push({ name: `Деталь ${design.pieces.length + 1}`, cast: 30, count: 1, round: false, sections: [{ w: 30, h: 20, pat: 'st' }] }); draw(); } });
for (const input of [gSt, gRows]) input.addEventListener('input', preview);
$('#b-knit').addEventListener('click', () => {
  document.dispatchEvent(new CustomEvent('knit-custom', { detail: { design: clean(design), gauge: gaugeOf(), yarn: yarn.get() } }));
});

async function loadCharts() {
  try {
    charts = (await listProjects()).filter(p => p.type === 'chart' && validChart(p.chart));
    draw();
  } catch { /* без сохранённых схем */ }
}
document.addEventListener('projects-changed', loadCharts);

export const panel = projectPanel($('#b-projects'), {
  kind: 'yarn', type: 'build', title: () => design.name,
  data: () => ({ params: { design: clean(design), gauge: gaugeOf(), yarn: yarn.get() } }),
  apply: p => load(p.params?.design, p.params?.gauge, p.params?.yarn),
  reset: () => load(TEMPLATES.blank, null, {}),
});
export const openDesign = load;
load(TEMPLATES.hat);
loadCharts();
