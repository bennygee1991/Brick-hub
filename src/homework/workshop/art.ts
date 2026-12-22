/**
 * The Invention Workshop's own characters and things, drawn as SVG: Tilly (a
 * young inventor with goggles and a toolbelt), Cog (her round little
 * mechanical helper), the machines, and the robot that gets one part for
 * every machine finished. All original.
 */
import { PAL } from '../../core/palette';
import { COVER, padlock, sleepy } from '../worlds/locked';
import { MACHINES, type Machine } from './machines';

const INK = PAL.ink;

export const TILLY = `<svg class="nr-nova tw-tilly" viewBox="0 0 120 150" role="img" aria-label="Tilly the inventor" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 150v-34c0-18 14-30 30-30s30 12 30 30v34z" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/>
  <path d="M44 98h32v22h12v28H32v-28h12z" fill="#7BC74D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M44 92l-6-6M76 92l6-6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 130h60" stroke="#A86B3C" stroke-width="8"/><rect x="52" y="125" width="16" height="11" rx="2" fill="#FFD84D" stroke="${INK}" stroke-width="2.5"/>
  <path d="M30 116l-12 20M90 116l10 10" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M30 116l-12 20M90 116l10 10" stroke="#FFF8EC" stroke-width="6" stroke-linecap="round"/>
  <path d="M100 126l10-14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="111" cy="110" r="6" fill="none" stroke="${INK}" stroke-width="4"/>
  <circle cx="88" cy="18" r="13" fill="#D9774B" stroke="${INK}" stroke-width="3"/>
  <path d="M100 4L80 26" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M100 4L80 26" stroke="#FFD84D" stroke-width="4" stroke-linecap="round"/>
  <circle cx="60" cy="54" r="32" fill="#FFC2A1" stroke="${INK}" stroke-width="4"/>
  <path d="M26 56c-2-26 14-40 34-40s36 14 34 40c-6-12-14-18-22-20-10 6-26 8-46 20z" fill="#D9774B" stroke="${INK}" stroke-width="3"/>
  <path d="M29 36h62" stroke="${INK}" stroke-width="10"/><path d="M29 36h62" stroke="#F5A524" stroke-width="5"/>
  ${[45, 75].map((x) => `<circle cx="${x}" cy="34" r="12" fill="#CBD5E1" stroke="${INK}" stroke-width="3"/><circle cx="${x}" cy="34" r="7.5" fill="#7DD3FC" stroke="${INK}" stroke-width="2"/>`).join('')}
  <circle cx="49" cy="58" r="4.5" fill="${INK}"/><circle cx="71" cy="58" r="4.5" fill="${INK}"/>
  <circle cx="50.5" cy="56.5" r="1.5" fill="#fff"/><circle cx="72.5" cy="56.5" r="1.5" fill="#fff"/>
  <circle cx="42" cy="68" r="5" fill="#F2729B" opacity=".6"/><circle cx="78" cy="68" r="5" fill="#F2729B" opacity=".6"/>
  <path d="M52 72c5 5 11 5 16 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

export const COG = `<svg class="nr-beep tw-cog" viewBox="0 0 100 110" role="img" aria-label="Cog the helper" xmlns="http://www.w3.org/2000/svg">
  <g fill="#94A3B8" stroke="${INK}" stroke-width="3">${Array.from({ length: 10 }, (_, k) => `<rect x="43" y="6" width="14" height="16" rx="3" transform="rotate(${k * 36} 50 52)"/>`).join('')}</g>
  <path d="M86 52h6M92 44c10-4 10 20 0 16z" fill="#F5A524" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="50" cy="52" r="38" fill="#94A3B8" stroke="${INK}" stroke-width="4"/>
  <circle cx="50" cy="52" r="28" fill="#FFF1A8" stroke="${INK}" stroke-width="3"/>
  <circle cx="40" cy="48" r="6" fill="${INK}"/><circle cx="60" cy="48" r="6" fill="${INK}"/>
  <circle cx="42" cy="46" r="2" fill="#fff"/><circle cx="62" cy="46" r="2" fill="#fff"/>
  <path d="M41 62c6 5 12 5 18 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M50 90v6" stroke="${INK}" stroke-width="6"/><circle cx="50" cy="100" r="8" fill="#66768D" stroke="${INK}" stroke-width="3"/>
