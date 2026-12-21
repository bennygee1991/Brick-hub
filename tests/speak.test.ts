import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The tablet's voice: a line lasts until the test says it is over. */
const said: string[] = [];
let talking: { text: string; onend?: (() => void) | null; pitch: number } | null = null;
vi.stubGlobal('speechSynthesis', {
  getVoices: () => [{ name: 'UK', lang: 'en-GB', localService: true }], addEventListener: () => {},
  cancel: () => { talking = null; },
  speak: (u: typeof talking & object) => { talking = u; said.push(u.text); },
});
vi.stubGlobal('SpeechSynthesisUtterance', class { onend = null; pitch = 1; constructor(public text: string) {} });
let muted = false;
vi.mock('../src/core/audio', () => ({ audioContext: () => null, isMuted: () => muted, sfx: () => {} }));
vi.stubGlobal('fetch', async () => new Response('{"ready":false}'));

const { hush, isSpeaking, onSpeaking, sayAgain, sayAgainButton, speak } = await import('../src/core/speak');
const endLine = () => { const u = talking; talking = null; u?.onend?.(); };

beforeEach(() => { hush(); said.length = 0; talking = null; muted = false; });

describe('one line at a time', () => {
  it('now stops the line being said, and forgets the ones waiting', async () => {
    const first = speak('One.');
    const waiting = speak('Two.', { priority: 'next' });
    void speak('Stop!');
    await Promise.all([first, waiting]); // cut off counts as finished, so nothing waits for ever
    expect(said).toEqual(['One.', 'Stop!']);
    endLine();
    expect(said).toEqual(['One.', 'Stop!']);
    expect(isSpeaking()).toBe(false);
  });

  it('next waits its turn, in order', () => {
    void speak('One.');
    void speak('Two.', { priority: 'next' });
    void speak('Three.', { queue: true });
    expect(said).toEqual(['One.']);
    endLine();
    expect(said).toEqual(['One.', 'Two.']);
    endLine();
    expect(said).toEqual(['One.', 'Two.', 'Three.']);
  });

  it('chatter is dropped if anyone is speaking, and said if not', async () => {
    void speak('Important.');
    await speak('Whoops!', { priority: 'chatter' });
    endLine();
    expect(said).toEqual(['Important.']);
    void speak('Whoops!', { priority: 'chatter' });
    expect(said).toEqual(['Important.', 'Whoops!']);
  });

  it('does not queue the same key twice', () => {
    void speak('Pick a door.', { key: 'door' });
    void speak('Pick a door.', { key: 'door' });
    void speak('Pick a door.', { key: 'door', priority: 'next' });
    void speak('Bye.', { key: 'bye', priority: 'next' });
    void speak('Bye.', { key: 'bye', priority: 'next' });
    endLine(); endLine();
    expect(said).toEqual(['Pick a door.', 'Bye.']);
    // Once it is over it can be said again
    void speak('Pick a door.', { key: 'door' });
    expect(said).toHaveLength(3);
  });
});

describe('hush', () => {
  it('stops everything, and nothing left over comes back', () => {
    void speak('One.');
    const old = talking;
    void speak('Two.', { priority: 'next' });
    hush();
    expect(talking).toBeNull();
    old?.onend?.();
    expect(said).toEqual(['One.']);
    expect(isSpeaking()).toBe(false);
  });

  it('happens when a game pauses, and when the sound is turned off', async () => {
    const { openPauseMenu } = await import('../src/ui/pauseMenu');
    void speak('One.');
    const close = openPauseMenu(document.body, { title: 'Bolt', onHome: () => {} });
    expect(isSpeaking()).toBe(false);
    close();
    void speak('Two.');
    window.dispatchEvent(new Event('hub:muted'));
    expect(isSpeaking()).toBe(false);
  });
});

describe('say it again', () => {
  it('repeats the last line that mattered, not the chatter', () => {
    void speak('Find the robots.');
    endLine();
    void speak('Whoops!', { priority: 'chatter' });
    endLine();
    void sayAgain();
    expect(said).toEqual(['Find the robots.', 'Whoops!', 'Find the robots.']);
  });

  it('has one shared button', () => {
    void speak('Find the robots.', { key: 'k' });
    const b = sayAgainButton();
    expect(b.getAttribute('aria-label')).toBe('Say it again');
    expect(b.className).toContain('say-again');
    b.click();
    expect(said).toEqual(['Find the robots.', 'Find the robots.']);
  });
});

describe('listening in', () => {
  it('tells a guide when to move its mouth', () => {
    const seen: boolean[] = [];
    const off = onSpeaking((on) => seen.push(on));
    void speak('One.');
    void speak('Two.', { priority: 'next' });
    endLine();
    endLine();
    off();
    void speak('Three.');
    expect(seen).toEqual([true, false]);
  });

  it('says nothing when the sound is off', async () => {
    muted = true;
    await speak('One.');
    expect(said).toEqual([]);
  });
});

describe('voices and clips', () => {
  it('gives a small helper a higher voice', () => {
    void speak('Beep.', { voice: 'small' });
    expect(talking!.pitch).toBeGreaterThan(1.1);
  });

  it('plays a recording if there is one, can cut it off, and reads the words if not', async () => {
    const stop = vi.fn();
    void speak('said', { clip: async () => ({ done: new Promise(() => {}), stop }) });
    await new Promise((r) => setTimeout(r));
    expect(said).toEqual([]);
    void speak('because', { clip: async () => null });
    expect(stop).toHaveBeenCalledOnce();
    await new Promise((r) => setTimeout(r));
    expect(said).toEqual(['because']);
  });
});
