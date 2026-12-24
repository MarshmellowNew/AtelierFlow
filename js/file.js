// Просмотр загруженного лекала или схемы: масштаб и печать для ткани, отметка ряда для пряжи.
import { openSource, thumbOf, ACCEPT } from './media.js';
import { buildTiles, sheetGrid, MAX_SHEETS } from './tile.js';
import { tracer } from './traceview.js';
import { saveProject, deleteProject } from './store.js';
import { $, fmt, changed, kindOf, download } from './util.js';

const view = $('#stage'), ctx = view.getContext('2d');
let project = null, source = null, page = null, points = [], measuring = false, ticket = 0;
const say = t => { $('#file-status').textContent = t; };
const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { say(`Ошибка: ${e?.message ?? e}`); } };

let plan = null, sheet = null; // описание листов и склеенный размер
const state = () => (project.pages[sheet === null ? project.page : `sheet:${sheet}`] ??= {});
const widthMm = () => state().widthMm ?? page.widthMm;

const trace = tracer({
  canvas: view, say, widthMm: () => (page ? widthMm() : null),
  getState: () => (project ? state() : null), getPage: () => page, redraw: () => draw(),
});

export async function addFile(file, kind) {
  if (!ACCEPT.includes(file.type)) throw new Error('Подойдут картинки PNG, JPG, WEBP, GIF и файлы PDF.');
  if (file.size > 30e6) throw new Error('Файл больше 30 МБ.');
  const blob = file.slice(0, file.size, file.type);
  const src = await openSource(blob);
  const first = await src.open(1);
  src.close();
  const p = { id: crypto.randomUUID(), kind, type: 'file', name: file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Без названия',
    updated: Date.now(), blob, thumb: thumbOf(first.canvas), page: 1, pages: {}, row: 1, line: 0.9, rowHeight: 0.03 };
  await saveProject(p);
  changed();
  return p;
}

export const openFile = guard(async p => {
  const mine = ++ticket;
  source?.close(); source = null; page = null; plan = null; sheet = null;
  $('#sheet-box').hidden = true;
  project = { ...p, pages: structuredClone(p.pages ?? {}), page: p.page || 1, row: p.row || 1, line: p.line ?? 0.9, rowHeight: p.rowHeight ?? 0.03 };
  view.width = view.height = 1;
  $('#file-name').value = project.name;
  $('#file-fabric').hidden = kindOf(project) !== 'fabric';
  $('#file-yarn').hidden = kindOf(project) !== 'yarn';
  say('Открываю…'); info();
  const src = await openSource(project.blob);
  if (mine !== ticket) return src.close();
  source = src;
  $('#file-page-box').hidden = src.pages < 2;
  $('#file-page').replaceChildren(...Array.from({ length: src.pages }, (_, i) => new Option(`Страница ${i + 1}`, i + 1)));
  await showPage(Math.min(project.page, src.pages));
  if (kindOf(project) === 'fabric' && src.analyse) {
    say('Читаю листы и размеры…');
    const found = await src.analyse();
    if (source !== src) return;
    plan = found;
    if (plan) {
      $('#sheet-box').hidden = false;
      $('#sheet-size-row').hidden = !plan.sizes.length;
      $('#sheet-size').replaceChildren(...plan.sizes.map(s => new Option(s, s)));
      if (plan.sizes.length) $('#sheet-size').value = plan.sizes.includes(project.size) ? project.size : plan.sizes.includes('M') ? 'M' : plan.sizes[plan.sizes.length >> 1];
      $('#sheet-info').textContent = (plan.tiles.length ? `Выкройка из ${plan.tiles.length} листов: приложение склеит их само.` : 'В файле несколько размеров.') +
        (plan.sizes.length ? ' Выберите свой размер.' : '');
      if (project.sheet !== undefined) return showSheet();
    }
  }
  say('');
});

async function showSheet(recognise = false) {
  const mine = ++ticket, size = plan.sizes.length ? $('#sheet-size').value : '';
  page = null; info(); trace.reset();
  say(plan.tiles.length ? 'Склеиваю листы…' : 'Готовлю размер…');
  const next = await source.assemble(plan, size, project.page);
  if (mine !== ticket) return;
  sheet = project.sheet = size; project.size = size; page = next; points = []; measuring = false; delete view.dataset.measuring;
  view.width = page.canvas.width; view.height = page.canvas.height;
  draw(); info(); trace.reset();
  say('');
  // без слоёв размеры не разделить — тогда ищем с обычным закрытием разрывов
  if (recognise || !state().pieces) trace.recognise({ gaps: size ? [1, 2] : undefined, limit: 2100, texts: page.texts });
}

async function showPage(n) {
  const mine = ++ticket;
  page = null; sheet = null; info(); trace.reset();
  const next = await source.open(n);
  if (mine !== ticket) return;
  project.page = n; page = next; points = []; measuring = false; delete view.dataset.measuring;
  $('#file-page').value = n;
  view.width = page.canvas.width; view.height = page.canvas.height;
  draw(); info(); trace.reset();
}

