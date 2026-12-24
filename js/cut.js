// Конструктор своих деталей из ткани.
import { SHAPES, cleanCut, buildCut } from './cutlogic.js';
import { outlineSvg } from './models.js';
import { showCustom } from './modelview.js';
import { setIcon } from './icons.js';
import { $, projectPanel } from './util.js';

const list = $('#c-pieces'), nameInput = $('#c-name'), allow = $('#c-allow');
const START = { name: 'Моя сумка', allow: 1.5, pieces: [{ name: 'Стенка', shape: 'rect', w: 40, h: 42, count: 2 }, { name: 'Ручка', shape: 'rect', w: 8, h: 60, count: 2 }] };
let design = cleanCut(START);
const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const num = v => Number(String(v).replace(',', '.'));

function preview() { $('#c-preview').innerHTML = outlineSvg(buildCut(design).pieces, 3); }

function field(label, value, set) {
  const input = el('input', { inputMode: 'decimal', autocomplete: 'off', value: String(value).replace('.', ',') });
  input.addEventListener('input', () => { const x = num(input.value); if (x > 0) { set(x); preview(); } });
  return el('label', { className: 'stack' }, el('span', { textContent: label }), input);
}

function draw() {
  list.replaceChildren(...design.pieces.map((p, i) => {
    const title = el('input', { value: p.name, maxLength: 40, ariaLabel: 'Название детали', className: 'title' });
    title.addEventListener('input', () => { p.name = title.value; preview(); });
    const del = setIcon(el('button', { type: 'button' }), 'trash', 'Удалить деталь');
    del.classList.add('icon');
    del.addEventListener('click', () => { if (design.pieces.length > 1) { design.pieces.splice(i, 1); draw(); } });
    const shape = el('select', {}, ...SHAPES.map(([id, label]) => new Option(label, id)));
    shape.value = p.shape;
    shape.addEventListener('change', () => { p.shape = shape.value; draw(); });
    const fold = el('input', { type: 'checkbox', checked: p.fold });
    fold.addEventListener('change', () => { p.fold = fold.checked; preview(); });
    return el('div', { className: 'panel piece' },
      el('div', { className: 'row' }, title, del),
      el('div', { className: 'fields two' },
        el('label', { className: 'stack' }, el('span', { textContent: 'Форма' }), shape),
        field(p.shape === 'circle' ? 'Диаметр, см' : p.shape === 'trap' ? 'Ширина внизу, см' : 'Ширина, см', p.w, v => { p.w = v; }),
        ...(p.shape === 'trap' ? [field('Ширина вверху, см', p.top, v => { p.top = v; })] : []),
        ...(p.shape === 'circle' ? [] : [field('Высота, см', p.h, v => { p.h = v; })]),
        field('Сколько таких', p.count, v => { p.count = Math.round(v); })),
      ...(p.shape === 'circle' ? [] : [el('label', { className: 'check' }, fold, ' Кроить половину со сгибом ткани')]));
  }));
  preview();
}

function load(d) { design = cleanCut(d); nameInput.value = design.name; allow.value = String(design.allow).replace('.', ','); draw(); }
nameInput.addEventListener('input', () => { design.name = nameInput.value; });
allow.addEventListener('input', () => { const x = num(allow.value); if (x > 0) { design.allow = x; preview(); } });
$('#c-add').addEventListener('click', () => { if (design.pieces.length < 20) { design.pieces.push({ name: `Деталь ${design.pieces.length + 1}`, shape: 'rect', w: 30, top: 24, h: 30, count: 1, fold: false }); draw(); } });
$('#c-pdf').addEventListener('click', () => { showCustom(buildCut(design)); location.hash = '#/model'; });

export const panel = projectPanel($('#c-projects'), {
  kind: 'fabric', type: 'cut', title: () => design.name,
  data: () => ({ params: cleanCut(design) }),
  apply: p => load(p.params),
  reset: () => load({ name: 'Моё изделие' }),
});
load(START);
