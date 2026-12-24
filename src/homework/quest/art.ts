/**
 * Maths Quest's own characters and places, drawn as SVG: Rowan the map-maker
 * (wide-brimmed hat, satchel and rolled map), Fidget the fox, a little
 * landmark for each region, and the treasure map whose discoveries appear one
 * region at a time. All original.
 */
import { PAL } from '../../core/palette';
import { h, htmlEl } from '../../ui/dom';
import { sleepy } from '../worlds/locked';
import type { Station, Track } from '../worlds/world';
import type { Region } from './regions';
import { findPic, islandPic, lidPics, lockPic, rosePic, turningPic } from './blender';

const INK = '#23324A';

export const ROWAN = `<svg class="nr-nova mq-rowan" viewBox="0 0 120 150" role="img" aria-label="Rowan the map-maker" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 150v-34c0-18 14-30 30-30s30 12 30 30v34z" fill="#2EC4B6" stroke="${INK}" stroke-width="4"/>
  <path d="M38 92l44 46" stroke="#A86B3C" stroke-width="7"/><rect x="72" y="122" width="26" height="20" rx="4" fill="#A86B3C" stroke="${INK}" stroke-width="3"/>
  <path d="M30 116l-14 18" stroke="${INK}" stroke-width="10" stroke-linecap="round"/><path d="M30 116l-14 18" stroke="#2EC4B6" stroke-width="6" stroke-linecap="round"/>
  <rect x="2" y="124" width="30" height="12" rx="6" fill="#FFF8EC" stroke="${INK}" stroke-width="3" transform="rotate(-30 17 130)"/>
  <circle cx="60" cy="56" r="30" fill="#A86B3C" stroke="${INK}" stroke-width="4"/>
  <path d="M32 50c4-16 16-24 28-24s24 8 28 24c-10-6-18-8-28-8s-18 2-28 8z" fill="#23324A"/>
  <ellipse cx="60" cy="30" rx="46" ry="9" fill="#D9A066" stroke="${INK}" stroke-width="4"/>
  <path d="M38 30c0-16 10-24 22-24s22 8 22 24z" fill="#D9A066" stroke="${INK}" stroke-width="4"/><path d="M38 26h44" stroke="#A86B3C" stroke-width="5"/>
  <circle cx="49" cy="58" r="4.5" fill="${INK}"/><circle cx="71" cy="58" r="4.5" fill="${INK}"/>
  <circle cx="50.5" cy="56.5" r="1.5" fill="#FFFFFF"/><circle cx="72.5" cy="56.5" r="1.5" fill="#FFFFFF"/>
  <path d="M52 70c5 5 11 5 16 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

export const FIDGET = `<svg class="nr-beep mq-fidget" viewBox="0 0 100 110" role="img" aria-label="Fidget the fox" xmlns="http://www.w3.org/2000/svg">
  <path d="M70 92c22 4 28-16 18-30-4 14-12 20-22 18z" fill="#F5A524" stroke="${INK}" stroke-width="3"/><path d="M84 66c6 6 6 12 4 16-4-2-6-6-6-10z" fill="#FFFFFF"/>
  <ellipse cx="50" cy="84" rx="24" ry="20" fill="#F5A524" stroke="${INK}" stroke-width="3"/><ellipse cx="50" cy="90" rx="12" ry="12" fill="#FFF8EC"/>
  <path d="M20 22l12 22 10-10zM80 22L68 44 58 34z" fill="#F5A524" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M24 30l7 12 5-5zM76 30l-7 12-5-5z" fill="#FFC2A1"/>
  <path d="M18 48c0-14 14-22 32-22s32 8 32 22c0 12-14 24-32 28-18-4-32-16-32-28z" fill="#F5A524" stroke="${INK}" stroke-width="3"/>
  <path d="M30 56c6 6 12 10 20 18 8-8 14-12 20-18-6 2-14 2-20 0-6 2-14 2-20 0z" fill="#FFF8EC"/>
  <circle cx="38" cy="48" r="4.5" fill="${INK}"/><circle cx="62" cy="48" r="4.5" fill="${INK}"/><circle cx="39.5" cy="46.5" r="1.4" fill="#FFFFFF"/><circle cx="63.5" cy="46.5" r="1.4" fill="#FFFFFF"/>
  <ellipse cx="50" cy="66" rx="5" ry="4" fill="${INK}"/>
