import { describe, expect, it } from 'vitest';
// @ts-expect-error plain JavaScript, used by vite.config.ts
import { swSource } from '../scripts/lib/sw.mjs';

const SITE = 'https://home.test/play/';
const abs = (u: string) => new URL(u, `${SITE}sw.js`).href;

/** Just enough of a browser to run the real service worker in. */
class Store {
  map = new Map<string, string>();
  async match(req: string | { url: string }, o: { ignoreSearch?: boolean } = {}) {
    const u = abs(typeof req === 'string' ? req : req.url);
    for (const [k, v] of this.map) if (k === u || (o.ignoreSearch && k.split('?')[0] === u.split('?')[0])) return reply(v);
    return undefined;
  }
  async put(req: string | { url: string }, res: { body: string }) { this.map.set(abs(typeof req === 'string' ? req : req.url), res.body); }
  async delete(req: { url: string }) { return this.map.delete(req.url); }
  async keys() { return [...this.map.keys()].map((url) => ({ url })); }
  async addAll(us: string[]) { for (const u of us) this.map.set(abs(u), `file ${u}`); }
}
const reply = (body: string, ok = true) => ({ ok, body, clone() { return reply(body, ok); } });

function browser() {
  const stores = new Map<string, Store>();
  const caches = {
    open: async (n: string) => { if (!stores.has(n)) stores.set(n, new Store()); return stores.get(n)!; },
    keys: async () => [...stores.keys()],
    delete: async (n: string) => stores.delete(n),
    match: async (r: string) => { for (const s of stores.values()) { const hit = await s.match(r); if (hit) return hit; } return undefined; },
  };
  const net = { on: true, asked: [] as string[] };
  const fetch = async (r: string | { url: string }) => {
    const u = abs(typeof r === 'string' ? r : r.url);
    if (!net.on) throw new Error('offline');
    net.asked.push(u.slice(SITE.length));
    return reply(`net ${u.slice(SITE.length)}`);
  };
  /** Install a build and make it the live one. */
  const install = async (o: { version: string; precache?: string[]; sharedArt?: string[] }) => {
    const on: Record<string, (e: unknown) => void> = {};
    const self = { location: new URL(`${SITE}sw.js`), addEventListener: (n: string, f: (e: unknown) => void) => { on[n] = f; }, skipWaiting: async () => undefined, clients: { claim: async () => undefined } };
    new Function('self', 'caches', 'fetch', swSource({ precache: [], sharedArt: [], ...o }))(self, caches, fetch);
    const wait = async (n: string) => { let p: Promise<unknown> = Promise.resolve(); on[n]({ waitUntil: (x: Promise<unknown>) => { p = x; } }); await p; };
    await wait('install');
    await settle();
    await wait('activate');
    return async (path: string) => {
      let p: Promise<{ body: string }> | undefined;
      on.fetch({ request: { url: abs(path), method: 'GET', mode: 'cors' }, respondWith: (x: Promise<{ body: string }>) => { p = x; } });
      const r = await p;
      await settle();
      return r?.body;
    };
  };
  return { install, net, stores };
}
const settle = () => new Promise((r) => setTimeout(r, 5));

describe('saved art', () => {
  it('is fetched once, and then works with no network', async () => {
    const b = browser(), get = await b.install({ version: 'a' });
    expect(await get('models/dragon/keep.glb?v=11')).toBe('net models/dragon/keep.glb?v=11');
    b.net.on = false;
    expect(await get('models/dragon/keep.glb?v=11')).toBe('net models/dragon/keep.glb?v=11');
  });

  it('stays through an update, which fetches only what changed and drops the old copy', async () => {
    const b = browser(), old = await b.install({ version: 'a', precache: ['app-a.js'] });
    await old('models/hub/tree.glb?v=11');
    await old('models/hub/shop.glb?v=22');
    await old('assets/sprites/dragon/heroes@2x.webp?v=33');
    const now = await b.install({ version: 'b', precache: ['app-b.js'] });
    expect([...b.stores.keys()].sort()).toEqual(['bricktown-art-v1', 'bricktown-b']);
    b.net.asked.length = 0;
    await now('models/hub/tree.glb?v=11');
    await now('models/hub/shop.glb?v=99');
    await now('assets/sprites/dragon/heroes@2x.webp?v=33');
    expect(b.net.asked).toEqual(['models/hub/shop.glb?v=99']);
    const kept = [...b.stores.get('bricktown-art-v1')!.map.keys()].map((k) => k.slice(SITE.length)).sort();
    expect(kept).toEqual(['assets/sprites/dragon/heroes@2x.webp?v=33', 'models/hub/shop.glb?v=99', 'models/hub/tree.glb?v=11']);
  });

  it('shows the older copy if the new one cannot be fetched', async () => {
    const b = browser(), get = await b.install({ version: 'a' });
    await get('models/hub/shop.glb?v=22');
    b.net.on = false;
    expect(await get('models/hub/shop.glb?v=99')).toBe('net models/hub/shop.glb?v=22');
    await expect(get('models/hub/never.glb?v=1')).rejects.toThrow('offline');
  });

  it('brings the shared toys at the start, and does not fetch them again', async () => {
    const b = browser();
    await b.install({ version: 'a', sharedArt: ['models/shared/coin.glb?v=1'] });
    expect(b.net.asked).toEqual(['models/shared/coin.glb?v=1']);
    await b.install({ version: 'b', sharedArt: ['models/shared/coin.glb?v=1', 'models/shared/star.glb?v=2'] });
    expect(b.net.asked).toEqual(['models/shared/coin.glb?v=1', 'models/shared/star.glb?v=2']);
  });

  it('keeps the lists with the build, and leaves the family server alone', async () => {
    const b = browser(), get = await b.install({ version: 'a', precache: ['models/hub/models.json'] });
    expect(await get('models/hub/models.json')).toBe('file models/hub/models.json');
    expect(await get('api/hh/save')).toBeUndefined();
  });
});
