/** Maths Quest's stickers, as round wooden tokens: one for each star On my own at every place, and one for its Quest. */
import { PAL } from '../../core/palette';
import type { Progress } from '../../family/family';
import { missionStars, type StickerSpec, type Track } from '../worlds/world';
import { regionSvg } from './art';
import { FRIENDS } from './friends';
import { REGIONS, type Region } from './regions';
import { questsFor } from './story';

const STAR = 'M0 -9l2.6 5.4 6 .8-4.3 4.2 1 6L0 3.600l-5.3 2.8 1-6-4.3-4.2 6-.8z';
const star = (x: number, y: number) => `<path transform="translate(${x} ${y})" d="${STAR}" fill="${PAL.yellow}" stroke="${PAL.wood}" stroke-width="2" stroke-linejoin="round"/>`;
/** A painted wooden token with a picture in the middle. */
export const token = (inside: string, over = '', ground: string = PAL.cream): string =>
  `<svg viewBox="0 0 80 80" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="40" cy="40" r="37" fill="${PAL.oak}" stroke="${PAL.wood}" stroke-width="3"/><circle cx="40" cy="40" r="30" fill="${ground}" stroke="${PAL.wood}" stroke-width="2"/>${inside}${over}</svg>`;
const place = (art: string, x: number, y: number, size: number) => art.replace(/<svg [^>]*?viewBox="([^"]*)"[^>]*>/, `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="$1">`);

const starToken = (rg: Region, n: number) => token(place(regionSvg(rg), 14, 10, 52), Array.from({ length: n }, (_, i) => star(40 + (i - (n - 1) / 2) * 19, 67)).join(''));
const questToken = (rg: Region, track: Track) => token(
  `<svg x="12" y="11" width="50" height="50" viewBox="0 0 80 80">${FRIENDS[questsFor(rg.id, track)[0].friend].art}</svg>`,
  `<rect x="46" y="46" width="25" height="19" rx="4" fill="${PAL.white}" stroke="${PAL.wood}" stroke-width="2.5"/><path d="M52 55l5 5 9-9" fill="none" stroke="${PAL.leaf}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`, PAL.butter);

/**
 * The first star keeps the id it has always had, `mission`, and the Quest keeps
 * `extra`, so nothing already won is lost.
 */
export const starId = (rg: Region, n: number) => `quest:${rg.id}:${n === 1 ? 'mission' : `star${n}`}`;
const HOW = ['', 'Play On my own at', 'Get two stars for On my own at', 'Get all three stars for On my own at'];
const starSticker = (rg: Region, n: number): StickerSpec => ({ id: starId(rg, n), name: n === 1 ? `${rg.name}, all on your own` : `${n === 2 ? 'Two' : 'Three'} stars at ${rg.name}`, art: starToken(rg, n), how: `${HOW[n]} ${rg.name}.` });

/** Four to a place. */
export const regionStickers = (rg: Region, track: Track): StickerSpec[] => [
  ...[1, 2, 3].map((n) => starSticker(rg, n)),
  { id: `quest:${rg.id}:extra`, name: `The Quest at ${rg.name}`, art: questToken(rg, track), how: `Finish On my own at ${rg.name}, then play its Quest.` },
];
const HUNT_CHEST = `<g stroke="${PAL.ink}" stroke-width="2.5" stroke-linejoin="round"><rect x="21" y="38" width="38" height="20" rx="3" fill="${PAL.wood}"/><path d="M21 38c0-22 38-22 38 0z" fill="${PAL.oak}"/><rect x="36" y="33" width="8" height="11" rx="2" fill="${PAL.yellow}"/></g>`;
/** The Great Treasure Hunt's: the first one, one with every answer right first time, and one together. */
export const HUNT_STICKERS: Record<'first' | 'gold' | 'together', StickerSpec> = {
  first: { id: 'quest:hunt', name: 'The Great Treasure Hunt', art: token(HUNT_CHEST), how: 'Finish the map, then find the treasure.' },
  gold: { id: 'quest:hunt-gold', name: 'The Golden Treasure Hunt', art: token(HUNT_CHEST, `<circle cx="40" cy="40" r="35" fill="none" stroke="${PAL.yellow}" stroke-width="6"/>${star(40, 67)}`, PAL.butter), how: 'Get every answer right first time on a Treasure Hunt.' },
  together: { id: 'quest:hunt-together', name: 'The Together Hunt', art: token(HUNT_CHEST, `<circle cx="27" cy="66" r="8" fill="${PAL.orange}" stroke="${PAL.ink}" stroke-width="2.5"/><circle cx="53" cy="66" r="8" fill="${PAL.green}" stroke="${PAL.ink}" stroke-width="2.5"/>`, PAL.mint), how: 'Find the treasure together, once both maps are finished.' },
};
/** There used to be one for watching Fidget. It isn't given now, but anyone who has it keeps it. */
export const questSpecials = (track: Track, have: Record<string, string> = {}): StickerSpec[] => [...Object.values(HUNT_STICKERS),
  ...REGIONS.filter((rg) => rg[track] && have[`quest:${rg.id}:watch`]).map((rg) => ({ id: `quest:${rg.id}:watch`, name: `Watching Fidget at ${rg.name}`, art: token(place(regionSvg(rg), 14, 13, 52)), how: '' }))];
/** The stars already won, for showing the moment they are and for catching up. */
export const questEarned = (p: Progress, track: Track): StickerSpec[] => REGIONS.filter((rg) => rg[track]).flatMap((rg) => {
  const rec = p.quest?.[`${track}:${rg.id}`], n = rec ? missionStars(rec, 'own', track === 'R') : 0;
  return [1, 2, 3].filter((k) => k <= n).map((k) => starSticker(rg, k));
});
export const questSticker = (rg: Region, kind: 'watch' | 'mission' | 'extra', track: Track): string => (kind === 'extra' ? questToken(rg, track) : starToken(rg, 1));
