// Расчёты для вязания. Чистые функции без DOM.
const ok = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;

// Петли и ряды по образцу 10 × 10 см. repeat — раппорт узора; 2 кромочные добавляются сверху.
export function pieceSize({ gaugeSt, gaugeRows, width, height, repeat = 1 }) {
  if (!ok(gaugeSt, 3, 80) || !ok(gaugeRows, 3, 120) || !ok(width, 1, 300) || !ok(height, 1, 400) || !Number.isInteger(repeat) || !ok(repeat, 1, 100))
    return null;
  const body = Math.max(1, Math.round(width * gaugeSt / 10 / repeat)) * repeat;
  return { stitches: body + 2, rows: Math.round(height * gaugeRows / 10), realWidth: body * 10 / gaugeSt };
}

// Расход по весу образца: пряжа пропорциональна площади полотна.
export function yarnAmount({ width, height, sampleWidth, sampleHeight, sampleWeight, skeinWeight, skeinLength }) {
  if (![width, height, sampleWidth, sampleHeight].every(v => ok(v, 1, 400)) ||
      !ok(sampleWeight, 0.5, 500) || !ok(skeinWeight, 5, 2000) || !ok(skeinLength, 5, 10000)) return null;
  const grams = width * height / (sampleWidth * sampleHeight) * sampleWeight;
  const metres = grams * skeinLength / skeinWeight;
  const skeins = Math.ceil(grams / skeinWeight - 1e-9);
  return { grams, metres, skeins, withSpare: skeins + 1 };
}

// Равномерные прибавки или убавки в одном ряду.
// Убавка провязывает 2 петли вместе. По кругу промежутков столько же, сколько изменений, в ряду — на один больше.
export function spread({ stitches, change, decrease = false, round = false }) {
  if (!Number.isInteger(stitches) || !Number.isInteger(change) || !ok(stitches, 2, 2000) || !ok(change, 1, 1000)) return null;
  const plain = decrease ? stitches - 2 * change : stitches;
  const slots = round ? change : change + 1;
  if (plain < 0 || (!decrease && plain < slots - 1)) return null;
  // группы отличаются не больше чем на петлю и чередуются равномерно
  const groups = Array.from({ length: slots }, (_, i) =>
    Math.floor((i + 1) * plain / slots + 0.5) - Math.floor(i * plain / slots + 0.5));
  return { groups, result: stitches + (decrease ? -change : change) };
}

export function spreadText(r, { decrease = false, round = false }) {
  const action = decrease ? '2 вместе' : 'прибавить';
  const steps = r.groups.map((n, i) => {
    const withAction = round || i < r.groups.length - 1;
    return [n ? `${n} п.` : '', withAction ? action : ''].filter(Boolean).join(', ');
  }).filter(Boolean);
  const out = [];
  for (const s of steps) {
    if (out.at(-1)?.s === s) out.at(-1).k++; else out.push({ s, k: 1 });
  }
  const text = out.map(({ s, k }) => (k > 1 ? `(${s}) × ${k}` : s)).join('; ');
  return text.endsWith('.') ? text : `${text}.`; // «п.» уже с точкой
}
