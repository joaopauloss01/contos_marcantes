import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATE = fileURLToPath(new URL('./sw-template.js', import.meta.url));

/** Gera dist/sw.js com a lista de arquivos publicados e o hash de cada um. */
export function pwaPlugin() {
  let outDir = 'dist';
  return {
    name: 'contos-marcantes-pwa',
    apply: 'build',
    configResolved(config) {
      outDir = join(config.root, config.build.outDir);
    },
    closeBundle() {
      const files = {};
      for (const entry of readdirSync(outDir, { recursive: true, withFileTypes: true })) {
        // .woff só serve a navegadores antigos, que não rodam o jogo
        if (!entry.isFile() || entry.name === 'sw.js' || entry.name.endsWith('.woff')) continue;
        const full = join(entry.parentPath, entry.name);
        const path = `/${relative(outDir, full).split(sep).join('/')}`;
        const hash = createHash('sha256').update(readFileSync(full)).digest('hex').slice(0, 12);
        files[path === '/index.html' ? '/' : path] = hash;
      }
      const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1)));
      const code = readFileSync(TEMPLATE, 'utf8').replace('__FILES__', () => JSON.stringify(sorted));
      writeFileSync(join(outDir, 'sw.js'), code);
    },
  };
}
