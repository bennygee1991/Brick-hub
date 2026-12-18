// @vitest-environment node
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createConnection } from 'node:net';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { cleanEventData, startServer, wsFrame, wsRead } from '../server/server';

let port = 0;
let close: () => Promise<void>;
beforeAll(async () => {
  const dir = mkdtempSync(join(tmpdir(), 'together-'));
  mkdirSync(join(dir, 'dist'));
  writeFileSync(join(dir, 'dist', 'index.html'), '<!doctype html>');
  const s = startServer({ port: 0, host: '127.0.0.1', dataDir: join(dir, 'data'), staticDir: join(dir, 'dist'), quiet: true, voiceCommand: null });
  port = await s.ready;
  close = s.close;
});
afterAll(() => close());

/** A tablet: a real WebSocket (Node's own) that keeps everything it hears. */
async function tablet(who?: { id: string; name: string; animal: string; colour: string }) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/bricktown/api/together`);
  const heard: any[] = [];
  ws.onmessage = (e) => heard.push(JSON.parse(String(e.data)));
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail; });
  const send = (m: unknown) => ws.send(JSON.stringify(m));
  if (who) send({ t: 'hello', ...who });
  return { ws, heard, send, last: (t: string) => [...heard].reverse().find((m) => m.t === t) };
}
const settle = (ms = 120) => new Promise((r) => setTimeout(r, ms));

describe('Playing together on the home server', () => {
  it('tells every tablet who is playing and where, and passes positions only within the same place', async () => {
    const ezra = await tablet({ id: 'p-ezra', name: 'Ezra', animal: 'fox', colour: '#FF8A5C' });
    const ebony = await tablet({ id: 'p-ebony', name: 'Ebony-Rose', animal: 'owl', colour: '#7E57C2' });
    ezra.send({ t: 'place', place: 'village' });
    ebony.send({ t: 'place', place: 'turbo' });
    await settle();
    const r = ezra.last('roster');
    expect(r.list.map((p: any) => [p.name, p.animal, p.place])).toEqual([['Ezra', 'fox', 'village'], ['Ebony-Rose', 'owl', 'turbo']]);
    expect(r.you).toBe(r.list[0].sid);
    // Different places: nothing passed on
    ezra.send({ t: 'pos', x: 1, z: 2, h: 0.5, s: 1 });
    await settle();
    expect(ebony.heard.filter((m) => m.t === 'pos')).toEqual([]);
    // Same place: passed on, with only the expected fields
    ebony.send({ t: 'place', place: 'village' });
    await settle(60);
    ezra.send({ t: 'pos', x: 3.333, z: -4, h: 1, s: 1, secret: 'x' });
    await settle();
    expect(ebony.last('pos')).toEqual({ t: 'pos', sid: r.you, x: 3.33, y: 0, z: -4, h: 1, s: 1 });
    // Game moments: short ids and numbers only, never sentences
    ezra.send({ t: 'ev', k: 'race-ask', d: { track: 'meadow', laps: 3 } });
    ezra.send({ t: 'ev', k: 'race-ask', d: { note: 'hello there' } });
    await settle();
    expect(ebony.heard.filter((m) => m.t === 'ev')).toEqual([{ t: 'ev', from: r.you, k: 'race-ask', d: { track: 'meadow', laps: 3 } }]);
    // Leaving: the other tablet is told
    ezra.ws.close();
    await settle(200);
    expect(ebony.last('roster').list.map((p: any) => p.name)).toEqual(['Ebony-Rose']);
    ebony.ws.close();
  });

  it('a family race: progress is passed on, and the server counts who finished first', async () => {
    const ezra = await tablet({ id: 'p-ezra', name: 'Ezra', animal: 'fox', colour: '#FF8A5C' });
    const ebony = await tablet({ id: 'p-ebony', name: 'Ebony-Rose', animal: 'owl', colour: '#7E57C2' });
    ezra.send({ t: 'place', place: 'turbo:race:abc123' });
    ebony.send({ t: 'place', place: 'turbo:race:abc123' });
    await settle();
    const ids = ezra.last('roster');
    const ezraSid = ids.you, ebonySid = ids.list.find((p: any) => p.id === 'p-ebony').sid;
    ezra.send({ t: 'pos', x: 1, z: 2, h: 0, s: 1, p: 412.6 });
    await settle();
    expect(ebony.last('pos').p).toBe(412.6);
    ezra.send({ t: 'ev', k: 'go', d: {} });
    await settle(60);
    // Ebony-Rose crosses the line first; both tablets hear the places, the finisher too
    ebony.send({ t: 'ev', k: 'fin', d: { t: 61.2, place: 9 } });
    await settle(60);
    ezra.send({ t: 'ev', k: 'fin', d: { t: 63.5 } });
    ezra.send({ t: 'ev', k: 'fin', d: { t: 63.5 } });
    await settle();
    const fins = (who: typeof ezra) => who.heard.filter((m) => m.t === 'ev' && m.k === 'fin').map((m) => [m.from, m.d.place]);
    expect(fins(ezra)).toEqual([[ebonySid, 1], [ezraSid, 2], [ezraSid, 2]]);
    expect(fins(ebony)).toEqual([[ebonySid, 1], [ezraSid, 2], [ezraSid, 2]]);
    // A new start counts afresh
    ezra.send({ t: 'ev', k: 'go', d: {} });
    await settle(60);
    ezra.send({ t: 'ev', k: 'fin', d: { t: 50 } });
    await settle();
    expect(ezra.last('ev')).toMatchObject({ k: 'fin', from: ezraSid, d: { place: 1 } });
    // The host's computer drivers each get their own place, once
    ezra.send({ t: 'ev', k: 'fin', d: { t: 51, bot: 0 } });
    await settle(60);
    ezra.send({ t: 'ev', k: 'fin', d: { t: 52, bot: 2 } });
    ezra.send({ t: 'ev', k: 'fin', d: { t: 52, bot: 2 } });
    ezra.send({ t: 'ev', k: 'fin', d: { t: 53, bot: 99 } });
    await settle();
    expect(ebony.heard.filter((m) => m.t === 'ev' && m.k === 'fin').slice(-4).map((m) => [m.d.bot, m.d.place]))
      .toEqual([[0, 2], [2, 3], [2, 3], [99, 1]]);
    // "fin" outside a race place is just passed on, without a place
    ebony.send({ t: 'place', place: 'turbo:town' });
    ezra.send({ t: 'place', place: 'turbo:town' });
    await settle(60);
    ezra.send({ t: 'ev', k: 'fin', d: { t: 1 } });
    await settle();
    expect(ebony.last('ev')).toEqual({ t: 'ev', from: ezraSid, k: 'fin', d: { t: 1 } });
    ezra.ws.close(); ebony.ws.close();
    await settle(100);
  });

  it('tidies names and refuses odd hellos', async () => {
    const a = await tablet({ id: 'p-a', name: '<b>Ez</b>ra!!', animal: 'BAD ONE', colour: 'red' });
    await settle();
    expect(a.last('roster').list.find((p: any) => p.id === 'p-a')).toMatchObject({ name: 'bEzbra', animal: 'cat', colour: '#4FC3F7' });
    a.send({ t: 'hello', id: 'no spaces allowed', name: 'X', animal: 'fox', colour: '#000000' });
    await settle();
    expect(a.last('roster').list.find((p: any) => p.id === 'p-a')).toBeTruthy();
    a.ws.close();
  });

  it('passes on a character look only as a short code of picked parts', async () => {
    const a = await tablet({ id: 'p-look', name: 'Ezra', animal: 'fox', colour: '#F28C28', look: 'e:happy;m:grin;p:dancer;h:cap.E5484D' } as never);
    await settle();
    expect(a.last('roster').list.find((p: any) => p.id === 'p-look').look).toBe('e:happy;m:grin;p:dancer;h:cap.E5484D');
    a.send({ t: 'hello', id: 'p-look', name: 'Ezra', animal: 'fox', colour: '#F28C28', look: 'hi there <script>' });
    await settle();
    expect(a.last('roster').list.find((p: any) => p.id === 'p-look').look).toBe('');
    a.ws.close();
  });

  it('only answers WebSockets from its own pages at its own address', async () => {
    const reply = await new Promise<string>((ok) => {
      const c = createConnection(port, '127.0.0.1', () => c.write(`GET /api/together HTTP/1.1\r\nhost: 127.0.0.1:${port}\r\norigin: http://somewhere.else\r\nupgrade: websocket\r\nconnection: Upgrade\r\nsec-websocket-key: dGhlIHNhbXBsZSBub25jZQ==\r\nsec-websocket-version: 13\r\n\r\n`));
      let got = ''; c.on('data', (d) => (got += d)); c.on('close', () => ok(got)); c.on('end', () => ok(got));
    });
    expect(reply).toMatch(/^HTTP\/1.1 400/);
  });
});

