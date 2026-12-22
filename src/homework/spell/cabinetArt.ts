/** Drawings for the cabinet. The Blender ones go over them when they load. */
import { machinePic } from './art';
import { layered } from './sprites';
const st = (w = 3) => `stroke="#23324A" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const COL = ['#E5484D', '#3BA7E8', '#FFD84D', '#7BC74D', '#F2729B', '#2EC4B6', '#F5A524'];
const books = (x0: number, y: number, n: number, s: number) => Array.from({ length: n }, (_, i) => { const hh = 20 + ((i * 7 + s * 5) % 9), w = 7 + ((i * 3 + s) % 3); return `<rect x="${x0 + i * 10}" y="${y - hh}" width="${w}" height="${hh}" rx="1.5" fill="${COL[(i + s) % 7]}"/>`; }).join('');
const block = (x: number, y: number, c: string, l: string) => `<rect x="${x}" y="${y}" width="17" height="17" rx="3" fill="${c}" stroke="#A86B3C" stroke-width="1.5"/><text x="${x + 8.5}" y="${y + 13}" text-anchor="middle" font-family="Georgia,serif" font-size="13" font-weight="700" fill="#FFF8EC">${l}</text>`;

/** The wall with its shelves and round window, the worktop, and the striped cloth. */
export const CABINET = `<svg viewBox="0 0 400 188" preserveAspectRatio="xMidYMid slice" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">`
  + layered('ww_cabinet', 'cabinet_back', 0, 188, 0.25, `<rect width="400" height="188" fill="#FFF4DC"/><path d="${Array.from({ length: 20 }, (_, i) => `M${i * 21} 0v84`).join('')}" style="stroke:var(--ww-wall)" stroke-width="2"/>`
  + books(116, 40, 6, 1) + block(178, 23, '#3BA7E8', 'c') + block(197, 23, '#E5484D', 'a') + block(216, 23, '#3BA7E8', 't') + books(240, 40, 4, 4) + `<rect x="108" y="40" width="180" height="6" rx="2" fill="#D9A066"/><path d="M120 46v7M276 46v7" stroke="#A86B3C" stroke-width="4"/>`
  + `<rect y="78" width="400" height="8" fill="#A86B3C"/><rect y="78" width="400" height="4" fill="#D9A066"/><rect y="86" width="400" height="64" style="fill:var(--ww-wall)"/>`
  + `<rect y="148" width="400" height="40" fill="#D9A066"/><rect y="148" width="400" height="5" fill="#A86B3C"/>`
  + Array.from({ length: 20 }, (_, i) => `<path d="M${i * 20} 153h20v8a10 7 0 0 1-20 0z" fill="${i % 2 ? '#FFF8EC' : '#F2729B'}"/>`).join('')) + '</svg>';

export const CUPBOARD = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="5" width="48" height="52" rx="4" fill="#D9A066" ${st()}/><rect x="13" y="10" width="38" height="12" fill="#FFF8EC"/><rect x="13" y="25" width="38" height="12" fill="#FFF8EC"/><path d="M13 40h18v13H13zM33 40h18v13H33z" fill="#A86B3C" ${st(2)}/><circle cx="20" cy="17" r="4.5" fill="#3BA7E8"/><circle cx="32" cy="17" r="4.5" fill="#E5484D"/><circle cx="44" cy="17" r="4.5" fill="#7BC74D"/><circle cx="24" cy="32" r="4.5" fill="#F5A524"/><circle cx="38" cy="32" r="4.5" fill="#F2729B"/></svg>`;
export const RULEBOOK = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="6" width="42" height="52" rx="4" fill="#8B5CF6" ${st()}/><rect x="20" y="13" width="28" height="16" rx="3" fill="#FFF8EC" ${st(2)}/><path d="M25 19h18M25 24h12" stroke="#8B5CF6" stroke-width="2.5" stroke-linecap="round"/><path d="M8 16h9M8 32h9M8 48h9" stroke="#CBD5E1" stroke-width="5" stroke-linecap="round"/><path d="M34 36l3 6 6 1-4 4 1 6-6-3-6 3 1-6-4-4 6-1z" fill="#FFD84D" ${st(2)}/></svg>`;
/** Ebony-Rose's Letter Builder is a toy theatre: her spelling lists. */
export const THEATRE = machinePic('theatre', `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M12 40L60 10l48 30z" fill="#E5484D" ${st()}/><circle cx="60" cy="28" r="6" fill="#FFD84D" ${st(2)}/><rect x="14" y="40" width="92" height="66" rx="4" fill="#D9A066" ${st()}/><rect x="26" y="48" width="68" height="46" fill="#FFF8EC" ${st(2.5)}/><path d="M26 48c12 0 18 4 18 10S36 78 30 94h-4zM94 48c-12 0-18 4-18 10s8 20 14 36h4z" fill="#F2729B" ${st(2.5)}/><text x="60" y="82" text-anchor="middle" font-family="Georgia,serif" font-size="24" font-weight="700" fill="#23324A">abc</text></svg>`);
