// Экраны «Крючок» и «Знаки».
import { CROCHET, crochetSvg, crochetExample, crochetGroup, circle, circleSvg, raglan, raglanSvg } from './crochet.js';
import { SYMBOLS, GROUPS, glyphSvg, exampleChart, chartSvg, fabricSvg, rowText } from './chartlogic.js';
import { loadExample } from './chart.js';
import { $, fmt, projectPanel } from './util.js';

const form = $('#cr-form');
const FIELDS = ['item', 'kind', 'diameter', 'crows', 'neck', 'chest', 'depth', 'length', 'st10', 'rows10'];
const get = () => Object.fromEntries(FIELDS.map(k => [k, form.elements.namedItem(k).value]));
const defaults = get();
const li = text => Object.assign(document.createElement('li'), { textContent: text });

function render() {
  const v = get(), round = v.item !== 'raglan';
  $('#cr-circle').hidden = !round; $('#cr-raglan').hidden = round;
  if (round) {
    const made = circle({ kind: v.kind, diameter: v.diameter, rows10: v.crows });
    $('#cr-picture').innerHTML = circleSvg(made, v.kind);
    $('#cr-summary').textContent = `Рядов: ${made.rounds.length}, диаметр около ${fmt(made.diameter)} см, всего ${made.total} столбиков.${made.rounds.length > 9 ? ' На схеме первые 9 рядов.' : ''}`;
    $('#cr-steps').replaceChildren(...made.rounds.map(r => li(`${r.text} — ${r.stitches}`)));
  } else {
    const made = raglan(v);
    $('#cr-picture').innerHTML = raglanSvg(made);
    $('#cr-summary').textContent = `Вид сверху до разделения. Обхват по груди около ${fmt(made.width)} см.`;
    $('#cr-steps').replaceChildren(...made.steps.map(s => li(`${s.title}. ${s.text}`)));
  }
}
form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());

function load(params = {}) {
  for (const k of FIELDS) form.elements.namedItem(k).value = typeof params[k] === 'string' ? params[k] : defaults[k];
  render();
}
export const panel = projectPanel($('#cr-projects'), {
  kind: 'yarn', type: 'crochet', title: () => (get().item === 'raglan' ? 'Накидка-реглан' : 'Круг крючком'),
  data: () => ({ params: get() }), apply: p => load(p.params), reset: () => load(),
});
render();

// справочник знаков: у каждого есть пример, открывается нажатием
const card = (svg, name, how, more) => {
  const box = document.createElement('details');
  box.className = 'sign-card';
  box.innerHTML = `<summary><span class="sign">${svg}</span><span class="words"><b></b><span></span></span></summary><div class="example"></div>`;
  box.querySelector('b').textContent = name; box.querySelector('.words span').textContent = how;
  // картинка примера строится только когда её открыли
  box.addEventListener('toggle', () => { const e = box.querySelector('.example'); if (box.open && !e.childElementCount) e.append(...more()); });
  return box;
};
const el = (tag, props) => Object.assign(document.createElement(tag), props);
const knitExample = i => () => {
  const chart = exampleChart(i);
  const open = el('button', { type: 'button', textContent: 'Открыть в редакторе', className: 'small' });
  open.addEventListener('click', () => { loadExample(i); location.hash = '#/chart'; });
  return [el('div', { className: 'pair', innerHTML: chartSvg(chart, 14) + fabricSvg(chart, 1, 1) }), el('p', { className: 'hint', textContent: `Ряд 1: ${rowText(chart, 1).text}` }), open];
};
const hookExample = i => () => [el('div', { className: 'preview', innerHTML: crochetExample(i) }),
  el('p', { className: 'hint', textContent: `Пример: *${CROCHET[i].name.toLowerCase()}, 2 воздушные петли* — повторять по ряду из столбиков с накидом.` })];
const words = s => (s.rs ? (s.rs === s.ws ? s.rs : `лиц. ряд: ${s.rs}; изн. ряд: ${s.ws}`) : 'клетка не вяжется');
const knit = Object.entries(GROUPS).flatMap(([group, ids]) => ids.map(i => ({ group, node: card(glyphSvg(i), SYMBOLS[i].name, words(SYMBOLS[i]), knitExample(i)) })));
const hook = CROCHET.map((c, i) => ({ group: crochetGroup(c.name), node: card(crochetSvg(i), c.name, c.how, hookExample(i)) }));
let tab = 'knit';
function signs() {
  const q = $('#sg-search').value.trim().toLowerCase().replaceAll('ё', 'е');
  const list = (tab === 'knit' ? knit : hook).filter(c => c.node.querySelector('summary').textContent.toLowerCase().replaceAll('ё', 'е').includes(q));
  const names = [...new Set((tab === 'knit' ? knit : hook).map(c => c.group))];
  $('#sg-list').replaceChildren(...names.flatMap(name => {
    const own = list.filter(c => c.group === name);
    return own.length ? [el('h3', { textContent: `${name} · ${own.length}` }), ...own.map(c => c.node)] : [];
  }));
  $('#sg-count').textContent = `Знаков: ${list.length}`;
  for (const t of ['knit', 'hook']) $(`#sg-${t}`).setAttribute('aria-pressed', t === tab);
}
for (const t of ['knit', 'hook']) $(`#sg-${t}`).addEventListener('click', () => { tab = t; signs(); });
$('#sg-search').addEventListener('input', signs);
signs();
