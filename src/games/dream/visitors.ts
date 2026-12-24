/** Who comes to call at Dream House, and what they would love to see there (no Three.js). */
import { COLOURS, FLOORS, item, PAINTS, ROOMS } from './catalog';
import type { DreamSave, Room, VisitorState } from './progress';

export type VisitorId = 'lulu' | 'barnaby' | 'bumble' | 'bolt' | 'wick' | 'bobbin' | 'pebbling' | 'toad';
export interface VisitorDef { id: VisitorId; name: string; /** What they are called for short. */ short: string; colour: string }
export const VISITORS: VisitorDef[] = [
  { id: 'lulu', name: 'Lulu Lamb', short: 'Lulu', colour: '#F2729B' },
  { id: 'barnaby', name: 'Barnaby Bun', short: 'Barnaby', colour: '#D9A066' },
  { id: 'bumble', name: 'Mr Bumble', short: 'Mr Bumble', colour: '#FFD84D' },
  { id: 'bolt', name: 'Bolt', short: 'Bolt', colour: '#3BA7E8' },
  { id: 'wick', name: 'Wick', short: 'Wick', colour: '#F5A524' },
  { id: 'bobbin', name: 'Bobbin', short: 'Bobbin', colour: '#2EC4B6' },
  { id: 'pebbling', name: 'A Pebbling', short: 'The Pebbling', colour: '#7BC74D' },
  { id: 'toad', name: 'Turbo Toad', short: 'Turbo Toad', colour: '#E5484D' },
];
export const visitor = (id: string): VisitorDef | undefined => VISITORS.find((v) => v.id === id);

export type Need = { item: string; colour?: number } | { wall: number } | { floor: string };
export interface Ask { id: string; visitor: VisitorId; /** Only this room will do. */ room?: string; needs: Need[] }

const [PINK, RED, ORANGE, YELLOW, GREEN, TEAL, BLUE, PURPLE, WHITE, BROWN] = COLOURS.map((_, i) => i);
const COLOUR_WORDS = ['pink', 'red', 'orange', 'yellow', 'green', 'teal', 'blue', 'purple', 'white', 'brown'];
/** What each wall paint is called, in the order of PAINTS. */
const PAINT_WORDS = ['pink', 'peach', 'yellow', 'pale green', 'pale blue', 'pale purple', 'cream', 'green', 'teal', 'orange', 'mint', 'purple'];
const it = (k: string, colour?: number): Need => (colour === undefined ? { item: k } : { item: k, colour });

