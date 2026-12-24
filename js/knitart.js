// Картинки к шагам вязания: что уже связано, что вяжется сейчас и что впереди.
// Область: [контур, узор, рамка x0 y0 x1 y1, направление вязания].
const box = (x0, y0, x1, y1, tex = 'st', dir = 'up', d = `M${x0} ${y0}H${x1}V${y1}H${x0}Z`) => ({ d, tex, b: [x0, y0, x1, y1], dir });
const shape = (d, b, tex = 'st', dir = 'up') => ({ d, tex, b, dir });
const tube = (x0, x1, y0, y1, tex, dir = 'up') => shape(`M${x0} ${y0}Q${(x0 + x1) / 2} ${y0 + 8} ${x1} ${y0}V${y1}Q${(x0 + x1) / 2} ${y1 + 8} ${x0} ${y1}Z`, [x0, y0, x1, y1 + 4], tex, dir);

// Шаг: [вид, какие области вяжутся, пометки]. Пометки: cast — набор, done — всё готово, и рисунки поверх.
const step = (view, on = '', extra = '') => ({ view, on: on ? on.split(' ') : [], extra });

const arrow = (x1, y1, x2, y2) => `<path class="mark" d="M${x1} ${y1}L${x2} ${y2}" marker-end="url(#tip)"/>`;
const seam = d => `<path class="seam" d="${d}"/>`;
const note = (x, y, text, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}">${text}</text>`;
const gather = (x, y) => `${seam(`M${x - 12} ${y}H${x + 12}`)}${arrow(x, y, x + 24, y - 16)}${note(x + 30, y - 20, 'стянуть')}`;
const button = (x, y) => `<circle class="btn" cx="${x}" cy="${y}" r="3.5"/>`;

// ---------- свитер, жилет, кардиган ----------
const backRegions = {
  hem: box(50, 168, 150, 190, 'rib'), body: box(50, 90, 150, 168),
  chest: box(50, 30, 150, 90), top: box(50, 16, 150, 30),
};
const sleeve = {
  cuff: box(80, 168, 120, 190, 'rib'), arm: shape('M80 168L55 30H145L120 168Z', [55, 30, 145, 168]),
};
const body = 'M62 30Q100 48 138 30L160 42L150 100V190H50V100L40 42Z';
const whole = {
  trunk: shape('M62 30Q100 48 138 30L150 36V190H50V36Z', [50, 30, 150, 190]),
  sl: shape('M50 36L14 150L36 160L50 110Z', [14, 36, 50, 160]), sr: shape('M150 36L186 150L164 160L150 110Z', [150, 36, 186, 160]),
  neck: shape('M62 30Q100 48 138 30L134 24Q100 40 66 24Z', [62, 24, 138, 48], 'rib'),
};
const vBody = shape('M55 24L80 16L100 80L120 16L145 24Q132 55 150 75V190H50V75Q68 55 55 24Z', [50, 16, 150, 190]);
const sweaterViews = {
  back: backRegions,
  front: { hem: backRegions.hem, body: box(50, 90, 150, 168), left: shape('M50 90V16H82Q84 36 100 38V90Z', [50, 16, 100, 90]), right: shape('M150 90V16H118Q116 36 100 38V90Z', [100, 16, 150, 90]) },
  sleeve, whole,
};

const fronts = {
  lh: box(16, 168, 94, 190, 'rib'), l: box(16, 56, 94, 168), rh: box(106, 168, 184, 190, 'rib'), r: box(106, 56, 184, 168),
  lb: box(82, 56, 94, 190, 'garter'), rb: box(106, 56, 118, 190, 'garter'),
  ln: shape('M16 56V16H62Q64 48 94 52V56Z', [16, 16, 94, 56]), rn: shape('M184 56V16H138Q136 48 106 52V56Z', [106, 16, 184, 56]),
};

