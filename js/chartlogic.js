// Схема по клеткам: чистые функции. Клетка = цвет (0–3) + 10 × знак. Строки хранятся сверху вниз.
// Знаки для спиц. Рисунок задан в клетке 20×20 (у кос — на несколько клеток). delta — изменение числа петель.
const line = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>`;
const digit = n => `<text x="10" y="10" text-anchor="middle" font-size="8" fill="currentColor">${n}</text>`;
const S = (name, rs, ws, draw, delta = 0, w = 1) => ({ name, rs, ws, draw, delta, w });
// перекрещивание: a лицевых проходят поверх b изнаночных; right — наклон прядей вправо
function twist(a, b, right) {
  const w = (a + b) * 20;
  const over = right ? `M3 17L${w - 3} 3` : `M3 3L${w - 3} 17`, under = right ? `M3 3L${w * 0.35} 7.9M${w * 0.65} 12.1L${w - 3} 17` : `M3 17L${w * 0.35} 12.1M${w * 0.65} 7.9L${w - 3} 3`;
  const how = right ? `${b} п. на вспом. спицу за работой, ${a} лиц., затем ${b} изн. со вспом. спицы` : `${a} п. на вспом. спицу перед работой, ${b} изн., затем ${a} лиц. со вспом. спицы`;
  return S(`${a} лиц. поверх ${b} изн., ${right ? 'вправо' : 'влево'}`, how, how, line(over) + line(under) + line(right ? `M${w - 14} 17H${w - 6}` : 'M6 17H14'), 0, a + b);
}
const cross = (n, right) => {
  const w = n * 40, over = right ? `M3 17L${w - 3} 3` : `M3 3L${w - 3} 17`;
  const under = right ? `M3 3L${w * 0.38} 8.3M${w * 0.62} 11.7L${w - 3} 17` : `M3 17L${w * 0.38} 11.7M${w * 0.62} 8.3L${w - 3} 3`;
  const how = `${n} п. на вспом. спицу ${right ? 'за работой' : 'перед работой'}, ${n} лиц., затем ${n} лиц. со вспом. спицы`;
  return S(`Коса ${n}×${n} ${right ? 'вправо' : 'влево'}`, how, how, line(over) + line(under), 0, 2 * n);
};
export const SYMBOLS = [
  S('Лицевая', 'лиц.', 'изн.', line('M10 4V16')),
  S('Изнаночная', 'изн.', 'лиц.', line('M4 10H16')),
  S('Накид', 'накид', 'накид', line('M10 5a5 5 0 1 0 .1 0Z'), 1),
  S('2 вместе, наклон вправо', '2 вместе лиц. (вправо)', '2 вместе изн.', line('M5 16L15 4'), -1),
  S('2 вместе, наклон влево', '2 вместе с наклоном влево', '2 вместе изн. за задние стенки', line('M5 4L15 16'), -1),
  S('Нет петли', '', '', '<rect x="1" y="1" width="18" height="18" fill="#8a84a0"/>'),
  S('Снятая, нить за работой', 'снять, нить за работой', 'снять, нить перед работой', line('M5 5L10 16L15 5')),
  S('Снятая, нить перед работой', 'снять, нить перед работой', 'снять, нить за работой', line('M5 4L10 17L15 4M4 10H16')),
  S('Лицевая скрещённая', 'лиц. скрещ.', 'изн. скрещ.', line('M6 17C16 9 14 3 10 3S4 9 14 17')),
  S('Изнаночная скрещённая', 'изн. скрещ.', 'лиц. скрещ.', line('M6 14C15 8 14 3 10 3S5 8 14 14M4 17H16')),
  S('3 вместе, средняя сверху', '3 вместе с центральной петлёй сверху', '3 вместе изн., центральная сверху', line('M4 16L10 4L16 16M10 4V16'), -2),
  S('3 вместе, наклон вправо', '3 вместе лиц. (вправо)', '3 вместе изн.', line('M4 16L16 4M16 4V16M10 10V16'), -2),
  S('3 вместе, наклон влево', '3 вместе с наклоном влево', '3 вместе изн. за задние стенки', line('M16 16L4 4M4 4V16M10 10V16'), -2),
  S('2 петли из одной', '2 п. из 1 п.', '2 п. из 1 п.', line('M4 4L10 17L16 4') + digit(2), 1),
  S('3 петли из одной', '3 п. из 1 п.', '3 п. из 1 п.', line('M4 4L10 17L16 4') + digit(3), 2),
  S('Кромочная', 'кром.', 'кром.', line('M10 4V16M4 10H16')),
  S('Шишка', 'шишка', 'шишка', '<circle cx="10" cy="10" r="5.5" fill="currentColor"/>'),
  S('Прибавка из протяжки', 'прибавить из протяжки', 'прибавить из протяжки изн.', line('M5 5V11a5 5 0 0 0 10 0V5'), 1),
  cross(1, true), cross(1, false), cross(2, true), cross(2, false), cross(3, true), cross(3, false),
  S('часть косы', '', '', ''),
  // ниже знаки добавляются только в конец: по номеру они записаны в сохранённых схемах
  S('Накид, в изн. ряду лицевой', 'накид', 'накид (в следующем ряду вяжите лицевой)', line('M10 7a5 5 0 1 0 .1 0ZM4 3H16'), 1),
  S('2 вместе изн., наклон влево', '2 вместе изн. с наклоном влево', '2 вместе лиц.', line('M5 3L14 14M10 9L6 14M3 18H17'), -1),
  S('2 вместе изн., наклон вправо', '2 вместе изн.', '2 вместе лиц.', line('M15 3L6 14M10 9L14 14M3 18H17'), -1),
  S('3 вместе изнаночной', '3 вместе изн.', '3 вместе лиц.', line('M4 14L10 3L16 14M10 3V14M3 18H17'), -2),
  S('3 вместе изн., наклон влево', '3 вместе изн. с наклоном влево', '3 вместе лиц. с наклоном', line('M5 3L16 14M8 6V14M12 10V14M3 18H17'), -2),
  S('3 вместе изн., наклон вправо', '3 вместе изн. с наклоном вправо', '3 вместе лиц. с наклоном', line('M15 3L4 14M12 6V14M8 10V14M3 18H17'), -2),
  S('Удлинённая лицевая, 2 витка', 'лиц. с 2 накидами (лишний накид спустить в следующем ряду)', 'изн. с 2 накидами', line('M5 17V8a5 5 0 0 1 10 0V17M8 17V9a2 2 0 0 1 4 0V17')),
  S('Удлинённая изнаночная, 2 витка', 'изн. с 2 накидами (лишний накид спустить в следующем ряду)', 'лиц. с 2 накидами', line('M5 14V8a5 5 0 0 1 10 0V14M8 14V9a2 2 0 0 1 4 0V14M3 18H17')),
  S('4 петли из одной', '4 п. из 1 п.', '4 п. из 1 п.', line('M4 4L10 17L16 4') + digit(4), 3),
  S('5 петель из одной', '5 п. из 1 п.', '5 п. из 1 п.', line('M4 4L10 17L16 4') + digit(5), 4),
  S('4 петли вместе', '4 вместе лиц.', '4 вместе изн.', line('M4 17L10 3L16 17') + '<text x="10" y="17" text-anchor="middle" font-size="8" fill="currentColor">4</text>', -3),
  S('5 петель вместе', '5 вместе лиц.', '5 вместе изн.', line('M4 17L10 3L16 17') + '<text x="10" y="17" text-anchor="middle" font-size="8" fill="currentColor">5</text>', -4),
  S('Платочная петля', 'лиц.', 'лиц.', line('M5 5L15 15M15 5L5 15')),
  S('Двойной накид', '2 накида', '2 накида (в следующем ряду один лиц., другой изн.)', line('M6 7a3 3 0 1 0 .1 0ZM14 7a3 3 0 1 0 .1 0Z'), 2),
  S('Лицевая из ряда ниже', 'лиц. из петли ряда ниже', 'изн. из петли ряда ниже', line('M10 3V16M5 11L10 16L15 11')),
  S('Изнаночная из ряда ниже', 'изн. из петли ряда ниже', 'лиц. из петли ряда ниже', line('M10 3V13M6 9L10 13L14 9M4 17H16')),
  S('Закрыть петлю', 'закрыть 1 п.', 'закрыть 1 п.', line('M3 13C6 5 14 5 17 13'), -1),
  S('Набрать воздушную петлю', 'набрать 1 возд. п.', 'набрать 1 возд. п.', line('M3 7C6 15 14 15 17 7'), 1),
  S('Прибавка с наклоном вправо', 'прибавить из протяжки за переднюю стенку (вправо)', 'прибавить из протяжки изн.', line('M6 17V10C6 6 10 4 15 4M11 2L15 4L13 8'), 1),
  S('Прибавка с наклоном влево', 'прибавить из протяжки за заднюю стенку (влево)', 'прибавить из протяжки изн.', line('M14 17V10C14 6 10 4 5 4M9 2L5 4L7 8'), 1),
  twist(1, 1, true), twist(1, 1, false), twist(2, 1, true), twist(2, 1, false), twist(2, 2, true), twist(2, 2, false), twist(3, 3, true), twist(3, 3, false),
  cross(4, true), cross(4, false),
];
export const PART = 24;

// как знак выглядит на полотне и в каком разделе кисти лежит
const LOOKS = { 0: 'knit', 1: 'purl', 2: 'hole', 3: 'right', 4: 'left', 5: 'none', 6: 'slip', 7: 'slipbar', 8: 'twist', 9: 'twist', 10: 'center', 11: 'deccR', 12: 'deccL',
  13: 'inc', 14: 'inc', 15: 'knit', 16: 'bobble', 17: 'bar', 25: 'hole', 26: 'left', 27: 'right', 28: 'center', 29: 'deccL', 30: 'deccR', 31: 'long', 32: 'long',
  33: 'inc', 34: 'inc', 35: 'center', 36: 'center', 37: 'purl', 38: 'hole', 39: 'deep', 40: 'deep', 41: 'bar', 42: 'bar', 43: 'right', 44: 'left' };
export const GROUPS = { 'Основные': [0, 1, 15, 37, 5], 'Накиды и прибавки': [2, 25, 38, 17, 43, 44, 42, 13, 14, 33, 34],
  'Убавки': [3, 4, 27, 26, 10, 11, 12, 28, 30, 29, 35, 36, 41], 'Снятые, скрещённые, фактурные': [6, 7, 8, 9, 31, 32, 39, 40, 16],
  'Косы': [18, 19, 20, 21, 22, 23, 53, 54], 'Косы с изнаночными': [45, 46, 47, 48, 49, 50, 51, 52] };
const symOf = v => Math.floor(v / 10);

// косы, у которых не хватает клеток, превращаются в лицевые
export function repair(cells, cols) {
  const out = [...cells];
  for (let start = 0; start < out.length; start += cols) for (let x = 0; x < cols;) {
    const s = symOf(out[start + x]), w = SYMBOLS[s].w;
    const whole = w > 1 && x + w <= cols && Array.from({ length: w - 1 }, (_, i) => symOf(out[start + x + 1 + i])).every(p => p === PART);
    if (whole) { x += w; continue; }
    if (w > 1 || s === PART) out[start + x] %= 10;
    x++;
  }
  return out;
}

// ставит знак в клетку (x, y); косу целиком, не выходя за край
export function put(chart, x, y, sym, color) {
  const w = SYMBOLS[sym].w;
  if (w > chart.cols) return chart.cells;
  const at = Math.min(x, chart.cols - w), row = y * chart.cols, cells = [...chart.cells];
  for (let i = 0; i < w; i++) cells[row + at + i] = color + 10 * (i ? PART : sym);
  return repair(cells, chart.cols);
}

export const COLOR_NAMES = ['A', 'B', 'C', 'D'];
export const DEFAULT_COLORS = ['#f2f2f2', '#c9485b', '#3f6fb5', '#222222'];

export const emptyChart = (cols = 16, rows = 16) => ({ cols, rows, cells: new Array(cols * rows).fill(0), colors: [...DEFAULT_COLORS], round: false, row: 1 });

export function validChart(c) {
  return !!c && Number.isInteger(c.cols) && Number.isInteger(c.rows) && c.cols >= 2 && c.cols <= 80 && c.rows >= 2 && c.rows <= 100 &&
    Array.isArray(c.cells) && c.cells.length === c.cols * c.rows && c.cells.every(v => Number.isInteger(v) && v >= 0 && v % 10 < 4 && v < SYMBOLS.length * 10) &&
    Array.isArray(c.colors) && c.colors.length === 4 && c.colors.every(x => /^#[0-9a-f]{6}$/i.test(x));
}

// Новый размер; рисунок держится за правый нижний угол — там начинается вязание.
export function resize(chart, cols, rows) {
  const cells = new Array(cols * rows).fill(0);
  for (let y = 0; y < Math.min(rows, chart.rows); y++) for (let x = 0; x < Math.min(cols, chart.cols); x++)
    cells[(rows - 1 - y) * cols + cols - 1 - x] = chart.cells[(chart.rows - 1 - y) * chart.cols + chart.cols - 1 - x];
  return { ...chart, cols, rows, cells: repair(cells, cols), row: Math.min(chart.row, rows) };
}

// «*2 лиц., 2 изн.* × 3» вместо перечисления всех повторов.
export function compress(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length;) {
    let best = { p: 1, k: 1 };
    for (let p = 2; p <= (tokens.length - i) / 2; p++) {
      let k = 1;
      while (tokens.slice(i + k * p, i + (k + 1) * p).join() === tokens.slice(i, i + p).join() && i + (k + 1) * p <= tokens.length) k++;
      if (k > 1 && p * k > best.p * best.k) best = { p, k };
    }
    out.push(best.k > 1 ? `*${tokens.slice(i, i + best.p).join(', ')}* × ${best.k}` : tokens[i]);
    i += best.p * best.k;
  }
  return out.join(', ');
}

// Текст ряда n (1 — нижний). Нечётные ряды — лицевые, читаются справа налево; чётные — слева направо.
export function rowText(chart, n) {
  const face = chart.round || n % 2 === 1;
  const line = chart.cells.slice((chart.rows - n) * chart.cols, (chart.rows - n + 1) * chart.cols);
  if (face) line.reverse();
  const manyColors = new Set(chart.cells.map(v => v % 10)).size > 1;
  const runs = [];
  for (const v of line) {
    if (symOf(v) === PART || SYMBOLS[symOf(v)].name === 'Нет петли') continue;
    const sym = symOf(v), s = SYMBOLS[sym][face ? 'rs' : 'ws'] + (manyColors ? ` цв. ${COLOR_NAMES[v % 10]}` : '');
    if (runs.at(-1)?.s === s) runs.at(-1).k++; else runs.push({ s, k: 1, sym });
  }
  const tokens = runs.map(({ s, k, sym }) => (sym < 2 ? `${k} ${s}` : k > 1 ? `${s} (${k} раза)` : s));
  return { face, text: compress(tokens) };
}

// на сколько изменится число петель после ряда n
export const rowBalance = (chart, n) => chart.cells.slice((chart.rows - n) * chart.cols, (chart.rows - n + 1) * chart.cols).reduce((a, v) => a + SYMBOLS[symOf(v)].delta, 0);

export const glyphSvg = sym => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SYMBOLS[sym].w * 20} 20" width="${SYMBOLS[sym].w * 20}" height="20">${SYMBOLS[sym].draw}</svg>`;

