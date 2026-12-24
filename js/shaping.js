// Верх плоской детали: проймы, горловина, скос плеча и окат рукава. Всё считается в петлях и рядах, без DOM.

const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);
const times = n => `${n} ${plural(n, 'раз', 'раза', 'раз')}`;
export const sum = a => a.reduce((x, y) => x + y, 0);

// склеивает убавки, пока их не станет не больше limit: крупные остаются в начале
function fit(seq, limit) {
  const out = [...seq];
  while (out.length > Math.max(1, limit)) { const last = out.pop(); out[out.length - 1] += last; }
  return out.sort((a, b) => b - a);
}

// пройма: сразу около половины, затем по 2 и по 1 петле
export function armSteps(total, limit = Infinity) {
  if (total <= 0) return [];
  const first = Math.max(1, Math.round(total * 0.45)), rest = total - first, twos = Math.floor(rest / 3);
  return fit([first, ...Array(twos).fill(2), ...Array(rest - 2 * twos).fill(1)], limit);
}

// боковая часть горловины: 3, 2, 2, затем по одной
export function neckSteps(total, limit = Infinity) {
  const out = [];
  let left = total;
  if (left >= 6) { out.push(3); left -= 3; }
  while (left > 3) { out.push(2); left -= 2; }
  while (left > 0) { out.push(1); left--; }
  return fit(out, limit);
}

export const parts = (total, k) => Array.from({ length: k }, (_, i) => Math.floor(total / k) + (i < total % k ? 1 : 0));

const even = n => 2 * Math.round(n / 2);

// «в начале рядов 1–2 по 5 п.» — по одному закрытию на сторону за два ряда
function paired(seq, from = 1) {
  const out = [];
  for (let i = 0; i < seq.length;) {
    let j = i;
    while (j < seq.length && seq[j] === seq[i]) j++;
    out.push(`ряды ${from + 2 * i}–${from + 2 * j - 1}: в начале каждого ряда закройте по ${seq[i]} п.`);
    i = j;
  }
  return out;
}
const sentence = list => list.map(s => s[0].toUpperCase() + s.slice(1)).join(' ');

// st — петли без кромочных, edge — кромочные; возвращает участки вязания верха
export function bodyTop(top, st, edge, gaugeSt, gaugeRows) {
  const T = Math.max(4, even(top.h * gaugeRows / 10));
  let arm = armSteps(Math.min(Math.round(top.arm * gaugeSt / 10), Math.floor((st - 6) / 4)), T / 2 - 1);
  const A = sum(arm), width = st - 2 * A;
  let neck = Math.max(0, Math.min(width - 4, Math.round(top.neck * gaugeSt / 10)));
  if (neck && (width - neck) % 2) neck += neck + 1 <= width - 4 ? 1 : -1;
  const shoulder = Math.floor((width - neck) / 2);
  // горловине и плечам остаются ряды выше проймы
  const free = T - 2 * arm.length;
  const portions = top.slope > 0 ? Math.max(1, Math.min(shoulder, Math.floor(even(top.slope * gaugeRows / 10) / 2), Math.floor(free / 2))) : 0;
  const depth = neck ? Math.max(2, Math.min(free, even(top.drop * gaugeRows / 10))) : 0;
  const split = Math.max(depth, 2 * portions), below = T - split;
  const info = { rows: T, arm, A, width, neck, shoulder, portions, depth, split };
  const list = [];
  const armText = arm.length ? `Пройма. ${sentence(paired(arm))} Всего с каждой стороны ${A} п., останется ${width + edge} п.` : '';
  if (below > 0) list.push({ name: arm.length ? 'пройма' : 'верх', rows: below,
    text: `${armText}${armText ? ' Затем вяжите прямо' : 'Вяжите прямо'} до ${below}-го ряда.`.trim() });

  if (neck) {
    let middle = Math.round(neck / 2);
    if ((neck - middle) % 2) middle -= 1;
    middle = Math.max(neck % 2 || 2, middle);
    const side = (neck - middle) / 2;
    const curve = neckSteps(side, Math.floor(split / 2));
    const slope = portions ? parts(shoulder, portions) : [];
    const slopeFrom = split - 2 * portions + 1;
    info.middle = middle; info.side = side; info.curve = curve; info.slope = slope;
    const edgeText = curve.length ? `От горловины через ряд закрывайте: ${curve.join(', ')} п.` : 'Край горловины вяжите прямо.';
    const slopeText = portions
      ? ` Плечо: начиная с ${slopeFrom}-го ряда в начале каждого ряда от бокового края закрывайте: ${slope.map((n, i) => (i === slope.length - 1 ? n + edge / 2 : n)).join(', ')} п.`
      : ` После ${split}-го ряда закройте оставшиеся ${shoulder + edge / 2} п. плеча.`;
    const size = shoulder + side + edge / 2;
    list.push({ name: 'горловина и первое плечо', rows: split,
      text: `Разделите работу: провяжите ${size} п., средние ${middle} п. закройте, дальше вяжите только одну сторону, вторую отложите. ${edgeText}${slopeText}` });
    list.push({ name: 'второе плечо', rows: split,
      text: `Присоедините нить к отложенным ${size} п. и свяжите вторую сторону зеркально. ${edgeText}${slopeText}` });
  } else if (portions) {
    const slope = parts(shoulder, portions);
    info.slope = slope;
    list.push({ name: 'скос плеч', rows: split,
      text: `Скос плеч. ${sentence(paired(slope))} Оставшиеся ${width - 2 * sum(slope) + edge} п. закройте.` });
  }
  return { list, info, finished: !!(neck || portions) };
}

export function capTop(top, st, edge, gaugeSt, gaugeRows) {
  const T = Math.max(6, even(top.h * gaugeRows / 10));
  let end = Math.max(2, Math.min(st - 2, Math.round(top.end * gaugeSt / 10)));
  if ((st - end) % 2) end += 1;
  const total = (st - end) / 2;
  const first = Math.min(total, Math.max(1, Math.round(total * 0.2)));
  let tail = total - first >= 6 ? [2, 2] : [];
  let single = total - first - sum(tail);
  const free = T - 2 - 2 * tail.length;
  let every = single ? 2 * Math.floor(free / single / 2) : 0, seq = null;
  if (single && every < 2) {
    // рядов мало: убавляем по 2 и больше, крупные — в начале и в конце оката
    const rest = total - first, list = parts(rest, Math.min(rest, (T - 2) / 2)), big = list.filter(n => n > list.at(-1)).length, head = Math.floor(big / 2);
    seq = [...list.slice(0, head), ...list.slice(big), ...list.slice(head, big)];
    tail = []; single = 0;
  }
  const text = [`Окат: ряды 1–2: в начале каждого ряда закройте по ${first} п.`];
  if (seq) text.push(sentence(paired(seq, 3)));
  if (single) text.push(`Затем убавляйте по 1 п. с каждой стороны в каждом ${every}-м ряду, всего ${times(single)} (до ${2 + every * single}-го ряда).`);
  if (tail.length) text.push(`С ${T - 2 * tail.length + 1}-го ряда: в начале каждого ряда закройте по ${tail[0]} п., всего ${times(2 * tail.length)}.`);
  text.push(`На ${T}-м ряду на спицах останется ${end + edge} п.`);
  return { list: [{ name: 'окат рукава', rows: T, text: text.join(' ') }], info: { rows: T, end, total, first, single, every, tail, seq }, left: end };
}
