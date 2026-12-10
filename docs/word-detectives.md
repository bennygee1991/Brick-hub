# The Word Detective Agency (Tricky Words)

Tricky Words is now the **Word Detective Agency**, for both children. This is step 6a of the
plan. Step 6b, the Spellings workshop, comes next.

**Detective Dot**, a ladybird in a checked deerstalker hat with a magnifying glass, runs the
agency. Every word is a mystery, and every few words make a case.

## The agency's front page

- Dot says hello (or what the next case is about).
- **Case N**: a case file with the next case's name ("The missing bun", "The blue paw prints",
  and so on: eight stories that take turns).
- **My casebook**: every word, in three groups. Tap a word to hear it (and, for Ezra, its
  sentence; for Ebony-Rose, its meaning).
  - **Solved**: five right in a row.
  - **On the case**: tried, not solved yet.
  - **Not opened yet**.
- **The clue board**: a pinned photo of who did it, for each solved case.

## A case

**Cold cases** come first: words already solved that are due to come back (one for Ezra, up to
two for Ebony-Rose). Then each word in the case:

| | Ezra (Year R) | Ebony-Rose (Year 3) |
|---|---|---|
| 1 | **Find the word**: hear it (a grown-up's recording if there is one), tap it among word cards | **Meaning clue**: "It means: a place where you borrow books." Pick the word |
| 2 | **Read it in a sentence**: the sentence is read out; tap the word in it | **In context**: a sentence with a gap; pick the word that fits |
| 3 | | **How it is built**: tap its two parts in order (dis + appear, with what the part means), or clap it and say how many syllables |
| End | **Footprint trail**: Dot says each case word; follow the footprints to whoever did it | **Crack the code**: two homophone sentences (there, their, they're; here, hear; and so on) |

Then **Case solved!**: who did it, a stamp, a photo on the clue board, and Next case.

- A wrong card shakes and fades. At the Explore and Practise levels the right one glows straight
  away; otherwise after two slips.
- Each word's result goes into how the word is going (the same record the grown-ups' lists
  page shows). Answers count towards today's goal, and a case is a round (train tickets as usual).
- **Levels**: Tricky Words now has a level like Number, Tables and Spellings (grown-ups, Learning).
  The level sets how many cards there are to choose from (2 at Explore, 3 at Practise, 3 or 4
  after that) and how many words are in a case (3 to 5).

## The school's words

- **Ezra**: his school booklet's 49 tricky words, in the booklet's order. Each has a short
  sentence written for this app, for example "Mum said yes."
- **Ebony-Rose**: the Year 3 and 4 statutory words from the National Curriculum, about 100 of
  them. Each has:
  - a meaning in child-friendly words;
  - a sentence with a gap;
  - its syllables (left out where people say a word more than one way, like "library");
  - for words with a prefix or suffix, the parts and what they mean.
- These are added once as lists called "School tricky words (booklet)" and "Year 3 and 4 words
  (reading)". Grown-ups can switch them off or delete them like any other list. A deleted one is
  not added back.
- Lists a grown-up adds still work. Their words use the list's own sentences if it has them.
- "Christmas" (on the Year 2 list) is not used: no holiday themes.

## Files

- `src/homework/detective/agency.ts`: the agency, cases, finales, casebook, and the school lists.
- `src/homework/detective/bank.ts`: the words, sentences, meanings, syllables, parts and homophones.
- `src/homework/detective/art.ts`: Dot, the office, case files, the casebook, footprints and stamps.
- `tests/detective.test.ts`: checks on the word bank, the school lists, and both children's cases opening.

## Tested

- Ezra (844 x 390, touch only): opened the agency, a wrong card shook and faded, the close button
  went back to the agency from inside a case, then two cases solved (Find the word, Tap it in the
  sentence, and the footprint trail). Both cases saved with their culprits, the casebook showed
  only the 4 words he had tried as "on the case" (out of 49), the cases and the two clue-board
  photos were still there after a reload, and back to the classroom. No button smaller than 56 px,
  no errors.
- Ebony-Rose (1280 x 800, keyboard only): the same checks, with Meaning, Use it in a sentence,
  syllables and the homophone code. 4 of 104 words on the case, matching the 4 tried. No button
  smaller than 56 px, no errors. The word-parts step comes up only for words with a prefix or
  suffix: it was played in an earlier run, not in this one.
- Opening the agency from the classroom took 0.07 s (Ezra) and 0.2 s (Ebony-Rose).
- This was in a desktop browser with software graphics and no speech voices; it has not been tried
  on a real tablet. Spoken words were not heard, only timed.
- Unit tests: `tests/detective.test.ts` (12), with the full suite at 584 passing.
- Screenshots: `docs/screenshots/dt-01` to `dt-07` (Ezra) and `dt-08` (Ebony-Rose's steps).
