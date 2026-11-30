import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { brotliCompressSync } from 'node:zlib';

const root = resolve(process.argv[2] ?? 'melksanj');
const kib = 1024;
const read = path => readFileSync(resolve(root, path));
const packedSize = path => brotliCompressSync(read(path)).length;
const imports = /^(?:import|export)\s+[^"'\n]+?\s+from\s+['"](\.[^'"]+\.mjs)['"]/gm;

function moduleGraph(entry, seen = new Set()) {
  if (seen.has(entry)) return seen;
  seen.add(entry);
  for (const [, dependency] of readFileSync(entry, 'utf8').matchAll(imports)) {
    moduleGraph(resolve(dirname(entry), dependency), seen);
  }
  return seen;
}

function budget(name, bytes, limit) {
  console.log(`${name}: ${(bytes / kib).toFixed(1)} / ${limit} KiB`);
  if (bytes > limit * kib) process.exitCode = 1;
}

function page(path, entry, stylesheet, hero, limits) {
  const js = [...moduleGraph(resolve(root, entry))].reduce((sum, file) => sum + packedSize(file), 0);
  const css = packedSize(stylesheet);
  const fonts = [...new Set([...read(stylesheet).toString().matchAll(/url\(['"]?([^'")]+\.(?:woff2|ttf))['"]?\)/gi)]
    .map(([, font]) => resolve(root, dirname(stylesheet), decodeURIComponent(font))))];
  const fontSize = fonts.reduce((sum, file) => sum + readFileSync(file).length, 0);
  const image = hero ? read(hero).length : 0;
  const total = packedSize(path) + packedSize('mark.svg') + js + css + fontSize + image;
  budget(`${path} JS`, js, limits.js);
  budget(`${path} CSS`, css, limits.css);
  budget(`${path} startup assets`, total, limits.total);
  if (hero) budget(basename(hero), image, limits.hero);
}

page('index.html', 'app.mjs', 'styles.css', 'house.webp', { js: 36, css: 9, total: 390, hero: 60 });
page('admin/index.html', 'admin/admin.mjs', 'admin/admin.css', '', { js: 16, css: 3, total: 290 });
budget('house-560.webp', read('house-560.webp').length, 22);
budget('house-800.webp', read('house-800.webp').length, 35);
