/**
 * The Invention Workshop's own characters and things, drawn as SVG: Tilly (a
 * young inventor with goggles and a toolbelt), Cog (her round little
 * mechanical helper), the six machines, and the robot that gets one part for
 * every machine finished. All original.
 */
import type { Machine } from './machines';

const INK = '#2F3B52';

export const TILLY = `<svg class="nr-nova tw-tilly" viewBox="0 0 120 150" role="img" aria-label="Tilly the inventor" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 150v-34c0-18 14-30 30-30s30 12 30 30v34z" fill="#2E8B8B" stroke="${INK}" stroke-width="4"/>
  <path d="M44 92h32v30H44z" fill="#3FA9A9" stroke="${INK}" stroke-width="3"/>
  <path d="M44 92l-6-6M76 92l6-6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M30 130h60" stroke="#8A5A2B" stroke-width="8"/><rect x="52" y="125" width="16" height="11" rx="2" fill="#F5C211" stroke="${INK}" stroke-width="2.5"/>
  <path d="M30 116l-12 20M90 116l10 10" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M30 116l-12 20M90 116l10 10" stroke="#2E8B8B" stroke-width="6" stroke-linecap="round"/>
  <path d="M100 126l10-14" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="111" cy="110" r="6" fill="none" stroke="${INK}" stroke-width="4"/>
  <circle cx="60" cy="54" r="32" fill="#E9B58A" stroke="${INK}" stroke-width="4"/>
  <path d="M26 56c-2-26 14-40 34-40s36 14 34 40c-6-12-14-18-22-20-10 6-26 8-46 20z" fill="#C2552E" stroke="${INK}" stroke-width="3"/>
  <path d="M90 50c10 4 14 14 10 26" fill="none" stroke="#C2552E" stroke-width="9" stroke-linecap="round"/>
  <path d="M30 36h60" stroke="${INK}" stroke-width="5"/>
  <circle cx="45" cy="34" r="10" fill="#9BE3F5" stroke="${INK}" stroke-width="4"/><circle cx="75" cy="34" r="10" fill="#9BE3F5" stroke="${INK}" stroke-width="4"/>
  <circle cx="49" cy="58" r="4.5" fill="${INK}"/><circle cx="71" cy="58" r="4.5" fill="${INK}"/>
  <circle cx="50.5" cy="56.5" r="1.5" fill="#fff"/><circle cx="72.5" cy="56.5" r="1.5" fill="#fff"/>
  <circle cx="42" cy="68" r="5" fill="#F29B8B" opacity=".6"/><circle cx="78" cy="68" r="5" fill="#F29B8B" opacity=".6"/>
  <path d="M52 72c5 5 11 5 16 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;

export const COG = `<svg class="nr-beep tw-cog" viewBox="0 0 100 110" role="img" aria-label="Cog the helper" xmlns="http://www.w3.org/2000/svg">
  <g fill="#F5A524" stroke="${INK}" stroke-width="3">${Array.from({ length: 10 }, (_, k) => `<rect x="43" y="6" width="14" height="16" rx="3" transform="rotate(${k * 36} 50 52)"/>`).join('')}</g>
  <circle cx="50" cy="52" r="38" fill="#F5A524" stroke="${INK}" stroke-width="4"/>
  <circle cx="50" cy="52" r="28" fill="#FFF3D6" stroke="${INK}" stroke-width="3"/>
  <circle cx="40" cy="48" r="6" fill="${INK}"/><circle cx="60" cy="48" r="6" fill="${INK}"/>
  <circle cx="42" cy="46" r="2" fill="#fff"/><circle cx="62" cy="46" r="2" fill="#fff"/>
  <path d="M41 62c6 5 12 5 18 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M34 92l-6 14M66 92l6 14" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
