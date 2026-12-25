import type { DiscoveryPack } from '../types';
import * as P from '../pics';

export const planets: DiscoveryPack = {
  id: 'planets', title: 'The planets', added: '2026-12-09', colour: '#3B5BDB', icon: P.PIC_SATURN,
  sources: [
    { site: 'Britannica Kids', title: 'Planets', url: 'https://kids.britannica.com/kids/article/planets/353638' },
    { site: 'Britannica Kids', title: 'Solar system', url: 'https://kids.britannica.com/kids/article/solar-system/353789' },
    { site: 'Royal Museums Greenwich', title: 'The planets', url: 'https://www.rmg.co.uk/stories/space-astronomy/planets' },
    { site: 'National Geographic Kids', title: 'Solar system primary resource', url: 'https://www.natgeokids.com/uk/primary-resource/solar-system-primary-resource/' },
  ],
  cards: [
    {
      pic: P.PIC_SOLAR_SYSTEM, src: [1, 0],
      young: { title: 'Our solar system', text: ['The Sun is a star.', 'Eight planets travel around it.'], wow: 'Earth is one of the eight planets!' },
      older: { title: 'The solar system', text: ['Our **solar system** is the Sun and everything that travels around it.', 'There are eight planets: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune.'], wow: 'A silly sentence helps you remember the order: My Very Easy Method Just Speeds Up Naming!' },
      words: { 'solar system': 'the Sun and all the planets and moons that go around it' },
    },
    {
      pic: P.PIC_ROCKY_GAS, src: [0, 1],
      young: { title: 'Rocky and gassy', text: ['Some planets are rocky, like Earth.', 'Some are giant balls of gas.'], wow: 'You could not stand on a gas giant!' },
      older: { title: 'Rocky planets and gas giants', text: ['The four planets nearest the Sun, Mercury, Venus, Earth and Mars, are small and rocky.', 'Jupiter, Saturn, Uranus and Neptune are huge **gas giants**.'], wow: 'Gas giants have no solid ground to stand on!' },
      words: { 'gas giants': 'very big planets made mostly of gas' },
    },
    {
      pic: P.PIC_JUPITER, src: [0, 2],
      young: { title: 'Jupiter is the biggest', text: ['Jupiter is the biggest planet.', 'It has a giant storm that looks like a red spot.'], wow: 'Jupiter is bigger than all the other planets put together!' },
      older: { title: 'Giant Jupiter', text: ['Jupiter is the largest planet in our solar system.', 'It has a huge **storm** called the Great Red Spot, which has been swirling for hundreds of years.'], wow: 'Jupiter is bigger than all the other planets put together!' },
      words: { storm: 'very strong wind, often with rain' },
    },
    {
      pic: P.PIC_SATURN, src: [0, 2],
      young: { title: "Saturn's rings", text: ['Saturn has beautiful rings.', 'The rings are made of ice and rock.'], wow: 'Some bits of the rings are as small as dust!' },
      older: { title: 'Ringed Saturn', text: ['Saturn is famous for its bright **rings**.', 'They are made of billions of pieces of ice and rock, all travelling around the planet.'], wow: 'Jupiter, Uranus and Neptune have rings too, but they are much fainter.' },
      words: { rings: 'circles that go all the way round' },
    },
    {
      pic: P.PIC_EARTH, src: [0, 1],
      young: { title: 'Our home', text: ['Earth is the third planet from the Sun.', 'It has water, air and living things.'], wow: 'Earth is the only planet we know with life!' },
      older: { title: 'Planet Earth', text: ['Earth is the third planet from the Sun.', 'It is the only planet we know of with living things: plants, animals and people!'], wow: 'Pluto used to count as the ninth planet, but in 2006 it became a dwarf planet.' },
    },
  ],
  tryAtHome: {
    young: 'Line up eight toys as planets. Put a big ball in the middle for the Sun!',
    older: 'Make a model solar system. Use fruit or balls of different sizes for the planets, and put them in order from the Sun.',
    pic: P.PIC_SOLAR_SYSTEM,
  },
  youngQuiz: [
    { q: 'How many planets go around the Sun?', options: [{ label: 'Eight', pic: P.numberPic('8') }, { label: 'Three', pic: P.numberPic('3') }, { label: 'A hundred', pic: P.numberPic('100') }], answer: 0, card: 0, evidence: 'eight planets' },
    { q: 'Which is the biggest planet?', options: [{ label: 'Jupiter', pic: P.PIC_JUPITER }, { label: 'Mercury', pic: P.PIC_MERCURY }, { label: 'Mars', pic: P.PIC_MARS }], answer: 0, card: 2, evidence: 'jupiter is the biggest planet' },
    { q: 'Which planet has big, bright rings?', options: [{ label: 'Saturn', pic: P.PIC_SATURN }, { label: 'Mars', pic: P.PIC_MARS }, { label: 'Earth', pic: P.PIC_EARTH }], answer: 0, card: 3, evidence: 'saturn has beautiful rings' },
    { q: 'Which planet is our home?', options: [{ label: 'Earth', pic: P.PIC_EARTH }, { label: 'Neptune', pic: P.PIC_NEPTUNE }, { label: 'Jupiter', pic: P.PIC_JUPITER }], answer: 0, card: 4, evidence: 'our home' },
  ],
  olderQuiz: [
    { kind: 'order', q: 'Put these planets in order, starting nearest the Sun.', steps: ['Mercury', 'Earth', 'Mars', 'Jupiter', 'Neptune'], cards: [0, 0, 0, 0, 0], extra: { at: 4, step: 'Saturn', card: 0 } },
    { kind: 'tf', q: 'Jupiter is the smallest planet.', answer: false, card: 2, evidence: 'largest planet' },
    { kind: 'pick', q: "What are Saturn's rings made of?", options: ['Ice and rock', 'Gold', 'Candyfloss'], answer: 0, card: 3, evidence: 'ice and rock' },
    { kind: 'tf', q: 'Mars is a gas giant.', answer: false, card: 1, evidence: 'small and rocky' },
    { kind: 'pick', q: 'Which planet is third from the Sun?', options: ['Earth', 'Venus', 'Saturn', 'Neptune'], answer: 0, card: 4, evidence: 'third planet from the sun' },
  ],
};
