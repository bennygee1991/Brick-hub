/**
 * Number Rocket's own characters and things, drawn as SVG: Captain Nova (a
 * young space explorer), Beep (a little robot helper), the planets, and the
 * rocket that gets one part back for every planet mended.
 */
import type { Planet } from './planets';

const INK = '#2F3B52';

export const NOVA = `<svg class="nr-nova" viewBox="0 0 120 150" role="img" aria-label="Captain Nova" xmlns="http://www.w3.org/2000/svg">
  <path d="M30 150v-34c0-18 14-30 30-30s30 12 30 30v34z" fill="#F5841F" stroke="${INK}" stroke-width="4"/>
  <path d="M44 96h32v22H44z" fill="#FFFFFF" stroke="${INK}" stroke-width="3" rx="4"/>
  <path d="M60 100l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#F5C211"/>
  <path d="M30 118l-14 18M90 118l14 18" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
  <path d="M30 118l-14 18M90 118l14 18" stroke="#F5841F" stroke-width="6" stroke-linecap="round"/>
  <circle cx="60" cy="50" r="44" fill="#E9F6FF" stroke="${INK}" stroke-width="4"/>
  <circle cx="60" cy="54" r="30" fill="#B87A4B"/>
  <path d="M30 50c2-20 18-30 32-28 14 2 26 12 28 26-10-8-22-10-34-6-10 4-18 6-26 8z" fill="#3A2416"/>
  <circle cx="49" cy="56" r="4.5" fill="${INK}"/><circle cx="71" cy="56" r="4.5" fill="${INK}"/>
  <circle cx="50.5" cy="54.5" r="1.5" fill="#fff"/><circle cx="72.5" cy="54.5" r="1.5" fill="#fff"/>
  <path d="M50 68c6 6 14 6 20 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
  <circle cx="42" cy="64" r="4" fill="#E58A8A" opacity=".55"/><circle cx="78" cy="64" r="4" fill="#E58A8A" opacity=".55"/>
  <path d="M30 26c8-10 18-14 30-14" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>
</svg>`;

export const BEEP = `<svg class="nr-beep" viewBox="0 0 100 110" role="img" aria-label="Beep the robot" xmlns="http://www.w3.org/2000/svg">
  <path d="M50 4v14" stroke="${INK}" stroke-width="4"/><circle class="nr-beep-light" cx="50" cy="6" r="6" fill="#F5C211" stroke="${INK}" stroke-width="3"/>
  <rect x="14" y="18" width="72" height="56" rx="22" fill="#F2F5FA" stroke="${INK}" stroke-width="4"/>
  <rect x="24" y="28" width="52" height="34" rx="14" fill="#1E3A5F"/>
  <circle cx="40" cy="44" r="6" fill="#7CE3FF"/><circle cx="60" cy="44" r="6" fill="#7CE3FF"/>
  <path d="M42 54c5 4 11 4 16 0" fill="none" stroke="#7CE3FF" stroke-width="3" stroke-linecap="round"/>
  <rect x="26" y="74" width="48" height="22" rx="8" fill="#3BA7E8" stroke="${INK}" stroke-width="4"/>
  <circle cx="30" cy="100" r="8" fill="${INK}"/><circle cx="70" cy="100" r="8" fill="${INK}"/>
  <path d="M14 46H4M86 46h10" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>
</svg>`;

