/**
 * Reads questions aloud with the tablet's own voice (no recordings, nothing
 * sent anywhere). Prefers a British English voice. Quiet when the grown-ups
 * turned the sound off.
 */
import { isMuted } from '../core/audio';

let voice: SpeechSynthesisVoice | null = null;

function chooseVoice(): void {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  const local = all.filter((v) => v.localService !== false);
  voice = local.find((v) => v.lang === 'en-GB') ?? local.find((v) => v.lang.startsWith('en-GB')) ?? local.find((v) => v.lang.startsWith('en')) ?? null;
}

if (typeof speechSynthesis !== 'undefined') {
  chooseVoice();
  speechSynthesis.addEventListener?.('voiceschanged', chooseVoice);
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

/** Says something, cutting off anything still being said. */
export function speak(text: string, opts: { rate?: number } = {}): void {
  if (!canSpeak() || isMuted() || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' take away '));
    u.lang = 'en-GB';
    if (voice) u.voice = voice;
    u.rate = opts.rate ?? 0.92;
    u.pitch = 1.05;
    speechSynthesis.speak(u);
  } catch { /* some browsers throw before the first tap */ }
}

export function hush(): void {
  if (canSpeak()) try { speechSynthesis.cancel(); } catch { /* ignore */ }
}
