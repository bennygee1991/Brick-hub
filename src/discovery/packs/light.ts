import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as Q from '../pics2';

export const light: DiscoveryPack = {
  id: 'light', title: 'Light and shadows', added: '2026-12-10', colour: '#FFD84D', icon: Q.PIC_LIGHT,
  sources: [
    { site: 'Britannica Kids', title: 'Light (students)', url: 'https://kids.britannica.com/students/article/light/275471' },
    { site: 'Britannica Kids', title: 'Light', url: 'https://kids.britannica.com/kids/article/light/353386' },
    { site: 'NASA Space Place', title: 'All about the Moon', url: 'https://spaceplace.nasa.gov/all-about-the-moon/en/' },
    { site: 'NASA Science', title: 'Eclipse safety', url: 'https://science.nasa.gov/eclipses/future-eclipses/eclipse-2024/safety/' },
    { site: 'Britannica Kids', title: 'Optics (students)', url: 'https://kids.britannica.com/students/article/optics/276201' },
  ],
  cards: [
    {
      pic: Q.PIC_LAMP, src: [1, 2],
      young: { title: 'Things that shine', text: ['The Sun gives us light.', 'Lamps, torches and candles give light too.'], wow: 'The Moon does not make its own light!' },
      older: { title: 'Light sources', text: ['A **light source** is something that gives out its own light, like the Sun, a lamp, a torch or a candle flame.', "The Moon is not a light source: we see it because it reflects light from the Sun."], wow: 'Moonlight is really sunlight, bouncing off the Moon!' },
      words: { 'light source': 'something that makes its own light' },
    },
    {
      pic: Q.PIC_STRAIGHT, src: [0, 4],
      young: { title: 'Light goes straight', text: ['Light travels in a straight line.', 'It goes straight out from a torch.'], wow: 'A torch beam goes straight ahead!' },
      older: { title: 'Straight lines', text: ['Light travels in a straight line as it passes through air, water or glass.', 'When it hits a surface, some of it bounces off. This is called **reflection**.'], wow: 'A mirror works by bouncing light straight back to you.' },
      words: { reflection: 'when light bounces off a surface' },
    },
    {
      pic: Q.PIC_SHADOW, src: [0, 1],
      young: { title: 'Making shadows', text: ['Some things stop light getting through.', 'Then a dark shadow forms behind them.'], wow: 'Your body makes a shadow on a sunny day!' },
      older: { title: 'How shadows form', text: ['Light cannot pass through **opaque** things, like wood, card or your body.', 'An opaque object blocks the light and makes a shadow on the surface behind it.', 'Light can pass through **transparent** things, like clear glass.'], wow: 'A shadow has the same outline as the object that blocks the light.' },
      words: { opaque: 'light cannot pass through it', transparent: 'clear, so light passes through' },
    },
    {
      pic: Q.PIC_SHADOW_BIG, src: [1],
      young: { title: 'Big and small shadows', text: ['Move close to the light: a big shadow.', 'Move away from the light: a small shadow.'], wow: 'You can make a giant shadow!' },
      older: { title: 'Changing size', text: ['If an object is close to a light source, it casts a big shadow.', 'If the object moves further from the light source, its shadow gets smaller.'], wow: 'Try it with a torch and a toy, and watch the shadow grow and shrink.' },
    },
    {
      pic: Q.PIC_SUN_SAFE, src: [3],
      young: { title: 'Keep your eyes safe', text: ['Never look straight at the Sun.', 'It is so bright it can hurt your eyes.'], wow: 'Sunglasses are not enough to look at it!' },
      older: { title: 'Sun safety', text: ['Never look straight at the Sun, even for a moment.', 'It is so bright that it can damage your eyes, and ordinary sunglasses are not safe for looking at it.'], wow: 'People who study the Sun use special filters made just for looking at it.' },
    },
  ],
  tryAtHome: {
    young: 'Shine a torch at a wall. Make shadow animals with your hands!',
    older: 'In a dark room, shine a torch at a wall. Hold a toy near the torch, then far away. Measure how the shadow changes.',
    grownUp: 'Use a torch, not a laser pointer, and keep it out of eyes.',
    pic: Q.PIC_TORCH,
  },
  youngQuiz: [
    { q: 'Which one gives us light?', options: [{ label: 'A lamp', pic: Q.PIC_LAMP }, { label: 'A book', pic: Q.PIC_BOOK }, { label: 'A teddy', pic: Q.PIC_TEDDY }], answer: 0, card: 0, evidence: 'Lamps, torches and candles give light' },
    { q: 'How does light travel?', options: [{ label: 'In a straight line', pic: Q.PIC_STRAIGHT }, { label: 'Round corners', pic: Q.PIC_WIND }], answer: 0, card: 1, evidence: 'travels in a straight line' },
    { q: 'You move close to the light. What shadow do you make?', options: [{ label: 'A big shadow', pic: Q.PIC_SHADOW_BIG }, { label: 'A small shadow', pic: Q.PIC_SHADOW_SMALL }], answer: 0, card: 3, evidence: 'close to the light: a big shadow' },
    { q: 'Should you look straight at the Sun?', options: [{ label: 'No, never', pic: Q.PIC_SUN_SAFE }, { label: 'Yes', pic: P.PIC_SUN }], answer: 0, card: 4, evidence: 'Never look straight at the Sun' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Which of these is NOT a light source?', options: ['The Moon', 'The Sun', 'A candle flame'], answer: 0, card: 0, evidence: 'The Moon is not a light source' },
    { kind: 'tf', q: 'Light travels in a straight line.', answer: true, card: 1, evidence: 'travels in a straight line' },
    { kind: 'pick', q: 'Why does a wooden block make a shadow?', options: ['It is opaque, so it blocks the light', 'It is transparent', 'It makes its own light'], answer: 0, card: 2, evidence: 'blocks the light and makes a shadow' },
    { kind: 'tf', q: 'Moving an object further from the light makes its shadow bigger.', answer: false, card: 3, evidence: 'its shadow gets smaller' },
    { kind: 'order', q: 'Put the steps for making a shadow in order.', steps: ['Switch on a light source', 'Light travels in a straight line', 'An opaque object blocks the light', 'A shadow forms behind it'], cards: [0, 1, 2, 2], extra: { at: 4, step: 'Move the object closer and its shadow gets bigger', card: 3 } },
  ],
};
