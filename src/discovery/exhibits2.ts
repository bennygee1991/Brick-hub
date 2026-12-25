/** The science exhibitions: light, magnets, rocks and weather. Checked by `checkExhibit` like the rest. */
import type { Exhibit } from './exhibits';
import * as P from './pics';
import * as Q from './pics2';

export const SCIENCE_EXHIBITS: Exhibit[] = [
  {
    pack: 'light', gallery: 'science',
    greet: { young: 'Click! Now you can see me!', older: 'Click! Without me, you could not see a thing.' },
    meet: { young: "Hello! I'm Curio. Let's play with light and shadows!", older: "Welcome to the Science Lab! I'm Curio. Today we're investigating light: where it comes from, how it travels, and how shadows form." },
    find: { young: ['torch', 'shadow'], older: ['torch', 'light', 'object', 'shadow'] },
    predict: {
      q: { young: 'The teddy moves close to the torch. What will its shadow do?', older: 'We move the teddy closer to the torch. What do you predict will happen to its shadow?' },
      options: [{ label: 'Get bigger', pic: Q.PIC_SHADOW_BIG }, { label: 'Get smaller', pic: Q.PIC_SHADOW_SMALL }],
      answer: 0, card: 3, evidence: 'close to a light source, it casts a big shadow',
      result: { young: 'It gets bigger! Close to the light makes a big shadow.', older: 'It gets bigger! If an object is close to a light source, it casts a big shadow.' },
    },
    experiment: {
      lab: 'shadow', card: 3, evidence: 'its shadow gets smaller',
      how: { young: 'Pick a thing and a place. Watch the shadow!', older: 'Try different objects in different places. What changes the shadow? Try at least three ways.' },
      found: { young: 'Close to the light, a big shadow. Far away, a small shadow.', older: 'The closer an opaque object is to the light source, the bigger its shadow. Moving it further away makes the shadow smaller. Clear glass lets light through.' },
    },
    why: { q: 'Why did the clear glass make hardly any shadow?', options: ['Clear glass lets light through', 'Glass is too heavy', 'Glass gives out its own light'], answer: 0, evidence: 'clear glass lets light through' },
    create: {
      kind: 'sort', title: 'My light sort', bins: ['Gives out light', 'No light of its own'],
      ask: { young: 'Does it make light? Put it in the right box.', older: 'Sort these: which are light sources, and which have no light of their own?' },
      hint: { young: 'Does it make its own light?', older: 'Is it a light source, or does it only reflect light?' },
      items: [
        { label: 'The Sun', pic: P.PIC_SUN, bin: 0, young: true }, { label: 'A torch', pic: Q.PIC_TORCH, bin: 0, young: true }, { label: 'A candle', pic: Q.PIC_CANDLE, bin: 0, young: true }, { label: 'A lamp', pic: Q.PIC_LAMP, bin: 0 },
        { label: 'The Moon', pic: P.PIC_MOON, bin: 1 }, { label: 'A mirror', pic: Q.PIC_MIRROR, bin: 1 }, { label: 'A book', pic: Q.PIC_BOOK, bin: 1, young: true }, { label: 'A teddy', pic: Q.PIC_TEDDY, bin: 1, young: true },
      ],
    },
  },
  {
    pack: 'magnets', gallery: 'science',
    greet: { young: 'Clink! I love sticky games!', older: 'Clink! Bring me something made of iron, and I will not let go.' },
    meet: { young: "Hello! I'm Curio. Let's see what magnets can do!", older: "Welcome back to the Science Lab! Today: magnets. We'll find out what they pull, and why two magnets sometimes push each other away." },
    find: { young: ['clips', 'compass'], older: ['north', 'south', 'clips', 'wood', 'compass'] },
    predict: {
      q: { young: 'Two north ends come close. What will they do?', older: 'We push the north pole of one magnet towards the north pole of another. What do you predict will happen?' },
      options: [{ label: 'Push apart', pic: Q.PIC_REPEL }, { label: 'Snap together', pic: Q.PIC_ATTRACT }],
      answer: 0, card: 2, evidence: 'push each other away',
      result: { young: 'They push apart! North and north do not like each other.', older: 'They push apart! Two north poles repel each other. Opposite poles attract.' },
    },
    experiment: {
      lab: 'magnet', card: 0, evidence: 'magnets do not pull on wood',
      how: { young: 'Tap a thing. Does the magnet pull it?', older: 'Test each object with the magnet. Test at least four. Which ones does it pull?' },
      found: { young: 'Magnets pull iron and steel. Not wood, paper or plastic.', older: 'The magnet pulled things made of iron or steel, like the nail and the paper clip. It did not pull wood, paper, plastic, rubber or cork.' },
    },
    why: { q: 'Why did the magnet pull the nail but not the cork?', options: ['The nail is made of iron or steel', 'The cork is too small', 'The nail is heavier'], answer: 0, evidence: 'made of iron or steel' },
    create: {
      kind: 'sort', title: 'My magnet hunt', bins: ['The magnet pulls it', 'No pull'],
      ask: { young: 'Will the magnet pull it? Put it in the right box.', older: 'Sort your finds: does the magnet pull it, or not?' },
      hint: { young: 'Is it iron or steel?', older: 'Is it made of iron or steel? Magnets pull those.' },
      items: [
        { label: 'A paper clip', pic: Q.PIC_PAPERCLIP, bin: 0, young: true }, { label: 'An iron nail', pic: Q.PIC_NAIL, bin: 0, young: true }, { label: 'A steel screw', pic: Q.PIC_SCREW, bin: 0 }, { label: 'A safety pin', pic: Q.PIC_PIN, bin: 0, young: true },
        { label: 'A wooden block', pic: Q.PIC_WOOD, bin: 1, young: true }, { label: 'A plastic brick', pic: Q.PIC_BRICK_TOY, bin: 1, young: true }, { label: 'Some paper', pic: Q.PIC_PAPER, bin: 1 }, { label: 'A cork', pic: Q.PIC_CORK, bin: 1 },
      ],
    },
  },
  {
    pack: 'rocks', gallery: 'earth',
    miniGames: ['fossil-dig'],
    greet: { young: 'Psst! I am very, very old!', older: 'I am very, very old. Every rock has a story. Want to hear mine?' },
    meet: { young: "Hello! I'm Curio. Let's dig into rocks and fossils!", older: "Welcome to Planet Earth! I'm Curio. Today we're rock detectives: how rocks form, and how fossils end up inside them." },
    find: { young: ['lava', 'fossil'], older: ['lava', 'layers', 'fossil', 'soil'] },
    predict: {
      q: { young: 'Where should we look for a fossil?', older: 'We want to find a fossil. Which rock do you predict is the best place to look?' },
      options: [{ label: 'Rock made in layers', pic: Q.PIC_LAYERS }, { label: 'Rock from a volcano', pic: Q.PIC_VOLCANO }],
      answer: 0, card: 1, evidence: 'found almost only in sedimentary rock',
      result: { young: 'In the layers! That is where fossils hide.', older: 'In the layers! Fossils are found almost only in sedimentary rock, which forms in layers.' },
    },
    experiment: {
      lab: 'rockmaker', card: 0, evidence: 'three main kinds of rock',
      how: { young: 'Tap each machine. Make some rock!', older: 'Use the rock maker in all three ways. Which kind of rock does each one make?' },
      found: { young: 'Rock can come from lava, from layers, or from squeezing.', older: 'There are three main kinds of rock. Igneous rock forms when melted rock cools, sedimentary rock forms from pressed layers, and metamorphic rock is changed by heat and pressure.' },
    },
    why: { q: 'Why is marble called a metamorphic rock?', options: ['It was changed by heat and pressure', 'It formed when lava cooled', 'It was pressed into layers'], answer: 0, evidence: 'changed by heat and pressure' },
    create: {
      kind: 'order', title: 'How a fossil forms',
      ask: { young: 'Put the fossil story in order.', older: 'Put the steps in order, from a living animal to a fossil in a museum.' },
      steps: [{ label: 'An animal dies', pic: Q.PIC_SEA_FLOOR }, { label: 'Mud and sand bury it', pic: Q.PIC_BURIED }, { label: 'More layers pile on top', pic: Q.PIC_LAYERS }, { label: 'The bones turn to stone', pic: Q.PIC_STONE_BONES }, { label: 'Someone digs it up', pic: Q.PIC_DIG }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'weather', gallery: 'earth',
    greet: { young: 'Hello! Did you bring a coat?', older: 'Sunshine, wind or rain? You never know with me. Did you bring a coat?' },
    meet: { young: "Hello! I'm Curio. Let's look out of the weather window!", older: "Welcome to Planet Earth! Today we're weather watchers: clouds, rain, rainbows, snow and wind." },
    find: { young: ['sun', 'rainbow', 'puddle'], older: ['cloud', 'rain', 'rainbow', 'wind', 'puddle'] },
    predict: {
      q: { young: 'The Sun shines on the sea. Where does some water go?', older: 'The Sun warms the sea all day. What do you predict happens to some of the water?' },
      options: [{ label: 'Up into the sky', pic: Q.PIC_VAPOUR }, { label: 'Down into the sand', pic: Q.PIC_SANDCASTLE }],
      answer: 0, card: 1, evidence: 'which rises into the sky',
      result: { young: 'Up into the sky! Then it makes clouds.', older: 'It rises into the sky as vapour, then cools to make clouds.' },
    },
    experiment: {
      lab: 'weather', card: 2, evidence: 'the sun must be behind you',
      how: { young: 'Tap the weather. Can you make a rainbow?', older: 'Change the weather at least four times. Which weather makes a rainbow?' },
      found: { young: 'Sunshine and rain together make a rainbow!', older: 'A rainbow needs sunshine and rain together. To see one, the Sun must be behind you and the raindrops in front.' },
    },
    why: { q: 'Why did the Sunny window have no rainbow?', options: ['A rainbow needs rain as well as sunshine', 'It was too warm', 'Rainbows only come at night'], answer: 0, evidence: 'a rainbow needs sunshine and rain together' },
    create: {
      kind: 'order', title: 'My water cycle',
      ask: { young: 'Where does rain come from? Put it in order.', older: 'Build the water cycle: put each step in order, starting at the sea.' },
      steps: [{ label: 'The Sun warms the sea', pic: Q.PIC_SEA }, { label: 'Water rises as vapour', pic: Q.PIC_VAPOUR }, { label: 'Clouds form', pic: Q.PIC_CLOUD }, { label: 'Rain falls', pic: Q.PIC_RAIN }, { label: 'Rivers carry it back', pic: Q.PIC_RIVER }],
      young: [0, 2, 3],
    },
  },
];
