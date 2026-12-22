/**
 * Pebbling Wishes: a few small things to do each day. A wish waits as long as
 * it likes, and nobody is ever sad about one. No screen in here.
 */
import { floorOpen, type BuildingKind, type Crop, type HollowState, type Pebbling, type TaskKind } from './sim';
import { rng } from './world';

export type WishTool = 'look' | 'dig' | 'build' | 'farm' | 'tidy' | null;
export interface Wish {
  id: string;
  /** What has to happen: something built, a job done, or a tap. */
  key: `build:${BuildingKind}` | `do:${TaskKind}` | 'friend' | 'tree' | 'treasure' | 'gem' | `tap:${'pebbling' | 'glow' | 'toasty' | 'lumen'}`;
  /** It has to be this very Pebbling. */
  own?: boolean;
  say(name: string): string;
  open(s: HollowState): boolean;
  coins: number;
  /** The tool that helps, and what to pick with it. */
  tool: WishTool; pick?: BuildingKind | Crop;
}
const always = () => true;
const built = (s: HollowState, k: BuildingKind) => s.buildings.some((b) => b.kind === k && b.built);
const make = (kind: BuildingKind, what: string, open: (s: HollowState) => boolean = always, coins = 3): Wish =>
  ({ id: kind, key: `build:${kind}`, say: (n) => `${n} would love ${what}. Shall we build one?`, open, coins, tool: 'build', pick: kind });

export const WISHES: Wish[] = [
  make('lamp', 'a new lamp to read by'),
  make('rug', 'a soft new rug'),
  make('table', 'a new snack table'),
  make('toybox', 'another toy box'),
  make('bed', 'a new bed for a friend'),
  make('kitchen', 'a new kitchen to cook in', always, 4),
  make('stove', 'a new warm stove', always, 4),
  make('shroomlamp', 'a pink mushroom lamp', (s) => floorOpen(s, 3)),
  make('pipe', 'one more warm pipe', (s) => floorOpen(s, 4) && built(s, 'pool')),
  make('crystallamp', 'a sparkly crystal lamp', (s) => floorOpen(s, 5), 4),
  { id: 'berries', key: 'do:harvest', say: (n) => `${n} wants fresh snacks for tea. Is there something to pick?`, open: always, coins: 2, tool: 'farm', pick: 'snacks' },
  { id: 'snack', key: 'do:eat', own: true, say: (n) => `${n} is dreaming of a tasty snack.`, open: always, coins: 2, tool: 'farm', pick: 'snacks' },
  { id: 'nap', key: 'do:sleep', own: true, say: (n) => `${n} would love a cosy nap.`, open: always, coins: 2, tool: null },
  { id: 'play', key: 'do:play', own: true, say: (n) => `${n} wants to play with the toys.`, open: (s) => built(s, 'toybox'), coins: 2, tool: null },
  { id: 'bounce', key: 'do:bounce', own: true, say: (n) => `${n} wants a bounce on a cap. Boing!`, open: (s) => built(s, 'cap'), coins: 2, tool: 'look' },
  { id: 'bath', key: 'do:bathe', own: true, say: (n) => `${n} would love a splash in the warm pool.`, open: (s) => built(s, 'pool'), coins: 2, tool: null },
  { id: 'dig', key: 'do:dig', own: true, say: (n) => `${n} wants to dig a new tunnel with you.`, open: always, coins: 3, tool: 'dig' },
  { id: 'plant', key: 'do:plant', own: true, say: (n) => `${n} wants to plant something with you.`, open: always, coins: 3, tool: 'farm', pick: 'snacks' },
  { id: 'tidy', key: 'do:tidy', say: (n) => `${n} likes things neat. Can we sweep up some mud?`, open: (s) => s.mode === 'keeper' && s.items.some((i) => i.kind === 'mess'), coins: 2, tool: 'tidy' },
  { id: 'friend', key: 'friend', say: (n) => `${n} would love a new friend. A spare bed brings one!`, open: (s) => s.pebblings.length < 20, coins: 4, tool: 'build', pick: 'bed' },
  { id: 'tree', key: 'tree', say: (n) => `${n} wants to see a tree grow big and tall.`, open: always, coins: 4, tool: 'farm', pick: 'tree' },
  { id: 'treasure', key: 'treasure', say: (n) => `${n} wants to find a buried treasure. Look for a twinkle!`, open: (s) => s.treasureAt.size > 0 && s.goal >= 7, coins: 4, tool: 'dig' },
  { id: 'gem', key: 'gem', say: (n) => `${n} would love to see a sparkly gem. Dig up a crystal!`, open: (s) => s.flags.caves, coins: 3, tool: 'dig' },
  { id: 'hello', key: 'tap:pebbling', own: true, say: (n) => `${n} just wanted to say hello!`, open: always, coins: 2, tool: 'look' },
  { id: 'glow', key: 'tap:glow', say: (n) => `${n} loves the Glow Stone. Tap it, down by the lake!`, open: (s) => s.flags.lake, coins: 2, tool: 'look' },
  { id: 'toasty', key: 'tap:toasty', say: (n) => `${n} wonders if Toasty is awake yet. Give him a tap!`, open: (s) => s.flags.toasty, coins: 2, tool: 'look' },
];
export const wish = (id: string) => WISHES.find((w) => w.id === id);
/** From here on in the goals, wishes begin: the first chapter is busy enough. */
export const WISHES_FROM = 7;
export const A_DAY = 3;

/** Tops the wishes up to three, once each new day. `day` is the real date, such as 2026-12-22. */
export function newWishes(s: HollowState, day: string): void {
  if (s.wishDay === day || s.goal < WISHES_FROM) return;
  s.wishDay = day;
  let h = s.seed ^ 0x3157;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const r = rng(h);
  const shuffle = <T>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Ones without a sticker yet come first
  const pool = shuffle(WISHES.filter((w) => w.open(s) && !s.wishes.some((q) => q.id === w.id))).sort((a, b) => Number(s.stickers.includes(a.id)) - Number(s.stickers.includes(b.id)));
  const who = shuffle(s.pebblings.filter((p) => !s.wishes.some((q) => q.who === p.id)));
  while (s.wishes.length < A_DAY && pool.length && who.length) s.wishes.push({ who: who.pop()!.id, id: pool.shift()!.id, made: day });
}

/** Something happened in the Hollow: if somebody was wishing for it, their wish comes true (once). */
export function wishDone(s: HollowState, key: Wish['key'], p?: Pebbling): boolean {
  const i = s.wishes.findIndex((q) => { const w = wish(q.id); return w?.key === key && (!w.own || q.who === p?.id); });
  if (i < 0) return false;
  const [q] = s.wishes.splice(i, 1);
  if (!s.stickers.includes(q.id)) s.stickers.push(q.id);
  s.events.push({ type: 'wish', n: q.who, text: q.id });
  return true;
}
