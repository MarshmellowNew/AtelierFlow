// Крючок: знаки схем, идеальный круг, накидка-реглан и филейная сетка. Чистые функции без DOM.
const path = (d, w = 2) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const oval = (x, y, rx, ry, fill = 'none') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="currentColor" stroke-width="2"/>`;
// столбик от (x0,y0) к вершине (x1,y1) с n накидами-засечками; bar — перекладина сверху
function post(x0, y0, x1, y1, n, bar = true) {
  let out = path(`M${x0} ${y0}L${x1} ${y1}`) + (bar ? path(`M${x1 - 6} ${y1}H${x1 + 6}`) : '');
  for (let i = 0; i < n; i++) {
    const t = 0.45 + i * 0.16, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
    out += path(`M${x - 4} ${y - 3}L${x + 4} ${y + 3}`);
  }
  return out;
}
const cross = (x = 20, y = 20, r = 9) => path(`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`);
const fan = n => Array.from({ length: n }, (_, i) => post(20, 36, 6 + 28 * i / (n - 1), 7, 1)).join('');
const cluster = n => Array.from({ length: n }, (_, i) => post(6 + 28 * i / (n - 1), 36, 20, 6, 1, false)).join('') + path('M13 6H27');
const puff = n => Array.from({ length: n }, (_, i) => path(`M20 36Q${-2 + 44 * i / (n - 1)} 21 20 6`)).join('') + path('M13 6H27');

const C = (name, how, draw) => ({ name, how, draw });
export const CROCHET = [
  C('Воздушная петля', 'Накинуть нить на крючок и протянуть через петлю на крючке.', oval(20, 20, 13, 7)),
  C('Соединительный столбик', 'Ввести крючок в петлю, захватить нить и протянуть сразу через петлю и ту, что на крючке.', oval(20, 20, 6, 6, 'currentColor')),
  C('Кольцо амигуруми', 'Сложить нить кольцом, провязать столбики внутрь и затянуть свободный конец.', oval(20, 20, 11, 11) + path('M28 28L36 36')),
  C('Столбик без накида', 'Ввести крючок, вытянуть петлю, захватить нить и провязать обе петли вместе.', cross()),
  C('Полустолбик с накидом', 'Накид, вытянуть петлю и провязать все 3 петли за один раз.', post(20, 36, 20, 6, 0)),
  C('Столбик с накидом', 'Накид, вытянуть петлю, провязать 2 петли, затем ещё 2.', post(20, 36, 20, 6, 1)),
  C('Столбик с 2 накидами', '2 накида, вытянуть петлю и три раза провязать по 2 петли.', post(20, 36, 20, 6, 2)),
  C('Столбик с 3 накидами', '3 накида, вытянуть петлю и четыре раза провязать по 2 петли.', post(20, 37, 20, 4, 3)),
  C('Прибавка', '2 столбика в одну петлю основания.', path('M8 8L20 32L32 8')),
  C('2 без накида вместе', 'Вытянуть по петле из двух соседних петель и провязать все 3 вместе.', path('M7 32L20 8L33 32') + cross(20, 29, 5)),
  C('3 без накида вместе', 'Вытянуть по петле из трёх петель и провязать все 4 вместе.', path('M7 32L20 6L33 32M20 6V18') + cross(20, 29, 5)),
  C('3 с накидом с общей вершиной', 'Каждый из трёх столбиков не довязывать, в конце провязать все петли вместе.', cluster(3)),
  C('5 с накидом из одной петли (веер)', '5 столбиков с накидом в одну петлю основания.', fan(5)),
  C('Пышный столбик', '3 незаконченных столбика с накидом в одну петлю, затем провязать все вместе.', puff(3)),
  C('Шишечка «попкорн»', '5 столбиков в одну петлю, вынуть крючок, ввести в первый столбик и протянуть через него последнюю петлю.', oval(20, 7, 10, 4) + puff(5)),
  C('Пико из 3 петель', '3 воздушные петли и соединительный столбик в первую из них.', oval(10, 24, 5, 3) + oval(20, 12, 5, 3) + oval(30, 24, 5, 3) + oval(20, 33, 3, 3, 'currentColor')),
  C('Рельефный лицевой', 'Крючок вводить не в петлю, а вокруг ножки столбика предыдущего ряда спереди.', post(20, 27, 20, 6, 1) + path('M20 27C20 38 6 36 10 27')),
  C('Рельефный изнаночный', 'То же, но обхватить ножку столбика сзади.', post(20, 27, 20, 6, 1) + path('M20 27C20 38 34 36 30 27')),
  C('Без накида за заднюю стенку', 'Крючок вводить только за дальнюю стенку петли: получается ребро.', cross(20, 17) + path('M11 34H29')),
  C('Перекрещенные столбики', 'Пропустить петлю, столбик в следующую, затем столбик в пропущенную перед первым.', post(8, 36, 32, 6, 1) + post(32, 36, 8, 6, 1)),
  C('Рачий шаг', 'Столбики без накида в обратную сторону, слева направо.', cross(20, 24) + path('M8 9q6-7 12 0t12 0')),
];
// семейства знаков из учебных таблиц строятся по одной схеме
const lens = (n, yo, free, double = false) => {
  const top = double ? 13 : 7, bottom = 36;
  const lines = Array.from({ length: n }, (_, i) => {
    const x = -1 + 42 * i / (n - 1);
    return path(free ? `M${12 + 16 * i / (n - 1)} ${bottom}Q${x} 22 20 ${top}` : `M20 ${bottom}Q${x} 22 20 ${top}`);
  }).join('');
  const ticks = Array.from({ length: yo }, (_, k) => Array.from({ length: n }, (_, i) => path(`M${9 + 20 * i / (n - 1)} ${19 + k * 5}l4 4`, 1.5)).join('')).join('');
  return lines + ticks + (double ? oval(20, 9, 3.5, 4) : '') + path('M13 4H27');
};
const rose = (n, yo, free, reverse = false) => oval(20, 8, 11, 4.5) + Array.from({ length: n }, (_, i) => {
  const x = 9 + 22 * i / (n - 1), end = free ? 12 + 16 * i / (n - 1) : 20;
  return path(`M${x} 9Q${x + (x - 20) * 0.5} 24 ${end} 36`);
}).join('') + Array.from({ length: yo }, (_, k) => Array.from({ length: n }, (_, i) => path(`M${8 + 20 * i / (n - 1)} ${19 + k * 5}l4 ${reverse ? -4 : 4}`, 1.5)).join('')).join('');
const fanOf = (n, free, middle) => Array.from({ length: n }, (_, i) => post(free ? 11 + 18 * i / (n - 1) : 20, 36, 5 + 30 * i / (n - 1), 9, 1)).join('') + (middle ? oval(20, 5, 4, 3) : '');
const group = (n, yo) => Array.from({ length: n }, (_, i) => post(6 + 28 * i / (n - 1), 36, 20, 6, yo, false)).join('') + path('M13 6H27');
const crossed = (yo, middle) => post(8, 36, 32, 6, yo) + post(32, 36, 8, 6, yo) + (middle ? oval(20, 9, 5, 3.5) : '');
const hookDown = back => path(`M20 28C20 39 ${back ? '34 37 30 28' : '6 37 10 28'}`);
const relief = (yo, back) => (yo < 0 ? cross(20, 17) + path(`M20 27C20 39 ${back ? '34 37 30 30' : '6 37 10 30'}`) : post(20, 28, 20, 6, yo) + hookDown(back));
const picot = bottom => oval(9, 22, 4, 7) + oval(20, 10, 7, 4) + oval(31, 22, 4, 7) + bottom;

const WORD = { 0: 'полустолбиков с накидом', 1: 'столбиков с накидом', 2: 'столбиков с двумя накидами' };
const MORE = [];
const add = (name, how, draw) => MORE.push(C(name, how, draw));
for (const n of [3, 5]) for (const yo of [1, 2]) for (const free of [false, true]) {
  add(`Пучок из ${n} ${WORD[yo]} ${free ? 'на свободном основании' : 'из одной петли'}`,
    `${n} незаконченных столбиков ${free ? 'в соседние петли' : 'в одну петлю'}, затем провязать все петли на крючке вместе.`, lens(n, yo, free));
}
for (const free of [false, true]) {
  add(`Пышный пучок ${free ? 'на свободном основании' : 'из одной петли'}`, 'Вытянуть несколько удлинённых петель с накидами и провязать все разом.', lens(3, 0, free));
  add(`Пышный пучок с двойной вершиной ${free ? 'на свободном основании' : 'из одной петли'}`, 'После общей вершины провязать ещё одну петлю, чтобы закрепить пучок.', lens(3, 0, free, true));
}
for (const [yo, word] of [[0, 'полустолбиков'], [1, 'столбиков с накидом'], [2, 'столбиков с двумя накидами']]) for (const free of [false, true]) {
  add(`Розочка из ${word} ${free ? 'на свободном основании' : 'из одной петли'}`,
    `5 ${word} ${free ? 'в соседние петли' : 'в одну петлю'}; вынуть крючок, ввести в первый столбик и протянуть через него последнюю петлю.`, rose(5, yo, free));
}
add('Розочка из столбиков с накидом наизнанку', 'Как обычная розочка, но соединять, вводя крючок в первый столбик с изнанки.', rose(5, 1, false, true));
add('4 веерных столбика с серединкой', '2 столбика с накидом, воздушная петля, ещё 2 в ту же петлю.', fanOf(4, false, true));
add('3 веерных столбика', '3 столбика с накидом в одну петлю.', fanOf(3, false, false));
add('5 веерных столбиков на свободном основании', '5 столбиков с накидом в соседние петли, расходящиеся веером.', fanOf(5, true, false));
add('6 веерных с серединкой', '3 столбика, воздушная петля, ещё 3 в ту же петлю.', fanOf(6, false, true));
for (const [n, yo, name] of [[2, 0, '2 полустолбиков'], [3, 0, '3 полустолбиков'], [2, 1, '2 столбиков с накидом'], [2, 2, '2 столбиков с двумя накидами'], [3, 2, '3 столбиков с двумя накидами']])
  add(`Снопик из ${name}`, 'Столбики не довязывать, в конце провязать все петли вместе: получается общая вершина.', group(n, yo));
for (const [yo, name] of [[0, 'полустолбики'], [1, 'столбики с накидом'], [2, 'столбики с двумя накидами']]) {
  add(`Крест-накрест: ${name}`, 'Пропустить петлю, столбик в следующую, затем столбик в пропущенную, обводя первый.', crossed(yo, false));
  add(`Крест-накрест с серединкой: ${name}`, 'Два столбика с воздушной петлёй между ними, перекрещенные у основания.', crossed(yo, true));
}
add('Один поверх двух направо', 'Два столбика подряд, третий в пропущенную петлю проводится поверх них вправо.', post(8, 36, 26, 6, 1) + post(18, 36, 36, 6, 1) + post(32, 36, 6, 6, 1));
add('Один поверх двух налево', 'Третий столбик проводится поверх двух предыдущих влево.', post(32, 36, 14, 6, 1) + post(22, 36, 4, 6, 1) + post(8, 36, 34, 6, 1));
add('Один поверх трёх', 'Три столбика подряд, четвёртый накрывает их сверху.', post(5, 36, 17, 6, 1) + post(14, 36, 26, 6, 1) + post(23, 36, 35, 6, 1) + post(35, 36, 5, 6, 1));
for (const [yo, name] of [[-1, 'столбик без накида'], [0, 'полустолбик'], [1, 'столбик с накидом'], [2, 'столбик с двумя накидами']]) for (const back of [false, true]) {
  if (yo === 1) continue; // эти два уже есть выше
  add(`Рельефный ${back ? 'изнаночный' : 'лицевой'}: ${name}`, `Крючок обхватывает ножку столбика прошлого ряда ${back ? 'сзади' : 'спереди'}.`, relief(yo, back));
}
add('Полустолбик с ребром', 'Вводить крючок только за дальнюю стенку петли.', post(20, 30, 20, 6, 0) + path('M11 36H29'));
add('Столбик с накидом с ребром', 'Вводить крючок только за дальнюю стенку петли.', post(20, 30, 20, 6, 1) + path('M11 36H29'));
add('Столбик, смещённый вниз на полотно', 'Крючок вводить в петлю на ряд ниже с лицевой стороны.', post(20, 38, 20, 4, 1) + path('M14 28H26'));
add('Два столбика на ножке вверх', 'Провязать половину столбика, затем из его середины два отдельных верха.', path('M20 36V22') + post(20, 22, 9, 6, 1) + post(20, 22, 31, 6, 1));
add('Два столбика на ножке вниз', 'Два незаконченных столбика соединить и довязать одной ножкой.', post(9, 36, 20, 20, 1, false) + post(31, 36, 20, 20, 1, false) + post(20, 20, 20, 5, 1));
add('Бахрома на столбике без накида', 'Придержать длинную петлю пальцем и провязать столбик: петля остаётся с изнанки.', path('M8 6V26a12 12 0 0 0 24 0V6') + cross(20, 16, 6));
add('Бахрома на столбике с накидом', 'То же, но провязать столбик с накидом.', path('M8 6V26a12 12 0 0 0 24 0V6') + post(20, 30, 20, 8, 1));
add('Вытянутая петля', 'Петлю на крючке вытянуть на нужную высоту и закрепить столбиком без накида.', cross(20, 8, 5) + oval(20, 27, 6, 12));
add('Пико из 3 петель из одной петли', '3 воздушные петли, соединительный столбик в основание.', picot(oval(20, 31, 3.5, 3.5, 'currentColor')));
add('Пико над петлёй', 'Пико закрепить столбиком без накида над той же петлёй.', picot(cross(20, 31, 5)));
add('Пико на двух соседних петлях', 'Арку из 3 воздушных петель соединить со следующей петлёй.', picot(path('M9 34h6M25 34h6')));
add('Плотная петля', 'Воздушная петля, затянутая туже обычной.', oval(20, 20, 14, 7, 'currentColor'));
add('Закрученный столбик', 'Вытянуть петлю, повернуть крючок на полный оборот и довязать столбик.', cross(20, 24) + path('M20 16c-9 0-5-12 1-10s-1 10-5 6', 1.5));
add('Край-плетение обратным ходом', 'Столбики без накида слева направо, захватывая нить сверху.', cross(20, 24) + path('M9 10q6-7 11 0t11 0') + path('M9 5h22', 1.5));
add('2 веерных с выносом на полотно', 'Веер вяжется вокруг столбика нижнего ряда.', post(20, 27, 9, 6, 1) + post(20, 27, 31, 6, 1) + hookDown(false));
add('Снопик из 2 столбиков с выносом', 'Два рельефных незаконченных столбика с общей вершиной.', path('M20 6L9 28c-3 10-8 6-5 1M20 6l11 22c3 10 8 6 5 1M13 6h14'));
CROCHET.push(...MORE);

// раздел знака — по названию
export const crochetGroup = name => (/Пуч|пуч|Розочка|Снопик|попкорн|Пышный/.test(name) ? 'Пучки и шишечки' : /веер|Веер/.test(name) ? 'Веера'
  : /Крест|Один поверх|Перекрещ/.test(name) ? 'Перекрещенные' : /Рельеф|ребр|стенк|вынос|смещ/.test(name) ? 'Рельеф' : /Пико|Бахрома|край|Рачий|Вытянут/.test(name) ? 'Отделка' : 'Основные');

// Пример: знак в деле — цепочка, ряд столбиков, ряд со знаком и закрепляющий ряд.
export function crochetExample(i) {
  const g = (x, y, k, j) => `<g transform="translate(${x} ${y}) scale(${k}) translate(-20 -20)">${CROCHET[j].draw}</g>`;
  let out = '';
  for (let x = 0; x < 15; x++) out += g(14 + x * 16, 104, 0.4, 0);
  for (let x = 0; x < 13; x++) out += g(30 + x * 16, 86, 0.55, 5);
  for (let k = 0; k < 3; k++) out += g(52 + k * 68, 50, 1.1, i) + (k < 2 ? g(80 + k * 68, 68, 0.4, 0) + g(92 + k * 68, 68, 0.4, 0) : '');
  for (let x = 0; x < 13; x++) out += g(30 + x * 16, 14, 0.45, 3);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 250 114" color="#2a2338">${out}</svg>`;
}

