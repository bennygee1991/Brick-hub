// @vitest-environment node
import { TRUSTED_SITES } from '../src/discovery/types';
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CSP, cspFor, startServer } from '../server/server';

let base = '';
let close: () => Promise<void>;
const dir = mkdtempSync(join(tmpdir(), 'learnplay-'));

beforeAll(async () => {
  const stat = join(dir, 'dist');
  mkdirSync(join(stat, 'homework'), { recursive: true });
  writeFileSync(join(stat, 'index.html'), '<!doctype html><title>Launcher</title>');
  writeFileSync(join(stat, 'homework', 'index.html'), '<!doctype html><title>Homework</title>');
  writeFileSync(join(stat, 'sw.js'), '// sw');
  mkdirSync(join(stat, 'models', 'hub'), { recursive: true });
  writeFileSync(join(stat, 'models', 'hub', 'cottage.glb'), Buffer.alloc(8000, 7));
  const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: stat, quiet: true });
  base = `http://127.0.0.1:${await s.ready}/`;
  close = s.close;
});
afterAll(() => close());

const post = (path: string, body: unknown) => fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }).then(async (r) => ({ status: r.status, body: await r.json() as any }));
const get = (path: string) => fetch(base + path).then(async (r) => ({ status: r.status, body: await r.json() as any }));

const family = (updatedAt: string, name = 'Ezra') => ({
  updatedAt, pin: null,
  children: [{ key: 'ezra', displayName: name, yearGroup: 'R', animal: 'robot', colour: '#3BA7E8', pid: 'child-abc123', track: 'rocket' }],
  settings: { ezra: { ticketMinutes: 30 } },
});
const ticket = (id: string, used: number, upd: string) => ({ id, child: 'ezra', minutes: 30, reason: 'homework', earnedAt: '2026-12-08T10:00:00.000Z', usedSeconds: used, startedAt: null, endedAt: null, updatedAt: upd });

describe('Family server', () => {
  it('serves the pages with a strict Content Security Policy', async () => {
    const r = await fetch(base + 'homework/');
    expect(r.status).toBe(200);
    expect(await r.text()).toContain('Homework');
    const csp = r.headers.get('content-security-policy')!;
    const host = new URL(base).host;
    expect(csp).toBe(cspFor(host));
    // Only this server, by page or by WebSocket
    expect(csp).toContain(`connect-src 'self' ws://${host} wss://${host} blob:;`);
    // Blender models carry their pictures inside: three.js reads them back from the page's own memory
    expect(CSP).toContain("connect-src 'self' blob:;");
    expect(cspFor('evil host')).toBe(CSP);
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/https?:/);
    expect((await fetch(base + 'sw.js')).headers.get('cache-control')).toBe('no-cache');
    expect((await fetch(base + '..%2f..%2fetc/passwd')).status).not.toBe(200);
    expect((await fetch(base + 'nothing-here.js')).status).toBe(404);
  });

  it('zips models and sends them again only when they change', async () => {
    const r = await fetch(base + 'models/hub/cottage.glb', { headers: { 'accept-encoding': 'gzip' } });
    expect(r.status).toBe(200);
    expect(r.headers.get('content-encoding')).toBe('gzip');
    expect(r.headers.get('content-type')).toBe('model/gltf-binary');
    expect((await r.arrayBuffer()).byteLength).toBe(8000);
    const tag = r.headers.get('etag')!;
    expect(tag).toMatch(/^"[\w-]+"$/);
    const again = await fetch(base + 'models/hub/cottage.glb', { headers: { 'if-none-match': tag } });
    expect(again.status).toBe(304);
    // Small files are not worth zipping
    expect((await fetch(base + 'sw.js', { headers: { 'accept-encoding': 'gzip' } })).headers.get('content-encoding')).toBeNull();
  });

  it('joins family settings, tickets and progress from two tablets', async () => {
    const a = await post('api/hh/sync', { family: family('2026-12-08T10:00:00.000Z'), tickets: [ticket('t1', 60, '2026-12-08T10:00:00.000Z')], progress: { ezra: { updatedAt: '2026-12-08T10:00:00.000Z', days: { '2026-12-08': { correct: 15, ticket: true } }, skills: {} } } });
    expect(a.status).toBe(200);
    // The second tablet has an older family copy, a bit more ticket time used and an older progress copy
    const b = await post('api/hh/sync', { family: family('2000-01-01T00:00:00.000Z', 'Old name'), tickets: [ticket('t1', 120, '2026-12-08T10:05:00.000Z')], progress: { ezra: { updatedAt: '2026-12-08T09:00:00.000Z', days: { '2026-12-08': { correct: 4 } }, skills: {} } } });
    expect(b.body.family.children[0].displayName).toBe('Ezra');
    expect(b.body.tickets).toHaveLength(1);
    expect(b.body.tickets[0].usedSeconds).toBe(120);
    expect(b.body.progress.ezra.days['2026-12-08']).toEqual({ correct: 15, ticket: true });
  });

  it('answers the ticket API from FAMILY_LINK.md', async () => {
    const kids = await get('api/hh/family/children');
    expect(kids.body).toEqual([{ key: 'ezra', displayName: 'Ezra', avatar: { animal: 'robot', colour: '#3BA7E8' }, yearGroup: 'R', pid: 'child-abc123' }]);
    const act = await get('api/bt/tickets/active?child=ezra');
    expect(act.body.id).toBe('t1');
    expect(act.body.secondsLeft).toBe(30 * 60 - 120);
    const started = await post('api/hh/tickets/t1/start', {});
    expect(started.body.startedAt).toBeTruthy();
    const g = await post('api/hh/tickets/grant', { child: 'ezra', minutes: 15 });
    expect(g.body.minutes).toBe(15);
    await post('api/hh/tickets/t1/end', { reason: 'left' });
    expect((await get('api/hh/tickets/active?child=ezra')).body.minutes).toBe(15);
    expect((await post('api/hh/tickets/grant', { child: 'nobody', minutes: 15 })).status).toBe(400);
  });

  it('keeps Brick Town players and remembers deletions', async () => {
    await post('api/bt/sync', { players: [{ id: 'p1', name: 'Ezra', updatedAt: '2026-12-08T10:00:00.000Z', scores: [{ board: 'b', value: 3, date: '1' }], log: [] }] });
    const r = await post('api/bt/sync', { players: [{ id: 'p1', name: 'Ezra', updatedAt: '2026-12-08T09:00:00.000Z', scores: [{ board: 'b', value: 2, date: '2' }], log: [] }, { id: 'p2', name: 'Cousin', updatedAt: '2026-12-08T09:00:00.000Z', scores: [], log: [] }] });
    expect(r.body.players.map((p: any) => p.id).sort()).toEqual(['p1', 'p2']);
    expect(r.body.players.find((p: any) => p.id === 'p1').scores).toHaveLength(2);
    const d = await post('api/bt/sync', { deleted: ['p2'] });
    expect(d.body.players.map((p: any) => p.id)).toEqual(['p1']);
    const again = await post('api/bt/sync', { players: [{ id: 'p2', name: 'Cousin', updatedAt: '2026-12-09T09:00:00.000Z', scores: [], log: [] }] });
    expect(again.body.players.map((p: any) => p.id)).toEqual(['p1']);
  });

  it('rejects bad requests without falling over', async () => {
    const r = await fetch(base + 'api/hh/sync', { method: 'POST', body: '{nope' });
    expect(r.status).toBe(400);
    expect((await get('api/hh/ping')).body.ok).toBe(true);
  });
});

