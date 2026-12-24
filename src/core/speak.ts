/**
 * The one voice for the whole app. Quiet when the grown-ups turned the sound off.
 *
 * Only one line is ever said at a time. `speak(text, { priority })`:
 * - `now` (the usual) stops whatever is being said or waiting, and starts.
 * - `next` waits its turn.
 * - `chatter` is only said if nothing else is, and is dropped if not.
 *
 * `hush()` stops everything: call it when a game, a card or a screen closes.
 * `sayAgain()` repeats the last line that mattered (not chatter).
 *
 * - **Home voice (Emma):** when the family's home server has its reading voice,
 *   English lines are spoken by it, so every tablet sounds the same. The line
 *   goes only to the home server, which keeps the sound for next time.
 * - **Recorded French** (core/frenchClips.ts): every line French Town says.
 * - **The tablet's own voice:** used for any other French, while the home voice is
 *   unknown or away, and whenever a line from it doesn't arrive in time.
 *   Prefers a British English voice and never one that sends words online.
 */
import { audioContext, isMuted } from './audio';
import { button } from '../ui/dom';
import { appRoot, frenchClip } from './frenchClips';

let voice: SpeechSynthesisVoice | null = null;
let french: SpeechSynthesisVoice | null = null;

const PREF_KEY = 'learnplay_voice';
/** The grown-ups' choice of voice on this tablet (voices differ from tablet to tablet, so it is kept here, not shared). */
interface VoicePref { name?: string; rate?: number; /** Use the home server's voice when it's there (default yes). */ home?: boolean; /** A French voice of the tablet's own, instead of the recorded French. */ french?: string }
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

/** The tablet's own French voices. */
export function frenchVoices(): SpeechSynthesisVoice[] {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  const fr = all.filter((v) => /^fr/i.test(v.lang) && v.localService !== false);
  return fr.sort((a, b) => (/fr[-_]fr/i.test(b.lang) ? 1 : 0) - (/fr[-_]fr/i.test(a.lang) ? 1 : 0) || (BETTER.test(b.name) ? 1 : 0) - (BETTER.test(a.name) ? 1 : 0));
}
function chooseVoice(): void {
  const all = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : [];
  // Only voices on the tablet itself, so nothing is sent anywhere
  const local = all.filter((v) => v.localService !== false);
  const want = pref().name;
  voice = (want ? local.find((v) => v.name === want) : undefined) ?? voiceChoices()[0] ?? null;
  french = frenchVoices().find((v) => v.name === pref().french) ?? local.find((v) => v.lang === 'fr-FR') ?? local.find((v) => v.lang.startsWith('fr')) ?? null;
}

/** The voice in use now, and the reading speed. */
export const currentVoice = () => { if (!voice) chooseVoice(); return voice; };
export const voiceRate = () => pref().rate ?? 0.92;
export function setVoicePref(p: VoicePref): void {
  try { localStorage.setItem(PREF_KEY, JSON.stringify({ ...pref(), ...p })); } catch { /* private mode */ }
  chooseVoice();
}

/** The French in use: 'clips' (recorded, the usual), or one of the tablet's voices by name. */
export const frenchInUse = (): string => { const p = pref().french; return p && frenchVoices().some((v) => v.name === p) ? p : 'clips'; };
/** Is there a French voice on this tablet? */
export const hasFrench = () => { if (!french) chooseVoice(); return !!french; };

if (typeof speechSynthesis !== 'undefined') {
  chooseVoice();
  speechSynthesis.addEventListener?.('voiceschanged', chooseVoice);
}

export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

// ---------------------------------------------------------------- the home voice

/** null: not asked yet. */
let homeReady: boolean | null = null;
let homeAsked = 0;
let misses = 0;
/** The last few lines, ready to play again at once. */
const heard = new Map<string, AudioBuffer>();

