/**
 * Saved colouring pictures, one list per child. They are kept on the tablet
 * (IndexedDB, so they survive closing the app and work offline) and copied to
 * the family's home server when it answers, so another tablet in the house
 * sees them too. They are never sent anywhere else.
 */
import { appRoot } from '../family/sync';

export interface Art {
  id: string;
  child: string;
  /** Which scripture picture it is (see scriptures.ts). */
  page: string;
  updated: string;
  /** The colour layer as a PNG (the outlines are drawn on top from the page). */
  png: Blob | null;
  deleted?: boolean;
}

const DB = 'learnplay_bible';
const STORE = 'art';
let dbp: Promise<IDBDatabase | null> | null = null;
const memory = new Map<string, Art>();

function db(): Promise<IDBDatabase | null> {
  if (dbp) return dbp;
  dbp = new Promise((ok) => {
    if (typeof indexedDB === 'undefined') return ok(null);
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id' });
      req.onsuccess = () => ok(req.result);
      req.onerror = () => ok(null);
    } catch {
      ok(null);
    }
  });
  return dbp;
}

async function all(): Promise<Art[]> {
  const d = await db();
  if (!d) return [...memory.values()];
  return new Promise((ok) => {
    const req = d.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => ok(req.result as Art[]);
    req.onerror = () => ok([]);
  });
}

async function put(a: Art): Promise<void> {
  const d = await db();
  if (!d) { memory.set(a.id, a); return; }
  await new Promise<void>((ok, fail) => {
    const t = d.transaction(STORE, 'readwrite');
    t.objectStore(STORE).put(a);
    t.oncomplete = () => ok();
    t.onerror = () => fail(t.error);
  });
}

export async function getArt(id: string): Promise<Art | undefined> {
  return (await all()).find((a) => a.id === id && !a.deleted);
}

/** This child's pictures, newest first. */
export async function listArt(child: string): Promise<Art[]> {
  return (await all()).filter((a) => a.child === child && !a.deleted && a.png).sort((a, b) => (a.updated < b.updated ? 1 : -1));
}

export const newArtId = (child: string) => `${child}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function saveArt(a: Omit<Art, 'updated'> & { updated?: string }): Promise<Art> {
  const art: Art = { ...a, updated: a.updated ?? new Date().toISOString() };
  await put(art);
  void pushOne(art);
  return art;
}

/** Throws a picture away (kept as a "deleted" note so other tablets forget it too). */
export async function deleteArt(id: string): Promise<void> {
  const a = (await all()).find((x) => x.id === id);
  if (!a) return;
  const gone: Art = { ...a, png: null, deleted: true, updated: new Date().toISOString() };
  await put(gone);
  void pushOne(gone);
}

// ---------------------------------------------------------------- the home server

const url = (path: string) => new URL(`api/hh/${path}`, appRoot()).toString();

async function toBase64(b: Blob): Promise<string> {
  const buf = new Uint8Array(await b.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function pushOne(a: Art): Promise<boolean> {
  try {
    const body = { id: a.id, child: a.child, page: a.page, updated: a.updated, data: a.deleted || !a.png ? null : await toBase64(a.png) };
    const res = await fetch(url('art'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return res.ok;
  } catch {
    return false;
  }
}

/** Joins this tablet's pictures with the home server's (newest copy wins). Quietly does nothing offline. */
export async function syncArt(child: string): Promise<void> {
  let remote: { id: string; page: string; updated: string; deleted: boolean }[];
  try {
    const res = await fetch(`${url('art')}?child=${encodeURIComponent(child)}`, { cache: 'no-store' });
    if (!res.ok) return;
    remote = await res.json();
    if (!Array.isArray(remote)) return;
  } catch {
    return;
  }
  const local = new Map((await all()).filter((a) => a.child === child).map((a) => [a.id, a]));
  for (const r of remote) {
    const mine = local.get(r.id);
    if (mine && mine.updated >= r.updated) continue;
    if (r.deleted) { await put({ id: r.id, child, page: r.page, updated: r.updated, png: null, deleted: true }); continue; }
    try {
      const res = await fetch(url(`art/${encodeURIComponent(r.id)}`), { cache: 'no-store' });
      if (res.ok) await put({ id: r.id, child, page: r.page, updated: r.updated, png: await res.blob() });
    } catch { /* next time */ }
  }
  const theirs = new Map(remote.map((r) => [r.id, r]));
  for (const a of local.values()) {
    const r = theirs.get(a.id);
    if (!r || r.updated < a.updated) await pushOne(a);
  }
}
