// Скан схемы: фото листа в клетку → четыре угла → схема в редакторе.
import { homography, scanChart, snapGrid, countCells } from './scan.js';
import { openSource } from './media.js';
import { emptyChart, DEFAULT_COLORS } from './chartlogic.js';
import { loadScanned } from './chart.js';
import { $ } from './util.js';

const canvas = $('#s-canvas'), ctx = canvas.getContext('2d');
let photo = null, corners = [], drag = -1;
const say = t => { $('#s-status').textContent = t; };
const count = (id, max) => Math.min(max, Math.max(2, Math.round(Number($(id).value)) || 2));

function draw() {
  if (!photo) return;
  ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const map = homography(corners), cols = count('#s-cols', 80), rows = count('#s-rows', 100);
  const unit = canvas.width / 360; // толщина и ручки одного размера на экране
  ctx.lineWidth = unit; ctx.strokeStyle = 'rgba(255,90,60,.85)';
  ctx.beginPath();
  for (let i = 0; i <= cols; i++) { ctx.moveTo(...map(i / cols, 0)); ctx.lineTo(...map(i / cols, 1)); }
  for (let j = 0; j <= rows; j++) { ctx.moveTo(...map(0, j / rows)); ctx.lineTo(...map(1, j / rows)); }
  ctx.stroke();
  corners.forEach(([x, y], i) => {
    ctx.beginPath(); ctx.arc(x, y, unit * 11, 0, 7);
    ctx.fillStyle = 'rgba(169,156,255,.45)'; ctx.fill();
    ctx.lineWidth = unit * 2; ctx.strokeStyle = i === drag ? '#fff' : '#6c5ce7'; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, unit * 2, 0, 7); ctx.fillStyle = '#6c5ce7'; ctx.fill();
  });
}

const point = e => {
  const r = canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * canvas.width, (e.clientY - r.top) / r.height * canvas.height];
};
canvas.addEventListener('pointerdown', e => {
  if (!photo) return;
  const [x, y] = point(e), near = corners.map(([cx, cy]) => Math.hypot(cx - x, cy - y));
  const best = near.indexOf(Math.min(...near));
  if (near[best] > canvas.width / 9) return;
  drag = best; canvas.setPointerCapture(e.pointerId); draw();
});
canvas.addEventListener('pointermove', e => {
  if (drag < 0) return;
  const [x, y] = point(e);
  corners[drag] = [Math.min(canvas.width, Math.max(0, x)), Math.min(canvas.height, Math.max(0, y))];
  draw();
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = -1; draw(); });

$('#s-file').addEventListener('change', async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  say('Открываю…');
  try {
    const source = await openSource(file);
    const { canvas: full } = await source.open(1);
    source.close();
    const k = Math.min(1, 1600 / Math.max(full.width, full.height));
    canvas.width = Math.round(full.width * k); canvas.height = Math.round(full.height * k);
    photo = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height });
    photo.getContext('2d', { willReadFrequently: true }).drawImage(full, 0, 0, canvas.width, canvas.height);
    const w = canvas.width, h = canvas.height;
    corners = [[w * 0.1, h * 0.1], [w * 0.9, h * 0.1], [w * 0.9, h * 0.9], [w * 0.1, h * 0.9]];
    $('#s-work').hidden = false;
    say('Перетащите четыре круга на углы расчерченной части листа.');
    draw();
  } catch (err) { say(`Не получилось открыть фото: ${err?.message ?? err}. Подойдут JPG, PNG или PDF.`); }
});
for (const id of ['#s-cols', '#s-rows']) $(id).addEventListener('input', draw);

// выпрямленный фрагмент фото — чтобы сверять с ним схему
function straightened(cols, rows) {
  const map = homography(corners), W = Math.min(480, cols * 24), H = Math.round(W * rows / cols);
  const out = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const image = photo.getContext('2d').getImageData(0, 0, photo.width, photo.height), o = out.getContext('2d').createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [px, py] = map((x + 0.5) / W, (y + 0.5) / H);
    const k = (Math.min(image.height - 1, Math.max(0, py | 0)) * image.width + Math.min(image.width - 1, Math.max(0, px | 0))) * 4;
    o.data.set(image.data.subarray(k, k + 4), (y * W + x) * 4);
  }
  out.getContext('2d').putImageData(o, 0, 0);
  return out.toDataURL('image/jpeg', 0.85);
}

function guess() {
  // у закрашенных клеток линий нет, считать нечего
  if (!photo || $('input[name="s-mode"]:checked').value === 'colors') return false;
  const image = photo.getContext('2d').getImageData(0, 0, photo.width, photo.height);
  const got = countCells(image, corners);
  if (!got.cols || !got.rows) return false;
  $('#s-cols').value = got.cols; $('#s-rows').value = Math.min(100, got.rows); draw();
  say(`Насчитал клеток: ${got.cols} × ${got.rows}. Если сетка не совпала, поправьте числа.`);
  return true;
}
$('#s-count').addEventListener('click', () => { if (!guess()) say('Линии сетки не видны. Поставьте углы точнее или впишите числа сами.'); });
// после того как угол передвинут, клетки пересчитываются, пока число не вписано вручную
let typed = false;
for (const id of ['#s-cols', '#s-rows']) $(id).addEventListener('input', () => { typed = true; });
canvas.addEventListener('pointerup', () => { if (!typed) guess(); });
$('#s-file').addEventListener('change', () => { typed = false; });

$('#s-run').addEventListener('click', () => {
  if (!photo) return;
  const cols = count('#s-cols', 80), rows = count('#s-rows', 100);
  const mode = $('input[name="s-mode"]:checked').value;
  const image = photo.getContext('2d').getImageData(0, 0, photo.width, photo.height);
  corners = snapGrid(image, corners, cols, rows);
  draw();
  const got = scanChart(image, corners, cols, rows, { mode, empty: Number($('#s-empty').value) });
  const chart = { ...emptyChart(cols, rows), cells: got.cells };
  if (got.colors) chart.colors = DEFAULT_COLORS.map((c, i) => got.colors[i] ?? c);
  loadScanned(chart, straightened(cols, rows), mode === 'colors'
    ? `Распознано цветов: ${got.found}. Сверьте с фото и поправьте клетки кистью.`
    : `Распознано знаков: ${got.found}. Сверьте с фото и поправьте клетки кистью.`);
  say('');
  location.hash = '#/chart';
});