</svg>`;

/** A machine picture. Locked machines are grey with a padlock. */
export function machineSvg(m: Machine, locked = false): string {
  const [body, trim] = locked ? ['#8A93A5', '#5D667A'] : m.look;
  const lbl = `${m.name}${locked ? ' (locked)' : ''}`;
  // Each machine has its own top: a press, a funnel, a split chute, a dial, a belt
  const top: Record<string, string> = {
    packer: `<path d="M38 10h44l-10 22H48z" fill="${trim}" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`,
    press: `<rect x="44" y="4" width="32" height="12" rx="3" fill="${trim}" stroke="${INK}" stroke-width="4"/><path d="M60 16v16" stroke="${INK}" stroke-width="8"/><rect x="40" y="26" width="40" height="8" rx="3" fill="#C3CCD8" stroke="${INK}" stroke-width="3"/>`,
    doubler: `<circle cx="44" cy="20" r="12" fill="${trim}" stroke="${INK}" stroke-width="4"/><circle cx="76" cy="20" r="12" fill="${trim}" stroke="${INK}" stroke-width="4"/><text x="60" y="27" font-size="18" font-weight="700" text-anchor="middle" fill="${INK}">2</text>`,
    splitter: `<path d="M60 6v14M60 20l-20 14M60 20l20 14" stroke="${trim}" stroke-width="9" stroke-linecap="round"/><path d="M60 6v14M60 20l-20 14M60 20l20 14" stroke="${INK}" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    dial: `<circle cx="60" cy="20" r="16" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/><path d="M60 20l8-9" stroke="${trim}" stroke-width="4" stroke-linecap="round"/><text x="60" y="33" font-size="11" font-weight="700" text-anchor="middle" fill="${INK}">?</text>`,
    orders: `<rect x="40" y="6" width="40" height="28" rx="3" fill="#FFF8EC" stroke="${INK}" stroke-width="4"/><path d="M47 15h26M47 22h26M47 29h14" stroke="${trim}" stroke-width="3"/>`,
  };
  return `<svg class="nr-planet-art tw-machine" viewBox="0 0 120 120" role="img" aria-label="${lbl}" xmlns="http://www.w3.org/2000/svg">
    ${top[m.id] ?? ''}
    <rect x="18" y="32" width="84" height="62" rx="12" fill="${body}" stroke="${INK}" stroke-width="4"/>
    <rect x="30" y="44" width="40" height="28" rx="6" fill="#1E3A5F" stroke="${INK}" stroke-width="3"/>
    <circle cx="86" cy="50" r="6" fill="${locked ? '#AAB3C2' : '#F5C211'}" stroke="${INK}" stroke-width="3"/><circle cx="86" cy="70" r="6" fill="${locked ? '#AAB3C2' : '#7BC74D'}" stroke="${INK}" stroke-width="3"/>
    <path d="M36 58h8l4-6 6 12 4-6h6" fill="none" stroke="#7CE3FF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="8" y="94" width="104" height="16" rx="8" fill="#55606F" stroke="${INK}" stroke-width="4"/>
    ${[22, 42, 62, 82, 102].map((x) => `<circle cx="${x - 4}" cy="102" r="4" fill="#C3CCD8"/>`).join('')}
    ${locked ? `<g transform="translate(60 64)"><rect x="-15" y="-4" width="30" height="24" rx="5" fill="#F5C211" stroke="${INK}" stroke-width="4"/><path d="M-9 -4v-8a9 9 0 0 1 18 0v8" fill="none" stroke="${INK}" stroke-width="4"/></g>` : ''}
  </svg>`;
}

export const ROBOT_ORDER = ['body', 'head', 'arms', 'legs', 'antenna', 'wheels'];

/** The robot being built. Parts not built yet are dashed outlines. `glow` makes a part shine (just built). */
export function robotSvg(parts: Set<string>, glow?: string): string {
  const has = (p: string) => parts.has(p);
  const st = (p: string, fill: string) => has(p) ? `fill="${fill}" stroke="${INK}" stroke-width="4"${glow === p ? ' class="nr-glow"' : ''}` : `fill="rgba(255,255,255,.25)" stroke="#9A7B5A" stroke-width="3" stroke-dasharray="7 6"`;
  return `<svg class="nr-rocket tw-robot" viewBox="0 0 160 230" role="img" aria-label="The robot: ${parts.size} of 6 parts built" xmlns="http://www.w3.org/2000/svg">
    <path d="M80 6v22" stroke="${has('antenna') ? INK : '#9A7B5A'}" stroke-width="4" ${has('antenna') ? '' : 'stroke-dasharray="5 4"'}/>
    <circle cx="80" cy="8" r="8" ${st('antenna', '#E5484D')}/>
    <rect x="44" y="28" width="72" height="50" rx="16" ${st('head', '#C3CCD8')}/>
    ${has('head') ? `<rect x="54" y="38" width="52" height="28" rx="10" fill="#1E3A5F"/><circle cx="68" cy="52" r="6" fill="#7CE3FF"/><circle cx="92" cy="52" r="6" fill="#7CE3FF"/>` : ''}
    <rect x="36" y="84" width="88" height="74" rx="14" ${st('body', '#F5A524')}/>
    ${has('body') ? `<circle cx="80" cy="112" r="14" fill="#FFF3D6" stroke="${INK}" stroke-width="3"/><circle cx="80" cy="112" r="5" fill="#E5484D"/><path d="M52 142h56" stroke="${INK}" stroke-width="3" opacity=".35"/>` : ''}
    <path d="M36 98l-20 26 8 8 18-20z" ${st('arms', '#3BA7E8')}/><path d="M124 98l20 26-8 8-18-20z" ${st('arms', '#3BA7E8')}/>
    <rect x="50" y="160" width="18" height="34" rx="6" ${st('legs', '#7BC74D')}/><rect x="92" y="160" width="18" height="34" rx="6" ${st('legs', '#7BC74D')}/>
    <circle cx="59" cy="208" r="14" ${st('wheels', '#3A4256')}/><circle cx="101" cy="208" r="14" ${st('wheels', '#3A4256')}/>
    ${has('wheels') ? `<circle cx="59" cy="208" r="5" fill="#F5C211"/><circle cx="101" cy="208" r="5" fill="#F5C211"/>` : ''}
  </svg>`;
}
