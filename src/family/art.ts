/** Small drawings shared by the launcher, Homework Hub and Brick Town. */

export const PADLOCK = `<svg viewBox="0 0 64 64" class="icon padlock" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M20 30v-8a12 12 0 0 1 24 0v8" fill="none" stroke="#2F3B52" stroke-width="7"/><rect x="12" y="28" width="40" height="30" rx="7" fill="#F5A524" stroke="#2F3B52" stroke-width="4"/><circle cx="32" cy="41" r="5" fill="#2F3B52"/><rect x="30" y="42" width="4" height="9" rx="2" fill="#2F3B52"/></svg>`;

export const TICKET_ICON = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M6 18h52v10a5 5 0 0 0 0 10v10H6V38a5 5 0 0 0 0-10z" fill="#FFD84D" stroke="#C98A12" stroke-width="4" stroke-linejoin="round"/><path d="M22 20v26" stroke="#C98A12" stroke-width="3" stroke-dasharray="4 4"/><path d="M30 28h20M30 36h14" stroke="#C98A12" stroke-width="4" stroke-linecap="round"/></svg>`;

/** Ring that fills as today's goal is done. */
export function progressRing(frac: number): string {
  const f = Math.max(0, Math.min(1, frac));
  const r = 26, len = 2 * Math.PI * r;
  return `<svg viewBox="0 0 64 64" class="icon ring" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><circle cx="32" cy="32" r="${r}" fill="#fff" stroke="#E2E8F0" stroke-width="9"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="#7BC74D" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(f * len).toFixed(1)} ${len.toFixed(1)}" transform="rotate(-90 32 32)"/>${TICKET_ICON.replace('class="icon"', 'x="18" y="18" width="28" height="28"')}</svg>`;
}