export const crochetSvg = (i, size = 40) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}">${CROCHET[i].draw}</svg>`;

const n = (v, min, max, def) => { const x = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(x) && x > 0 ? Math.min(max, Math.max(min, x)) : def; };
const cm = v => String(Math.round(v * 10) / 10).replace('.', ',');

export const KINDS = { sc: { name: 'без накида', base: 6, symbol: 3 }, hdc: { name: 'полустолбиком', base: 8, symbol: 4 }, dc: { name: 'с накидом', base: 12, symbol: 5 } };

// идеальный круг: в каждом ряду прибавляется столько же, сколько столбиков в первом
export function circle({ kind, diameter, rows10 }) {
  const k = KINDS[kind] ?? KINDS.sc, base = k.base;
  const perCm = n(rows10, 3, 40, kind === 'dc' ? 9 : kind === 'hdc' ? 13 : 18) / 10;
  const count = Math.max(2, Math.min(60, Math.round(n(diameter, 3, 150, 20) / 2 * perCm)));
  const rounds = Array.from({ length: count }, (_, i) => {
    const r = i + 1, plain = r - 2;
    let text;
    if (r === 1) text = `${base} ст. в кольцо амигуруми`;
    else if (r === 2) text = `Прибавка в каждый столбик`;
    else if (r % 2) text = `*${plain} ст., прибавка* × ${base}`;
    else {
      // в чётных рядах прибавки смещены, чтобы получился круг, а не многоугольник
      const half = Math.floor(plain / 2);
      text = `${half ? `${half} ст., ` : ''}прибавка, *${plain} ст., прибавка* × ${base - 1}${plain - half ? `, ${plain - half} ст.` : ''}`;
    }
    return { r, stitches: base * r, text };
  });
  return { rounds, base, diameter: 2 * count / perCm, total: base * count * (count + 1) / 2 };
}

