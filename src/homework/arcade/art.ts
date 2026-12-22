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
    <rect x="15" y="16" width="34" height="24" rx="4" fill="#23324A"/>
    <g transform="translate(17 17) scale(.47)">${screen}</g>
    <rect x="13" y="43" width="38" height="9" rx="3" fill="#23324A"/>
    <circle cx="22" cy="47.5" r="3" fill="#E5484D"/><circle cx="32" cy="47.5" r="3" fill="#FFD84D"/><circle cx="42" cy="47.5" r="3" fill="#3BA7E8"/>
    <rect x="14" y="56" width="36" height="4" rx="2" fill="#23324A" opacity=".22"/>`,
  );
}

/** What each cabinet shows on its screen (drawn in a 64 x 48 box). */
export const SCREENS = {
  count: `<circle cx="14" cy="16" r="6" fill="#FFD84D"/><circle cx="32" cy="16" r="6" fill="#FFD84D"/><circle cx="50" cy="16" r="6" fill="#FFD84D"/><circle cx="23" cy="34" r="6" fill="#FFD84D"/><circle cx="41" cy="34" r="6" fill="#FFD84D"/>`,
  sounds: `<path d="M10 20h8l10-8v26l-10-8h-8z" fill="#7BC74D"/><path d="M34 16q6 9 0 18M40 10q11 15 0 30" fill="none" stroke="#7BC74D" stroke-width="4" stroke-linecap="round"/><text x="52" y="34" font-size="18" font-weight="800" fill="#fff" font-family="sans-serif" text-anchor="middle">s</text>`,
  words: `<rect x="6" y="12" width="52" height="24" rx="6" fill="#F2729B"/><text x="32" y="30" font-size="16" font-weight="800" fill="#fff" font-family="sans-serif" text-anchor="middle">the</text>`,
  pattern: `<circle cx="10" cy="24" r="7" fill="#E5484D"/><rect x="20" y="17" width="14" height="14" rx="2" fill="#3BA7E8"/><circle cx="44" cy="24" r="7" fill="#E5484D"/><rect x="54" y="17" width="9" height="14" rx="2" fill="#3BA7E8" opacity=".5"/>`,
  mental: `<text x="32" y="32" font-size="20" font-weight="800" fill="#FFD84D" font-family="sans-serif" text-anchor="middle">+ −</text>`,
  tables: `<text x="32" y="32" font-size="22" font-weight="800" fill="#3BA7E8" font-family="sans-serif" text-anchor="middle">×</text><circle cx="12" cy="12" r="3" fill="#FFD84D"/><circle cx="52" cy="38" r="3" fill="#FFD84D"/>`,
  spell: `<text x="32" y="32" font-size="15" font-weight="800" fill="#7BC74D" font-family="sans-serif" text-anchor="middle">a b c</text><path d="M14 38h36" stroke="#7BC74D" stroke-width="3" stroke-linecap="round"/>`,
  meaning: `<rect x="10" y="8" width="44" height="32" rx="3" fill="#FFF8EC"/><path d="M32 8v32" stroke="#B9AE9A" stroke-width="2"/><path d="M15 16h12M15 22h12M15 28h9M37 16h12M37 22h12M37 28h9" stroke="#8B5CF6" stroke-width="2.4" stroke-linecap="round"/>`,
  mixed: `<path d="M32 6l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z" fill="#FFD84D"/>`,
  review: `<path d="M44 14a16 16 0 1 0 4 14" fill="none" stroke="#7BC74D" stroke-width="5" stroke-linecap="round"/><path d="M38 8l8 6-8 6" fill="#7BC74D"/>`,
};

/** A small rosette for a new personal best. */
export const ROSETTE = svg(
  `<path d="M22 38l-8 22 10-5 6 9 4-24zM42 38l8 22-10-5-6 9-4-24z" fill="#3BA7E8"/>
  <circle cx="32" cy="26" r="20" fill="#FFD84D"/><circle cx="32" cy="26" r="14" fill="#FFF1A8"/>
  <path d="M32 16l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#F5A524"/>`,
);

/** The arcade room: a bright floor and light strips, behind the cabinets. */
export const ROOM = slice(svg(
  `<rect width="400" height="220" fill="#2B2F6B"/>
  <rect y="150" width="400" height="70" fill="#2B2F6B"/>
  <g opacity=".5">${Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="150" width="20" height="70" fill="#5B3FA8"/>`).join('')}</g>
  <path d="M0 30h400" stroke="#F2729B" stroke-width="5" opacity=".7"/><path d="M0 42h400" stroke="#3BA7E8" stroke-width="3" opacity=".6"/>
  ${Array.from({ length: 14 }, (_, i) => `<circle cx="${14 + i * 29}" cy="14" r="4" fill="${['#FFD84D', '#7BC74D', '#F2729B', '#3BA7E8'][i % 4]}"/>`).join('')}`,
  '0 0 400 220',
));

/** A stopwatch, for the clock switch. */
export const WATCH = svg(
  `<rect x="27" y="4" width="10" height="7" rx="2" fill="#23324A"/><circle cx="32" cy="36" r="22" fill="#fff" stroke="#23324A" stroke-width="5"/>
  <path d="M32 36V22" stroke="#E5484D" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="36" r="4" fill="#23324A"/>`,
);
