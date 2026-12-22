/** The workshop's own stickers, beside the three at every machine: one for each times table with all its stars. */
import { PAL } from '../../core/palette';
import type { Progress } from '../../family/family';
import { PICKER_TABLES } from '../questions';
import { starsOfTable, TABLE_PICS } from '../timesTables';
import type { StickerSpec } from '../worlds/world';

const tableArt = (t: number) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${TABLE_PICS[t].replace('<svg ', '<svg x="0" y="0" width="52" height="52" ')}<circle cx="49" cy="49" r="13" fill="${PAL.yellow}" stroke="${PAL.ink}" stroke-width="3"/><text x="49" y="55" font-size="17" font-weight="700" text-anchor="middle" fill="${PAL.ink}">${t}</text></svg>`;
const tables: StickerSpec[] = PICKER_TABLES.map((t) => ({ id: `workshop:table:${t}`, name: `The ${t} times table, all three stars`, art: tableArt(t), how: `Practise the ${t} times table until it has three stars.` }));

export const workshopSpecials = (): StickerSpec[] => tables;
/** The ones already earned, for showing the moment they are and for catching up. */
export const workshopEarned = (p: Progress): StickerSpec[] => tables.filter((_, i) => starsOfTable(p, PICKER_TABLES[i]) === 3);
