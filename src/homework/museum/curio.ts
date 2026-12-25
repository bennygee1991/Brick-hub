/**
 * Curio, the museum guide: a small, round owl with a guide's cap and a
 * magnifying glass. Original drawing, moved by the styles: he blinks, bobs
 * while he is talking (`.curio-talks` on the museum), waves at a right answer
 * (`.curio-waves`), and peers through his glass on Investigate (`.curio-peers`).
 */
import { tune } from '../../core/audio';
import { canSpeak, usingHomeVoice } from '../../core/speak';
const INK = '#23324A';
export const CURIO = `<svg class="mu-curio" viewBox="0 0 110 120" role="img" aria-label="Curio the museum guide" xmlns="http://www.w3.org/2000/svg">
<ellipse cx="55" cy="114" rx="30" ry="5" fill="rgba(0,0,0,.12)"/>
<path d="M44 110l-3 6M50 110v6M60 110v6M66 110l3 6" stroke="#F5A524" stroke-width="3" stroke-linecap="round"/>
<g class="cu-body">
<path d="M22 70C22 40 36 24 55 24S88 40 88 70C88 96 74 110 55 110S22 96 22 70z" fill="#2EC4B6" stroke="${INK}" stroke-width="3"/>
<path d="M34 80C34 66 44 60 55 60S76 66 76 80C76 96 66 104 55 104S34 96 34 80z" fill="#9EE6C9"/>
<path d="M42 84l5 4 5-4M58 84l5 4 5-4M50 94l5 4 5-4" fill="none" stroke="#2EC4B6" stroke-width="2.5" stroke-linecap="round"/>
<path class="cu-wing" d="M22 66C12 70 10 84 16 92C22 86 24 78 24 70z" fill="#1E9E92" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
<circle cx="42" cy="48" r="13" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="68" cy="48" r="13" fill="#fff" stroke="${INK}" stroke-width="3"/>
<circle cx="44" cy="49" r="6" fill="${INK}"/><circle cx="66" cy="49" r="6" fill="${INK}"/><circle cx="46" cy="47" r="2" fill="#fff"/><circle cx="68" cy="47" r="2" fill="#fff"/>
<g class="cu-lids" fill="#1E9E92"><circle cx="42" cy="48" r="11.5"/><circle cx="68" cy="48" r="11.5"/></g>
<path class="cu-beak" d="M51 58l4 7 4-7z" fill="#F5A524" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>
<path d="M34 28C40 16 70 16 76 28z" fill="#2F3B52" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M30 29h50" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="55" cy="21" r="3.5" fill="#FFD84D" stroke="${INK}" stroke-width="1.5"/>
<g class="cu-glass"><path d="M86 70C96 68 100 76 98 84" fill="none" stroke="#1E9E92" stroke-width="8" stroke-linecap="round"/>
<path d="M94 82l-4-8" stroke="#A86B3C" stroke-width="4" stroke-linecap="round"/><circle cx="96" cy="92" r="9" fill="#BFE6FF" stroke="${INK}" stroke-width="3"/></g>
<g class="cu-peer"><path d="M84 66l11 14" stroke="#A86B3C" stroke-width="6" stroke-linecap="round"/><circle cx="70" cy="48" r="21" fill="#fff" stroke="#FFD84D" stroke-width="5"/><circle cx="70" cy="48" r="23.5" fill="none" stroke="${INK}" stroke-width="2"/><circle cx="69" cy="50" r="12" fill="${INK}"/><circle cx="73" cy="45" r="4" fill="#fff"/></g>
</g></svg>`;

/** Where nothing can speak at all, Curio babbles a little, so it is clear that he is saying something. */
export function babble(text: string): void {
  if (canSpeak() || usingHomeVoice()) return;
  const n = Math.min(6, Math.max(2, Math.round(text.length / 9)));
  tune(Array.from({ length: n }, (_, k) => 9 + ((text.charCodeAt(k * 3) || 7) % 8)), { step: 0.09, type: 'triangle', volume: 0.09 });
}