/** Nothing the apps ship may contact another address: no http(s) links to other hosts in the built code. */
describe('Word lists and recordings', () => {
  const list = (id: string, upd: string, words: string[], extra = {}) => ({ id, child: 'ezra', kind: 'tricky', name: 'Phase 3 set 2', words, active: true, createdAt: upd, updatedAt: upd, ...extra });
  it('keeps word lists from two tablets, newest copy of each, and deletions', async () => {
    await post('api/hh/sync', { lists: [list('list-a', '2026-12-09T10:00:00.000Z', ['the', 'was'])] });
    await post('api/hh/sync', { lists: [list('list-a', '2026-12-09T09:00:00.000Z', ['old']), list('list-b', '2026-12-09T11:00:00.000Z', ['said'], { kind: 'spelling', child: 'ebony' })] });
    let r = await post('api/hh/sync', {});
    const a = r.body.lists.find((l: any) => l.id === 'list-a');
    expect(a.words).toEqual(['the', 'was']);
    expect(r.body.lists.some((l: any) => l.id === 'list-b')).toBe(true);
    await post('api/hh/sync', { lists: [list('list-b', '2026-12-09T12:00:00.000Z', ['said'], { kind: 'spelling', child: 'ebony', deleted: true })] });
    r = await post('api/hh/sync', {});
    expect(r.body.lists.find((l: any) => l.id === 'list-b').deleted).toBe(true);
    // Junk is refused
    await post('api/hh/sync', { lists: [{ id: 'x', child: 'ezra', kind: 'tricky', name: 'n', words: ['a'.repeat(500)], updatedAt: 'z' }, { id: 'y', kind: 'virus' }] });
    r = await post('api/hh/sync', {});
    expect(r.body.lists.map((l: any) => l.id).sort()).toEqual(['list-a', 'list-b']);
  });
  it('stores a grown-up\'s recording of a word and plays it back', async () => {
    const data = Buffer.from('fake-opus-bytes').toString('base64');
    expect((await post('api/hh/audio', { key: 'ezra:said', mime: 'audio/webm;codecs=opus', data })).status).toBe(200);
    const res = await fetch(base + 'api/hh/audio/' + encodeURIComponent('ezra:said'));
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('audio/webm');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe('fake-opus-bytes');
    expect((await post('api/hh/sync', {})).body.audioKeys).toContain('ezra:said');
    expect((await post('api/hh/audio', { key: '../etc', mime: 'audio/webm', data })).status).toBe(400);
    expect((await post('api/hh/audio', { key: 'ezra:x', mime: 'text/html', data })).status).toBe(400);
    expect((await post('api/hh/audio', { key: 'ezra:big', mime: 'audio/webm', data: Buffer.alloc(500 * 1024).toString('base64') })).status).toBe(400);
    await post('api/hh/audio', { key: 'ezra:said', data: null });
    expect((await fetch(base + 'api/hh/audio/' + encodeURIComponent('ezra:said'))).status).toBe(404);
  });
  it('lets the page use the microphone for the recorder, and nothing else', async () => {
    const pp = (await fetch(base + 'homework/')).headers.get('permissions-policy')!;
    expect(pp).toContain('microphone=(self)');
    expect(pp).toContain('camera=()');
  });
});

