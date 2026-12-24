// Чертёж на экране: SVG в миллиметрах.
import { buildPieces, layout, bounds } from './pieces.js';

const d = (pts, close) => 'M' + pts.map(p => p.map(v => v.toFixed(2)).join(' ')).join('L') + (close ? 'Z' : '');
const path = (cls, pts, close) => `<path class="${cls}" d="${d(pts, close)}"/>`;
const text = (x, y, str, cls = 'lbl', extra = '') => `<text class="${cls}" x="${x}" y="${y}" ${extra}>${str}</text>`;

export function drawPieces(calc, options) {
  const sheet = layout(buildPieces(calc, options), 40);
  const body = sheet.pieces.map(p => {
    const [g0, g1] = p.grain, [lx, ly] = p.label;
    const arrow = (t, k) => path('grain', [[t[0] - 4, t[1] + 9 * k], t, [t[0] + 4, t[1] + 9 * k]]);
    const b = bounds(p.cut);
    return [
      path('cut', p.cut, true), path('net', p.net, true),
      ...p.darts.map(l => path('seam', l)),
      path('guide', p.hip),
      ...p.notches.map(n => path('seam', [[n[0] - 7, n[1]], [n[0] + 7, n[1]]])),
      path('grain', [g0, g1]), arrow(g0, 1), arrow(g1, -1),
      p.edgeNote ? text(0, 0, p.edgeNote.text, 'sub', `transform="translate(${p.edgeNote.at}) rotate(90)"`) : '',
      ...(p.marks ?? []).map(m => text(m.at[0], m.at[1] - 4, m.text, 'sub')),
      p.vertical
        ? text((b.x0 + b.x1) / 2, b.y1 + 24, p.name, 'lbl', 'text-anchor="middle"')
        : text(lx, ly, p.name) + text(lx, ly + 20, p.quantity, 'sub'),
    ].join('');
  }).join('');
  return { viewBox: `-15 -15 ${sheet.width + 30} ${sheet.height + 50}`, body };
}

// Построение в см: половина фигуры, как в учебнике.
export function drawConstruction(c) {
  const k = 10, P = (x, y) => [x * k, y * k];
  const line = (cls, pts) => path(cls, pts.map(p => P(...p)));
  const curve = q => { const [a, b, e] = [q.p0, q.c, q.p1].map(p => P(...p)); return `<path class="seam" d="M${a}Q${b} ${e}"/>`; };
  const top = Math.min(c.yBack, c.yFront, c.ySide);
  const side = dir => `<path class="seam" d="M${P(c.sideX + dir * c.side / 2, c.ySide)}C${P(c.sideX + dir * c.side / 2 * 0.4, c.ySide + c.sideDartLength * 0.35)} ${P(c.sideX, c.ySide + c.sideDartLength * 0.65)} ${P(c.sideX, c.ySide + c.sideDartLength)}L${P(c.sideX - dir * c.flare, c.yHem)}"/>`;
  const dot = (name, x, y, dx = 8, dy = -8) => `<circle class="dot" cx="${x * k}" cy="${y * k}" r="3.5"/>` + text(x * k + dx, y * k + dy, name, 'sub');
  const body = [
    line('guide', [[0, c.hipY], [c.width, c.hipY]]),
    line('guide', [[c.sideX, top], [c.sideX, c.yHem]]),
    line('seam', [[0, c.yBack], [0, c.yHem], [c.width, c.yHem], [c.width, c.yFront]]),
    curve(c.waistBack), curve(c.waistFront), side(-1), side(1),
    ...c.darts.map(t => line('seam', [t.a, t.apex, t.b]) + line('guide', [[t.axis, top], [t.axis, t.apex[1]]])),
    dot('Т', 0, c.yBack, -18), dot('Н', 0, c.yHem, -18, 18), dot('Б', 0, c.hipY, -18, 5),
    dot('Т1', c.width, c.yFront), dot('Н1', c.width, c.yHem, 8, 18), dot('Б1', c.width, c.hipY, 8, 5),
    dot('Т2', c.sideX, c.ySide), dot('Н2', c.sideX, c.yHem, 8, 18), dot('Б2', c.sideX, c.hipY, 8, 18),
    text(c.sideX * k / 2, c.hipY * k + 24, 'спинка', 'sub', 'text-anchor="middle"'),
    text((c.sideX + c.width) * k / 2, c.hipY * k + 24, 'перед', 'sub', 'text-anchor="middle"'),
  ].join('');
  return { viewBox: `-45 ${top * k - 35} ${c.width * k + 90} ${(c.yHem - top) * k + 70}`, body };
}
