// Черновики разделов: сохраняются, когда приложение сворачивают, и возвращаются при запуске.
import { panels } from './util.js';

const touched = new Set();
// черновиком считается только то, что пользователь открывал или менял
const views = { skirt: 'fabric', model: 'model', cut: 'cut', calc: 'yarn', chart: 'chart', knitmodel: 'knit', build: 'build', crochet: 'crochet' };
const visit = () => { const view = location.hash.replace('#/', ''); for (const [type, v] of Object.entries(views)) if (v === view) touched.add(type); };

export function saveDrafts() {
  visit();
  for (const p of panels) {
    if (!touched.has(p.key.split(':')[2])) continue;
    try { localStorage.setItem(p.key, JSON.stringify(p.save())); } catch { /* черновик не поместился */ }
  }
}
export function restoreDrafts() {
  for (const p of panels) {
    try {
      const d = JSON.parse(localStorage.getItem(p.key) || 'null');
      if (d?.data) { p.load(d); touched.add(p.key.split(':')[2]); }
    } catch { /* испорченный черновик пропускаем */ }
  }
}
addEventListener('hashchange', saveDrafts);
addEventListener('pagehide', saveDrafts);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveDrafts(); });
