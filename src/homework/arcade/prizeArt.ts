/** Pictures of the prizes, and Penny in her hats. */
import { PAL } from '../../core/palette';
import { PENNY, TOKEN, cabinet, pennyDrawing, toyPic } from './art';
import { duckSvg } from './games/duckDip';
import { FROG } from './games/bubblePop';
import { fishSvg } from './games/wordFishing';
import { BOX } from './games/riddleBox';

const INK = PAL.ink, S = `stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"`;
const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
/** One drawing inside another, fitted to a box. */
const inside = (art: string, x: number, y: number, w: number, h = w) => art.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `);
const RAINBOW = [PAL.red, PAL.orange, PAL.yellow, PAL.green, PAL.blue];

/** Hats sit on Penny's head, in her own 64 x 64 picture. */
export const HATS: Record<string, string> = {
  'top-hat': `<g transform="rotate(7 34 12)"><path d="M23 13V-3h22v16z" fill="${PAL.navy}" ${S}/><path d="M23 7h22v5H23z" fill="${PAL.red}"/><path d="M17 13h34" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`,
  'sun-hat': `<path d="M21 14C21-1 43-1 43 14z" fill="${PAL.butter}" ${S}/><path d="M21.500 9h21v5h-21z" fill="${PAL.blue}"/><path d="M10 15q22-7 44 0-22 6-44 0z" fill="${PAL.yellow}" ${S}/><circle cx="42" cy="10" r="4" fill="${PAL.pink}" ${S}/>`,
  'bobble-hat': `<path d="M16 17C16-3 48-3 48 17z" fill="${PAL.red}" ${S}/><path d="M22 9q10-7 20 0" fill="none" stroke="#fff" stroke-width="3.500" stroke-dasharray="3 4"/><rect x="14" y="13" width="36" height="7" rx="3.500" fill="${PAL.cream}" ${S}/><circle cx="32" cy="0" r="5" fill="${PAL.cream}" ${S}/>`,
  'flower-crown': `<path d="M13 19Q32 5 51 19" fill="none" stroke="${PAL.leaf}" stroke-width="5" stroke-linecap="round"/>${[[14, 18, PAL.pink], [23, 13, PAL.yellow], [32, 11, PAL.red], [41, 13, PAL.lilac], [50, 18, PAL.orange]].map(([x, y, c]) => `<g transform="translate(${x} ${y})"><g fill="${c}" stroke="${INK}" stroke-width="1.200"><circle cx="0" cy="-3.200" r="3"/><circle cx="3" cy="-.800" r="3"/><circle cx="2" cy="2.800" r="3"/><circle cx="-2" cy="2.800" r="3"/><circle cx="-3" cy="-.800" r="3"/></g><circle r="2" fill="${PAL.butter}"/></g>`).join('')}`,
};
/** Penny, in the hat they picked for her. Her own cap comes off first. */
export function pennyIn(hat?: string): string {
  if (!hat || !HATS[hat]) return PENNY;
  return PENNY.replace(toyPic('penny/penny', 32, 63, 62, pennyDrawing, true), toyPic(`penny/penny_${hat}`, 32, 63, 62, pennyDrawing.replace(/<g transform="rotate\(8 34 12\)">.*?<\/g>/s, HATS[hat]), true)).replace('viewBox="0 0 64 64"', 'viewBox="-2 -8 68 72"');
}

const hatArt = (id: string) => `<svg viewBox="6 -10 52 40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${toyPic(`penny/hat_${id}`, 32, 24, 46, HATS[id], true)}</svg>`;
const wrapArt = (c: string) => svg(`<rect x="5" y="10" width="54" height="44" rx="8" fill="${c}" ${S}/><path d="M14 10v44M27 10v44M40 10v44M52 10v44" stroke="#fff" stroke-width="4" opacity=".45"/>${inside(cabinet(c, ''), 16, 12, 34, 40)}`);
const car = `<path d="M4 44V32l14-3 9-12h18l8 13 8 3v11z" fill="${PAL.red}" ${S}/><path d="M29 21h13l5 9H23z" fill="${PAL.sky}" stroke="${INK}" stroke-width="2"/><circle cx="18" cy="46" r="8" fill="${INK}"/><circle cx="48" cy="46" r="8" fill="${INK}"/><circle cx="18" cy="46" r="3" fill="${PAL.silver}"/><circle cx="48" cy="46" r="3" fill="${PAL.silver}"/>`;

