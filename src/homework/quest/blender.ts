/**
 * Maths Quest's Blender pictures (art/blender/homework/sprites/quest_*.py), each laid over the drawing it takes the
 * place of. The drawing stays until its picture is in, or for good if it never is. `watchQuest` swaps them.
 */
import { backing, cutFrame } from '../../core/spriteImage';
import { loadAtlas } from '../../core/sprites';
import { layered } from '../spell/sprites';

export { watch as watchQuest } from '../spell/sprites';

/** An island is 2 wide in Blender, at 160 dots a unit; the drawing's is 108 wide with its middle at (60, 72). */
const island = (layers: string, drawing: string) => layered('quest_islands', layers, 60, 72, 54 / 160, drawing);
export const islandPic = (id: string, drawing: string): string => island(`i_${id}`, drawing);
/** Not open yet: the same island, pale (style sheet), under a wooden padlock. */
export const lockPic = (id: string, drawing: string): string => island(`i_${id}:asleep i_lock`, drawing);
export const rosePic = (drawing: string): string => layered('quest_lid', 'lid_rose', 0, 0, 0.46, drawing);

const SPIN = 7;
/** A pawn standing on (0, 0). Its spin, one picture after another, shows while something round it has the class `cheer`. */
export const pawnPic = (who: 'fidget' | 'pippa', drawing: string): string => layered('quest_pawns', [`${who}_still:still`, ...Array.from({ length: SPIN }, (_, i) => `${who}_spin_0${i + 1}:film.f${i}`)].join(' '), 0, -3, 0.36, drawing);
/** A chest standing on (0, y), `w` wide. Its lid goes up when it, or something round it, has the class `open`. */
export const chestPic = (y: number, w: number, drawing: string): string => layered('quest_chest', ['chest_shut:shut', ...Array.from({ length: 7 }, (_, i) => `chest_open_0${i}:lift.f${i}`)].join(' '), 0, y, w / 360, drawing);
export const shutChestPic = (y: number, w: number, drawing: string): string => layered('quest_chest', 'chest_shut', 0, y, w / 360, drawing);

/** The painted sea and the wooden rim of the lid. */
export function lidPics(map: HTMLElement): void {
  void backing(map, 'homework', 'quest_sea', 'sea_sea', 'mq-paint');
  void loadAtlas('homework', 'quest_lid').then((a) => {
    const p = a && cutFrame('homework/quest_lid', a, 'lid_rim');
    if (!p) return;
    // The corners are an eighth of the picture; the sides between them stretch
    map.style.borderImage = `url("${p.href}") 13% stretch`;
    map.classList.add('rimmed');
  });
}
export const bridgePic = (box: HTMLElement): void => { void backing(box, 'homework', 'quest_lid', 'lid_bridge', 'mq-planks'); };