const dark = hex => parseInt(hex.slice(1, 3), 16) * 0.3 + parseInt(hex.slice(3, 5), 16) * 0.6 + parseInt(hex.slice(5), 16) * 0.1 < 128;
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="sans-serif">${body}</svg>`;

// Вязальная схема: знаки в клетках, номера рядов со стороны начала ряда, номера петель снизу.
export function chartSvg(chart, size = 20) {
  const { cols, rows, cells, colors } = chart, pad = 24;
  const at = i => [pad + (i % cols) * size, Math.floor(i / cols) * size];
  let body = cells.map((v, i) => {
    const [x, y] = at(i);
    return `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${colors[v % 10]}" stroke="#777" stroke-width="1"/>`;
  }).join('');
  body += cells.map((v, i) => {
    const [x, y] = at(i), s = SYMBOLS[symOf(v)];
    return s.draw ? `<g transform="translate(${x} ${y}) scale(${size / 20})" color="${dark(colors[v % 10]) ? '#fff' : '#000'}">${s.draw}</g>` : '';
  }).join('');
  for (let n = 1; n <= rows; n++) {
    const right = chart.round || n % 2 === 1;
    body += `<text x="${right ? pad + cols * size + 12 : 12}" y="${(rows - n) * size + size * 0.72}" text-anchor="middle" font-size="11" fill="#999">${n}</text>`;
  }
  for (let n = 1; n <= cols; n++) body += `<text x="${pad + (cols - n) * size + size / 2}" y="${rows * size + 13}" text-anchor="middle" font-size="10" fill="#999">${n}</text>`;
  return wrap(cols * size + pad * 2, rows * size + 18, body);
}

