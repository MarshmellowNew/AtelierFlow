// Редактирование распознанных деталей поверх загруженного лекала.
import { detectPieces } from './trace.js';
import { describe, turnPoint } from './sheet.js';
import { piece } from './models.js';
import { showCustom } from './modelview.js';
import { $ } from './util.js';

// Многоугольники (пиксели) + масштаб → детали в сантиметрах для раскладки и печати.
export function toGarment(pieces, mmPerPx, allowance, title) {
  return {
    title, notes: [], info: [], steps: [],
    pieces: pieces.map((p, n) => {
      const turned = p.points.map(q => turnPoint(q, p.turn));
      const x0 = Math.min(...turned.map(q => q[0])), y0 = Math.min(...turned.map(q => q[1]));
      const fold = p.cut === 'fold';
      // сторона сгиба выравнивается ровно по нулю
      const pts = turned.map(([x, y]) => [(x - x0) * mmPerPx / 10, (y - y0) * mmPerPx / 10]).map(([x, y]) => [fold && x < 0.6 ? 0 : x, y]);
      const edges = pts.map((a, i) => {
        const b = pts[(i + 1) % pts.length];
        return [[a, b], fold && !a[0] && !b[0] ? 0 : allowance];
      });
      const pair = p.cut === 'pair';
      const part = piece(`p${n}`, p.name || `Деталь ${n + 1}`, edges, { fold, pair, count: p.count ?? 1 });
      return { ...part, material: p.material ?? '', exact: !fold && !pair && (p.count ?? 1) % 2 === 1 };
    }),
  };
}

export function tracer({ canvas, getState, getPage, redraw, say, widthMm }) {
  let selected = null, drag = null;
  const list = () => getState()?.pieces ?? [];
  const unit = () => canvas.width / canvas.getBoundingClientRect().width; // пикселей холста в экранном пикселе
  const pos = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) * unit(), (e.clientY - r.top) * unit()]; };

  function ui() {
    const has = list().length > 0;
    $('#trace-tools').hidden = !has;
    canvas.style.touchAction = has ? 'none' : '';
    const p = selected && list()[selected.piece];
    $('#trace-info').textContent = has ? `Деталей: ${list().length}. ${p ? `Выбрана деталь ${selected.piece + 1}${p.name ? ` «${p.name}»` : ''}.` : 'Тяните точки. Касание по линии добавляет точку.'}` : '';
    $('#trace-cut').disabled = !p; $('#trace-cut').value = p?.cut ?? 'one';
    $('#trace-del-point').disabled = !p || selected.point == null || p.points.length <= 3;
    $('#trace-del-piece').disabled = !p;
  }

  function draw(ctx) {
    const u = unit() || 1;
    list().forEach((p, i) => {
      ctx.beginPath();
      p.points.forEach((q, k) => (k ? ctx.lineTo(...q) : ctx.moveTo(...q)));
      ctx.closePath();
      ctx.fillStyle = i === selected?.piece ? 'rgba(30,140,255,.22)' : 'rgba(30,140,255,.1)'; ctx.fill();
      ctx.strokeStyle = '#1677e8'; ctx.lineWidth = 2.5 * u; ctx.stroke();
      p.points.forEach((q, k) => {
        ctx.beginPath(); ctx.arc(q[0], q[1], 6 * u, 0, 7);
        ctx.fillStyle = i === selected?.piece && k === selected.point ? '#e0245e' : '#fff'; ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = '#1677e8'; ctx.font = `${22 * u}px sans-serif`;
      const cx = p.points.reduce((s, q) => s + q[0], 0) / p.points.length, cy = p.points.reduce((s, q) => s + q[1], 0) / p.points.length;
      ctx.fillText(p.name ? `${i + 1}. ${p.name}` : String(i + 1), cx, cy);
    });
  }

  canvas.addEventListener('pointerdown', e => {
    if (!list().length || canvas.dataset.measuring) return;
    const at = pos(e), near = 16 * unit();
    let hit = null;
    list().forEach((p, i) => p.points.forEach((q, k) => {
      const d = Math.hypot(q[0] - at[0], q[1] - at[1]);
      if (d < near && (!hit || d < hit.d)) hit = { piece: i, point: k, d };
    }));
    if (!hit) list().forEach((p, i) => p.points.forEach((a, k) => {
      const b = p.points[(k + 1) % p.points.length], dx = b[0] - a[0], dy = b[1] - a[1];
      const t = Math.max(0, Math.min(1, ((at[0] - a[0]) * dx + (at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(a[0] + t * dx - at[0], a[1] + t * dy - at[1]);
      if (d < near && (!hit || d < hit.d)) hit = { piece: i, point: k + 1, d, add: true };
    }));
    if (hit?.add) list()[hit.piece].points.splice(hit.point, 0, at);
    selected = hit && { piece: hit.piece, point: hit.point };
    drag = selected;
    if (drag) canvas.setPointerCapture(e.pointerId);
    redraw(); ui();
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag) return;
    const [x, y] = pos(e);
    list()[drag.piece].points[drag.point] = [Math.max(0, Math.min(canvas.width, x)), Math.max(0, Math.min(canvas.height, y))];
    redraw();
  });
  for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, () => { drag = null; });

  // распознавание идёт на уменьшенной копии, точки возвращаются в размер оригинала
  function recognise({ gaps, limit = 900, texts = [] } = {}) {
    const page = getPage();
    if (!page) return;
    say('Распознаю…');
    setTimeout(() => {
      const k = Math.min(1, limit / Math.max(page.canvas.width, page.canvas.height));
      const small = Object.assign(document.createElement('canvas'), { width: Math.round(page.canvas.width * k), height: Math.round(page.canvas.height * k) });
      const c = small.getContext('2d');
      c.drawImage(page.canvas, 0, 0, small.width, small.height);
      const found = detectPieces(c.getImageData(0, 0, small.width, small.height).data, small.width, small.height, gaps);
      getState().pieces = found.map(points => {
        const full = points.map(([x, y]) => [(x + 0.5) / k, (y + 0.5) / k]);
        return { points: full, ...describe(full, texts) };
      });
      selected = null; redraw(); ui();
      say(found.length ? `Найдено деталей: ${found.length}. Проверьте контуры и нажмите «Сохранить».` : 'Замкнутых контуров не нашлось. Нужен ровный снимок или скан с чёткими тёмными линиями на светлом фоне.');
    }, 30);
  }
  $('#trace').addEventListener('click', () => recognise());
  $('#trace-cut').addEventListener('change', e => { if (selected) list()[selected.piece].cut = e.target.value; });
  $('#trace-del-point').addEventListener('click', () => { if (selected?.point != null) { list()[selected.piece].points.splice(selected.point, 1); selected.point = null; redraw(); ui(); } });
  $('#trace-del-piece').addEventListener('click', () => { if (selected) { list().splice(selected.piece, 1); selected = null; redraw(); ui(); } });
  $('#trace-go').addEventListener('click', () => {
    const w = widthMm();
    if (!w) return say('Сначала задайте масштаб: отметьте отрезок известной длины.');
    const allowance = Math.min(5, Math.max(0, Number($('#trace-allow').value.replace(',', '.')) || 0));
    showCustom(toGarment(list(), w / canvas.width, allowance, $('#file-name').value.trim() || 'Лекало'));
    location.hash = '#/model';
  });

  return { draw, ui, recognise, reset() { selected = null; drag = null; ui(); }, active: () => list().length > 0 };
}
