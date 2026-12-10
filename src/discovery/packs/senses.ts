import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as R from '../pics3';

export const senses: DiscoveryPack = {
  id: 'senses', title: 'My five senses', added: '2026-12-10', colour: '#8B5CF6', icon: R.PIC_SENSES,
  sources: [
    { site: 'Britannica Kids', title: 'Senses', url: 'https://kids.britannica.com/kids/article/senses/353759' },
    { site: 'Britannica Kids', title: 'Tongue', url: 'https://kids.britannica.com/kids/article/tongue/400193' },
  ],
  cards: [
    {
      pic: P.PIC_EYE, src: [0],
      young: { title: 'Seeing', text: ['We see with our eyes.', 'Eyes need light to see.'], wow: 'In the dark, your eyes cannot see at all!' },
      older: { title: 'Sight', text: ['We see with our **eyes**.', 'Light goes into our eyes, and our brain works out what we are looking at.'], wow: 'There are five main senses: sight, hearing, smell, taste and touch.' },
      words: { eyes: 'the body parts we see with' },
    },
    {
      pic: P.PIC_EAR, src: [0],
      young: { title: 'Hearing', text: ['We hear with our ears.', 'Sounds go into our ears.'], wow: 'Cover your ears when it is very loud!' },
      older: { title: 'Hearing', text: ['We hear with our **ears**.', 'Sounds travel through the air and into our ears, and our brain tells us what they are.'], wow: 'Our ears also help us keep our balance.' },
      words: { ears: 'the body parts we hear with' },
    },
    {
      pic: P.PIC_NOSE, src: [0],
      young: { title: 'Smelling', text: ['We smell with our nose.', 'Smell can warn us, like smelling smoke.'], wow: 'Hold your nose and food tastes of less!' },
      older: { title: 'Smell', text: ['We smell with our **nose**.', 'Smell helps us enjoy food, and it can warn us of danger, like smoke.'], wow: 'Smell and taste work together: when your nose is blocked, food tastes of less.' },
      words: { nose: 'the body part we smell with' },
    },
    {
      pic: R.PIC_TONGUE, src: [0, 1],
      young: { title: 'Tasting', text: ['We taste with our tongue.', 'Lemons are sour. Honey is sweet.'], wow: 'Your tongue has lots of tiny taste buds!' },
      older: { title: 'Taste', text: ['We taste with our tongue, which is covered in **taste buds**.', 'Taste buds can tell sweet, salty, sour, bitter and umami (savoury).'], wow: 'Umami is the savoury taste, like in cheese or tomatoes.' },
      words: { 'taste buds': 'tiny parts on the tongue that sense flavours' },
    },
    {
      pic: R.PIC_HAND, src: [0],
      young: { title: 'Touching', text: ['We feel with our skin.', 'Ice feels cold. A teddy feels soft.'], wow: 'Your skin covers all of you!' },
      older: { title: 'Touch', text: ['We feel with our **skin**.', 'Skin can sense heat, cold, pressure and pain, which helps keep us safe.'], wow: 'Feeling pain is useful: it tells us to move away from danger.' },
      words: { skin: 'the outside covering of the body' },
    },
  ],
  tryAtHome: {
    young: 'Close your eyes. A grown-up gives you something to smell or feel. Can you guess it?',
    older: 'Make a mystery box: a grown-up hides an object, and you use touch only to describe it before you guess.',
    grownUp: 'For smell and taste games, use safe foods only, and check for allergies first.',
    pic: R.PIC_SENSES,
  },
  youngQuiz: [
    { q: 'What do we see with?', options: [{ label: 'Our eyes', pic: P.PIC_EYE }, { label: 'Our ears', pic: P.PIC_EAR }], answer: 0, card: 0, evidence: 'We see with our eyes' },
    { q: 'What do we smell with?', options: [{ label: 'Our nose', pic: P.PIC_NOSE }, { label: 'Our hands', pic: R.PIC_HAND }], answer: 0, card: 2, evidence: 'We smell with our nose' },
    { q: 'Which one is sour?', options: [{ label: 'A lemon', pic: R.PIC_LEMON }, { label: 'Honey', pic: R.PIC_HONEY }], answer: 0, card: 3, evidence: 'Lemons are sour' },
    { q: 'How does ice feel?', options: [{ label: 'Cold', pic: R.PIC_ICE }, { label: 'Soft', pic: P.PIC_CAT }], answer: 0, card: 4, evidence: 'Ice feels cold' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'How many main senses are there?', options: ['Five', 'Three', 'Ten'], answer: 0, card: 0, evidence: 'There are five main senses' },
    { kind: 'tf', q: 'Our ears help us keep our balance.', answer: true, card: 1, evidence: 'Our ears also help us keep our balance' },
    { kind: 'pick', q: 'What happens to taste when your nose is blocked?', options: ['Food tastes of less', 'Food tastes of more', 'Nothing changes'], answer: 0, card: 2, evidence: 'when your nose is blocked, food tastes of less' },
    { kind: 'pick', q: 'Which of these is a taste?', options: ['Bitter', 'Loud', 'Bright'], answer: 0, card: 3, evidence: 'sweet, salty, sour, bitter and umami' },
    { kind: 'tf', q: 'Feeling pain can help keep us safe.', answer: true, card: 4, evidence: 'it tells us to move away from danger' },
  ],
};