/** Up out of his box, as he is at the end of a round. */
const PROFESSOR = svg(toyPic('prizes/professor', 32, 32, 63, inside(BOX.replaceAll('rb-in', 'pz-in').replaceAll(/ data-pic="[^"]*"/g, '').replace('<g class="lid">', '<g opacity="0">').replace('class="prof"', ''), 0, 0, 64)));

export const PRIZE_ART: Record<string, string> = {
  'star-sticker': svg(toyPic('prizes/star_flat', 32, 32, 60, `<path d="M32 5l8 18 20 2-15 13 5 20-18-11-18 11 5-20L4 25l20-2z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="3" stroke-linejoin="round"/>`)),
  'duck-sticker': svg(`<path d="M6 48q6-6 13 0t13 0 13 0 13 0v10H6z" fill="${PAL.sky}"/>${inside(duckSvg(1), 7, 3, 50, 48)}`),
  'rainbow-sticker': svg(`${RAINBOW.map((c, i) => `<path d="M${6 + i * 5} 48a${26 - i * 5} ${26 - i * 5} 0 0 1 ${52 - i * 10} 0" fill="none" stroke="${c}" stroke-width="5.400"/>`).join('')}<g fill="#fff" ${S}><ellipse cx="13" cy="50" rx="11" ry="7"/><ellipse cx="51" cy="50" rx="11" ry="7"/></g>`),
  'fish-sticker': svg(`${inside(fishSvg(PAL.orange), 3, 12, 58, 40)}`),
  'racer-sticker': svg(`<path d="M2 20h14M0 30h10" stroke="${PAL.steel}" stroke-width="3" stroke-linecap="round"/>${toyPic('racers/zippy', 32, 54, 60, car, true)}`),
  'joke-sticker': svg(`<path d="M32 28c-7-8-20-5-24 5-3-3-7 0-6 5 3 11 23 11 30-2 7 13 27 13 30 2 1-5-3-8-6-5-4-10-17-13-24-5z" fill="${PAL.lilac}" ${S}/>`),
  'top-hat': hatArt('top-hat'), 'sun-hat': hatArt('sun-hat'), 'bobble-hat': hatArt('bobble-hat'), 'flower-crown': hatArt('flower-crown'),
  'teal-wrap': wrapArt(PAL.teal), 'lilac-wrap': wrapArt(PAL.lilac), 'sunny-wrap': wrapArt(PAL.yellow), 'mint-wrap': wrapArt(PAL.mint),
  'toy-duck': duckSvg(0),
  'toy-frog': FROG,
  'toy-racer': svg(toyPic('racers/zippy', 32, 54, 62, car, true)),
  'toy-pinball': svg(toyPic('prizes/pinball', 32, 32, 62, `<path d="M10 14h36l12 40H4z" fill="${PAL.purple}" ${S}/><circle cx="24" cy="26" r="5" fill="${PAL.red}" ${S}/><circle cx="39" cy="28" r="5" fill="${PAL.yellow}" ${S}/><circle cx="31" cy="39" r="5" fill="${PAL.blue}" ${S}/><rect x="10" y="3" width="36" height="12" rx="4" fill="${PAL.teal}" ${S}/><circle cx="50" cy="47" r="3" fill="${PAL.silver}" stroke="${INK}" stroke-width="1.500"/>`)),
  'toy-claw': svg(toyPic('prizes/mini_claw', 32, 32, 63, `<rect x="10" y="3" width="44" height="58" rx="7" fill="${PAL.red}" ${S}/><rect x="15" y="11" width="34" height="33" rx="3" fill="${PAL.sky}" ${S}/><path d="M32 12v8M26 28c0-10 12-10 12 0" fill="none" stroke="${PAL.slate}" stroke-width="3" stroke-linecap="round"/><circle cx="23" cy="39" r="4.500" fill="${PAL.pink}"/><circle cx="33" cy="39" r="4.500" fill="${PAL.yellow}"/><circle cx="42" cy="39" r="4.500" fill="${PAL.green}"/><rect x="35" y="48" width="14" height="9" rx="2" fill="${INK}"/><circle cx="22" cy="52" r="4" fill="${PAL.butter}"/>`)),
  'toy-professor': PROFESSOR,
  'sweet-bench': svg(toyPic('prizes/bench', 32, 32, 63, `<path d="M8 38h48v8H8z" fill="${PAL.oak}" ${S}/><path d="M14 46v12M50 46v12" stroke="${INK}" stroke-width="5"/><g fill="#fff" ${S}><rect x="8" y="12" width="20" height="25" rx="6"/><rect x="36" y="12" width="20" height="25" rx="6"/></g><rect x="10" y="7" width="16" height="6" rx="2" fill="${PAL.red}" ${S}/><rect x="38" y="7" width="16" height="6" rx="2" fill="${PAL.blue}" ${S}/>${[[14, 31, PAL.pink], [21, 32, PAL.yellow], [17, 25, PAL.green], [42, 31, PAL.orange], [49, 32, PAL.purple], [46, 25, PAL.teal]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="3.600" fill="${c}"/>`).join('')}`)),
  'penny-statue': svg(toyPic('prizes/statue', 32, 32, 64, `<path d="M14 60l4-14h28l4 14z" fill="${PAL.stone}" ${S}/>${inside(TOKEN, 10, 0, 44, 46)}<circle cx="26" cy="21" r="2.500" fill="${INK}"/><circle cx="38" cy="21" r="2.500" fill="${INK}"/><path d="M26 29q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.500" stroke-linecap="round"/>`)),
  'duck-pond': svg(toyPic('prizes/pond', 32, 34, 63, `<ellipse cx="32" cy="46" rx="29" ry="14" fill="${PAL.stone}" ${S}/><ellipse cx="32" cy="45" rx="23" ry="9.500" fill="${PAL.sky}"/>${inside(duckSvg(3), 8, 14, 30, 30)}${inside(duckSvg(1), 32, 22, 24, 24)}`)),
  'bulb-arch': svg(toyPic('prizes/arch', 32, 32, 62, `<path d="M9 60V32a23 23 0 0 1 46 0v28" fill="none" stroke="${INK}" stroke-width="11"/><path d="M9 60V32a23 23 0 0 1 46 0v28" fill="none" stroke="${PAL.plum}" stroke-width="7"/><path d="M9 57V32a23 23 0 0 1 46 0v27" fill="none" stroke="${PAL.butter}" stroke-width="5" stroke-linecap="round" stroke-dasharray="0 8.600"/>`)),
};
