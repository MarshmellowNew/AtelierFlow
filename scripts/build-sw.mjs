// Переписывает в sw.js список файлов для офлайна и номер кэша по содержимому файлов.
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const walk = dir => readdirSync(join(root, dir)).flatMap(name => {
  const path = dir ? `${dir}/${name}` : name;
  return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
});
const files = ['index.html', 'style.css', 'manifest.webmanifest', ...walk('js'), ...walk('icons'),
  'vendor/pdf-lib.min.js', 'vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'];
const hash = createHash('sha256');
for (const f of files) hash.update(f).update(readFileSync(join(root, f)));

const sw = join(root, 'sw.js');
const text = readFileSync(sw, 'utf8')
  .replace(/const CACHE = '[^']*';/, `const CACHE = 'atelier-flow-${hash.digest('hex').slice(0, 10)}';`)
  .replace(/const FILES = \[[\s\S]*?\];/, `const FILES = ${JSON.stringify(['./', ...files]).replaceAll('"', "'").replaceAll(',', ', ')};`);
writeFileSync(sw, text);
console.log(`sw.js: ${files.length} файлов`);
