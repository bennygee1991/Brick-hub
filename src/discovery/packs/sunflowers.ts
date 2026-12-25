import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const sunflowers: DiscoveryPack = {
  id: 'sunflowers', title: 'Sunflowers', added: '2026-12-09', colour: '#F5A524', icon: P.PIC_SUNFLOWER,
  sources: [
    { site: 'Britannica Kids', title: 'Sunflower', url: 'https://kids.britannica.com/kids/article/sunflower/353826' },
    { site: 'RHS School Gardening', title: 'Growing sunflowers at school', url: 'https://www.rhs.org.uk/education-learning/school-gardening/resources/gardening-skills/sunflower-growing' },
    { site: 'Britannica Kids', title: 'Sunflower (students)', url: 'https://kids.britannica.com/students/article/sunflower/277962' },
  ],
  cards: [
    {
      pic: P.PIC_SUNFLOWER_TURN, src: [0, 1],
      young: { title: 'Following the Sun', text: ['Young sunflowers turn to face the Sun.', 'They follow it across the sky, all day long.'], wow: 'That is how they got their name!' },
      older: { title: 'Sun followers', text: ['Sunflowers are named after the Sun because their **blooms** turn from east to west to follow it across the sky.', 'You can watch this happen as soon as the flower opens.'], wow: 'In Italian, a sunflower is called "girasole", which means "turning sun".' },
      words: { blooms: 'flowers' },
    },
    {
      pic: P.PIC_SUNFLOWER_HEAD, src: [2, 1],
      young: { title: 'Lots of little flowers', text: ['The middle of a sunflower is made of tiny flowers.', 'The yellow petals go round the outside.'], wow: 'One sunflower is really lots of flowers!' },
      older: { title: 'One flower, or lots?', text: ['The big head of a sunflower is really made of two parts.', 'The middle is a **disk** of tiny flowers packed tightly together.', 'The yellow petals around the edge are called ray flowers, like the rays of the Sun.'], wow: 'What looks like one big flower is really lots and lots of tiny ones!' },
      words: { disk: 'a flat, round shape' },
    },
    {
      pic: P.PIC_SUNFLOWER_TALL, src: [0],
      young: { title: 'Taller than a grown-up', text: ['Sunflowers can grow very, very tall.', 'Some grow taller than a grown-up!'], wow: 'Some grow as tall as two grown-ups!' },
      older: { title: 'Growing up and up', text: ['A sunflower has a rough, hairy **stem**.', 'It can grow from about 1 metre to 4.5 metres tall.'], wow: 'The tallest sunflowers can be about as tall as a double-decker bus!' },
      words: { stem: 'the stalk that holds the plant up' },
    },
    {
      pic: P.PIC_SEEDS, src: [1, 2],
      young: { title: 'Seeds in the middle', text: ['When the flower fades, the middle fills with seeds.', 'People eat some seeds as a snack.'], wow: 'Each tiny flower in the middle makes a seed!' },
      older: { title: 'Full of seeds', text: ['When the flower fades, the head is full of **seeds**.', 'The seeds grow from the tiny disk flowers in the middle.', 'They hold a sweet, yellow oil, and many people eat them roasted as a snack.'], wow: 'One sunflower head can hold lots and lots of seeds.' },
      words: { seeds: 'the part of a plant that can grow into a new plant' },
    },
    {
      pic: P.PIC_SPROUT, src: [1],
      young: { title: 'Grow your own', text: ['Plant a seed in soil.', 'Give it water and lots of sunshine.', 'Watch it grow!'], wow: 'A tiny seed can grow into a giant flower!' },
      older: { title: 'Growing a sunflower', text: ['You can grow a sunflower from a seed planted in a pot of **compost**.', 'It needs water and a sunny spot to grow strong and tall.'], wow: 'A seed smaller than your fingernail can grow taller than you!' },
      words: { compost: 'soil for growing plants' },
    },
  ],
  tryAtHome: {
    young: 'Plant a sunflower seed in a pot. Water it, and put it somewhere sunny.',
    older: 'Grow a sunflower! Plant a seed in a pot of compost, water it, and measure how tall it grows each week.',
    grownUp: 'Spring is the best time to sow sunflower seeds outside. Wash hands after handling compost.',
    pic: P.PIC_WATERCAN,
  },
  youngQuiz: [
    { q: 'What do sunflowers turn to face?', options: [{ label: 'The Sun', pic: P.PIC_SUN }, { label: 'The Moon', pic: P.PIC_CRESCENT }, { label: 'The rain', pic: P.PIC_DROP }], answer: 0, card: 0, evidence: 'turn to face the Sun' },
    { q: 'What fills the middle when the flower fades?', options: [{ label: 'Seeds', pic: P.PIC_SEEDS }, { label: 'Bananas', pic: P.PIC_BANANA }, { label: 'Snow', pic: P.PIC_SNOW }], answer: 0, card: 3, evidence: 'fills with seeds' },
    { q: 'How tall can sunflowers grow?', options: [{ label: 'Very, very tall', pic: P.PIC_SUNFLOWER_TALL }, { label: 'Tiny, like a seed', pic: P.PIC_SEED }], answer: 0, card: 2, evidence: 'very, very tall' },
    { q: 'What does a sunflower seed need to grow?', options: [{ label: 'Water and sunshine', pic: P.PIC_WATERCAN }, { label: 'A cosy bed', pic: P.PIC_BED }, { label: 'Snow', pic: P.PIC_SNOW }], answer: 0, card: 4, evidence: 'water and lots of sunshine' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Why are sunflowers called sunflowers?', options: ['Their flowers turn to follow the Sun', 'They only grow in hot countries', 'They are as hot as the Sun'], answer: 0, card: 0, evidence: 'turn from east to west to follow it' },
    { kind: 'tf', q: 'The yellow petals around the edge are called ray flowers.', answer: true, card: 1, evidence: 'called ray flowers' },
    { kind: 'order', q: "Put a sunflower's life in order.", steps: ['A seed is planted in compost', 'It grows a tall stem', 'The flower opens and follows the Sun', 'The flower fades and fills with seeds'], cards: [4, 2, 0, 3], extra: { at: 4, step: 'People eat the seeds as a snack', card: 3 } },
    { kind: 'tf', q: 'Sunflowers can grow 10 metres tall.', answer: false, card: 2, evidence: '4.5 metres tall' },
    { kind: 'pick', q: 'Where do the seeds grow from?', options: ['The tiny disk flowers in the middle', 'The yellow petals', 'The roots'], answer: 0, card: 3, evidence: 'grow from the tiny disk flowers' },
  ],
};