// схема круга: знаки по кольцам
export function circleSvg(made, kind) {
  const k = KINDS[kind] ?? KINDS.sc, shown = made.rounds.slice(0, 9), step = 22, R = shown.length * step + 16;
  let out = `<g transform="translate(${-10} ${-10}) scale(.5)">${CROCHET[2].draw}</g>`;
  for (const { r, stitches } of shown) {
    const scale = Math.min(0.42, (2 * Math.PI * r * step / stitches) / 34);
    for (let i = 0; i < stitches; i++) {
      const a = (i + 0.5) / stitches * 360, added = r > 1 && i % r >= r - 2;
      out += `<g transform="rotate(${a}) translate(0 ${-r * step}) scale(${scale}) translate(-20 -20)" color="${added ? '#e0603c' : '#2a2338'}">${CROCHET[k.symbol].draw}</g>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-R} ${-R} ${2 * R} ${2 * R}">${out}</svg>`;
}

// накидка-реглан сверху вниз: 4 угла, в каждом ряду +8 столбиков
export function raglan(input) {
  const neck = n(input.neck, 24, 60, 38), chest = n(input.chest, 48, 160, 90), depth = n(input.depth, 10, 40, 21), length = n(input.length, 15, 100, 45);
  const st = n(input.st10, 8, 35, 16), rw = n(input.rows10, 4, 20, 8);
  const start = Math.max(24, Math.round(neck * st / 10 / 6) * 6), part = start / 6;
  const target = Math.round((chest + 10) * st / 10);
  const yoke = Math.max(3, Math.min(Math.round(depth * rw / 10), Math.floor((target - 4 * part) / 4)));
  const back = 2 * part + 2 * yoke, front = part + yoke, sleeve = part + 2 * yoke;
  const under = Math.max(0, Math.round((target - back - 2 * front) / 2));
  const body = back + 2 * front + 2 * under;
  const rest = Math.max(1, Math.round((length - yoke * 10 / rw) * rw / 10));
  return {
    start, yoke, rest, back, front, sleeve, under, body, width: body * 10 / st,
    steps: [
      { title: 'Горловина', text: `Наберите цепочку из ${start + 3} воздушных петель и провяжите ряд столбиков с накидом: ${start} ст.` },
      { title: 'Разметка', text: `Разделите ряд маркерами: перед ${part} ст. | рукав ${part} | спинка ${2 * part} | рукав ${part} | перед ${part}.` },
      { title: 'Кокетка', text: `Вяжите ${yoke} рядов с накидом. У каждого из 4 маркеров в одну точку: столбик, 2 воздушные, столбик (в следующих рядах — в арку). Каждый ряд +8 ст. Для сеточки, как на ажурных кофточках, каждый третий ряд вяжите «столбик, воздушная».` },
      { title: 'Разделение', text: `Сейчас: полочки по ${front} ст., рукава по ${sleeve}, спинка ${back}. Провяжите полочку, ${under ? `наберите ${under} возд. п. под рукой, ` : ''}пропустите рукав, провяжите спинку, так же пропустите второй рукав и довяжите полочку. Всего ${body} ст.` },
      { title: 'Низ', text: `Вяжите прямо ещё ${rest} рядов до длины ${cm(length)} см.` },
      { title: 'Обвязка', text: 'Обвяжите горловину, борта, низ и проймы рядом столбиков без накида.' },
    ],
  };
}

export function raglanSvg(m) {
  const k = 150 / Math.max(m.back, m.sleeve), b = m.back * k / 2, s = m.sleeve * k / 2, top = (m.start / 3) * k / 2, side = (m.start / 6) * k / 2;
  const c = `M${-top} ${-side}H${top}V${side}H${-top}Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-110 -110 220 220" font-family="sans-serif" font-size="9">` +
    `<path d="M${-b} ${-s}H${b}V${s}H${-b}Z" fill="#cfc8ff" stroke="#2a2338"/><path d="${c}" fill="#fff" stroke="#2a2338"/>` +
    `<path d="M${-b} ${-s}L${-top} ${-side}M${b} ${-s}L${top} ${-side}M${b} ${s}L${top} ${side}M${-b} ${s}L${-top} ${side}" stroke="#e0603c" stroke-width="2" stroke-dasharray="4 3"/>` +
    `<path d="M0 ${side}V${s}" stroke="#2a2338"/>` +
    `<g fill="#2a2338" text-anchor="middle"><text y="${-(s + side) / 2}">спинка ${m.back}</text><text x="${-(b + top) / 2}" y="3">рукав</text><text x="${(b + top) / 2}" y="3">рукав</text><text x="${-b / 2}" y="${(s + side) / 2 + 3}">${m.front}</text><text x="${b / 2}" y="${(s + side) / 2 + 3}">${m.front}</text></g></svg>`;
}

// Филейная сетка из схемы: закрашенная клетка (не цвет A или любой знак кроме лицевой) — 3 столбика.
const filled = (chart, x, y) => chart.cells[y * chart.cols + x] !== 0;
export function filetRows(chart) {
  const rows = Array.from({ length: chart.rows }, (_, i) => {
    const y = chart.rows - 1 - i;
    const blocks = Array.from({ length: chart.cols }, (_, x) => filled(chart, x, y));
    if (i % 2 === 0) blocks.reverse(); // нечётные ряды читаются справа налево
    const runs = [];
    for (const f of blocks) { if (runs.at(-1)?.f === f) runs.at(-1).k++; else runs.push({ f, k: 1 }); }
    return `3 возд. п. подъёма; ${runs.map(r => `${r.k} ${r.f ? 'закр.' : 'пуст.'}`).join(', ')}`;
  });
  return { start: `Цепочка из ${chart.cols * 3 + 3} возд. п., первый столбик в 4-ю от крючка. Пустая клетка: 2 возд. п., пропустить 2, ст. с/н. Закрашенная: 3 ст. с/н.`, rows };
}
export function filetSvg(chart) {
  const s = 24;
  let out = '';
  for (let y = 0; y < chart.rows; y++) for (let x = 0; x < chart.cols; x++) {
    const g = (dx, dy, sx, i) => `<g transform="translate(${x * s + dx} ${y * s + dy}) scale(${sx}) translate(-20 -20)">${CROCHET[i].draw}</g>`;
    out += g(s, s / 2, 0.55, 5) + (filled(chart, x, y) ? g(s / 3, s / 2, 0.55, 5) + g(s * 2 / 3, s / 2, 0.55, 5) : g(s / 3, 3, 0.25, 0) + g(s * 2 / 3, 3, 0.25, 0));
  }
  for (let y = 0; y < chart.rows; y++) out += `<g transform="translate(0 ${y * s + s / 2}) scale(.55) translate(-20 -20)">${CROCHET[5].draw}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 0 ${chart.cols * s + 12} ${chart.rows * s}" width="${chart.cols * s + 12}" height="${chart.rows * s}" color="#2a2338">${out}</svg>`;
}
