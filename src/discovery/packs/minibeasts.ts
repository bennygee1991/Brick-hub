import type { DiscoveryPack } from '../types';
import * as S from '../pics5';

export const minibeasts: DiscoveryPack = {
  id: 'minibeasts', title: 'Minibeasts', added: '2026-12-25', colour: '#E5484D', icon: S.PIC_LADYBIRD6,
  sources: [
    { site: 'Natural History Museum', title: 'Classification exploration', url: 'https://www.nhm.ac.uk/schools/teaching-resources/key-stage-2/life-cycles-habitats-and-classification/practical-activity-classification-exploration.html' },
    { site: 'National Geographic Kids', title: 'Ladybird facts', url: 'https://www.natgeokids.com/uk/discover/animals/insects/ladybird-facts/' },
    { site: 'Natural History Museum', title: 'For the love of snails and slugs', url: 'https://www.nhm.ac.uk/discover/snails-and-slugs.html' },
    { site: 'Natural History Museum', title: 'Spider webs', url: 'https://www.nhm.ac.uk/discover/spider-webs.html' },
    { site: 'Natural History Museum', title: 'Summon the worms', url: 'https://www.nhm.ac.uk/schools/teaching-resources/key-stage-2/rocks-fossils-and-dinosaurs/soil-experiment-summon-the-worms.html' },
    { site: 'Natural History Museum', title: 'How to make a pitfall trap', url: 'https://www.nhm.ac.uk/discover/how-to-make-pitfall-trap-to-catch-insects.html' },
    { site: 'RHS', title: 'Slugs and snails', url: 'https://www.rhs.org.uk/biodiversity/slugs-and-snails' },
  ],
  cards: [
    {
      pic: S.PIC_LADYBIRD6, src: [1, 0],
      young: { title: 'Ladybird', text: ['A ladybird has six legs.', 'It is an insect.'], wow: 'Its red coat tells birds: I taste yucky!' },
      older: { title: 'Ladybird', text: ['A ladybird has six short legs, so it is an **insect**.', 'Its bright colours warn birds that it tastes horrid.'], wow: 'One seven-spot ladybird can eat more than 5,000 greenfly in its life!' },
      words: { insect: 'a small animal with six legs' },
    },
    {
      pic: S.PIC_SPIDER, src: [0, 3],
      young: { title: 'Spider', text: ['A spider has eight legs.', 'It can spin a web of silk.'], wow: 'Webs sparkle on a misty morning!' },
      older: { title: 'Spider', text: ['A spider has eight legs, so it is not an insect. It is an **arachnid**.', 'Many spiders spin webs of silk to catch their food.'], wow: 'The round webs you see are built like the spokes of a bicycle wheel.' },
      words: { arachnid: 'an animal with eight legs, like a spider' },
    },
    {
      pic: S.PIC_SNAIL, src: [2, 0, 6],
      young: { title: 'Snail', text: ['A snail has no legs at all.', 'It slides along on slime.'], wow: 'It can hide inside its own shell!' },
      older: { title: 'Snail', text: ['A snail has no legs. It glides along on one big **foot**, over a trail of slime.', 'When it is scared, it pulls back inside its shell.'], wow: 'Its eyes are on the tips of its two longest feelers, called tentacles.' },
      words: { foot: 'the long, flat part underneath a snail that it moves on' },
    },
    {
      pic: S.PIC_WORM, src: [0, 4],
      young: { title: 'Worm', text: ['A worm has no legs and no eyes.', 'It eats old leaves.'], wow: 'Worms help plants to grow!' },
      older: { title: 'Earthworm', text: ['An earthworm has no legs and no eyes, and its body is made of little rings.', 'It eats dead leaves, and its droppings feed the soil.'], wow: 'There are more than 25 kinds of earthworm in the UK.' },
    },
    {
      pic: S.PIC_WOODLOUSE, src: [5, 0],
      young: { title: 'Woodlouse', text: ['A woodlouse has fourteen legs!', 'It lives under logs.'], wow: 'A woodlouse eats old wood. Munch!' },
      older: { title: 'Woodlouse', text: ['A common woodlouse has seven pairs of legs. That makes fourteen!', 'It is a **crustacean**, so its cousins are crabs and shrimps.'], wow: 'Woodlice help to clear up the garden by eating rotting wood.' },
      words: { crustacean: 'an animal with a hard coat and lots of legs, like a crab' },
    },
  ],
  tryAtHome: {
    young: 'Look under a stone with a grown-up. Who lives there? Put it back gently!',
    older: 'Go on a minibeast hunt. Lift a stone or a log, count the legs you see, and put it back just how it was. Minibeasts live there!',
    grownUp: 'Wash hands afterwards.',
    pic: S.PIC_LOG,
  },
  youngQuiz: [
    { q: 'Who has eight legs?', options: [{ label: 'Spider', pic: S.PIC_SPIDER }, { label: 'Ladybird', pic: S.PIC_LADYBIRD6 }], answer: 0, card: 1, evidence: 'A spider has eight legs' },
    { q: 'Who hides inside a shell?', options: [{ label: 'Worm', pic: S.PIC_WORM }, { label: 'Snail', pic: S.PIC_SNAIL }], answer: 1, card: 2, evidence: 'It can hide inside its own shell' },
    { q: 'Who eats old leaves?', options: [{ label: 'Worm', pic: S.PIC_WORM }, { label: 'Spider', pic: S.PIC_SPIDER }], answer: 0, card: 3, evidence: 'It eats old leaves' },
  ],
  olderQuiz: [
    { kind: 'tf', q: 'A spider is an insect.', answer: false, card: 1, evidence: 'so it is not an insect' },
    { kind: 'pick', q: 'How many legs does an insect have?', options: ['Six', 'Eight', 'Fourteen'], answer: 0, card: 0, evidence: 'has six short legs, so it is an insect' },
    { kind: 'pick', q: 'Where are a snail\'s eyes?', options: ['On the tips of its tentacles', 'On its shell', 'Under its foot'], answer: 0, card: 2, evidence: 'eyes are on the tips of its two longest feelers' },
    { kind: 'tf', q: 'An earthworm has no eyes.', answer: true, card: 3, evidence: 'no legs and no eyes' },
    { kind: 'pick', q: 'Which animal is a cousin of the woodlouse?', options: ['A crab', 'A bee', 'A snail'], answer: 0, card: 4, evidence: 'its cousins are crabs' },
  ],
};
