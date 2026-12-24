/**
 * The Town Shop: decorations bought with coins and placed on real spots in
 * the village. Each player has their own (profile.shop).
 */
import { spendCoins } from '../core/rewards';
import { commit } from '../core/state';
import type { Profile, ShopItem } from '../core/types';

export interface ShopEntry { id: string; name: string; price: number }

export const SHOP: ShopEntry[] = [
  { id: 'tree', name: 'Tree', price: 15 },
  { id: 'flowers', name: 'Flower bed', price: 15 },
  { id: 'bench', name: 'Bench', price: 20 },
  { id: 'balloons', name: 'Balloon arch', price: 35 },
  { id: 'fountain', name: 'Little fountain', price: 50 },
  { id: 'snowman', name: 'Snowman', price: 40 },
  { id: 'rainbow', name: 'Rainbow', price: 90 },
  { id: 'carousel', name: 'Carousel', price: 120 },
  { id: 'bigwheel', name: 'Big wheel', price: 150 },
  { id: 'castle', name: 'Castle', price: 200 },
];

/** Pieces chosen at the Learning Arcade's Prize Counter. They come as gifts, and are never for sale here. */
export const ARCADE_PIECES = ['sweet-bench', 'penny-statue', 'duck-pond', 'bulb-arch'];

/** Old Brick Town shop names → new ids. */
const ALIASES: Record<string, string> = {
  trees: 'tree', flower: 'flowers', flowerbed: 'flowers', garden: 'flowers', seat: 'bench',
  balloon: 'balloons', ferris: 'bigwheel', ferriswheel: 'bigwheel', wheel: 'bigwheel', 'big wheel': 'bigwheel',
  merrygoround: 'carousel', 'merry-go-round': 'carousel', castles: 'castle', rainbows: 'rainbow', snow: 'snowman',
};
export function normaliseItemId(id: string): string {
  const k = id.toLowerCase().trim();
  if (ARCADE_PIECES.includes(k)) return k;
  const squashed = k.replace(/[^a-z]/g, '');
  return SHOP.some((s) => s.id === k) ? k : ALIASES[k] ?? ALIASES[squashed] ?? (SHOP.some((s) => s.id === squashed) ? squashed : k);
}
export const shopEntry = (id: string) => SHOP.find((s) => s.id === normaliseItemId(id));

/** Spots where decorations can stand: along the streets, the park and over the river. */
export const DECO_SPOTS: Record<string, [number, number]> = Object.fromEntries([
  [-31, -3], [-22.5, -3.4], [-13.5, 3.6], [-4.5, -11], [4.5, -11], [13.5, 3.6], [22.5, -3.4], [31, -3],
  [-31, 4], [-22.5, 4.2], [22.5, 4.2], [31, 4], [-8, -21], [-4, -24], [4, -24], [8, -21],
  [-18, 22.5], [-6, 23], [6, 23], [18, 22.5], [-30, 22], [30, 22], [-6, 33], [6, 33],
].map(([x, z], i) => [`d${i}`, [x, z] as [number, number]]));

export function freeSpots(p: Profile): string[] {
  const used = new Set(p.shop.map((s) => s.spot).filter(Boolean));
  return Object.keys(DECO_SPOTS).filter((s) => !used.has(s));
}

/** Old items carried over from the prototype have no spot yet; give them one. */
export function placeUnplaced(p: Profile): void {
  let changed = false;
  for (const item of p.shop) {
    item.id = normaliseItemId(item.id);
    if (!item.spot) { const f = freeSpots(p)[0]; if (f) { item.spot = f; changed = true; } }
  }
  if (changed) commit();
}

/** Puts out any garden piece they have chosen in the arcade and don't have yet. It can be moved like anything else. */
export function placePrizes(p: Profile, prizes: Record<string, string> | undefined): void {
  let changed = false;
  for (const id of ARCADE_PIECES) {
    if (!prizes?.[id] || p.shop.some((s) => s.id === id)) continue;
    const spot = freeSpots(p)[0];
    if (spot) { p.shop.push({ id, spot }); changed = true; }
  }
  if (changed) commit();
}

export function buy(p: Profile, id: string): ShopItem | null {
  const e = shopEntry(id);
  const spot = freeSpots(p)[0];
  if (!e || !spot) return null;
  if (!spendCoins(e.price, p)) return null;
  const item: ShopItem = { id: e.id, spot };
  p.shop.push(item);
  commit();
  return item;
}

export function moveItem(p: Profile, item: ShopItem, spot: string): boolean {
  if (!(spot in DECO_SPOTS)) return false;
  if (p.shop.some((s) => s !== item && s.spot === spot)) return false;
  item.spot = spot;
  commit();
  return true;
}
