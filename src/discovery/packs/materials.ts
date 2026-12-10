import type { DiscoveryPack } from '../types';
import * as Q from '../pics2';
import * as R from '../pics3';

export const materials: DiscoveryPack = {
  id: 'materials', title: 'Materials', added: '2026-12-10', colour: '#0E9F9A', icon: R.PIC_MATERIALS,
  sources: [
    { site: 'Britannica Kids', title: 'Materials', url: 'https://kids.britannica.com/kids/article/materials/476293' },
    { site: 'Britannica Kids', title: 'Insulators and conductors', url: 'https://kids.britannica.com/kids/article/insulators-and-conductors/476281' },
    { site: 'Britannica Kids', title: 'Plastic', url: 'https://kids.britannica.com/kids/article/plastic/400149' },
    { site: 'Britannica Kids', title: 'Glass', url: 'https://kids.britannica.com/kids/article/glass/399483' },
    { site: 'Britannica Kids', title: 'Metal (students)', url: 'https://kids.britannica.com/students/article/metal/275805' },
  ],
  cards: [
    {
      pic: R.PIC_MATERIALS, src: [0],
      young: { title: 'What is it made of?', text: ['Everything is made of a material.', 'Wood, metal, plastic and glass are materials.'], wow: 'A spoon can be metal, wood or plastic!' },
      older: { title: 'Materials', text: ['A **material** is what an object is made from.', 'People choose materials for their properties: what they are like, such as hard, bendy or see-through.'], wow: 'The same object, like a spoon, can be made from different materials.' },
      words: { material: 'what something is made from' },
    },
    {
      pic: Q.PIC_WOOD, src: [0, 1],
      young: { title: 'Wood', text: ['Wood comes from trees.', 'It is strong. We make tables from it.'], wow: 'A wooden spoon stays cool in hot soup!' },
      older: { title: 'Wood', text: ['Wood comes from trees, and it is strong enough for tables, chairs and houses.', 'Heat does not travel through wood easily, so it is a good **insulator**.'], wow: 'That is why a wooden spoon does not get hot in a pan of soup.' },
      words: { insulator: "a material that heat or electricity can't pass through easily" },
    },
    {
      pic: R.PIC_PAN, src: [1, 4],
      young: { title: 'Metal', text: ['Metal is hard and shiny.', 'Pans are made of metal. Heat goes through.'], wow: 'Metal can be made into thin wire!' },
      older: { title: 'Metal', text: ['Metals are shiny and strong.', 'Heat moves through metal easily, so metals are good **conductors**, which is why pans are made of metal.'], wow: 'Metal can be hammered into flat sheets or pulled into thin wire.' },
      words: { conductors: 'materials that let heat or electricity pass through easily' },
    },
    {
      pic: R.PIC_CUP_PLASTIC, src: [2],
      young: { title: 'Plastic', text: ['Plastic is light.', 'Water cannot get through it.', 'It can be made into lots of shapes.'], wow: 'Plastic lasts a very long time. Always recycle it!' },
      older: { title: 'Plastic', text: ['Plastic is light, strong and **waterproof**.', 'It can be moulded into almost any shape, and it is used to cover electric wires.'], wow: 'Plastic lasts a very long time, so it is important to recycle it.' },
      words: { waterproof: 'does not let water through' },
    },
    {
      pic: R.PIC_GLASS_JAR, src: [3],
      young: { title: 'Glass', text: ['Glass is see-through.', 'It can break, so be careful!'], wow: 'Windows are made of glass so light comes in.' },
      older: { title: 'Glass', text: ['Glass is **transparent**: light shines through it.', 'It keeps out air and water, but ordinary glass breaks easily.'], wow: 'Some glass, like in car windows, is made extra strong.' },
      words: { transparent: 'see-through' },
    },
  ],
  tryAtHome: {
    young: 'Go on a material hunt! Find something made of wood, metal, plastic and glass.',
    older: 'Material hunt: find five objects in the kitchen. What is each made of, and why is that material a good choice?',
    grownUp: 'Keep glass and sharp metal out of the hunt for little ones.',
    pic: R.PIC_MATERIALS,
  },
  youngQuiz: [
    { q: 'Where does wood come from?', options: [{ label: 'Trees', pic: R.PIC_CHAIR }, { label: 'Rocks', pic: R.PIC_BRICK }], answer: 0, card: 1, evidence: 'Wood comes from trees' },
    { q: 'What are pans made of?', options: [{ label: 'Metal', pic: R.PIC_PAN }, { label: 'Glass', pic: R.PIC_GLASS_JAR }], answer: 0, card: 2, evidence: 'Pans are made of metal' },
    { q: 'Which one is see-through?', options: [{ label: 'Glass', pic: R.PIC_GLASS_JAR }, { label: 'Wood', pic: Q.PIC_WOOD }], answer: 0, card: 4, evidence: 'Glass is see-through' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'Why is a pan made of metal?', options: ['Heat moves through it easily', 'It is see-through', 'It is soft'], answer: 0, card: 2, evidence: 'Heat moves through metal easily' },
    { kind: 'tf', q: 'Wood is a good insulator.', answer: true, card: 1, evidence: 'so it is a good insulator' },
    { kind: 'pick', q: 'Which word means see-through?', options: ['Transparent', 'Waterproof', 'Bendy'], answer: 0, card: 4, evidence: 'Glass is transparent' },
    { kind: 'tf', q: 'Plastic lets water through.', answer: false, card: 3, evidence: 'Plastic is light, strong and waterproof' },
    { kind: 'pick', q: 'What are electric wires covered with?', options: ['Plastic', 'Glass', 'Paper'], answer: 0, card: 3, evidence: 'it is used to cover electric wires' },
  ],
};
