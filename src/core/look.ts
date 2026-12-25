/**
 * How each child's character looks, beyond its animal and main colour: a
 * second colour, a face, a personality (how it moves) and the clothes it
 * wears. Clothes are bought with game coins at the Outfit Shop and kept in
 * the child's wardrobe; a few come free. Faces, colours and personalities
 * are always free.
 *
 * Everything here is plain data, so it saves, syncs between the family's
 * tablets and travels to the other tablets in a short line of text
 * (`packLook`), which the home server checks and the receiver reads safely.
 */
import { spendCoins } from './rewards';
import { commit } from './state';
import type { Profile } from './types';

export type Slot = 'hat' | 'top' | 'shoes' | 'glasses' | 'extra';
export const SLOTS: Slot[] = ['hat', 'top', 'shoes', 'glasses', 'extra'];

export type EyeId = 'round' | 'happy' | 'sparkle' | 'sleepy' | 'wink';
export type MouthId = 'smile' | 'grin' | 'ooh' | 'tongue' | 'cat';
export type MoodId = 'bouncy' | 'chilled' | 'cheeky' | 'dancer' | 'brave' | 'sporty';

export const EYES: { id: EyeId; name: string }[] = [
  { id: 'round', name: 'Bright eyes' }, { id: 'happy', name: 'Happy eyes' }, { id: 'sparkle', name: 'Sparkly eyes' },
  { id: 'sleepy', name: 'Sleepy eyes' }, { id: 'wink', name: 'Wink' },
];
export const MOUTHS: { id: MouthId; name: string }[] = [
  { id: 'smile', name: 'Smile' }, { id: 'grin', name: 'Big grin' }, { id: 'ooh', name: 'Ooh!' },
  { id: 'tongue', name: 'Cheeky tongue' }, { id: 'cat', name: 'Cat smile' },
];
/** Personalities: how the character stands about, and its own special move. */
export const MOODS: { id: MoodId; name: string; move: string }[] = [
  { id: 'bouncy', name: 'Bouncy', move: 'Big spinning jump' },
  { id: 'chilled', name: 'Chilled', move: 'Cool lean and spin' },
  { id: 'cheeky', name: 'Cheeky', move: 'Giggly wiggle' },
  { id: 'dancer', name: 'Dancer', move: 'Happy dance' },
  { id: 'brave', name: 'Brave', move: 'Hero pose' },
  { id: 'sporty', name: 'Sporty', move: 'Star jumps' },
];

export interface OutfitItem {
  id: string;
  slot: Slot;
  name: string;
  /** Coins at the Outfit Shop; 0 = everyone has it. */
  price: number;
  /** Starting colour. */
  colour: string;
  /** Can the child repaint it? (A gold crown stays gold.) */
  paint: boolean;
  /** Given for something the child did, never sold. */
  won?: boolean;
}

const I = (slot: Slot, id: string, name: string, price: number, colour: string, paint = true): OutfitItem => ({ id, slot, name, price, colour, paint });

