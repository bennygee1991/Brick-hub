/**
 * The Word Workshop's art: Professor Quill (a hedgehog scholar with round
 * glasses and a quill pen), Pipkin (a little round feathered friend), the
 * cosy library workshop, and a picture for each of the five stations.
 */
import { layeredSvg } from './sprites';

const INK = '#23324A';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export const svg = (b: string, vb = '0 0 120 120') => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const eye = (x: number, y: number, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.35}" fill="#fff"/>`;

// Spines round the back of Quill's head
const spines = Array.from({ length: 11 }, (_, i) => {
  const a = (-150 + i * 22) * (Math.PI / 180);
  const x1 = 56 + Math.cos(a) * 30, y1 = 58 + Math.sin(a) * 30;
  const x2 = 56 + Math.cos(a) * 46, y2 = 58 + Math.sin(a) * 46;
  const a2 = a + 0.26;
  const x3 = 56 + Math.cos(a2) * 30, y3 = 58 + Math.sin(a2) * 30;
  return `${i ? 'L' : 'M'}${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}`;
}).join('');

/** Professor Quill. */
export const QUILL = svg(
  `<path d="${spines}L86 70L26 70z" fill="#A86B3C" ${st()}/>`
  + `<path d="M24 74c0-22 14-34 32-34s32 12 32 34c0 16-14 28-32 28S24 90 24 74z" fill="#D9A066" ${st()}/>`
  + `<path d="M84 70c8 2 14 6 16 10-4 4-12 4-18 0z" fill="#D9A066" ${st()}/><circle cx="101" cy="80" r="4" fill="${INK}"/>`
  + `<circle cx="58" cy="68" r="9" fill="#FFFFFF" ${st(2.2)}/><circle cx="78" cy="68" r="9" fill="#FFFFFF" ${st(2.2)}/><path d="M67 68h2" ${st(2.2)}/>`
  + eye(59, 68, 3.2) + eye(78, 68, 3.2)
  + `<path d="M64 86c4 3 10 3 14 0" fill="none" ${st(2)}/><circle cx="48" cy="82" r="4" fill="#F2729B" opacity=".8"/>`
  + `<path d="M30 100c-2 8 0 14 6 16h40c6-2 8-8 6-16z" fill="#8B5CF6" ${st()}/><path d="M56 100l-4 16M56 100l4 16" ${st(1.6)}/>`
  + `<path d="M86 112C96 96 106 80 116 66c2 6 0 12-4 18-6 10-14 18-22 28z" fill="#FFFFFF" ${st(2)}/><path d="M86 112l-2 6" ${st(2.5)}/><path d="M92 104c6-10 12-20 20-30" stroke="#CBD5E1" stroke-width="1.5"/>`
  + `<path d="M34 34l22-12 22 12-22 10z" fill="#23324A" ${st(2)}/><path d="M78 34v12" ${st(2)}/><circle cx="78" cy="48" r="3" fill="#FFD84D" ${st(1.4)}/>`,
);

/** Pipkin: small, round and feathery. */
export const PIPKIN = svg(
  `<ellipse cx="60" cy="68" rx="34" ry="32" fill="#7DD3FC" ${st()}/>`
  + `<path d="M48 70c-14 4-20 16-14 22 10-2 18-10 20-20z" fill="#3BA7E8" ${st(2.2)}/>`
  + `<ellipse cx="62" cy="80" rx="18" ry="14" fill="#BFE6FF"/>`
  + `<path d="M54 36c-2-10 4-16 8-14 0-6 8-8 10-2-4 2-8 8-10 16z" fill="#F5A524" ${st(2)}/>`
  + eye(52, 60, 4) + eye(74, 60, 4)
  + `<path d="M58 68l5 6 5-6z" fill="#F5A524" ${st(1.8)}/>`
  + `<path d="M50 98l-4 8h8M70 98l4 8h-8" fill="none" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/>`,
);

