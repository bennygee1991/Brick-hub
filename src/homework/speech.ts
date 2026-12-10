/**
 * Reads questions aloud with the tablet's own voice (no recordings, nothing
 * sent anywhere). Prefers a British English voice. Quiet when the grown-ups
 * turned the sound off.
 */
import { isMuted } from '../core/audio';

let voice: SpeechSynthesisVoice | null = null;
let french: SpeechSynthesisVoice | null = null;

const PREF_KEY = 'learnplay_voice';
/** The grown-ups' choice of voice on this tablet (voices differ from tablet to tablet, so it is kept here, not shared). */
interface VoicePref { name?: string; rate?: number }
function pref(): VoicePref { try { return JSON.parse(localStorage.getItem(PREF_KEY) ?? '{}') as VoicePref; } catch { return {}; } }

/** Higher-quality voices most tablets offer as a free download (named this way on iPad, Mac, Windows and Android). */
const BETTER = /premium|enhanced|natural|neural|siri|high quality/i;

/** English voices on this tablet itself (voices that send the words to the internet are left out). */
export function voiceChoices(): SpeechSynthesisVoice[] {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  const en = all.filter((v) => v.localService !== false && v.lang.toLowerCase().startsWith('en'));
  const rank = (v: SpeechSynthesisVoice) => (/en[-_]gb/i.test(v.lang) ? 0 : 2) + (BETTER.test(v.name) ? 0 : 1);
  return en.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

function chooseVoice(): void {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  // Only voices on the tablet itself, so nothing is sent anywhere
  const local = all.filter((v) => v.localService !== false);
  const want = pref().name;
  voice = (want ? local.find((v) => v.name === want) : undefined) ?? voiceChoices()[0] ?? null;
  french = local.find((v) => v.lang === 'fr-FR') ?? local.find((v) => v.lang.startsWith('fr')) ?? null;
}

/** The voice in use now, and the reading speed. */
export const currentVoice = () => { if (!voice) chooseVoice(); return voice; };
export const voiceRate = () => pref().rate ?? 0.92;
export function setVoicePref(p: VoicePref): void {
  try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...pref(), ...p })); } catch { /* private mode */ }
  chooseVoice();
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
      u.lang = fr ? 'fr-FR' : currentVoice()?.lang ?? 'en-GB';
      const v = fr ? french : currentVoice();
      if (v) u.voice = v;
      u.rate = opts.rate ?? (fr ? 0.82 : voiceRate());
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
