/** Number Rocket's stickers: three for each planet, the Big Launch, and the stops on Ezra's long journey. */
import { PAL } from '../../core/palette';
import type { Progress } from '../../family/family';
import { ROCKET as JOURNEY } from '../questions';
import type { StickerSpec, Track } from '../worlds/world';
import { partSvg, planetSvg } from './art';
import { skyPic } from './blender';
import { friendSvg } from './friends';
import type { Planet } from './planets';
import { LAUNCH_ICON } from './play/bigLaunch';

const GOLD = skyPic('star', 94, 93, 23, `<path transform="translate(94 92)" d="M0 -22l6.5 13.5 14.5 2-10.5 10 2.5 14.5L0 11l-13 7 2.5-14.5-10.5-10 14.5-2z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4" stroke-linejoin="round"/>`);
/** Beep's eyes, looking out of the planet he has just been watching. */
const EYES = `<rect x="32" y="44" width="56" height="30" rx="14" fill="${PAL.ink}"/><circle cx="48" cy="59" r="7" fill="${PAL.sky}"/><circle cx="72" cy="59" r="7" fill="${PAL.sky}"/>`;

export function planetSticker(p: Planet, kind: 'watch' | 'mission' | 'extra'): string {
  if (kind === 'watch') return planetSvg(p).replace(/<\/svg>$/, `${EYES}</svg>`);
  return kind === 'mission' ? partSvg(p.part.id) : friendSvg(p.id, GOLD);
}

/** Where the long counting journey calls, one stop for each of its eight stages. */
const STOPS: { name: string; look: [string, string] }[] = [
  { name: 'the Launch Pad', look: [PAL.steel, PAL.orange] }, { name: 'Lift-off', look: [PAL.white, PAL.sky] }, { name: 'Orbit', look: [PAL.blue, PAL.green] }, { name: 'the Moon', look: [PAL.butter, PAL.sand] },
  { name: 'Mars', look: [PAL.orange, PAL.red] }, { name: 'Jupiter', look: [PAL.peach, PAL.wood] }, { name: 'Saturn', look: [PAL.yellow, PAL.oak] }, { name: 'Deep Space', look: [PAL.lilac, PAL.purple] },
];
const stopArt = (i: number): string => {
  const [a, b] = STOPS[i].look;
  const ring = i === 6 ? `<ellipse cx="60" cy="58" rx="54" ry="14" fill="none" stroke="${b}" stroke-width="8" transform="rotate(-12 60 58)"/>` : '';
  return `<svg viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="60" cy="58" r="38" fill="${a}" stroke="${PAL.ink}" stroke-width="4"/><path d="M28 46q32 14 64 0M26 64q34 14 68 0" fill="none" stroke="${b}" stroke-width="7" stroke-linecap="round"/>${ring}<circle cx="94" cy="94" r="18" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4"/><text x="94" y="102" font-size="24" font-weight="700" text-anchor="middle" fill="${PAL.ink}" font-family="Fredoka, ui-rounded, sans-serif">${i + 1}</text></svg>`;
};
export const stopSticker = (i: number): StickerSpec => ({ id: `rocket:voyage:${i + 1}`, name: `Reaching ${STOPS[i].name}`, art: stopArt(i), how: `Keep playing Free flight to get to ${STOPS[i].name}.` });
/** The stops whose every skill has been learnt. */
export function stopsReached(p: Progress): number[] {
  return STOPS.map((_, i) => i).filter((i) => JOURNEY.filter((s) => s.stage === i + 1).every((s) => p.skills[s.id]?.mastered));
}

/** Everything that isn't three-to-a-planet or a Play game. Only Year R has the long journey. */
const FLYER: StickerSpec = { id: 'rocket:play:launch', name: 'Smooth flyer', art: LAUNCH_ICON, how: 'Mend the whole rocket, then fly the Big Launch.' };
const PERFECT: StickerSpec = { id: 'rocket:launch:perfect', name: 'Perfect flight', art: LAUNCH_ICON.replace('</svg>', `<g transform="scale(.83)">${GOLD}</g></svg>`), how: 'Fly through all eight right rings in one Big Launch.' };
export const rocketSpecials = (track: Track): StickerSpec[] => [FLYER, PERFECT, ...(track === 'R' ? STOPS.map((_, i) => stopSticker(i)) : [])];
/** The special ones already earned, for showing the moment they are and for catching up. */
export const rocketEarned = (p: Progress, track: Track): StickerSpec[] => [...((p.bests['play:launch'] ?? 0) >= 8 ? [PERFECT] : []), ...(track === 'R' ? stopsReached(p).map(stopSticker) : [])];