/** Every piece of clothing, in shop order. All original designs, no brands. */
export const OUTFITS: OutfitItem[] = [
  I('hat', 'cap', 'Cap', 0, '#E5484D'),
  I('hat', 'beanie', 'Bobble hat', 15, '#3BA7E8'),
  I('hat', 'bow', 'Big bow', 15, '#F2729B'),
  I('hat', 'sunhat', 'Sun hat', 20, '#FFD84D'),
  I('hat', 'hardhat', 'Builder hat', 25, '#F5A524'),
  I('hat', 'chef', 'Chef hat', 30, '#FFFFFF', false),
  I('hat', 'explorer', 'Explorer hat', 35, '#C8A46A'),
  I('hat', 'headphones', 'Headphones', 35, '#8B5CF6'),
  I('hat', 'flowers', 'Flower crown', 40, '#F2729B'),
  I('hat', 'tophat', 'Top hat', 45, '#2F3B52'),
  I('hat', 'wizard', 'Wizard hat', 50, '#5B4BC4'),
  I('hat', 'crown', 'Crown', 60, '#FFD84D', false),
  I('hat', 'helmet', 'Space helmet', 80, '#FFFFFF', false),
  // Clickety Junction's Driver's Caps, given for moving up to the lever and then the full cab
  { ...I('hat', 'levercap', 'Lever cap', 100, '#3BA7E8', false), won: true },
  { ...I('hat', 'cabcap', 'Full cab cap', 100, '#E5484D', false), won: true },

  // The Discovery Museum's Explorer hat: teal, then a silver band, then a gold one
  { ...I('hat', 'museumhat', 'Museum hat', 100, '#2EC4B6', false), won: true },
  { ...I('hat', 'museumhat2', 'Silver museum hat', 100, '#2EC4B6', false), won: true },
  { ...I('hat', 'museumhat3', 'Gold museum hat', 100, '#2EC4B6', false), won: true },

  I('top', 'tshirt', 'T-shirt', 0, '#3BA7E8'),
  I('top', 'stripes', 'Stripy jumper', 15, '#E5484D'),
  I('top', 'raincoat', 'Raincoat', 25, '#FFD84D'),
  I('top', 'hoodie', 'Hoodie', 30, '#7BC74D'),
  I('top', 'jersey', 'Football shirt', 30, '#F5A524'),
  I('top', 'dungarees', 'Dungarees', 35, '#4A78C2'),
  I('top', 'tutu', 'Tutu', 35, '#F7A8C8'),
  I('top', 'labcoat', 'Scientist coat', 40, '#FFFFFF', false),
  I('top', 'hero', 'Hero suit', 60, '#E5484D'),
  I('top', 'knight', 'Knight armour', 80, '#B8C2CC', false),
  I('top', 'spacesuit', 'Space suit', 90, '#F4F6FA', false),

  I('shoes', 'trainers', 'Trainers', 0, '#FFFFFF'),
  I('shoes', 'wellies', 'Wellies', 15, '#7BC74D'),
  I('shoes', 'boots', 'Boots', 25, '#8A5A3B'),
  I('shoes', 'skates', 'Roller skates', 50, '#F2729B'),

  I('glasses', 'specs', 'Round glasses', 15, '#2F3B52'),
  I('glasses', 'shades', 'Sunglasses', 20, '#2F3B52'),
  I('glasses', 'goggles', 'Goggles', 25, '#F5A524'),
  I('glasses', 'stars', 'Star glasses', 30, '#F2729B'),

  I('extra', 'scarf', 'Scarf', 15, '#E5484D'),
  I('extra', 'bowtie', 'Bow tie', 15, '#8B5CF6'),
  I('extra', 'backpack', 'Backpack', 20, '#F5A524'),
  I('extra', 'cape', 'Cape', 40, '#8B5CF6'),
  I('extra', 'wings', 'Fairy wings', 50, '#C9A7FF'),
  I('extra', 'jetpack', 'Jetpack', 90, '#94A3B8', false),
];

/** Colours clothes can be painted (and the second fur colour). */
export const OUTFIT_PAINTS = [
  '#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#2EC4B6', '#3BA7E8',
  '#4A78C2', '#8B5CF6', '#C9A7FF', '#F2729B', '#F7A8C8', '#FFFFFF',
  '#C8A46A', '#8A5A3B', '#94A3B8', '#2F3B52',
];

export const outfit = (id: string): OutfitItem | undefined => OUTFITS.find((o) => o.id === id);

export interface Worn { id: string; c: string }
export interface Look {
  /** Second colour: belly, muzzle and ear insides (missing = the animal's own). */
  accent?: string;
  eyes: EyeId;
  mouth: MouthId;
  freckles: boolean;
  mood: MoodId;
  hat?: Worn;
  top?: Worn;
  shoes?: Worn;
  glasses?: Worn;
  extra?: Worn;
}

export const DEFAULT_LOOK: Readonly<Look> = { eyes: 'round', mouth: 'smile', freckles: false, mood: 'bouncy' };

const HEX = /^#[0-9a-fA-F]{6}$/;
const pick = <T extends string>(v: unknown, ok: readonly { id: T }[], fallback: T): T => (ok.some((o) => o.id === v) ? v as T : fallback);

/** A safe, complete look from anything (an old save, another tablet's message). */
export function cleanLook(raw: unknown): Look {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const out: Look = {
    eyes: pick(r.eyes, EYES, 'round'),
    mouth: pick(r.mouth, MOUTHS, 'smile'),
    freckles: r.freckles === true,
    mood: pick(r.mood, MOODS, 'bouncy'),
  };
  if (typeof r.accent === 'string' && HEX.test(r.accent)) out.accent = r.accent;
  for (const s of SLOTS) {
    const w = r[s] as Partial<Worn> | undefined;
    const item = w && typeof w.id === 'string' ? outfit(w.id) : undefined;
    if (item && item.slot === s) out[s] = { id: item.id, c: item.paint && typeof w!.c === 'string' && HEX.test(w!.c) ? w!.c : item.colour };
  }
  return out;
}

/** The child's look (a fresh default for players made before looks existed). */
export function lookOf(p: Pick<Profile, 'look'>): Look {
  return cleanLook(p.look);
}

/** Free clothes everyone has. */
export const STARTERS = OUTFITS.filter((o) => o.price === 0).map((o) => o.id);

