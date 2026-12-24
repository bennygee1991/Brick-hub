/**
 * The Prize Counter's prizes. Every one is on show with its price, and the child picks the one they
 * want: nothing here is ever a surprise, on offer for a while, or picked by chance.
 */
import { PAL } from '../../core/palette';
import { dayKey, touchProgress, type Child } from '../../family/family';
import { PRIZE_ART } from './prizeArt';
import { arcadeOf, tokensOf } from './state';
import type { CabinetId } from './cabinets';

export type PrizeKind = 'sticker' | 'shelf' | 'garden' | 'penny-hat' | 'wrap';
export interface Prize {
  id: string;
  name: string;
  /** What Penny says when it comes forward. */
  say: string;
  price: number;
  kind: PrizeKind;
  art: string;
  /** On Ezra's counter too, which is shorter. */
  ezra?: boolean;
  /** A wrap's colour. */
  colour?: string;
}

const P = (id: string, name: string, say: string, price: number, kind: PrizeKind, ezra = false, colour?: string): Prize => ({ id, name, say, price, kind, art: PRIZE_ART[id], ...(ezra ? { ezra } : {}), ...(colour ? { colour } : {}) });

export const PRIZES: Prize[] = [
  P('star-sticker', 'Starry sticker', 'A twinkly star for your Sticker Book.', 10, 'sticker', true),
  P('duck-sticker', 'Splashy duck sticker', 'A splashy duck for your Sticker Book.', 10, 'sticker', true),
  P('rainbow-sticker', 'Rainbow sticker', 'A bright rainbow for your Sticker Book.', 10, 'sticker', true),
  P('fish-sticker', 'Fishy sticker', 'A fine fish for your Sticker Book.', 10, 'sticker', true),
  P('racer-sticker', 'Racer sticker', 'A speedy car for your Sticker Book.', 10, 'sticker'),
  P('joke-sticker', 'Moustache sticker', 'A very grand moustache for your Sticker Book.', 10, 'sticker'),
  P('top-hat', 'Top hat', 'A tall top hat for me to wear!', 20, 'penny-hat', true),
  P('sun-hat', 'Sun hat', 'A sunny straw hat for me to wear!', 20, 'penny-hat'),
  P('bobble-hat', 'Bobble hat', 'A cosy bobble hat for me to wear!', 20, 'penny-hat', true),
  P('flower-crown', 'Flower crown', 'A crown of flowers for me to wear!', 20, 'penny-hat'),
  P('teal-wrap', 'Teal wrap', 'A teal wrap. Pick a cabinet to dress up!', 25, 'wrap', true, PAL.teal),
  P('lilac-wrap', 'Lilac wrap', 'A lilac wrap. Pick a cabinet to dress up!', 25, 'wrap', false, PAL.lilac),
  P('sunny-wrap', 'Sunny wrap', 'A sunny wrap. Pick a cabinet to dress up!', 25, 'wrap', false, PAL.yellow),
  P('mint-wrap', 'Mint wrap', 'A minty wrap. Pick a cabinet to dress up!', 25, 'wrap', false, PAL.mint),
  P('toy-duck', 'Toy duck', 'A toy duck for your classroom shelf.', 35, 'shelf', true),
  P('toy-frog', 'Bubble frog', 'Bubbles the frog, for your classroom shelf.', 35, 'shelf', true),
  P('toy-racer', 'Toy racer', 'A little racer for your classroom shelf.', 40, 'shelf', true),
  P('toy-pinball', 'Mini pinball', 'A tiny pinball table for your classroom shelf.', 40, 'shelf'),
  P('toy-claw', 'Mini claw machine', 'A tiny claw machine for your classroom shelf.', 45, 'shelf'),
  P('toy-professor', 'Professor Puzzlebox', 'A little Professor Puzzlebox for your classroom shelf.', 45, 'shelf'),
  P('sweet-bench', 'Sweet-jar bench', 'A sweet-jar bench for your Brick Town.', 50, 'garden'),
  P('penny-statue', 'Penny statue', 'A statue of me, for your Brick Town!', 55, 'garden', true),
  P('duck-pond', 'Duck pond', 'A duck pond for your Brick Town.', 60, 'garden', true),
  P('bulb-arch', 'Bulb arch', 'A twinkling arch for your Brick Town.', 60, 'garden'),
];

export const prizeById = (id: string): Prize | undefined => PRIZES.find((p) => p.id === id);
export const prizesFor = (young: boolean): Prize[] => (young ? PRIZES.filter((p) => p.ezra) : PRIZES);
/** A prize's sticker, in the arcade's page of the Sticker Book. */
export const prizeSticker = (id: string): string => `arcade:${id}`;

export const owned = (c: Child, id: string): boolean => !!arcadeOf(c).prizes?.[id];
export const ownedOf = (c: Child, kind: PrizeKind): Prize[] => PRIZES.filter((p) => p.kind === kind && owned(c, p.id));

/** Pays for a prize, once. False, with nothing taken, if it is theirs already or the jar hasn't enough. */
export function buyPrize(c: Child, id: string, now = new Date()): boolean {
  const p = prizeById(id), st = arcadeOf(c);
  if (!p || owned(c, id) || tokensOf(c) < p.price) return false;
  st.spent = (st.spent ?? 0) + p.price;
  (st.prizes ??= {})[id] = dayKey(now);
  touchProgress(c.key);
  return true;
}

/** Penny wears a hat they have won, or her own cap again. */
export function wearHat(c: Child, id: string | null): void {
  const st = arcadeOf(c);
  if (id && prizeById(id)?.kind === 'penny-hat' && owned(c, id)) st.hat = id;
  else delete st.hat;
  touchProgress(c.key);
}

/** Dresses a cabinet in a wrap. Each wrap dresses one at a time; null takes it off. */
export function wrapCabinet(c: Child, id: string, cab: CabinetId | null): void {
  const st = arcadeOf(c), on = { ...st.wraps };
  if (prizeById(id)?.kind !== 'wrap' || !owned(c, id)) return;
  for (const k of Object.keys(on)) if (on[k] === id) delete on[k];
  if (cab) on[cab] = id;
  st.wraps = on;
  touchProgress(c.key);
}
/** The colour a cabinet is dressed in, or its own. */
export const cabinetColour = (c: Child, cab: { id: CabinetId; colour: string }): string => prizeById(arcadeOf(c).wraps?.[cab.id] ?? '')?.colour ?? cab.colour;