// Как будет выглядеть полотно: лицевые петли — «галочки», изнаночные — дужки, накид — отверстие.
export function fabricSvg(chart, repeatX = 3, repeatY = 2) {
  const { cols, rows, cells, colors } = chart, W = 20, H = 16;
  let body = '';
  for (let y = rows * repeatY - 1; y >= 0; y--) for (let x = 0; x < cols * repeatX; x++) {
    const v = cells[(y % rows) * cols + (x % cols)], c = colors[v % 10], s = Math.floor(v / 10), px = x * W, py = y * H;
    const stroke = `stroke="${c}" fill="none" stroke-linecap="round"`;
    if (s === PART) continue;
    const span = SYMBOLS[s].w;
    body += `<rect x="${px}" y="${py}" width="${W * span}" height="${H}" fill="${c}" opacity=".35"/>`;
    const path = (d, width) => `<path d="${d}" ${stroke} stroke-width="${width}"/>`;
    const vee = (dx = 0) => path(`M${px + 5 + dx} ${py}Q${px + 4 + dx} ${py + 11} ${px + 9 + dx} ${py + 17}M${px + 15 + dx} ${py}Q${px + 16 + dx} ${py + 11} ${px + 11 + dx} ${py + 17}`, 6);
    const look = LOOKS[s] ?? (span > 1 ? 'cable' : 'knit');
    const lean = right => path(`M${px + (right ? 3 : 17)} ${py + 17}L${px + (right ? 17 : 3)} ${py}`, 8);
    if (look === 'purl') body += path(`M${px + 1} ${py + 5}Q${px + 10} ${py + 16} ${px + 19} ${py + 5}`, 6);
    else if (look === 'hole') body += `<ellipse cx="${px + 10}" cy="${py + 8}" rx="${s === 38 ? 8 : 5}" ry="6" fill="#111" stroke="${c}" stroke-width="3"/>`;
    else if (look === 'right' || look === 'left') body += lean(look === 'right');
    else if (look === 'slip' || look === 'slipbar') body += path(`M${px + 4} ${py - 8}L${px + 10} ${py + 16}L${px + 16} ${py - 8}`, 5) + (look === 'slipbar' ? path(`M${px} ${py + 8}H${px + 20}`, 3) : '');
    else if (look === 'twist') body += path(`M${px + 6} ${py}L${px + 14} ${py + 17}M${px + 14} ${py}L${px + 6} ${py + 17}`, 5);
    else if (look === 'center' || look === 'deccR' || look === 'deccL') body += path(`M${px + 2} ${py + 17}L${px + { center: 10, deccR: 17, deccL: 3 }[look]} ${py}L${px + 18} ${py + 17}M${px + 10} ${py}V${py + 17}`, 5);
    else if (look === 'inc') body += path(`M${px + 2} ${py}L${px + 10} ${py + 17}L${px + 18} ${py}M${px + 10} ${py + 2}V${py + 17}`, 5);
    else if (look === 'long') body += path(`M${px + 6} ${py - 10}V${py + 17}M${px + 14} ${py - 10}V${py + 17}`, 4);
    else if (look === 'deep') body += vee() + path(`M${px + 10} ${py + 8}V${py + 22}`, 5);
    else if (look === 'bar') body += path(`M${px + 2} ${py + 8}H${px + 18}`, 5);
    else if (look === 'bobble') body += `<circle cx="${px + 10}" cy="${py + 8}" r="8" fill="${c}"/>`;
    else if (look === 'cable') {
      const right = /вправо/.test(SYMBOLS[s].name), purls = /изн\./.test(SYMBOLS[s].name) ? Number(SYMBOLS[s].name.match(/поверх (\d)/)[1]) : 0;
      const over = purls ? span - purls : span / 2, under = span - over;
      // нижняя группа рисуется первой, верхняя ложится поверх неё
      const strand = (from, to, isPurl, faded) => {
        const a0 = px + from * W + 10, a1 = px + to * W + 10;
        body += isPurl ? path(`M${a0} ${py + H - 3}C${a0} ${py + 6} ${a1} ${py + 10} ${a1} ${py + 3}`, 5)
          : `<path d="M${a0} ${py + H}C${a0} ${py + 5} ${a1} ${py + 11} ${a1} ${py}" ${stroke} stroke-width="${faded ? 9 : 11}" opacity="${faded ? 0.6 : 1}"/>`;
      };
      for (let k = 0; k < under; k++) strand(right ? over + k : k, right ? k : over + k, purls > 0, true);
      for (let k = 0; k < over; k++) strand(right ? k : under + k, right ? under + k : k, false, false);
    } else if (look !== 'none') body += vee();
  }
  return wrap(cols * repeatX * W, rows * repeatY * H, `<rect width="100%" height="100%" fill="#111"/>${body}`);
}

// Учебный фрагмент, где знак стоит так, как его вяжут: убавки уравновешены накидами, косы идут по изнаночному фону.
export function exampleChart(sym) {
  const s = SYMBOLS[sym], cable = s.w > 1, cols = cable ? s.w + 4 : 10, rows = 6;
  let chart = emptyChart(cols, rows);
  if (cable) {
    chart.cells.fill(10);
    for (let y = 0; y < rows; y++) for (let x = 2; x < 2 + s.w; x++) chart.cells[y * cols + x] = 0;
  }
  // только лицевые ряды: снизу это 1, 3 и 5-й
  for (const y of [1, 3, 5]) {
    if (cable) { chart.cells = put(chart, 2, y, sym, 0); continue; }
    chart.cells = put(chart, 4, y, sym, 0);
    // сколько петель добавил или убрал знак, столько возвращаем рядом
    const other = s.delta < 0 ? 2 : 3;
    for (let i = 0; i < Math.abs(s.delta); i++) chart.cells = put(chart, [1, 8, 2, 7][i], y, other, 0);
  }
  return chart;
}
