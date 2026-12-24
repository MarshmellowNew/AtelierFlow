// Раскладка на ткани и порядок пошива.
import { buildPieces } from './pieces.js';
import { nest } from './nest.js';

export const FABRIC_WIDTHS = [150, 140, 110, 90];

// x — поперёк ткани, y — вдоль нити основы, мм. Два способа, берётся самый короткий:
// 1) ткань сложена вдоль (x = 0 — сгиб): перед на сгибе, спинка выкраивается сразу парой;
// 2) ткань в один слой во всю ширину: перед разворачивается целиком, спинка кроится дважды зеркально.
export function fabricLayout(calc, fabricWidth = 150, { splitBelt = false, nap = false } = {}) {
  const mirror = pts => pts.map(([x, y]) => [-x, y]);
  const beltSets = splitBelt ? [false, true] : [false];
  let best = null;
  for (const split of beltSets) {
    const [back, front, ...belts] = buildPieces(calc, { splitBelt: split });
    const belt = belts.map(p => ({ id: p.id, name: p.name, outline: p.cut }));
    const fold = [
      // перед зеркалится, чтобы его середина легла на сгиб
      { id: 'front', name: front.name, outline: mirror(front.cut), onFold: true },
      { id: 'back', name: 'Спинка ×2', outline: back.cut }, ...belt,
    ];
    const single = [
      { id: 'front', name: front.name, outline: unfold(front.cut, calc.width * 10) },
      { id: 'back', name: 'Спинка', outline: back.cut },
      { id: 'back2', name: 'Спинка зеркально', outline: mirror(back.cut) }, ...belt,
    ];
    for (const [mode, list, width] of [['fold', fold, fabricWidth * 5], ['single', single, fabricWidth * 10]]) {
      const r = nest(list, width, { rotate: !nap });
      // при равной длине проще сгиб и цельный пояс
      if (r && (!best || r.length < best.length - 5)) best = { ...r, mode, width, split };
    }
  }
  if (!best) return { ok: false, message: `Детали не помещаются по ширине ${fabricWidth} см. Возьмите ткань шире или уменьшите длину изделия.` };
  return { ok: true, ...best, fabricWidth, cm: Math.ceil(best.length / 10), metres: Math.ceil(best.length / 100) / 10 };
}

// Полный перед из половины: отражаем контур относительно линии сгиба x = fold.
function unfold(pts, fold) {
  const on = p => Math.abs(p[0] - fold) < 0.01;
  const start = pts.findIndex((p, i) => on(p) && !on(pts[(i + 1) % pts.length]));
  const half = [...pts.slice(start), ...pts.slice(0, start)];
  while (!on(half.at(-1))) half.pop();
  return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [2 * fold - x, y])];
}

export const layoutText = fab => (fab.mode === 'fold'
  ? 'Ткань сложите вдоль, лицом внутрь. Перед — на сгиб. Пояс вырежьте только из одного слоя.'
  : 'Ткань разверните в один слой, лицом вверх. Лекало переда отразите и склейте целым, спинку выкроите дважды, второй раз зеркально.')
  + (fab.split ? ' Пояс из двух частей со швом в боку.' : '')
  + (fab.items.some(i => i.flip && !i.id.startsWith('belt')) ? ' Часть деталей лежит «вверх ногами»: так можно только на ткани без ворса и направленного рисунка.' : '');

export const SEWING_SOURCE = 'https://videouroki.net/video/19-tekhnologicheskaya-posledovatelnost-izgotovleniya-pryamoj-yubki.html';

export function sewing(calc, { splitBelt = false } = {}) {
  return [
    ['Подготовить ткань', 'Декатировать (увлажнить и прогладить или постирать), высушить и отутюжить.'],
    ['Раскроить', 'Разложить по схеме раскладки, долевые стрелки — параллельно кромке. Перевести вытачки, линии шва и метки.'],
    ['Сметать и примерить', 'Сметать вытачки, боковые и средний швы, примерить и исправить посадку.'],
    ['Вытачки', 'Стачать от талии к вершине. Заутюжить к середине детали.'],
    ['Средний шов и молния', `Стачать спинку ${calc.vent ? 'от метки верха шлицы' : 'снизу'} до метки конца молнии, выше втачать молнию.`],
    calc.vent && ['Шлица', 'Припуски шлицы заутюжить на левую половину спинки, верхний уступ закрепить косой строчкой с лица. Боковой край припуска левой половины подогнуть внутрь.'],
    ['Боковые швы', 'Стачать перед со спинкой, совместив надсечки на линии бёдер. Обработать срезы.'],
    ['Пояс', `${splitBelt ? 'Стачать две части пояса. ' : ''}Притачать к верхнему срезу, совместив метки боков и середин. Свободный конец оставить под застёжку.`],
    ['Низ', `Обработать срез, подогнуть на 4 см и подшить.${calc.vent ? ' Уголки шлицы обработать вместе с низом.' : ''}`],
    ['Застёжка', 'Обметать петлю на поясе и пришить пуговицу.'],
  ].filter(Boolean);
}

export const NO_VENT = 'В этой версии нет шлицы и разреза. Узкая юбка длиной до колена может мешать шагу: проверьте на примерке.';