</svg>`;

/** A chunky wooden padlock peg. */
const PEG = `<g class="nr-lock"><path d="M50 62V50a10 10 0 0 1 20 0v12" fill="none" stroke="${INK}" stroke-width="11"/><path d="M50 62V50a10 10 0 0 1 20 0v12" fill="none" stroke="${PAL.wood}" stroke-width="5"/><rect x="42" y="58" width="36" height="28" rx="8" fill="${PAL.oak}" stroke="${INK}" stroke-width="4"/><path d="M48 66h10M62 79h10" stroke="${PAL.wood}" stroke-width="2.5" stroke-linecap="round"/><circle cx="60" cy="70" r="4.5" fill="${INK}"/><path d="M60 70v8" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;

/** A region's landmark, on an island. A locked one is still a folded-up board, in its own colours gone pale, held shut by a wooden peg. */
export function regionSvg(rg: Region, locked = false): string {
  const [land, accent] = rg.look;
  const lm: Record<string, string> = {
    meadow: `<path d="M24 82c10-22 30-30 50-24s30 18 34 24z" fill="${accent}" opacity=".5"/>${[[38, 70, '#F2729B'], [56, 64, '#FFD84D'], [74, 72, '#FFFFFF'], [88, 66, '#F2729B']].map(([x, y, c]) => `<path d="M${x} ${+y + 14}v-10" stroke="${accent}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="6" fill="${c}" stroke="${INK}" stroke-width="2"/>`).join('')}<ellipse cx="60" cy="46" rx="8" ry="10" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M52 40c4-6 12-6 16 0z" fill="#A86B3C" stroke="${INK}" stroke-width="2"/><circle cx="42" cy="52" r="15" fill="none" stroke="#F5A524" stroke-width="5"/><circle cx="78" cy="50" r="15" fill="none" stroke="#3BA7E8" stroke-width="5"/><circle cx="42" cy="52" r="6" fill="#E5484D"/><circle cx="78" cy="50" r="6" fill="#8B5CF6"/>`,
    village: `<rect x="28" y="50" width="26" height="30" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M24 52l17-18 17 18z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="62" y="42" width="30" height="38" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><circle cx="77" cy="56" r="7" fill="#7DD3FC" stroke="${INK}" stroke-width="2.5"/><path d="M58 44h38l-19-16z" fill="#3BA7E8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="36" y="64" width="10" height="16" fill="${accent}"/>`,
    pwoods: `${[[34, 70, 1], [60, 60, 1.25], [86, 70, 1]].map(([x, y, k]) => `<path d="M${x} ${+y + 16}v-10" stroke="#A86B3C" stroke-width="5"/><path d="M${x} ${+y - 26 * +k}l${16 * +k} ${30 * +k}h-${32 * +k}z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`).join('')}<circle cx="48" cy="40" r="4" fill="#FFD84D"/><rect x="68" y="36" width="7" height="7" fill="#F2729B"/><circle cx="88" cy="40" r="4" fill="#FFD84D"/><path d="M60 88V50" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/><path d="M44 46h28l10 8-10 8H44z" fill="#FFF1A8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
    sfalls: `<path d="M30 30h60v14H30z" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M42 44v34M60 44v34M78 44v34" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round"/><path d="M42 44v34M60 44v34M78 44v34" stroke="${accent}" stroke-width="3" stroke-linecap="round" stroke-dasharray="6 6"/><ellipse cx="60" cy="84" rx="38" ry="8" fill="${accent}" opacity=".7"/><circle cx="60" cy="40" r="17" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M60 40V30M60 40h7" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
    mmountain: `<path d="M18 84L52 26l16 24 10-14 26 48z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M44 40l8-14 8 14-8 4z" fill="#FFFFFF"/><path d="M74 44l4-8 6 10z" fill="#FFFFFF"/>`,
    mountain: `<path d="M18 84L52 26l16 24 10-14 26 48z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M44 40l8-14 8 14-8 4z" fill="#FFFFFF"/><path d="M52 26v-14" stroke="${INK}" stroke-width="3"/><path d="M53 12h14l-4 5 4 5H53z" fill="#E5484D" stroke="${INK}" stroke-width="2"/>`,
    valley: `<path d="M12 84c18-22 32-22 48-4 16-18 30-18 48 4z" fill="${accent}" opacity=".55"/><rect x="44" y="42" width="32" height="44" fill="#D9A066" stroke="${INK}" stroke-width="3"/><path d="M40 28l20-16 20 16z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="60" cy="44" r="18" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M60 44V32M60 44l9 5" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
    harbour: `<path d="M16 76h88" stroke="${accent}" stroke-width="10" stroke-linecap="round" opacity=".5"/><path d="M34 62h52l-8 14H42z" fill="#A86B3C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M60 62V22" stroke="${INK}" stroke-width="3"/><path d="M62 24l22 30H62z" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M58 28L40 54h18z" fill="#F2729B" stroke="${INK}" stroke-width="3"/>`,
    mwoods: `<path d="M22 84V70M98 84V70" stroke="#A86B3C" stroke-width="5"/><path d="M22 34l15 38H7zM98 34l15 38H83z" fill="#86CC63" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M40 40h14a7 7 0 1 1 12 0h14v14a7 7 0 1 1 0 12v14H40V66a7 7 0 1 0 0-12z" fill="${accent}" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`,
    ffalls: `<path d="M24 30h72v12H24z" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M36 42c0 18-6 30-6 40M60 42v40M84 42c0 18 6 30 6 40" stroke="${accent}" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M36 42c0 18-6 30-6 40M60 42v40M84 42c0 18 6 30 6 40" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-dasharray="5 6"/>`,
    city: `<rect x="22" y="46" width="20" height="36" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><path d="M48 82V28l12-10 12 10v54z" fill="${accent}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="78" y="40" width="22" height="42" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><circle cx="89" cy="30" r="9" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><path d="M56 44h8M56 56h8M56 68h8" stroke="#FFFFFF" stroke-width="4"/>`,
    market: `<rect x="28" y="60" width="64" height="24" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M32 60V38M88 60V38" stroke="${INK}" stroke-width="4"/><path d="M22 40l8-18h60l8 18z" fill="#FFF8EC" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M36 22h12l-3 18H32zM60 22h12l3 18H60z" fill="${accent}"/><circle cx="46" cy="55" r="7" fill="#E5484D" stroke="${INK}" stroke-width="2.5"/><circle cx="60" cy="55" r="7" fill="#7BC74D" stroke="${INK}" stroke-width="2.5"/><circle cx="74" cy="55" r="7" fill="#F5A524" stroke="${INK}" stroke-width="2.5"/>`,
    cove: `<path d="M12 70h96" stroke="${accent}" stroke-width="12" stroke-linecap="round" opacity=".45"/><circle cx="60" cy="50" r="28" fill="#FFF8EC" stroke="${INK}" stroke-width="3.5"/><path d="M60 26l8 24h-16z" fill="#E5484D"/><path d="M60 74l8-24h-16z" fill="${INK}"/><circle cx="60" cy="50" r="4" fill="#FFD84D"/>`,
    island: `<ellipse cx="60" cy="78" rx="40" ry="10" fill="${accent}"/><path d="M62 76c-2-18 0-32 6-44" stroke="#A86B3C" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M68 32c-10-10-24-8-30 0 10-2 20 0 30 0zM68 32c4-12 18-16 28-10-10 2-20 6-28 10zM68 32c12-4 24 2 28 12-10-6-20-8-28-12z" fill="#5DB143" stroke="${INK}" stroke-width="2.5"/><path d="M28 66l10-8 10 8v10H28z" fill="#A86B3C" stroke="${INK}" stroke-width="2.5"/><path d="M28 66h20" stroke="#FFD84D" stroke-width="3"/>`,
  };
  const pic = lm[rg.id] ?? '';
  const drawn = locked
    ? lockPic(rg.id, `${sleepy(`<path d="M8 26l50 8v62L8 88zM112 26l-50 8v62l50-8z" fill="${land}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><g transform="translate(18 18) scale(.7)">${pic}</g>`)}<path d="M8 90l50 8h4l50-8v7l-50 8h-4L8 97z" fill="${PAL.oak}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${PEG}`)
    : islandPic(rg.id, `<ellipse cx="60" cy="78" rx="56" ry="31" fill="${PAL.butter}" opacity=".75"/><ellipse cx="60" cy="72" rx="54" ry="34" fill="${land}" stroke="${INK}" stroke-width="4"/>${pic}`);
  return `<svg class="nr-planet-art mq-region" viewBox="0 0 120 110" role="img" aria-label="${rg.name}${locked ? ' (locked)' : ''}" xmlns="http://www.w3.org/2000/svg">${drawn}</svg>`;
}

/** Each discovery's little picture on the treasure map. */
const FIND: Record<string, string> = {
  acorn: `<ellipse cx="0" cy="4" rx="9" ry="11" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><path d="M-10 -2c4-8 16-8 20 0z" fill="#A86B3C" stroke="${INK}" stroke-width="2.5"/>`,
  key: `<circle cx="-6" cy="0" r="7" fill="none" stroke="#F5A524" stroke-width="5"/><path d="M1 0h14M10 0v6M14 0v5" stroke="#F5A524" stroke-width="5"/>`,
  feather: `<path d="M-10 12C-6-4 4-12 12-14 8-4 2 8-10 12z" fill="#F2729B" stroke="${INK}" stroke-width="2.5"/><path d="M-10 12L8-10" stroke="${INK}" stroke-width="2"/>`,
  pearl: `<circle cx="0" cy="0" r="10" fill="#FFF8EC" stroke="${INK}" stroke-width="3"/><circle cx="-3" cy="-3" r="3" fill="#FFFFFF"/>`,
  crystal: `<path d="M0-14l8 10-8 18-8-18z" fill="#7DD3FC" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  compass: `<circle cx="0" cy="0" r="12" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><path d="M0-9l4 9h-8z" fill="#E5484D"/><path d="M0 9l4-9h-8z" fill="${INK}"/>`,
  bell: `<path d="M-10 8c0-14 4-20 10-20s10 6 10 20z" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><circle cx="0" cy="11" r="3" fill="${INK}"/>`,
  lantern: `<rect x="-8" y="-8" width="16" height="20" rx="3" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><path d="M-5-8l5-6 5 6" fill="none" stroke="${INK}" stroke-width="3"/>`,
  shell: `<path d="M0-12l12 20h-24z" fill="#F2729B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M0-12v20M0-12l-6 20M0-12l6 20" stroke="${INK}" stroke-width="1.5"/>`,
  telescope: `<path d="M-14 6l24-14 4 7-24 14z" fill="#D9A066" stroke="${INK}" stroke-width="3"/><path d="M-4 8l-6 10M-4 8l4 10" stroke="${INK}" stroke-width="2.5"/>`,
  crown: `<path d="M-13 8v-16l7 8 6-10 6 10 7-8v16z" fill="#FFD84D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  purse: `<path d="M-12-2h24c4 14-2 16-12 16S-16 12-12-2z" fill="#F2729B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M-11-3c0-8 22-8 22 0" fill="none" stroke="#F5A524" stroke-width="4"/><circle cx="-2" cy="-11" r="3" fill="#F5A524"/><circle cx="4" cy="-11" r="3" fill="#F5A524"/>`,
  anchor: `<circle cx="0" cy="-11" r="4" fill="none" stroke="#94A3B8" stroke-width="3.5"/><path d="M0-7v19M-7-2H7M-12 3c1 7 6 10 12 10s11-3 12-10" fill="none" stroke="#94A3B8" stroke-width="4.5" stroke-linecap="round"/>`,
  chest: `<rect x="-13" y="-4" width="26" height="16" rx="3" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><path d="M-13-4c0-8 26-8 26 0" fill="#A86B3C" stroke="${INK}" stroke-width="3"/><rect x="-3" y="-2" width="6" height="7" fill="#FFD84D"/>`,
};

/** One discovery by itself. */
export const findSvg = (id: string): string => `<svg viewBox="-22 -22 44 44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle r="20" fill="${PAL.butter}" stroke="${PAL.white}" stroke-width="3"/>${findPic(id, 38, FIND[id] ?? '')}</svg>`;

/** The discovery just won, big, turning round to be admired. */
export const prizeSvg = (id: string, track: Track): string => `<svg class="mq-prize" viewBox="-22 -22 44 44" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle r="21" fill="${PAL.butter}" stroke="${PAL.white}" stroke-width="2"/><g class="nr-glow">${turningPic(id, track === 'R' ? 'r' : '3', 40, FIND[id] ?? '')}</g></svg>`;

/** The treasure map: one spot per region, its discovery drawn once found (dashed until then). */
export function treasureMapSvg(found: Set<string>, glow: string | undefined, stations: Station[]): string {
  const n = stations.length, cols = n > 5 ? Math.ceil(n / 2) : n, rows = Math.ceil(n / cols);
  const W = 40 + cols * 44, H = 34 + rows * 44;
  // A sheet of parchment that has been folded up in a pocket
  let body = `<path d="M6 8c20-6 ${W - 40} 6 ${W - 12} 0v${H - 14}c-20 6-${W - 40}-6-${W - 12} 0z" fill="${PAL.cream}" stroke="${PAL.wood}" stroke-width="4" stroke-linejoin="round"/>`;
  for (let i = 1; i < cols; i++) body += `<path d="M${10 + i * 44} 9v${H - 16}" stroke="${PAL.sand}" stroke-width="2"/>`;
  if (rows > 1) body += `<path d="M9 ${8 + 44}h${W - 18}" stroke="${PAL.sand}" stroke-width="2"/>`;
  stations.forEach((st, i) => {
    const x = 32 + (i % cols) * 44, y = 30 + Math.floor(i / cols) * 44;
    const got = found.has(st.part.id);
    body += got
      ? `<circle cx="${x}" cy="${y}" r="19" fill="${PAL.butter}" stroke="${PAL.white}" stroke-width="3"/><g transform="translate(${x} ${y})"${glow === st.part.id ? ' class="nr-glow"' : ''}>${findPic(st.part.id, 38, FIND[st.part.id] ?? '')}</g>`
      : `<circle cx="${x}" cy="${y}" r="13" fill="none" stroke="${PAL.stone}" stroke-width="2.5" stroke-dasharray="5 4"/><path d="M${x - 5} ${y - 5}l10 10M${x + 5} ${y - 5}l-10 10" stroke="${PAL.stone}" stroke-width="2.5"/>`;
  });
  return `<svg class="nr-rocket mq-treasure" viewBox="0 0 ${W} ${H}" role="img" aria-label="The treasure map: ${found.size} of ${n} discoveries found" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

/** How many round spaces join one place to the next. */
const BETWEEN = 3;
/** The inside of the box lid: a painted sea in a wooden frame, and a path of round spaces that light up behind each finished place. */
export function boxLid(area: HTMLElement, spots: [number, number][], done: boolean[]): void {
  const wave = (x: number, y: number) => `<path d="M${x} ${y}q9-9 18 0t18 0t18 0" fill="none" stroke="${PAL.blue}" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;
  const rose = `<svg class="mq-rose" viewBox="-56 -56 112 112" aria-hidden="true">${rosePic(`<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><circle r="42" fill="${PAL.cream}" opacity=".85"/><path d="M0-52l9 43h-18zM0 52l9-43h-18z" fill="${PAL.red}"/><path d="M-52 0l43 9v-18zM52 0l-43 9v-18z" fill="${PAL.butter}"/><circle r="6" fill="${PAL.oak}"/></g>`)}</svg>`;
  area.classList.add('mq-lid');
  area.prepend(htmlEl(`<svg class="mq-sea" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${[[60, 50], [330, 40], [600, 360], [800, 60], [180, 350], [430, 210], [700, 200], [40, 220]].map(([x, y]) => wave(x, y)).join('')}</svg>`), htmlEl(rose));
  lidPics(area);
  spots.slice(1).forEach(([x2, y2], i) => {
    const [x1, y1] = spots[i];
    for (let k = 1; k <= BETWEEN; k++) {
      const t = 0.36 + (0.28 * (k - 1)) / (BETWEEN - 1), bow = Math.sin(t * Math.PI) * (i % 2 ? -1 : 1) * 1.2;
      area.append(h('i', { class: `mq-space${done[i] ? ' lit' : ''}`, 'aria-hidden': 'true', style: `left:${(x1 + (x2 - x1) * t + bow).toFixed(1)}%;top:${(y1 + (y2 - y1) * t).toFixed(1)}%` }));
    }
  });
}