const ask = (id: string, who: VisitorId, needs: Need[], room?: string): Ask => ({ id, visitor: who, needs, ...(room ? { room } : {}) });
/** An id is saved while its visitor waits, so never rename one. */
export const REQUESTS: Ask[] = [
  // One thing
  ask('lulu-teddy', 'lulu', [it('teddy')]),
  ask('lulu-pinkchair', 'lulu', [it('armchair', PINK)]),
  ask('barnaby-cake', 'barnaby', [it('cake')], 'kitchen'),
  ask('barnaby-oven', 'barnaby', [it('oven')], 'kitchen'),
  ask('bumble-flowers', 'bumble', [it('flowerbed')]),
  ask('bumble-yellow', 'bumble', [it('beanbag', YELLOW)]),
  ask('bolt-chair', 'bolt', [it('chair', BLUE)]),
  ask('wick-lamp', 'wick', [it('lamp')]),
  ask('wick-rug', 'wick', [it('rug', RED)]),
  ask('bobbin-books', 'bobbin', [it('bookshelf')]),
  ask('pebbling-plant', 'pebbling', [it('plant')]),
  ask('toad-bath', 'toad', [it('bath')], 'bathroom'),
  // Two things
  ask('lulu-bedlamp', 'lulu', [it('bed', PINK), it('lamp')], 'bedroom'),
  ask('lulu-soft', 'lulu', [it('sofa', PURPLE), { floor: 'carpet' }]),
  ask('barnaby-tea', 'barnaby', [it('table'), it('cake')], 'kitchen'),
  ask('barnaby-cold', 'barnaby', [it('fridge', BLUE), it('chair', RED)], 'kitchen'),
  ask('bumble-garden', 'bumble', [it('flowerbed', YELLOW), it('bench')], 'garden'),
  ask('bolt-telly', 'bolt', [it('armchair', BLUE), it('tv')], 'lounge'),
  ask('wick-glow', 'wick', [it('lights'), { wall: 9 }]),
  ask('bobbin-nook', 'bobbin', [it('bookshelf'), it('armchair', TEAL)]),
  ask('pebbling-green', 'pebbling', [it('tree'), { floor: 'grass' }]),
  ask('toad-splash', 'toad', [it('bath', GREEN), it('duck')], 'bathroom'),
  // Three things
  ask('lulu-dream', 'lulu', [it('bed', PINK), it('teddy', WHITE), { wall: 5 }], 'bedroom'),
  ask('barnaby-bakery', 'barnaby', [it('oven', RED), it('counter'), it('cake')], 'kitchen'),
  ask('barnaby-party', 'barnaby', [it('table', BROWN), it('chair', ORANGE), it('cake', PINK)]),
  ask('bumble-sunny', 'bumble', [it('tree'), it('birdbath'), { wall: 2 }], 'garden'),
  ask('bolt-workshop', 'bolt', [it('blocks', BLUE), it('drum'), it('clock')], 'playroom'),
  ask('wick-cosy', 'wick', [it('lamp', ORANGE), it('rug'), it('sofa')], 'lounge'),
  ask('bobbin-story', 'bobbin', [it('beanbag', TEAL), it('bookshelf'), it('picture')]),
  ask('pebbling-hill', 'pebbling', [it('slide', GREEN), it('tent'), { floor: 'grass' }], 'playroom'),
  ask('toad-pond', 'toad', [it('bath'), it('plant', GREEN), { wall: 4 }], 'bathroom'),
  ask('toad-garage', 'toad', [it('horse', RED), it('clock'), { floor: 'check' }]),
];
export const request = (id: string): Ask | undefined => REQUESTS.find((r) => r.id === id);

export interface Checked { met: boolean[]; stars: number }
const has = (r: Room, n: Need): boolean => ('item' in n ? r.items.some((p) => p.k === n.item && (n.colour === undefined || p.c === n.colour))
  : 'wall' in n ? r.wall.toLowerCase() === PAINTS[n.wall].toLowerCase() : r.floor === n.floor);

/** How much of a wish this room has in it: a star for each part, and always at least one. */
export function checkRequest(room: Room, req: Ask): Checked {
  const met = req.needs.map((n) => has(room, n));
  return { met, stars: Math.max(1, Math.min(3, met.filter(Boolean).length)) };
}

/** The room that suits a wish best: the one it is about, or whichever has most of it. `here` wins a draw. */
export function bestRoom(d: DreamSave, req: Ask, here: number): number {
  if (req.room) return ROOMS.findIndex((r) => r.id === req.room);
  let best = here, most = -1;
  for (const i of [here, ...d.rooms.map((_, j) => j)]) {
    const n = checkRequest(d.rooms[i], req).met.filter(Boolean).length;
    if (n > most) { most = n; best = i; }
  }
  return best;
}

const a = (w: string) => `${/^[aeiou]/.test(w) ? 'an' : 'a'} ${w}`;
/** Things that are more than one, or that sound wrong with "a". */
const PLAIN: Record<string, string> = { towels: 'some towels', blocks: 'some toy bricks', lights: 'a string of lanterns', cake: 'a cake for tea', tv: 'a telly' };
/** How a wish sounds out loud: "a pink bed", "blue walls". */
export function needWords(n: Need): string {
  if ('wall' in n) return `${PAINT_WORDS[n.wall]} walls`;
  if ('floor' in n) return a((FLOORS.find((f) => f.id === n.floor)?.name ?? 'new floor').toLowerCase()).replace(/^an? (.*tiles)$/, '$1');
  const name = item(n.item)!.name.toLowerCase();
  if (n.colour === undefined) return PLAIN[n.item] ?? a(name);
  return n.item === 'blocks' || n.item === 'towels' ? `some ${COLOUR_WORDS[n.colour]} ${name}` : a(`${COLOUR_WORDS[n.colour]} ${name}`);
}