function draw() {
  if (!page) return;
  ctx.drawImage(page.canvas, 0, 0);
  const u = view.width / 1000;
  if (kindOf(project) === 'yarn') {
    const h = project.rowHeight * view.height, y = project.line * view.height;
    ctx.fillStyle = 'rgba(255,176,32,.3)'; ctx.fillRect(0, y - h / 2, view.width, h);
    ctx.strokeStyle = '#e08a00'; ctx.lineWidth = 2 * u; ctx.strokeRect(0, y - h / 2, view.width, h);
  } else {
    trace.draw(ctx);
    if (!points.length) return;
    ctx.strokeStyle = ctx.fillStyle = '#e0245e'; ctx.lineWidth = 3 * u;
    for (const p of points) { ctx.beginPath(); ctx.arc(...p, 7 * u, 0, 7); ctx.fill(); }
    if (points.length === 2) { ctx.beginPath(); ctx.moveTo(...points[0]); ctx.lineTo(...points[1]); ctx.stroke(); }
  }
}

function info() {
  $('#row-counter').textContent = project ? `Ряд ${project.row}` : '';
  if (project) $('#row-size').value = project.rowHeight;
  const ready = !!page && !!widthMm();
  $('#tile').disabled = true;
  $('#calib-ok').disabled = points.length !== 2;
  if (!page) { $('#size-info').textContent = ''; return; }
  if (!ready) { $('#size-info').textContent = 'Масштаб неизвестен. Отметьте на лекале отрезок известной длины, например сторону контрольного квадрата.'; return; }
  const w = widthMm(), h = w * page.canvas.height / page.canvas.width, n = sheetGrid(w, h).count;
  $('#size-info').textContent = `В печати: ${fmt(w / 10)} × ${fmt(h / 10)} см, листов A4: ${n} + 1 обзорный.` +
    (state().widthMm ? ' Масштаб задан вами.' : ' Размер взят из PDF (100%).') + (n > MAX_SHEETS ? ' Это слишком много: проверьте масштаб.' : '');
  if (sheet === null && !state().widthMm && project.blob.type === 'application/pdf' && w <= 217 && h <= 298)
    $('#size-info').textContent += ' Страница и так не больше A4: проще напечатать сам файл на 100%.';
  $('#tile').disabled = n > MAX_SHEETS;
}

view.addEventListener('click', e => {
  if (!page) return;
  const r = view.getBoundingClientRect();
  const p = [(e.clientX - r.left) / r.width * view.width, (e.clientY - r.top) / r.height * view.height];
  if (kindOf(project) === 'yarn') project.line = p[1] / view.height;
  else if (measuring) { if (points.length === 2) points = []; points.push(p); }
  draw(); info();
});
$('#file-zoom').addEventListener('input', e => { view.style.width = `${e.target.value}%`; });
$('#file-page').addEventListener('change', guard(e => { delete project.sheet; return showPage(Number(e.target.value)); }));
$('#sheet-go').addEventListener('click', guard(() => plan && showSheet(true)));
$('#sheet-size').addEventListener('change', guard(() => sheet !== null && showSheet()));
$('#calib').addEventListener('click', () => { measuring = true; view.dataset.measuring = '1'; points = []; draw(); info(); say('Нажмите на чертеже начало и конец отрезка.'); });
$('#calib-ok').addEventListener('click', () => {
  const cm = Number($('#calib-cm').value.replace(',', '.'));
  const px = points.length === 2 ? Math.hypot(points[1][0] - points[0][0], points[1][1] - points[0][1]) : 0;
  if (!(cm > 0 && cm <= 500 && px > 5)) return say('Отметьте две разные точки и введите длину в сантиметрах.');
  state().widthMm = cm * 10 / px * view.width;
  measuring = false; delete view.dataset.measuring; points = []; draw(); info(); say('Масштаб задан. Нажмите «Сохранить».');
});
const step = dir => {
  project.row = Math.max(1, project.row + dir);
  // ряды на схеме считаются снизу вверх
  project.line = Math.min(1, Math.max(0, project.line - dir * project.rowHeight));
  draw(); info();
};
$('#mark-up').addEventListener('click', () => project && step(1));
$('#mark-down').addEventListener('click', () => project && project.row > 1 && step(-1));
$('#row-size').addEventListener('input', e => { if (!project) return; project.rowHeight = Number(e.target.value); draw(); });

$('#tile').addEventListener('click', guard(async () => {
  say('Готовлю листы…');
  const w = widthMm(), h = w * page.canvas.height / page.canvas.width;
  const jpeg = await (await new Promise(ok => page.canvas.toBlob(ok, 'image/jpeg', 0.92))).arrayBuffer();
  const pdfBytes = sheet === null && project.blob.type === 'application/pdf' ? await project.blob.arrayBuffer() : null;
  const title = $('#file-name').value.trim() || 'Лекало';
  const bytes = await buildTiles(window.PDFLib, { jpeg, pdfBytes, page: project.page, widthMm: w, heightMm: h, title });
  download(bytes, `${title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'pattern'} A4.pdf`, 'application/pdf');
  say('Готово.');
}));
$('#file-save').addEventListener('click', guard(async () => {
  if (!project) return;
  project.name = $('#file-name').value.trim() || 'Без названия';
  await saveProject({ ...project, updated: Date.now() });
  changed(); say('Сохранено на этом устройстве.');
}));
$('#file-delete').addEventListener('click', guard(async () => {
  if (!project || !confirm(`Удалить проект «${project.name}»?`)) return;
  await deleteProject(project.id);
  changed(); project = null; location.hash = '#/';
}));