</svg>`;

/** A machine picture. A locked one is fast asleep, in its own colours. */
export function machineSvg(m: Machine, locked = false): string {
  const [body, trim] = m.look;
  const lbl = `${m.name}${locked ? ' (locked)' : ''}`;
  // Each machine has its own top: a press, a funnel, a split chute, a dial, a belt
  const top: Record<string, string> = {
    packer: `<path d="M38 10h44l-10 22H48z" fill="${trim}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
    press: `<rect x="44" y="4" width="32" height="12" rx="3" fill="${trim}" stroke="${INK}" stroke-width="4"/><path d="M60 16v16" stroke="${INK}" stroke-width="8"/><rect x="40" y="26" width="40" height="8" rx="3" fill="#CBD5E1" stroke="${INK}" stroke-width="3"/>`,
    doubler: `<circle cx="44" cy="20" r="12" fill="${trim}" stroke="${INK}" stroke-width="4"/><circle cx="76" cy="20" r="12" fill="${trim}" stroke="${INK}" stroke-width="4"/><text x="60" y="27" font-size="18" font-weight="700" text-anchor="middle" fill="${INK}">2</text>`,
    splitter: `<path d="M60 6v14M60 20l-20 14M60 20l20 14" stroke="${trim}" stroke-width="9" stroke-linecap="round"/><path d="M60 6v14M60 20l-20 14M60 20l20 14" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    dial: `<circle cx="60" cy="20" r="16" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/><path d="M60 20l8-9" stroke="${body}" stroke-width="4" stroke-linecap="round"/><text x="60" y="33" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}">?</text>`,
    orders: `<rect x="40" y="6" width="40" height="28" rx="3" fill="${trim}" stroke="${INK}" stroke-width="4"/><path d="M47 15h26M47 22h26M47 29h14" stroke="${body}" stroke-width="3"/>`,
    socks: `<path d="M22 32V8M98 32V8" stroke="${INK}" stroke-width="6" stroke-linecap="round"/><path d="M22 10q38 8 76 0" fill="none" stroke="${INK}" stroke-width="3"/>${[[34, '#F2729B'], [52, '#F2729B'], [76, '#FFD84D']].map(([x, c]) => `<path d="M${x} 12h9v10l6 4c2 4-2 6-6 5h-6c-2 0-3-2-3-4z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}`,
    family: `<g fill="none" stroke-linecap="round">${[-1, 1].flatMap((k) => [[34, 4], [18, 12]].map(([w, y]) => `M60 ${y + 6}q${k * w * 0.7} ${-y / 2 - 4} ${k * w} ${26 - y}`)).map((d) => `<path d="${d}" stroke="${INK}" stroke-width="9"/><path d="${d}" stroke="#7DD3FC" stroke-width="5"/>`).join('')}</g><rect x="53" y="8" width="14" height="26" rx="5" fill="${trim}" stroke="${INK}" stroke-width="4"/>`,
  };
  const drawn = `${top[m.id] ?? ''}
    <rect x="18" y="32" width="84" height="62" rx="12" fill="${body}" stroke="${INK}" stroke-width="4"/>
    <rect x="30" y="44" width="40" height="28" rx="6" fill="#23324A" stroke="${INK}" stroke-width="3"/>
    <circle cx="86" cy="50" r="6" fill="#FFD84D" stroke="${INK}" stroke-width="3"/><circle cx="86" cy="70" r="6" fill="#7BC74D" stroke="${INK}" stroke-width="3"/>
    <path d="M36 58h8l4-6 6 12 4-6h6" fill="none" stroke="#7DD3FC" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="8" y="94" width="104" height="16" rx="8" fill="#66768D" stroke="${INK}" stroke-width="4"/>
    ${[22, 42, 62, 82, 102].map((x) => `<circle cx="${x - 4}" cy="102" r="4" fill="#CBD5E1"/>`).join('')}`;
  return `<svg class="nr-planet-art tw-machine" viewBox="0 0 120 120" role="img" aria-label="${lbl}" xmlns="http://www.w3.org/2000/svg">${locked ? sleepy(drawn) + COVER.zzz + padlock(60, 66) : drawn}</svg>`;
}

export const ROBOT_ORDER = MACHINES.map((m) => m.part.id);

