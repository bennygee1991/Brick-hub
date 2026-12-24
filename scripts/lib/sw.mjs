/**
 * The service worker (dist/sw.js), which lets the app work with no internet.
 *
 * Two stores:
 * - `bricktown-<build>`: the pages, code, small lists. Replaced by every update.
 * - `bricktown-art-v1`: models, sprites and recorded French. Kept through updates. The game asks for each file
 *   as file.glb?v=<hash>, so only files that really changed are fetched again, and saving the
 *   new copy throws the old one away.
 */
export const ART_CACHE = 'bricktown-art-v1';

export function swSource({ version, precache, sharedArt }) {
  return `// Generated at build time (scripts/lib/sw.mjs). Do not edit.
const CACHE = 'bricktown-${version}';
const ART = '${ART_CACHE}';
const PRECACHE = ${JSON.stringify(precache)};
const SHARED_ART = ${JSON.stringify(sharedArt)};
const isArt = (url) => /\\/(models|assets\\/(sprites|audio))\\/.+\\.(glb|webp|mp3)$/.test(url.pathname);

/** Save a piece of art, and throw away older copies of the same file. */
async function saveArt(url, res) {
  const art = await caches.open(ART);
  await art.put(url, res);
  const now = new URL(url, self.location.href);
  for (const k of await art.keys()) {
    const u = new URL(k.url);
    if (u.pathname === now.pathname && u.search !== now.search) await art.delete(k);
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
  // The shared toys come along in their own time: a slow one never holds up the app
  (async () => {
    const art = await caches.open(ART);
    for (const u of SHARED_ART) {
      const url = new URL(u, self.location.href).href;
      if (await art.match(url)) continue;
      const res = await fetch(url).catch(() => null);
      if (res && res.ok) await saveArt(url, res);
    }
  })().catch(() => {});
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== ART).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function artFor(req) {
  const art = await caches.open(ART);
  const hit = await art.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) { const copy = res.clone(); saveArt(req.url, copy).catch(() => {}); }
    return res;
  } catch (e) {
    // No network: last time's picture is better than none
    const old = await art.match(req, { ignoreSearch: true });
    if (old) return old;
    throw e;
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // The family server's API is never cached: the app keeps its own copy of what it needs.
  if (url.pathname.includes('/api/')) return;
  if (req.mode === 'navigate') {
    // Network first for each page, so a new build shows up; cached copy when offline.
    const page = url.origin + url.pathname.replace(/index\\.html$/, '');
    event.respondWith(
      fetch(req)
        .then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(page, copy)); } return res; })
        .catch(() => caches.match(page).then((hit) => hit || caches.match('./')))
    );
    return;
  }
  if (isArt(url)) { event.respondWith(artFor(req)); return; }
  // Cache first for hashed assets.
  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }))
  );
});
`;
}
