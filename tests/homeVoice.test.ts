import { beforeEach, describe, expect, it, vi } from 'vitest';

// The tablet's own voice, recorded
const said: string[] = [];
vi.stubGlobal('speechSynthesis', { getVoices: () => [{ name: 'UK', lang: 'en-GB', localService: true }], addEventListener: () => {}, cancel: () => {}, speak: (u: { text: string; onend?: () => void }) => { said.push(u.text); setTimeout(() => u.onend?.(), 1); } });
vi.stubGlobal('SpeechSynthesisUtterance', class { text: string; onend?: () => void; onerror?: () => void; constructor(t: string) { this.text = t; } });

// A pretend sound system: records what the home voice played
const played: number[] = [];
const ctx = {
  state: 'running', destination: {}, resume: () => Promise.resolve(),
  decodeAudioData: async (b: ArrayBuffer) => ({ duration: 0.01, bytes: b.byteLength }),
  createBufferSource: () => { const s: any = { connect: () => {}, stop: () => {}, start: () => { played.push(s.buffer.bytes); setTimeout(() => s.onended?.(), 1); } }; return s; },
};
vi.mock('../src/core/audio', () => ({ audioContext: () => ctx, isMuted: () => false }));

// The home server
let up = true;
const asked: string[] = [];
vi.stubGlobal('fetch', vi.fn(async (u: URL | string) => {
  const url = new URL(String(u));
  if (url.pathname.endsWith('/api/voice/status')) return new Response(JSON.stringify({ ready: up }), { status: 200 });
  asked.push(url.searchParams.get('text')!);
  if (!up) return new Response('{}', { status: 503 });
  return new Response(new Uint8Array(url.searchParams.get('text')!.length), { status: 200 });
}));

const speech = await import('../src/homework/speech');

describe('Home voice (Emma) on the tablet', () => {
  beforeEach(() => { said.length = 0; played.length = 0; asked.length = 0; });

  it('speaks English lines with the home voice once the server says it is there, and remembers them', async () => {
    up = true;
    expect(await speech.checkHomeVoice(true)).toBe(true);
    expect(speech.usingHomeVoice()).toBe(true);
    await speech.speak('What is 3 × 4?');
    expect(asked).toEqual(['What is 3 times 4?']);
    expect(played).toHaveLength(1);
    expect(said).toEqual([]);
    await speech.speak('What is 3 × 4?');
    expect(asked).toHaveLength(1); // played again from memory
    expect(played).toHaveLength(2);
  });

  it('keeps French on the tablet voice', async () => {
    await speech.speak('Bonjour', { lang: 'fr' });
    expect(said).toEqual(['Bonjour']);
    expect(played).toEqual([]);
  });

  it('uses the tablet voice when the grown-ups turn Emma off', async () => {
    speech.setVoicePref({ home: false });
    await speech.speak('Hello there');
    expect(said).toEqual(['Hello there']);
    expect(asked).toEqual([]);
    speech.setVoicePref({ home: true });
  });

  it('falls back to the tablet voice for the line when the server can no longer say it', async () => {
    up = false;
    await speech.speak('Well done!');
    expect(asked).toEqual(['Well done!']);
    expect(said).toEqual(['Well done!']);
    // ...and stops asking for a while
    expect(speech.usingHomeVoice()).toBe(false);
    await speech.speak('Next one');
    expect(asked).toHaveLength(1);
    expect(said).toEqual(['Well done!', 'Next one']);
  });
});
