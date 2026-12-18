// @vitest-environment node
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanSpoken, startServer, voiceKey, voiceSpeed } from '../server/server';

/** A stand-in for the Kokoro helper: same conversation, makes a tiny sound file and counts its jobs. */
const FAKE = `
import { createInterface } from 'node:readline';
import { appendFileSync, writeFileSync } from 'node:fs';
console.log(JSON.stringify({ ready: true }));
createInterface({ input: process.stdin }).on('line', (l) => {
  const j = JSON.parse(l);
  appendFileSync(process.env.COUNT, j.text + '\\n');
  setTimeout(() => {
    if (j.text.includes('fail')) return console.log(JSON.stringify({ id: j.id, ok: false, error: 'no' }));
    writeFileSync(j.out, Buffer.from('RIFF....WAVEfake'));
    console.log(JSON.stringify({ id: j.id, ok: true, secs: 1 }));
  }, 50);
});`;

function server(voiceCommand: string[] | null) {
  const dir = mkdtempSync(join(tmpdir(), 'voice-'));
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
  return { dir, s: startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, voiceCommand }) };
}

describe('Reading voice on the home server', () => {
  const count = join(mkdtempSync(join(tmpdir(), 'voice-count-')), 'jobs.txt');
  writeFileSync(count, '');
  let base = '';
  let close: () => Promise<void>;
  beforeAll(async () => {
    const worker = join(mkdtempSync(join(tmpdir(), 'voice-fake-')), 'fake.mjs');
    writeFileSync(worker, FAKE);
    process.env.COUNT = count;
    const { s } = server([process.execPath, worker]);
    base = `http://127.0.0.1:${await s.ready}/api/voice`;
    close = s.close;
    for (let i = 0; i < 50 && !(await (await fetch(base + '/status')).json() as any).ready; i++) await new Promise((r) => setTimeout(r, 50));
  });
  afterAll(() => close());
  const jobs = () => readFileSync(count, 'utf8').split('\n').filter(Boolean);

  it('says it is ready, makes a line once and keeps it', async () => {
    expect(await (await fetch(base + '/status')).json()).toEqual({ ready: true, voice: 'Emma' });
    const url = `${base}?text=${encodeURIComponent('What is 7 times 8?')}&speed=0.92`;
    const a = await fetch(url);
    expect(a.status).toBe(200);
    expect(a.headers.get('content-type')).toBe('audio/wav');
    expect(Buffer.from(await a.arrayBuffer()).toString()).toBe('RIFF....WAVEfake');
    const b = await fetch(url);
    expect(b.status).toBe(200);
    expect(jobs()).toEqual(['What is 7 times 8?']);
  });

  it('makes a line only once when two tablets ask at the same moment', async () => {
    const url = `${base}?text=${encodeURIComponent('Share 12 bolts fairly.')}`;
    const [a, b] = await Promise.all([fetch(url), fetch(url)]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(jobs().filter((t) => t === 'Share 12 bolts fairly.')).toHaveLength(1);
  });

  it('refuses empty or very long lines, and answers 503 when a line fails (so the tablet uses its own voice)', async () => {
    expect((await fetch(`${base}?text=`)).status).toBe(400);
    expect((await fetch(`${base}?text=${'a'.repeat(301)}`)).status).toBe(400);
    expect((await fetch(`${base}?text=please%20fail`)).status).toBe(503);
  });

  it('tidies lines and speeds the same way every time, so saved lines are found again', () => {
    expect(cleanSpoken('  Hello\n\tthere  ')).toBe('Hello there');
    expect(cleanSpoken(42)).toBe('');
    expect(voiceSpeed('0.93')).toBe(0.95);
    expect(voiceSpeed('9')).toBe(1.3);
    expect(voiceSpeed('nope')).toBe(0.9);
    expect(voiceKey('Hi', 0.9)).toBe(voiceKey('Hi', 0.9));
    expect(voiceKey('Hi', 0.9)).not.toBe(voiceKey('Hi', 0.95));
  });
});

describe('Without the reading voice', () => {
  it('says so, and every line is 503 (the tablets keep their own voice)', async () => {
    const { s } = server(null);
    const base = `http://127.0.0.1:${await s.ready}/api/voice`;
    expect(await (await fetch(base + '/status')).json()).toEqual({ ready: false, voice: 'Emma' });
    expect((await fetch(`${base}?text=Hello`)).status).toBe(503);
    await s.close();
  });
});