const vestViews = {
  back: { hem: backRegions.hem, body: box(50, 90, 150, 168), hole: shape('M50 90Q66 80 64 62H136Q134 80 150 90Z', [50, 62, 150, 90]), top: box(64, 16, 136, 62) },
  front: { hem: backRegions.hem, body: box(50, 90, 150, 168), left: shape('M50 90Q66 80 64 62V16H80L100 90Z', [50, 16, 100, 90]), right: shape('M150 90Q134 80 136 62V16H120L100 90Z', [100, 16, 150, 90]) },
  whole: { trunk: vBody, band: shape('M80 16L100 80L120 16L128 18L100 100L72 18Z', [72, 16, 128, 100], 'rib') },
};

// ---------- носки и варежки ----------
const sock = {
  leg: tube(66, 112, 20, 100, 'rib', 'down'),
  heel: box(66, 104, 90, 136, 'st', 'down'), turn: shape('M66 136H90L96 150Q80 156 70 148Z', [66, 136, 96, 154], 'st', 'down'),
  gusset: shape('M90 104H112L132 150L96 154L90 136Z', [90, 104, 132, 154], 'st', 'right'),
  foot: shape('M96 154L132 150L162 170L146 194Z', [96, 150, 162, 194], 'st', 'right'),
  toe: shape('M162 170Q186 186 176 198Q164 206 146 194Z', [146, 170, 184, 204], 'st', 'right'),
};
const mitten = {
  cuff: box(60, 150, 130, 192, 'rib'), gusset: shape('M60 150V100L42 108L60 140Z', [42, 100, 60, 150]), low: box(60, 100, 130, 150),
  hand: box(60, 52, 130, 100), tip: shape('M60 52Q62 16 95 14Q128 16 130 52Z', [60, 14, 130, 52]),
  thumb: shape('M60 100L42 108L28 74Q30 60 42 64L58 88Z', [28, 62, 60, 108]),
};
const mitt = { low: box(65, 100, 135, 186, 'rib'), slit: box(65, 62, 135, 100, 'rib'), top: box(65, 36, 135, 62, 'rib') };
const thumbHole = '<ellipse class="hole" cx="70" cy="81" rx="6" ry="15"/>';

// ---------- круглое ----------
const hat = { rib: tube(45, 155, 140, 178, 'rib'), mid: tube(45, 155, 95, 140), crown: shape('M45 95Q48 24 100 20Q152 24 155 95Q100 103 45 95Z', [45, 20, 155, 99]) };
const beret = { band: tube(62, 138, 148, 168, 'rib'), wide: shape('M62 148L30 110H170L138 148Q100 156 62 148Z', [30, 110, 170, 152]), side: box(30, 84, 170, 110), crown: shape('M30 84Q40 40 100 38Q160 40 170 84Z', [30, 38, 170, 84]) };
const snood = { low: tube(40, 160, 160, 172, 'garter'), mid: tube(40, 160, 60, 160, 'seed'), high: tube(40, 160, 46, 60, 'garter') };
const mug = { low: tube(55, 145, 150, 172, 'rib'), mid: tube(55, 145, 80, 150, 'rib'), high: tube(55, 145, 62, 80, 'rib') };
const slipper = { flat: box(48, 40, 152, 178, 'garter'), toe: shape('M48 40Q100 6 152 40Z', [48, 14, 152, 40], 'garter') };
const slipperShape = shape('M30 130Q30 90 80 96Q96 118 122 104Q180 110 178 140Q160 164 90 160Q30 156 30 130Z', [30, 90, 178, 164], 'garter');

