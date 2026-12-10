import type { DiscoveryPack } from '../types';
import * as Q from '../pics2';

export const magnets: DiscoveryPack = {
  id: 'magnets', title: 'Magnets', added: '2026-12-10', colour: '#E5484D', icon: Q.PIC_MAGNET,
  sources: [
    { site: 'Britannica Kids', title: 'Magnet and magnetism', url: 'https://kids.britannica.com/kids/article/Magnet-and-Magnetism/353411' },
    { site: 'Britannica Kids', title: 'Magnet and magnetism (students)', url: 'https://kids.britannica.com/students/article/magnet-and-magnetism/275612' },
  ],
  cards: [
    {
      pic: Q.PIC_MAGNET, src: [0, 1],
      young: { title: 'A magic pull', text: ['A magnet can pull some things to it.', 'It pulls things made of iron or steel.'], wow: 'A magnet can pick up a paper clip!' },
      older: { title: 'What magnets do', text: ['A magnet pulls strongly on things that contain iron, steel, nickel or cobalt.', 'This pull is called **attraction**.', 'Magnets do not pull on wood.'], wow: 'Iron, nickel and cobalt are the three metals magnets love most.' },
      words: { attraction: 'a pull towards something' },
    },
    {
      pic: Q.PIC_BAR_MAGNET, src: [0],
      young: { title: 'Two ends', text: ['A magnet has two ends.', 'One is north. One is south.'], wow: 'Cut a magnet in half and you get two magnets!' },
      older: { title: 'North and south poles', text: ['Every magnet has two ends, called **poles**: a north pole and a south pole.', 'If you cut a bar magnet in half, you get two smaller magnets, and each has its own north and south pole.'], wow: 'You can never make a magnet with only one pole.' },
      words: { poles: 'the two ends of a magnet' },
    },
    {
      pic: Q.PIC_REPEL, src: [0, 1],
      young: { title: 'Push and pull', text: ['North and south pull together.', 'North and north push apart!'], wow: 'Two magnets can push each other away!' },
      older: { title: 'Attract and repel', text: ['A north pole and a south pole attract each other.', 'Two north poles, or two south poles, push each other away. This is called **repelling**.'], wow: 'The rule is: like poles repel, unlike poles attract.' },
      words: { repelling: 'pushing away' },
    },
    {
      pic: Q.PIC_ATTRACT, src: [1],
      young: { title: 'No touching needed', text: ['A magnet can pull without touching.', 'Its pull reaches across a little gap.'], wow: 'It is like an invisible hand!' },
      older: { title: 'A force across a gap', text: ['Magnetism is a **force**, a push or a pull.', 'It can work across a gap, without the magnet touching the object.'], wow: 'Hold a magnet just above a paper clip and watch it lift without a touch!' },
      words: { force: 'a push or a pull' },
    },
    {
      pic: Q.PIC_COMPASS, src: [0],
      young: { title: 'Which way is north?', text: ['A compass has a magnet needle.', 'The needle points north.'], wow: 'The Earth acts like a giant magnet!' },
      older: { title: 'The compass', text: ['A **compass** needle is a small magnet that can spin freely.', "The Earth's magnetism pulls on it, so the needle points north."], wow: 'The Earth itself acts like a giant magnet!' },
      words: { compass: 'a tool that shows which way is north' },
    },
  ],
  tryAtHome: {
    young: 'Go on a magnet hunt! What sticks to the fridge magnet?',
    older: 'Go on a magnet hunt round the house. Test 10 things with a magnet and sort them: does the magnet pull it, or not?',
    grownUp: 'Keep magnets away from phones, cards and screens. Small magnets must never be swallowed, so keep them away from little ones.',
    pic: Q.PIC_MAGNET,
  },
  youngQuiz: [
    { q: 'What does a magnet pull?', options: [{ label: 'A paper clip', pic: Q.PIC_PAPERCLIP }, { label: 'A wooden block', pic: Q.PIC_WOOD }], answer: 0, card: 0, evidence: 'pick up a paper clip' },
    { q: 'What are the two ends of a magnet?', options: [{ label: 'North and south', pic: Q.PIC_BAR_MAGNET }, { label: 'Up and down', pic: Q.PIC_KITE }], answer: 0, card: 1, evidence: 'One is north. One is south.' },
    { q: 'What happens when north meets north?', options: [{ label: 'They push apart', pic: Q.PIC_REPEL }, { label: 'They pull together', pic: Q.PIC_ATTRACT }], answer: 0, card: 2, evidence: 'North and north push apart' },
    { q: 'Which way does a compass needle point?', options: [{ label: 'North', pic: Q.PIC_COMPASS }, { label: 'At the Sun', pic: Q.PIC_SUN_SAFE }], answer: 0, card: 4, evidence: 'The needle points north' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Which of these will a magnet pull?', options: ['An iron nail', 'A wooden spoon', 'A paper bag'], answer: 0, card: 0, evidence: 'contain iron, steel, nickel or cobalt' },
    { kind: 'tf', q: 'If you cut a bar magnet in half, each half has a north and a south pole.', answer: true, card: 1, evidence: 'each has its own north and south pole' },
    { kind: 'pick', q: 'What happens when two south poles meet?', options: ['They repel', 'They attract', 'Nothing at all'], answer: 0, card: 2, evidence: 'push each other away' },
    { kind: 'tf', q: 'A magnet has to touch something to pull it.', answer: false, card: 3, evidence: 'without the magnet touching the object' },
    { kind: 'pick', q: 'Why does a compass needle point north?', options: ["The Earth's magnetism pulls on it", 'The wind blows it', 'It follows the Sun'], answer: 0, card: 4, evidence: "the earth's magnetism pulls on it" },
  ],
};
