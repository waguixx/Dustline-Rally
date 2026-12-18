// Copia os arquivos do jogo para www/, a pasta que o Capacitor empacota no app Android.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const uiPath = join(root, 'js', '70_ui.js');
if (existsSync(uiPath) && /\bTEST_ALL_CARS\s*=\s*true\b/.test(readFileSync(uiPath, 'utf8'))) {
  console.error('\n================================================================');
  console.error('ERROR: TEST_ALL_CARS is set to true in js/70_ui.js!');
  console.error('Set TEST_ALL_CARS = false before building a production package.');
  console.error('================================================================\n');
  process.exit(1);
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const EXCLUDE = new Set(['99_gallery.js', '95_cover.js', 'cover.jpg', 'promo']); // assets/promo: art for the store and social posts, not used by the game
const filter = (src) => { const b = basename(src); return !b.startsWith('.') && !b.endsWith('.md') && !EXCLUDE.has(b); };
for (const item of ['index.html', 'css', 'js', 'fonts', 'assets']) {
  const src = join(root, item);
  if (!existsSync(src)) { console.warn(`Skipping missing path: ${item}`); continue; }
  cpSync(src, join(out, item), { recursive: true, filter });
}
const outHtml = join(out, 'index.html');
if (existsSync(outHtml)) {
  const html = readFileSync(outHtml, 'utf8').replace(/\s*<script src="js\/(95_cover|99_gallery)\.js"><\/script>/g, '');
  if (!html.includes('js/67_ads.js')) {
    console.error('ERROR: js/67_ads.js is missing from index.html!');
    process.exit(1);
  }
  writeFileSync(outHtml, html, 'utf8');
}
console.log('Jogo copiado para www/ (build limpo de produção)');
