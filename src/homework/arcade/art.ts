/** Pictures for the Learning Arcade. All original, drawn as small SVGs. */
import { picture } from '../../core/spriteImage';
import { PAL } from '../../core/palette';
import type { Plaque } from './state';

/** Marks a drawing that one of the arcade's Blender toys (art/blender/homework/sprites/arcade_*.py) can take the place of. */
export const toyPic = (name: string, x: number, y: number, size: number, drawing: string, foot = false): string => picture(`homework/arcade_${name.replace('/', '/toy_')}`, x, y, size, drawing, foot);
/** A colour's name in the palette. */
export const colourName = (hex: string): string => Object.entries(PAL).find(([, v]) => v === hex)?.[0] ?? hex;

const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

/** Penny, the arcade's host: a cheerful golden token in a striped usher's cap, with a star stamped on her back. */
/** She can be swapped for her Blender self, in the hat she is wearing. */
export const pennyDrawing = `  <path d="M25 55v5M39 55v5" stroke="#F5A524" stroke-width="5" stroke-linecap="round"/>
  <path d="M10 38q-6 2-6 8M54 38q6 2 6 8" fill="none" stroke="#F5A524" stroke-width="4.5" stroke-linecap="round"/>
  <circle cx="32" cy="35" r="23" fill="#F5A524"/>
  <circle cx="32" cy="34" r="21" fill="#FFD84D"/>
  <circle cx="32" cy="34" r="17" fill="none" stroke="#F5A524" stroke-width="2" stroke-dasharray="3 3"/>
  <ellipse cx="25" cy="32" rx="4.4" ry="5" fill="#fff"/><ellipse cx="39" cy="32" rx="4.4" ry="5" fill="#fff"/>
  <circle cx="25.8" cy="32.8" r="2.8" fill="#23324A"/><circle cx="39.8" cy="32.8" r="2.8" fill="#23324A"/>
  <circle cx="26.8" cy="31.4" r="1" fill="#fff"/><circle cx="40.8" cy="31.4" r="1" fill="#fff"/>
  <circle cx="18.5" cy="39" r="2.8" fill="#F2729B" opacity=".6"/><circle cx="45.5" cy="39" r="2.8" fill="#F2729B" opacity=".6"/>
  <path d="M26 41q6 6 12 0" fill="none" stroke="#23324A" stroke-width="2.4" stroke-linecap="round"/>
  <g transform="rotate(8 34 12)"><rect x="24" y="4" width="20" height="10" rx="3" fill="#5B3FA8"/><path d="M28 4v10M34 4v10M40 4v10" stroke="#FFF1A8" stroke-width="2.6"/><rect x="22" y="12.5" width="24" height="3.6" rx="1.8" fill="#FFF1A8"/></g>`;
export const PENNY = svg(`<ellipse cx="32" cy="61" rx="15" ry="2.6" fill="#23324A" opacity=".18"/>${toyPic('penny/penny', 32, 63, 62, pennyDrawing, true)}`);;

/** A Penny Token: gold, with a star stamped in it. */
export const TOKEN = svg(
  toyPic('penny/token', 32, 32, 60, `<circle cx="32" cy="34" r="27" fill="#F5A524"/><circle cx="32" cy="31" r="26" fill="#FFD84D"/><circle cx="32" cy="31" r="20" fill="none" stroke="#F5A524" stroke-width="3"/>
  <path d="M32 18l4 8.4 9 1-6.7 6.2 1.8 9L32 38l-8.1 4.6 1.8-9L19 27.4l9-1z" fill="#F5A524"/>`),
);

/** Penny's token jar. */
export const JAR = svg(
  toyPic('penny/jar', 32, 34, 58, `<rect x="14" y="16" width="36" height="42" rx="9" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/><rect x="17" y="8" width="30" height="9" rx="4" fill="#5B3FA8" stroke="#23324A" stroke-width="3"/>
  <g stroke="#F5A524" stroke-width="2" fill="#FFD84D"><circle cx="24" cy="49" r="6"/><circle cx="38" cy="50" r="6"/><circle cx="31" cy="41" r="6"/><circle cx="41" cy="38" r="6"/><circle cx="23" cy="36" r="6"/></g>
  <path d="M19 24v24" stroke="#7DD3FC" stroke-width="3" stroke-linecap="round" opacity=".7"/>`),
);

/** The sign over the floor, with a bulb at every step along its edge. */
export const SIGN = `<svg viewBox="0 0 300 64" role="img" aria-label="Learning Arcade" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="296" height="58" rx="22" fill="#5B3FA8"/><rect x="10" y="10" width="280" height="42" rx="15" fill="none" stroke="#FFF1A8" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 10.6"/><text x="150" y="41" text-anchor="middle" textLength="224" lengthAdjust="spacingAndGlyphs" fill="#FFF8EC" font-size="28" font-weight="700" font-family="Fredoka, sans-serif">Learning Arcade</text></svg>`;

