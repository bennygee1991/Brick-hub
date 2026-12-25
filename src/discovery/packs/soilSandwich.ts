import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as R from '../pics3';
import * as S from '../pics5';

export const soilSandwich: DiscoveryPack = {
  id: 'soil-sandwich', title: 'Soil Sandwich', added: '2026-12-25', colour: '#A86B3C', icon: S.PIC_SOIL_JAR,
  sources: [
    { site: 'Natural History Museum', title: 'Life in soil', url: 'https://www.nhm.ac.uk/discover/life-in-soil.html' },
    { site: 'RHS', title: 'Under your feet discovery trail', url: 'https://www.rhs.org.uk/gardens/pdf/wisley/wisley-under-your-feet-trail.pdf' },
    { site: 'Natural History Museum', title: 'Summon the worms', url: 'https://www.nhm.ac.uk/schools/teaching-resources/key-stage-2/rocks-fossils-and-dinosaurs/soil-experiment-summon-the-worms.html' },
    { site: 'RHS', title: 'Worm facts for schools', url: 'https://www.rhs.org.uk/education-learning/school-gardening/resources/curriculum-linked/worm-facts' },
  ],
  cards: [
    {
      pic: S.PIC_ROCK_BITS, src: [0],
      young: { title: 'What is soil?', text: ['Soil is made of tiny bits of rock.', 'It has old leaves in it too.'], wow: 'There is air and water hiding in soil!' },
      older: { title: 'What is soil?', text: ['Soil is a mixture of tiny grains of rock, dead plants, air and water.', 'Wind, water and ice slowly break big rocks into little bits. This is called **weathering**.'], wow: 'A teaspoon of soil has more tiny living things in it than there are people on Earth!' },
      words: { weathering: 'when wind, water and ice slowly break rock into bits' },
    },
    {
      pic: S.PIC_OLD_LEAVES, src: [1],
      young: { title: 'The top layer', text: ['Old leaves fall on the ground.', 'They rot and turn into food for plants.'], wow: 'Old leaves help new plants to grow!' },
      older: { title: 'The top layer: humus', text: ['The top layer is dark **humus**, made mostly of rotting leaves.', 'It is full of goodness that helps plants to grow.'], wow: 'All the layers of a deep soil can take thousands of years to form.' },
      words: { humus: 'dark, crumbly soil made from rotted plants' },
    },
    {
      pic: S.PIC_TOPSOIL, src: [1, 0],
      young: { title: 'Topsoil', text: ['Next comes topsoil.', 'Roots and worms live here.'], wow: 'It is busy down there!' },
      older: { title: 'Topsoil', text: ['Under the humus is **topsoil**, a mix of rotted plants and minerals from rock.', 'Most roots and most underground creatures live here.'], wow: 'Most topsoil is only a few inches deep, so we must look after it.' },
      words: { topsoil: 'the dark layer of soil where most roots grow' },
    },
    {
      pic: S.PIC_SUBSOIL, src: [1, 0],
      young: { title: 'Deep down', text: ['Under that is paler soil with stones.', 'Right at the bottom is hard rock.'], wow: 'There is rock under your feet right now!' },
      older: { title: 'Deep down', text: ['Next is the **subsoil**, which is paler and has fewer living things.', 'Below it is broken rock, and at the very bottom is solid **bedrock**.'], wow: 'Rain carries minerals from the topsoil down into the subsoil.' },
      words: { subsoil: 'the paler layer under the topsoil', bedrock: 'the solid rock under all the soil' },
    },
    {
      pic: S.PIC_WORM, src: [2, 3],
      young: { title: 'Clever worms', text: ['Worms pull leaves down into the soil.', 'They make tunnels as they go.'], wow: 'Worms are the best gardeners!' },
      older: { title: 'Worms at work', text: ['Earthworms pull dead leaves down into the soil and eat them.', 'Their tunnels let air in and help the rain to drain away.'], wow: 'Worm droppings are called casts, and they are very good for plants.' },
    },
  ],
  tryAtHome: {
    young: 'Put some soil and water in a jar. Shake it! Watch what happens.',
    older: 'Shake it: half fill a jar with garden soil, top it up with water, put the lid on and shake. Leave it for a day. Can you see any layers?',
    grownUp: 'Use a plastic jar with a tight lid, and wash hands afterwards.',
    pic: S.PIC_SOIL_JAR,
  },
  youngQuiz: [
    { q: 'What is soil made of?', options: [{ label: 'Bits of rock', pic: S.PIC_ROCK_BITS }, { label: 'Chocolate cake', pic: R.PIC_CAKE }], answer: 0, card: 0, evidence: 'Soil is made of tiny bits of rock' },
    { q: 'Who makes tunnels in the soil?', options: [{ label: 'Fish', pic: P.PIC_FISH }, { label: 'Worms', pic: S.PIC_WORM }], answer: 1, card: 4, evidence: 'They make tunnels as they go' },
    { q: 'What is right at the bottom?', options: [{ label: 'Hard rock', pic: S.PIC_BEDROCK }, { label: 'Old leaves', pic: S.PIC_OLD_LEAVES }], answer: 0, card: 3, evidence: 'Right at the bottom is hard rock' },
  ],
  olderQuiz: [
    { kind: 'order', q: 'Put the layers in order, from the top to the bottom.', steps: ['Humus', 'Topsoil', 'Subsoil', 'Bedrock'], cards: [1, 2, 3, 3], extra: { at: 3, step: 'Broken rock', card: 3 } },
    { kind: 'pick', q: 'What is humus mostly made of?', options: ['Rotting leaves', 'Big stones', 'Plastic'], answer: 0, card: 1, evidence: 'made mostly of rotting leaves' },
    { kind: 'tf', q: 'Worm tunnels let air into the soil.', answer: true, card: 4, evidence: 'Their tunnels let air in' },
    { kind: 'pick', q: 'Where do most roots grow?', options: ['In the topsoil', 'In the bedrock', 'On top of the leaves'], answer: 0, card: 2, evidence: 'Most roots and most underground creatures live here' },
    { kind: 'tf', q: 'Weathering breaks big rocks into little bits.', answer: true, card: 0, evidence: 'break big rocks into little bits' },
  ],
};