export const ART = {
  hat: { views: { all: hat }, steps: [step('all', '', 'cast rib'), step('all', 'rib'), step('all', 'mid'), step('all', 'crown'), step('all', '', `done ${gather(100, 20)}`)] },
  scarf: { views: { all: { flat: box(68, 14, 132, 190, 'rib') } }, steps: [step('all', '', 'cast flat'),
    step('all', '', `cast flat ${arrow(140, 176, 66, 176)}${note(100, 204, 'ряд 1: справа налево')}`), step('all', '', `cast flat ${arrow(140, 176, 66, 176)}${note(100, 204, 'ряд 2: после поворота')}`),
    step('all', 'flat'), step('all', '', 'done')] },
  snood: { views: { all: snood }, steps: [step('all', '', 'cast low'), step('all', 'low'), step('all', 'mid'), step('all', 'high')] },
  headband: { views: { all: { ring: tube(35, 165, 80, 130, 'rib') } }, steps: [step('all', '', 'cast ring'), step('all', 'ring'), step('all', '', 'done')] },
  beret: { views: { all: beret }, steps: [step('all', '', 'cast band'), step('all', 'band'), step('all', 'wide', `${arrow(62, 130, 26, 112)}${arrow(138, 130, 174, 112)}`), step('all', 'side'), step('all', 'crown'), step('all', '', `done ${gather(100, 38)}`)] },
  shawl: { views: { all: { tri: shape('M14 30H186L100 180Z', [14, 30, 186, 180], 'garter') } }, steps: [step('all', '', `${note(100, 200, '3 петли')}<circle class="btn" cx="100" cy="178" r="4"/>`),
    step('all', '', `${seam('M100 180L76 138H124Z')}${arrow(70, 138, 52, 118)}${note(48, 110, '+1')}`), step('all', 'tri'), step('all', '', 'done')] },
  socks: { views: { all: sock }, steps: [step('all', '', 'cast leg'), step('all', 'leg'), step('all', 'heel'), step('all', 'turn'), step('all', 'gusset', arrow(120, 108, 100, 128)), step('all', 'foot'), step('all', 'toe'),
    step('all', '', `done ${note(40, 170, '× 2')}`)] },
  mittens: { views: { all: mitten }, steps: [step('all', 'cuff'), step('all', 'low gusset'), step('all', '', `${seam('M42 108L60 100')}${note(34, 130, 'на нитку')}${arrow(38, 122, 48, 110)}`),
    step('all', 'hand'), step('all', 'tip'), step('all', 'thumb'), step('all', '', `done ${note(165, 110, '× 2')}`)] },
  legwarmers: { views: { all: { leg: tube(68, 132, 16, 184, 'rib') } }, steps: [step('all', '', 'cast leg'), step('all', 'leg'), step('all', '', `done ${note(165, 100, '× 2')}`)] },
  mitts: { views: { all: mitt }, steps: [step('all', '', 'cast low'), step('all', 'low'), step('all', 'slit', thumbHole), step('all', 'top', thumbHole), step('all', '', `done ${thumbHole}${note(165, 110, '× 2')}`)] },
  slippers: { views: { all: slipper, sewn: { shoe: slipperShape } }, steps: [step('all', '', 'cast flat'), step('all', 'flat'), step('all', 'toe', gather(100, 40)),
    step('sewn', 'shoe', `${seam('M122 104Q152 100 172 122')}${seam('M30 112V150')}${note(150, 90, 'шов')}${note(30, 180, 'пятка')}`), step('sewn', '', `done ${note(100, 190, '× 2')}`)] },
  sweater: { views: sweaterViews, steps: [step('back', 'hem'), step('back', 'body chest'), step('back', 'top', `${seam('M82 16V30')}${seam('M118 16V30')}${note(66, 12, 'плечо')}${note(100, 12, 'шея')}${note(134, 12, 'плечо')}`),
    step('front', 'hem body left right'), step('sleeve', 'cuff arm', `${arrow(70, 100, 52, 90)}${arrow(130, 100, 148, 90)}${note(100, 12, '× 2')}`), step('whole', 'neck', `done-except ${seam('M50 36L62 30')}${seam('M138 30L150 36')}`),
    step('whole', '', `done ${seam('M50 110V190')}${seam('M150 110V190')}${seam('M50 36L50 110')}${seam('M150 36V110')}`)] },
  vest: { views: vestViews, steps: [step('back', 'hem'), step('back', 'body'), step('back', 'hole'), step('back', 'top'), step('front', 'hem body left right'),
    step('whole', '', `done ${seam('M55 24L80 16')}${seam('M120 16L145 24')}${seam('M52 80V190')}${seam('M148 80V190')}`), step('whole', 'band', 'done-except')] },
  cardigan: { views: { back: backRegions, fronts, sleeve, whole: { ...whole, neck: whole.neck } }, steps: [step('back', 'hem'), step('back', 'body chest'), step('back', 'top', `${seam('M82 16V30')}${seam('M118 16V30')}`),
    step('fronts', 'lh l lb rh r rb', [80, 112, 144].map(y => `<circle class="hole" cx="112" cy="${y}" r="3"/>`).join('')), step('fronts', 'ln rn'),
    step('sleeve', 'cuff arm', note(100, 12, '× 2')), step('whole', 'neck', `done-except ${seam('M100 46V190')}`),
    step('whole', '', `done ${seam('M100 46V190')}${[70, 100, 130, 160].map(y => button(94, y)).join('')}`)] },
  blanket: { views: { all: { low: box(30, 164, 170, 190, 'garter'), sl: box(30, 40, 46, 164, 'garter'), mid: box(46, 40, 154, 164, 'seed'), sr: box(154, 40, 170, 164, 'garter'), high: box(30, 14, 170, 40, 'garter') } },
    steps: [step('all', '', 'cast low'), step('all', 'low'), step('all', 'sl mid sr'), step('all', 'high')] },
  mug: { views: { all: mug }, steps: [step('all', '', 'cast low'), step('all', 'low'), step('all', 'mid', '<path class="hole" d="M140 88h9v54h-9z"/>'), step('all', 'high', '<path class="hole" d="M140 88h9v54h-9z"/>')] },
};

