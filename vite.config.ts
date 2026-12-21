import { defineConfig, type Plugin } from 'vite';
// @ts-expect-error plain JavaScript
import { artFiles } from './scripts/lib/artList.mjs';
// @ts-expect-error plain JavaScript
import { swSource } from './scripts/lib/sw.mjs';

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
      // The lists of art are small and change with every build. The art itself is kept apart
      // (see scripts/lib/sw.mjs): only what every screen shares is fetched straight away.
      const art = artFiles('public') as { area: string; list: string; file: string; hash: string }[];
      const source = swSource({
        version: Date.now().toString(36),
        precache: [...new Set(['./', 'homework/', 'bricktown/', 'bible/', ...files, ...art.map((x) => x.list)])],
        sharedArt: art.filter((x) => x.area === 'shared').map((x) => `${x.file}?v=${x.hash}`),
      });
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
