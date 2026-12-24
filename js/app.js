import { calculate, FIELDS, DEFAULTS } from './calc.js';
import { drawPieces, drawConstruction } from './draw.js';
import { buildPdf, tileGrid } from './pdf.js';
import { buildPieces, layout } from './pieces.js';
import { fabricLayout, layoutText, sewing, NO_VENT, SEWING_SOURCE } from './guide.js';
import { $, fmt, download, projectPanel } from './util.js';

let view = 'pieces', result = null;

const form = $('#form');
for (const [key, label, def, , , required] of FIELDS) {
  const box = document.createElement('label');
  box.innerHTML = `<span>${label}${required ? '' : ' <i>необязательно</i>'}</span>
    <span class="num"><input name="${key}" inputmode="decimal" autocomplete="off" value="${String(def).replace('.', ',')}"><em>см</em></span>`;
  $(key.startsWith('ease') ? '#eases' : key === 'ventHeight' ? '#vent-fields' : '#measures').append(box);
}

const FLAGS = ['stiff', 'vent', 'splitBelt', 'nap'];
const read = () => {
  const m = {};
  for (const [key] of FIELDS) {
    const raw = form.elements.namedItem(key).value.trim().replace(',', '.');
    m[key] = raw === '' ? null : Number(raw);
  }
  for (const key of FLAGS) m[key] = form.elements[key].checked;
  m.shape = form.elements.shape.value;
  return m;
};
const fill = m => {
  for (const [key, , def] of FIELDS) {
    const v = key in m ? m[key] : def; // в старых проектах нет новых полей
    form.elements.namedItem(key).value = v == null ? '' : String(v).replace('.', ',');
  }
  for (const key of FLAGS) form.elements[key].checked = !!m[key];
  form.elements.shape.value = ['aline', 'pencil'].includes(m.shape) ? m.shape : 'straight';
};

let fab = null;
function render() {
  const m = read();
  result = calculate(m);
  $('#vent-fields').hidden = !(m.vent || m.shape === 'pencil');
  fab = result.ok ? fabricLayout(result, fabricWidth(), m) : null;
  const msgs = [...result.errors.map(t => ['error', t]), ...result.warnings.map(t => ['warn', t])];
  $('#messages').replaceChildren(...msgs.map(([cls, t]) => Object.assign(document.createElement('p'), { className: cls, textContent: t })));
  $('#pdf').disabled = $('#test').disabled = !result.ok;
  drawFabric();
  drawSteps(m);
  const svg = $('#svg');
  if (!result.ok) { svg.innerHTML = ''; $('#stats').textContent = ''; return; }
  const { viewBox, body } = view === 'pieces' ? drawPieces(result, { splitBelt: !!fab.split }) : drawConstruction(result);
  svg.setAttribute('viewBox', viewBox);
  svg.innerHTML = body;
  const darts = panel => result.darts.filter(d => d.panel === panel).map(d => fmt(d.width)).join(' + ');
  const sheets = tileGrid(layout(buildPieces(result, { splitBelt: !!fab.split }))).tiles.length;
  $('#stats').innerHTML = [
    ['Сумма вытачек', fmt(result.total)], ['Боковая', fmt(result.side)], ['Задние', darts('back')],
    ['Передние', darts('front')], ['Пояс', `${fmt(result.belt.length)} × ${result.belt.width}`], ['Листов A4', `${sheets} + 2`],
  ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
}

const fabricWidth = () => Number($('#fabric').value);

function drawFabric() {
  const svg = $('#cloth'), note = $('#cloth-note');
  svg.style.display = fab?.ok ? '' : 'none';
  if (!fab?.ok) { note.textContent = fab?.message ?? ''; return; }
  // на экране ткань лежит горизонтально: долевая — слева направо
  svg.setAttribute('viewBox', `-5 -5 ${fab.length + 10} ${fab.width + 10}`);
  svg.innerHTML = `<path class="guide" d="M0 0H${fab.length}V${fab.width}H0Z"/>` + fab.items.map(it =>
    `<path d="M${it.outline.map(([x, y]) => `${y.toFixed(1)} ${x.toFixed(1)}`).join('L')}Z"/>` +
    `<text class="sub" text-anchor="middle" x="${it.y + it.h / 2}" y="${it.x + it.w / 2}">${it.name}</text>`).join('');
  note.textContent = `Длина отреза: не меньше ${fab.cm} см при ширине ${fab.fabricWidth} см, плюс запас на усадку. ${layoutText(fab)}`;
}

function drawSteps(m) {
  $('#steps').replaceChildren(...(result.ok ? sewing(result, { splitBelt: !!fab?.split }) : []).map(([head, body]) => {
    const li = document.createElement('li');
    li.append(Object.assign(document.createElement('b'), { textContent: head }), ` ${body}`);
    return li;
  }));
  $('#vent').textContent = result.vent || result.flare > 0 ? '' : NO_VENT;
}

$('#source').href = SEWING_SOURCE;
$('#fabric').addEventListener('change', render);

const title = () => panel.title() || 'Прямая юбка';
const fileName = () => title().replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'skirt';

async function makePdf(testOnly) {
  try {
    const bytes = await buildPdf(window.PDFLib, result, { testOnly, title: title(), fabricWidth: fabricWidth(), splitBelt: read().splitBelt, nap: read().nap });
    download(bytes, `${fileName()}${testOnly ? ' проверка' : ''}.pdf`, 'application/pdf');
  } catch (e) { $('#fabric-projects .p-status').textContent = `Не удалось создать PDF: ${e.message}`; }
}

form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => {
  view = b.dataset.view;
  document.querySelectorAll('[data-view]').forEach(x => x.setAttribute('aria-pressed', x === b));
  render();
}));
$('#pdf').addEventListener('click', () => makePdf(false));
$('#test').addEventListener('click', () => makePdf(true));

export function preset(shape) {
  fill({ ...DEFAULTS, shape }); render();
}

export const panel = projectPanel($('#fabric-projects'), {
  kind: 'fabric',
  type: 'skirt',
  data: () => ({ measures: read(), fabric: fabricWidth() }),
  apply: p => { fill(p.measures ?? DEFAULTS); $('#fabric').value = [150, 140, 110, 90].includes(p.fabric) ? p.fabric : 150; render(); },
  reset: () => { fill(DEFAULTS); render(); },
});

render();
