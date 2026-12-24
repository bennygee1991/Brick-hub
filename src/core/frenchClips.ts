/**
 * Recorded French: every line French Town says, made ahead of time by
 * scripts/french-audio.mjs, so the sounds are right on every tablet. The list
 * (manifest.json) says which file holds which line. Anything not on it is left
 * to the tablet's own French voice.
 */
import { audioContext } from './audio';

/** The app's top folder, where its files and the home server are (same rule as the sync's). */
export function appRoot(): string {
  const u = new URL(location.href);
  u.search = ''; u.hash = '';
  const m = u.pathname.match(/^(.*\/)(homework|bricktown|bible)\/(index\.html)?$/);
  u.pathname = m ? m[1] : u.pathname.replace(/[^/]*$/, '');
  return u.toString();
}

const FOLDER = 'assets/audio/french/';
let files: Record<string, string> | null = null;
let asking: Promise<void> | null = null;
/** The clips fetched so far (as they came, so a hundred of them are small), and the few last played, ready to go. */
const fetched = new Map<string, Promise<ArrayBuffer | null>>();
const ready = new Map<string, AudioBuffer>();

/** The same line however it was typed: no trailing dots, one space, small letters. */
export const lineKey = (t: string) => t.replace(/…/g, '').replace(/’/g, "'").replace(/\s+/g, ' ').trim().replace(/\.$/, '').toLowerCase();

/** Fetches the list. Quietly does nothing where there isn't one. */
export function loadFrenchClips(): Promise<void> {
  if (files || typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return Promise.resolve();
  return (asking ??= fetch(new URL(`${FOLDER}manifest.json`, appRoot()), { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null)).then((j: Record<string, string> | null) => { files = j; })
    .catch(() => undefined).finally(() => { if (!files) asking = null; }));
}
export const frenchClipsThere = () => !!files;
export const hasClip = (text: string) => !!files?.[lineKey(text)];
/** For the tests. */
export function setFrenchClips(f: Record<string, string> | null): void { files = f; asking = null; }

function bytes(key: string): Promise<ArrayBuffer | null> {
  let p = fetched.get(key);
  if (!p) {
    p = fetch(new URL(FOLDER + files![key], appRoot())).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    fetched.set(key, p);
    void p.then((b) => { if (!b) fetched.delete(key); });
  }
  return p;
}
/** Gets lines ready ahead of time (walking up to a door), a few at once. */
export function readyClips(lines: string[]): void {
  const want = [...new Set(lines.map(lineKey))].filter((k) => files?.[k] && !fetched.has(k));
  let i = 0;
  const next = (): void => { if (i < want.length) void bytes(want[i++]).then(next); };
  for (let k = 0; k < 4; k++) next();
}

/**
 * The same sound played slower without going deep: short overlapping pieces,
 * each lined up with the last where the waves match best.
 */
export function slower(x: Float32Array, rate: number, sr: number): Float32Array<ArrayBuffer> {
  const win = Math.round(sr * 0.04), hop = win >> 1, seek = Math.round(sr * 0.008);
  const n = Math.floor(x.length / rate);
  const out = new Float32Array(n + win);
  let from = 0;
  for (let at = 0; at < n; at += hop) {
    let best = Math.round(at * rate);
    if (at > 0) {
      // Where the last piece would have carried on
      const goal = from + hop;
      let top = -Infinity;
      const mid = best;
      for (let d = -seek; d <= seek; d += 4) {
        const p = mid + d;
        if (p < 0 || p + hop >= x.length) continue;
        let dot = 0;
        for (let i = 0; i < hop; i += 8) dot += x[p + i] * (x[goal + i] ?? 0);
        if (dot > top) { top = dot; best = p; }
      }
    }
    for (let i = 0; i < win; i++) out[at + i] += (x[best + i] ?? 0) * 0.5 * (1 - Math.cos((2 * Math.PI * i) / win));
    from = best;
  }
  return out.slice(0, n);
}

async function sound(key: string, rate: number): Promise<AudioBuffer | null> {
  const id = `${rate}|${key}`;
  const have = ready.get(id);
  if (have) { ready.delete(id); ready.set(id, have); return have; }
  const ac = audioContext(), raw = await bytes(key);
  if (!ac || !raw) return null;
  // Decoding empties what it is given, so it gets a copy
  let buf = await ac.decodeAudioData(raw.slice(0)).catch(() => null);
  if (buf && rate < 0.97) {
    const slow = slower(buf.getChannelData(0), rate, buf.sampleRate);
    const b = ac.createBuffer(1, Math.max(1, slow.length), buf.sampleRate);
    b.copyToChannel(slow, 0);
    buf = b;
  }
  if (buf) { ready.set(id, buf); if (ready.size > 60) ready.delete(ready.keys().next().value!); }
  return buf;
}

/** A clip for the speech queue, or nothing if this line wasn't recorded. */
export function frenchClip(text: string, rate = 1): (() => Promise<{ done: Promise<void>; stop: () => void } | null>) | undefined {
  const key = lineKey(text);
  if (!files?.[key]) return undefined;
  return async () => {
    const ac = audioContext(), buf = await sound(key, rate);
    if (!ac || !buf) return null;
    if (ac.state === 'suspended') void ac.resume();
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(ac.destination);
    const done = new Promise<void>((ok) => {
      const guard = setTimeout(ok, buf.duration * 1000 + 1500);
      src.onended = () => { clearTimeout(guard); ok(); };
    });
    src.start();
    return { done, stop: () => { try { src.stop(); } catch { /* already stopped */ } } };
  };
}
