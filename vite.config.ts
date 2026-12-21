import { existsSync, readdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/**
 * Writes dist/sw.js after the build, with every built file in its precache
 * list, so the whole town and its games work offline once loaded.
 */
function serviceWorker(): Plugin {
  return {
    name: 'brick-town-sw',
    apply: 'build',
    generateBundle(_options, bundle) {
      // Pages are cached by their folder address (./, ./homework/, ./bricktown/, ./bible/).
      const files = Object.keys(bundle).filter((f) => !f.endsWith('.map'))
        .map((f) => (f.endsWith('index.html') ? f.slice(0, -'index.html'.length) || './' : f));
      // The shared sprites (coins, stars, the loading toy box) are wanted everywhere, so they are
      // fetched at the start too. Each game's own are kept the first time they are used.
      const art = 'assets/sprites/shared';
      if (existsSync(`public/${art}`)) files.push(...readdirSync(`public/${art}`).map((f) => `${art}/${f}`));
      const version = Date.now().toString(36);
      const source = `// Generated at build time. Do not edit.
const CACHE = 'bricktown-${version}';
const PRECACHE = ${JSON.stringify([...new Set(['./', 'homework/', 'bricktown/', 'bible/', ...files])])};

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // The family server's API is never cached: the app keeps its own copy of what it needs.
  if (url.pathname.includes('/api/')) return;
  if (req.mode === 'navigate') {
    // Network first for each page, so a new build shows up; cached copy when offline.
    const page = url.origin + url.pathname.replace(/index\.html$/, '');
    event.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(page, copy)); } return res; })
        .catch(() => caches.match(page).then((hit) => hit || caches.match('./')))
    );
    return;
  }
  // Cache first for hashed assets.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
`;
      this.emitFile({ type: 'asset', fileName: 'sw.js', source });
    },
  };
}

export default defineConfig({
  // Relative base so the same build works on GitHub Pages or the home server.
  base: './',
  plugins: [serviceWorker()],
  // While developing, the family server's API comes from a home server run
  // alongside (node server/server.ts with PORT=8787), if one is running.
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } },
  build: {
    target: 'es2022',
    // The family launcher, Homework Hub, Brick Town and Bible Quest, plus a grown-ups'
    // test view of the Clickety Junction railway (not linked from any child screen).
    rollupOptions: {
      input: {
        launcher: 'index.html',
        homework: 'homework/index.html',
        bricktown: 'bricktown/index.html',
        bible: 'bible/index.html',
        railway: 'railway/index.html',
      },
    },
    chunkSizeWarningLimit: 900,
  },
  test: {
    environment: 'jsdom',
  },
} as any);
