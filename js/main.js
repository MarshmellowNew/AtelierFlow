// Главная страница и переходы между разделами.
import { panel as skirtPanel } from './app.js';
import { panel as calcPanel } from './knit.js';
import { panel as chartPanel } from './chart.js';
import { addFile, openFile } from './file.js';
import { panel as modelPanel, showModel } from './modelview.js';
import { MODELS } from './models.js';
import { preset } from './app.js';
import { panel as knitPanel, showKnit } from './knitview.js';
import { KNIT } from './knitmodels.js';
import { panel as buildPanel, openDesign } from './build.js';
import { panel as cutPanel } from './cut.js';
import { currentDesign } from './knitview.js';
import './scanview.js';
import './technique.js';
import { panel as crochetPanel } from './crochetview.js';
import { restoreDrafts } from './draft.js';
import './screen.js';
import './stash.js';
import { setIcon, foldHints } from './icons.js';
import { LEVELS, levelOf } from './help.js';
import { thumbnail, PASTEL, modelPicture, skirtPicture, knitPicture } from './media.js';
import { listProjects, saveProject } from './store.js';
import { $, changed, kindOf, typeOf, download } from './util.js';

const SUB = { home: 'Выкройки и расчёты для вязания', fabric: 'Ткань: прямая юбка по меркам', yarn: 'Пряжа: расчёты для вязания', chart: 'Пряжа: схема по клеткам', file: 'Мой файл', model: 'Ткань: модель', knit: 'Пряжа: вяжем по шагам', build: 'Пряжа: своя вещь', cut: 'Ткань: своё изделие', scan: 'Схема с листа в клетку', tech: 'Как вязать петли', crochet: 'Крючок', signs: 'Условные обозначения', 'catalog-fabric': 'Модели из ткани', 'catalog-yarn': 'Вязаные вещи', stash: 'Мои запасы' };
const PAGES = { skirt: ['fabric', skirtPanel], calc: ['yarn', calcPanel], chart: ['chart', chartPanel], model: ['model', modelPanel], knitmodel: ['knit', knitPanel], build: ['build', buildPanel], cut: ['cut', cutPanel], crochet: ['crochet', crochetPanel] };
const LABELS = { skirt: 'Юбка по меркам', calc: 'Расчёт', chart: 'Схема по клеткам', file: 'Свой файл', model: 'Модель', knitmodel: 'Вяжу', build: 'Моя вещь', cut: 'Мои детали', crochet: 'Крючок' };

// позиция прокрутки каждого экрана помнится, поэтому возврат не бросает в начало
let memory = {};
try { memory = JSON.parse(sessionStorage.getItem('places') || '{}'); } catch { /* начнём заново */ }
let shown = null, depth = 0;
const app = $('#app');
const placeKey = view => (view === 'home' ? `home:${$('#tab-yarn').getAttribute('aria-pressed') === 'true' ? 'yarn' : 'fabric'}` : view);
const remember = () => { if (shown) memory[placeKey(shown)] = app.scrollTop; };
const keep = () => {
  remember();
  try { sessionStorage.setItem('places', JSON.stringify(memory)); localStorage.setItem('last', location.hash); } catch { /* без памяти */ }
};
const restore = () => {
  const y = memory[placeKey(shown)] ?? 0;
  app.scrollTop = y;
  // картинки и списки появляются чуть позже — доводим позицию
  if (y) for (const delay of [60, 250]) setTimeout(() => { if (Math.abs(app.scrollTop - y) > 2 && app.scrollTop < y) app.scrollTop = y; }, delay);
};
// открытая заново вещь начинается с начала
const fresh = view => { delete memory[view]; };

function route() {
  const id = location.hash.replace('#/', '') || 'home';
  const view = Object.hasOwn(SUB, id) ? id : 'home';
  if (view === 'file' && !opened) { location.replace('#/'); return; }
  for (const key of Object.keys(SUB)) $(`#view-${key}`).hidden = key !== view;
  $('#subtitle').textContent = SUB[view];
  $('#back').hidden = view === 'home';
  shown = view;
  restore();
}
app.addEventListener('scroll', remember, { passive: true });
addEventListener('pagehide', keep);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') keep(); });
// «назад» возвращает на предыдущий экран, а не всегда на главную
addEventListener('hashchange', () => { depth++; });
$('#back').addEventListener('click', e => { if (depth > 0) { e.preventDefault(); depth -= 2; history.back(); } });

