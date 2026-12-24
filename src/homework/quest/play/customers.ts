/** Who comes to the Market Stall, and what they buy. All drawn in code, all our own. */
import { PAL } from '../../../core/palette';
import { customerPic, shopPic } from '../blender';
import { int, pick, shuffle, type Rng } from '../questKit';

const K = PAL.ink, S = `stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (b: string, box = '0 0 80 90') => `<svg viewBox="${box}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const eyes = `<circle cx="31" cy="38" r="3.4" fill="${K}"/><circle cx="49" cy="38" r="3.4" fill="${K}"/>`, smile = `<path d="M34 50c4 4 8 4 12 0" fill="none" ${S}/>`, nose = (c: string = K) => `<ellipse cx="40" cy="45" rx="4" ry="3" fill="${c}"/>`;
const body = (c: string, top: string) => `<path d="M14 90c0-22 10-31 26-31s26 9 26 31z" fill="${c}" ${S}/><path d="M22 90V72c4-6 10-9 18-9s14 3 18 9v18z" fill="${top}" ${S}/>`;
const head = (c: string) => `<circle cx="40" cy="40" r="22" fill="${c}" ${S}/>`;
const ears = (d: string, c: string) => `<path d="${d}" fill="${c}" ${S}/>`;

export interface Customer { name: string; art: string }
export const CUSTOMERS: Customer[] = [
  { name: 'Rabbit', art: svg(customerPic('rabbit', `${ears('M27 24C20 4 28-2 33 20zM53 24C60 4 52-2 47 20z', PAL.sand)}${body(PAL.sand, PAL.blue)}${head(PAL.sand)}${eyes}${nose(PAL.pink)}${smile}`), '0 -4 80 94') },
  { name: 'Hedgehog', art: svg(customerPic('hedgehog', `<path d="M12 48l-6-8 8-4-4-10 10-1 0-10 10 4 5-9 7 7 8-7 4 9 10-3 1 10 10 2-4 9 7 5-6 7z" fill="${PAL.wood}" ${S}/>${body(PAL.oak, PAL.leaf)}<circle cx="40" cy="43" r="18" fill="${PAL.oak}" ${S}/>${eyes}${nose()}${smile}`)) },
  { name: 'Duck', art: svg(customerPic('duck', `${body(PAL.yellow, PAL.teal)}${head(PAL.yellow)}<path d="M36 18c-2-10 6-12 8-3z" fill="${PAL.yellow}" ${S}/>${eyes}<path d="M28 46q12-6 24 0-12 10-24 0z" fill="${PAL.orange}" ${S}/>`)) },
  { name: 'Mouse', art: svg(customerPic('mouse', `<circle cx="20" cy="21" r="12" fill="${PAL.silver}" ${S}/><circle cx="60" cy="21" r="12" fill="${PAL.silver}" ${S}/><circle cx="20" cy="21" r="6" fill="${PAL.pink}"/><circle cx="60" cy="21" r="6" fill="${PAL.pink}"/>${body(PAL.silver, PAL.purple)}${head(PAL.silver)}${eyes}${nose(PAL.pink)}${smile}`)) },
  { name: 'Frog', art: svg(customerPic('frog', `${body(PAL.green, PAL.orange)}${head(PAL.green)}<circle cx="27" cy="22" r="10" fill="${PAL.green}" ${S}/><circle cx="53" cy="22" r="10" fill="${PAL.green}" ${S}/><circle cx="27" cy="22" r="4" fill="${K}"/><circle cx="53" cy="22" r="4" fill="${K}"/><path d="M27 44q13 12 26 0" fill="none" ${S}/>`)) },
  { name: 'Bear', art: svg(customerPic('bear', `<circle cx="21" cy="22" r="9" fill="${PAL.wood}" ${S}/><circle cx="59" cy="22" r="9" fill="${PAL.wood}" ${S}/>${body(PAL.wood, PAL.red)}${head(PAL.wood)}<ellipse cx="40" cy="48" rx="11" ry="9" fill="${PAL.sand}"/>${eyes}${nose()}${smile}`)) },
  { name: 'Cat', art: svg(customerPic('cat', `${ears('M20 28L18 8l16 10zM60 28l2-20-16 10z', PAL.slate)}${body(PAL.slate, PAL.yellow)}${head(PAL.slate)}<circle cx="31" cy="38" r="5.5" fill="${PAL.white}"/><circle cx="49" cy="38" r="5.5" fill="${PAL.white}"/>${eyes}${nose(PAL.pink)}${smile}`)) },
  { name: 'Lamb', art: svg(customerPic('lamb', `${body(PAL.cream, PAL.pink)}<path d="M20 34a8 8 0 0 1 6-14 10 10 0 0 1 14-6 10 10 0 0 1 14 6 8 8 0 0 1 6 14z" fill="${PAL.white}" ${S}/><path d="M18 40l-12-4 8 12zM62 40l12-4-8 12z" fill="${PAL.peach}" ${S}/><path d="M22 32h36v12c0 24-36 24-36 0z" fill="${PAL.peach}" ${S}/>${eyes}${nose()}<path d="M35 51c3 3 7 3 10 0" fill="none" ${S}/>`)) },
];

