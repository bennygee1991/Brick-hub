/** Pictures for the Word Detective Agency, all drawn for this app. */
export const INK = '#23324A';
export const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

/** Detective Dot: a ladybird detective in a checked deerstalker hat, with a magnifying glass. */
export const DOT = svg(
  // legs and arm
  `<path d="M30 92l-10 8M28 78l-12 2M90 92l10 8" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
  + `<path d="M88 76q10-4 12-12" stroke="${INK}" stroke-width="5" stroke-linecap="round" fill="none"/>`
  // shell
  + `<ellipse cx="60" cy="82" rx="34" ry="30" fill="#E5484D" stroke="${INK}" stroke-width="4"/>`
  + `<path d="M60 54v58" stroke="${INK}" stroke-width="4"/>`
  + `<circle cx="44" cy="74" r="6" fill="${INK}"/><circle cx="76" cy="74" r="6" fill="${INK}"/><circle cx="40" cy="94" r="5" fill="${INK}"/><circle cx="80" cy="94" r="5" fill="${INK}"/><circle cx="52" cy="104" r="3.5" fill="${INK}"/><circle cx="68" cy="104" r="3.5" fill="${INK}"/>`
  + `<ellipse cx="46" cy="66" rx="8" ry="4" fill="#fff" opacity=".35" transform="rotate(-25 46 66)"/>`
  // head
  + `<circle cx="60" cy="46" r="21" fill="#23324A" stroke="${INK}" stroke-width="4"/>`
  + `<circle cx="51" cy="47" r="7" fill="#fff"/><circle cx="69" cy="47" r="7" fill="#fff"/><circle cx="52.5" cy="48" r="3.6" fill="${INK}"/><circle cx="70.5" cy="48" r="3.6" fill="${INK}"/><circle cx="54" cy="46.5" r="1.3" fill="#fff"/><circle cx="72" cy="46.5" r="1.3" fill="#fff"/>`
  + `<path d="M52 57q8 6 16 0" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`
  + `<circle cx="45" cy="55" r="3" fill="#F2729B" opacity=".8"/><circle cx="75" cy="55" r="3" fill="#F2729B" opacity=".8"/>`
  // deerstalker: crown, front and back peaks, ear flap, check pattern
  + `<path d="M38 38q2-20 22-21 20 1 22 21z" fill="#A86B3C" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  + `<path d="M46 22l-2 16M60 17v21M74 22l2 16M42 30h36" stroke="#A86B3C" stroke-width="2.4"/>`
  + `<path d="M36 38q-12 2-16 8 12 2 20-3z" fill="#A86B3C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  + `<path d="M84 38q12 2 16 8-12 2-20-3z" fill="#A86B3C" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  + `<circle cx="60" cy="16" r="3.5" fill="#A86B3C" stroke="${INK}" stroke-width="2"/>`
  // antennae peeping out of the hat
  + `<path d="M50 19q-6-10-12-12M70 19q6-10 12-12" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="38" cy="7" r="3.5" fill="${INK}"/><circle cx="82" cy="7" r="3.5" fill="${INK}"/>`
  // magnifying glass
  + `<path d="M100 66l10 16" stroke="#A86B3C" stroke-width="7" stroke-linecap="round"/>`
  + `<circle cx="96" cy="56" r="13" fill="#BFE6FF" fill-opacity=".85" stroke="#F5A524" stroke-width="5"/>`
  + `<path d="M89 51q3-5 9-5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  '0 0 120 120');

/** A case file: a brown folder with a question-mark stamp. */
export const CASE_FILE = svg(
  `<path d="M6 16h18l5 6h29v32H6z" fill="#D9A066" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  + `<path d="M6 26h52v28H6z" fill="#D9A066" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  + `<circle cx="32" cy="40" r="9" fill="none" stroke="#E5484D" stroke-width="3"/>`
  + `<path d="M29 37q0-4 3.5-4t3.5 3.5c0 2.5-3.5 3-3.5 5.5" fill="none" stroke="#E5484D" stroke-width="2.6" stroke-linecap="round"/><circle cx="32.5" cy="45.2" r="1.6" fill="#E5484D"/>`);

/** The casebook: a notebook with a magnifying glass. */
export const CASEBOOK = svg(
  `<rect x="10" y="6" width="38" height="50" rx="4" fill="#2EC4B6" stroke="${INK}" stroke-width="3.5"/>`
  + `<path d="M16 6v50" stroke="${INK}" stroke-width="3"/><rect x="22" y="14" width="20" height="10" rx="2" fill="#FFF8EC" stroke="${INK}" stroke-width="2"/>`
  + `<path d="M48 44l8 10" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>`
  + `<circle cx="44" cy="38" r="9" fill="#BFE6FF" stroke="#F5A524" stroke-width="4"/>`);

/** A footprint (for the trail). */
export const FOOTPRINT = svg(
  `<ellipse cx="32" cy="40" rx="11" ry="15" fill="#A86B3C"/>`
  + `<circle cx="20" cy="20" r="5" fill="#A86B3C"/><circle cx="29" cy="15" r="5" fill="#A86B3C"/><circle cx="38" cy="15" r="5" fill="#A86B3C"/><circle cx="46" cy="20" r="4.5" fill="#A86B3C"/>`);

/** A magnifying glass (Find the word). */
export const LENS = svg(
  `<path d="M40 40l16 16" stroke="#A86B3C" stroke-width="8" stroke-linecap="round"/>`
  + `<circle cx="27" cy="27" r="17" fill="#BFE6FF" stroke="#F5A524" stroke-width="6"/>`
  + `<path d="M18 22q4-7 12-7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`);

/** A cold case: a folder with a snowflake-blue clip (an old word coming back). */
export const COLD_CASE = svg(
  `<path d="M6 16h18l5 6h29v32H6z" fill="#BFE6FF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  + `<path d="M6 26h52v28H6z" fill="#BFE6FF" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`
  + `<path d="M24 40h16M32 32v16M26 34l12 12M38 34L26 46" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/>`);

/** A solved stamp. */
export const SOLVED = svg(
  `<circle cx="32" cy="32" r="26" fill="none" stroke="#5DB143" stroke-width="4" stroke-dasharray="6 3"/>`
  + `<circle cx="32" cy="32" r="20" fill="#9EE6C9" stroke="#5DB143" stroke-width="3"/>`
  + `<path d="M22 32l7 7 14-14" fill="none" stroke="#5DB143" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`);

/** Clap (syllables). */
export const CLAP = svg(
  `<path d="M22 54c-8-6-12-16-10-26l4-14c1-3 5-3 6 0l2 10 4-16c1-3 5-3 6 0v14" fill="#FFC2A1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  + `<path d="M30 56c10-2 20-12 20-24l-1-14c0-3-4-4-6-1l-4 10-1-16c0-3-5-4-6 0l-2 18" fill="#FFC2A1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  + `<path d="M8 12l4 4M6 24h5M54 8l-3 5M58 20h-5" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/>`);

/** Word parts (prefix and suffix). */
export const PARTS = svg(
  `<rect x="4" y="20" width="22" height="24" rx="5" fill="#8B5CF6" stroke="${INK}" stroke-width="3"/>`
  + `<rect x="30" y="20" width="30" height="24" rx="5" fill="#FFD84D" stroke="${INK}" stroke-width="3"/>`
  + `<path d="M26 32h4" stroke="${INK}" stroke-width="3"/>`);

/** Detective Dot's office (a scene for the agency's front page). */
export const OFFICE = svg(
  `<rect width="400" height="220" fill="#FFF8EC"/>`
  + `<rect y="150" width="400" height="70" fill="#D9A066"/><path d="M0 150h400" stroke="#A86B3C" stroke-width="4"/>`
  + `<path d="M0 182h400M0 206h400" stroke="#A86B3C" stroke-width="2"/>`
  // window with a town outside
  + `<rect x="18" y="22" width="92" height="92" rx="4" fill="#BFE6FF" stroke="#A86B3C" stroke-width="6"/>`
  + `<path d="M30 114V86h16v28M52 114V74h20v40M78 114V92h20v22" fill="#C9A7FF" stroke="#A86B3C" stroke-width="2"/>`
  + `<circle cx="92" cy="42" r="9" fill="#FFD84D"/>`
  + `<path d="M64 22v92M18 68h92" stroke="#A86B3C" stroke-width="5"/>`
  // a coat stand with a coat
  + `<path d="M362 40v110M350 150h24" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/>`
  + `<path d="M350 52q12-8 24 0l4 54h-32z" fill="#D9A066" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`
  // filing cabinet
  + `<rect x="300" y="96" width="44" height="54" rx="3" fill="#66768D" stroke="${INK}" stroke-width="3"/>`
  + `<path d="M300 123h44" stroke="${INK}" stroke-width="3"/><rect x="315" y="106" width="14" height="5" rx="2" fill="#CBD5E1"/><rect x="315" y="133" width="14" height="5" rx="2" fill="#CBD5E1"/>`
  // desk lamp glow
  + `<path d="M150 150l20-38h28l20 38z" fill="#FFF1A8" opacity=".55"/>`,
  '0 0 400 220').replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');

/** The bush that whoever did it hides behind. */
export const BUSH = svg(`<path d="M4 58q-4-14 8-18 2-14 16-12 10-10 20 2 12 0 10 14 6 6 2 14z" fill="#5DB143" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="42" r="4" fill="#86CC63"/><circle cx="40" cy="38" r="5" fill="#86CC63"/><circle cx="50" cy="50" r="4" fill="#86CC63"/>`);

/** Puzzle Lane: a folded map with a road on it. */
export const MAP = svg(`<path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="#86CC63" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M22 8v42M42 14v42" stroke="${INK}" stroke-width="2.5"/><path d="M8 44q12-2 14-14t16-6 18-6" fill="none" stroke="#FFF8EC" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="22" r="5" fill="#E5484D" stroke="${INK}" stroke-width="2.5"/>`);

/** Who's Who: a photo album of friends. */
export const ALBUM = svg(`<rect x="7" y="8" width="50" height="48" rx="6" fill="#F2729B" stroke="${INK}" stroke-width="3.5"/><path d="M15 8v48" stroke="${INK}" stroke-width="3"/><rect x="21" y="15" width="29" height="28" rx="3" fill="#FFF8EC" stroke="${INK}" stroke-width="2.5"/><circle cx="35.500" cy="25" r="6" fill="#D9A066" stroke="${INK}" stroke-width="2"/><path d="M25 42q1-9 10.500-9T46 42z" fill="#2EC4B6" stroke="${INK}" stroke-width="2"/><path d="M24 50h22" stroke="#FFF8EC" stroke-width="4" stroke-linecap="round"/>`);

/** Dot's Agency: a round wooden kiosk with a tin roof, a striped awning and a pinboard. */
export const KIOSK = svg(
  `<ellipse cx="150" cy="286" rx="132" ry="12" fill="${INK}" opacity=".14"/>`
  + `<path d="M40 104h220v176q0 6-6 6H46q-6 0-6-6z" fill="#D9A066" stroke="${INK}" stroke-width="5"/><path d="M70 110v174M230 110v174" stroke="#A86B3C" stroke-width="4"/>`
  + `<path d="M24 104q8-58 126-60 118 2 126 60z" fill="#2EC4B6" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><path d="M84 54q-26 18-30 48M150 46v56M216 54q26 18 30 48" stroke="${INK}" stroke-width="3" opacity=".35" fill="none"/>${[46, 98, 150, 202, 254].map((x) => `<circle cx="${x}" cy="97" r="4" fill="#9EE6C9"/>`).join('')}`
  + `<path d="M172 34l14 16" stroke="#A86B3C" stroke-width="10" stroke-linecap="round"/><circle cx="154" cy="20" r="17" fill="#BFE6FF" stroke="#CBD5E1" stroke-width="8"/><circle cx="154" cy="20" r="21.500" fill="none" stroke="${INK}" stroke-width="3"/>`
  + `<path d="M30 104h240v18q-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0z" fill="#FFF8EC" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${[30, 70, 110, 150, 190, 230].map((x) => `<path d="M${x + 1} 106h19v16q-10 13-19 0z" fill="#E5484D"/>`).join('')}`,
  '0 0 300 300');
