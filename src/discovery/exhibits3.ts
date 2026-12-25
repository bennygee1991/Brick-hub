/** Batch 2 exhibitions: how plants grow, skeletons and muscles, the senses, and materials. Checked by `checkExhibit` like the rest. */
import type { Exhibit } from './exhibits';
import * as P from './pics';
import * as Q from './pics2';
import * as R from './pics3';

export const BATCH2_EXHIBITS: Exhibit[] = [
  {
    pack: 'plants', gallery: 'plants',
    greet: { young: 'Hello! My roots are tickly!', older: 'Hello! My leaves are up here, but a lot goes on under the ground.' },
    meet: { young: "Hello! I'm Curio. Let's find out how plants grow!", older: "Welcome back to the Plant Lab! I'm Curio. Today: the parts of a plant, what each part does, and how seeds travel." },
    find: { young: ['flower', 'roots'], older: ['flower', 'leaf', 'stem', 'roots', 'bee', 'seeds'] },
    predict: {
      q: { young: 'We put celery in red water. What will the leaves do?', older: 'We stand a stick of celery in red water for a day. What do you predict will happen to its leaves?' },
      options: [{ label: 'Turn red', pic: R.PIC_CELERY_RED }, { label: 'Stay green', pic: R.PIC_CELERY_GREEN }],
      answer: 0, card: 2, evidence: 'it moves water, minerals and food to other parts of the plant',
      result: { young: 'They turn red! The water goes up the stem to the leaves.', older: 'The leaves turn red! The stem moves water up to the other parts of the plant.' },
    },
    experiment: {
      lab: 'seeds', card: 5, evidence: 'wind, water and animals all help with seed dispersal',
      how: { young: 'Pick a seed. Watch where it goes!', older: 'Send each seed on its journey. Try at least four. What carries each one?' },
      found: { young: 'Wind, water and animals carry seeds to new places.', older: 'Seeds travel away from the parent plant in different ways: the wind, the water, and animals all carry them.' },
    },
    why: { q: 'Seeds cannot walk. How did they get away from the parent plant?', options: ['The wind, water and animals carried them', 'They grew little legs', 'They waited to be planted'], answer: 0, evidence: 'animals all carry them' },
    create: {
      kind: 'sort', title: 'How seeds travel', bins: ['The wind', 'Animals'],
      ask: { young: 'Who carries the seed? Put it in the right box.', older: 'Sort the seeds: does the wind carry them, or animals?' },
      hint: { young: 'Can it fly on the wind?', older: 'Can the wind blow it along, or does an animal eat it or carry it?' },
      items: [
        { label: 'Dandelion', pic: R.PIC_DANDELION, bin: 0, young: true }, { label: 'Sycamore', pic: R.PIC_SYCAMORE, bin: 0, young: true }, { label: 'Thistle', pic: R.PIC_THISTLE, bin: 0 },
        { label: 'Cherry', pic: R.PIC_CHERRY, bin: 1, young: true }, { label: 'Burr', pic: R.PIC_BURR, bin: 1, young: true }, { label: 'Acorn', pic: R.PIC_ACORN, bin: 1 }, { label: 'Blackberry', pic: R.PIC_BLACKBERRY, bin: 1 },
      ],
    },
  },
  {
    pack: 'skeleton', gallery: 'body',
    greet: { young: 'Rattle rattle! Shake my hand!', older: 'Rattle rattle! You have bones just like mine. Yours are only better hidden!' },
    meet: { young: "Hello! I'm Curio. Let's look inside your body!", older: "Welcome to the Human Body gallery! I'm Curio. Today we'll find out what your skeleton does, and how muscles move your bones." },
    find: { young: ['skull', 'ribs'], older: ['skull', 'ribs', 'knee', 'biceps', 'elbow'] },
    predict: {
      q: { young: 'You bend your arm to make a muscle. What does the muscle do?', older: 'Make a muscle by bending your elbow. What do you predict the biceps does?' },
      options: [{ label: 'Gets short and fat', pic: R.PIC_MUSCLE_SHORT }, { label: 'Gets long and thin', pic: R.PIC_MUSCLE_LONG }],
      answer: 0, card: 3, evidence: 'it gets shorter and pulls on the bone',
      result: { young: 'It gets short and fat! It pulls your arm up.', older: 'It gets shorter and fatter! When a muscle tightens, it gets shorter and pulls on the bone.' },
    },
    experiment: {
      lab: 'arm', card: 4, evidence: 'muscles work in pairs',
      how: { young: 'Tap a muscle. Watch the arm move!', older: 'Tighten each muscle in turn. What does each one do to the arm?' },
      found: { young: 'Muscles work in pairs. One bends, one straightens.', older: 'Muscles work in pairs: the biceps bends the elbow and the triceps straightens it. While one pulls, the other relaxes.' },
    },
    why: { q: 'Why do the arm muscles work in a pair?', options: ['One bends the elbow and the other straightens it', 'One is a spare', 'One pushes and the other pulls'], answer: 0, evidence: 'the biceps bends the elbow and the triceps straightens it' },
    create: {
      kind: 'sort', title: 'Skeletons inside and out', bins: ['Bones inside', 'Hard outside'],
      ask: { young: 'Bones inside, or a hard outside? Sort them.', older: 'Sort the animals: a skeleton inside, or an exoskeleton on the outside?' },
      hint: { young: 'Is it hard on the outside?', older: 'Does it have bones inside, or a hard shell on the outside?' },
      items: [
        { label: 'Dog', pic: R.PIC_DOG, bin: 0, young: true }, { label: 'Fish', pic: P.PIC_FISH, bin: 0, young: true }, { label: 'Bird', pic: R.PIC_BIRD, bin: 0 }, { label: 'Frog', pic: R.PIC_FROG, bin: 0 },
        { label: 'Beetle', pic: R.PIC_BEETLE, bin: 1, young: true }, { label: 'Crab', pic: R.PIC_CRAB, bin: 1, young: true }, { label: 'Ant', pic: R.PIC_ANT, bin: 1 }, { label: 'Ladybird', pic: R.PIC_LADYBIRD, bin: 1 },
      ],
    },
  },
  {
    pack: 'senses', gallery: 'body',
    greet: { young: 'Boo-boop! What can you hear?', older: 'Look, listen, sniff! I am using my senses. Which one are you using now?' },
    meet: { young: "Hello! I'm Curio. Let's use our five senses!", older: "Welcome to the Human Body gallery! I'm Curio. Today we're exploring the five senses and the body parts we use for each." },
    find: { young: ['eye', 'nose'], older: ['eye', 'ear', 'nose', 'tongue', 'hand'] },
    predict: {
      q: { young: 'Hold your nose and eat a strawberry. What happens?', older: 'You hold your nose while you eat a strawberry. What do you predict will happen to the taste?' },
      options: [{ label: 'It tastes of less', pic: R.PIC_STRAWBERRY_FADED }, { label: 'It tastes of more', pic: R.PIC_STRAWBERRY_YUM }],
      answer: 0, card: 2, evidence: 'when your nose is blocked, food tastes of less',
      result: { young: 'It tastes of less! Smell helps us taste.', older: 'It tastes of less! Smell and taste work together, so a blocked nose makes food taste of less.' },
    },
    experiment: {
      lab: 'senses', card: 0, evidence: 'there are five main senses',
      how: { young: 'Tap a thing. Which sense do you use?', older: 'Pick at least four things. Which sense, and which body part, do you use for each?' },
      found: { young: 'We have five senses. Each one has its own body part.', older: 'There are five main senses, and each one uses a different body part: eyes, ears, nose, tongue and skin.' },
    },
    why: { q: 'Why could you feel that the ice was cold?', options: ['Your skin senses it', 'Your ears heard it', 'Your tongue is made of ice'], answer: 0, evidence: 'skin' },
    create: {
      kind: 'sort', title: 'My taste test', bins: ['Sweet', 'Sour'],
      ask: { young: 'Sweet or sour? Put each one in a box.', older: 'Sort the foods by taste: sweet or sour?' },
      hint: { young: 'Think of the taste. Is it sweet?', older: 'Think how it tastes on your tongue: sweet, or sour?' },
      items: [
        { label: 'Strawberry', pic: R.PIC_STRAWBERRY, bin: 0, young: true }, { label: 'Honey', pic: R.PIC_HONEY, bin: 0, young: true }, { label: 'Cake', pic: R.PIC_CAKE, bin: 0 }, { label: 'Banana', pic: R.PIC_BANANA2, bin: 0 },
        { label: 'Lemon', pic: R.PIC_LEMON, bin: 1, young: true }, { label: 'Lime', pic: R.PIC_LIME, bin: 1, young: true }, { label: 'Grapefruit', pic: R.PIC_GRAPEFRUIT, bin: 1 },
      ],
    },
  },
  {
    pack: 'materials', gallery: 'science',
    greet: { young: 'Tap me! Am I hard or soft?', older: 'Tap, squash, bend! What do you think I am made of?' },
    meet: { young: "Hello! I'm Curio. What are things made of? Let's find out!", older: "Welcome back to the Science Lab! I'm Curio. Today we're material detectives: what things are made of, and why." },
    find: { young: ['window', 'pan'], older: ['window', 'cup', 'pan', 'table'] },
    predict: {
      q: { young: 'Two spoons sit in hot soup. Which one gets hot?', older: 'A metal spoon and a wooden spoon stand in hot soup. Which do you predict will get hot first?' },
      options: [{ label: 'The metal spoon', pic: R.PIC_SPOON_METAL }, { label: 'The wooden spoon', pic: R.PIC_SPOON_WOOD }],
      answer: 0, card: 2, evidence: 'heat moves through metal easily',
      result: { young: 'The metal one! Heat goes through metal.', older: 'The metal spoon! Heat moves through metal easily, but wood is an insulator.' },
    },
    experiment: {
      lab: 'materials', card: 0, evidence: 'people choose materials for their properties',
      how: { young: 'Pick a job. Then pick a material. Is it a good choice?', older: 'Pick a job, then test different materials for it. Try at least four. Which is best, and why?' },
      found: { young: 'Each job needs the right material.', older: 'People choose materials for their properties: glass is see-through, metal lets heat through, plastic is waterproof, and wood is strong.' },
    },
    why: { q: 'Why is plastic a good choice for a raincoat?', options: ['Plastic is waterproof', 'Plastic is see-through', 'Plastic comes from trees'], answer: 0, evidence: 'plastic is waterproof' },
    create: {
      kind: 'sort', title: 'See-through or not', bins: ['See-through', 'Not see-through'],
      ask: { young: 'Can you see through it? Sort them.', older: 'Sort these objects: transparent, or not?' },
      hint: { young: 'Can you see through it?', older: 'Is it transparent? Could you see your hand through it?' },
      items: [
        { label: 'Window', pic: Q.PIC_WINDOW, bin: 0, young: true }, { label: 'Glass jar', pic: R.PIC_GLASS_JAR, bin: 0, young: true }, { label: 'Clear bottle', pic: R.PIC_BOTTLE, bin: 0 },
        { label: 'Wooden block', pic: Q.PIC_WOOD, bin: 1, young: true }, { label: 'Metal pan', pic: R.PIC_PAN, bin: 1, young: true }, { label: 'Brick', pic: R.PIC_BRICK, bin: 1 }, { label: 'Book', pic: Q.PIC_BOOK, bin: 1 },
      ],
    },
  },
];
