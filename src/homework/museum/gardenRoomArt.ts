/**
 * Pictures for the garden room's buttons: seed packets (each with a proper
 * drawing of what will grow), the watering can, a seed and a magnifying glass.
 * No gradients, so many can sit on one page without clashing.
 */
import type { SeedId } from './growGarden';

const INK = '#2F3B52';
const st = (w = 2) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const svg = (body: string, vb = '0 0 64 64', label = '') =>
  `<svg viewBox="${vb}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

const ring = (n: number, _cx: number, _cy: number, draw: (a: number, k: number) => string) =>
  Array.from({ length: n }, (_, k) => draw((k * 360) / n, k)).join('');

/** A flower or tree drawn for a seed packet, centred on 50,46 in a 100 x 120 packet. */
function packetPicture(id: SeedId): string {
  const stem = (h: number, w = 3) => `<path d="M50 104C50 92 49 ${104 - h * 0.5} 50 ${104 - h}" fill="none" stroke="#4E8F33" stroke-width="${w}" stroke-linecap="round"/>`;
  const lf = (x: number, y: number, dir: 1 | -1, s = 1, c = '#5DAA3A') =>
    `<path d="M${x} ${y}c${dir * 6 * s} ${-9 * s} ${dir * 16 * s} ${-9 * s} ${dir * 20 * s} ${-3 * s}c${-dir * 5 * s} ${8 * s} ${-dir * 14 * s} ${9 * s} ${-dir * 20 * s} ${3 * s}z" fill="${c}" ${st(1.6)}/><path d="M${x} ${y}c${dir * 6 * s} ${-3 * s} ${dir * 12 * s} ${-4 * s} ${dir * 17 * s} ${-3 * s}" fill="none" stroke="#3F7A28" stroke-width="1.2"/>`;
  switch (id) {
    case 'sunflower':
      return stem(58, 4) + lf(50, 88, -1, 1.15, '#5DAA3A') + lf(50, 78, 1, 1.05)
        + ring(18, 50, 40, (a) => `<path d="M50 40l-5-21q5-6 10 0z" fill="#FFC928" ${st(1.4)} transform="rotate(${a} 50 40)"/>`)
        + ring(18, 50, 40, (a) => `<path d="M50 40l-3-15q3-4 6 0z" fill="#F5B000" stroke="#C98A12" stroke-width="1" transform="rotate(${a + 10} 50 40)"/>`)
        + `<circle cx="50" cy="40" r="11" fill="#6B4423" ${st(1.8)}/>`
        + ring(12, 50, 40, (a) => `<circle cx="50" cy="33" r="1.4" fill="#3A2410" transform="rotate(${a} 50 40)"/>`)
        + ring(6, 50, 40, (a) => `<circle cx="50" cy="36.5" r="1.3" fill="#3A2410" transform="rotate(${a + 30} 50 40)"/>`);
    case 'daisy': {
      const flower = (x: number, y: number, r: number) =>
        ring(16, x, y, (a) => `<ellipse cx="${x}" cy="${y - r * 0.62}" rx="${r * 0.17}" ry="${r * 0.42}" fill="#FFFFFF" stroke="${INK}" stroke-width="1.1" transform="rotate(${a} ${x} ${y})"/>`)
        + `<circle cx="${x}" cy="${y}" r="${r * 0.28}" fill="#FFD84D" ${st(1.3)}/><circle cx="${x - r * 0.08}" cy="${y - r * 0.08}" r="${r * 0.1}" fill="#FFE98A"/>`;
      return `<path d="M50 104C50 88 46 70 38 54M50 104C52 86 58 66 64 48" fill="none" stroke="#4E8F33" stroke-width="2.6" stroke-linecap="round"/>`
        + lf(50, 102, -1, 0.8) + lf(50, 102, 1, 0.8) + flower(37, 46, 19) + flower(64, 42, 16);
    }
    case 'poppy':
      return `<path d="M50 104C50 84 44 66 48 52" fill="none" stroke="#7CA85A" stroke-width="2.6" stroke-linecap="round"/>`
        + lf(50, 96, 1, 0.9, '#86AE5E')
        + `<path d="M48 48C30 50 24 30 34 22c6-5 12-2 14 4z" fill="#D93A40" ${st(1.6)}/>`
        + `<path d="M48 48C66 50 74 30 64 22c-6-5-12-2-14 4z" fill="#D93A40" ${st(1.6)}/>`
        + `<path d="M48 50C34 54 26 40 30 32c8 6 14 6 18 2z" fill="#E5484D" ${st(1.6)}/>`
        + `<path d="M48 50C62 54 70 40 66 32c-8 6-14 6-18 2z" fill="#E5484D" ${st(1.6)}/>`
        + `<path d="M40 30q4 6 8 8M58 30q-4 6-10 8" fill="none" stroke="#B02A30" stroke-width="1.4" stroke-linecap="round"/>`
        + `<ellipse cx="48" cy="38" rx="7" ry="6" fill="#2A2A33"/><circle cx="48" cy="37" r="3.6" fill="#9FB585" ${st(1.2)}/>`
        + ring(8, 48, 37, (a) => `<path d="M48 37v-3.4" stroke="#2A2A33" stroke-width="1" transform="rotate(${a} 48 37)"/>`);
    case 'cornflower':
      return `<path d="M50 104C50 86 50 68 50 50" fill="none" stroke="#7FA670" stroke-width="2.6" stroke-linecap="round"/>`
        + lf(50, 92, -1, 0.9, '#8DB07E') + lf(50, 80, 1, 0.8, '#8DB07E')
        + ring(12, 50, 38, (a) => `<path d="M50 38l-4-14 2-4 2 3 2-3 2 4z" fill="#4A7BE0" ${st(1.2)} transform="rotate(${a} 50 38)"/>`)
        + ring(8, 50, 38, (a) => `<path d="M50 38l-2-8 2-2 2 2z" fill="#3E5BB8" stroke="#2B3A67" stroke-width="1" transform="rotate(${a + 20} 50 38)"/>`)
        + `<circle cx="50" cy="38" r="5" fill="#2B3A67" ${st(1.3)}/>`
        + `<path d="M46 52q4-5 8 0l-1 3h-6z" fill="#7FA670" ${st(1.2)}/>`;
    case 'marigold':
      return stem(52, 3.4) + lf(50, 92, -1, 0.95, '#4E9A2C') + lf(50, 82, 1, 0.9, '#4E9A2C')
        + ring(14, 50, 44, (a) => `<path d="M50 44c-7-6-9-14-4-19 2 2 3 2 4 0 1 2 2 2 4 0 5 5 3 13-4 19z" fill="#E8871A" ${st(1.2)} transform="rotate(${a} 50 44)"/>`)
        + ring(10, 50, 44, (a) => `<path d="M50 44c-5-4-6-10-3-13 1 1 2 1 3 0 1 1 2 1 3 0 3 3 2 9-3 13z" fill="#F5A524" stroke="#C9631A" stroke-width="1" transform="rotate(${a + 18} 50 44)"/>`)
        + `<circle cx="50" cy="44" r="5.5" fill="#C9631A" ${st(1.2)}/>`;
    case 'apple':
      return `<path d="M46 106c1-16 0-28-4-38M54 106c-1-16 1-28 6-36M50 80c-6-6-12-8-18-8M52 74c6-4 12-4 16-2" fill="none" stroke="#7A5232" stroke-width="5" stroke-linecap="round"/>`
        + `<path d="M44 106h12l-2-34h-8z" fill="#8A5A34" ${st(1.6)}/>`
        + `<path d="M20 52c-8-16 6-30 18-26 4-10 22-12 28-2 12-2 20 10 16 22 8 8 0 24-12 22-6 8-22 8-28 0-14 2-26-6-22-16z" fill="#5DB040" ${st(2)}/>`
        + `<path d="M30 44c4-6 12-8 16-4M58 36c6-2 12 2 12 8" fill="none" stroke="#3F8A26" stroke-width="2" stroke-linecap="round"/>`
        + [[32, 54], [50, 46], [66, 56], [42, 66], [60, 68], [74, 44], [26, 64]].map(([x, y]) =>
          `<circle cx="${x}" cy="${y}" r="5" fill="#E5484D" ${st(1.4)}/><path d="M${x} ${y - 5}v-2.5" ${st(1.4)}/><circle cx="${x - 1.6}" cy="${y - 1.6}" r="1.4" fill="#FF9A9E"/>`).join('');
    case 'oak':
      return `<path d="M50 80c-8-4-16-4-22-2M52 76c8-4 14-2 20 2" fill="none" stroke="#6B4A2A" stroke-width="5" stroke-linecap="round"/>`
        + `<path d="M43 106c3-10 3-22 2-34h10c-1 12-1 24 2 34z" fill="#7A5232" ${st(1.6)}/>`
        + `<path d="M48 104v-26M52 100c1-8 1-16 0-22" stroke="#5A3A1E" stroke-width="1.2" fill="none"/>`
        + `<path d="M14 54c-6-14 6-26 16-22 2-12 20-16 26-6 10-6 24 2 22 14 10 4 10 20 0 24 2 10-12 16-20 10-6 8-22 8-28 0-12 4-24-8-16-20z" fill="#4E9A2C" ${st(2)}/>`
        + `<path d="M26 48c4-4 10-6 14-2M54 34c6 0 12 4 12 10M36 66c6 2 12 2 16-2" fill="none" stroke="#3F7A22" stroke-width="2" stroke-linecap="round"/>`
        + [[32, 58], [56, 50], [68, 62], [44, 70], [24, 46]].map(([x, y]) =>
          `<ellipse cx="${x}" cy="${y + 3}" rx="3.4" ry="4.6" fill="#C98A4B" ${st(1.2)}/><path d="M${x - 4.4} ${y}q4.4-4 8.8 0z" fill="#7A5A32" ${st(1.2)}/>`).join('');
  }
}

const PACKET_COLOURS: Record<SeedId, [string, string]> = {
  sunflower: ['#3BA7E8', '#DFF3FF'],
  daisy: ['#7BC74D', '#EAF7E0'],
  poppy: ['#F5A524', '#FFF1D6'],
  cornflower: ['#FFD84D', '#FFF8D6'],
  marigold: ['#8B5CF6', '#EFE7FF'],
  apple: ['#F2729B', '#FFE6EE'],
  oak: ['#14A39A', '#DDF5F2'],
};

/** A paper seed packet with a picture of what will grow. */
export function seedPacket(id: SeedId, label: string): string {
  const [band, paper] = PACKET_COLOURS[id];
  return svg(
    `<path d="M10 14h80v100H10z" fill="#FFFFFF" ${st(2.4)}/>`
    + `<path d="M10 14l6-8h68l6 8" fill="#F4EBDD" ${st(2.4)}/>`
    + `<path d="M18 9h64" stroke="#D8CBB6" stroke-width="1.6" stroke-dasharray="3 3"/>`
    + `<rect x="15" y="19" width="70" height="90" rx="4" fill="${paper}"/>`
    + `<g>${packetPicture(id)}</g>`
    + `<path d="M15 96h70v13H15z" fill="${band}"/><path d="M10 96h80" ${st(2)}/>`
    + ring(5, 0, 0, (_a, k) => `<ellipse cx="${30 + k * 10}" cy="102.5" rx="2.6" ry="1.8" fill="#FFFFFF" opacity=".85"/>`),
    '0 0 100 120', label);
}

/** A proper watering can: body, handle, long spout and a rose. */
export const WATER_CAN = svg(
  `<path d="M8 30h30l3 24H11z" fill="#3BA7E8" ${st(3)}/>`
  + `<path d="M11 30c0-12 24-12 24 0" fill="none" ${st(3.5)}/>`
  + `<path d="M38 38l14-14" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M38 38l14-14" stroke="#3BA7E8" stroke-width="3.5" stroke-linecap="round"/>`
  + `<path d="M50 20l8 8-4 3-7-7z" fill="#2F86C4" ${st(2.4)}/>`
  + `<path d="M12 36h26" stroke="#7CC4F2" stroke-width="3" stroke-linecap="round"/>`
  + `<path d="M58 34v5M55 38v5M61 39v5" stroke="#7CC4F2" stroke-width="2.6" stroke-linecap="round"/>`
  + `<path d="M10 50h30" stroke="#2F86C4" stroke-width="2.4"/>`);

