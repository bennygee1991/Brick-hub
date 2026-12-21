/**
 * The 24 toy icons for buttons (shared art X-13): a 3 px ink line, palette fills and one white
 * highlight, so every one reads on a green, blue or cream button and never needs a word.
 *
 * These are a set of their own beside `icons` while the look is being agreed.
 */
import { PAL } from '../core/palette';

const { ink, white, yellow, orange, red, blue, green, pink, purple, sky, oak, wood, cream, butter, mint, peach } = PAL;
const L = `stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string) => `<svg viewBox="0 0 64 64" class="icon toy" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
/** A filled shape with the ink line. */
const shape = (d: string, fill: string) => `<path d="${d}" fill="${fill}" ${L}/>`;
/** A fat rounded line with the ink line round it. */
const line = (d: string, fill: string, w = 9) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w + 6}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${L}/>`;
const shine = (d: string, w = 3.5) => `<path d="${d}" fill="none" stroke="${white}" stroke-width="${w}" stroke-linecap="round" opacity=".9"/>`;
const thin = (d: string, w = 3) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** One fat arrow, turned four ways. The highlight stays at the top left. */
const arrow = (turn: number, hi: string) => svg(`<g transform="rotate(${turn} 32 32)">${line('M40 14L22 32l18 18', yellow, 11)}</g>${shine(hi)}`);
const speaker = shape('M8 25h10l14-12v38L18 39H8z', yellow) + shine('M14 29v5M26 22v5');
const glass = (inside: string) => line('M42 42l11 11', orange, 7) + disc(27, 27, 18, sky) + shine('M16 24c1-4 4-7 8-8') + inside;

export const toyIcons = {
  play: svg(shape('M19 14c0-4 4-6 7.500-4l26 17.500c3.500 2.300 3.500 6.700 0 9L26.500 54c-3.500 2-7.500 0-7.500-4z', white) + `<path d="M26 20v18" stroke="${butter}" stroke-width="5" stroke-linecap="round"/>`),
  pause: svg(`<rect x="13" y="11" width="15" height="42" rx="6" fill="${white}" ${L}/><rect x="36" y="11" width="15" height="42" rx="6" fill="${white}" ${L}/><path d="M19 19v14M42 19v14" stroke="${butter}" stroke-width="4" stroke-linecap="round"/>`),
  back: svg(line('M52 32H16M29 16L13 32l16 16', yellow) + shine('M17 28l9-9')),
  home: svg(shape('M14 30h36v22c0 2-1 3-3 3H17c-2 0-3-1-3-3z', cream) + shape('M27 55V41c0-3 2-5 5-5s5 2 5 5v14z', blue) + shape('M6 33L29 11c2-2 4-2 6 0l23 22c2 2 0 5-3 5H9c-3 0-5-3-3-5z', red) + shine('M18 29l11-10')),
  again: svg(line('M47 20A20 20 0 1 0 52 34', yellow, 8) + shape('M54 8v17H37z', yellow) + shine('M17 25c2-4 5-7 9-8')),
  soundOn: svg(speaker + thin('M41 23c5 5 5 13 0 18M49 16c9 9 9 23 0 32', 5)),
  soundOff: svg(speaker + line('M42 24l14 16M56 24L42 40', red, 4)),
  music: svg(line('M23 45V16l27-6v28', purple, 5) + `<ellipse cx="17" cy="47" rx="9" ry="7.500" fill="${purple}" ${L}/><ellipse cx="44" cy="41" rx="9" ry="7.500" fill="${purple}" ${L}/>` + shine('M12 45c1-2 3-3 5-3')),
  settings: svg(`<g fill="${orange}" ${L}>${[0, 45, 90, 135].map((a) => `<rect x="26" y="5" width="12" height="54" rx="4" transform="rotate(${a} 32 32)"/>`).join('')}</g><circle cx="32" cy="32" r="19" fill="${orange}"/>` + disc(32, 32, 8, cream) + shine('M20 28c1-4 4-7 8-8')),
  help: svg(disc(32, 32, 25, blue) + `<path d="M24 25c0-5 3.500-8 8-8s8 3 8 7.500c0 6-8 6-8 12" fill="none" stroke="${white}" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="46.500" r="3.800" fill="${white}"/>` + shine('M13 28c1-5 4-9 8-11', 3)),
  tick: svg(line('M13 34l13 13 26-29', green, 10) + shine('M17 34l8 8')),
  close: svg(line('M17 17l30 30M47 17L17 47', red, 10) + shine('M17 16l9 9')),
  left: arrow(0, 'M23 29l11-11'),
  right: arrow(180, 'M26 18l11 11'),
  up: arrow(90, 'M19 34l10-10'),
  down: arrow(270, 'M17 24l11 11'),
  zoomIn: svg(glass(line('M27 19v16M19 27h16', white, 3.5))),
  zoomOut: svg(glass(line('M19 27h16', white, 3.5))),
  undo: svg(line('M20 25h19a12.500 12.500 0 0 1 0 25H26', orange, 8) + shape('M24 9v32L6 25z', orange) + shine('M13 24l7-6')),
  camera: svg(shape('M22 18l4-7h12l4 7z', purple) + `<rect x="6" y="17" width="52" height="37" rx="9" fill="${purple}" ${L}/>` + disc(32, 35, 13, cream) + disc(32, 35, 7.5, sky) + `<circle cx="49" cy="26" r="3" fill="${yellow}"/>` + shine('M13 27v6')),
  map: svg(shape('M6 15l17-5v44L6 59z', butter) + shape('M23 10l18 5v44l-18-5z', mint) + shape('M41 15l17-5v44l-17 5z', butter) + `<path d="M13 44c6-12 12 2 20-8" fill="none" stroke="${orange}" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 7"/>` + thin('M40 27l9 9M49 27l-9 9', 4.5).replace(ink, red) + shine('M11 20l7-2')),
  book: svg(shape('M6 15c9-4 18-3 26 3v38c-8-6-17-7-26-3z', pink) + shape('M58 15c-9-4-18-3-26 3v38c8-6 17-7 26-3z', blue) + `<path d="M39 25c4-2 8-3 12-2M39 34c4-2 8-3 12-2" stroke="${white}" stroke-width="3.500" stroke-linecap="round" fill="none"/>` + shine('M12 21c4-1 8-1 12 1')),
  basket: svg(thin('M16 30C16 6 48 6 48 30', 10) + `<path d="M16 30C16 6 48 6 48 30" fill="none" stroke="${wood}" stroke-width="4.500"/>` + disc(24, 27, 8, red) + disc(39, 27, 8, green) + shape('M7 30h50l-6 23c-.600 2.500-2 4-4.500 4h-29c-2.500 0-3.900-1.500-4.500-4z', oak) + `<path d="M12 41h40M24 33l2 22M40 33l-2 22" stroke="${wood}" stroke-width="3" stroke-linecap="round"/>` + shine('M13 35h7')),
  twoChildren: svg(shape('M5 57c0-12 6-19 14.500-19S34 45 34 57z', blue) + shape('M30 57c0-12 6-19 14.500-19S59 45 59 57z', pink) + disc(19.5, 24, 12, peach) + disc(44.5, 24, 12, peach) + shape('M8 22C8 6 31 6 31 22c-7 0-10-2-12-5-2 3-5 5-11 5z', wood) + shape('M33 25C31 7 58 7 56 25c-3-1-5-4-6-8-4 4-10 5-17 8z', oak) + `<g fill="${ink}"><circle cx="15.500" cy="27" r="1.800"/><circle cx="23.500" cy="27" r="1.800"/><circle cx="40.500" cy="28" r="1.800"/><circle cx="48.500" cy="28" r="1.800"/></g>` + shine('M12 50c1-3 2-5 4-6', 3)),
} as const;

export type ToyIconName = keyof typeof toyIcons;
