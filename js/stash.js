// Мои запасы: пряжа и ткань, что лежит дома. Хранятся вместе с проектами и переносятся тем же файлом.
import { listProjects, saveProject, deleteProject } from './store.js';
import { yarnStock, fabricStock, metresOf } from './stashlogic.js';
import { setIcon } from './icons.js';
import { $, changed } from './util.js';

const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const KINDS = {
  yarn: { fields: [['per100', 'Метров в 100 г'], ['grams', 'Есть, г']], about: p => { const y = yarnStock(p); return y.per100 && y.grams ? `≈ ${metresOf(y)} м` : 'укажите метраж и вес'; } },
  fabric: { fields: [['width', 'Ширина, см'], ['length', 'Длина отреза, см']], about: p => { const f = fabricStock(p); return f.width && f.length ? `${f.width} × ${f.length} см` : 'укажите ширину и длину'; } },
};

export const stock = { yarn: [], fabric: [] };

function row(item) {
  const spec = KINDS[item.kind], about = el('small', { textContent: spec.about(item) });
  const save = async () => { item.updated = Date.now(); await saveProject(item); about.textContent = spec.about(item); changed(); };
  const name = el('input', { value: item.name, maxLength: 60, className: 'title', ariaLabel: 'Название' });
  name.addEventListener('change', () => { item.name = name.value.trim() || 'Без названия'; save(); });
  const fields = spec.fields.map(([key, label]) => {
    const input = el('input', { inputMode: 'decimal', autocomplete: 'off', value: item.params[key] ?? '' });
    input.addEventListener('change', () => { item.params[key] = input.value.trim(); save(); });
    return el('label', { className: 'stack' }, el('span', { textContent: label }), input);
  });
  const remove = setIcon(el('button', { type: 'button' }), 'trash', 'Удалить из запасов');
  remove.addEventListener('click', async () => { if (!confirm(`Убрать «${item.name}» из запасов?`)) return; await deleteProject(item.id); await load(); changed(); });
  return el('div', { className: 'panel stock' }, el('div', { className: 'row' }, name, remove), el('div', { className: 'fields two' }, ...fields), about);
}

async function load() {
  try {
    const all = (await listProjects()).filter(p => p.type === 'stash' && p.params);
    for (const kind of ['yarn', 'fabric']) stock[kind] = all.filter(p => p.kind === kind);
  } catch { return; }
  document.dispatchEvent(new Event('stash-loaded'));
}
let known = '';
const ids = () => [...stock.yarn, ...stock.fabric].map(p => p.id).sort().join();
function draw() {
  known = ids();
  for (const kind of ['yarn', 'fabric']) $(`#stash-${kind}`).replaceChildren(...(stock[kind].length ? stock[kind].map(row)
    : [el('p', { className: 'note', textContent: 'Пока пусто.' })]));
}
for (const kind of ['yarn', 'fabric']) $(`#stash-add-${kind}`).addEventListener('click', async () => {
  const name = kind === 'yarn' ? `Пряжа ${stock.yarn.length + 1}` : `Ткань ${stock.fabric.length + 1}`;
  await saveProject({ id: crypto.randomUUID(), kind, type: 'stash', name, params: {}, updated: Date.now() });
  await load(); draw();
});

// список перерисовывается при открытии экрана, а не во время ввода
addEventListener('hashchange', () => { if (location.hash === '#/stash') load().then(draw); });
document.addEventListener('projects-changed', async () => {
  await load();
  // перерисовываем, только если поменялся состав: иначе пропал бы набираемый текст
  if (ids() !== known) draw();
});
load().then(draw);
