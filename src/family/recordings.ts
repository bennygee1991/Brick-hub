/**
 * Grown-ups' recordings of words (so a tricky word sounds the way it does at
 * school). Recordings live on the home server only; until a word has one,
 * the tablet's own offline voice says it.
 */
import type { Clip } from '../core/speak';
import { appRoot } from './sync';

const KEY = 'learnplay_recorded_v1';
let recorded = new Set<string>(readKeys());

function readKeys(): string[] {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '[]'); } catch { return []; }
}

export const recordingKey = (child: string, word: string) => `${child}:${word.toLowerCase().trim()}`;
export const hasRecording = (child: string, word: string) => recorded.has(recordingKey(child, word));

/** Called by the sync with the keys the server holds. */
export function setRecorded(keys: string[]): void {
  recorded = new Set(keys.filter((k) => typeof k === 'string'));
  try { localStorage.setItem(KEY, JSON.stringify([...recorded])); } catch { /* full */ }
}

const audioUrl = (key: string) => new URL(`api/hh/audio/${encodeURIComponent(key)}`, appRoot()).toString();

/** Plays the grown-up's recording of a word. Resolves false if there isn't one (or it can't play). */
export function playRecording(child: string, word: string): Promise<boolean> {
  if (!hasRecording(child, word) || typeof Audio === 'undefined') return Promise.resolve(false);
  return new Promise((ok) => {
    const a = new Audio(audioUrl(recordingKey(child, word)));
    const done = (v: boolean) => { a.onended = a.onerror = null; ok(v); };
    a.onerror = () => done(false);
    a.play().then(() => done(true), () => done(false));
  });
}

/** The recording as a clip for speak(), which can wait its turn, be cut off, and falls back to reading the word. */
export const recordingClip = (child: string, word: string): Clip => async () => {
  if (!hasRecording(child, word) || typeof Audio === 'undefined') return null;
  const a = new Audio(audioUrl(recordingKey(child, word)));
  let end!: () => void;
  const done = new Promise<void>((ok) => { end = ok; });
  a.onended = a.onerror = () => end();
  try { await a.play(); } catch { return null; }
  return { done, stop: () => { a.onended = a.onerror = null; a.pause(); end(); } };
};

/** Can this tablet record? (Needs a microphone and the secure address.) */
export const canRecord = () => typeof navigator !== 'undefined' && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined' && (typeof isSecureContext === 'undefined' || isSecureContext);

/** Records up to `seconds` from the microphone. Call stop() to finish early. */
export async function startRecording(seconds = 3): Promise<{ stop: () => void; done: Promise<Blob> }> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const parts: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
  const done = new Promise<Blob>((ok) => {
    rec.onstop = () => { stream.getTracks().forEach((t) => t.stop()); ok(new Blob(parts, { type: rec.mimeType || 'audio/webm' })); };
  });
  rec.start();
  const timer = setTimeout(() => rec.state === 'recording' && rec.stop(), seconds * 1000);
  return { stop: () => { clearTimeout(timer); if (rec.state === 'recording') rec.stop(); }, done };
}

/** Sends a recording to the home server (or removes it with null). */
export async function saveRecording(child: string, word: string, blob: Blob | null): Promise<boolean> {
  const key = recordingKey(child, word);
  let data: string | null = null;
  if (blob) {
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
    data = btoa(bin);
  }
  try {
    const res = await fetch(new URL('api/hh/audio', appRoot()).toString(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ key, mime: blob?.type ?? 'audio/webm', data }) });
    if (!res.ok) return false;
    if (blob) recorded.add(key); else recorded.delete(key);
    setRecorded([...recorded]);
    return true;
  } catch {
    return false;
  }
}
