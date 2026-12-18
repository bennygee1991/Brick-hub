/**
 * Reads questions aloud. Quiet when the grown-ups turned the sound off.
 *
 * - **Home voice (Emma):** when the family's home server has its reading voice,
 *   English lines are spoken by it, so every tablet sounds the same. The line
 *   goes only to the home server, which keeps the sound for next time.
 * - **The tablet's own voice:** used for French, while the home voice is
 *   unknown or away, and whenever a line from it doesn't arrive in time.
 *   Prefers a British English voice and never one that sends words online.
 */
import { audioContext, isMuted } from '../core/audio';

let voice: SpeechSynthesisVoice | null = null;
let french: SpeechSynthesisVoice | null = null;

const PREF_KEY = 'learnplay_voice';
/** The grown-ups' choice of voice on this tablet (voices differ from tablet to tablet, so it is kept here, not shared). */
interface VoicePref { name?: string; rate?: number; /** Use the home server's voice when it's there (default yes). */ home?: boolean }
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

// ---------------------------------------------------------------- the home voice

/** The app's top folder, where the home server answers (same rule as the sync's). */
function root(): string {
  const u = new URL(location.href);
  u.search = ''; u.hash = '';
  const m = u.pathname.match(/^(.*\/)(homework|bricktown|bible)\/(index\.html)?$/);
  u.pathname = m ? m[1] : u.pathname.replace(/[^/]*$/, '');
  return u.toString();
}

/** null: not asked yet. */
let homeReady: boolean | null = null;
let homeAsked = 0;
let misses = 0;
/** The last few lines, ready to play again at once. */
const heard = new Map<string, AudioBuffer>();
let playing: AudioBufferSourceNode | null = null;
let playingDone: (() => void) | null = null;
/** Each new line bumps this, so a slow line that arrives late isn't played over a newer one. */
let turn = 0;
let queueTail: Promise<void> = Promise.resolve();

/** Asks the home server whether its voice is there (again after a while, if it wasn't). */
export function checkHomeVoice(force = false): Promise<boolean> {
  if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return Promise.resolve(false);
  if (!force && (homeReady === true || Date.now() - homeAsked < 60_000)) return Promise.resolve(!!homeReady);
  homeAsked = Date.now();
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 2500);
  return fetch(new URL('api/voice/status', root()), { signal: ctl.signal, cache: 'no-store' })
    .then((r) => r.ok ? r.json() : { ready: false }).then((j: { ready?: boolean }) => { homeReady = !!j.ready; if (homeReady) misses = 0; return homeReady; })
    .catch(() => { homeReady = false; return false; })
    .finally(() => clearTimeout(t));
}

/** Is the home voice in use (there, and not turned off on this tablet)? */
export const usingHomeVoice = () => homeReady === true && pref().home !== false && !!audioContext();
export const homeVoiceThere = () => homeReady === true;

const speedFor = (rate: number) => Math.round(Math.min(1.3, Math.max(0.6, rate)) * 20) / 20;
const tidy = (text: string) => text.replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' take away ').replace(/\s+/g, ' ').trim();

/** Fetches (or remembers) one line from the home voice. */
async function homeLine(text: string, rate: number, wait: number): Promise<AudioBuffer | null> {
  const speed = speedFor(rate);
  const key = `${speed}|${text}`;
  const have = heard.get(key);
  if (have) { heard.delete(key); heard.set(key, have); return have; }
  const ac = audioContext();
  if (!ac) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), wait);
  try {
    const u = new URL('api/voice', root());
    u.searchParams.set('text', text);
    u.searchParams.set('speed', speed.toFixed(2));
    const r = await fetch(u, { signal: ctl.signal });
    if (!r.ok) { if (r.status === 503) { homeReady = false; homeAsked = Date.now(); } return null; }
    const buf = await ac.decodeAudioData(await r.arrayBuffer());
    heard.set(key, buf);
    if (heard.size > 40) heard.delete(heard.keys().next().value!);
    misses = 0;
    return buf;
  } catch {
    // Too slow or not there: after a few misses in a row, rest the home voice for a minute
    if (++misses >= 3) { homeReady = false; homeAsked = Date.now(); }
    return null;
  } finally { clearTimeout(t); }
}

/** Gets a line ready ahead of time (for example the next question), so it plays at once. */
export function prepare(text: string): void {
  if (!usingHomeVoice() || !text || text.length > 300) return;
  void homeLine(tidy(text), voiceRate(), 8000);
}

function stopHome(): void {
  if (playing) { try { playing.onended = null; playing.stop(); } catch { /* already stopped */ } playing = null; }
  const d = playingDone; playingDone = null; d?.();
}

function playBuffer(buf: AudioBuffer): Promise<void> {
  const ac = audioContext()!;
  if (ac.state === 'suspended') void ac.resume();
  return new Promise((done) => {
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(ac.destination);
    const guard = setTimeout(() => finish(), buf.duration * 1000 + 1500);
    const finish = () => { clearTimeout(guard); if (playing === src) { playing = null; playingDone = null; } done(); };
    src.onended = finish;
    playing = src;
    playingDone = finish;
    src.start();
  });
}

// ---------------------------------------------------------------- the tablet's voice

function deviceSay(text: string, opts: { rate?: number; lang?: 'en' | 'fr'; queue?: boolean }): Promise<void> {
  if (!canSpeak()) return Promise.resolve();
  return new Promise((done) => {
    try {
      if (!opts.queue) speechSynthesis.cancel();
      const fr = opts.lang === 'fr';
      const u = new SpeechSynthesisUtterance(fr ? text : tidy(text));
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

/** Says something, cutting off anything still being said (unless queued). Resolves when it has finished (or soon after, if the voice never says). */
export function speak(text: string, opts: { rate?: number; lang?: 'en' | 'fr'; queue?: boolean } = {}): Promise<void> {
  if (isMuted() || !text) return Promise.resolve();
  if (homeReady === null) void checkHomeVoice();
  const home = opts.lang !== 'fr' && usingHomeVoice() && text.length <= 300;
  if (!home) {
    if (!opts.queue) stopHome();
    return deviceSay(text, opts);
  }
  const my = opts.queue ? turn : ++turn;
  if (!opts.queue) { stopHome(); if (canSpeak()) try { speechSynthesis.cancel(); } catch { /* ignore */ } }
  const line = tidy(text);
  const rate = opts.rate ?? voiceRate();
  // A line not made before takes the server a moment; after 4 s the tablet says it instead
  const ready = homeLine(line, rate, 4000);
  const go = async () => {
    const buf = await ready;
    if (my !== turn || isMuted()) return;
    if (!buf) return deviceSay(text, { ...opts, queue: true });
    return playBuffer(buf);
  };
  const p = opts.queue ? queueTail.then(go) : go();
  queueTail = p.catch(() => {});
  return p;
}

export function hush(): void {
  turn++;
  stopHome();
  if (canSpeak()) try { speechSynthesis.cancel(); } catch { /* ignore */ }
}

/** Plays the home voice saying a line, for the grown-ups' Try button. */
export async function tryHomeVoice(text: string): Promise<boolean> {
  if (!(await checkHomeVoice(true))) return false;
  hush();
  const buf = await homeLine(tidy(text), voiceRate(), 8000);
  if (!buf) return false;
  await playBuffer(buf);
  return true;
}

// Ask once at start, quietly
if (typeof window !== 'undefined') setTimeout(() => void checkHomeVoice(), 1500);
