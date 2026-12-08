// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CSP, startServer } from '../server/server';

let base = '';
let close: () => Promise<void>;
const dir = mkdtempSync(join(tmpdir(), 'learnplay-'));

beforeAll(async () => {
  const stat = join(dir, 'dist');
  mkdirSync(join(stat, 'homework'), { recursive: true });
  writeFileSync(join(stat, 'index.html'), '<!doctype html><title>Launcher</title>');
  writeFileSync(join(stat, 'homework', 'index.html'), '<!doctype html><title>Homework</title>');
  writeFileSync(join(stat, 'sw.js'), '// sw');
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
    expect(csp).toBe(CSP);
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toMatch(/https?:/);
    expect((await fetch(base + 'sw.js')).headers.get('cache-control')).toBe('no-cache');
    expect((await fetch(base + '..%2f..%2fetc/passwd')).status).not.toBe(200);
    expect((await fetch(base + 'nothing-here.js')).status).toBe(404);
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
describe('No outside calls', () => {
  it('the source has no fetch, XHR, WebSocket or beacon to another host', () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|css|html)$/.test(f)) files.push(p); } };
    walk(join(__dirname, '..', 'src'));
    walk(join(__dirname, '..', 'server'));
    for (const f of files) {
      const text = readFileSync(f, 'utf8');
      // Only the SVG namespace is allowed as a full address
      const urls = [...text.matchAll(/https?:\/\/[^\s'"`)<>]+/g)].map((m) => m[0]).filter((u) => !u.startsWith('http://www.w3.org/') && !u.startsWith('http://home.local') && !u.startsWith('http://${'));
      expect(urls, f).toEqual([]);
      expect(text, f).not.toMatch(/\bnew WebSocket\(|sendBeacon\(|XMLHttpRequest/);
    }
  });
});
