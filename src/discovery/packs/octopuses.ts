import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const octopuses: DiscoveryPack = {
  id: 'octopuses', title: 'Octopuses', added: '2026-12-09', colour: '#F2729B', icon: P.PIC_OCTOPUS,
  sources: [
    { site: 'Britannica Kids', title: 'Octopus', url: 'https://kids.britannica.com/kids/article/octopus/353559' },
    { site: 'Natural History Museum', title: 'Octopuses keep surprising us', url: 'https://www.nhm.ac.uk/discover/octopuses-keep-surprising-us-here-are-eight-examples-how.html' },
    { site: 'National Geographic Kids', title: 'Octopus facts for kids', url: 'https://www.natgeokids.com/au/discover/animals/sea-life/octopus-facts/' },
    { site: 'Britannica Kids', title: 'Octopus (students)', url: 'https://kids.britannica.com/students/article/octopus/276161' },
  ],
  cards: [
    {
      pic: P.PIC_OCTOPUS, src: [0, 3],
      young: { title: 'Eight arms', text: ['An octopus lives in the sea.', 'It has eight long arms.'], wow: '"Octo" means eight!' },
      older: { title: 'Eight arms', text: ['Octopuses are sea animals with a soft body and eight arms.', 'Each arm is covered in **suckers** that grip and hold.'], wow: 'The word "octopus" means "eight feet".' },
      words: { suckers: 'round cups that stick to things' },
    },
    {
      pic: P.PIC_THREE_HEARTS, src: [2, 1],
      young: { title: 'Three hearts!', text: ['You have one heart.', 'An octopus has three hearts!'], wow: 'Its blood is blue!' },
      older: { title: 'Three hearts', text: ['An octopus has three hearts.', 'Two pump blood through its **gills**, and one pumps blood around the rest of its body.'], wow: "An octopus's blood is blue!" },
      words: { gills: 'parts that let sea animals breathe underwater' },
    },
    {
      pic: P.PIC_INK, src: [3, 0],
      young: { title: 'Squirt and hide', text: ['A scared octopus squirts dark ink.', 'Then it swims away to hide.'], wow: 'The ink makes a cloud in the water.' },
      older: { title: 'Ink clouds', text: ['When an octopus is in danger, it squirts a cloud of dark **ink**.', 'The ink hides it while it makes a quick escape.'], wow: 'Some octopus ink can even stop an attacker smelling properly!' },
      words: { ink: 'a dark liquid' },
    },
    {
      pic: P.PIC_SQUEEZE, src: [0, 3],
      young: { title: 'Squishy squeezer', text: ['An octopus has no bones.', 'It can squeeze through tiny gaps!'], wow: 'It can hide in little cracks in rocks.' },
      older: { title: 'No bones', text: ['Octopuses have no bones, so their bodies are soft and squishy.', 'This means they can squeeze through very small gaps and hide in tiny spaces.'], wow: 'Octopuses often hide in cracks between rocks.' },
    },
    {
      pic: P.PIC_OCTO_COLOUR, src: [1, 0],
      young: { title: 'Colour change', text: ['An octopus can change colour.', 'It can match the rocks around it.'], wow: 'It can change in the blink of an eye!' },
      older: { title: 'Clever colour changers', text: ['Octopuses can change the colour of their skin in a flash, to blend in with rocks and sand.', 'Each arm also has its own group of **nerves**, a bit like a mini brain.'], wow: 'Each arm can work almost on its own!' },
      words: { nerves: 'tiny threads that carry messages around the body' },
    },
  ],
  tryAtHome: {
    young: 'Make an octopus! Draw a body, then count out eight arms.',
    older: 'Make a paper octopus with eight arms. Then try a sucker challenge: can you pick up a small toy using just a cup?',
    pic: P.PIC_PENCIL,
  },
  youngQuiz: [
    { q: 'How many arms does an octopus have?', options: [{ label: 'Eight', pic: P.numberPic('8') }, { label: 'Two', pic: P.numberPic('2') }, { label: 'Four', pic: P.numberPic('4') }], answer: 0, card: 0, evidence: 'eight long arms' },
    { q: 'How many hearts does an octopus have?', options: [{ label: 'Three', pic: P.PIC_THREE_HEARTS }, { label: 'One', pic: P.PIC_HEART }], answer: 0, card: 1, evidence: 'three hearts' },
    { q: 'What does a scared octopus squirt?', options: [{ label: 'Dark ink', pic: P.PIC_INK }, { label: 'Sunshine', pic: P.PIC_SUN }, { label: 'Rainbows', pic: P.PIC_COLOURS }], answer: 0, card: 2, evidence: 'squirts dark ink' },
    { q: 'Does an octopus have bones?', options: [{ label: 'No bones at all', pic: P.PIC_SQUEEZE }, { label: 'Lots of bones', pic: P.PIC_BONE }], answer: 0, card: 3, evidence: 'has no bones' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'How many hearts does an octopus have?', options: ['One', 'Two', 'Three', 'Eight'], answer: 2, card: 1, evidence: 'three hearts' },
    { kind: 'tf', q: 'Octopus blood is blue.', answer: true, card: 1, evidence: 'blood is blue' },
    { kind: 'pick', q: 'Why does an octopus squirt ink?', options: ['To hide and escape', 'To colour the sea', 'To write its name'], answer: 0, card: 2, evidence: 'the ink hides it' },
    { kind: 'tf', q: 'Octopuses have lots of bones.', answer: false, card: 3, evidence: 'have no bones' },
    { kind: 'pick', q: "What are an octopus's suckers for?", options: ['Gripping and holding', 'Breathing', 'Seeing'], answer: 0, card: 0, evidence: 'grip and hold' },
  ],
};
