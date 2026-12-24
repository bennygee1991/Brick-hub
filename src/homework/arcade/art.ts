/** Pictures for the Learning Arcade. All original, drawn as small SVGs. */
const slice = (x: string) => x.replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

/** Penny, the arcade's host: a cheerful golden token with a star stamped on her back. */
export const PENNY = svg(
  `<ellipse cx="32" cy="60" rx="16" ry="3" fill="#23324A" opacity=".18"/>
  <circle cx="32" cy="32" r="26" fill="#F5A524"/>
  <circle cx="32" cy="31" r="24" fill="#FFD84D"/>
  <circle cx="32" cy="31" r="19" fill="none" stroke="#F5A524" stroke-width="2.5" stroke-dasharray="3 3"/>
  <circle cx="24" cy="28" r="4.2" fill="#fff"/><circle cx="40" cy="28" r="4.2" fill="#fff"/>
  <circle cx="24.8" cy="28.6" r="2.4" fill="#23324A"/><circle cx="40.8" cy="28.6" r="2.4" fill="#23324A"/>
  <circle cx="25.6" cy="27.6" r=".8" fill="#fff"/><circle cx="41.6" cy="27.6" r=".8" fill="#fff"/>
  <circle cx="18" cy="35" r="3" fill="#F2729B" opacity=".55"/><circle cx="46" cy="35" r="3" fill="#F2729B" opacity=".55"/>
  <path d="M25 37q7 6 14 0" fill="none" stroke="#23324A" stroke-width="2.6" stroke-linecap="round"/>
  <path d="M14 18q4-8 12-10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
);

/** A small arcade cabinet in a colour, with a picture on its screen. */
export function cabinet(colour: string, screen: string): string {
  return svg(
    `<rect x="10" y="4" width="44" height="56" rx="6" fill="${colour}"/>
    <rect x="10" y="4" width="44" height="10" rx="5" fill="#fff" opacity=".35"/>
    <rect x="15" y="16" width="34" height="24" rx="4" fill="#FFF8EC" stroke="#23324A" stroke-width="2"/>
    <g transform="translate(17 17) scale(.47)">${screen}</g>
    <rect x="13" y="43" width="38" height="9" rx="3" fill="#23324A"/>
    <circle cx="22" cy="47.5" r="3" fill="#E5484D"/><circle cx="32" cy="47.5" r="3" fill="#FFD84D"/><circle cx="42" cy="47.5" r="3" fill="#3BA7E8"/>
    <rect x="14" y="56" width="36" height="4" rx="2" fill="#23324A" opacity=".22"/>`,
  );
}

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

/** The arcade room: lilac walls, a strip of warm bulbs and a plum carpet, behind the cabinets. */
export const ROOM = slice(svg(
  `<rect width="400" height="220" fill="#C9A7FF"/>
  <rect y="150" width="400" height="70" fill="#5B3FA8"/><rect y="146" width="400" height="6" fill="#D9A066"/>
  <g opacity=".4">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="152" width="20" height="68" fill="#8B5CF6"/>`).join('')}</g>
  <rect y="9" width="400" height="10" fill="#FFF1A8"/>
  ${Array.from({ length: 14 }, (_, i) => `<circle cx="${14 + i * 29}" cy="14" r="4" fill="${['#FFD84D', '#7BC74D', '#F2729B', '#3BA7E8'][i % 4]}"/>`).join('')}`,
  '0 0 400 220',
));

/** A stopwatch, for the clock switch. */
export const WATCH = svg(
  `<rect x="27" y="4" width="10" height="7" rx="2" fill="#23324A"/><circle cx="32" cy="36" r="22" fill="#fff" stroke="#23324A" stroke-width="5"/>
  <path d="M32 36V22" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="4" fill="#23324A"/>`,
);
