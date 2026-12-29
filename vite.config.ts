import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/** Tworzy sw.js z listą zbudowanych plików, żeby gra działała bez internetu. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const files = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
      files.push(...Object.keys(bundle).filter((name) => name.startsWith('assets/')));
      const page = bundle['index.html'];
      const html = page?.type === 'asset' ? String(page.source) : '';
      const version = createHash('sha256').update(files.join() + html).digest('hex').slice(0, 8);
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: `const CACHE = 'neon-hockey-${version}';
const FILES = ${JSON.stringify(files)};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((key) => key.startsWith('neon-hockey-') && key !== CACHE).map((key) => caches.delete(key)),
      ))
      .then(() => self.clients.claim()),
  );
});

// Strona: najpierw sieć, żeby nowa wersja była widoczna od razu. Reszta: najpierw pamięć podręczna.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  event.respondWith(
    request.mode === 'navigate'
      ? fetch(request).catch(() => caches.match('./'))
      // ignoreVary: serwer może dodać Vary: Origin, a pliki są te same dla każdego.
      : caches.match(request, { ignoreVary: true }).then((cached) => cached ?? fetch(request)),
  );
});
`,
      });
    },
  };
}

export default defineConfig({
  // Ścieżki względne: GitHub Pages serwuje grę z podkatalogu /nazwa-repo/.
  base: './',
  plugins: [offline()],
  build: { chunkSizeWarningLimit: 900 },
  test: {
    include: ['tests/unit/**/*.test.ts'],
  },
});
