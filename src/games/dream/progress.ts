/** What Dream House remembers, kept in `profile.games.dream` (no Three.js). Changing its shape: see core/saveSteps.ts. */
import { dreamV2, nearestPaint, V1_COLOUR_MAP } from '../../core/saveSteps';
import type { Profile } from '../../core/types';
import { COLOURS, FLOORS, item, ROOMS, V1_ITEMS } from './catalog';
import { clampItem } from './house';

export { nearestPaint, V1_COLOUR_MAP };

export interface Placed {
  k: string; x: number; z: number; y?: number; r: number; c: number;
  /** The piece it sits on, by its place in the room's list. */
  on?: number;
  /** Which wall it hangs on. None means the back one. */
  wall?: 'back' | 'left';
}
export interface Room { wall: string; floor: string; items: Placed[] }
export interface PhotoMeta { id: string; at: string; room: number }
export interface VisitorState { id: string; room: string; ask: string; day: string }
export interface DreamSave {
  v: 2; rooms: Room[];
  unlockedRooms: string[]; owned: string[];
  hearts: number; level: number;
  /** Most pieces ever paid for, times shown, and the last day the tidying coin was given. */
  paid: number; shown: number; lastPaidDay: string | null;
  visitor: VisitorState | null; guestBook: string[]; sets: string[];
  pet: { kind: 'kitten' | 'puppy' | 'bunny'; name: string } | null;
  stars: { day: string; found: number[] };
  photos: PhotoMeta[];
  mode: 'helper' | 'designer' | null;
  ext: { roof?: string; door?: string };
}

export const MAX_ITEMS = 30;
/** The rooms open from the very start. Any added later are earned. */
export const FIRST_ROOMS = ['bedroom', 'kitchen', 'lounge', 'bathroom', 'playroom', 'garden'];

export function newDream(): DreamSave {
  return {
    v: 2, rooms: ROOMS.map((r) => ({ wall: r.wall, floor: r.floor, items: [] })),
    unlockedRooms: [...FIRST_ROOMS], owned: [...V1_ITEMS], hearts: 0, level: 0,
    paid: 0, shown: 0, lastPaidDay: null, visitor: null, guestBook: [], sets: [], pet: null,
    stars: { day: '', found: [] }, photos: [], mode: null, ext: {},
  };
}

const obj = (v: unknown): v is Record<string, any> => typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
const words = (v: unknown): string[] => [...new Set(Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])];

/** Reads any save there has ever been, cleaning out anything that isn't right. */
export function migrate(raw: unknown): DreamSave {
  const d = newDream();
  if (!obj(raw) || (raw.v !== 1 && raw.v !== 2) || !Array.isArray(raw.rooms)) return d;
  const o = raw.v === 1 ? dreamV2(raw) : raw;
  (o.rooms as unknown[]).slice(0, ROOMS.length).forEach((r, i) => {
    if (!obj(r)) return;
    if (typeof r.wall === 'string' && /^#[0-9a-f]{6}$/i.test(r.wall)) d.rooms[i].wall = r.wall;
    if (FLOORS.some((f) => f.id === r.floor)) d.rooms[i].floor = r.floor;
    if (!Array.isArray(r.items)) return;
    d.rooms[i].items = r.items.filter((it: any) => item(it?.k)).slice(0, MAX_ITEMS).map((it: any) => {
      const p: Placed = { k: it.k, x: +it.x || 0, z: +it.z || 0, r: ((+it.r || 0) % 4 + 4) % 4, c: count(it.c) % COLOURS.length };
      if (it.y !== undefined) p.y = +it.y || 0;
      if (Number.isInteger(it.on) && it.on >= 0) p.on = it.on;
      if (it.wall === 'left') p.wall = 'left';
      return clampItem(p);
    });
  });
  d.unlockedRooms = words([...FIRST_ROOMS, ...words(o.unlockedRooms)]);
  d.owned = words([...V1_ITEMS, ...words(o.owned)]);
  d.hearts = count(o.hearts); d.level = count(o.level); d.paid = count(o.paid); d.shown = count(o.shown);
  d.lastPaidDay = typeof o.lastPaidDay === 'string' ? o.lastPaidDay : null;
  d.visitor = obj(o.visitor) ? o.visitor as VisitorState : null;
  d.guestBook = words(o.guestBook); d.sets = words(o.sets);
  if (obj(o.pet) && ['kitten', 'puppy', 'bunny'].includes(o.pet.kind) && typeof o.pet.name === 'string') d.pet = o.pet as DreamSave['pet'];
  if (obj(o.stars) && typeof o.stars.day === 'string' && Array.isArray(o.stars.found)) d.stars = { day: o.stars.day, found: o.stars.found.filter(Number.isInteger) };
  if (Array.isArray(o.photos)) d.photos = o.photos.filter((p: any) => obj(p) && typeof p.id === 'string') as PhotoMeta[];
  d.mode = o.mode === 'helper' || o.mode === 'designer' ? o.mode : null;
  if (obj(o.ext)) d.ext = o.ext;
  return d;
}

export const loadDream = (p: Profile): DreamSave => migrate(p.games.dream);
export function storeDream(p: Profile, d: DreamSave): void { p.games.dream = d; }

export const totalItems = (d: DreamSave) => d.rooms.reduce((n, r) => n + r.items.length, 0);

/** Most coins that new pieces can earn in one go. */
export const NEW_THINGS_MAX = 6;
/** What the tick earns: a coin for every two new pieces, and one a day for tidying up. Pressing it again earns nothing more. */
export function showTown(d: DreamSave, today: string): { coins: number; items: number; allRooms: boolean } {
  const items = totalItems(d);
  const fresh = Math.max(0, items - d.paid);
  const tidy = d.lastPaidDay === today ? 0 : 1;
  d.paid = Math.max(d.paid, items);
  d.lastPaidDay = today;
  d.shown++;
  return { coins: Math.min(NEW_THINGS_MAX, Math.floor(fresh / 2)) + tidy, items, allRooms: FIRST_ROOMS.every((id) => (d.rooms[ROOMS.findIndex((r) => r.id === id)]?.items.length ?? 0) >= 4) };
}

/** The colours the cottage windows show (bedroom, kitchen, living room). */
export function windowColours(p?: Profile): string[] {
  const raw = p?.games.dream as { v?: number; rooms?: Room[] } | undefined;
  const front = ROOMS.slice(0, 3); // the cottage has three windows
  if (!raw || !Array.isArray(raw.rooms)) return front.map((r) => r.wall);
  return front.map((r, i) => raw.rooms?.[i]?.wall ?? r.wall);
}