export function owns(p: Pick<Profile, 'wardrobe'>, id: string): boolean {
  return STARTERS.includes(id) || !!p.wardrobe?.includes(id);
}

export type BuyResult = 'bought' | 'owned' | 'coins' | 'unknown';

/** Buy a piece of clothing with coins. It goes in the wardrobe (and is not worn until chosen). */
export function buyOutfit(p: Profile, id: string): BuyResult {
  const item = outfit(id);
  if (!item || (item.won && !owns(p, id))) return 'unknown';
  if (owns(p, id)) return 'owned';
  if (!spendCoins(item.price, p)) return 'coins';
  (p.wardrobe ??= []).push(id);
  commit();
  return 'bought';
}

/** A Driver's Cap from Clickety Junction. It goes in the wardrobe, and on their head if no other hat is there. */
export function giveDriverCap(p: Profile, stage: number): void {
  const id = stage >= 3 ? 'cabcap' : 'levercap';
  if (!owns(p, id)) (p.wardrobe ??= []).push(id);
  const look = lookOf(p);
  if (!look.hat || look.hat.id === 'levercap') { wear(look, p, 'hat', id); saveLook(p, look); } else commit();
}

/** The museum hats a rank brings (Explorer, then Senior and Head Explorer, then Curator). Returns the new one, if any. */
export const MUSEUM_HATS = ['museumhat', 'museumhat2', 'museumhat3'];
export function giveMuseumHat(p: Profile, rank: number): string | null {
  const n = rank >= 4 ? 3 : rank >= 2 ? 2 : rank >= 1 ? 1 : 0;
  const fresh = MUSEUM_HATS.slice(0, n).filter((id) => !owns(p, id));
  if (!fresh.length) return null;
  (p.wardrobe ??= []).push(...fresh);
  const best = fresh[fresh.length - 1], look = lookOf(p);
  if (!look.hat || MUSEUM_HATS.includes(look.hat.id)) { wear(look, p, 'hat', best); saveLook(p, look); } else commit();
  return best;
}

/** Put on (or with null, take off) something already owned; anything else is refused. */
export function wear(look: Look, p: Pick<Profile, 'wardrobe'>, slot: Slot, id: string | null, colour?: string): boolean {
  if (id === null) { delete look[slot]; return true; }
  const item = outfit(id);
  if (!item || item.slot !== slot || !owns(p, id)) return false;
  const c = item.paint && colour && HEX.test(colour) ? colour : look[slot]?.id === id ? look[slot]!.c : item.colour;
  look[slot] = { id, c };
  return true;
}

/** Save a look on the player. */
export function saveLook(p: Profile, look: Look): void {
  const clean = cleanLook(look);
  // Only what they own can be saved as worn
  for (const s of SLOTS) if (clean[s] && !owns(p, clean[s]!.id)) delete clean[s];
  p.look = clean;
  commit();
}

// ---------------------------------------------------------------- sent to the other tablets

/** A short line of text for the other tablets, e.g. "e:happy;m:grin;p:dancer;h:cap.E5484D". */
export function packLook(look: Look): string {
  const parts = [`e:${look.eyes}`, `m:${look.mouth}`, `p:${look.mood}`];
  if (look.freckles) parts.push('f:1');
  if (look.accent) parts.push(`a:${look.accent.slice(1)}`);
  const key: Record<Slot, string> = { hat: 'h', top: 't', shoes: 's', glasses: 'g', extra: 'x' };
  for (const s of SLOTS) { const w = look[s]; if (w) parts.push(`${key[s]}:${w.id}.${w.c.slice(1)}`); }
  return parts.join(';');
}

/** Read another tablet's line (anything odd is dropped). */
export function unpackLook(text: unknown): Look {
  if (typeof text !== 'string' || text.length > 200) return { ...DEFAULT_LOOK };
  const r: Record<string, unknown> = {};
  const slot: Record<string, Slot> = { h: 'hat', t: 'top', s: 'shoes', g: 'glasses', x: 'extra' };
  for (const part of text.split(';')) {
    const [k, v] = part.split(':');
    if (!v) continue;
    if (k === 'e') r.eyes = v; else if (k === 'm') r.mouth = v; else if (k === 'p') r.mood = v;
    else if (k === 'f') r.freckles = v === '1';
    else if (k === 'a') r.accent = `#${v}`;
    else if (slot[k]) { const [id, c] = v.split('.'); r[slot[k]] = { id, c: `#${c}` }; }
  }
  return cleanLook(r);
}

/** What the home server lets through (the receiver checks each part again). */
export const PACKED_LOOK = /^[a-z0-9:;.]{0,200}$/i;
