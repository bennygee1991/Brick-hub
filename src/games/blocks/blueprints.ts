/**
 * Digby's blueprints: thirty things to build, on five boards that get bigger. Pure data and rules.
 *
 * Each is drawn from the top row down with one letter for each block (KEY). In ghost mode the blocks show in the
 * world, ready to tap; in picture mode the child copies the picture anywhere and `matchBlueprint` finds it.
 */
import { B, get, H, idx, inside, solidAt, W, type World } from './world';

const KEY: Record<string, B> = {
  R: B.Red, Y: B.Yellow, B: B.Blue, G: B.Green, K: B.Brick, P: B.Plank, O: B.Glass, L: B.Lamp, F: B.Flower,
  H: B.Ladder, '/': B.Stairs, '\\': B.StairsL, T: B.Stone, N: B.Sand,
};

export type BoardNo = 1 | 2 | 3 | 4 | 5;
export interface Blueprint { id: string; board: BoardNo; name: string; w: number; h: number; /** Bottom row first, B.Air where nothing goes. */ cells: Uint8Array; count: number }

function bp(board: BoardNo, id: string, name: string, art: string): Blueprint {
  const rows = art.split('|').reverse(), w = Math.max(...rows.map((r) => r.length)), h = rows.length;
  const cells = new Uint8Array(w * h);
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (c !== '.') cells[y * w + x] = KEY[c]; }));
  return { id, board, name, w, h, cells, count: cells.reduce((n, c) => n + (c ? 1 : 0), 0) };
}

export const BOARD_NAMES = ['First Builds', 'Little Homes', 'Fun Places', 'Big Builds', 'Far-away Builds'];
export const BLUEPRINTS: Blueprint[] = [
  // First Builds: 6 to 12 blocks
  bp(1, 'wall', 'A little wall', 'RYRY|BRBR'),
  bp(1, 'door', 'A doorway', 'KKK|K.K|K.K'),
  bp(1, 'little-tower', 'A little tower', '.L.|.Y.|.B.|RRR'),
  bp(1, 'flower-bed', 'A flower bed', 'FFFF|PPPP'),
  bp(1, 'bench', 'A bench', 'P...P|PPPPP|K...K'),
  bp(1, 'bridge', 'A bridge', '..PP..|/PPPP\\'),
  // Little Homes: 15 to 25
  bp(2, 'cottage', 'A cottage', '..R..|.RRR.|RRRRR|YYYOY|Y.YYY|Y.YYY'),
  bp(2, 'kennel', 'A kennel', '..B..|.BBB.|BBBBB|P.PPP|P.PPP'),
  bp(2, 'shed', 'A garden shed', 'GGGGG|PPPPP|PP.OP|PP.PP'),
  bp(2, 'bus-stop', 'A bus stop', 'BBBBB|O...B|O...B|OPP.B|TTTTT'),
  bp(2, 'well', 'A wishing well', '.RRR.|RRRRR|.P.P.|.P.P.|TTTTT|TTTTT'),
  bp(2, 'stall', 'A market stall', 'RYRYR|P...P|P...P|PFPFP|GGGGG'),
  // Fun Places: 25 to 40
  bp(3, 'slide', 'A slide', 'Y......|RYY....|HRR\\...|HRRR\\..|HRRRR\\.|HRRRRR\\'),
  bp(3, 'lighthouse', 'A lighthouse', '..R..|.RRR.|.OLO.|.RRR.|.YYY.|.RRR.|.YYY.|TTTTT|TTTTT'),
  bp(3, 'windmill', 'A windmill', 'Y...Y.|.Y.Y..|..R...|.Y.Y..|Y.P.Y.|.PPP..|.POP..|.PPP..|PPPPP.|PP.PP.'),
  bp(3, 'rocket', 'A rocket', '..R..|.RRR.|.YYY.|.YOY.|.YYY.|.YOY.|.YYY.|BYYYB|B...B'),
  bp(3, 'fountain', 'A fountain', '...B...|..BOB..|...O...|..TTT..|...T...|O..T..O|TOOTOOT|TTTTTTT'),
  bp(3, 'treehouse', 'A treehouse', '..GGGG.|.GGGGGG|..PPPP.|..POOP.|..PPPP.|.PPPPPP|.H.K...|.H.K...|.H.K...'),
  // Big Builds: 40 to 60
  bp(4, 'castle-gate', 'A castle gate', 'T.T...T.T|TTT...TTT|TLTTTTTLT|TTTTTTTTT|TTT...TTT|TTT...TTT|TTT...TTT'),
  bp(4, 'station', 'A train station', 'BBBBBBBBBB|.P..LL..P.|.P......P.|.P.KKKK.P.|.P.KOOK.P.|.P.K.KK.P.|TTTTTTTTTT|TTTTTTTTTT'),
  bp(4, 'school', 'A school', '....L....|...RRR...|.RRRRRRR.|RRRRRRRRR|YOYYYYYOY|YYYY.YYYY|YOYY.YYOY|YYYY.YYYY'),
  bp(4, 'pyramid', 'A rainbow pyramid', '......L......|.....RRR.....|....YYYYY....|...GGGGGGG...|..BBBBBBBBB..|.RRRRRRRRRRR.|YYYYYYYYYYYYY'),
  bp(4, 'ship', 'A ship', '....R....|....RRR..|....RRRR.|....P....|....P..OO|P...P.PPP|BBBBBBBBB|BYBYBYBYB|.YYYYYYY.|..BBBBB..'),
  bp(4, 'clock-tower', 'A clock tower', '..R..|.RRR.|RRRRR|KKKKK|KKYKK|KYLYK|KKYKK|KKKKK|KKKKK|KK.KK|KK.KK'),
  // Far-away Builds: one for each kind of place
  bp(5, 'barn', 'A barn', '...R...|..RRR..|.RRRRR.|RRROORR|RRROORR|RR...RR|RR...RR'),
  bp(5, 'beach-hut', 'A beach hut', '..B..|.BBB.|BBBBB|RYOYR|RYYYR|R..YR|R..YR|NNNNN'),
  bp(5, 'snow-fort', 'A fort for snowballs', 'O.O.O.O|OOOOOOO|OBOOOBO|OOO.OOO|OOO.OOO'),
  bp(5, 'crystal-arch', 'A crystal arch', '..OBO..|.OBLBO.|OBO.OBO|BO...OB|OB...BO|BO...OB'),
  bp(5, 'cloud-castle', 'A castle in the clouds', 'R.....R|O.....O|O..L..O|OO.O.OO|OOOOOOO|OYOOOYO|OOO.OOO|OOO.OOO'),
  bp(5, 'mine', 'A mine', 'TTTTTTTTT|TPPPPPPPT|TPL.L.LPT|TP.....PT|TP.....PT|TTTTTTTTT'),
];
export const blueprint = (id: string): Blueprint | undefined => BLUEPRINTS.find((b) => b.id === id);
export const onBoard = (n: number): Blueprint[] => BLUEPRINTS.filter((b) => b.board === n);

