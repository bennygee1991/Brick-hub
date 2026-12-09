/**
 * The pictures for jobs: passengers in ten frames (a coach has 2 rows of 5
 * seats), loads in five frames (an open wagon holds 5), the Copper coin, the
 * Copper tin, and the village goal bars. Pictures first, so Ezra can read
 * a job card without reading words.
 */
import { frames } from '../core/economy';

/** Little animal passengers, drawn here (round heads, no outlines needed). */
const RIDER: Record<string, (x: number, y: number, r: number) => string> = {
  rabbit: (x, y, r) => `<ellipse cx="${x - r * 0.35}" cy="${y - r * 1.05}" rx="${r * 0.22}" ry="${r * 0.6}" fill="#E9E3DA"/><ellipse cx="${x + r * 0.35}" cy="${y - r * 1.05}" rx="${r * 0.22}" ry="${r * 0.6}" fill="#E9E3DA"/><circle cx="${x}" cy="${y}" r="${r}" fill="#E9E3DA"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.13}" fill="#2B2B33"/><circle cx="${x + r * 0.35}" cy="${y - r * 0.1}" r="${r * 0.13}" fill="#2B2B33"/><circle cx="${x}" cy="${y + r * 0.3}" r="${r * 0.14}" fill="#E38FA0"/>`,
  hedgehog: (x, y, r) => `<path d="M${x - r * 1.1} ${y + r * 0.5} L${x - r * 0.9} ${y - r * 0.8} L${x - r * 0.4} ${y - r * 0.5} L${x} ${y - r * 1.15} L${x + r * 0.4} ${y - r * 0.5} L${x + r * 0.9} ${y - r * 0.8} L${x + r * 1.1} ${y + r * 0.5}Z" fill="#7A5233"/><circle cx="${x}" cy="${y + r * 0.15}" r="${r * 0.78}" fill="#E8C9A0"/><circle cx="${x - r * 0.3}" cy="${y}" r="${r * 0.12}" fill="#2B2B33"/><circle cx="${x + r * 0.3}" cy="${y}" r="${r * 0.12}" fill="#2B2B33"/><circle cx="${x}" cy="${y + r * 0.45}" r="${r * 0.15}" fill="#2B2B33"/>`,
  mouse: (x, y, r) => `<circle cx="${x - r * 0.75}" cy="${y - r * 0.7}" r="${r * 0.45}" fill="#B9B4C2"/><circle cx="${x + r * 0.75}" cy="${y - r * 0.7}" r="${r * 0.45}" fill="#B9B4C2"/><circle cx="${x}" cy="${y}" r="${r * 0.9}" fill="#B9B4C2"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="#2B2B33"/><circle cx="${x + r * 0.3}" cy="${y - r * 0.1}" r="${r * 0.12}" fill="#2B2B33"/><circle cx="${x}" cy="${y + r * 0.35}" r="${r * 0.14}" fill="#E38FA0"/>`,
  duck: (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r * 0.9}" fill="#F7D046"/><path d="M${x + r * 0.5} ${y + r * 0.1} l${r * 0.6} ${r * 0.1} l-${r * 0.6} ${r * 0.3}z" fill="#F08A24"/><circle cx="${x + r * 0.1}" cy="${y - r * 0.2}" r="${r * 0.13}" fill="#2B2B33"/>`,
};

const LOAD: Record<string, string> = { bricks: '#B5523B', flour: '#F4EAD2', stone: '#9AA3AD', crates: '#C89A5A', apples: '#D9483B' };

/** One load (crate, sack, brick stack, stone) in a frame cell. */
function loadPic(kind: string, x: number, y: number, s: number) {
  const c = LOAD[kind] ?? LOAD.crates;
  if (kind === 'flour') return `<rect x="${x - s * 0.4}" y="${y - s * 0.35}" width="${s * 0.8}" height="${s * 0.75}" rx="${s * 0.3}" fill="${c}" stroke="#C9B48A" stroke-width="${s * 0.08}"/><path d="M${x - s * 0.2} ${y - s * 0.35} h${s * 0.4}" stroke="#C9B48A" stroke-width="${s * 0.1}"/>`;
  if (kind === 'stone') return `<path d="M${x - s * 0.45} ${y + s * 0.35} L${x - s * 0.3} ${y - s * 0.3} L${x + s * 0.2} ${y - s * 0.4} L${x + s * 0.45} ${y + s * 0.1} L${x + s * 0.25} ${y + s * 0.38}Z" fill="${c}"/>`;
  if (kind === 'bricks') return `<rect x="${x - s * 0.42}" y="${y - s * 0.38}" width="${s * 0.84}" height="${s * 0.76}" rx="${s * 0.06}" fill="${c}"/><path d="M${x - s * 0.42} ${y} h${s * 0.84} M${x} ${y - s * 0.38} v${s * 0.38} M${x - s * 0.2} ${y} v${s * 0.38} M${x + s * 0.2} ${y} v${s * 0.38}" stroke="#F4E3C1" stroke-width="${s * 0.06}"/>`;
  return `<rect x="${x - s * 0.4}" y="${y - s * 0.4}" width="${s * 0.8}" height="${s * 0.8}" rx="${s * 0.08}" fill="${c}"/><path d="M${x - s * 0.4} ${y - s * 0.4} l${s * 0.8} ${s * 0.8} M${x + s * 0.4} ${y - s * 0.4} l-${s * 0.8} ${s * 0.8}" stroke="#8E6A3A" stroke-width="${s * 0.07}"/>`;
}

