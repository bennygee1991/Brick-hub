import type { DiscoveryPack } from '../types';
import * as R from '../pics3';
import * as S from '../pics5';

export const beeAndFlower: DiscoveryPack = {
  id: 'bee-and-flower', title: 'Bee and Flower', added: '2026-12-25', colour: '#FFD84D', icon: S.PIC_POLLEN_BEE,
  sources: [
    { site: 'Natural History Museum', title: 'Seven insect heroes of pollination', url: 'https://www.nhm.ac.uk/discover/insect-pollination.html' },
    { site: 'Natural History Museum', title: 'What is honey and why do bees make it?', url: 'https://www.nhm.ac.uk/discover/what-is-honey.html' },
    { site: 'RHS', title: 'Bees in your garden', url: 'https://www.rhs.org.uk/wildlife/garden-bees' },
    { site: 'National Geographic Kids', title: '10 facts about honey bees', url: 'https://www.natgeokids.com/au/discover/animals/insects/honey-bees/' },
  ],
  cards: [
    {
      pic: S.PIC_NECTAR, src: [1, 2, 3],
      young: { title: 'A sweet drink', text: ['Flowers make a sweet drink called nectar.', 'Bees love it!'], wow: 'Some petals have stripes that show bees the way!' },
      older: { title: 'A sweet drink', text: ['Flowers make a sweet liquid called **nectar**, which gives bees energy.', 'A bee sips it up with a long tongue shaped like a tube.'], wow: 'Some petals have stripes that point the way to the nectar.' },
      words: { nectar: 'the sweet liquid inside a flower' },
    },
    {
      pic: S.PIC_POLLEN_BEE, src: [0],
      young: { title: 'Yellow dust', text: ['Flowers have yellow dust called pollen.', 'It sticks to the furry bee!'], wow: 'Bumblebees have little pollen baskets on their legs!' },
      older: { title: 'Yellow dust', text: ['**Pollen** is a fine dust made by a flower.', 'It sticks to a bumblebee\'s hairy body, and the bee combs it into baskets on its legs.'], wow: 'A bumblebee can buzz so hard that it shakes the pollen loose from the flower.' },
      words: { Pollen: 'fine dust from a flower that helps to make seeds' },
    },
    {
      pic: R.PIC_BEE, src: [0, 1],
      young: { title: 'Flower to flower', text: ['The bee flies to the next flower.', 'Some pollen rubs off. Well done, bee!'], wow: 'A honeybee can visit 2,000 flowers in a day!' },
      older: { title: 'Pollination', text: ['When the bee visits the next flower, some of the pollen rubs off.', 'Moving pollen from flower to flower is called **pollination**.'], wow: 'A honeybee can visit up to 2,000 flowers in one day!' },
      words: { pollination: 'moving pollen from one flower to another so that seeds can grow' },
    },
    {
      pic: S.PIC_APPLE_SEEDS, src: [0],
      young: { title: 'Seeds and fruit', text: ['Now the flower can make seeds.', 'An apple grows round the seeds!'], wow: 'No insects? Then no apples!' },
      older: { title: 'Seeds and fruit', text: ['After pollination, a flower can make seeds, and a fruit may grow around them.', 'Apple trees need insects to visit their flowers before they can make apples.'], wow: 'The seeds can grow into new plants, and then it all starts again.' },
    },
    {
      pic: R.PIC_HONEY, src: [1, 3],
      young: { title: 'Honey', text: ['Honeybees take nectar home.', 'They turn it into honey.'], wow: 'Bees flap their wings to dry the honey.' },
      older: { title: 'Honey', text: ['Honeybees carry nectar home and turn it into honey.', 'They fan it with their wings to dry it, then seal it in with wax.'], wow: 'Butterflies, moths, beetles and hoverflies help with pollination too.' },
    },
  ],
  tryAtHome: {
    young: 'Sit by some flowers. Can you spot a bee? Just look, do not touch!',
    older: 'Bee watch: on a warm day, sit near some flowers for ten minutes. Tally how many bees come. Which colour flowers do they like best?',
    grownUp: 'Keep a little way back, and stay calm if a bee comes close.',
    pic: R.PIC_FLOWER,
  },
  youngQuiz: [
    { q: 'What sweet drink do bees love?', options: [{ label: 'Nectar', pic: S.PIC_NECTAR }, { label: 'Milk', pic: S.PIC_MILK }], answer: 0, card: 0, evidence: 'a sweet drink called nectar' },
    { q: 'What sticks to the furry bee?', options: [{ label: 'Snow', pic: R.PIC_ICE }, { label: 'Pollen', pic: S.PIC_POLLEN_BEE }], answer: 1, card: 1, evidence: 'dust called pollen' },
    { q: 'What do honeybees make?', options: [{ label: 'Honey', pic: R.PIC_HONEY }, { label: 'Cheese', pic: S.PIC_CHEESE }], answer: 0, card: 4, evidence: 'turn it into honey' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'What is moving pollen from flower to flower called?', options: ['Pollination', 'Migration', 'Digestion'], answer: 0, card: 2, evidence: 'is called pollination' },
    { kind: 'tf', q: 'Apple trees need insects to visit their flowers.', answer: true, card: 3, evidence: 'Apple trees need insects to visit their flowers' },
    { kind: 'pick', q: 'Where does a bumblebee carry its pollen?', options: ['In baskets on its legs', 'Under its wings', 'In a hole in a tree'], answer: 0, card: 1, evidence: 'baskets on its legs' },
    { kind: 'order', q: 'Put it in order, from the flower to the fruit.', steps: ['A bee comes to drink nectar', 'Pollen sticks to the bee', 'Pollen rubs off on the next flower', 'Seeds and fruit grow'], cards: [0, 1, 2, 3], extra: { at: 4, step: 'The seeds grow into new plants', card: 3 } },
    { kind: 'tf', q: 'Only bees can help with pollination.', answer: false, card: 4, evidence: 'Butterflies, moths, beetles and hoverflies help with pollination too' },
  ],
};
