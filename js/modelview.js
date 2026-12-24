// Экран модели из каталога или распознанного лекала: детали, раскладка, PDF.
import { MODELS, SIZES, sizeValues, buildModel, outlineSvg } from './models.js';
import { layoutPieces, mainPieces, extraText, modeText, buildModelPdf } from './modelpdf.js';
import { helpFor, levelOf, LEVELS } from './help.js';
import { stock } from './stash.js';
import { matchFabric } from './stashlogic.js';
import { $, download, projectPanel } from './util.js';

const form = $('#model-form');
let current = 'sun', custom = null, garment = null;

const params = () => Object.fromEntries(MODELS[current].fields.map(f => [f.key, form.elements.namedItem(f.key)?.value ?? String(f.def)]));

function fields(values = {}) {
  $('#model-size-row').hidden = !!custom || !hasBody(MODELS[current].fields);
  $('#model-size').value = '';
  $('#model-fields').replaceChildren(...(custom ? [] : MODELS[current].fields.map(f => fieldBox(f, values[f.key], f.key === 'fullness' ? '×' : 'см'))));
  $('#model-help').hidden = !!custom;
}

// поле мерки с подсказкой, как её снять
export function fieldBox(f, value, unit) {
  const box = document.createElement('label');
  box.innerHTML = '<span></span><span class="num"><input inputmode="decimal" autocomplete="off"><em></em></span><small class="how"></small>';
  box.firstChild.textContent = f.label; box.querySelector('em').textContent = unit;
  box.querySelector('small').textContent = helpFor(f.key);
  const input = box.querySelector('input');
  input.name = f.key; input.value = String(value ?? f.def).replace('.', ',');
  return box;
}
export function helpToggle(button, form) {
  button.addEventListener('click', () => {
    const on = form.classList.toggle('help-on');
    button.setAttribute('aria-pressed', on);
  });
}

// стандартный размер подставляет мерки тела
export function sizeSelect(select, form, getFields, after) {
  // ключи-числа объект ставит первыми, поэтому взрослые идут раньше детских
  select.replaceChildren(new Option('Свои мерки', ''), ...Object.entries(SIZES).map(([key, s]) => new Option(s.label, key)));
  select.addEventListener('change', e => {
    e.stopPropagation();
    for (const [key, value] of Object.entries(sizeValues(getFields(), select.value))) {
      const input = form.elements.namedItem(key);
      if (input) input.value = String(value).replace('.', ',');
    }
    after();
  });
  select.addEventListener('input', e => e.stopPropagation());
}
const hasBody = fields => fields.some(f => ['chest', 'waist', 'hips', 'neck', 'head'].includes(f.key));

function render() {
  garment = custom ?? buildModel(current, params());
  $('#model-title').textContent = garment.title;
  $('#model-notes').textContent = [...(garment.notes ?? []), ...(garment.info ?? [])].join(' ');
  $('#model-pieces').innerHTML = outlineSvg(garment.pieces, 3);
  const width = Number($('#model-width').value), nap = $('#model-nap').checked, fab = layoutPieces(mainPieces(garment.pieces), width, nap);
  const svg = $('#model-cloth');
  svg.style.display = fab.ok ? '' : 'none';
  if (fab.ok) {
    svg.setAttribute('viewBox', `-5 -5 ${fab.length + 10} ${fab.width + 10}`);
    svg.innerHTML = `<path class="guide" d="M0 0H${fab.length}V${fab.width}H0Z"/>` + fab.items.map(it =>
      `<path d="M${it.outline.map(([x, y]) => `${y.toFixed(1)} ${x.toFixed(1)}`).join('L')}Z"/>`).join('');
  }
  $('#model-cloth-note').textContent = fab.ok ? `Длина отреза ${fab.cm} см при ширине ${width} см, плюс запас на усадку. ${modeText(fab)}` : fab.message;
  // что купить
  const need = [];
  if (fab.ok) need.push(`Ткань: ${fab.cm} см при ширине ${width} см (возьмите на 10 см больше на усадку)`);
  const extra = extraText(garment.pieces, width, nap);
  if (extra) need.push(extra);
  if (garment.notions) need.push(`Дополнительно: ${garment.notions}`);
  const main = mainPieces(garment.pieces);
  const found = matchFabric(stock.fabric, w => { const r = layoutPieces(main, w, nap); return r.ok ? r.cm : null; });
  if (found[0]) need.push(found[0].enough ? `В запасах хватит: «${found[0].name}» (нужно ${found[0].need} см из ${found[0].length})`
    : `В запасах подходящего отреза нет: «${found[0].name}» ${found[0].need === null ? 'слишком узкая' : `коротка, нужно ${found[0].need + 10} см`}`);
  need.push('Принтер и листы A4, скотч, ножницы');
  $('#model-need').replaceChildren(...need.map(t => Object.assign(document.createElement('li'), { textContent: t })));
  $('#model-level').textContent = custom ? '' : `Сложность: ${LEVELS[levelOf(current)].toLowerCase()}.`;
  $('#model-steps').replaceChildren(...(garment.steps ?? []).map(s => Object.assign(document.createElement('li'), { textContent: s })));
  $('#model-steps-box').hidden = !garment.steps?.length;
  $('#model-projects').hidden = !!custom;
}

export function showModel(id, values) { custom = null; current = MODELS[id] ? id : 'sun'; fields(values); render(); }
export function showCustom(g) { custom = g; fields(); render(); }

document.addEventListener('stash-loaded', () => { if (garment) render(); });
helpToggle($('#model-help'), form);
sizeSelect($('#model-size'), form, () => MODELS[current].fields, render);
form.addEventListener('input', () => { $('#model-size').value = ''; render(); });
form.addEventListener('submit', e => e.preventDefault());
$('#model-pdf').addEventListener('click', async () => {
  try {
    const title = panel.title() && !custom ? panel.title() : garment.title;
    const bytes = await buildModelPdf(window.PDFLib, garment, { fabricWidth: Number($('#model-width').value), nap: $('#model-nap').checked, title });
    download(bytes, `${title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'pattern'}.pdf`, 'application/pdf');
    $('#model-status').textContent = 'Готово.';
  } catch (e) { $('#model-status').textContent = `Не удалось создать PDF: ${e.message}`; }
});

export const panel = projectPanel($('#model-projects'), {
  kind: 'fabric', type: 'model',
  data: () => ({ model: current, params: params() }),
  apply: p => showModel(p.model, p.params),
  reset: () => showModel(current),
});
showModel('sun');
