// Copia os arquivos do jogo para www/, a pasta que o Capacitor empacota no app Android.
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'www');
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
for (const item of ['index.html', 'css', 'js', 'vendor', 'fonts', 'assets']) {
  cpSync(join(root, item), join(out, item), { recursive: true });
}
console.log('Jogo copiado para www/');
