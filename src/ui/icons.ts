/** Drawn icons (inline SVG) used instead of emoji everywhere in the UI. */

const svg = (body: string, vb = '0 0 64 64') =>
  `<svg viewBox="${vb}" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

export const icons = {
  coin: svg(`<circle cx="32" cy="34" r="24" fill="#C98A12"/><circle cx="32" cy="30" r="24" fill="#FFD84D"/><circle cx="32" cy="30" r="17" fill="none" stroke="#F5A524" stroke-width="4"/><rect x="28" y="20" width="8" height="20" rx="4" fill="#F5A524"/><ellipse cx="23" cy="20" rx="7" ry="4" fill="#FFF7C8" opacity=".8"/>`),
  star: svg(`<path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="#FFD84D" stroke="#F5A524" stroke-width="4" stroke-linejoin="round"/><ellipse cx="25" cy="24" rx="5" ry="3" fill="#FFF7C8"/>`),
  play: svg(`<path d="M22 14c0-3 3.2-4.8 5.8-3.3l24 15.6c2.4 1.5 2.4 5 0 6.5l-24 15.6C25.2 49.9 22 48 22 45z" fill="#fff"/>`),
  again: svg(`<path d="M32 12a20 20 0 1 1-18.6 12.6" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M8 12l6 14 13-6z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`),
  music: svg(`<path d="M24 46V16l26-6v30" fill="none" stroke="#fff" stroke-width="5" stroke-linejoin="round"/><ellipse cx="18" cy="47" rx="8" ry="6.5" fill="#fff"/><ellipse cx="44" cy="41" rx="8" ry="6.5" fill="#fff"/>`),
  pause: svg(`<rect x="17" y="13" width="11" height="38" rx="4" fill="#fff"/><rect x="36" y="13" width="11" height="38" rx="4" fill="#fff"/>`),
  home: svg(`<path d="M10 30L32 11l22 19" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 28v22h30V28" fill="#fff"/><rect x="27" y="36" width="10" height="14" rx="3" fill="#3BA7E8"/>`),
  plus: svg(`<path d="M32 14v36M14 32h36" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`),
  tick: svg(`<path d="M14 34l12 12 24-26" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`),
  cross: svg(`<path d="M18 18l28 28M46 18L18 46" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`),
  back: svg(`<path d="M38 14L20 32l18 18" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`),
  soundOn: svg(`<path d="M10 25h10l13-11v36L20 39H10z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M41 22c4 5 4 15 0 20M47 16c7 9 7 23 0 32" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  soundOff: svg(`<path d="M10 25h10l13-11v36L20 39H10z" fill="#fff" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><path d="M42 24l14 16M56 24L42 40" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`),
  paint: svg(`<path d="M12 44c0-8 6-10 10-10s7 4 5 9-9 11-15 1z" fill="#F2729B"/><path d="M26 36L48 10c2-2 6 1 4 4L32 41" fill="#FFD84D" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  /** The toy box: pink, lid open, ready for a piece. */
  brush: svg(`<path d="M52 8c4-3 8 1 5 5L38 38l-8-7z" fill="#D9A066" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/><path d="M29 32l8 7c1 12-10 19-28 16 7-4 6-8 7-13 1-6 7-10 13-10z" fill="#fff" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/>`),
  toybox: svg(`<path d="M12 24L20 8h32l-4 16z" fill="#FFC2A1" stroke="#23324A" stroke-width="3.5" stroke-linejoin="round"/><rect x="8" y="24" width="48" height="32" rx="6" fill="#F2729B" stroke="#23324A" stroke-width="3.5"/><path d="M32 31l3 6 6.500 1-4.800 4.600 1.200 6.500-5.900-3.100-5.900 3.100 1.200-6.500-4.800-4.600 6.500-1z" fill="#FFD84D"/>`),
  bin: svg(`<rect x="16" y="20" width="32" height="34" rx="6" fill="#fff"/><rect x="12" y="13" width="40" height="7" rx="3.5" fill="#fff"/><rect x="26" y="8" width="12" height="7" rx="3" fill="#fff"/><path d="M26 28v18M38 28v18" stroke="#E5484D" stroke-width="4" stroke-linecap="round"/>`),
  grownups: svg(`<circle cx="24" cy="20" r="9" fill="#fff"/><circle cx="43" cy="24" r="7" fill="#fff"/><path d="M8 52c0-11 7-18 16-18s16 7 16 18z" fill="#fff"/><path d="M33 52c0-9 4-15 10-15s11 6 11 15z" fill="#fff" opacity=".85"/>`),
  balloon: svg(`<ellipse cx="32" cy="26" rx="17" ry="20" fill="#F2729B"/><path d="M29 45h6l-3 5z" fill="#D9557E"/><path d="M32 50c-4 4 4 6 0 11" fill="none" stroke="#8A8A99" stroke-width="2"/><ellipse cx="25" cy="18" rx="5" ry="7" fill="#fff" opacity=".5"/>`),
  bunting: svg(`<path d="M4 14q28 14 56 0" fill="none" stroke="#8A8A99" stroke-width="3"/>${[8, 20, 32, 44, 56].map((x, i) => `<path d="M${x - 5} ${17 + (i === 2 ? 4 : i % 2 ? 3 : 1)}h10l-5 14z" fill="${['#F2729B', '#FFD84D', '#3BA7E8', '#7BC74D', '#C9A7FF'][i]}"/>`).join('')}`),
  trophy: svg(`<path d="M20 10h24v14a12 12 0 0 1-24 0z" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/><path d="M20 15h-8a8 8 0 0 0 8 10M44 15h8a8 8 0 0 1-8 10" fill="none" stroke="#C98A12" stroke-width="4"/><rect x="28" y="36" width="8" height="10" fill="#F5A524"/><rect x="18" y="46" width="28" height="8" rx="3" fill="#C98A12"/>`),
  sun: svg(`<g stroke="#F5A524" stroke-width="6" stroke-linecap="round"><path d="M32 5v8M32 51v8M5 32h8M51 32h8M13 13l6 6M45 45l6 6M51 13l-6 6M19 45l-6 6"/></g><circle cx="32" cy="32" r="14" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>`),
  moon: svg(`<path d="M40 8a24 24 0 1 0 16 38A20 20 0 0 1 40 8z" fill="#FFE9A8" stroke="#E2B94A" stroke-width="3"/><circle cx="14" cy="14" r="2.5" fill="#FFE9A8"/><circle cx="52" cy="12" r="2" fill="#FFE9A8"/><circle cx="26" cy="30" r="3" fill="#F2D27A"/>`),
  podium: svg(`<rect x="22" y="22" width="20" height="34" rx="3" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/><rect x="4" y="34" width="18" height="22" rx="3" fill="#CBD5E1" stroke="#94A3B8" stroke-width="3"/><rect x="42" y="40" width="18" height="16" rx="3" fill="#F5A524" stroke="#C2761B" stroke-width="3"/><path d="M32 6l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#FFD84D" stroke="#C98A12" stroke-width="2"/>`),
  chart: svg(`<rect x="8" y="34" width="12" height="22" rx="3" fill="#3BA7E8"/><rect x="26" y="16" width="12" height="40" rx="3" fill="#7BC74D"/><rect x="44" y="26" width="12" height="30" rx="3" fill="#F2729B"/>`),
  versus: svg(`<circle cx="18" cy="24" r="12" fill="#3BA7E8"/><circle cx="46" cy="24" r="12" fill="#F2729B"/><path d="M24 44l8 12 8-12z" fill="#FFD84D" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/>`),
  medal: svg(`<path d="M20 4h10l6 18H26zM44 4H34l-6 18h10z" fill="#3BA7E8"/><circle cx="32" cy="40" r="18" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/><path d="M32 30l3 6 6.5 1-4.7 4.5 1.1 6.5L32 45l-5.9 3 1.1-6.5L22.5 37l6.5-1z" fill="#F5A524"/>`),
  book: svg(`<path d="M8 14c8-4 16-4 24 2v40c-8-6-16-6-24-2z" fill="#F2729B"/><path d="M56 14c-8-4-16-4-24 2v40c8-6 16-6 24-2z" fill="#3BA7E8"/><circle cx="20" cy="30" r="6" fill="#FFD84D"/><circle cx="44" cy="30" r="6" fill="#fff" opacity=".7"/>`),
  calendar: svg(`<rect x="8" y="14" width="48" height="42" rx="8" fill="#fff" stroke="#E5484D" stroke-width="4"/><rect x="8" y="14" width="48" height="12" rx="6" fill="#E5484D"/><rect x="18" y="6" width="6" height="14" rx="3" fill="#2F3B52"/><rect x="40" y="6" width="6" height="14" rx="3" fill="#2F3B52"/><path d="M32 30l3.5 7.2 8 1-5.8 5.6 1.4 8L32 48l-7.1 3.8 1.4-8-5.8-5.6 8-1z" fill="#FFD84D"/>`),
  helper: svg(`<circle cx="32" cy="32" r="24" fill="#7BC74D"/><path d="M32 18v28M18 32h28" stroke="#fff" stroke-width="8" stroke-linecap="round"/>`),
};

export type IconName = keyof typeof icons;
