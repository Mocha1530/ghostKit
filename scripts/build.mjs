// Bundles src/ into dist/ghostkit.user.js (minified) and dist/ghostkit.readable.user.js.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const meta = fs.readFileSync(path.join(root, 'meta/ghostkit.meta.js'), 'utf8').replaceAll('%version%', pkg.version).trimEnd();
const notice = fs.readFileSync(path.join(root, 'meta/banner.txt'), 'utf8').trimEnd();
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });

const common = {
  entryPoints: [path.join(root, 'src/index.js')],
  bundle: true,
  format: 'iife',
  target: 'es2020',
  charset: 'utf8',
  legalComments: 'none',
  logLevel: 'info',
  write: false,
};

for (const [name, minify] of [['ghostkit.user.js', true], ['ghostkit.readable.user.js', false]]) {
  const r = await build({ ...common, minify });
  const head = minify
    ? `${meta}\n\n// ghostKit ${pkg.version} - compiled and minified. Readable source: https://github.com/Mocha1530/ghostKit\n// Licensed under GPL-3.0-or-later, see https://www.gnu.org/licenses/gpl-3.0.html\n`
    : `${meta}\n\n${notice}\n\n`;
  fs.mkdirSync(dist, { recursive: true });
  const code = r.outputFiles[0].text.replace(/^\(\(\) ?=> ?\{/, (m) => `${m}\n"use strict";`);
  if (!code.includes('"use strict"')) throw new Error('could not add use strict');
  fs.writeFileSync(path.join(dist, name), head + code);
}
console.log(`built ghostKit ${pkg.version}`);