describe('Bible Quest pictures', () => {
  const png = (tag: string) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(tag)]).toString('base64');
  it('keeps a child\'s coloured picture, gives it back, and keeps the newest copy', async () => {
    const id = 'ezra-abc123';
    expect((await post('api/hh/art', { id, child: 'ezra', page: 'ps-23-1', updated: '2026-12-10T10:00:00.000Z', data: png('one') })).status).toBe(200);
    // An older copy from another tablet does not win
    await post('api/hh/art', { id, child: 'ezra', page: 'ps-23-1', updated: '2026-12-10T09:00:00.000Z', data: png('old') });
    const res = await fetch(base + 'api/hh/art/' + id);
    expect(res.headers.get('content-type')).toBe('image/png');
    expect(Buffer.from(await res.arrayBuffer()).subarray(8).toString()).toBe('one');
    const list = await get('api/hh/art?child=ezra');
    expect(list.body).toEqual([{ id, page: 'ps-23-1', updated: '2026-12-10T10:00:00.000Z', deleted: false }]);
    expect((await get('api/hh/art?child=ebony')).body).toEqual([]);
  });
  it('forgets a thrown-away picture and refuses anything that is not a picture', async () => {
    await post('api/hh/art', { id: 'ezra-gone', child: 'ezra', page: 'eph-4-32', updated: '2026-12-10T10:00:00.000Z', data: png('x') });
    await post('api/hh/art', { id: 'ezra-gone', child: 'ezra', page: 'eph-4-32', updated: '2026-12-10T11:00:00.000Z', data: null });
    expect((await fetch(base + 'api/hh/art/ezra-gone')).status).toBe(404);
    expect((await get('api/hh/art?child=ezra')).body.find((a: any) => a.id === 'ezra-gone').deleted).toBe(true);
    const bad = (b: object) => post('api/hh/art', { id: 'ezra-bad', child: 'ezra', page: 'ps-23-1', updated: '2026-12-10T10:00:00.000Z', ...b });
    expect((await bad({ data: Buffer.from('<script>').toString('base64') })).status).toBe(400);
    expect((await bad({ id: '../x', data: png('x') })).status).toBe(400);
    expect((await bad({ data: Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(4.5 * 1024 * 1024)]).toString('base64') })).status).toBe(400);
  });
});

describe('No outside calls', () => {
  it('Discovery source links are never fetched: only the grown-ups panel shows them, as text', () => {
    for (const f of ['src/homework/discovery.ts', 'src/family/discoveryPanel.ts']) {
      const text = readFileSync(join(__dirname, '..', f), 'utf8');
      expect(text).not.toMatch(/fetch\(|<a\b|'a'|href/);
    }
    expect(readFileSync(join(__dirname, '..', 'src/homework/discovery.ts'), 'utf8')).not.toMatch(/\.url\b/);
  });
  it('the source has no fetch, XHR, WebSocket or beacon to another host', () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|css|html)$/.test(f)) files.push(p); } };
    walk(join(__dirname, '..', 'src'));
    walk(join(__dirname, '..', 'server'));
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      // Only the SVG namespace is allowed as a full address
      // Discovery packs list where their facts came from: shown to grown-ups as text, never fetched
      const isPack = /src[\\/]discovery[\\/]packs[\\/]/.test(f);
      const sourceUrls = isPack ? new Set([...text.matchAll(/url: '(https:\/\/[^']+)'/g)].map((m) => m[1]).filter((u) => TRUSTED_SITES.some((d) => new URL(u).hostname === d || new URL(u).hostname.endsWith('.' + d)))) : new Set<string>();
      const urls = [...text.matchAll(/https?:\/\/[^\s'"`)<>]+/g)].map((m) => m[0]).filter((u) => !u.startsWith('http://www.w3.org/') && !u.startsWith('http://home.local') && !u.startsWith('http://${') && !sourceUrls.has(u));
      expect(urls, f).toEqual([]);
      // Playing together is the one WebSocket, and it goes back to this same server
      const together = /src[\\/]core[\\/]together\.ts$/.test(f);
      expect(text, f).not.toMatch(together ? /sendBeacon\(|XMLHttpRequest/ : /\bnew WebSocket\(|sendBeacon\(|XMLHttpRequest/);
      if (together) {
        expect(text).toMatch(/new URL\(location\.href\)/);
        expect([...text.matchAll(/new WebSocket\((\w+)\(\)\)/g)].map((m) => m[1])).toEqual(['address']);
        expect(text.match(/new WebSocket\(/g)).toHaveLength(1);
      }
    }
  });
});