let opened = false;
function open(p) {
  const type = typeOf(p);
  if (type === 'file') { opened = true; openFile(p); location.hash = '#/file'; return; }
  const [hash, panel] = PAGES[type];
  fresh(hash);
  panel.open(p);
  location.hash = `#/${hash}`;
}

const say = t => { $('#home-status').textContent = t; };
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { say(`Ошибка: ${e?.message ?? e}`); } };

function card(p) {
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'project' });
  const src = thumbnail(p);
  const pic = document.createElement(src ? 'img' : 'span');
  pic.className = 'thumb';
  if (src) { pic.src = src; pic.alt = ''; } else pic.textContent = 'нет картинки';
  b.append(pic,
    Object.assign(document.createElement('b'), { textContent: p.name }),
    Object.assign(document.createElement('small'), { textContent: LABELS[typeOf(p)] ?? '' }));
  b.addEventListener('click', () => open(p));
  return b;
}

// раз в две недели напоминаем сохранить копию: проекты живут только в браузере
function backupNote(total) {
  let last = 0;
  try { last = Number(localStorage.getItem('backup')) || 0; } catch { return; }
  const note = $('#backup');
  note.hidden = !(total >= 3 && Date.now() - last > 14 * 864e5);
  note.textContent = 'Сохраните копию проектов: кнопка экспорта внизу.';
}

const drawHome = guard(async () => {
  const all = (await listProjects()).filter(p => Object.hasOwn(LABELS, typeOf(p)));
  for (const kind of ['fabric', 'yarn']) {
    const items = all.filter(p => kindOf(p) === kind).map(card);
    $(`#list-${kind}`).replaceChildren(...(items.length ? items
      : [Object.assign(document.createElement('p'), { className: 'note', textContent: 'Пока пусто. Нажмите «Новый».' })]));
  }
  backupNote(all.length);
  if (shown === 'home') restore();
});

for (const kind of ['fabric', 'yarn']) $(`#upload-${kind}`).addEventListener('change', guard(async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  say('Загружаю…');
  open(await addFile(file, kind));
  say('');
}));
$('#new-chart').addEventListener('click', () => { $('#chart-projects .p-new').click(); location.hash = '#/chart'; });

const toDataUrl = blob => new Promise((ok, fail) => {
  const r = new FileReader();
  r.onload = () => ok(r.result);
  r.onerror = () => fail(r.error);
  r.readAsDataURL(blob);
});

$('#export').addEventListener('click', guard(async () => {
  const projects = await listProjects();
  if (!projects.length) return say('Сначала сохраните хотя бы один проект.');
  const out = await Promise.all(projects.map(async ({ blob, ...p }) => (blob ? { ...p, file: await toDataUrl(blob) } : p)));
  download(JSON.stringify({ app: 'atelier-flow', version: 2, projects: out }), 'atelier-flow.json', 'application/json');
  try { localStorage.setItem('backup', Date.now()); } catch { /* без памяти */ }
  $('#backup').hidden = true;
}));
$('#import').addEventListener('change', guard(async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const data = JSON.parse(await file.text());
  const isFile = p => typeof p.file === 'string' && /^data:(image\/(png|jpeg|webp|gif)|application\/pdf);base64,/.test(p.file);
  const valid = data?.app === 'atelier-flow' && Array.isArray(data.projects) &&
    data.projects.every(p => typeof p.id === 'string' && typeof p.name === 'string' && (p.measures || p.yarn || p.chart || p.params || isFile(p)));
  if (!valid) return say('Это не файл проектов Atelier Flow.');
  for (const { file: url, ...p } of data.projects) await saveProject(url ? { ...p, blob: await (await fetch(url)).blob() } : p);
  changed(); say(`Загружено проектов: ${data.projects.length}.`);
}));

