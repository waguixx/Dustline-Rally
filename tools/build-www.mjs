// Copia os arquivos do jogo para www/, a pasta que o Capacitor empacota no app Android.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
const uiPath = join(root, 'js', '70_ui.js');
if (existsSync(uiPath) && /\bTEST_ALL_CARS\s*=\s*true\b/.test(readFileSync(uiPath, 'utf8'))) {
  console.warn('\n================================================================');
  console.warn('WARNING: TEST_ALL_CARS is set to true in js/70_ui.js!');
  console.warn('Set TEST_ALL_CARS = false before building a release package.');
  console.warn('================================================================\n');
}
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const filter = (src) => !basename(src).startsWith('.');
for (const item of ['index.html', 'css', 'js', 'vendor', 'fonts', 'assets']) {
  const src = join(root, item);
  if (!existsSync(src)) { console.warn(`Skipping missing path: ${item}`); continue; }
  cpSync(src, join(out, item), { recursive: true, filter });
}
console.log('Jogo copiado para www/');