/** What is said: "Lulu would love a pink bed and a lamp in the bedroom!" */
export function describe(req: Ask): string {
  const w = req.needs.map(needWords), list = w.length > 1 ? `${w.slice(0, -1).join(', ')} and ${w[w.length - 1]}` : w[0];
  const room = req.room && ROOMS.find((r) => r.id === req.room)?.name.toLowerCase();
  return `${visitor(req.visitor)!.short} would love ${list}${room ? ` in the ${room}` : ''}!`;
}

/** Twenty minutes between callers, or a new day. */
export const REST_MS = 20 * 60 * 1000;
/** Somebody new has a look round, and puts something in the house, before the very first caller. */
export const notYet = (d: DreamSave): boolean => !d.visitor && !d.lastGuest && !d.rooms.some((r) => r.items.length);
export function visitorDue(d: DreamSave, now: number, today: string): boolean {
  if (d.visitor) return false;
  if (!d.lastGuest) return true;
  return d.lastGuest.day !== today || now - d.lastGuest.at > REST_MS || now < d.lastGuest.at;
}

/**
 * Who calls next, and what for. Never one of the last five wishes; friends not met yet come first; nothing the house
 * has already got. `easy` (Little Helper) asks for one thing, and only in the room the child is in.
 */
export function pickRequest(d: DreamSave, easy: boolean, here: number, rng: () => number): Ask {
  const recent = new Set(d.lastAsks.slice(-5));
  // The first few callers ask for one thing, then two, so that it is easy to begin with
  const most = easy || d.guestBook.length < 2 ? 1 : d.guestBook.length < 4 ? 2 : 3;
  const open = (r: Ask) => !r.room || d.unlockedRooms.includes(r.room);
  const got = (r: Ask) => checkRequest(d.rooms[bestRoom(d, r, here)], r).met.every(Boolean);
  const steps: ((r: Ask) => boolean)[] = [
    (r) => open(r) && !recent.has(r.id),
    (r) => r.needs.length <= most,
    (r) => !easy || !r.room || r.room === ROOMS[here].id,
    (r) => !got(r),
    (r) => !d.guestBook.includes(r.visitor),
  ];
  let list = REQUESTS;
  // Each rule narrows the list, unless that would leave nobody at all
  for (const f of steps) { const next = list.filter(f); if (next.length) list = next; }
  return list[Math.floor(rng() * list.length) % list.length];
}

/** Somebody rings the bell. */
export function invite(d: DreamSave, req: Ask, here: number, today: string, easy = false): VisitorState {
  return (d.visitor = { id: req.visitor, room: req.room ?? (easy ? ROOMS[here].id : ''), ask: req.id, day: today });
}

/** They have seen their room and gone home happy. Returns what that earns. */
export function goodbye(d: DreamSave, room: number, now: number, today: string): { stars: number; coins: number; all: boolean; name: string } {
  const req = d.visitor && request(d.visitor.ask), v = req && visitor(req.visitor);
  if (!req || !v) { d.visitor = null; return { stars: 1, coins: 0, all: false, name: '' }; }
  const c = checkRequest(d.rooms[room], req), all = c.met.every(Boolean), stars = all ? c.stars : 1;
  d.visitor = null;
  d.lastGuest = { at: now, day: today };
  d.lastAsks = [...d.lastAsks, req.id].slice(-5);
  if (!d.guestBook.includes(v.id)) d.guestBook.push(v.id);
  return { stars, coins: 3 + stars, all, name: v.short };
}