export interface Item { name: string; art: string }
const PIC: Record<string, string> = { 'bread roll': 'roll', 'jar of jam': 'jam', 'piece of cheese': 'cheese' };
const it = (name: string, b: string): Item => ({ name, art: svg(shopPic(PIC[name] ?? name, b), '0 0 60 60') });
export const ITEMS: Item[] = [
  it('apple', `<path d="M30 18c-8-7-22-3-22 13 0 14 10 24 16 24 3 0 3-2 6-2s3 2 6 2c6 0 16-10 16-24 0-16-14-20-22-13z" fill="${PAL.red}" ${S}/><path d="M30 18c0-6 2-10 6-13" fill="none" ${S}/>`),
  it('pear', `<path d="M30 12c-6 0-8 5-9 12-2 6-10 9-10 18 0 9 8 13 19 13s19-4 19-13c0-9-8-12-10-18-1-7-3-12-9-12z" fill="${PAL.green}" ${S}/><path d="M30 12V4" ${S}/>`),
  it('bread roll', `<path d="M5 40c0-14 11-22 25-22s25 8 25 22c0 6-4 8-8 8H13c-4 0-8-2-8-8z" fill="${PAL.oak}" ${S}/><path d="M18 26l4 9M29 23l3 10M40 26l3 9" fill="none" stroke="${PAL.wood}" stroke-width="3" stroke-linecap="round"/>`),
  it('jar of jam', `<rect x="13" y="18" width="34" height="37" rx="7" fill="${PAL.pink}" ${S}/><rect x="11" y="7" width="38" height="12" rx="3" fill="${PAL.yellow}" ${S}/><rect x="18" y="29" width="24" height="15" rx="3" fill="${PAL.cream}" ${S}/>`),
  it('ball', `<circle cx="30" cy="30" r="24" fill="${PAL.blue}" ${S}/><path d="M8 22c14 9 30 9 44 0M8 39c14-9 30-9 44 0" fill="none" stroke="${PAL.white}" stroke-width="4"/>`),
  it('kite', `<path d="M30 3l19 21-19 25-19-25z" fill="${PAL.purple}" ${S}/><path d="M30 3v46M11 24h38" ${S}/><path d="M30 49c-8 4 6 5-2 9" fill="none" ${S}/>`),
  it('bucket', `<path d="M10 20h40l-6 35H16z" fill="${PAL.teal}" ${S}/><path d="M10 20c4-20 36-20 40 0" fill="none" ${S}/>`),
  it('carrot', `<path d="M17 20c12-10 28 4 20 16L13 56C6 52 8 36 17 20z" fill="${PAL.orange}" ${S} transform="rotate(8 30 30)"/><path d="M36 20l4-15M37 21l15-9" fill="none" stroke="${PAL.leaf}" stroke-width="6" stroke-linecap="round"/>`),
  it('piece of cheese', `<path d="M5 36L46 10c6 4 9 12 9 26z" fill="${PAL.yellow}" ${S}/><path d="M5 36h50v15H5z" fill="${PAL.butter}" ${S}/><circle cx="37" cy="27" r="4" fill="${PAL.orange}"/><circle cx="20" cy="43" r="3.5" fill="${PAL.orange}"/>`),
  it('hat', `<ellipse cx="30" cy="44" rx="26" ry="8" fill="${PAL.red}" ${S}/><path d="M14 43c0-34 32-34 32 0-8 5-24 5-32 0z" fill="${PAL.red}" ${S}/><path d="M14 40c8 5 24 5 32 0" fill="none" stroke="${PAL.cream}" stroke-width="5"/>`),
];

export interface Order {
  who: Customer;
  buys: { item: Item; p: number }[];
  total: number;
  /** What they hand over. Ezra's customers let him pay the price himself. */
  pays: number | null;
  /** What has to be in the dish. */
  due: number;
}
/** Which coins the till has. */
export const tillFor = (young: boolean): number[] => (young ? [1, 2, 5, 10] : [5, 10, 20, 50, 100, 200]);
export const CUSTOMERS_A_DAY = { young: 6, reader: 8 };

/** A morning at the stall. It starts easy: one thing to buy, and small prices. */
export function makeOrders(r: Rng, young: boolean): Order[] {
  const n = young ? CUSTOMERS_A_DAY.young : CUSTOMERS_A_DAY.reader, who: Customer[] = [];
  while (who.length < n) who.push(...shuffle(r, [...CUSTOMERS]).slice(0, n - who.length));
  const seen = new Set<number>();
  return who.map((w, i) => {
    for (;;) {
      if (young) {
        const p = i < 2 ? int(r, 1, 5) : int(r, 3, 10);
        // Never the same price twice in a morning
        if (seen.has(p)) continue;
        seen.add(p);
        return { who: w, buys: [{ item: pick(r, ITEMS), p }], total: p, pays: null, due: p };
      }
      const many = i < 2 ? 1 : i < 5 ? 2 : 3, buys = shuffle(r, [...ITEMS]).slice(0, many).map((item) => ({ item, p: int(r, 4, many === 1 ? 50 : many === 2 ? 40 : 30) * 5 }));
      const total = buys.reduce((s, b) => s + b.p, 0), pays = [100, 200, 500].find((x) => x > total);
      if (!pays || seen.has(total)) continue;
      seen.add(total);
      return { who: w, buys, total, pays, due: pays - total };
    }
  });
}

/** The fewest coins that make an amount. */
export function fewest(amount: number, till: number[]): number[] {
  const out: number[] = [];
  for (const c of [...till].sort((a, b) => b - a)) while (amount >= c) { out.push(c); amount -= c; }
  return out;
}
/** Too much in the dish: which coins slide back, the last ones first, until it isn't. */
export function slideBack(dish: number[], due: number): number[] {
  const keep = [...dish];
  while (keep.reduce((a, b) => a + b, 0) > due) keep.pop();
  return keep;
}
