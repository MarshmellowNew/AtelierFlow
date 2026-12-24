// Пока вяжут, экран не гаснет; счётчик рядов можно развернуть на весь экран.
import { $ } from './util.js';

const WORKING = ['#/knit', '#/chart', '#/crochet'];
let lock = null;
async function wake() {
  const need = WORKING.includes(location.hash) && document.visibilityState === 'visible';
  try {
    if (need && !lock && navigator.wakeLock) {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } else if (!need && lock) await lock.release();
  } catch { lock = null; /* браузер отказал, например при низком заряде */ }
}
addEventListener('hashchange', wake);
document.addEventListener('visibilitychange', wake);
document.addEventListener('pointerdown', wake);

const big = $('#big');
let mode = null;
const MODES = {
  knit: { plus: '#km-plus', minus: '#km-minus', read: () => [$('#km-row').textContent, $('#km-total').textContent, $('#km-step-title').textContent] },
  chart: { plus: '#row-up', minus: '#row-down', read: () => {
    const [, row = '', total = '', text = ''] = $('#row-now').textContent.match(/^Ряд (\d+) из (\d+)[^:]*: (.*)$/) ?? [];
    return [row, `из ${total} рядов`, text];
  } },
};
function show() {
  const [row, total, text] = MODES[mode].read();
  $('#big-row').textContent = row; $('#big-total').textContent = total; $('#big-text').textContent = text;
}
const open = m => { mode = m; big.hidden = false; show(); };
const close = () => { big.hidden = true; };
$('#km-big').addEventListener('click', () => open('knit'));
$('#row-big').addEventListener('click', () => open('chart'));
$('#big-close').addEventListener('click', close);
$('#big-plus').addEventListener('click', () => { $(MODES[mode].plus).click(); show(); });
$('#big-minus').addEventListener('click', () => { $(MODES[mode].minus).click(); show(); });
addEventListener('hashchange', close);
