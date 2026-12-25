import type { DiscoveryPack } from '../types';
import * as Q from '../pics2';

export const rocks: DiscoveryPack = {
  id: 'rocks', title: 'Rocks and fossils', added: '2026-12-10', colour: '#A86B3C', icon: Q.PIC_ROCKS,
  sources: [
    { site: 'Britannica Kids', title: 'Rock', url: 'https://kids.britannica.com/kids/article/rock/404136' },
    { site: 'Britannica Kids', title: 'Igneous rock', url: 'https://kids.britannica.com/kids/article/igneous-rock/476280' },
    { site: 'Britannica Kids', title: 'Sedimentary rock', url: 'https://kids.britannica.com/kids/article/sedimentary-rock/476316' },
    { site: 'Britannica Kids', title: 'Metamorphic rock (students)', url: 'https://kids.britannica.com/students/article/metamorphic-rock/329895' },
    { site: 'Natural History Museum', title: 'How are dinosaur fossils formed?', url: 'https://www.nhm.ac.uk/discover/how-are-fossils-formed.html' },
    { site: 'Natural History Museum', title: 'Mary Anning: the unsung hero of fossil discovery', url: 'https://www.nhm.ac.uk/discover/mary-anning-unsung-hero.html' },
    { site: 'Britannica Kids', title: 'Soil', url: 'https://kids.britannica.com/kids/article/soil/390622' },
  ],
  cards: [
    {
      pic: Q.PIC_VOLCANO, src: [0, 1],
      young: { title: 'Rock from fire', text: ['Deep down, some rock is so hot it melts.', 'When it cools, it goes hard again.'], wow: 'Lava from a volcano cools into new rock!' },
      older: { title: 'Igneous rock', text: ['There are three main kinds of rock: igneous, sedimentary and metamorphic.', '**Igneous** rock forms when melted rock, called magma or lava, cools and hardens.', 'Granite and basalt are igneous rocks.'], wow: 'Igneous means "made by fire".' },
      words: { Igneous: 'rock made when melted rock cools and hardens' },
    },
    {
      pic: Q.PIC_LAYERS, src: [2],
      young: { title: 'Rock in layers', text: ['Sand and mud settle in layers.', 'Over a very long time, they turn to rock.'], wow: 'You can see the stripes in some cliffs!' },
      older: { title: 'Sedimentary rock', text: ['Sand, mud and bits of shell settle in soft layers called **sediment**.', 'Over millions of years the sediment builds up, hardens, and becomes solid rock.', 'Sandstone and limestone are sedimentary rocks.'], wow: 'Fossils are found almost only in sedimentary rock.' },
      words: { sediment: 'sand, mud and bits that settle in layers' },
    },
    {
      pic: Q.PIC_MARBLE, src: [3],
      young: { title: 'Squeezed rock', text: ['Some rock gets very hot and squeezed.', 'It changes into a new kind of rock.'], wow: 'Marble is a squeezed and heated rock!' },
      older: { title: 'Metamorphic rock', text: ['**Metamorphic** rock is rock that has been changed by great heat and pressure deep underground.', 'It changes without melting all the way. Marble and slate are metamorphic rocks.'], wow: 'Metamorphic means "changed in form".' },
      words: { Metamorphic: 'rock changed by heat and pressure' },
    },
    {
      pic: Q.PIC_FOSSIL, src: [4],
      young: { title: 'Fossils', text: ['A fossil is an old animal turned to stone.', 'Mud and sand covered it long ago.'], wow: 'Most fossils come from sea animals!' },
      older: { title: 'How fossils form', text: ['An animal dies and is quickly buried by mud or sand.', 'More and more layers build up on top and squash the layers below into rock.', 'Water seeps into the bones and leaves minerals behind, turning them to **stone**.'], wow: 'This can take thousands or even millions of years.' },
      words: { stone: 'rock' },
    },
    {
      pic: Q.PIC_ICHTHYOSAUR, src: [5],
      young: { title: 'Mary the fossil hunter', text: ['Mary Anning hunted fossils on the beach.', 'She found a giant sea reptile!'], wow: 'She started fossil hunting as a girl!' },
      older: { title: 'Mary Anning', text: ['Mary Anning was born in 1799 in Lyme Regis, on the coast of England.', 'When Mary was 12, her brother found a strange fossil skull, and about a year later she dug out its five-metre-long skeleton.', 'It was an **ichthyosaur**, a sea reptile.'], wow: 'Ichthyosaur means "fish lizard", but it was neither a fish nor a lizard!' },
      words: { ichthyosaur: 'a sea reptile that lived long ago' },
    },
    {
      pic: Q.PIC_SOIL, src: [6],
      young: { title: 'What is soil?', text: ['Soil is made of tiny bits of rock.', 'Old leaves and plants rot into it too.'], wow: 'Plants grow in the top layer of soil!' },
      older: { title: 'Soil', text: ['Soil is a mix of tiny bits of rock, air, water and **humus**.', 'Topsoil has lots of humus, and it is the layer where plants grow.'], wow: 'Under the soil, deep down, is solid rock called bedrock.' },
      words: { humus: 'rotted bits of plants and animals' },
    },
  ],
  tryAtHome: {
    young: 'Collect some pebbles. Are they smooth or rough? Which is the biggest?',
    older: 'Start a rock collection. Look at each rock with a magnifying glass: can you see layers, crystals or grains of sand?',
    grownUp: 'On a beach, stay away from the bottom of cliffs, and wash hands after handling soil.',
    pic: Q.PIC_DIG,
  },
  youngQuiz: [
    { q: 'What happens when melted rock cools?', options: [{ label: 'It goes hard again', pic: Q.PIC_ROCKS }, { label: 'It turns into water', pic: Q.PIC_PUDDLE }], answer: 0, card: 0, evidence: 'it goes hard again' },
    { q: 'What is a fossil?', options: [{ label: 'An old animal turned to stone', pic: Q.PIC_FOSSIL }, { label: 'A kind of cloud', pic: Q.PIC_CLOUD }], answer: 0, card: 3, evidence: 'old animal turned to stone' },
    { q: 'What did Mary Anning find?', options: [{ label: 'A giant sea reptile', pic: Q.PIC_ICHTHYOSAUR }, { label: 'A snowman', pic: Q.PIC_SNOWMAN }], answer: 0, card: 4, evidence: 'giant sea reptile' },
    { q: 'Where do plants grow?', options: [{ label: 'In soil', pic: Q.PIC_SOIL }, { label: 'In clouds', pic: Q.PIC_CLOUD }], answer: 0, card: 5, evidence: 'Plants grow in the top layer of soil' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'How does igneous rock form?', options: ['Melted rock cools and hardens', 'Layers of mud are squashed', 'Shells are glued together'], answer: 0, card: 0, evidence: 'cools and hardens' },
    { kind: 'tf', q: 'Fossils are found almost only in sedimentary rock.', answer: true, card: 1, evidence: 'almost only in sedimentary rock' },
    { kind: 'pick', q: 'Which rock is metamorphic?', options: ['Marble', 'Granite', 'Sandstone'], answer: 0, card: 2, evidence: 'Marble and slate are metamorphic rocks' },
    { kind: 'order', q: 'Put the steps of a fossil forming in order.', steps: ['An animal dies', 'Mud or sand buries it', 'More layers build up on top', 'The bones slowly turn to stone'], cards: [3, 3, 3, 3], extra: { at: 3, step: 'Water seeps into the bones and leaves minerals behind', card: 3 } },
    { kind: 'tf', q: "The skeleton Mary Anning dug out was a dinosaur's.", answer: false, card: 4, evidence: 'a sea reptile' },
  ],
};
