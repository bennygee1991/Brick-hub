/** Drawings for the science exhibitions (light, magnets, rocks, weather). Original, in the hub's toy style. */
import { svg, sun } from './pics';

const INK = '#2F3B52';
const st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;

// ---------------------------------------------------------------- light
const torch = (x = 0, y = 0, beam = true) => `<g transform="translate(${x} ${y})">${beam ? `<path d="M30 22L62 8V56L30 42z" fill="#FFF3B0" opacity=".9"/>` : ''}<rect x="4" y="24" width="20" height="16" rx="3" fill="#3B5BDB" ${st()}/><path d="M24 22h6v20h-6z" fill="#9FB4F0" ${st()}/><rect x="10" y="28" width="6" height="4" rx="1" fill="#FFD84D"/></g>`;
export const PIC_TORCH = svg(torch());
export const PIC_LIGHT = svg(`<rect x="2" y="2" width="60" height="60" rx="16" fill="#1F2A55"/>${torch(0, 0)}`);
export const PIC_CANDLE = svg(`<path d="M32 6c6 8 8 12 8 16a8 8 0 0 1-16 0c0-4 2-8 8-16z" fill="#FFB020" ${st(2.5)}/><path d="M32 16c2 4 3 6 3 8a3 3 0 0 1-6 0c0-2 1-4 3-8z" fill="#FFF3B0"/><rect x="24" y="30" width="16" height="28" rx="3" fill="#F2F2F7" ${st()}/>`);
export const PIC_LAMP = svg(`<path d="M18 10h28l8 22H10z" fill="#FFD84D" ${st()}/><path d="M32 32v18" ${st(4)}/><path d="M18 56h28" ${st(5)}/><path d="M22 36l-6 8M42 36l6 8" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/>`);
export const PIC_MIRROR = svg(`<ellipse cx="32" cy="28" rx="18" ry="22" fill="#DFF3FF" ${st()}/><path d="M24 18l10-6M24 28l16-10" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M32 50v10M24 60h16" ${st(4)}/>`);
export const PIC_BOOK = svg(`<path d="M6 14c10-4 18-4 26 2 8-6 16-6 26-2v38c-10-4-18-4-26 2-8-6-16-6-26-2z" fill="#fff" ${st()}/><path d="M32 16v38" ${st()}/><path d="M12 24h14M12 32h14M38 24h14M38 32h14" stroke="#9AA8BC" stroke-width="2.5" stroke-linecap="round"/>`);
export const PIC_TEDDY = svg(`<circle cx="18" cy="14" r="7" fill="#C98A4B" ${st(2.5)}/><circle cx="46" cy="14" r="7" fill="#C98A4B" ${st(2.5)}/><circle cx="32" cy="24" r="14" fill="#C98A4B" ${st(2.5)}/><ellipse cx="32" cy="48" rx="15" ry="13" fill="#C98A4B" ${st(2.5)}/><ellipse cx="32" cy="28" rx="6" ry="4.5" fill="#F3D2B0"/><circle cx="27" cy="21" r="2" fill="${INK}"/><circle cx="37" cy="21" r="2" fill="${INK}"/><circle cx="32" cy="27" r="2" fill="${INK}"/>`);
export const PIC_WINDOW = svg(`<rect x="8" y="6" width="48" height="52" rx="4" fill="#DFF3FF" ${st()}/><path d="M32 6v52M8 32h48" ${st()}/><path d="M14 22l8-8M38 22l8-8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
/** Light in a straight line from a torch. */
export const PIC_STRAIGHT = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#1F2A55"/>${torch(-2, 0, false)}<path d="M30 32H60" stroke="#FFE58A" stroke-width="6" stroke-linecap="round"/><path d="M50 24l10 8-10 8" fill="none" stroke="#FFE58A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`);
/** A torch, a ball and its shadow on a wall. */
export const PIC_SHADOW = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#FFF7E0"/><rect x="50" y="6" width="8" height="52" fill="#E6DCC6" ${st(2)}/><path d="M10 32L50 14V50z" fill="#FFF3B0"/><circle cx="30" cy="32" r="7" fill="#E5484D" ${st(2.5)}/><ellipse cx="51" cy="32" rx="3" ry="11" fill="#4A4038"/>${torch(-6, 0, false).replace('translate(-6 0)', 'translate(-6 10) scale(.6)')}`);
/** Near the torch: big shadow; far: small shadow. */
export function shadowSize(near: boolean): string {
  const ox = near ? 22 : 38, r = 6, sh = near ? 18 : 9;
  return svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#FFF7E0"/><rect x="52" y="6" width="8" height="52" fill="#E6DCC6" ${st(2)}/><path d="M8 32L52 ${32 - sh * 1.3}V${32 + sh * 1.3}z" fill="#FFF3B0"/><circle cx="${ox}" cy="32" r="${r}" fill="#3BA7E8" ${st(2.5)}/><ellipse cx="54" cy="32" rx="3" ry="${sh}" fill="#4A4038"/><circle cx="8" cy="32" r="5" fill="#FFD84D" ${st(2)}/>`);
}
export const PIC_SHADOW_BIG = shadowSize(true);
export const PIC_SHADOW_SMALL = shadowSize(false);
/** A sun hat and a hand shading the eyes: never look at the Sun. */
export const PIC_SUN_SAFE = svg(`${sun(14, 14, 7)}<circle cx="38" cy="40" r="14" fill="#FFD3B5" ${st()}/><path d="M18 34c6-10 30-14 40-4z" fill="#F5A524" ${st()}/><path d="M32 42q2-2 4 0M42 42q2-2 4 0" fill="none" ${st(2.5)}/><path d="M34 50q4 3 8 0" fill="none" ${st(2.5)}/>`);

