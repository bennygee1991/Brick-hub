/**
 * Grown-ups: the home server's voice (Emma), on or off for this tablet, and
 * the tablet's own voice, used when Emma isn't there.
 *
 * Choose the reading voice on this tablet. Every English voice the
 * tablet has is listed with a Try button; the better-quality ones come first.
 * The choice is kept on this tablet (each tablet has its own voices) and is
 * used for both children.
 */
import { button, h } from '../ui/dom';
import { checkHomeVoice, currentVoice, frenchClipsThere, frenchInUse, frenchVoices, homeVoiceThere, loadFrenchClips, setVoicePref, speak, tryHomeVoice, usingHomeVoice, voiceChoices, voiceRate } from '../homework/speech';

const SAMPLE = "Hello! I'm Tilly, and this is Cog. There are 3 boxes with 4 cogs in each. How many cogs altogether?";
const SPEEDS: [string, number][] = [['Slower', 0.8], ['Normal', 0.92], ['Quicker', 1.02]];

export function voicePanel(rerender: () => void): HTMLElement {
  const voices = voiceChoices();
  const now = currentVoice();
  const rows = voices.map((v) => {
    const on = now?.name === v.name;
    const use = button({ label: on ? 'In use' : 'Use this', colour: on ? 'green' : 'white', onClick: () => { setVoicePref({ name: v.name }); void speak(SAMPLE); rerender(); } });
    use.setAttribute('aria-pressed', String(on));
    const tryIt = button({ icon: 'play', label: 'Try', colour: 'blue', onClick: () => {
      const u = new SpeechSynthesisUtterance(SAMPLE);
      u.voice = v; u.lang = v.lang; u.rate = voiceRate(); u.pitch = 1.05;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } });
    return h('div', { class: 'setting' }, `${v.name} (${v.lang.replace('_', '-')})`, h('span', { class: 'seg' }, tryIt, use));
  });
  const rate = voiceRate();
  // Emma, from the home server
  const home = h('div', {});
  const drawHome = () => {
    const homeOn = usingHomeVoice();
    home.replaceChildren();
    if (!homeVoiceThere()) {
      home.append(h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' },
        "Emma, the home server's reading voice, isn't reachable from this tablet just now, so the tablet's own voice below is used. She comes back by herself when the home server is on."));
      return;
    }
    const tryIt = button({ icon: 'play', label: 'Try', colour: 'blue', onClick: () => { void tryHomeVoice(SAMPLE); } });
    const onOff = button({ label: homeOn ? 'On' : 'Off', colour: homeOn ? 'green' : 'white', onClick: () => { setVoicePref({ home: !homeOn }); if (!homeOn) void tryHomeVoice(SAMPLE); rerender(); } });
    onOff.setAttribute('aria-pressed', String(homeOn));
    home.append(
      h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' },
        "Emma is a natural voice made on your home server, so every tablet sounds the same. Lines go only to the home server and are kept there. French Town has its own recorded French. Anything she can't say in time uses the tablet's own voice."),
      h('div', { class: 'setting' }, 'Emma (home server)', h('span', { class: 'seg' }, tryIt, onOff)));
  };
  // French: recorded, or one of the tablet's voices
  const french = h('div', {});
  const drawFrench = () => {
    const now = frenchInUse();
    const pick = (label: string, id: string) => {
      const use = button({ label: now === id ? 'In use' : 'Use this', colour: now === id ? 'green' : 'white', onClick: () => { setVoicePref({ french: id }); void speak('Bonjour !', { lang: 'fr' }); drawFrench(); } });
      use.setAttribute('aria-pressed', String(now === id));
      return h('div', { class: 'setting' }, label, h('span', { class: 'seg' }, use));
    };
    const mine = frenchVoices();
    french.replaceChildren(
      ...(frenchClipsThere() ? [pick('Recorded (best)', 'clips')] : []), ...mine.map((v) => pick(`${v.name} (${v.lang.replace('_', '-')})`, v.name)),
      ...(!frenchClipsThere() && !mine.length ? [h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, 'This tablet has no French voice, and the recorded French could not be fetched just now.')] : []));
  };
  drawFrench();
  void loadFrenchClips().then(drawFrench);
  drawHome();
  void checkHomeVoice(true).then(drawHome);
  return h('div', {},
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Home voice'),
    home,
    h('div', { class: 'label', style: 'margin-top:16px' }, 'Reading voice (this tablet)'),
    h('p', { class: 'install-hint', style: 'text-align:left;margin:0 0 8px' }, voices.length
      ? 'Tap Try to hear each voice, then Use this. It is used for both children on this tablet. For more natural voices, download one for free: on an iPad, Settings, Accessibility, Spoken Content, Voices, English (UK), then pick one marked Enhanced or Premium. On Android, Settings, Text-to-speech, Speech Services by Google, Install voice data, English (United Kingdom). Then come back here.'
      : 'This tablet has no voice the Hub can use without the internet. Add one in the tablet\'s settings (Text-to-speech or Spoken Content), then come back here.'),
    ...rows,
    h('div', { class: 'label', style: 'margin-top:16px' }, 'French voice (this tablet)'),
    french,
    h('div', { class: 'setting' }, 'Reading speed', h('span', { class: 'seg' }, ...SPEEDS.map(([t, r]) => {
      const b = button({ label: t, colour: Math.abs(rate - r) < 0.01 ? 'green' : 'white', onClick: () => { setVoicePref({ rate: r }); void speak(SAMPLE); rerender(); } });
      b.setAttribute('aria-pressed', String(Math.abs(rate - r) < 0.01));
      return b;
    }))),
  );
}
