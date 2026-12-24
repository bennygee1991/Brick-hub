/** Saying things in French Town: French from the recorded clips, English in the Hub's own voice. */
import type { SpeakOpts } from '../../core/speak';
import { lineKey } from '../../core/frenchClips';
import { hasClip, speak } from '../speech';
import { MY_NAME } from './lines';

/** One line, or its sentences one by one if only those were recorded. A name is said by the tablet: it is never in a clip. */
export function parts(text: string): { text: string; name?: boolean }[] {
  const t = text.replace(/…/g, '').trim();
  if (!/[\p{L}\d]/u.test(t)) return [];
  if (hasClip(t)) return [{ text: t }];
  const out: { text: string; name?: boolean }[] = [];
  for (const s of t.split(/(?<=[.!?])\s+/)) {
    if (lineKey(s).startsWith(`${lineKey(MY_NAME)} `)) out.push({ text: MY_NAME }, { text: s.slice(MY_NAME.length).replace(/[.!?]/g, '').trim(), name: true });
    else if (s.trim()) out.push({ text: s });
  }
  return out;
}

export function fr(text: string, o: Pick<SpeakOpts, 'queue' | 'rate' | 'priority'> = {}): Promise<void> {
  let said = Promise.resolve();
  parts(text).forEach((p, k) => { said = speak(p.text, { ...(p.name ? {} : { lang: 'fr' as const }), ...o, ...(k ? { queue: true, priority: undefined } : {}) }); });
  return said;
}
export const en = (text: string): Promise<void> => speak(text);
/** The same, once the line before has been said. Moving on (hush) drops it, so it never talks over the next screen. */
export const thenFr = (text: string): Promise<void> => fr(text, { queue: true });
export const thenEn = (text: string): Promise<void> => speak(text, { queue: true });