// ---------------------------------------------------------------- magnets
export const PIC_MAGNET = svg(`<path d="M14 8h12v26a6 6 0 0 0 12 0V8h12v26a18 18 0 0 1-36 0z" fill="#E5484D" ${st()}/><path d="M14 8h12v10H14zM38 8h12v10H38z" fill="#DDE3EA" ${st()}/>`);
export const bar = (x: number, y: number, flip = false, w = 28) => {
  const [l, r] = flip ? ['S', 'N'] : ['N', 'S'];
  const [lc, rc] = flip ? ['#3B5BDB', '#E5484D'] : ['#E5484D', '#3B5BDB'];
  return `<g transform="translate(${x} ${y})"><rect x="0" y="0" width="${w / 2}" height="12" fill="${lc}" ${st(2)}/><rect x="${w / 2}" y="0" width="${w / 2}" height="12" fill="${rc}" ${st(2)}/><text x="${w / 4}" y="9.5" font-size="9" font-weight="800" text-anchor="middle" fill="#fff">${l}</text><text x="${(3 * w) / 4}" y="9.5" font-size="9" font-weight="800" text-anchor="middle" fill="#fff">${r}</text></g>`;
};
export const PIC_BAR_MAGNET = svg(bar(4, 26, false, 56));
export const PIC_ATTRACT = svg(`${bar(2, 26)}${bar(34, 26)}<path d="M28 18l4 4 4-4" fill="none" stroke="#2FA84F" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
export const PIC_REPEL = svg(`${bar(2, 26, true)}${bar(36, 26)}<path d="M28 16l-4 4 4 4M36 16l4 4-4 4" fill="none" stroke="#E5484D" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`);
export const PIC_COMPASS = svg(`<circle cx="32" cy="32" r="24" fill="#fff" ${st(4)}/><path d="M32 12l6 20H26z" fill="#E5484D" ${st(2)}/><path d="M32 52l-6-20h12z" fill="#DDE3EA" ${st(2)}/><circle cx="32" cy="32" r="3" fill="${INK}"/>`);
export const PIC_PAPERCLIP = svg(`<path d="M24 50V18a8 8 0 0 1 16 0v30a5 5 0 0 1-10 0V22" fill="none" stroke="#8C99AD" stroke-width="5" stroke-linecap="round"/>`);
export const PIC_NAIL = svg(`<path d="M18 12h28" stroke="#6F7A8C" stroke-width="8" stroke-linecap="round"/><path d="M32 14v34l-3 10h6l-3-10" fill="#9AA3B2" ${st(2.5)}/>`);
export const PIC_PIN = svg(`<path d="M14 44l30-30a6 6 0 0 1 8 8L22 52" fill="none" stroke="#8C99AD" stroke-width="4" stroke-linecap="round"/><circle cx="16" cy="48" r="6" fill="none" stroke="#8C99AD" stroke-width="4"/><path d="M22 52L48 26" stroke="#8C99AD" stroke-width="4" stroke-linecap="round"/>`);
export const PIC_SCREW = svg(`<path d="M20 10h24l-4 8H24z" fill="#9AA3B2" ${st(2.5)}/><path d="M26 18h12l-6 38z" fill="#B5BDC9" ${st(2.5)}/><path d="M26 26l12-2M27 34l10-2M29 42l7-2" ${st(2)}/>`);
export const PIC_WOOD = svg(`<rect x="10" y="18" width="44" height="28" rx="4" fill="#D9A066" ${st()}/><path d="M16 26c8 2 14-2 24 0s10 2 10 2M16 36c10-2 16 2 28 0" fill="none" stroke="#A0703C" stroke-width="2.5" stroke-linecap="round"/>`);
export const PIC_BRICK_TOY = svg(`<rect x="10" y="24" width="44" height="24" rx="3" fill="#2FA84F" ${st()}/><rect x="16" y="16" width="10" height="8" rx="2" fill="#2FA84F" ${st(2.5)}/><rect x="38" y="16" width="10" height="8" rx="2" fill="#2FA84F" ${st(2.5)}/>`);
export const PIC_PAPER = svg(`<path d="M14 6h26l12 12v40H14z" fill="#fff" ${st()}/><path d="M40 6v12h12" fill="none" ${st()}/><path d="M20 28h24M20 36h24M20 44h16" stroke="#9AA8BC" stroke-width="2.5" stroke-linecap="round"/>`);
export const PIC_RUBBER = svg(`<path d="M8 40l20-20h28L36 40z" fill="#F2729B" ${st()}/><path d="M8 40h28v8H8z" fill="#E05585" ${st()}/><path d="M36 40l20-20v8L36 48z" fill="#C94473" ${st()}/>`);
export const PIC_CORK = svg(`<path d="M20 16h24l-4 36H24z" fill="#C9A06B" ${st()}/>${[[28, 24], [36, 30], [30, 38], [35, 44]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="#8C6A3C"/>`).join('')}`);
export const PIC_EARTH_MAGNET = svg(`<circle cx="32" cy="32" r="22" fill="#3BA7E8" ${st(3)}/><path d="M20 22c6-4 12 2 8 8s4 12 10 8M40 46c4-4 10-2 12 0" fill="none" stroke="#5DB040" stroke-width="5" stroke-linecap="round"/><path d="M32 4v8M32 52v8" stroke="#E5484D" stroke-width="4" stroke-linecap="round"/>`);

// ---------------------------------------------------------------- rocks
export const PIC_ROCKS = svg(`<path d="M6 52l6-16 14-4 8 8 2 12z" fill="#9AA3B2" ${st()}/><path d="M28 52l4-22 12-8 12 10 2 20z" fill="#C9A06B" ${st()}/><path d="M40 52l2-8 8-2 8 4v6z" fill="#E6E1D6" ${st(2.5)}/><path d="M34 30l6 6M46 26l-2 10" stroke="#A0703C" stroke-width="2" stroke-linecap="round"/>`);
export const PIC_VOLCANO = svg(`<path d="M4 58l18-34h20l18 34z" fill="#8C6A5A" ${st()}/><path d="M22 24c2-6 6-8 10-6 4-2 8 0 10 6l-6 4-4-4-4 4z" fill="#F2652B" ${st(2.5)}/><path d="M28 14c0-6 4-8 4-10M36 12c2-4 2-6 4-8" stroke="#9AA3B2" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M26 28l-4 14M38 28l4 10" stroke="#F2652B" stroke-width="4" stroke-linecap="round"/>`);
export const PIC_LAYERS = svg(`<rect x="6" y="8" width="52" height="12" fill="#E8C98A" ${st(2.5)}/><rect x="6" y="20" width="52" height="12" fill="#C98A5A" ${st(2.5)}/><rect x="6" y="32" width="52" height="12" fill="#E6E1D6" ${st(2.5)}/><rect x="6" y="44" width="52" height="12" fill="#A78B6E" ${st(2.5)}/>`);
export const PIC_FOSSIL = svg(`<circle cx="32" cy="32" r="24" fill="#D8CBB0" ${st()}/><path d="M32 32a3 3 0 0 1 3 3 6 6 0 0 1-6 6 9 9 0 0 1-9-9 12 12 0 0 1 12-12 15 15 0 0 1 15 15 18 18 0 0 1-18 18" fill="none" stroke="#8C6A3C" stroke-width="3" stroke-linecap="round"/>`);
export const PIC_ICHTHYOSAUR = svg(`<path d="M4 34c10-10 28-12 40-6l14-10-4 14 4 12-14-8c-12 6-30 6-40-2z" fill="#7FA6C9" ${st(2.5)}/><path d="M24 40l-4 10 10-6M34 28l4-8 4 8" fill="#7FA6C9" ${st(2)}/><circle cx="12" cy="32" r="2.5" fill="${INK}"/><path d="M4 34h8" ${st(2)}/>`);
export const PIC_SOIL = svg(`<rect x="6" y="20" width="52" height="38" rx="4" fill="#7A5230" ${st()}/>${[[14, 30], [26, 44], [44, 34], [50, 50], [18, 52], [36, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#B5A08A" ${st(1.5)}/>`).join('')}<path d="M32 20V8" stroke="#4E9A2C" stroke-width="4" stroke-linecap="round"/><path d="M32 12c-6-6-12-2-12-2s4 8 12 4zM32 10c6-6 12-2 12-2s-4 8-12 4z" fill="#7BC74D" ${st(2)}/>`);
export const PIC_GRANITE = svg(`<path d="M8 44l8-22 20-8 18 12 2 20-16 8-26-2z" fill="#D9C8C0" ${st()}/>${[[20, 30], [30, 38], [40, 26], [46, 42], [24, 46], [36, 48]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="${k % 2 ? 2 : 2.8}" fill="${k % 3 ? '#4A4038' : '#E8A0A0'}"/>`).join('')}`);
export const PIC_SANDSTONE = svg(`<path d="M8 46l6-24 22-8 20 12v20l-16 8z" fill="#E8C98A" ${st()}/><path d="M12 30c14 2 28-2 42 2M10 38c16 2 30-2 46 2" fill="none" stroke="#C99A5A" stroke-width="2.5"/>`);
export const PIC_MARBLE = svg(`<path d="M10 44l8-24 22-6 16 14-2 20-18 8z" fill="#F4F4F7" ${st()}/><path d="M18 26c8 6 4 14 14 18M34 20c4 8 14 8 16 18" fill="none" stroke="#B5BDC9" stroke-width="2" stroke-linecap="round"/>`);
export const PIC_SHELL = svg(`<path d="M32 54L10 24a26 20 0 0 1 44 0z" fill="#F7C7A3" ${st()}/><path d="M32 54L20 18M32 54V14M32 54l12-36" ${st(2)}/>`);
export const PIC_DIG = svg(`<path d="M10 54h44" ${st(4)}/><path d="M40 10L26 40" stroke="#A0703C" stroke-width="5" stroke-linecap="round"/><path d="M20 36l12 8-4 10-14-6z" fill="#9AA3B2" ${st(2.5)}/><circle cx="46" cy="46" r="7" fill="#D8CBB0" ${st(2)}/><path d="M46 46a2 2 0 0 1 2 2 4 4 0 0 1-4 4" fill="none" stroke="#8C6A3C" stroke-width="2"/>`);
/** An animal on the sea floor, about to be buried. */
export const PIC_SEA_FLOOR = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#7CC4F2"/><rect x="2" y="44" width="60" height="18" fill="#E8C98A"/><path d="M14 44c4-10 14-12 22-8l8-6-2 8 2 8-8-4c-6 4-16 4-22 2z" fill="#7FA6C9" ${st(2)}/>`);
export const PIC_BURIED = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#7CC4F2"/><rect x="2" y="30" width="60" height="32" fill="#E8C98A"/><rect x="2" y="30" width="60" height="8" fill="#C9A06B"/><path d="M14 48h26M18 44v8M24 44v8M30 44v8" stroke="#F4F4F7" stroke-width="3" stroke-linecap="round"/>`);
export const PIC_STONE_BONES = svg(`${'<rect x="2" y="2" width="60" height="60" rx="14" fill="#C98A5A"/>'}<rect x="2" y="14" width="60" height="12" fill="#E8C98A"/><rect x="2" y="38" width="60" height="12" fill="#A78B6E"/><path d="M14 32h30M18 28v8M26 28v8M34 28v8" stroke="#6F5A44" stroke-width="3" stroke-linecap="round"/>`);

// ---------------------------------------------------------------- weather
export const cloud = (x: number, y: number, s = 1, fill = '#fff') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-18 8a10 10 0 0 1 2-19 14 14 0 0 1 26-4 11 11 0 0 1 10 23z" fill="${fill}" stroke="${INK}" stroke-width="${2.5 / s}" stroke-linejoin="round"/></g>`;
export const PIC_SUNSHINE = svg(sun());
export const PIC_CLOUD = svg(cloud(30, 34, 1.3));
export const PIC_RAIN = svg(`${cloud(30, 24, 1.2, '#C9D3E0')}${[[18, 42], [30, 46], [42, 42], [24, 56], [38, 56]].map(([x, y]) => `<path d="M${x} ${y}l-3 6" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"/>`).join('')}`);
export const rainbowArcs = (cx: number, cy: number, r: number, w = 4) => ['#E5484D', '#F5A524', '#FFD84D', '#4E9A2C', '#3BA7E8', '#3B5BDB', '#8B5CF6'].map((c, k) => `<path d="M${cx - r + k * w} ${cy}a${r - k * w} ${r - k * w} 0 0 1 ${2 * (r - k * w)} 0" fill="none" stroke="${c}" stroke-width="${w}"/>`).join('');
export const PIC_RAINBOW = svg(rainbowArcs(32, 48, 28));
export const PIC_SUN_RAIN = svg(`${sun(46, 16, 8)}${cloud(26, 28, 1, '#C9D3E0')}${[[16, 44], [26, 48], [36, 44]].map(([x, y]) => `<path d="M${x} ${y}l-3 6" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"/>`).join('')}`);
export const PIC_SNOWFLAKE = svg(`<g stroke="#3BA7E8" stroke-width="4" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M32 8v48" transform="rotate(${a} 32 32)"/><path d="M26 14l6 6 6-6M26 50l6-6 6 6" fill="none" transform="rotate(${a} 32 32)"/>`).join('')}</g>`);
export const PIC_WIND = svg(`<path d="M6 22h32a8 8 0 1 0-8-8M6 34h44a8 8 0 1 1-8 8M6 46h24" fill="none" stroke="#7FA6C9" stroke-width="5" stroke-linecap="round"/>`);
export const PIC_SEA = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#BFE6FF"/>${sun(46, 16, 7)}<path d="M2 40q8-6 15 0t15 0 15 0 15 0v22H2z" fill="#3BA7E8"/><path d="M20 34v-8M28 30v-8M36 34v-8" stroke="#9AA8BC" stroke-width="2.5" stroke-dasharray="3 3" stroke-linecap="round"/>`);
export const PIC_VAPOUR = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#BFE6FF"/><path d="M2 48q8-6 15 0t15 0 15 0 15 0v14H2z" fill="#3BA7E8"/>${[[18, 36], [30, 26], [42, 34], [24, 16], [40, 14]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#fff" stroke="#9AA8BC" stroke-width="1.5"/>`).join('')}<path d="M50 40V18M46 22l4-4 4 4" fill="none" stroke="#5B6B88" stroke-width="2.5" stroke-linecap="round"/>`);
export const PIC_RIVER = svg(`<rect x="2" y="2" width="60" height="60" rx="14" fill="#7BC74D"/><path d="M10 4c10 14-6 22 6 34s28 8 36 22" fill="none" stroke="#3BA7E8" stroke-width="10" stroke-linecap="round"/><path d="M46 54l8 4-2-8" fill="none" stroke="#2F3B52" stroke-width="2.5" stroke-linecap="round"/>`);
export const PIC_UMBRELLA = svg(`<path d="M6 30a26 22 0 0 1 52 0c-4-4-8-4-13 0-4-4-9-4-13 0-4-4-9-4-13 0-5-4-9-4-13 0z" fill="#F2729B" ${st()}/><path d="M32 30v20a5 5 0 0 1-10 0" fill="none" ${st(3.5)}/>`);
export const PIC_PUDDLE = svg(`<ellipse cx="32" cy="44" rx="26" ry="10" fill="#7CC4F2" ${st()}/><path d="M18 42q6-3 12 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`);
export const PIC_RAIN_GAUGE = svg(`<path d="M20 8h24l-6 10v36a6 6 0 0 1-12 0V18z" fill="#DFF3FF" ${st()}/><path d="M26 40h12v14a6 6 0 0 1-12 0z" fill="#3BA7E8"/><path d="M38 26h-5M38 34h-5M38 42h-5" ${st(2)}/>`);
export const PIC_SANDCASTLE = svg(`<path d="M10 56V34h8v-6h8v6h12v-6h8v6h8v22z" fill="#E8C98A" ${st()}/><path d="M32 28V10l10 4-10 4" fill="#E5484D" ${st(2.5)}/>`);
export const PIC_SNOWMAN = svg(`<circle cx="32" cy="44" r="14" fill="#fff" ${st()}/><circle cx="32" cy="22" r="10" fill="#fff" ${st()}/><circle cx="28" cy="20" r="1.8" fill="${INK}"/><circle cx="36" cy="20" r="1.8" fill="${INK}"/><path d="M32 24l8 2-8 1z" fill="#F5A524"/>`);
export const PIC_KITE = svg(`<path d="M32 4l18 18-18 22-18-22z" fill="#F5A524" ${st()}/><path d="M32 4v40M14 22h36" ${st(2)}/><path d="M32 44c-4 6 4 8 0 14" fill="none" ${st(2)}/>`);
