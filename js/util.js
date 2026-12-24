import { listProjects, saveProject, deleteProject } from './store.js';

export const $ = s => document.querySelector(s);
export const fmt = v => String(Math.round(v * 10) / 10).replace('.', ',');
export const changed = () => document.dispatchEvent(new Event('projects-changed'));
export const kindOf = p => (p.kind === 'yarn' ? 'yarn' : 'fabric');
export const typeOf = p => p.type ?? (kindOf(p) === 'yarn' ? 'calc' : 'skirt');

export function download(data, name, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data], { type })), download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}

export const panels = [];

// Панель «Сохранить / выбрать / удалить», общая для ткани и пряжи.
export function projectPanel(root, { kind, type, data, apply, reset, title }) {
  const q = s => root.querySelector(s);
  const name = q('.p-name'), list = q('.p-list'), status = q('.p-status');
  let currentId = null;
  const say = t => { status.textContent = t; };
  const guard = fn => async (...a) => { try { await fn(...a); } catch (e) { say(`Ошибка: ${e?.message ?? e}`); } };

  const refresh = guard(async () => {
    const own = (await listProjects()).filter(p => kindOf(p) === kind && typeOf(p) === type);
    list.replaceChildren(new Option(own.length ? 'Сохранённые проекты…' : 'Пока нет сохранённых', ''), ...own.map(p => new Option(p.name, p.id)));
    list.value = own.some(p => p.id === currentId) ? currentId : '';
  });
  const open = p => { currentId = p.id; name.value = p.name; apply(p); list.value = p.id; say(''); };

  q('.p-save').addEventListener('click', guard(async () => {
    currentId ??= crypto.randomUUID();
    if (!name.value.trim() && title) name.value = title().slice(0, 60);
    await saveProject({ id: currentId, kind, type, name: name.value.trim() || 'Без названия', updated: Date.now(), ...data() });
    changed(); say('Сохранено на этом устройстве.');
  }));
  q('.p-new').addEventListener('click', () => { currentId = null; name.value = ''; list.value = ''; reset(); say(''); });
  list.addEventListener('change', guard(async () => {
    const p = (await listProjects()).find(x => x.id === list.value);
    if (p) open(p);
  }));
  q('.p-delete').addEventListener('click', guard(async () => {
    if (!currentId || !confirm(`Удалить проект «${name.value}»?`)) return;
    await deleteProject(currentId); currentId = null; changed(); say('Проект удалён.');
  }));
  document.addEventListener('projects-changed', refresh);
  refresh();
  // черновик: то, что на экране, переживает перезагрузку приложения
  panels.push({
    key: `draft:${kind}:${type}`,
    save: () => ({ id: currentId, name: name.value, data: data() }),
    load: d => { currentId = d.id; name.value = d.name; apply({ ...d.data, id: d.id, name: d.name }); },
  });
  // начать новый проект, не трогая сохранённый
  const fresh = () => { currentId = null; name.value = ''; list.value = ''; say(''); };
  // дописать изменения в уже сохранённый проект без кнопки
  let queue = Promise.resolve();
  const touch = () => {
    if (!currentId) return;
    const record = { id: currentId, kind, type, name: name.value.trim() || 'Без названия', updated: Date.now(), ...data() };
    queue = queue.then(guard(async () => { await saveProject(record); changed(); say('Сохранено.'); }));
  };
  return { open, fresh, touch, title: () => name.value.trim() };
}
