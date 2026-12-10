/**
 * Addresses of the three pages, the shared offline cache, and the link to the
 * family's home server. Everything works without the server (the tablet keeps
 * its own copy); when the server answers, both copies are joined together.
 *
 * The only addresses ever contacted are on this same server (`api/...`), so
 * nothing a child does leaves the house.
 */
import { fam, mergeIn, saveFamily, onFamily, type FamilyState } from './family';
import { setRecorded } from './recordings';

export type Page = 'launcher' | 'homework' | 'bricktown' | 'bible';

/** The family app's top folder (works at the top of a site or in a sub-folder). */
export function appRoot(href = location.href): URL {
  const u = new URL(href);
  u.search = ''; u.hash = '';
  const m = u.pathname.match(/^(.*\/)(homework|bricktown|bible)\/(index\.html)?$/);
  u.pathname = m ? m[1] : u.pathname.replace(/[^/]*$/, '');
  return u;
}

export function pageUrl(page: Page, params: Record<string, string | undefined> = {}): string {
  const u = new URL(page === 'launcher' ? '' : `${page}/`, appRoot());
  for (const [k, v] of Object.entries(params)) if (v !== undefined) u.searchParams.set(k, v);
  // Automated checks keep their test hooks on the next page
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('test')) u.searchParams.set('test', '');
  return u.toString();
}

export function go(page: Page, params: Record<string, string | undefined> = {}): void {
  location.assign(pageUrl(page, params));
}

export function registerSW(): void {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return;
  const root = appRoot();
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(new URL('sw.js', root).toString(), { scope: root.pathname }).catch(() => {});
  });
}

// ---------------------------------------------------------------- the home server

export type ServerState = 'unknown' | 'online' | 'offline';
let server: ServerState = 'unknown';
export const serverState = () => server;

export async function api<T>(path: string, body?: unknown, ms = 4000): Promise<T> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), ms);
  try {
    const res = await fetch(new URL(`api/${path}`, appRoot()).toString(), {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctl.signal,
      cache: 'no-store',
      credentials: 'same-origin',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const type = res.headers.get('content-type') ?? '';
    if (!type.includes('json')) throw new Error('Not the family server');
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

type Extra = { name: string; run: () => Promise<void> };
const extras: Extra[] = [];
/** Brick Town adds its player sync here. */
export function addSync(e: Extra): void { if (!extras.some((x) => x.name === e.name)) extras.push(e); }

let running: Promise<boolean> | null = null;
let again = false;

/** One round trip with the server. Resolves true when the server answered. */
export function syncNow(): Promise<boolean> {
  if (running) { again = true; return running; }
  running = (async () => {
    try {
      const s = fam();
      const reply = await api<Partial<FamilyState> & { audioKeys?: string[] }>('hh/sync', { device: s.device, family: s.family, tickets: s.tickets, progress: s.progress, lists: s.lists, deletedPlayers: s.deletedPlayers });
      if (Array.isArray(reply.audioKeys)) setRecorded(reply.audioKeys);
      mergeIn(reply);
      for (const e of extras) await e.run();
      server = 'online';
      fam().lastSync = new Date().toISOString();
      saveFamily(true);
      return true;
    } catch {
      server = 'offline';
      return false;
    } finally {
      running = null;
      if (again) { again = false; void syncNow(); }
    }
  })();
  return running;
}

if (typeof location !== 'undefined' && location.search.includes('test')) (globalThis as any).__family = { fam, saveFamily, syncNow: () => syncNow() };

let started = false;
let debounce = 0;
/** Syncs now, every 30 seconds, when the tablet wakes up, and soon after any change. */
export function startSync(): void {
  if (started || typeof window === 'undefined') return;
  started = true;
  void syncNow();
  setInterval(() => { if (document.visibilityState === 'visible') void syncNow(); }, 30000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void syncNow(); });
  window.addEventListener('online', () => void syncNow());
  onFamily((_s, quiet) => {
    if (quiet) return;
    clearTimeout(debounce);
    debounce = window.setTimeout(() => void syncNow(), 2500);
  });
}

/** Lets other modules ask for a sync soon (e.g. after a Brick Town save). */
export function syncSoon(): void {
  if (!started) return;
  clearTimeout(debounce);
  debounce = window.setTimeout(() => void syncNow(), 2500);
}