/** A small arcade cabinet in a colour, with a picture on its screen. */
export function cabinet(colour: string, screen: string): string {
  return svg(`${toyPic(`floor/cab_${colourName(colour)}`, 32, 62.500, 60, `<rect x="13" y="3" width="38" height="57" rx="6" fill="${colour}"/><rect x="13" y="3" width="38" height="5" rx="3" fill="#fff" opacity=".35"/>
    <rect x="16" y="6.500" width="32" height="21.500" rx="3" fill="#FFF8EC" stroke="#23324A" stroke-width="2"/><rect x="14.500" y="30" width="35" height="8" rx="3" fill="#23324A"/>
    <circle cx="23" cy="34" r="2.600" fill="#E5484D"/><circle cx="32" cy="34" r="2.600" fill="#FFD84D"/><circle cx="41" cy="34" r="2.600" fill="#3BA7E8"/><rect x="16" y="60" width="32" height="3" rx="1.500" fill="#23324A" opacity=".3"/>`, true)}
    <g transform="translate(18.200 7.600) scale(.43 .4)">${screen}</g>`);
}

/** The trim of a cabinet that has earned a plaque. */
const TRIM: Record<Plaque, [string, string]> = { bronze: [PAL.wood, PAL.orange], silver: [PAL.silver, PAL.slate], gold: [PAL.yellow, PAL.orange] };

/** A whole cabinet for the arcade floor: bulbs, a picture on its screen, big round buttons and a plaque once it is earned. */
export function bigCabinet(colour: string, screen: string, plaque: Plaque | null): string {
  const [a, b] = plaque ? TRIM[plaque] : [colour, colour];
  return svg(
    `<rect x="6" y="170" width="108" height="8" rx="4" fill="#23324A" opacity=".25"/>
    ${toyPic(`floor/cab_${colourName(colour)}`, 60, 175.500, 161.500, `<rect x="9" y="14" width="102" height="156" rx="12" fill="${colour}"/><rect x="9" y="14" width="102" height="14" rx="10" fill="#fff" opacity=".28"/>
    <rect x="17" y="24" width="86" height="58" rx="8" fill="#FFF8EC" stroke="#23324A" stroke-width="3"/><rect x="13" y="89" width="94" height="19" rx="7" fill="#23324A"/>
    <circle cx="36" cy="98.500" r="5.500" fill="#E5484D"/><circle cx="60" cy="98.500" r="5.500" fill="#FFD84D"/><circle cx="84" cy="98.500" r="5.500" fill="#3BA7E8"/>`, true)}
    ${plaque ? toyPic(`floor/trim_${plaque}`, 60, 91, 170, `<rect x="6" y="11" width="108" height="160" rx="15" fill="none" stroke="${b}" stroke-width="8"/><rect x="6" y="11" width="108" height="160" rx="15" fill="none" stroke="${a}" stroke-width="5"/>`) : ''}
    <g fill="#FFF1A8" stroke="#F5A524" stroke-width="1">${Array.from({ length: 8 }, (_, i) => `<circle class="bulb" cx="${17 + i * 12.300}" cy="8" r="4"/>`).join('')}</g>
    <g transform="translate(24 28) scale(1.120 1.060)">${screen}</g>
    ${plaque ? toyPic(`floor/plaque_${plaque}`, 60, 164.500, 46, `<rect x="42" y="158" width="36" height="13" rx="6" fill="${a}" stroke="${b}" stroke-width="2.500"/><path d="M60 160l1.700 3.400 3.800.5-2.800 2.600.7 3.700-3.400-1.800-3.400 1.800.7-3.700-2.800-2.600 3.800-.5z" fill="${b}"/>`) : ''}`,
    '0 0 120 180',
  );
}

/** The sticker for a cabinet's gold plaque. */
export const plaqueArt = (p: Plaque, screen: string): string => svg(
  `<circle cx="32" cy="32" r="29" fill="${TRIM[p][0]}" stroke="${TRIM[p][1]}" stroke-width="4"/><rect x="13" y="18" width="38" height="28" rx="5" fill="#FFF8EC" stroke="#23324A" stroke-width="2.5"/><g transform="translate(15 20) scale(.53)">${screen}</g>`,
);

/** Theirs already. */
export const TICK = svg('<circle cx="32" cy="32" r="29" fill="#5DB143"/><path d="M18 33l10 10 19-20" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>');

/** The sticker for emptying the Second-Go Claw. */
export const CLAW_CLEANER = svg(
  `<circle cx="32" cy="32" r="29" fill="#E5484D" stroke="#FFD84D" stroke-width="4"/><path d="M32 6v14" stroke="#CBD5E1" stroke-width="5"/><path d="M18 40c-2-24 30-24 28 0M18 38l4 8M46 38l-4 8M32 22v22" fill="none" stroke="#CBD5E1" stroke-width="5.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M49 42l2 4.500 5 .5-3.700 3.400 1 5-4.300-2.500-4.400 2.500 1-5-3.600-3.400 5-.5z" fill="#FFD84D"/>`,
);

