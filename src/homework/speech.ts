/**
 * Reads questions aloud with the tablet's own voice (no recordings, nothing
 * sent anywhere). Prefers a British English voice. Quiet when the grown-ups
 * turned the sound off.
 */
import { isMuted } from '../core/audio';

let voice: SpeechSynthesisVoice | null = null;
let french: SpeechSynthesisVoice | null = null;

function chooseVoice(): void {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  // Only voices on the tablet itself, so nothing is sent anywhere
  const local = all.filter((v) => v.localService !== false);
  voice = local.find((v) => v.lang === 'en-GB') ?? local.find((v) => v.lang.startsWith('en-GB')) ?? local.find((v) => v.lang.startsWith('en')) ?? null;
  french = local.find((v) => v.lang === 'fr-FR') ?? local.find((v) => v.lang.startsWith('fr')) ?? null;
}

/** Is there a French voice on this tablet? */
export const hasFrench = () => { if (!french) chooseVoice(); return !!french; };

if (typeof speechSynthesis !== 'undefined') {
  chooseVoice();
  speechSynthesis.addEventListener?.('voiceschanged', chooseVoice);
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

/** Says something, cutting off anything still being said. Resolves when it has finished (or soon after, if the voice never says). */
export function speak(text: string, opts: { rate?: number; lang?: 'en' | 'fr'; queue?: boolean } = {}): Promise<void> {
  if (!canSpeak() || isMuted() || !text) return Promise.resolve();
  return new Promise((done) => {
    try {
      if (!opts.queue) speechSynthesis.cancel();
      const fr = opts.lang === 'fr';
      const u = new SpeechSynthesisUtterance(fr ? text : text.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' take away '));
      u.lang = fr ? 'fr-FR' : 'en-GB';
      const v = fr ? french : voice;
      if (v) u.voice = v;
      u.rate = opts.rate ?? (fr ? 0.82 : 0.92);
      u.pitch = 1.05;
      const guard = setTimeout(done, 600 + text.length * 90);
      u.onend = u.onerror = () => { clearTimeout(guard); done(); };
      speechSynthesis.speak(u);
    } catch { done(); /* some browsers throw before the first tap */ }
  });
}

export function hush(): void {
  if (canSpeak()) try { speechSynthesis.cancel(); } catch { /* ignore */ }
}