// каталог моделей с цветными картинками
const svgImg = svg => Object.assign(document.createElement('img'), { className: 'thumb', alt: '', loading: 'lazy', src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}` });
const tone = i => PASTEL[i % PASTEL.length];
const catalog = [
  ...[['straight', 'Прямая юбка'], ['pencil', 'Юбка-карандаш'], ['aline', 'Юбка-трапеция']].map(([shape, name], i) => ({
    name, group: 'Юбки', level: 2, svg: skirtPicture({ shape }, tone(i)), go: () => { fresh('fabric'); skirtPanel.fresh(); preset(shape); location.hash = '#/fabric'; },
  })),
  ...Object.entries(MODELS).map(([id, m], i) => ({ name: m.name, group: m.group, level: levelOf(id), svg: modelPicture(id, tone(i + 3)), go: () => { fresh('model'); modelPanel.fresh(); showModel(id); location.hash = '#/model'; } })),
];

// каталог по разделам, с поиском и фильтрами
function groups(root, items, order) {
  const el = (tag, props) => Object.assign(document.createElement(tag), props);
  const search = el('input', { type: 'search', placeholder: 'Поиск', className: 'search' });
  search.setAttribute('aria-label', 'Поиск по каталогу');
  const chips = el('div', { className: 'chips' }), empty = el('p', { className: 'hint', textContent: 'Ничего не нашлось. Попробуйте другое слово или фильтр «Все».', hidden: true });
  let group = '', easy = false;
  const blocks = order.map(title => ({ title, head: el('h3', { textContent: title }), list: el('div', { className: 'list' }) }));
  const cards = items.map(item => {
    const b = el('button', { type: 'button', className: 'project' });
    const img = svgImg(item.svg);
    b.append(img, el('b', { textContent: item.name }), el('small', { textContent: '●'.repeat(item.level) + '○'.repeat(3 - item.level), title: LEVELS[item.level], ariaLabel: LEVELS[item.level], className: `level l${item.level}` }));
    b.addEventListener('click', item.go);
    blocks[order.indexOf(item.group)].list.append(b);
    return { b, item };
  });
  const apply = () => {
    const q = search.value.trim().toLowerCase().replaceAll('ё', 'е');
    for (const { b, item } of cards) b.hidden = !(item.name.toLowerCase().replaceAll('ё', 'е').includes(q) && (!group || item.group === group) && (!easy || item.level === 1));
    for (const x of blocks) x.head.hidden = x.list.hidden = ![...x.list.children].some(b => !b.hidden);
    empty.hidden = cards.some(c => !c.b.hidden);
  };
  const chip = (text, on, click) => { const c = el('button', { type: 'button', textContent: text }); c.setAttribute('aria-pressed', on); c.addEventListener('click', () => click(c)); return c; };
  const all = ['', ...order].map(g => chip(g || 'Все', g === '', c => { group = g; all.forEach(x => x.setAttribute('aria-pressed', x === c)); apply(); }));
  const star = chip('', false, c => { easy = !easy; c.setAttribute('aria-pressed', easy); apply(); });
  chips.append(setIcon(star, 'star', 'Для новичка'), ...all);
  search.addEventListener('input', apply);
  root.replaceChildren(search, chips, empty, ...blocks.flatMap(x => [x.head, x.list]));
}
groups($('#catalog'), catalog, ['Комплекты', 'Юбки', 'Брюки', 'Верх', 'Верхняя одежда', 'Платья и халаты', 'Для дома и аксессуары']);
groups($('#knit-catalog'), Object.entries(KNIT).map(([id, m], i) => ({
  name: m.name, group: m.group, level: levelOf(id), svg: knitPicture(id, i), go: () => { fresh('knit'); knitPanel.fresh(); showKnit(id); location.hash = '#/knit'; },
})), ['Шапки и шарфы', 'Носки и варежки', 'Одежда', 'Для дома']);
// вкладки главной; выбранная запоминается
function tab(id) {
  for (const k of ['fabric', 'yarn']) {
    $(`#home-${k}`).hidden = k !== id;
    $(`#tab-${k}`).setAttribute('aria-pressed', k === id);
  }
  try { localStorage.setItem('tab', id); } catch { /* без памяти вкладки */ }
}
for (const k of ['fabric', 'yarn']) $(`#tab-${k}`).addEventListener('click', () => { remember(); tab(k); restore(); });
try { if (localStorage.getItem('tab') === 'yarn') tab('yarn'); } catch { /* по умолчанию ткань */ }
$('#km-edit').addEventListener('click', () => {
  const { design, gauge, yarn } = currentDesign();
  buildPanel.fresh(); openDesign(design, gauge, yarn); location.hash = '#/build';
});
addEventListener('hashchange', route);
// Safari на iPhone не слушается мета-тега: щипок и двойное касание отменяются здесь
for (const type of ['gesturestart', 'gesturechange', 'dblclick']) document.addEventListener(type, e => e.preventDefault(), { passive: false });
document.addEventListener('projects-changed', drawHome);
route();
drawHome();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => say('Офлайн-режим недоступен.'));
// после того как все разделы нарисованы
foldHints();
// то, что было на экране до перезагрузки, возвращается на место
restoreDrafts();
try {
  const last = localStorage.getItem('last');
  if (!location.hash && last && last !== '#/' && last !== '#/file') location.hash = last;
} catch { /* начнём с главной */ }