type Paint = (fill: string) => string;
interface PartArt { /** Where its question mark goes until it's built. */ ask: [number, number]; draw(p: Paint, on: boolean, face: number): string }
const both = (f: (k: -1 | 1) => string) => f(-1) + f(1);
/** The faces its screen can show: one for each picture name (see names.ts). */
const eyes = (f: (x: number, k: number) => string, colour: string = PAL.sky) => `<g fill="${colour}" stroke="${colour}" stroke-width="0">${both((k) => f(80 + k * 12, k))}</g>`;
const line = (d: string, colour: string = PAL.sky) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
const FACES = [
  eyes((x) => `<circle cx="${x}" cy="52" r="6"/>`),
  line('M62 54q6-9 12 0M86 54q6-9 12 0', PAL.butter),
  eyes((x) => `<rect x="${x - 6}" y="46" width="12" height="12" rx="3"/>`, PAL.mint),
  eyes((x) => `<circle cx="${x}" cy="49" r="5"/>`, PAL.mint) + line('M72 58q8 6 16 0', PAL.mint),
  line('M64 46l8 6-8 6M96 46l-8 6 8 6', PAL.yellow),
  eyes((x, k) => `<circle cx="${x}" cy="51" r="${k < 0 ? 8 : 5}"/>`, PAL.butter),
  eyes((x) => `<rect x="${x - 7}" y="49" width="14" height="6" rx="3"/>`, PAL.orange) + line('M75 61h10', PAL.orange),
  eyes((x) => `<path d="M${x} 43l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/>`, PAL.yellow),
];
const PART_ART: Record<string, PartArt> = {
  jetpack: { ask: [27, 74], draw: (p, on) => both((k) => `<path d="M${80 + k * 53 - 9} 150h18l-9 26z" ${p(PAL.orange)}/>${on ? `<path d="M${80 + k * 53 - 4} 152h8l-4 12z" fill="${PAL.yellow}"/>` : ''}<rect x="${80 + k * 53 - 13}" y="64" width="26" height="88" rx="13" ${p(PAL.silver)}/>`) },
  antenna: { ask: [98, 8], draw: (p, on) => `<path d="M80 12v18" stroke="${INK}" ${on ? 'stroke-width="4"' : 'stroke-width="3" stroke-opacity=".6" stroke-dasharray="5 4"'}/><circle cx="80" cy="8" r="8" ${p(PAL.red)}/>` },
  head: { ask: [80, 53], draw: (p, on, face) => `<rect x="44" y="28" width="72" height="50" rx="16" ${p(PAL.steel)}/>${on ? `<rect x="54" y="38" width="52" height="28" rx="10" fill="${INK}"/>${FACES[face]}` : ''}` },
  body: { ask: [80, 136], draw: (p, on) => `<rect x="36" y="84" width="88" height="74" rx="14" ${p(PAL.orange)}/>${on ? `<circle cx="66" cy="112" r="14" fill="${PAL.cream}" stroke="${INK}" stroke-width="3"/><circle cx="66" cy="112" r="5" fill="${PAL.red}"/><path d="M52 142h56" stroke="${INK}" stroke-width="3" opacity=".35"/>` : ''}` },
  heart: { ask: [103, 110], draw: (p, on) => `${on ? `<circle cx="103" cy="110" r="17" fill="${PAL.butter}" opacity=".8"/>` : ''}<path d="M103 122c-9-6-13-11-13-16 0-8 10-9 13-3 3-6 13-5 13 3 0 5-4 10-13 16z" ${p(PAL.pink)}/>` },
  arms: { ask: [20, 118], draw: (p) => both((k) => `<path d="M${80 + k * 44} 98l${k * 20} 26 ${k * -8} 8 ${k * -18} -20z" ${p(PAL.blue)}/>`) },
  legs: { ask: [80, 177], draw: (p) => both((k) => `<rect x="${80 + k * 21 - 9}" y="160" width="18" height="34" rx="6" ${p(PAL.green)}/>`) },
  wheels: { ask: [80, 208], draw: (p, on) => both((k) => `<circle cx="${80 + k * 21}" cy="208" r="14" ${p(PAL.slate)}/>${on ? `<circle cx="${80 + k * 21}" cy="208" r="5" fill="${PAL.yellow}"/>` : ''}`) },
};
/** What is drawn on top of what (the heart lamp sits on the body). */
const DRAW_ORDER = Object.keys(PART_ART);

/** The robot being built. A part not built yet is a paper template with a question mark. `glow` makes a part shine (just built). */
export function robotSvg(parts: Set<string>, glow?: string, face = 0): string {
  const draw = DRAW_ORDER.filter((id) => ROBOT_ORDER.includes(id)).map((id) => {
    const art = PART_ART[id], on = parts.has(id), [x, y] = art.ask;
    const paint: Paint = (fill) => (on ? `fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"` : `fill="${PAL.cream}" stroke="${INK}" stroke-opacity=".6" stroke-width="3" stroke-dasharray="7 6" stroke-linejoin="round"`);
    const ask = on ? '' : `<g class="nr-ask" transform="translate(${x} ${y})"><circle r="8" fill="${PAL.butter}" stroke="${INK}" stroke-width="2"/><path d="M-3 -2.5a3 3 0 1 1 4.5 2.5c-1.2.8-1.5 1.2-1.5 2.2M0 5v.1" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/></g>`;
    return `<g data-part="${id}"${on && glow === id ? ' class="nr-glow"' : ''}>${art.draw(paint, on, face)}${ask}</g>`;
  }).join('');
  const got = ROBOT_ORDER.filter((id) => parts.has(id)).length;
  return `<svg class="nr-rocket tw-robot" viewBox="0 -4 160 230" role="img" aria-label="The robot: ${got} of ${ROBOT_ORDER.length} parts built" xmlns="http://www.w3.org/2000/svg">${draw}</svg>`;
}

/** Where each part is on the robot, for a picture of it by itself. */
const PART_BOX: Record<string, string> = { jetpack: '4 54 152 130', antenna: '52 -6 56 44', head: '36 18 88 70', body: '28 74 104 94', heart: '78 86 50 48', arms: '6 90 148 50', legs: '40 152 80 50', wheels: '38 186 84 44' };
export const partPicture = (id: string): string => `<svg viewBox="${PART_BOX[id]}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${PART_ART[id].draw((fill) => `fill="${fill}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"`, true, 0)}</svg>`;
