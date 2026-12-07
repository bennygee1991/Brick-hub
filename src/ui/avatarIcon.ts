/**
 * Flat drawn animal faces for buttons and lists (the 3D model is used on the
 * plinth). One shared face shape, changed per animal by ears and markings.
 */
import { animal } from '../core/animals';
import type { AnimalId } from '../core/types';

export function avatarIcon(id: AnimalId, colour?: string): string {
  const d = animal(id);
  const c = colour ?? d.colour;
  const a = d.accent;
  const dark = '#22232B';
  let back = '';
  let front = '';
  let face = `<circle cx="50" cy="54" r="34" fill="${c}"/>`;
  let muzzle = `<ellipse cx="50" cy="66" rx="17" ry="12" fill="${a}"/><ellipse cx="50" cy="60" rx="5" ry="3.6" fill="${dark}"/>`;
  let eyes = `<ellipse cx="38" cy="50" rx="4.6" ry="6" fill="${dark}"/><ellipse cx="62" cy="50" rx="4.6" ry="6" fill="${dark}"/><circle cx="39.6" cy="47.6" r="1.6" fill="#fff"/><circle cx="63.6" cy="47.6" r="1.6" fill="#fff"/>`;
  const cheeks = `<ellipse cx="28" cy="62" rx="5" ry="3" fill="#FF8FA8" opacity=".8"/><ellipse cx="72" cy="62" rx="5" ry="3" fill="#FF8FA8" opacity=".8"/>`;
  let extra = cheeks;

  switch (id) {
    case 'fox':
      back = `<path d="M22 40L24 8 44 26z" fill="${c}"/><path d="M78 40L76 8 56 26z" fill="${c}"/><path d="M27 32l1-16 10 10z" fill="${a}"/><path d="M73 32l-1-16-10 10z" fill="${a}"/>`;
      break;
    case 'panda':
      back = `<circle cx="22" cy="26" r="11" fill="${dark}"/><circle cx="78" cy="26" r="11" fill="${dark}"/>`;
      eyes = `<ellipse cx="37" cy="50" rx="9" ry="11" fill="${dark}" transform="rotate(25 37 50)"/><ellipse cx="63" cy="50" rx="9" ry="11" fill="${dark}" transform="rotate(-25 63 50)"/><circle cx="38" cy="49" r="3.4" fill="#fff"/><circle cx="62" cy="49" r="3.4" fill="#fff"/>`;
      muzzle = `<ellipse cx="50" cy="67" rx="14" ry="10" fill="#fff"/><ellipse cx="50" cy="62" rx="5" ry="3.6" fill="${dark}"/>`;
      break;
    case 'lion':
      back = `<circle cx="50" cy="54" r="45" fill="${a}"/>${Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return `<circle cx="${50 + Math.cos(t) * 40}" cy="${54 + Math.sin(t) * 40}" r="10" fill="${a}"/>`; }).join('')}<circle cx="24" cy="28" r="8" fill="${c}"/><circle cx="76" cy="28" r="8" fill="${c}"/>`;
      muzzle = `<ellipse cx="50" cy="66" rx="16" ry="11" fill="#FFF4E6"/><ellipse cx="50" cy="60" rx="5" ry="3.6" fill="${dark}"/>`;
      break;
    case 'frog':
      back = `<circle cx="32" cy="26" r="14" fill="${c}"/><circle cx="68" cy="26" r="14" fill="${c}"/>`;
      face = `<ellipse cx="50" cy="58" rx="38" ry="30" fill="${c}"/>`;
      eyes = `<circle cx="32" cy="25" r="9" fill="#fff"/><circle cx="68" cy="25" r="9" fill="#fff"/><circle cx="33" cy="26" r="5" fill="${dark}"/><circle cx="67" cy="26" r="5" fill="${dark}"/>`;
      muzzle = `<path d="M30 64q20 14 40 0" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'tiger':
      back = `<circle cx="24" cy="28" r="11" fill="${c}"/><circle cx="76" cy="28" r="11" fill="${c}"/><circle cx="24" cy="28" r="6" fill="${a}"/><circle cx="76" cy="28" r="6" fill="${a}"/>`;
      front = `<path d="M50 20v12M40 22l3 10M60 22l-3 10M17 50h10M17 58h9M83 50H73M83 58h-9" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`;
      break;
    case 'rabbit':
      back = `<rect x="27" y="-2" width="16" height="40" rx="8" fill="${c}"/><rect x="57" y="-2" width="16" height="40" rx="8" fill="${c}"/><rect x="31" y="4" width="8" height="28" rx="4" fill="${a}"/><rect x="61" y="4" width="8" height="28" rx="4" fill="${a}"/>`;
      muzzle = `<ellipse cx="50" cy="66" rx="13" ry="9" fill="#fff"/><ellipse cx="50" cy="61" rx="4.6" ry="3.4" fill="${a}"/>`;
      break;
    case 'koala':
      back = `<circle cx="18" cy="34" r="16" fill="${c}"/><circle cx="82" cy="34" r="16" fill="${c}"/><circle cx="18" cy="34" r="9" fill="${a}"/><circle cx="82" cy="34" r="9" fill="${a}"/>`;
      muzzle = `<ellipse cx="50" cy="62" rx="9" ry="12" fill="${dark}"/>`;
      break;
    case 'unicorn':
      back = `<path d="M44 26L50 -2 56 26z" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/><path d="M26 32l2-14 10 8z" fill="${c}"/><path d="M74 32l-2-14-10 8z" fill="${c}"/><path d="M58 22c18-6 28 10 22 32-4-10-12-18-22-22z" fill="${a}"/>`;
      muzzle = `<ellipse cx="50" cy="68" rx="16" ry="11" fill="#FFE3EC"/><circle cx="45" cy="67" r="2" fill="${dark}"/><circle cx="55" cy="67" r="2" fill="${dark}"/>`;
      break;
    case 'octopus':
      face = `<ellipse cx="50" cy="46" rx="34" ry="32" fill="${c}"/>${[18, 33, 50, 67, 82].map((x) => `<ellipse cx="${x}" cy="80" rx="7" ry="13" fill="${c}"/>`).join('')}`;
      muzzle = `<path d="M42 62q8 7 16 0" fill="none" stroke="${dark}" stroke-width="4" stroke-linecap="round"/>`;
      front = `<circle cx="30" cy="30" r="3" fill="${a}"/><circle cx="68" cy="26" r="4" fill="${a}"/><circle cx="76" cy="40" r="2.5" fill="${a}"/>`;
      break;
    case 'dragon':
      back = `<path d="M30 28l4-20 10 18z" fill="${a}"/><path d="M70 28l-4-20-10 18z" fill="${a}"/><path d="M14 46l-10-6 4 14zM86 46l10-6-4 14z" fill="${c}"/>`;
      muzzle = `<ellipse cx="50" cy="68" rx="19" ry="12" fill="${a}"/><circle cx="44" cy="65" r="2.2" fill="${dark}"/><circle cx="56" cy="65" r="2.2" fill="${dark}"/>`;
      break;
    case 'robot':
      back = `<rect x="47" y="2" width="6" height="16" rx="3" fill="${dark}"/><circle cx="50" cy="6" r="7" fill="${a}"/><rect x="6" y="42" width="10" height="20" rx="5" fill="${dark}"/><rect x="84" y="42" width="10" height="20" rx="5" fill="${dark}"/>`;
      face = `<rect x="14" y="20" width="72" height="66" rx="24" fill="${c}"/>`;
      eyes = `<rect x="24" y="32" width="52" height="38" rx="15" fill="#17324D"/><ellipse cx="39" cy="48" rx="5.5" ry="7" fill="#7DF9FF"/><ellipse cx="61" cy="48" rx="5.5" ry="7" fill="#7DF9FF"/>`;
      muzzle = `<path d="M42 60q8 6 16 0" fill="none" stroke="#7DF9FF" stroke-width="3.6" stroke-linecap="round"/>`;
      extra = '';
      break;
    case 'penguin':
      face = `<circle cx="50" cy="54" r="34" fill="${c}"/><path d="M50 34c-14-8-28 6-24 24 2 14 12 22 24 22s22-8 24-22c4-18-10-32-24-24z" fill="#fff"/>`;
      muzzle = `<path d="M42 60h16l-8 9z" fill="#F5A524" stroke="#E08A12" stroke-width="2" stroke-linejoin="round"/>`;
      break;
  }
  return `<svg viewBox="0 -4 100 104" class="avatar-icon" aria-label="${d.name}" role="img" xmlns="http://www.w3.org/2000/svg">${back}${face}${front}${eyes}${muzzle}${extra}<ellipse cx="36" cy="30" rx="10" ry="5" fill="#fff" opacity=".28"/></svg>`;
}
