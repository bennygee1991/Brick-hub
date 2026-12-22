/** The workshop's stickers: a picture for each of the three at every machine, one for each times table, the whole wall, and the robot. */
import { PAL } from '../../core/palette';
import { picture } from '../../core/spriteImage';
import type { Child, Progress } from '../../family/family';
import { TABLE_PICS } from '../tablePics';
import type { StickerSpec, Track } from '../worlds/world';
import { COG, machineSvg, partPicture, robotSvg, ROBOT_ORDER } from './art';
import { shownTables, starsOfTable } from './facts';
import { MACHINES, type Machine } from './machines';

const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const place = (art: string, x: number, y: number, w: number, h: number) => art.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const GOLD = `<path transform="translate(49 49)" d="M0 -14l4.2 8.5 9.3 1.3-6.7 6.6 1.6 9.3L0 7.3l-8.4 4.4 1.6-9.3-6.7-6.6 9.3-1.3z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="2.5" stroke-linejoin="round"/>`;

/** Watched: Cog peeps round the machine. The mission: its robot part. Extra: the machine with a gold star. */
export function machineSticker(m: Machine, kind: 'watch' | 'mission' | 'extra'): string {
  if (kind === 'mission') return svg(picture(`homework/workshop_robot/robot_${m.part.id}`, 32, 32, 62, place(partPicture(m.part.id), 1, 1, 62, 62)));
  const machine = picture(`homework/workshop_machines/${m.id}_open`, 30, 30, 60, place(machineSvg(m), 2, 0, 58, 58));
  return svg(machine + (kind === 'watch' ? picture('homework/workshop_cog/cog_idle_00', 49, 47, 34, place(COG, 36, 32, 27, 30)) : GOLD));
}

/** Its picture, glowing like a lit bulb. */
const tableArt = (t: number) => svg(`<circle cx="28" cy="28" r="29" fill="${PAL.butter}"/>${place(TABLE_PICS[t], 0, 0, 52, 52)}<circle cx="49" cy="49" r="13" fill="${PAL.yellow}" stroke="${PAL.ink}" stroke-width="3"/><text x="49" y="55" font-size="17" font-weight="700" text-anchor="middle" fill="${PAL.ink}">${t}</text>`);
export const tableSticker = (t: number): StickerSpec => ({ id: `workshop:table:${t}`, name: `The ${t} times table, all learnt`, art: tableArt(t), how: `Practise the ${t} times table until its row is all lit up, or has three stars.` });
export const WALL_STICKER: StickerSpec = { id: 'workshop:wall', name: 'The whole wall lit up', how: 'Light up every row of the Light-up Wall.', art: svg(picture('homework/workshop_wall/sticker_wall', 32, 32, 64, `<rect x="3" y="8" width="58" height="48" rx="8" fill="${PAL.oak}" stroke="${PAL.wood}" stroke-width="3"/>${Array.from({ length: 12 }, (_, i) => `<circle cx="${13 + (i % 4) * 12.7}" cy="${19 + Math.floor(i / 4) * 13}" r="4.8" fill="${PAL.butter}" stroke="${PAL.orange}" stroke-width="2"/>`).join('')}`)) };
const ALL = new Set(ROBOT_ORDER);
export const NAMED_STICKER: StickerSpec = { id: 'workshop:robot:named', name: 'Naming your robot', how: 'Build the first robot part, then give your robot a name.', art: svg(`${picture('homework/workshop_robot/robot_head', 32, 22, 46, place(partPicture('head'), 8, 0, 48, 42))}${picture('homework/workshop_robot_faces/face_own_0', 36.0, 26.1, 15.7, '')}<rect x="8" y="42" width="48" height="18" rx="6" fill="${PAL.cream}" stroke="${PAL.ink}" stroke-width="3"/><path d="M16 51h32" stroke="${PAL.blue}" stroke-width="4" stroke-linecap="round" stroke-dasharray="7 6"/>`) };
const FINISHED: StickerSpec = { id: 'workshop:robot:done', name: 'Your robot, finished', how: 'Win a robot part from all eight machines.', art: svg(`${picture('homework/workshop_robot_everyday/robot_idle_00', 32, 32, 62, place(robotSvg(ALL), 1, 1, 62, 62))}${picture('homework/workshop_robot_faces/face_own_0', 33.4, 22.7, 9.8, '')}`) };

/** The Year R map has ten tables, and the Year 3 one twelve. Only rows on the child's wall have a place, or ones already won. */
const tablesOf = (track: Track) => Array.from({ length: track === 'R' ? 10 : 12 }, (_, i) => i + 1);
export function workshopSpecials(track: Track, c?: Child, have: Record<string, string> = {}): StickerSpec[] {
  const on = c ? shownTables(c) : tablesOf(track);
  return [...tablesOf(track).filter((t) => on.includes(t) || have[`workshop:table:${t}`]).map(tableSticker), WALL_STICKER, NAMED_STICKER, FINISHED];
}
/** The ones already earned, for showing the moment they are and for catching up. */
export function workshopEarned(p: Progress, track: Track): StickerSpec[] {
  return [
    ...tablesOf(track).filter((t) => starsOfTable(p, t) === 3 || p.trophies?.[`wall:${t}`]).map(tableSticker),
    ...(p.trophies?.['wall:all'] ? [WALL_STICKER] : []), ...(p.robot ? [NAMED_STICKER] : []),
    ...(MACHINES.every((m) => p.workshop?.[`${track}:${m.id}`]?.part) ? [FINISHED] : []),
  ];
}
