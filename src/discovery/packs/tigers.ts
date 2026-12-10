import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const tigers: DiscoveryPack = {
  id: 'tigers', title: 'Tigers', added: '2026-12-09', colour: '#F28C28', icon: P.PIC_TIGER,
  sources: [
    { site: 'Britannica Kids', title: 'Tiger', url: 'https://kids.britannica.com/kids/article/tiger/353858' },
    { site: 'National Geographic Kids', title: '10 terrific tiger facts', url: 'https://www.natgeokids.com/uk/discover/animals/general-animals/10-tiger-facts/' },
    { site: 'Britannica Kids', title: 'Tiger (students)', url: 'https://kids.britannica.com/students/article/tiger/277356' },
  ],
  cards: [
    {
      pic: P.PIC_TIGER, src: [0, 1],
      young: { title: 'The biggest cat', text: ['Tigers are the biggest wild cats in the world.', 'They are orange with black stripes.'], wow: 'A tiger is a giant cousin of a pet cat!' },
      older: { title: 'Big cats', text: ['Tigers are the largest wild cats in the world.', 'Their fur is orange or deep yellow on the back and white on the **belly**.'], wow: 'A tiger can run at up to 65 kilometres an hour. That is faster than a car driving through town!' },
      words: { belly: 'the tummy' },
    },
    {
      pic: P.PIC_STRIPES, src: [2, 1],
      young: { title: 'Every tiger is different', text: ['Every tiger has its own stripes.', 'No two tigers look the same.', 'Stripes help tigers hide in long grass.'], wow: 'Your fingerprints are just as special!' },
      older: { title: 'Stripy coats', text: ['Tigers have dark stripes on their head, body and legs, and black rings on their tail.', "Every tiger's stripe **pattern** is different, just like your fingerprints.", 'The stripes help a tiger hide in tall grass and reeds while it creeps up on its **prey**.'], wow: 'No two tigers in the world have the same stripes!' },
      words: { pattern: 'shapes that are arranged in a special way', prey: 'an animal that is hunted for food' },
    },
    {
      pic: P.PIC_TIGER_SWIM, src: [2, 0],
      young: { title: 'Tigers love water', text: ['Most cats do not like water.', 'But tigers are great swimmers!'], wow: 'Tigers can swim across wide rivers!' },
      older: { title: 'Super swimmers', text: ['Unlike most cats, tigers like water and are very good swimmers.', 'They have partly **webbed** toes and happily cross rivers.'], wow: 'Tigers can swim across wide rivers!' },
      words: { webbed: "joined by skin, like a duck's feet" },
    },
    {
      pic: P.PIC_TIGER_CUBS, src: [0, 2],
      young: { title: 'Baby tigers', text: ['Baby tigers are called cubs.', 'Their mum looks after them for about two years.'], wow: 'Cubs are born with their eyes shut!' },
      older: { title: 'Cubs', text: ['A mother tiger usually has two or three **cubs** at a time.', 'Cubs are born blind, and their mother looks after them for about two years.'], wow: "Tiger cubs can't see at all when they are first born." },
      words: { cubs: 'baby tigers' },
    },
    {
      pic: P.PIC_SHIELD, src: [0],
      young: { title: 'Keeping tigers safe', text: ['There are not many tigers left.', 'People are working hard to keep them safe.'], wow: 'Many countries have rules to protect tigers.' },
      older: { title: 'Protecting tigers', text: ['Tigers are **endangered**, which means there are not many left in the wild.', 'Many countries now have laws to protect tigers.'], wow: 'Lots of people around the world are working to keep tigers safe.' },
      words: { endangered: 'in danger of dying out' },
    },
  ],
  tryAtHome: {
    young: 'Draw a tiger and give it your very own stripes!',
    older: 'Design your own tiger! Draw a tiger and give it a stripe pattern nobody else has. Then compare it with someone else\'s.',
    pic: P.PIC_PENCIL,
  },
  youngQuiz: [
    { q: 'What does a tiger have on its fur?', options: [{ label: 'Stripes', pic: P.PIC_STRIPES }, { label: 'Spots', pic: P.PIC_SPOTS }, { label: 'Stars', pic: P.PIC_STARS_PATTERN }], answer: 0, card: 0, evidence: 'black stripes' },
    { q: 'What are baby tigers called?', options: [{ label: 'Cubs', pic: P.PIC_TIGER_CUBS }, { label: 'Chicks', pic: P.PIC_CHICK }], answer: 0, card: 3, evidence: 'called cubs' },
    { q: 'Can tigers swim?', options: [{ label: 'Yes, they love water!', pic: P.PIC_TIGER_SWIM }, { label: 'No, never', pic: P.PIC_ROCK }], answer: 0, card: 2, evidence: 'great swimmers' },
    { q: 'Do all tigers have the same stripes?', options: [{ label: 'No, every tiger is different', pic: P.PIC_STRIPES }, { label: 'Yes, all the same', pic: P.PIC_SPOTS }], answer: 0, card: 1, evidence: 'its own stripes' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'What are the largest wild cats in the world?', options: ['Lions', 'Tigers', 'Cheetahs', 'Leopards'], answer: 1, card: 0, evidence: 'tigers are the largest wild cats' },
    { kind: 'tf', q: 'Every tiger has exactly the same stripe pattern.', answer: false, card: 1, evidence: 'is different' },
    { kind: 'tf', q: 'Tigers are good swimmers.', answer: true, card: 2, evidence: 'very good swimmers' },
    { kind: 'pick', q: 'How long does a mother tiger look after her cubs?', options: ['About two weeks', 'About two years', 'About twenty years'], answer: 1, card: 3, evidence: 'about two years' },
    { kind: 'pick', q: 'What does "endangered" mean?', options: ['In danger of dying out', 'Very angry', 'Very fast'], answer: 0, card: 4, evidence: 'not many left in the wild' },
  ],
};