export const TEXTURES = {
  st: ['10 8', c => `<path d="M2 0Q2 6 5 8M8 0Q8 6 5 8" stroke="${c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`],
  rib: ['16 8', c => `<path d="M2 0Q2 6 4 8M6 0Q6 6 4 8" stroke="${c}" stroke-width="2.4" fill="none"/><path d="M8 4q4 4 8 0" stroke="${c}" stroke-width="2" fill="none" opacity=".45"/>`],
  garter: ['10 9', c => `<path d="M0 2q5 5 10 0" stroke="${c}" stroke-width="3" fill="none"/><path d="M0 8q2.5-3 5-1t5 1" stroke="${c}" stroke-width="1.5" fill="none" opacity=".4"/>`],
  seed: ['12 12', c => `<path d="M1 2q2 4 4 0M7 8q2 4 4 0" stroke="${c}" stroke-width="2.6" fill="none"/><path d="M7 1v4M10 1l-3 4M1 7v4M4 7L1 11" stroke="${c}" stroke-width="1.6" opacity=".6"/>`],
};
export const YARN = { now: ['#8c3f2b', '#ffb08a'], done: ['#3d3a46', '#b9b3cc'] };

// несколько областей одного шага заполняются как одно полотно
const union = list => [Math.min(...list.map(r => r.b[0])), Math.min(...list.map(r => r.b[1])), Math.max(...list.map(r => r.b[2])), Math.max(...list.map(r => r.b[3]))];
const inside = (r, part, whole) => {
  const [x0, y0, x1, y1] = whole, w = x1 - x0, h = y1 - y0;
  if (part >= 1) return `x="${x0}" y="${y0}" width="${w}" height="${h + 8}"`;
  if (r.dir === 'down') return `x="${x0}" y="${y0}" width="${w}" height="${h * part}"`;
  if (r.dir === 'right') return `x="${x0}" y="${y0}" width="${w * part}" height="${h + 8}"`;
  return `x="${x0}" y="${y1 - h * part}" width="${w}" height="${h * part + 4}"`;
};

// спица с петлями на рабочем краю
export function needle(x0, x1, y) {
  let loops = '';
  for (let x = x0 + 5; x < x1 - 3; x += 9) loops += `<ellipse cx="${x}" cy="${y}" rx="3.5" ry="5.5"/>`;
  return `<g class="needle"><g class="loops">${loops}</g><path d="M${x0 - 14} ${y}H${x1 + 12}"/><circle cx="${x1 + 13}" cy="${y}" r="3"/></g>`;
}