/** A book with letters floating out of it (the Word Workshop's sign). */
export const BOOK = svg(
  `<path d="M60 52C46 42 26 42 12 46v50c14-4 34-4 48 6 14-10 34-10 48-6V46c-14-4-34-4-48 6z" fill="#FFF8EC" ${st(3)}/><path d="M60 52v50" ${st(2.5)}/>`
  + `<path d="M20 58h28M20 68h28M20 78h22M72 58h28M72 68h28M72 78h22" stroke="#D9C9A8" stroke-width="3" stroke-linecap="round"/>`
  + `<text x="34" y="34" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#8B5CF6" transform="rotate(-12 34 34)">a</text>`
  + `<text x="56" y="24" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#E5484D">b</text>`
  + `<text x="78" y="36" font-family="Georgia,serif" font-size="22" font-weight="700" fill="#3BA7E8" transform="rotate(12 78 36)">c</text>`,
);

/** The workshop library, behind the home page. */
export const LIBRARY = `<svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
  + `<rect width="400" height="220" fill="#5B3FA8"/>`
  + `<rect y="170" width="400" height="50" fill="#A86B3C"/><path d="M0 170h400" stroke="#23324A" stroke-width="3"/>`
  + [0, 1, 2].map((row) => `<rect x="10" y="${24 + row * 48}" width="380" height="6" fill="#A86B3C"/>`
    + Array.from({ length: 30 }, (_, i) => {
      const x = 14 + i * 12.6 + ((row * 5) % 7);
      const hgt = 28 + ((i * 7 + row * 3) % 12);
      const col = ['#E5484D', '#3BA7E8', '#7BC74D', '#F5A524', '#8B5CF6', '#F2729B', '#2EC4B6'][(i + row * 2) % 7];
      return x < 384 ? `<rect x="${x.toFixed(1)}" y="${24 + row * 48 - hgt}" width="10" height="${hgt}" rx="1.5" fill="${col}" opacity=".85"/>` : '';
    }).join('')).join('')
  + [[40, 160, 'a', '#FFD84D'], [120, 150, 's', '#BFE6FF'], [300, 158, 'e', '#F2729B'], [360, 146, 't', '#9EE6C9'], [210, 162, 'o', '#FFF1A8']].map(([x, y, l, c]) =>
    `<text x="${x}" y="${y}" font-family="Georgia,serif" font-size="26" font-weight="700" fill="${c}" opacity=".9">${l}</text>`).join('')
  + `<circle cx="80" cy="140" r="2" fill="#FFF1A8"/><circle cx="250" cy="136" r="2.5" fill="#FFF1A8"/><circle cx="330" cy="128" r="2" fill="#FFF1A8"/><circle cx="170" cy="140" r="1.6" fill="#FFF1A8"/>`
  + `</svg>`;

// ---------------------------------------------------------------- the five stations
/** Sound Studio: a gramophone horn with sound waves. */
export const STUDIO = machinePic('studio', svg(
  `<rect x="20" y="78" width="56" height="26" rx="4" fill="#A86B3C" ${st(3)}/><ellipse cx="48" cy="78" rx="24" ry="6" fill="#23324A" ${st(2)}/>`
  + `<path d="M52 74L60 52" ${st(4)}/><path d="M58 56C62 30 78 16 104 12c2 20-10 40-30 48z" fill="#FFD84D" ${st(3)}/>`
  + `<path d="M84 22c8 4 12 12 10 22M92 14c12 6 18 20 14 34" fill="none" stroke="#8B5CF6" stroke-width="4" stroke-linecap="round"/>`,
));
/** Letter Builder: letter blocks in a stack. */
export const BUILDER = machinePic('builder', svg(
  [[16, 70, '#E5484D', 'c'], [52, 70, '#3BA7E8', 'a'], [88, 70, '#7BC74D', 't'], [34, 34, '#F5A524', 's'], [70, 34, '#8B5CF6', 'h']].map(([x, y, c, l]) =>
    `<rect x="${x}" y="${y}" width="34" height="34" rx="5" fill="${c}" ${st(3)}/><text x="${Number(x) + 17}" y="${Number(y) + 25}" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#fff">${l}</text>`).join(''),
));
/** Word Machine: a machine with cogs and a lever. */
export const MACHINE = machinePic('machine', svg(
  `<rect x="14" y="36" width="76" height="66" rx="8" fill="#2EC4B6" ${st(3)}/><rect x="24" y="50" width="56" height="20" rx="4" fill="#BFE6FF" ${st(2.5)}/>`
  + `<text x="52" y="66" text-anchor="middle" font-family="Georgia,serif" font-size="16" font-weight="700" fill="${INK}">ing</text>`
  + `<circle cx="34" cy="86" r="8" fill="#FFD84D" ${st(2.5)}/><circle cx="58" cy="86" r="6" fill="#F5A524" ${st(2.5)}/>`
  + `<path d="M90 70h12V40" ${st(4)}/><circle cx="102" cy="34" r="7" fill="#E5484D" ${st(3)}/>`
  + `<circle cx="40" cy="22" r="12" fill="#CBD5E1" ${st(3)}/><circle cx="40" cy="22" r="4" fill="${INK}"/><circle cx="66" cy="18" r="8" fill="#CBD5E1" ${st(3)}/>`,
));
/** Sentence Factory: word cards on a conveyor belt. */
export const FACTORY = machinePic('factory', svg(
  `<rect x="6" y="80" width="108" height="14" rx="7" fill="#66768D" ${st(3)}/>` + [20, 42, 64, 86].map((x) => `<circle cx="${x + 6}" cy="87" r="4" fill="#CBD5E1" ${st(1.6)}/>`).join('')
  + [[12, 50, '#FFF8EC', 'The'], [44, 50, '#FFF8EC', 'cat'], [76, 50, '#FFF1A8', 'sat']].map(([x, y, c, w]) =>
    `<rect x="${x}" y="${y}" width="30" height="28" rx="4" fill="${c}" ${st(2.5)}/><text x="${Number(x) + 15}" y="${Number(y) + 19}" text-anchor="middle" font-family="Georgia,serif" font-size="12" font-weight="700" fill="${INK}">${w}</text>`).join('')
  + `<path d="M98 46l10 4-10 4" fill="none" ${st(2.5)}/><rect x="40" y="14" width="40" height="24" rx="4" fill="#E5484D" ${st(3)}/><path d="M60 38v10" ${st(3)}/>`,
));
/** Proofreading Desk: a page with a magnifier and a red pen. */
export const DESK = machinePic('desk', svg(
  `<rect x="10" y="88" width="100" height="10" rx="3" fill="#A86B3C" ${st(3)}/>`
  + `<path d="M22 20h52l10 10v58H22z" fill="#FFFFFF" ${st(3)}/><path d="M32 38h38M32 50h22M32 62h38M32 74h28" stroke="#CBD5E1" stroke-width="4" stroke-linecap="round"/>`
  + `<path d="M58 46l10 8" stroke="#E5484D" stroke-width="3" stroke-linecap="round"/><ellipse cx="62" cy="50" rx="12" ry="7" fill="none" stroke="#E5484D" stroke-width="3"/>`
  + `<circle cx="84" cy="64" r="14" fill="#BFE6FF" fill-opacity=".7" ${st(3.5)}/><path d="M94 74l14 14" ${st(6)}/>`
  + `<path d="M96 14l8 8-30 30-10 2 2-10z" fill="#E5484D" ${st(2.5)}/>`,
));

