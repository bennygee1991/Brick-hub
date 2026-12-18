/**
 * Playing together: the family's tablets see each other through the home
 * server (api/together), never anything outside the house.
 *
 * - Each tablet says who is playing (name, animal, colour) and where they are
 *   (a place such as "village", "turbo:meadow" or "comet:bloom").
 * - Tablets in the same place pass their positions about ten times a second,
 *   and game moments ("ready to race", "go!") as short ids and numbers.
 * - There is no chat of any kind. Grown-ups can turn it off on each tablet.
 *
 * Everything here is optional: with no home server (or with it switched off)
 * nothing is sent and games play exactly as before.
 */
import { lookOf, packLook } from './look';
import { getSave } from './state';
import type { Profile } from './types';

export interface Peer { sid: string; id: string; name: string; animal: string; colour: string; place: string | null; /** Packed character look (core/look packLook). */ look?: string }
export interface PeerPos { x: number; y: number; z: number; h: number; s: number; /** Metres round a race track (family races). */ p?: number }
export interface PeerEvent { from: string; k: string; d: Record<string, number | string | boolean> }

let ws: WebSocket | null = null;
let me: (Pick<Profile, 'id' | 'name' | 'animal' | 'colour'> & { look: string }) | null = null;
let place: string | null = null;
let you = '';
let list: Peer[] = [];
let wait = 1000;
let retry: ReturnType<typeof setTimeout> | null = null;
let lastPos = 0;
/** The last position sent, to send again to someone who has just arrived (my game may be paused). */
let lastSent: Partial<PeerPos> | null = null;
let knownHere = new Set<string>();
const rosterFns = new Set<(peers: Peer[]) => void>();
const posFns = new Set<(sid: string, p: PeerPos) => void>();
const evFns = new Set<(e: PeerEvent) => void>();

/** Turned on in the grown-ups' settings (on unless switched off), and there's a web address to reach. */
export function togetherOn(): boolean {
  return getSave().settings.together !== false && typeof WebSocket !== 'undefined' && typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
}

function address(): string {
  const u = new URL(location.href);
  u.search = ''; u.hash = '';
  const m = u.pathname.match(/^(.*\/)(homework|bricktown|bible)\/(index\.html)?$/);
  u.pathname = (m ? m[1] : u.pathname.replace(/[^/]*$/, '')) + 'api/together';
  u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
  return u.toString();
}

const post = (m: unknown) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function connect(): void {
  if (ws || !togetherOn()) return;
  let sock: WebSocket;
  try { sock = new WebSocket(address()); } catch { return; }
  ws = sock;
  sock.onopen = () => {
    wait = 1000;
    if (me) post({ t: 'hello', ...me });
    post({ t: 'place', place });
  };
  sock.onmessage = (e) => {
    let m: any; try { m = JSON.parse(String(e.data)); } catch { return; }
    if (m.t === 'roster' && Array.isArray(m.list)) {
      you = m.you; list = m.list;
      // Someone new here: tell them where I am straight away
      const now = new Set(here().map((p) => p.sid));
      if (lastSent && [...now].some((sid) => !knownHere.has(sid))) post({ t: 'pos', ...lastSent });
      knownHere = now;
      for (const f of rosterFns) f(others());
    }
    else if (m.t === 'pos') for (const f of posFns) f(m.sid, m);
    else if (m.t === 'ev') for (const f of evFns) f(m);
  };
  sock.onclose = () => {
    if (ws === sock) ws = null;
    list = []; for (const f of rosterFns) f([]);
    // Try again later while someone still wants to be seen
    if (place && togetherOn() && !retry) { retry = setTimeout(() => { retry = null; connect(); }, wait); wait = Math.min(30_000, wait * 2); }
  };
  sock.onerror = () => { /* onclose follows */ };
}

/** Be seen in a place (and see who else is there). */
export function joinPlace(where: string, who: Pick<Profile, 'id' | 'name' | 'animal' | 'colour'> & Partial<Pick<Profile, 'look'>>): void {
  if (!togetherOn()) return;
  const look = packLook(lookOf(who));
  const changed = !me || me.id !== who.id || me.name !== who.name || me.animal !== who.animal || me.colour !== who.colour || me.look !== look;
  me = { id: who.id, name: who.name, animal: who.animal, colour: who.colour, look };
  if (place !== where) { lastSent = null; knownHere = new Set(); }
  place = where;
  if (!ws) return connect();
  if (changed) post({ t: 'hello', ...me });
  post({ t: 'place', place });
}

/** Leave the place (still connected for a moment, so a quick hop to the next place is smooth). */
export function leavePlace(where?: string): void {
  if (where && place !== where) return;
  place = null;
  lastSent = null;
  knownHere = new Set();
  post({ t: 'place', place: null });
}

/** Where I am now (at most about ten times a second). */
export function sendPos(p: Partial<PeerPos>): void {
  const t = performance.now();
  if (!place) return;
  lastSent = p;
  if (t - lastPos < 95) return;
  lastPos = t;
  post({ t: 'pos', ...p });
}

/** A game moment for the others here (or one of them). */
export function sendEvent(k: string, d: Record<string, number | string | boolean> = {}, to?: string): void {
  if (place) post({ t: 'ev', k, d, to });
}

/** Everyone else who is playing now, wherever they are. */
export function others(): Peer[] { return list.filter((p) => p.sid !== you && p.id); }
/** The others in my place. */
export function here(): Peer[] { return place ? others().filter((p) => p.place === place) : []; }
export const mySid = () => you;

export function onRoster(f: (peers: Peer[]) => void): () => void { rosterFns.add(f); return () => rosterFns.delete(f); }
export function onPos(f: (sid: string, p: PeerPos) => void): () => void { posFns.add(f); return () => posFns.delete(f); }
export function onEvent(f: (e: PeerEvent) => void): () => void { evFns.add(f); return () => evFns.delete(f); }

/** A friendly name for a place, for "Ebony is in Turbo Town". */
export function placeName(p: string | null): string {
  if (!p) return 'busy';
  if (p === 'village') return 'Brick Town';
  if (p.startsWith('turbo')) return 'Turbo Town';
  if (p.startsWith('comet')) return 'Comet Couriers';
  return 'playing';
}
