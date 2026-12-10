import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const moon: DiscoveryPack = {
  id: 'moon', title: 'The Moon', added: '2026-12-09', colour: '#5A6B9E', icon: P.PIC_MOON,
  sources: [
    { site: 'NASA Space Place', title: 'All about the Moon', url: 'https://spaceplace.nasa.gov/all-about-the-moon/en/' },
    { site: 'Britannica Kids', title: 'Moon', url: 'https://kids.britannica.com/kids/article/Moon/353489' },
    { site: 'National Geographic Kids', title: 'Facts about the Moon', url: 'https://www.natgeokids.com/uk/discover/science/space/facts-about-the-moon/' },
    { site: 'NASA Science', title: 'Moon facts', url: 'https://science.nasa.gov/moon/facts/' },
    { site: 'NASA Night Sky Network', title: 'Fun facts about the Moon', url: 'https://nightsky.jpl.nasa.gov/media/documents/attachments/Fun_Facts_About_the_Moon.pdf' },
    { site: 'NASA Space Place', title: "What are the Moon's phases?", url: 'https://spaceplace.nasa.gov/moon-phases/en/' },
  ],
  cards: [
    {
      pic: P.PIC_MOON_EARTH, src: [0, 3],
      young: { title: 'Our Moon', text: ['The Moon goes round and round the Earth.', 'One trip takes about four weeks.'], wow: 'The Moon is our nearest neighbour in space.' },
      older: { title: 'Round and round', text: ['The Moon travels around the Earth in a path called an **orbit**.', 'One trip around takes about four weeks.'], wow: 'The Moon is about 384,000 kilometres away. Driving there would take about five months without stopping!' },
      words: { orbit: 'the path something takes as it goes round and round something else' },
    },
    {
      pic: P.PIC_MOON_LIGHT, src: [2],
      young: { title: 'Moonlight', text: ['The Moon does not make its own light.', 'It shines because the Sun lights it up.'], wow: 'Moonlight is really sunlight!' },
      older: { title: 'Borrowed light', text: ["The Moon doesn't make its own light.", 'We can see it because it **reflects** light from the Sun.'], wow: 'Moonlight is really sunlight bouncing off the Moon!' },
      words: { reflects: 'bounces light back' },
    },
    {
      pic: P.PIC_MOON_PHASES, src: [0, 2, 5],
      young: { title: 'Changing shape', text: ['The Moon seems to change shape.', "Sometimes it's round, sometimes it's thin.", 'It grows from thin, to half, to round.'], wow: 'A full Moon is round like a ball.' },
      older: { title: 'Phases', text: ["The Moon looks like it changes shape, but it doesn't really.", 'As it travels around the Earth, the Sun lights up different parts of it, so our view changes.', 'These shapes are called **phases**.', 'Over about four weeks it grows from a thin **crescent**, to half, to full, then shrinks back again.'], wow: "It takes about four weeks to see all the Moon's phases." },
      words: { phases: 'the different shapes the Moon seems to have', crescent: 'a thin curved shape, like a slice of melon' },
    },
    {
      pic: P.PIC_CRATER, src: [1, 4],
      young: { title: 'Bumps and holes', text: ['The Moon has big holes called craters.', 'Space rocks crashed into it long ago.'], wow: 'There is no wind on the Moon, so the holes stay!' },
      older: { title: 'Craters', text: ["The Moon's surface is covered with thousands of **craters**.", 'They were made when rocks from space crashed into it.', "There's no wind or air on the Moon to wipe them away."], wow: 'The biggest crater is more than 2,500 kilometres wide!' },
      words: { craters: 'bowl-shaped holes' },
    },
    {
      pic: P.PIC_ASTRONAUT, src: [1, 3, 4],
      young: { title: 'People on the Moon', text: ['Astronauts have walked on the Moon!', 'They flew there in a rocket.'], wow: 'Their footprints are still there!' },
      older: { title: 'Moonwalkers', text: ['In 1969, **astronauts** became the first people to walk on the Moon.', 'Twelve astronauts have walked on the Moon so far.'], wow: "With no wind to blow them away, the astronauts' footprints are still there today!" },
      words: { astronauts: 'people who travel into space' },
    },
  ],
  tryAtHome: {
    young: 'Look at the Moon tonight with a grown-up. Is it round, or thin?',
    older: 'Keep a Moon diary! Draw the Moon every clear night for two weeks and watch its shape change.',
    pic: P.PIC_CRESCENT,
  },
  youngQuiz: [
    { q: 'What does the Moon go round?', options: [{ label: 'The Earth', pic: P.PIC_EARTH }, { label: 'A tree', pic: P.PIC_TREE }], answer: 0, card: 0, evidence: 'round and round the earth' },
    { q: 'What makes the Moon shine?', options: [{ label: 'The Sun', pic: P.PIC_SUN }, { label: 'The sea', pic: P.PIC_WAVES }], answer: 0, card: 1, evidence: 'the sun lights it up' },
    { q: 'What made the holes on the Moon?', options: [{ label: 'Space rocks', pic: P.PIC_ROCK }, { label: 'Rain', pic: P.PIC_DROP }], answer: 0, card: 3, evidence: 'space rocks crashed' },
    { q: 'Who has walked on the Moon?', options: [{ label: 'Astronauts', pic: P.PIC_ASTRONAUT }, { label: 'Tigers', pic: P.PIC_TIGER }], answer: 0, card: 4, evidence: 'astronauts have walked on the moon' },
  ],
  olderQuiz: [
    { kind: 'tf', q: 'The Moon makes its own light.', answer: false, card: 1, evidence: "doesn't make its own light" },
    { kind: 'pick', q: 'How long does the Moon take to go around the Earth?', options: ['About a day', 'About four weeks', 'About a year'], answer: 1, card: 0, evidence: 'about four weeks' },
    { kind: 'pick', q: 'What are craters?', options: ['Bowl-shaped holes made by space rocks', 'Mountains made of cheese', 'Pools of water'], answer: 0, card: 3, evidence: 'rocks from space crashed' },
    { kind: 'tf', q: 'Astronauts first walked on the Moon in 1969.', answer: true, card: 4, evidence: 'in 1969' },
    { kind: 'pick', q: 'Why can we see the Moon at night?', options: ['It reflects light from the Sun', 'It is on fire', 'It is full of lamps'], answer: 0, card: 1, evidence: 'reflects light from the sun' },
  ],
};