/** A gold star (a station's best). */
export const STAR = svg(`<path d="M60 10l14 32 34 4-26 22 8 34-30-18-30 18 8-34-26-22 34-4z" fill="#FFD84D" ${st(4)}/>`);
/** The word jar Pipkin fills with glowing words. */
export const JAR = svg(
  `<rect x="34" y="10" width="52" height="14" rx="3" fill="#A86B3C" ${st(3)}/>`
  + `<path d="M36 24h48c8 10 12 18 12 32v34a16 16 0 0 1-16 16H40a16 16 0 0 1-16-16V56c0-14 4-22 12-32z" fill="#BFE6FF" fill-opacity=".85" ${st(3)}/>`
  + [[48, 70, '#FFF1A8'], [70, 60, '#F2729B'], [60, 86, '#9EE6C9'], [78, 82, '#FFF1A8'], [44, 92, '#BFE6FF']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="6" fill="${c}" ${st(1.6)}/>`).join(''),
);
/** A speaker, for "hear it". */
export const EAR = svg(`<path d="M20 46h16l22-18v64L36 74H20z" fill="#FFD84D" ${st(4)}/><path d="M72 44c8 8 8 24 0 32M82 34c14 14 14 38 0 52" fill="none" ${st(5)}/>`);

/** The machines' Blender pictures, standing where the drawing stands. */
export function machinePic(name: string, drawing: string): string { return layeredSvg(drawing, 'ww_machines', `${name}_open`, 60, 115, 0.37); }
