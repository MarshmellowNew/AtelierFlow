// Проекты в IndexedDB; перенос между устройствами — одним JSON-файлом.
const open = () => new Promise((ok, fail) => {
  const r = indexedDB.open('atelier-flow', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('projects', { keyPath: 'id' });
  r.onsuccess = () => ok(r.result);
  r.onerror = () => fail(r.error);
});

async function run(mode, fn) {
  const db = await open();
  return new Promise((ok, fail) => {
    const tx = db.transaction('projects', mode);
    const req = fn(tx.objectStore('projects'));
    tx.oncomplete = () => { db.close(); ok(req?.result); };
    tx.onerror = tx.onabort = () => { db.close(); fail(tx.error); };
  });
}

export const listProjects = async () => (await run('readonly', s => s.getAll())).sort((a, b) => b.updated - a.updated);
export const saveProject = p => run('readwrite', s => s.put(p));
export const deleteProject = id => run('readwrite', s => s.delete(id));
