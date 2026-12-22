/** The Times Tables pictures: something that comes in that many. */
const svg = (b: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;

/** A picture for each table: something that comes in that many. */
export const TABLE_PICS: Record<number, string> = {
  1: svg(`<path d="M32 8l6.5 13.5 15 2-11 10.4 2.8 14.8L32 41.6l-13.3 7.1 2.8-14.8-11-10.4 15-2z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/>`),
  2: svg(`<path d="M12 8h12v22l8 10c3 4 0 10-5 10h-6c-5 0-9-4-9-9z" fill="#3BA7E8"/><path d="M36 8h12v22l8 10c3 4 0 10-5 10h-6c-5 0-9-4-9-9z" fill="#F2729B"/><path d="M12 14h12M36 14h12" stroke="#fff" stroke-width="3"/>`),
  3: svg(`<path d="M32 56V34" stroke="#4E9A2A" stroke-width="4" stroke-linecap="round"/>${dot(32, 18, 10, '#7BC74D')}${dot(21, 33, 10, '#7BC74D')}${dot(43, 33, 10, '#7BC74D')}`),
  4: svg(`<rect x="6" y="20" width="52" height="20" rx="8" fill="#E5484D"/><path d="M16 20l6-10h20l6 10z" fill="#BFE6FF" stroke="#E5484D" stroke-width="3"/>${dot(14, 44, 6, '#23324A')}${dot(26, 44, 6, '#23324A')}${dot(38, 44, 6, '#23324A')}${dot(50, 44, 6, '#23324A')}`),
  5: svg(`<path d="M32 6l6 17h18l-14 10 5 18-15-11-15 11 5-18L8 23h18z" fill="#F5A524" stroke="#D9774B" stroke-width="3" stroke-linejoin="round"/>`),
  6: svg(`<rect x="6" y="22" width="52" height="30" rx="6" fill="#D9A066"/>${[0, 1, 2].map((i) => dot(18 + i * 14, 31, 6, '#FFF8EC') + dot(18 + i * 14, 44, 6, '#FFF8EC')).join('')}`),
  7: svg(`${['#E5484D', '#F5A524', '#FFD84D', '#7BC74D', '#3BA7E8', '#3B5BDB', '#8B5CF6'].map((c, i) => `<path d="M${6 + i * 3} 52a${26 - i * 3} ${26 - i * 3} 0 0 1 ${52 - i * 6} 0" fill="none" stroke="${c}" stroke-width="3.2"/>`).join('')}`),
  8: svg(`<g stroke="#23324A" stroke-width="3" stroke-linecap="round" fill="none">${[-1, 1].map((s) => [0, 1, 2, 3].map((i) => `<path d="M${32 + s * 8} ${30 + i * 3}q${s * 10} ${-8 + i * 5} ${s * 20} ${-2 + i * 7}"/>`).join('')).join('')}</g><ellipse cx="32" cy="34" rx="10" ry="12" fill="#23324A"/>${dot(28, 30, 2.5, '#fff')}${dot(36, 30, 2.5, '#fff')}`),
  9: svg(`${[0, 1, 2].map((r) => [0, 1, 2].map((c) => `<rect x="${8 + c * 17}" y="${8 + r * 17}" width="14" height="14" rx="4" fill="${(r + c) % 2 ? '#8B5CF6' : '#C9A7FF'}"/>`).join('')).join('')}`),
  10: svg(`<rect x="4" y="16" width="56" height="30" rx="6" fill="#fff" stroke="#23324A" stroke-width="3"/>${[0, 1, 2, 3, 4].map((i) => dot(12 + i * 10, 25, 4, '#E5484D') + dot(12 + i * 10, 37, 4, '#3BA7E8')).join('')}`),
  11: svg(`<path d="M8 22q24 14 48 0M10 42q22 14 44 0" fill="none" stroke="#23324A" stroke-width="2.5"/>${Array.from({ length: 6 }, (_, i) => dot(9 + i * 9.2, 22 + Math.sin((i / 5) * Math.PI) * 7, 5, i % 2 ? '#F2729B' : '#8B5CF6')).join('')}${Array.from({ length: 5 }, (_, i) => dot(12 + i * 10, 42 + Math.sin((i / 4) * Math.PI) * 7, 5, i % 2 ? '#FFD84D' : '#3BA7E8')).join('')}`),
  12: svg(`<circle cx="32" cy="32" r="27" fill="#FFF8EC" stroke="#3B5BDB" stroke-width="5"/>${Array.from({ length: 12 }, (_, i) => dot(32 + Math.sin((i * Math.PI) / 6) * 20, 32 - Math.cos((i * Math.PI) / 6) * 20, 3, '#E5484D')).join('')}<path d="M32 32V18M32 32l9 6" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>`),
};