/** A planet picture. Locked planets are grey with a padlock. */
export function planetSvg(p: Planet, locked = false): string {
  const [base, mark, glow] = locked ? ['#7A8599', '#5D667A', '#AAB3C2'] : p.look;
  const id = `g-${p.id}${locked ? '-l' : ''}`;
  let body = `<defs><radialGradient id="${id}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="${glow}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${mark}"/></radialGradient></defs>`;
  if (p.rings) body += `<ellipse cx="60" cy="62" rx="58" ry="14" fill="none" stroke="${locked ? '#9AA3B2' : glow}" stroke-width="7" transform="rotate(-14 60 62)"/>`;
  body += `<circle cx="60" cy="60" r="44" fill="url(#${id})" stroke="${INK}" stroke-width="4"/>`;
  // Each planet has its own markings
  const m = locked ? '#5D667A' : mark;
  switch (p.id) {
    case 'number': body += `<circle cx="44" cy="48" r="8" fill="${m}" opacity=".55"/><circle cx="72" cy="70" r="11" fill="${m}" opacity=".5"/><circle cx="66" cy="38" r="5" fill="${m}" opacity=".5"/>`; break;
    case 'add': body += `<path d="M38 60h44M60 38v44" stroke="${m}" stroke-width="9" stroke-linecap="round" opacity=".55"/>`; break;
    case 'sub': body += `<path d="M22 50c14-8 30 8 44 0s22-6 32 2M22 70c14-8 30 8 44 0s22-6 32 2" fill="none" stroke="${m}" stroke-width="7" stroke-linecap="round" opacity=".55"/>`; break;
    case 'pattern': body += `<circle cx="42" cy="50" r="6" fill="${m}" opacity=".6"/><rect x="54" y="44" width="12" height="12" fill="${m}" opacity=".6"/><circle cx="78" cy="50" r="6" fill="${m}" opacity=".6"/><rect x="36" y="66" width="12" height="12" fill="${m}" opacity=".6"/><circle cx="60" cy="72" r="6" fill="${m}" opacity=".6"/><rect x="72" y="66" width="12" height="12" fill="${m}" opacity=".6"/>`; break;
    case 'fraction': body += `<path d="M60 16v88M16 60h88M29 29l62 62" stroke="${m}" stroke-width="5" opacity=".5"/>`; break;
    default: body += `<path d="M30 48h60M30 60h60M30 72h60" stroke="${m}" stroke-width="5" stroke-dasharray="4 8" opacity=".6"/>`;
  }
  if (p.rings) body += `<path d="M6 76c30 4 80-8 108-30" fill="none" stroke="${locked ? '#9AA3B2' : glow}" stroke-width="7" stroke-linecap="round" transform="rotate(0 60 62)"/>`;
  if (locked) body += `<g transform="translate(60 64)"><rect x="-16" y="-6" width="32" height="26" rx="6" fill="#F5C211" stroke="${INK}" stroke-width="4"/><path d="M-9 -6v-8a9 9 0 0 1 18 0v8" fill="none" stroke="${INK}" stroke-width="5"/></g>`;
  return `<svg class="nr-planet-art" viewBox="0 0 120 120" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
}

export const PART_ORDER = ['nose', 'window', 'fins', 'boosters', 'engine', 'flag'];

/** The crew's rocket. Parts not mended yet are dashed outlines. `glow` makes a part shine (just mended). */
export function rocketSvg(parts: Set<string>, glow?: string): string {
  const has = (p: string) => parts.has(p);
  const st = (p: string, fill: string) => has(p) ? `fill="${fill}" stroke="${INK}" stroke-width="4"${glow === p ? ' class="nr-glow"' : ''}` : `fill="rgba(255,255,255,.08)" stroke="#9FB3D1" stroke-width="3" stroke-dasharray="7 6"`;
  return `<svg class="nr-rocket" viewBox="0 0 160 230" role="img" aria-label="The rocket: ${parts.size} of 6 parts mended" xmlns="http://www.w3.org/2000/svg">
    <path d="M40 120l-26 40v26l30-18z" ${st('boosters', '#3BA7E8')}/><path d="M120 120l26 40v26l-30-18z" ${st('boosters', '#3BA7E8')}/>
    <path d="M52 150l-22 40h24zM108 150l22 40h-24z" ${st('fins', '#E5484D')}/>
    <path d="M50 70c0-20 10-34 30-44 20 10 30 24 30 44v110H50z" fill="#F2F5FA" stroke="${INK}" stroke-width="4"/>
    <path d="M58 180h44l-6 18H64z" ${st('engine', '#64748B')}/>
    ${has('engine') ? '<path class="nr-flame" d="M66 198c2 16 8 24 14 30 6-6 12-14 14-30z" fill="#F5A524"/><path class="nr-flame" d="M72 198c1 10 4 15 8 20 4-5 7-10 8-20z" fill="#FFE066"/>' : ''}
    <circle cx="80" cy="96" r="16" ${st('window', '#7CE3FF')}/>
    <path d="M80 6c-14 8-24 20-30 40h60C104 26 94 14 80 6z" ${st('nose', '#E5484D')}/>
    <path d="M80 6V-20" stroke="${has('flag') ? INK : '#9FB3D1'}" stroke-width="3" ${has('flag') ? '' : 'stroke-dasharray="5 4"'} transform="translate(0 0)"/>
    <path d="M81 -20h30l-8 9 8 9H81z" ${st('flag', '#7BC74D')} transform="translate(0 0)"/>
    <path d="M50 140h60" stroke="${INK}" stroke-width="3" opacity=".3"/>
  </svg>`.replace('viewBox="0 0 160 230"', 'viewBox="0 -24 160 256"');
}

export const MISSION_ICONS = {
  watch: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M4 32c8-14 18-20 28-20s20 6 28 20c-8 14-18 20-28 20S12 46 4 32z" fill="#fff" stroke="${INK}" stroke-width="4"/><circle cx="32" cy="32" r="11" fill="#3BA7E8" stroke="${INK}" stroke-width="4"/><circle cx="32" cy="32" r="4" fill="${INK}"/></svg>`,
  together: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="22" cy="20" r="9" fill="#F5841F" stroke="${INK}" stroke-width="4"/><circle cx="44" cy="22" r="8" fill="#3BA7E8" stroke="${INK}" stroke-width="4"/><path d="M8 56c0-12 6-20 14-20s14 8 14 20zM30 56c0-10 6-18 14-18s14 8 14 18z" fill="#fff" stroke="${INK}" stroke-width="4"/></svg>`,
  own: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4l8 17 18 2-13 13 4 19-17-9-17 9 4-19L6 23l18-2z" fill="#F5C211" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/></svg>`,
  extra: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 4c10 8 14 20 12 34H20C18 24 22 12 32 4z" fill="#F2F5FA" stroke="${INK}" stroke-width="4"/><path d="M25 40c0 8 3 14 7 18 4-4 7-10 7-18z" fill="#F5A524"/><path d="M50 8v16M42 16h16" stroke="#7BC74D" stroke-width="6" stroke-linecap="round"/></svg>`,
  fly: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="#1E3A5F" stroke="${INK}" stroke-width="4"/><circle cx="20" cy="22" r="3" fill="#fff"/><circle cx="44" cy="18" r="2" fill="#fff"/><circle cx="46" cy="44" r="3" fill="#fff"/><path d="M22 44l18-18M40 26l-8 0M40 26v8" stroke="#F5C211" stroke-width="5" stroke-linecap="round"/></svg>`,
  map: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill="#FFF3D6" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M22 8v42M42 14v42" stroke="${INK}" stroke-width="3"/><circle cx="32" cy="30" r="5" fill="#E5484D"/></svg>`,
};
