/*
 * Service worker do Contos Marcantes: faz o jogo abrir e funcionar sem internet.
 *
 * NÃO edite dist/sw.js. O build (scripts/pwa-plugin.mjs) preenche FILES com
 * { caminho: hash do conteúdo } de tudo que foi publicado. Quando um arquivo muda,
 * inclusive um MP3 regravado com o mesmo nome, o hash muda e só ele é baixado de novo.
 */
const FILES = __FILES__;
const CACHE = 'contos-marcantes';

const keyFor = (path) => `${self.location.origin}${path}?rev=${FILES[path]}`;
const isVoice = (path) => path.endsWith('.mp3');

async function download(path) {
  const res = await fetch(path, { cache: 'no-cache' });
  // O servidor devolve o index.html (200) para caminhos que não existem.
  const isHtml = (res.headers.get('content-type') || '').includes('text/html');
  if (!res.ok || (isHtml && path !== '/')) throw new Error(`Falha ao baixar ${path}`);
  return res;
}

async function store(cache, path) {
  const key = keyFor(path);
  if (await cache.match(key)) return;
  await cache.put(key, await download(path));
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const paths = Object.keys(FILES);
      await Promise.all(paths.filter((p) => !isVoice(p)).map((p) => store(cache, p)));
      // Uma voz que falhe não impede a instalação: ela é baixada quando for tocada.
      await Promise.allSettled(paths.filter(isVoice).map((p) => store(cache, p)));
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      const valid = new Set(Object.keys(FILES).map(keyFor));
      for (const req of await cache.keys()) {
        if (!valid.has(req.url)) await cache.delete(req);
      }
      // Caches legados pertencentes ao próprio jogo (ex.: contos-marcantes-v1)
      const LEGACY_CACHE_PREFIX = 'contos-marcantes-';
      for (const name of await caches.keys()) {
        if (name !== CACHE && name.startsWith(LEGACY_CACHE_PREFIX)) {
          await caches.delete(name);
        }
      }
      await self.clients.claim();
    })()
  );
});

/** O Safari só toca áudio se a resposta a um pedido com Range for 206. */
async function sliceForRange(res, range) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!match || (!match[1] && !match[2])) return res;
  const body = await res.arrayBuffer();
  const size = body.byteLength;
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(body.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('content-type') || 'audio/mpeg',
      'Content-Length': String(end - start + 1),
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Accept-Ranges': 'bytes',
    },
  });
}

async function respond(request, path) {
  const cache = await caches.open(CACHE);
  const key = keyFor(path);
  let res = await cache.match(key);
  if (!res) {
    try {
      res = await download(path);
    } catch {
      return fetch(request);
    }
    await cache.put(key, res.clone()).catch(() => {});
  }
  const range = request.headers.get('range');
  return range ? sliceForRange(res, range) : res;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  const path = request.mode === 'navigate' ? '/' : url.pathname;
  if (Object.hasOwn(FILES, path)) event.respondWith(respond(request, path));
});
