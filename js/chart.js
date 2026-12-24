import { SYMBOLS, GROUPS, exampleChart, put, glyphSvg, rowBalance, COLOR_NAMES, emptyChart, validChart, resize, rowText, chartSvg, fabricSvg } from './chartlogic.js';
import { PATTERNS, patternChart } from './patterns.js';
import { filetSvg, filetRows } from './crochet.js';
import { $, projectPanel } from './util.js';

let chart = emptyChart(), brush = { color: 1, symbol: 0 }, painting = false;
const undo = [];
const board = $('#board');

const remember = () => { undo.push(chart.cells.slice()); if (undo.length > 50) undo.shift(); };

function render() {
  $('#preview').innerHTML = fabricSvg(chart, Math.max(1, Math.round(36 / chart.cols)), Math.max(1, Math.round(32 / chart.rows)));
  board.innerHTML = chartSvg(chart);
  const svg = board.firstChild;
  svg.removeAttribute('width'); svg.removeAttribute('height');
  const full = (chart.cols * 20 + 48) * 1.2;
  svg.style.width = chart.cols <= 20 ? `min(100%, ${full}px)` : `${full}px`;
  const size = 20;
  svg.insertAdjacentHTML('beforeend', `<rect x="25" y="${(chart.rows - chart.row) * size + 1}" width="${chart.cols * size - 2}" height="${size - 2}" fill="none" stroke="#ffb020" stroke-width="3" pointer-events="none"/>`);
  $('#chart-cols').value = chart.cols; $('#chart-rows').value = chart.rows; $('#chart-round').checked = chart.round;
  chart.colors.forEach((c, i) => { $(`#color-${i}`).value = c; });
  const t = rowText(chart, chart.row);
  $('#row-now').textContent = `Ряд ${chart.row} из ${chart.rows}${chart.round ? '' : t.face ? ' (лицевой)' : ' (изнаночный)'}: ${t.text}`;
  const balance = rowBalance(chart, chart.row);
  if (balance) $('#row-now').append(` Петель после ряда: ${balance > 0 ? '+' : '−'}${Math.abs(balance)}.`);
  if (!$('#filet-panel').hidden) filet();
  $('#all-rows').replaceChildren(...Array.from({ length: chart.rows }, (_, i) =>
    Object.assign(document.createElement('li'), { textContent: rowText(chart, i + 1).text })));
}

function paint(e) {
  const svg = board.firstChild, r = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const x = Math.floor(((e.clientX - r.left) / r.width * vb.width - 24) / 20), y = Math.floor((e.clientY - r.top) / r.height * vb.height / 20);
  if (x < 0 || y < 0 || x >= chart.cols || y >= chart.rows) return;
  const cells = put(chart, x, y, brush.symbol, brush.color);
  if (cells.join() !== chart.cells.join()) { chart.cells = cells; render(); }
}
board.addEventListener('pointerdown', e => { if (!e.isPrimary || e.button) return; remember(); painting = true; paint(e); });
addEventListener('pointermove', e => { if (painting) paint(e); });
for (const type of ['pointerup', 'pointercancel']) addEventListener(type, () => { painting = false; });

function choose(i) {
  brush.symbol = i;
  for (const b of $('#symbols').children) b.setAttribute('aria-pressed', Number(b.dataset.symbol) === i);
  $('#symbol-name').textContent = SYMBOLS[i].name;
}
// кисть показывает один раздел знаков, чтобы не занимать весь экран
function palette(group) {
  $('#symbols').replaceChildren(...GROUPS[group].map(i => {
    const b = Object.assign(document.createElement('button'), { type: 'button', innerHTML: glyphSvg(i), title: SYMBOLS[i].name, ariaLabel: SYMBOLS[i].name });
    b.dataset.symbol = i;
    b.setAttribute('aria-pressed', brush.symbol === i);
    b.addEventListener('click', () => choose(i));
    return b;
  }));
}
for (const name of Object.keys(GROUPS)) $('#symbol-group').append(new Option(name, name));
$('#symbol-group').addEventListener('change', e => palette(e.target.value));
palette('Основные');
// «открыть в редакторе» из справочника знаков
export function loadExample(sym) {
  panel.fresh(); undo.length = 0; reference(null);
  chart = exampleChart(sym);
  const group = Object.keys(GROUPS).find(g => GROUPS[g].includes(sym));
  $('#symbol-group').value = group; brush.symbol = sym; palette(group); choose(sym); render();
}
COLOR_NAMES.forEach((name, i) => {
  const box = document.createElement('label');
  box.className = 'swatch';
  box.innerHTML = `<input type="radio" name="brush-color" value="${i}" ${i === brush.color ? 'checked' : ''}> ${name} <input type="color" id="color-${i}" aria-label="Цвет ${name}">`;
  box.querySelector('[type=radio]').addEventListener('change', () => { brush.color = i; });
  box.querySelector('[type=color]').addEventListener('input', e => { chart.colors[i] = e.target.value; render(); });
  $('#colors').append(box);
});

for (const id of ['#chart-cols', '#chart-rows']) $(id).addEventListener('change', () => {
  const clamp = (v, max) => Math.min(max, Math.max(2, Math.round(Number(v)) || 2));
  undo.length = 0;
  chart = resize(chart, clamp($('#chart-cols').value, 80), clamp($('#chart-rows').value, 100));
  render();
});
$('#chart-round').addEventListener('change', e => { chart.round = e.target.checked; render(); });
$('#undo').addEventListener('click', () => { if (undo.length) { chart.cells = undo.pop(); render(); } });
$('#clear').addEventListener('click', () => { remember(); chart.cells.fill(0); render(); });
$('#row-up').addEventListener('click', () => { chart.row = Math.min(chart.rows, chart.row + 1); render(); });
$('#row-down').addEventListener('click', () => { chart.row = Math.max(1, chart.row - 1); render(); });

PATTERNS.forEach((p, i) => $('#examples').append(new Option(p.name, i)));
$('#examples').addEventListener('change', e => {
  if (e.target.value === '') return;
  remember(); undo.length = 0;
  chart = { ...chart, ...patternChart(Number(e.target.value)), row: 1 };
  e.target.value = '';
  render();
});

// схема, распознанная с фото: открывается как новый проект, рядом — само фото для сверки
function filet() {
  $('#filet-chart').innerHTML = filetSvg(chart);
  const rows = filetRows(chart);
  $('#filet-start').textContent = rows.start;
  $('#filet-rows').replaceChildren(...rows.rows.map(t => Object.assign(document.createElement('li'), { textContent: t })));
}
$('#filet-show').addEventListener('click', () => {
  $('#filet-panel').hidden = !$('#filet-panel').hidden;
  if (!$('#filet-panel').hidden) { filet(); $('#filet-panel').scrollIntoView(); }
});

export function loadScanned(next, photo, message) {
  panel.fresh(); undo.length = 0; chart = next; reference(photo, message); render();
}
function reference(photo, message = '') {
  $('#scan-ref').hidden = !photo;
  if (photo) $('#scan-img').src = photo;
  $('#scan-note').textContent = message;
}

export const panel = projectPanel($('#chart-projects'), {
  kind: 'yarn', type: 'chart',
  data: () => ({ chart: structuredClone(chart) }),
  apply: p => { undo.length = 0; reference(null); chart = validChart(p.chart) ? structuredClone(p.chart) : emptyChart(); render(); },
  reset: () => { undo.length = 0; reference(null); chart = emptyChart(); render(); },
});
render();
