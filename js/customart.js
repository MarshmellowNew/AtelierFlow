// Картинки для своей вещи: силуэт деталей из участков, заполнение по мере вязания.
import { TEXTURES, YARN, needle } from './knitart.js';
import { stitchById, clean } from './custom.js';

const TINT = { st: '#a99cff', garter: '#ff9a76', rib: '#6fd6c4', seed: '#ffd36e' };

// участки детали снизу вверх в пикселях: трапеции вокруг оси cx
function layout(piece, cx, bottom, width, height) {
  const maxW = Math.max(piece.cast, ...piece.sections.map(s => s.w)), total = heightOf(piece);
  const ky = height / total, kx = Math.min(width / maxW, Math.max(ky, width * 0.4 / maxW));
  let y = bottom, w = piece.cast;
  const out = piece.sections.map(s => {
    const y1 = y, y0 = y - s.h * ky, a = w * kx / 2, b = s.w * kx / 2;
    y = y0; w = s.w;
    return { s, y0, y1, a, b, tex: stitchById(s.pat).tex, d: `M${cx - a} ${y1}L${cx - b} ${y0}H${cx + b}L${cx + a} ${y1}Z` };
  });
  if (piece.top) out.push(topPart(piece.top, cx, y, w, kx, ky, out.at(-1).tex));
  return out;
}

const heightOf = p => p.sections.reduce((a, s) => a + s.h, 0) + (p.top?.h ?? 0);

// контур верха: пройма, плечо и вырез горловины или окат рукава
function topPart(t, cx, y1, w, kx, ky, tex) {
  const y0 = y1 - t.h * ky, a = w * kx / 2, s = { h: t.h };
  if (t.type === 'cap') {
    const b = Math.min(t.end, w) * kx / 2, m = (y1 + y0) / 2;
    return { s, y0, y1, a, b, tex, endW: t.end, d: `M${cx - a} ${y1}C${cx - a * 0.65} ${y1} ${cx - (a + b) / 2} ${m} ${cx - b - (a - b) * 0.25} ${y0 + (m - y0) * 0.4}Q${cx - b - (a - b) * 0.1} ${y0} ${cx - b} ${y0}H${cx + b}Q${cx + b + (a - b) * 0.1} ${y0} ${cx + b + (a - b) * 0.25} ${y0 + (m - y0) * 0.4}C${cx + (a + b) / 2} ${m} ${cx + a * 0.65} ${y1} ${cx + a} ${y1}Z` };
  }
  const arm = Math.min(t.arm, w / 3), b = a - arm * kx, n = Math.min(t.neck * kx / 2, b * 0.8), sl = y0 + Math.min(t.slope, t.h / 3) * ky, drop = y0 + Math.min(t.drop, t.h) * ky;
  const neck = n ? `L${cx - n} ${y0}C${cx - n} ${drop} ${cx - n / 2} ${drop} ${cx} ${drop}C${cx + n / 2} ${drop} ${cx + n} ${drop} ${cx + n} ${y0}` : `L${cx} ${y0}`;
  const bend = y1 - (y1 - y0) * 0.3;
  return { s, y0, y1, a, b, tex, endW: Math.round((w - 2 * arm) * 10) / 10,
    d: `M${cx - a} ${y1}Q${cx - b} ${y1} ${cx - b} ${bend}V${sl}${neck}L${cx + b} ${sl}V${bend}Q${cx + b} ${y1} ${cx + a} ${y1}Z` };
}

export function customStepSvg(design, step, part = 1, uid = 'c') {
  const d = clean(design), index = step.piece < 0 ? 0 : step.piece, piece = d.pieces[index];
  if (step.piece < 0) return customThumb(d);
  const parts = layout(piece, 90, 188, 130, 170);
  const defs = Object.entries(TEXTURES).flatMap(([name, [size, draw]]) => Object.entries(YARN).map(([state, [bg, fg]]) => {
    const [w, h] = size.split(' ');
    return `<pattern id="${uid}-${name}-${state}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${bg}"/>${draw(fg)}</pattern>`;
  })).join('');
  let out = '';
  const at = step.section;
  parts.forEach((p, j) => {
    out += `<path class="ghost" d="${p.d}"/>`;
    if (at === -2 || j < at) out += `<path class="edge" d="${p.d}" fill="url(#${uid}-${p.tex}-done)"/>`;
    if (j === at) {
      const h = (p.y1 - p.y0) * part;
      out += `<clipPath id="${uid}-k"><rect x="0" y="${p.y1 - h}" width="200" height="${h}"/></clipPath><path d="${p.d}" fill="url(#${uid}-${p.tex}-now)" clip-path="url(#${uid}-k)"/><path class="active" d="${p.d}"/>`;
      if (part < 1) { const y = p.y1 - h, half = p.a + (p.b - p.a) * part; out += needle(90 - half, 90 + half, y); }
    }
    out += `<text x="${168}" y="${(p.y0 + p.y1) / 2 + 4}">${String(p.s.h).replace('.', ',')} см</text>`;
  });
  if (at === -1) out += needle(90 - parts[0].a, 90 + parts[0].a, parts[0].y1);
  const top = parts.at(-1);
  out += `<text x="90" y="206" text-anchor="middle">низ ${String(piece.cast).replace('.', ',')} см</text><text x="90" y="${Math.max(10, top.y0 - 6)}" text-anchor="middle">верх ${String(top.endW ?? piece.sections.at(-1).w).replace('.', ',')} см</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" class="kn" viewBox="0 0 200 212" role="img" aria-label="${step.title.replace(/[<>&"]/g, '')}">` +
    `<style>.kn .ghost{fill:none;stroke:#666;stroke-width:1;stroke-dasharray:4 3}.kn .edge{stroke:#777;stroke-width:1}.kn .active{fill:none;stroke:#ffb08a;stroke-width:2}` +
    `.kn .needle path{stroke:#e8e8e8;stroke-width:3;stroke-linecap:round;fill:none}.kn .needle circle{fill:#e8e8e8}.kn .loops ellipse{fill:none;stroke:#ffb08a;stroke-width:2}.kn text{fill:#cfc8e0;font:10px sans-serif}</style><defs>${defs}</defs>${out}</svg>`;
}

// все детали рядом, цвет — узор
export function customThumb(design) {
  const d = clean(design), shown = d.pieces.slice(0, 4), slot = 200 / shown.length;
  const tallest = Math.max(...shown.map(heightOf));
  const out = shown.map((p, i) => {
    const h = 130 * Math.max(0.3, heightOf(p) / tallest);
    return layout(p, slot * (i + 0.5), 75 + h / 2, Math.min(130, slot - 10), h)
      .map(x => `<path d="${x.d}" fill="${TINT[x.tex]}" stroke="#1b1726" stroke-width="1.5"/>`).join('');
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 150">${out}</svg>`;
}
