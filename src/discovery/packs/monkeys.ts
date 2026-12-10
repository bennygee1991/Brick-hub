import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const monkeys: DiscoveryPack = {
  id: 'monkeys', title: 'Monkeys', added: '2026-12-09', colour: '#B5764A', icon: P.PIC_MONKEY,
  sources: [
    { site: 'Britannica Kids', title: 'Monkey', url: 'https://kids.britannica.com/kids/article/monkey/353485' },
    { site: 'Britannica Kids', title: 'Monkey (students)', url: 'https://kids.britannica.com/students/article/monkey/312546' },
    { site: 'Britannica Kids', title: 'Spider monkey', url: 'https://kids.britannica.com/students/article/spider-monkey/600409' },
    { site: 'Britannica Kids', title: 'Ape', url: 'https://kids.britannica.com/kids/article/ape/352765' },
  ],
  cards: [
    {
      pic: P.PIC_JUNGLE, src: [0, 1],
      young: { title: 'Meet the monkeys', text: ['Monkeys live in warm forests.', 'They are great climbers.'], wow: 'Monkeys grip branches with their hands and feet!' },
      older: { title: 'Where monkeys live', text: ['There are lots of different kinds of monkey.', 'Most live in warm **tropical** forests in Africa, Asia, and Central and South America.'], wow: 'Monkeys grip branches with their hands and their feet.' },
      words: { tropical: 'hot and wet, near the middle of the Earth' },
    },
    {
      pic: P.PIC_TROOP, src: [1],
      young: { title: 'Monkey families', text: ['Monkeys live in groups.', 'A group of monkeys is called a troop.'], wow: 'Some troops have hundreds of monkeys!' },
      older: { title: 'Living together', text: ['Almost all monkeys live in groups called **troops**.', 'A troop is usually made up of several mothers and their babies, with one or more males.'], wow: 'Squirrel monkeys can live in troops of up to 500!' },
      words: { troops: 'groups of monkeys that live together' },
    },
    {
      pic: P.PIC_MONKEY_TAIL, src: [1, 2],
      young: { title: 'Tails!', text: ['Every monkey has a tail.', 'Some monkeys can hang by their tail!'], wow: "A spider monkey's tail is like an extra hand." },
      older: { title: 'Terrific tails', text: ['Every monkey has a tail, even if it is just a tiny stump.', 'Some monkeys, like spider monkeys, have a **prehensile** tail that can hold on to things.'], wow: 'A spider monkey can hang from a branch by its tail alone!' },
      words: { prehensile: 'able to grab and hold, like a hand' },
    },
    {
      pic: P.PIC_APE, src: [0, 1, 3],
      young: { title: 'Monkey or ape?', text: ['Apes, like gorillas, have no tail.', 'Monkeys do have tails.'], wow: 'That is an easy way to tell them apart!' },
      older: { title: 'Monkey or ape?', text: ['Monkeys and apes both belong to a group of animals called **primates**.', "The easiest way to tell them apart is the tail: monkeys have one and apes don't.", 'Gorillas, chimpanzees, orangutans and gibbons are all apes.'], wow: 'Gorillas and chimpanzees are apes, not monkeys!' },
      words: { primates: 'a group of animals that includes monkeys, apes and people' },
    },
    {
      pic: P.PIC_BANANA, src: [0],
      young: { title: 'Lunch time', text: ['Monkeys eat fruit and leaves.', 'Some eat insects too.'], wow: 'Monkeys use their fingers to pick their food.' },
      older: { title: "What's for dinner?", text: ['Most monkeys eat fruit, leaves, seeds and flowers.', "Some also eat insects and birds' eggs."], wow: 'Many monkeys have thumbs, just like you!' },
    },
  ],
  tryAtHome: {
    young: 'Play Monkey Says! Copy a grown-up: climb, jump and swing your arms like a monkey.',
    older: 'Go on a monkey hunt in a book or at a zoo. How many kinds of monkey can you find? Which ones have the longest tails?',
    grownUp: 'Clear a safe space for jumping.',
    pic: P.PIC_BINOCULARS,
  },
  youngQuiz: [
    { q: 'Which one has a tail: a monkey or an ape?', options: [{ label: 'A monkey', pic: P.PIC_MONKEY_TAIL }, { label: 'An ape', pic: P.PIC_APE }], answer: 0, card: 3, evidence: 'monkeys do have tails' },
    { q: 'What do monkeys like to eat?', options: [{ label: 'Fruit', pic: P.PIC_BANANA }, { label: 'Rocks', pic: P.PIC_ROCK }, { label: 'Snow', pic: P.PIC_SNOW }], answer: 0, card: 4, evidence: 'eat fruit' },
    { q: 'Do monkeys live in groups, or all alone?', options: [{ label: 'In groups', pic: P.PIC_TROOP }, { label: 'All alone', pic: P.PIC_MONKEY }], answer: 0, card: 1, evidence: 'live in groups' },
    { q: 'What can some monkeys hang by?', options: [{ label: 'Their tail', pic: P.PIC_MONKEY_TAIL }, { label: 'Their ears', pic: P.PIC_EAR }, { label: 'Their nose', pic: P.PIC_NOSE }], answer: 0, card: 2, evidence: 'hang by their tail' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'What is a group of monkeys called?', options: ['A herd', 'A troop', 'A flock', 'A pack'], answer: 1, card: 1, evidence: 'called troops' },
    { kind: 'tf', q: 'Apes have long tails.', answer: false, card: 3, evidence: "apes don't" },
    { kind: 'pick', q: 'What does "prehensile" mean?', options: ['Able to grab and hold', 'Very fluffy', 'Very short'], answer: 0, card: 2, evidence: 'hold on to things' },
    { kind: 'tf', q: 'Some monkeys eat insects.', answer: true, card: 4, evidence: 'eat insects' },
    { kind: 'pick', q: 'Where do most monkeys live?', options: ['Warm tropical forests', 'Icy mountains', 'Deserts with no trees'], answer: 0, card: 0, evidence: 'tropical forests' },
  ],
};