describe('WebSocket frames and game moments', () => {
  it('reads masked frames, waits for the rest of a frame, and refuses unmasked or huge ones', () => {
    const mask = Buffer.from([1, 2, 3, 4]);
    const body = Buffer.from('{"t":"place"}');
    const masked = Buffer.from(body.map((b, i) => b ^ mask[i & 3]));
    const frame = Buffer.concat([Buffer.from([0x81, 0x80 | body.length]), mask, masked]);
    expect(wsRead(frame)!.frames[0].data.toString()).toBe('{"t":"place"}');
    const half = wsRead(frame.subarray(0, 8))!;
    expect(half.frames).toEqual([]);
    expect(half.rest.length).toBe(8);
    expect(wsRead(Buffer.from([0x81, 0x05, 1, 2, 3, 4, 5]))).toBeNull(); // not masked
    expect(wsRead(Buffer.from([0x81, 0xff]))).toBeNull(); // far too big
    expect(wsFrame(1, Buffer.from('hi'))).toEqual(Buffer.from([0x81, 2, 104, 105]));
  });
  it('lets through numbers and short ids, nothing that reads like a message', () => {
    expect(cleanEventData({ track: 'meadow', laps: 3, ok: true })).toEqual({ track: 'meadow', laps: 3, ok: true });
    expect(cleanEventData({ say: 'hi there' })).toBeNull();
    expect(cleanEventData({ a: { b: 1 } })).toBeNull();
    expect(cleanEventData(['x'])).toBeNull();
    expect(cleanEventData(undefined)).toEqual({});
  });
});