export const SEED_ICON = svg(
  `<path d="M32 10c12 6 16 22 10 34-5 9-15 10-20 2-7-11-3-28 10-36z" fill="#C9A35A" ${st(3)}/>`
  + `<path d="M30 18c6 6 8 16 4 26" fill="none" stroke="#9C7A3C" stroke-width="2.4" stroke-linecap="round"/>`
  + `<path d="M22 52q10 8 20 0" fill="none" stroke="#7A5A32" stroke-width="3" stroke-linecap="round"/>`);

export const LOOK_ICON = svg(
  `<circle cx="27" cy="27" r="16" fill="#DFF3FF" ${st(4)}/><path d="M20 22a8 8 0 0 1 8-6" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>`
  + `<path d="M39 39l15 15" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M41 41l12 12" stroke="#F5A524" stroke-width="4.5" stroke-linecap="round"/>`);

export const DROP_ICON = svg(`<path d="M32 6C24 20 14 30 14 42a18 18 0 0 0 36 0C50 30 40 20 32 6z" fill="#7CC4F2" ${st(3.5)}/><path d="M24 42a8 8 0 0 0 6 8" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/>`);

export const SPADE_ICON = svg(`<path d="M30 6h4v28h-4z" fill="#A0703C" ${st(2.5)}/><path d="M24 6h16" ${st(4)}/><path d="M22 34h20v12c0 8-5 12-10 14-5-2-10-6-10-14z" fill="#B8C2D1" ${st(3)}/>`);

export const BIGGER_ICON = svg(`<rect x="8" y="22" width="20" height="20" rx="3" fill="#8A5A34" ${st(3)}/><rect x="36" y="22" width="20" height="20" rx="3" fill="#8A5A34" ${st(3)} stroke-dasharray="5 4"/><path d="M46 26v12M40 32h12" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/><path d="M18 18c0-6 2-10 0-12M18 14c4-2 6-6 6-8" fill="none" stroke="#4E9A2C" stroke-width="3" stroke-linecap="round"/>`);
