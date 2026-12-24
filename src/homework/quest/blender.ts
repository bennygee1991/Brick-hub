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
export const pawnStill = (who: 'fidget' | 'pippa', x: number, y: number, k: number, drawing: string): string => layered('quest_pawns', `${who}_still`, x, y, k, drawing);
export const shutChestPic = (y: number, w: number, drawing: string): string => layered('quest_chest', 'chest_shut', 0, y, w / 360, drawing);

/** A discovery with its middle at (0, 0), `w` wide. The one just found (inside the class `nr-glow`) turns round. */
export const findPic = (id: string, w: number, drawing: string): string => layered('quest_finds', `find_${id}`, 0, 0, w / 256, drawing);
export function turningPic(id: string, track: 'r' | '3', w: number, drawing: string): string {
  const still = findPic(id, w, drawing);
  return layered(`quest_turn_${track}`, [`${id}_turn_00:rest`, ...Array.from({ length: 8 }, (_, i) => `${id}_turn_0${i}:turn.f${i}`)].join(' '), 0, 0, w / 256, still);
}
/** A sticker's wooden token (its drawing is 80 wide), and the small things laid over the picture on it. */
export const tokenPic = (kind: 'cream' | 'butter' | 'gold', drawing: string): string => layered('quest_tokens', `token_${kind}`, 40, 40, 40 / 128, drawing);
export const tokenBit = (kind: 'star' | 'card', x: number, y: number, w: number, drawing: string): string => layered('quest_tokens', `token_${kind}`, x, y, w / (kind === 'star' ? 90 : 109), drawing);
export const tickPic = (drawing: string): string => layered('quest_cards', 'card_tick', 16, 16, 0.25, drawing);

/** Wooden cards for a story Quest, stretched between their corners. The plain ones stay until they are in. */
export function cardPics(main: HTMLElement): void {
  void loadAtlas('homework', 'quest_cards').then((a) => {
    for (const n of ['story', 'wait', 'now', 'done']) {
      const p = a && cutFrame('homework/quest_cards', a, `card_${n}`);
      if (!p) return;
      main.style.setProperty(`--card-${n}`, `url("${p.href}")`);
    }
    main.classList.add('carded');
  });
}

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

/** The board above a round is 800 across. What is behind its path: the place's own land and scenery. */
export const stripPic = (id: string, path: number, drawing: string): string => layered(`quest_board_${id}`, `strip_${id}`, 400, path, 0.5, drawing);
/** One space of a path, `r` round. The gold one is the last. Its light comes on with the class `lit`. */
export const spacePic = (x: number, y: number, r: number, gold: boolean, drawing: string): string => layered('quest_spaces', gold ? 'space_gold' : 'space_plain space_lit:glow', x, y, r / 67.7, drawing);
/** For the pawn to land in, and to roll by at the start. There is no drawing of either. */
export const dustPic = (): string => layered('quest_spaces', Array.from({ length: 4 }, (_, i) => `dust_puff_0${i}:dust.f${i}`).join(' '), 0, 4, 0.6, '');
export const dicePic = (): string => layered('quest_spaces', Array.from({ length: 6 }, (_, i) => `die_roll_0${i}:roll.f${i}`).join(' '), 0, 181, 0.46, '');
/** The place's whole fold-out board, in front of the island that stands in for it. */
export const boardPic = (box: HTMLElement, id: string): void => { void backing(box, 'homework', `quest_board_${id}`, `board_${id}`, 'mq-whole'); };

export const bridgePic = (box: HTMLElement): void => { void backing(box, 'homework', 'quest_lid', 'lid_bridge', 'mq-planks'); };
