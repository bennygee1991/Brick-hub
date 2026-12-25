import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as R from '../pics3';

export const plants: DiscoveryPack = {
  id: 'plants', title: 'How plants grow', added: '2026-12-10', colour: '#5DB143', icon: R.PIC_PLANT_PARTS,
  sources: [
    { site: 'Britannica Kids', title: 'Plant structures', url: 'https://kids.britannica.com/kids/article/plant-structures/642930' },
    { site: 'Britannica Kids', title: 'Plant', url: 'https://kids.britannica.com/kids/article/plant/353639' },
    { site: 'Britannica Kids', title: 'Seed', url: 'https://kids.britannica.com/kids/article/seed/399591' },
    { site: 'Britannica Kids', title: 'Pollination (students)', url: 'https://kids.britannica.com/students/article/pollination/276490' },
    { site: 'RHS', title: 'Sowing and growing (school visits)', url: 'https://www.rhs.org.uk/education-learning/pdf/school-visits/wisley/school-visits/primary-schools/sowing-and-growing-pre-visit.pdf' },
  ],
  cards: [
    {
      pic: R.PIC_GERMINATE, src: [2, 4],
      young: { title: 'A seed wakes up', text: ['A seed needs water to start growing.', 'The root grows down. The shoot grows up.'], wow: 'A tiny seed can grow into a giant tree!' },
      older: { title: 'Germination', text: ['A seed needs water, air and the right warmth to start growing. This is called **germination**.', 'The root grows down into the soil first, then the shoot grows up towards the light.'], wow: 'Inside every seed is a baby plant with its own food store.' },
      words: { germination: 'when a seed starts to grow' },
    },
    {
      pic: R.PIC_ROOTS, src: [0, 1],
      young: { title: 'Roots', text: ['Roots grow under the ground.', 'They drink water from the soil.'], wow: 'Roots hold the plant tight, so it does not fall over.' },
      older: { title: 'Roots', text: ['**Roots** take in water and nutrients from the soil.', 'They also anchor the plant in the ground, and some roots store food.'], wow: 'A carrot is a root that stores food, and we eat it!' },
      words: { Roots: 'the parts of a plant that grow under the ground' },
    },
    {
      pic: R.PIC_STEM, src: [0],
      young: { title: 'The stem', text: ['The stem holds the plant up.', 'Water goes up the stem to the leaves.'], wow: 'A tree trunk is a giant stem!' },
      older: { title: 'The stem', text: ['The **stem** is the main stalk of a plant, and it holds the plant up.', 'It moves water, minerals and food to other parts of the plant.'], wow: 'A tree trunk is a very big, woody stem.' },
      words: { stem: 'the main stalk of a plant' },
    },
    {
      pic: P.PIC_LEAF, src: [0, 1],
      young: { title: 'Leaves', text: ['Leaves make food for the plant.', 'They need sunlight to do it.'], wow: 'Plants make their own food!' },
      older: { title: 'Leaves', text: ['Leaves are where a plant makes its food, using sunlight, air and water.', 'Making food this way is called **photosynthesis**.'], wow: 'Animals have to find food, but plants make their own.' },
      words: { photosynthesis: 'how a plant makes food from sunlight, air and water' },
    },
    {
      pic: R.PIC_BEE, src: [0, 3],
      young: { title: 'Flowers', text: ['Flowers make seeds.', 'Bees carry pollen from flower to flower.'], wow: 'Bright colours and sweet smells call the bees!' },
      older: { title: 'Flowers and pollen', text: ['Flowers make the seeds that can become new plants.', 'Insects carry **pollen** from flower to flower, and colour and scent help bring them in.'], wow: 'Some flowers do not need insects: the wind carries their pollen.' },
      words: { pollen: 'a fine powder that flowers need to make seeds' },
    },
    {
      pic: R.PIC_DANDELION, src: [2, 3],
      young: { title: 'Seeds travel', text: ['Seeds travel to new places.', 'Wind, water and animals carry them.'], wow: 'A dandelion seed has its own little parachute!' },
      older: { title: 'Seeds on the move', text: ['Seeds need to travel away from the parent plant, or they would compete with it for light and water.', 'Wind, water and animals all help with **seed dispersal**.'], wow: 'A coconut is a seed that can float across the sea.' },
      words: { 'seed dispersal': 'how seeds are spread to new places' },
    },
  ],
  tryAtHome: {
    young: 'Plant a bean in a clear jar with wet kitchen paper. Watch the root grow down!',
    older: 'Grow a bean in a clear jar against wet kitchen paper. Draw it every two days: which comes first, the root or the shoot?',
    grownUp: 'Keep the paper damp, not soaking. Seeds from packets can be coated, so wash hands afterwards.',
    pic: R.PIC_GERMINATE,
  },
  youngQuiz: [
    { q: 'Which part drinks water from the soil?', options: [{ label: 'The roots', pic: R.PIC_ROOTS }, { label: 'The flower', pic: R.PIC_FLOWER }], answer: 0, card: 1, evidence: 'They drink water from the soil' },
    { q: 'What do leaves need to make food?', options: [{ label: 'Sunlight', pic: P.PIC_SUN }, { label: 'The dark', pic: P.PIC_NIGHT }], answer: 0, card: 3, evidence: 'They need sunlight to do it' },
    { q: 'Who carries pollen from flower to flower?', options: [{ label: 'Bees', pic: R.PIC_BEE }, { label: 'Fish', pic: P.PIC_FISH }], answer: 0, card: 4, evidence: 'Bees carry pollen' },
    { q: 'Which seed has a little parachute?', options: [{ label: 'Dandelion', pic: R.PIC_DANDELION }, { label: 'Acorn', pic: R.PIC_ACORN }], answer: 0, card: 5, evidence: 'A dandelion seed has its own little parachute' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Which part of a plant anchors it in the ground?', options: ['The roots', 'The petals', 'The leaves'], answer: 0, card: 1, evidence: 'anchor the plant in the ground' },
    { kind: 'tf', q: 'The stem moves water to other parts of the plant.', answer: true, card: 2, evidence: 'it moves water, minerals and food to other parts of the plant' },
    { kind: 'pick', q: 'What is photosynthesis?', options: ['How a plant makes its food', 'How a seed travels', 'How roots hold on'], answer: 0, card: 3, evidence: 'Making food this way is called photosynthesis' },
    { kind: 'tf', q: 'Seeds grow best right next to their parent plant.', answer: false, card: 5, evidence: 'or they would compete with it for light and water' },
    { kind: 'order', q: 'Put the life of a plant in order.', steps: ['The seed takes in water', 'The root grows down', 'Leaves make food', 'The flower makes seeds'], cards: [0, 1, 3, 4], extra: { at: 2, step: 'The shoot grows up towards the light', card: 0 } },
  ],
};
