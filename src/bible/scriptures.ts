/**
 * The family's chosen scriptures for Bible Quest. Colouring Corner pairs each
 * one with an original picture; the Scripture Garden will use the same list.
 *
 * Only the reference is shown, with a short title, the lesson and one little
 * question written for this app. No Bible translation text is stored here:
 * a grown-up reads the verse with the child from their own Bible.
 */
export interface Scripture {
  id: string;
  /** As shown to the child, e.g. "Psalm 23:1". */
  ref: string;
  /** Short, child-friendly title at the top of the page. */
  title: string;
  /** What it teaches, in a few plain words. */
  teaches: string;
  /** One simple question under the picture. */
  question: string;
  /** A key scripture: it grows as a tree. Grown-ups can change this per child. */
  key?: boolean;
}

export const SCRIPTURES: Scripture[] = [
  { id: 'rev-4-11', ref: 'Revelation 4:11', title: 'Jehovah Made Everything', teaches: 'Jehovah created everything.', question: 'Can you name three things that Jehovah made?' },
  { id: 'ps-83-18', ref: 'Psalm 83:18', title: "God's Name Is Jehovah", teaches: "God's name is Jehovah.", question: 'What is the name of the God who made the stars?', key: true },
  { id: 'eph-4-32', ref: 'Ephesians 4:32', title: 'Be Kind to Each Other', teaches: 'Be kind and forgiving.', question: 'How can you be kind to someone today?' },
  { id: '1th-5-18', ref: '1 Thessalonians 5:18', title: 'Always Say Thank You', teaches: 'Always be thankful.', question: 'What would you like to thank Jehovah for?' },
  { id: 'ps-23-1', ref: 'Psalm 23:1', title: 'Jehovah Takes Care of Us', teaches: 'Jehovah looks after us like a shepherd.', question: 'Who looks after us just like a shepherd looks after his sheep?' },
  { id: 'eph-6-1', ref: 'Ephesians 6:1', title: 'Listen to Your Parents', teaches: 'Listen to and obey your parents.', question: 'How can you help your mum or dad today?' },
  { id: 'josh-1-9', ref: 'Joshua 1:9', title: 'Be Brave', teaches: 'Be courageous because Jehovah is with you.', question: 'Who is with us when we feel scared?' },
  { id: 'col-3-13', ref: 'Colossians 3:13', title: 'Forgive One Another', teaches: 'Forgive one another.', question: 'What could you say to make friends again?' },
  { id: 'acts-20-35', ref: 'Acts 20:35', title: 'Giving Makes Us Happy', teaches: 'Giving makes us happy.', question: 'What could you share with someone?' },
  { id: 'matt-6-9', ref: 'Matthew 6:9', title: 'Talk to Jehovah in Prayer', teaches: 'Pray to Jehovah and honour his name.', question: 'What would you like to say to Jehovah?', key: true },
];

export const scripture = (id: string) => SCRIPTURES.find((s) => s.id === id);
