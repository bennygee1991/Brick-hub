import { beforeEach, describe, expect, it, vi } from 'vitest';

const voice = vi.hoisted(() => ({ said: [] as string[], heard: [] as (() => void)[] }));
vi.mock('../src/core/speak', async (real) => ({
  ...(await real<typeof import('../src/core/speak')>()),
  speak: (t: string) => { voice.said.push(t); return new Promise<void>((ok) => voice.heard.push(ok)); },
}));
import { createCometHud } from '../src/games/comet/hud';

let talk = true, hud: ReturnType<typeof createCometHud>, root: HTMLElement;
const up = () => root.querySelector('.turbo-bubble')!.classList.contains('on');
const later = () => vi.advanceTimersByTimeAsync(0);
beforeEach(() => {
  vi.useFakeTimers(); voice.said.length = 0; voice.heard.length = 0; talk = true;
  root = document.createElement('div'); document.body.replaceChildren(root);
  hud = createCometHud(root, { onHome: () => {}, beam: false, talk: () => talk });
  return () => { hud.dispose(); vi.useRealTimers(); };
});

describe('Nova says her lines aloud', () => {
  it('says each line once, and not again for eight seconds', () => {
    hud.say('nova', 'Turn round!'); hud.say('nova', 'Turn round!');
    expect(voice.said).toEqual(['Turn round!']);
    vi.advanceTimersByTime(8001);
    hud.say('nova', 'Turn round!');
    expect(voice.said).toHaveLength(2);
  });

  it('keeps the bubble up until the line has been heard', async () => {
    hud.say('gran', 'A long, long line.', 1000);
    await vi.advanceTimersByTimeAsync(5000);
    expect(up()).toBe(true);
    voice.heard[0](); await later();
    expect(up()).toBe(false);
  });

  it('a new line is not taken away when the old one ends', async () => {
    hud.say('gran', 'One.', 100); hud.say('gran', 'Two.', 3000);
    await vi.advanceTimersByTimeAsync(200);
    voice.heard[0](); await later();
    expect(up()).toBe(true);
  });

  it('is silent with Talking off, but the speaker button still reads a line', () => {
    talk = false;
    hud.say('nova', 'Hello!');
    expect(voice.said).toEqual([]);
    root.querySelector<HTMLElement>('.say-again')!.click();
    expect(voice.said).toEqual(['Hello!']);
  });

  it('only reads chatter out when it is tapped', () => {
    hud.say('nova', 'Did you know?', 4000, true);
    expect(voice.said).toEqual([]);
    root.querySelector<HTMLElement>('.turbo-bubble')!.click();
    expect(voice.said).toEqual(['Did you know?']);
  });
});