/** What each cabinet shows on its screen: a cream card with a picture (drawn in a 64 x 48 box). */
const INK = '#23324A';
const word = (t: string, x: number, y: number, size: number, fill = INK) => `<text x="${x}" y="${y}" font-size="${size}" font-weight="800" fill="${fill}" font-family="sans-serif" text-anchor="middle">${t}</text>`;
const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="6.5" fill="#F5A524" stroke="${INK}" stroke-width="2"/>`;
export const SCREENS = {
  count: dot(14, 16) + dot(32, 16) + dot(50, 16) + dot(23, 34) + dot(41, 34),
  sounds: `<path d="M8 19h8l10-8v28l-10-8H8z" fill="#7BC74D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M32 17q5 8 0 16" fill="none" stroke="#5DB143" stroke-width="4" stroke-linecap="round"/>${word('s', 49, 34, 28)}`,
  words: `<rect x="4" y="9" width="56" height="30" rx="7" fill="#F2729B" stroke="${INK}" stroke-width="2.5"/>${word('the', 32, 31, 21, '#FFFFFF')}`,
  pattern: `<circle cx="11" cy="24" r="8" fill="#E5484D" stroke="${INK}" stroke-width="2"/><rect x="24" y="16" width="16" height="16" rx="2" fill="#3BA7E8" stroke="${INK}" stroke-width="2"/><circle cx="53" cy="24" r="8" fill="#E5484D" stroke="${INK}" stroke-width="2"/>`,
  mental: word('+ −', 32, 34, 30),
  tables: `<path d="M22 14l20 20M42 14L22 34" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><circle cx="10" cy="24" r="5" fill="#3BA7E8"/><circle cx="54" cy="24" r="5" fill="#3BA7E8"/>`,
  spell: `${word('abc', 32, 29, 25)}<path d="M10 38h44" stroke="#5DB143" stroke-width="4" stroke-linecap="round"/>`,
  meaning: `<rect x="8" y="6" width="48" height="36" rx="3" fill="#FFFFFF" stroke="${INK}" stroke-width="2.5"/><path d="M32 6v36" stroke="${INK}" stroke-width="2"/><path d="M14 15h12M14 23h12M14 31h9M38 15h12M38 23h12M38 31h9" stroke="#F2729B" stroke-width="3" stroke-linecap="round"/>`,
  mixed: `<path d="M32 4l6 13 14 2-10 9 3 14-13-7-13 7 3-14-10-9 14-2z" fill="#FFD84D" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  review: `<path d="M44 14a16 16 0 1 0 4 14" fill="none" stroke="#8B5CF6" stroke-width="6" stroke-linecap="round"/><path d="M36 5l12 8-10 9z" fill="#8B5CF6"/>`,
};

/** A small rosette for a new personal best. */
export const ROSETTE = svg(
  `<path d="M22 38l-8 22 10-5 6 9 4-24zM42 38l8 22-10-5-6 9-4-24z" fill="#3BA7E8"/>
  <circle cx="32" cy="26" r="20" fill="#FFD84D"/><circle cx="32" cy="26" r="14" fill="#FFF1A8"/>
  <path d="M32 16l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#F5A524"/>`,
);

/** The Prize Counter, small, for the arcade floor. */
export const COUNTER = svg(
  toyPic('floor/counter', 60, 79, 124, `<path d="M6 30h108l6 14v32H0V44z" fill="#D9A066" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/><path d="M8 48h104v20H8z" fill="#7DD3FC" stroke="#23324A" stroke-width="3"/><rect x="0" y="40" width="120" height="8" rx="3" fill="#A86B3C"/>
  <rect x="14" y="8" width="26" height="24" rx="4" fill="#F2729B" stroke="#23324A" stroke-width="3"/><path d="M27 8v24M14 18h26" stroke="#FFF1A8" stroke-width="4"/><path d="M27 8c-10 0-10-9-4-8 4 1 4 5 4 8 0-3 0-7 4-8 6-1 6 8-4 8z" fill="#FFF1A8" stroke="#23324A" stroke-width="2"/>
  <path d="M60 6l5 10 11 1.6-8 7.8 2 11-10-5.200-10 5.200 2-11-8-7.800 11-1.600z" fill="#FFD84D" stroke="#23324A" stroke-width="2.500" stroke-linejoin="round"/><circle cx="96" cy="20" r="12" fill="#7BC74D" stroke="#23324A" stroke-width="3"/><circle cx="92" cy="18" r="2" fill="#23324A"/><circle cx="100" cy="18" r="2" fill="#23324A"/><path d="M91 24q5 4 10 0" fill="none" stroke="#23324A" stroke-width="2" stroke-linecap="round"/>
  <circle cx="28" cy="58" r="6" fill="#E5484D"/><path d="M52 52h14v12H52z" fill="#8B5CF6"/><path d="M92 51l7 13H85z" fill="#F5A524"/>`, true),
  '-3 -4 126 84',
);

/** A stopwatch, for the clock switch. */
export const WATCH = svg(
  `<rect x="27" y="4" width="10" height="7" rx="2" fill="#23324A"/><circle cx="32" cy="36" r="22" fill="#fff" stroke="#23324A" stroke-width="5"/>
  <path d="M32 36V22" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="4" fill="#23324A"/>`,
);
