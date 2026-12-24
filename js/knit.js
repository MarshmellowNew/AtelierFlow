import { pieceSize, yarnAmount, spread, spreadText } from './yarn.js';
import { $, fmt, projectPanel } from './util.js';

const form = $('#knit');
const FIELDS = ['gaugeSt', 'gaugeRows', 'width', 'height', 'repeat', 'sampleWidth', 'sampleHeight', 'sampleWeight', 'skeinWeight', 'skeinLength', 'stitches', 'change'];
const defaults = Object.fromEntries(FIELDS.map(k => [k, form.elements.namedItem(k).value]));
const num = k => Number(form.elements.namedItem(k).value.trim().replace(',', '.') || NaN);
const values = () => Object.fromEntries(FIELDS.map(k => [k, num(k)]));

// сколько изменений помещается в один ряд
function hint({ stitches, change }, { decrease, round }) {
  if (!(stitches >= 2) || !(change >= 1)) return 'Заполните число петель и сколько нужно изменить.';
  const max = decrease ? Math.floor(stitches / 2) : round ? stitches : stitches + 1;
  return change > max
    ? `За один ряд можно ${decrease ? 'убавить' : 'прибавить'} не больше ${max} п. Распределите на ${Math.ceil(change / max)} ряда или больше.`
    : 'Укажите целые числа петель.';
}

function render() {
  const v = values();
  const size = pieceSize(v);
  $('#size-out').textContent = size
    ? `Набрать ${size.stitches} п. (с 2 кромочными), вязать ${size.rows} р. Ширина без кромочных получится ${fmt(size.realWidth)} см.`
    : 'Заполните плотность (петли и ряды в 10 см), ширину, высоту и раппорт.';
  const y = yarnAmount(v);
  $('#yarn-out').textContent = y
    ? `Нужно около ${Math.ceil(y.grams)} г, это ${Math.ceil(y.metres)} м. Мотков: ${y.skeins}, с запасным ${y.withSpare}.`
    : 'Заполните размеры и вес образца, вес и метраж мотка.';
  const mode = { decrease: form.elements.action.value === 'dec', round: form.elements.round.checked };
  const s = spread({ stitches: v.stitches, change: v.change, ...mode });
  $('#spread-out').textContent = s
    ? `${spreadText(s, mode)} После ряда: ${s.result} п.`
    : hint(v, mode);
}

const data = () => ({ yarn: { ...Object.fromEntries(FIELDS.map(k => [k, form.elements.namedItem(k).value])), action: form.elements.action.value, round: form.elements.round.checked } });
function apply(p) {
  const y = p.yarn ?? {};
  for (const k of FIELDS) form.elements.namedItem(k).value = typeof y[k] === 'string' ? y[k] : defaults[k];
  form.elements.action.value = y.action === 'dec' ? 'dec' : 'inc';
  form.elements.round.checked = !!y.round;
  render();
}

form.addEventListener('input', render);
form.addEventListener('submit', e => e.preventDefault());
export const panel = projectPanel($('#knit-projects'), { kind: 'yarn', type: 'calc', data, apply, reset: () => apply({}) });
render();
