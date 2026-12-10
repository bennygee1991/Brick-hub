import type { DiscoveryPack } from '../types';
import * as P from '../pics';
import * as R from '../pics3';

export const skeleton: DiscoveryPack = {
  id: 'skeleton', title: 'Skeletons and muscles', added: '2026-12-10', colour: '#D6336C', icon: R.PIC_SKELETON,
  sources: [
    { site: 'Britannica Kids', title: 'Skeletal system', url: 'https://kids.britannica.com/kids/article/skeletal-system/353778' },
    { site: 'Britannica Kids', title: 'Muscle', url: 'https://kids.britannica.com/kids/article/muscle/353503' },
    { site: 'Britannica Kids', title: 'Skeleton (students)', url: 'https://kids.britannica.com/students/article/skeleton/277080' },
  ],
  cards: [
    {
      pic: R.PIC_SKELETON, src: [0, 2],
      young: { title: 'Your skeleton', text: ['Your bones make your skeleton.', 'It holds your body up.'], wow: 'A grown-up has 206 bones!' },
      older: { title: 'The skeleton', text: ['Your **skeleton** is made of bones, and it supports your whole body.', 'An adult skeleton has about 206 bones of many shapes and sizes.'], wow: 'Babies have more bones than grown-ups, because some bones join together as we grow.' },
      words: { skeleton: 'all the bones in a body, joined together' },
    },
    {
      pic: R.PIC_RIBS, src: [0],
      young: { title: 'Keeping you safe', text: ['Bones keep soft parts safe.', 'Your ribs keep your heart safe.'], wow: 'Your skull is a helmet for your brain!' },
      older: { title: 'Protection', text: ['The skeleton **protects** the soft organs inside you.', 'The skull protects the brain, and the rib cage protects the heart and lungs.'], wow: 'Your rib cage is like a strong cage around your heart.' },
      words: { protects: 'keeps safe from harm' },
    },
    {
      pic: R.PIC_KNEE, src: [0, 2],
      young: { title: 'Joints', text: ['Bones meet at joints.', 'Joints let you bend.'], wow: 'Your knees and elbows are joints. Bend them!' },
      older: { title: 'Joints', text: ['A place where two bones meet is called a **joint**.', 'In many joints, smooth cartilage covers the ends of the bones so they can move easily.'], wow: 'Your knees, elbows, hips and fingers all have joints.' },
      words: { joint: 'where two bones meet' },
    },
    {
      pic: R.PIC_TENDON, src: [1],
      young: { title: 'Muscles pull', text: ['Muscles move your bones.', 'Muscles can only pull, never push.'], wow: 'You have muscles all over your body!' },
      older: { title: 'How muscles move bones', text: ['**Tendons** join muscles to bones.', 'When a muscle tightens, it gets shorter and pulls on the bone.', 'When it relaxes, it gets longer again.'], wow: 'Muscles can pull, but they can never push.' },
      words: { Tendons: 'strong cords that join muscles to bones' },
    },
    {
      pic: R.PIC_ARM_BENT, src: [1],
      young: { title: 'Muscle pairs', text: ['Muscles work in pairs.', 'One bends your arm. One straightens it.'], wow: 'Make a muscle! Feel your arm muscle get fat.' },
      older: { title: 'Muscles in pairs', text: ['Muscles work in pairs.', 'When the **biceps** tightens, the elbow bends; when the triceps tightens, the arm straightens.'], wow: 'While one muscle in a pair pulls, the other one relaxes.' },
      words: { biceps: 'the muscle at the front of your upper arm' },
    },
    {
      pic: R.PIC_BEETLE, src: [2],
      young: { title: 'Inside or outside', text: ['A dog has bones inside.', 'A beetle has a hard shell outside.'], wow: 'A jellyfish has no bones at all!' },
      older: { title: 'Skeletons inside and out', text: ['Animals with a backbone, like us, have a skeleton inside the body.', 'Insects and crabs have a hard skeleton on the outside instead, called an **exoskeleton**.'], wow: 'A jellyfish has no skeleton at all.' },
      words: { exoskeleton: 'a hard skeleton on the outside of a body' },
    },
  ],
  tryAtHome: {
    young: 'Make a muscle! Hold your arm. Bend it, then straighten it. What changes?',
    older: 'Put a hand on your upper arm and bend your elbow, then straighten it. Can you feel which muscle gets short and fat each time?',
    pic: R.PIC_ARM_BENT,
  },
  youngQuiz: [
    { q: 'What keeps your heart safe?', options: [{ label: 'Your ribs', pic: R.PIC_RIBS }, { label: 'Your skull', pic: R.PIC_SKULL }], answer: 0, card: 1, evidence: 'Your ribs keep your heart safe' },
    { q: 'Where do bones bend?', options: [{ label: 'At a joint', pic: R.PIC_KNEE }, { label: 'In the middle', pic: P.PIC_BONE }], answer: 0, card: 2, evidence: 'Joints let you bend' },
    { q: 'Can muscles push?', options: [{ label: 'No, they only pull', pic: R.PIC_MUSCLE_SHORT }, { label: 'Yes, they push', pic: R.PIC_MUSCLE_LONG }], answer: 0, card: 3, evidence: 'Muscles can only pull, never push' },
    { q: 'Which animal has its hard part on the outside?', options: [{ label: 'A beetle', pic: R.PIC_BEETLE }, { label: 'A dog', pic: R.PIC_DOG }], answer: 0, card: 5, evidence: 'A beetle has a hard shell outside' },
  ],
  olderQuiz: [
    { kind: 'pick', q: 'What does the skull protect?', options: ['The brain', 'The lungs', 'The stomach'], answer: 0, card: 1, evidence: 'The skull protects the brain' },
    { kind: 'tf', q: 'A joint is where two bones meet.', answer: true, card: 2, evidence: 'A place where two bones meet is called a joint' },
    { kind: 'pick', q: 'What happens when a muscle tightens?', options: ['It gets shorter and pulls', 'It gets longer and pushes', 'It turns into bone'], answer: 0, card: 3, evidence: 'it gets shorter and pulls on the bone' },
    { kind: 'pick', q: 'Which muscle straightens your arm?', options: ['The triceps', 'The biceps', 'The tongue'], answer: 0, card: 4, evidence: 'when the triceps tightens, the arm straightens' },
    { kind: 'tf', q: 'A crab has its skeleton on the inside.', answer: false, card: 5, evidence: 'Insects and crabs have a hard skeleton on the outside instead' },
  ],
};