/** Asks the home server whether its voice is there (again after a while, if it wasn't). */
export function checkHomeVoice(force = false): Promise<boolean> {
  if (typeof fetch !== 'function' || typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return Promise.resolve(false);
  if (!force && (homeReady === true || Date.now() - homeAsked < 60_000)) return Promise.resolve(!!homeReady);
  homeAsked = Date.now();
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 2500);
  return fetch(new URL('api/voice/status', appRoot()), { signal: ctl.signal, cache: 'no-store' })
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
    const u = new URL('api/voice', appRoot());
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

// ---------------------------------------------------------------- the queue

/** Who is talking: a small helper sounds higher, a big grumpy one lower. */
const PITCH = { guide: 1, small: 1.18, big: 0.84 } as const;
export type Speaker = keyof typeof PITCH;

/** A recorded clip. Resolves to null if there isn't one, and then the words are read instead. */
export type Clip = () => Promise<{ done: Promise<void>; stop: () => void } | null>;

export interface SpeakOpts {
  rate?: number;
  lang?: 'en' | 'fr';
  priority?: 'now' | 'next' | 'chatter';
  /** The same as priority: 'next'. */
  queue?: boolean;
  /** A line with the same key as one being said or waiting isn't added again. */
  key?: string;
  voice?: Speaker;
  clip?: Clip;
  /** Use the home voice even if it is turned off on this tablet (the grown-ups' Try button). */
  tryHome?: boolean;
}

interface Line {
  text: string;
  opts: SpeakOpts;
  said: Promise<void>;
  /** Marks it finished (or cut off). Safe to call twice. */
  finish: () => void;
  /** Stops its sound, once it has one. */
  stop?: () => void;
  /** The home voice's sound, asked for as soon as the line is queued. */
  sound?: Promise<AudioBuffer | null>;
}

let current: Line | null = null;
let waiting: Line[] = [];
let last: { text: string; opts: SpeakOpts } | null = null;

const listeners = new Set<(speaking: boolean) => void>();
let heardNow = false;
function tell(on: boolean): void {
  if (on === heardNow) return;
  heardNow = on;
  listeners.forEach((f) => f(on));
}
/** Called with true when a line starts to be heard and false when it stops: for a guide's mouth, and to dip the music. Returns a function that stops listening. */
export function onSpeaking(cb: (speaking: boolean) => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}
export const isSpeaking = () => current !== null;

const pitchOf = (o: SpeakOpts) => PITCH[o.voice ?? 'guide'];
const homeCanSay = (l: Line) => l.opts.lang !== 'fr' && (usingHomeVoice() || !!l.opts.tryHome) && l.text.length <= 300;
// A higher voice is the same sound played faster, so it is asked for slower to match
const askHome = (l: Line) => homeLine(tidy(l.text), (l.opts.rate ?? voiceRate()) / pitchOf(l.opts), 4000);

function playBuffer(buf: AudioBuffer, line: Line): void {
  const ac = audioContext()!;
  if (ac.state === 'suspended') void ac.resume();
  const src = ac.createBufferSource();
  const pitch = pitchOf(line.opts);
  src.buffer = buf;
  if (pitch !== 1) src.playbackRate.value = pitch;
  src.connect(ac.destination);
  const guard = setTimeout(line.finish, (buf.duration / pitch) * 1000 + 1500);
  line.stop = () => { clearTimeout(guard); try { src.onended = null; src.stop(); } catch { /* already stopped */ } };
  src.onended = () => { clearTimeout(guard); line.finish(); };
  src.start();
  tell(true);
}

function deviceSay(line: Line): void {
  if (!canSpeak()) { line.finish(); return; }
  const { text, opts } = line;
  try {
    const fr = opts.lang === 'fr';
    const u = new SpeechSynthesisUtterance(fr ? text : tidy(text));
    u.lang = fr ? 'fr-FR' : currentVoice()?.lang ?? 'en-GB';
    const v = fr ? french : currentVoice();
    if (v) u.voice = v;
    u.rate = opts.rate ?? (fr ? 0.82 : voiceRate());
    u.pitch = 1.05 * pitchOf(opts);
    const guard = setTimeout(line.finish, 600 + text.length * 90);
    line.stop = () => { clearTimeout(guard); u.onend = u.onerror = null; cancelDevice(); };
    u.onend = u.onerror = () => { clearTimeout(guard); line.finish(); };
    speechSynthesis.speak(u);
    tell(true);
  } catch { line.finish(); /* some browsers throw before the first tap */ }
}
const cancelDevice = () => { if (canSpeak()) try { speechSynthesis.cancel(); } catch { /* ignore */ } };

/** Says one line. Starts at once when it can: some tablets only allow speech inside the tap that asked for it. */
function begin(line: Line): void {
  const mine = () => current === line;
  if (isMuted()) { line.finish(); return; }
  const words = () => {
    if (!line.sound && !homeCanSay(line)) { deviceSay(line); return; }
    // A line not made before takes the server a moment; after 4 s the tablet says it instead
    void (line.sound ??= askHome(line)).then((buf) => {
      if (!mine()) return;
      if (isMuted()) line.finish(); else if (buf) playBuffer(buf, line); else deviceSay(line);
    });
  };
  if (!line.opts.clip) { words(); return; }
  void line.opts.clip().catch(() => null).then((c) => {
    if (!mine()) { c?.stop(); return; }
    if (!c) { words(); return; }
    line.stop = c.stop;
    tell(true);
    void c.done.catch(() => undefined).then(line.finish);
  });
}

function pump(): void {
  if (current || !waiting.length) return;
  current = waiting.shift()!;
  begin(current);
}

/** Says something. Resolves when it has been said, cut off or dropped (or soon after, if the voice never says). */
export function speak(text: string, opts: SpeakOpts = {}): Promise<void> {
  if (!text) return Promise.resolve();
  const priority = opts.priority ?? (opts.queue ? 'next' : 'now');
  if (priority !== 'chatter') last = { text, opts };
  if (isMuted()) return Promise.resolve();
  if (homeReady === null) void checkHomeVoice();
  // French is recorded, unless a grown-up chose one of the tablet's own voices
  if (opts.lang === 'fr' && !opts.clip && frenchInUse() === 'clips') { const clip = frenchClip(text, opts.rate); if (clip) opts = { ...opts, clip }; }
  if (opts.key !== undefined) {
    const same = [current, ...waiting].find((l) => l?.opts.key === opts.key);
    if (same) return same.said;
  }
  if (priority === 'chatter' && current) return Promise.resolve();
  if (priority === 'now') {
    hush();
    // Clears a tablet voice that got stuck, or something said from outside the queue
    if (!opts.clip && !(opts.lang !== 'fr' && usingHomeVoice())) cancelDevice();
  }
  let done!: () => void;
  const said = new Promise<void>((ok) => { done = ok; });
  const line: Line = { text, opts, said, finish: () => {
    done();
    if (current !== line) return;
    current = null;
    pump();
    if (!current) tell(false);
  } };
  if (!opts.clip && homeCanSay(line)) line.sound = askHome(line);
  waiting.push(line);
  pump();
  return said;
}

/** Stops the line being said and forgets the ones waiting. */
export function hush(): void {
  const all = [current, ...waiting];
  current?.stop?.();
  current = null;
  waiting = [];
  all.forEach((l) => l?.finish());
  tell(false);
}

/** Says the last line that mattered once more. */
export function sayAgain(): Promise<void> {
  return last ? speak(last.text, { ...last.opts, queue: false, priority: 'now', key: undefined }) : Promise.resolve();
}

/** The round "say it again" button every game shares: a speaker, big enough for Ezra. */
export function sayAgainButton(again: () => void = () => void sayAgain()): HTMLButtonElement {
  const b = button({ icon: 'soundOn', aria: 'Say it again', colour: 'white', round: true, onClick: again });
  b.classList.add('say-again');
  return b;
}

/** Plays the home voice saying a line, for the grown-ups' Try button. */
export async function tryHomeVoice(text: string): Promise<boolean> {
  if (!(await checkHomeVoice(true))) return false;
  hush();
  const buf = await homeLine(tidy(text), voiceRate(), 8000);
  if (!buf) return false;
  await speak(text, { tryHome: true });
  return true;
}

// Turning the sound off stops the line being said (core/audio.ts sends this)
if (typeof window !== 'undefined') window.addEventListener('hub:muted', hush);

// Ask once at start, quietly
if (typeof window !== 'undefined') setTimeout(() => void checkHomeVoice(), 1500);