export type Stars = Record<string, number>;
export const starsOn = (n: number, s: Stars): number => onBoard(n).reduce((t, b) => t + (s[b.id] ?? 0), 0);
/** Stars on one board that open the next. */
export const TO_OPEN = 4;
export const boardOpen = (n: number, s: Stars): boolean => n <= 1 || starsOn(n - 1, s) >= TO_OPEN;

/** Stairs either way round are the same stairs. */
const same = (a: number, b: number) => a === b || (a === B.Stairs && b === B.StairsL) || (a === B.StairsL && b === B.Stairs);
const mine = (w: World, x: number, y: number) => inside(x, y) && w.placed[idx(x, y)] === 1 && get(w, x, y) !== B.Air;

export interface Match { x: number; y: number; shape: number; colour: number }
/** How right a build is with the blueprint's corner at (x, y). Blocks where there should be a gap count against it. */
export function matchAt(w: World, b: Blueprint, x: number, y: number): Match {
  let hit = 0, right = 0, extra = 0;
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
    const want = b.cells[j * b.w + i], has = mine(w, x + i, y + j);
    if (want && has) { hit++; if (same(get(w, x + i, y + j), want)) right++; } else if (!want && has) extra++;
  }
  return { x, y, shape: Math.max(0, hit - extra) / b.count, colour: Math.max(0, right - extra) / b.count };
}
/** The place where the child's own blocks look most like the blueprint. */
export function matchBlueprint(w: World, b: Blueprint): Match {
  let best: Match = { x: 0, y: 0, shape: 0, colour: 0 };
  for (let y = 1; y + b.h <= H; y++) for (let x = 0; x + b.w <= W; x++) {
    const m = matchAt(w, b, x, y);
    if (m.shape + m.colour * 0.5 > best.shape + best.colour * 0.5) best = m;
  }
  return best;
}
/** Picture mode: most of the shape is a star, all of it is two, and the right blocks too is three. */
export const matchStars = (m: Match): 0 | 1 | 2 | 3 => (m.shape >= 1 ? (m.colour >= 1 ? 3 : 2) : m.shape >= 0.7 ? 1 : 0);

/** Every block of the blueprint at its place in the world. */
export function cellsAt(b: Blueprint, x: number, y: number): { x: number; y: number; k: B }[] {
  const out: { x: number; y: number; k: B }[] = [];
  for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const k = b.cells[j * b.w + i]; if (k) out.push({ x: x + i, y: y + j, k: k as B }); }
  return out;
}
export const cellDone = (w: World, c: { x: number; y: number; k: B }): boolean => mine(w, c.x, c.y) && same(get(w, c.x, c.y), c.k);
export const ghostsLeft = (w: World, b: Blueprint, x: number, y: number) => cellsAt(b, x, y).filter((c) => !cellDone(w, c));

/** Where a blueprint goes when a child taps at column `at`: on the flattest free ground close by, not up a tree, and near `level` (the child's feet) if there is a choice. Nothing is cleared away for it. */
export function fitBlueprint(w: World, b: Blueprint, at: number, level?: number): { x: number; y: number } {
  const tops = Array.from({ length: W }, (_, x) => { let y = H - 1; while (y > 0 && !solidAt(w, x, y)) y--; return y + 1; });
  let best = { x: 0, y: H - b.h, cost: Infinity };
  for (let x = 1; x + b.w <= W - 1; x++) {
    const under = tops.slice(x, x + b.w), y = Math.max(...under);
    if (y + b.h > H) continue;
    const gaps = under.reduce((n, t) => n + (y - t), 0);
    let wet = 0, tree = 0;
    for (let i = 0; i < b.w; i++) if (get(w, x + i, under[i]) === B.Water) wet++; else if (get(w, x + i, under[i] - 1) === B.Leaves) tree++;
    const cost = Math.abs(x + b.w / 2 - (at + 0.5)) + gaps * 1.5 + wet * 4 + tree * 4 + (level === undefined ? 0 : Math.abs(y - level) * 0.8);
    if (cost < best.cost) best = { x, y, cost };
  }
  return { x: best.x, y: best.y };
}