// id — вещь, index — шаг, part — доля связанного на этом шаге (0…1), uid — для уникальных имён внутри SVG
export function stepSvg(id, index, part = 1, uid = 'a') {
  const art = ART[id], cur = art.steps[Math.min(index, art.steps.length - 1)], regions = art.views[cur.view];
  const before = new Set(art.steps.slice(0, index).filter(s => s.view === cur.view).flatMap(s => s.on));
  const cast = cur.extra.match(/^cast (\w+)/), done = /^done(?!-)/.test(cur.extra), except = cur.extra.startsWith('done-except');
  const extra = cur.extra.replace(/^(cast \w+|done-except|done)\s*/, '');
  const defs = Object.entries(TEXTURES).flatMap(([name, [size, draw]]) => Object.entries(YARN).map(([state, [bg, fg]]) => {
    const [w, h] = size.split(' ');
    return `<pattern id="${uid}-${name}-${state}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${bg}"/>${draw(fg)}</pattern>`;
  })).join('');
  let out = '', top = null;
  for (const [name, r] of Object.entries(regions)) {
    const now = cur.on.includes(name), ready = done || before.has(name) || (except && !now);
    out += `<path class="ghost" d="${r.d}"/>`;
    if (ready && !now) out += `<path d="${r.d}" fill="url(#${uid}-${r.tex}-done)" class="edge"/>`;
    if (now && part > 0) {
      out += `<clipPath id="${uid}-c-${name}"><rect ${inside(r, part, union(cur.on.map(n => regions[n]).filter(o => o.dir === r.dir)))}/></clipPath><path d="${r.d}" fill="url(#${uid}-${r.tex}-now)" clip-path="url(#${uid}-c-${name})"/>`;
    }
    if (now) {
      out += `<path class="active" d="${r.d}"/>`;
      if (!top || r.b[1] < top.r.b[1]) top = { r };
    }
  }
  // спица: при наборе — на краю будущей детали, при вязании — на растущем краю
  if (cast) { const r = regions[cast[1]]; out += needle(r.b[0], r.b[2], r.dir === 'down' ? r.b[1] : r.b[3]); }
  else if (top && part < 1) {
    const same = cur.on.map(n => regions[n]).filter(r => r.dir === top.r.dir);
    const x0 = Math.min(...same.map(r => r.b[0])), x1 = Math.max(...same.map(r => r.b[2])), y0 = Math.min(...same.map(r => r.b[1])), y1 = Math.max(...same.map(r => r.b[3]));
    if (top.r.dir === 'right') { const x = x0 + (x1 - x0) * part; out += `<g class="needle"><path d="M${x} ${y0 - 8}V${y1 + 6}"/></g>`; }
    else out += needle(x0, x1, top.r.dir === 'down' ? y0 + (y1 - y0) * part : y1 - (y1 - y0) * part);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" class="kn" viewBox="0 0 200 212" role="img" aria-label="Шаг ${index + 1}">` +
    `<style>.kn .ghost{fill:none;stroke:#555;stroke-width:1;stroke-dasharray:4 3}.kn .edge{stroke:#777;stroke-width:1}.kn .active{fill:none;stroke:#ffb08a;stroke-width:2}` +
    `.kn .needle path{stroke:#e8e8e8;stroke-width:3;stroke-linecap:round;fill:none}.kn .needle circle{fill:#e8e8e8}.kn .loops ellipse{fill:none;stroke:#ffb08a;stroke-width:2}` +
    `.kn .mark{stroke:#fff;stroke-width:2;fill:none}.kn .seam{stroke:#ffe27a;stroke-width:3;stroke-dasharray:6 4;fill:none}.kn .hole{fill:#111;stroke:#ffb08a;stroke-width:1.5}.kn .btn{fill:#ffe27a}.kn text{fill:#fff;font:11px sans-serif}</style>` +
    `<defs>${defs}<marker id="tip" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#fff"/></marker></defs>${out}${extra}</svg>`;
}

// какой узор показывать крупно на этом шаге (номер в patterns.js)
export function stepPattern(id, index) {
  const art = ART[id], cur = art.steps[index];
  const name = cur.on[0] ?? cur.extra.match(/^cast (\w+)/)?.[1];
  const tex = art.views[cur.view][name]?.tex;
  return { st: 0, garter: 1, rib: 3, seed: 4 }[tex] ?? null;
}
