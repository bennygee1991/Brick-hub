import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as S from '../pics5';

export const seasons: DiscoveryPack = {
  id: 'seasons', title: 'The Seasons', added: '2026-12-25', colour: '#F5A524', icon: S.PIC_SEASONS,
  sources: [
    { site: 'Met Office', title: 'Our seasons', url: 'https://weather.metoffice.gov.uk/learn-about/met-office-for-schools/other-content/other-resources/our-seasons' },
    { site: 'RHS', title: 'Deciduous trees', url: 'https://www.rhs.org.uk/plants/types/trees/deciduous' },
    { site: 'Met Office', title: 'Why do we have seasons?', url: 'https://www.metoffice.gov.uk/blog/2025/why-do-we-have-seasons' },
  ],
  cards: [
    {
      pic: S.PIC_SEASONS, src: [0],
      young: { title: 'Four seasons', text: ['A year has four seasons.', 'Spring, summer, autumn, winter. Then spring again!'], wow: 'The Earth goes all the way round the Sun in one year.' },
      older: { title: 'Four seasons', text: ['A year has four **seasons**: spring, summer, autumn and winter.', 'The Earth takes one year to go round the Sun, and then the seasons start again.'], wow: 'The seasons happen because the Earth is tilted, not because it gets nearer to the Sun.' },
      words: { seasons: 'the four parts of the year, each with its own weather' },
    },
    {
      pic: S.PIC_SPRING, src: [0, 1],
      young: { title: 'Spring', text: ['Spring gets warmer.', 'New leaves grow on the trees.'], wow: 'The days get longer and longer!' },
      older: { title: 'Spring', text: ['In spring, from March to May, the days get longer and warmer.', 'The **buds** on bare trees swell, and new leaves sprout.'], wow: 'Water and sugar called sap rise up inside the tree to feed the new buds.' },
      words: { buds: 'small bumps on a twig that open into leaves or flowers' },
    },
    {
      pic: S.PIC_SUMMER, src: [0],
      young: { title: 'Summer', text: ['Summer is the hottest season.', 'The days are very long.'], wow: 'It can still be light at bedtime!' },
      older: { title: 'Summer', text: ['Summer, from June to August, has the hottest and sunniest days.', 'Our part of the Earth is tilted towards the Sun.'], wow: 'The longest day of the year is around the 21st of June.' },
    },
    {
      pic: S.PIC_AUTUMN, src: [0, 1],
      young: { title: 'Autumn', text: ['It gets cooler in autumn.', 'Leaves turn red and gold. Then they fall!'], wow: 'Crunch! Fallen leaves are fun to kick.' },
      older: { title: 'Autumn', text: ['In autumn, from September to November, it gets cooler and the days get shorter.', 'The leaves of **deciduous** trees often change to fiery colours, and then fall.'], wow: 'Dropping its leaves helps a tree save energy for the winter.' },
      words: { deciduous: 'a tree that loses its leaves in autumn and grows new ones in spring' },
    },
    {
      pic: S.PIC_WINTER, src: [0, 1],
      young: { title: 'Winter', text: ['Winter is the coldest season.', 'Many trees have no leaves at all.'], wow: 'A bare tree is not dead. It is resting!' },
      older: { title: 'Winter', text: ['Winter, from December to February, has the coldest months and the shortest days.', 'Many trees are bare, but they are still alive.'], wow: 'The shortest day of the year is around the 21st of December.' },
    },
  ],
  tryAtHome: {
    young: 'Find a tree near your home. Look at it every week!',
    older: 'Adopt a tree: draw it, or take its photo, once in every season. What changes? What stays the same?',
    pic: P.PIC_TREE,
  },
  youngQuiz: [
    { q: 'Which season is the hottest?', options: [{ label: 'Winter', pic: S.PIC_WINTER }, { label: 'Summer', pic: S.PIC_SUMMER }], answer: 1, card: 2, evidence: 'Summer is the hottest season' },
    { q: 'When do the leaves turn red and gold?', options: [{ label: 'Autumn', pic: S.PIC_AUTUMN }, { label: 'Spring', pic: S.PIC_SPRING }], answer: 0, card: 3, evidence: 'Leaves turn red and gold' },
    { q: 'When do new leaves grow?', options: [{ label: 'Spring', pic: S.PIC_SPRING }, { label: 'Winter', pic: S.PIC_WINTER }], answer: 0, card: 1, evidence: 'New leaves grow on the trees' },
  ],
  olderQuiz: [
    { kind: 'order', q: 'Put the seasons in order, starting with spring.', steps: ['Spring', 'Summer', 'Autumn', 'Winter'], cards: [1, 2, 3, 4], extra: { at: 4, step: 'Spring comes round again', card: 0 } },
    { kind: 'pick', q: 'Why do we have seasons?', options: ['The Earth is tilted', 'The Earth gets nearer to the Sun', 'The Sun gets smaller'], answer: 0, card: 0, evidence: 'because the Earth is tilted' },
    { kind: 'tf', q: 'The shortest day of the year is in summer.', answer: false, card: 4, evidence: 'shortest day of the year is around the 21st of December' },
    { kind: 'pick', q: 'What does a deciduous tree do in autumn?', options: ['It drops its leaves', 'It grows new buds', 'It dies'], answer: 0, card: 3, evidence: 'change to fiery colours, and then fall' },
    { kind: 'tf', q: 'A bare tree in winter is still alive.', answer: true, card: 4, evidence: 'they are still alive' },
  ],
};