/**
 * Frames for a count: ten frames (2 rows of 5) for passengers, five frames
 * for loads. `filled` cells show a rider or a load; the rest are empty seats.
 */
export function framesSvg(count: number, size: 5 | 10, kind: string, opts: { cell?: number; filled?: number; seats?: number; rider?: string } = {}) {
  const cell = opts.cell ?? 22;
  const filled = opts.filled ?? count;
  const boxes = frames(Math.max(opts.seats ?? count, count), size);
  if (boxes.length === 0) boxes.push(size);
  const rows = size === 10 ? 2 : 1;
  const fw = cell * 5 + 4, fh = cell * rows + 4, gap = 8;
  const w = boxes.length * fw + (boxes.length - 1) * gap, h = fh;
  let out = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">`;
  let n = 0;
  boxes.forEach((_, b) => {
    const ox = b * (fw + gap);
    out += `<rect x="${ox + 1}" y="1" width="${fw - 2}" height="${fh - 2}" rx="5" fill="#fff" stroke="#2B2B33" stroke-width="2"/>`;
    for (let i = 0; i < size; i++) {
      const cx = ox + 2 + (i % 5) * cell + cell / 2, cy = 2 + Math.floor(i / 5) * cell + cell / 2;
      if (i % 5) out += `<path d="M${ox + 2 + (i % 5) * cell} 2 v${fh - 4}" stroke="#2B2B33" stroke-width="1" opacity=".35"/>`;
      if (n < filled) out += kind === 'people' ? (RIDER[opts.rider ?? 'rabbit'] ?? RIDER.rabbit)(cx, cy + cell * 0.08, cell * 0.28) : loadPic(kind, cx, cy, cell * 0.8);
      n++;
    }
    if (rows === 2) out += `<path d="M${ox + 2} ${fh / 2} h${fw - 4}" stroke="#2B2B33" stroke-width="1" opacity=".35"/>`;
  });
  return out + '</svg>';
}

export const COIN = (size = 40) => `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#D98A4E" stroke="#A85A2A" stroke-width="3"/><g fill="#A85A2A"><rect x="10" y="10" width="4" height="7" rx="1"/><rect x="9" y="16" width="15" height="8" rx="3"/><rect x="22" y="11" width="9" height="13" rx="1.5"/><rect x="8" y="24" width="24" height="2.5" rx="1"/><circle cx="13" cy="28" r="3"/><circle cx="20" cy="28" r="3"/><circle cx="27" cy="28" r="3"/></g><rect x="24.5" y="13.5" width="4" height="4" rx="1" fill="#F2C08F"/></svg>`;

export const TIN = `<svg viewBox="0 0 80 80" width="80" height="80" aria-hidden="true"><ellipse cx="40" cy="22" rx="28" ry="8" fill="#5B6B7A"/><path d="M12 22v40c0 5 12 9 28 9s28-4 28-9V22" fill="#7C8C9B"/><ellipse cx="40" cy="22" rx="24" ry="6" fill="#2B2B33"/><rect x="30" y="20" width="20" height="4" rx="2" fill="#D98A4E"/><path d="M12 40c0 5 12 9 28 9s28-4 28-9" stroke="#5B6B7A" stroke-width="3" fill="none"/></svg>`;

/** Pictures of what each village goal builds (for the goal bar). */
export const GOAL_PIC: Record<string, string> = {
  cottages: `<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><g fill="#FFF4E0"><rect x="2" y="22" width="18" height="22"/><rect x="23" y="18" width="18" height="26"/><rect x="44" y="22" width="18" height="22"/></g><g fill="#C9443A"><path d="M0 24l11-12 11 12z"/><path d="M21 20l11-13 11 13z"/><path d="M42 24l11-12 11 12z"/></g><g fill="#6B4A2B"><rect x="8" y="34" width="6" height="10"/><rect x="29" y="32" width="6" height="12"/><rect x="50" y="34" width="6" height="10"/></g></svg>`,
  bakery: `<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><rect x="8" y="26" width="48" height="18" rx="3" fill="#8B5E3C"/><path d="M4 18h56l-4 8H8z" fill="#F2C230"/><g fill="#D9A55B"><ellipse cx="20" cy="24" rx="7" ry="4"/><ellipse cx="34" cy="24" rx="7" ry="4"/><ellipse cx="47" cy="24" rx="6" ry="4"/></g></svg>`,
  bridge: `<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><path d="M0 40h64v8H0z" fill="#3B8EDB"/><path d="M2 22h60v10H50a18 14 0 0 0-36 0H2z" fill="#B8B2A6"/><path d="M2 18h60v5H2z" fill="#9C9588"/></svg>`,
  waiting_room: `<svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true"><rect x="10" y="20" width="44" height="24" fill="#E8F0FF"/><path d="M6 22l26-14 26 14z" fill="#8B5CC7"/><rect x="28" y="30" width="8" height="14" fill="#6B4A2B"/><rect x="15" y="27" width="9" height="7" fill="#BFE6FF"/><rect x="40" y="27" width="9" height="7" fill="#BFE6FF"/></svg>`,
};

/** A goal's progress: its picture and a bar. */
export function goalBar(id: string, got: number, need: number) {
  const el = document.createElement('div');
  el.className = 'cj-goal';
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${got} of ${need}`);
  el.innerHTML = `${GOAL_PIC[id] ?? ''}<div class="bar"><div class="fill" style="width:${Math.round((100 * got) / need)}%"></div></div><span class="n">${got}/${need}</span>`;
  return el;
}
