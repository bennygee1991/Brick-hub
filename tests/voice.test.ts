import { describe, expect, it, vi } from 'vitest';

const voices = [
  { name: 'Robot UK', lang: 'en-GB', localService: true },
  { name: 'Serena (Premium)', lang: 'en-GB', localService: true },
  { name: 'Online Neural UK', lang: 'en-GB', localService: false },
  { name: 'Samantha', lang: 'en-US', localService: true },
  { name: 'Amélie', lang: 'fr-FR', localService: true },
];
vi.stubGlobal('speechSynthesis', { getVoices: () => voices, addEventListener: () => {}, cancel: () => {}, speak: () => {} });

describe('Reading voice', () => {
  it('lists English voices on the tablet, better British ones first, and never internet voices', async () => {
    const { voiceChoices, currentVoice, setVoicePref, voiceRate } = await import('../src/homework/speech');
    expect(voiceChoices().map((v) => v.name)).toEqual(['Serena (Premium)', 'Robot UK', 'Samantha']);
    expect(currentVoice()?.name).toBe('Serena (Premium)');
    setVoicePref({ name: 'Samantha', rate: 0.8 });
    expect(currentVoice()?.name).toBe('Samantha');
    expect(voiceRate()).toBe(0.8);
    // A voice that has gone from the tablet falls back to the best one
    setVoicePref({ name: 'Gone' });
    expect(currentVoice()?.name).toBe('Serena (Premium)');
  });

  it('shows a Try and a Use button for each voice in the grown-ups area', async () => {
    const { voicePanel } = await import('../src/family/voicePanel');
    const el = voicePanel(() => {});
    expect(el.textContent).toContain('Serena (Premium) (en-GB)');
    expect(el.textContent).not.toContain('Online Neural');
    expect(el.querySelectorAll('[aria-pressed="true"]').length).toBe(2); // the voice in use, and the speed
  });
});
