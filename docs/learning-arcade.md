# The Learning Arcade (step 7, Speed Run)

An optional arcade for both children: a new table in the classroom, next to the Word
Detectives. Penny, a cheerful golden token, runs a bright arcade of challenge cabinets. Each
cabinet is quick practice of something the children already learn elsewhere in the Hub, never
new teaching.

The old Speed Run (60 seconds of times tables) is still where it was, inside the Times Tables
area. The arcade is the brief's wider version of it.

## The cabinets

**Ezra (Year R).** Everything is tap to answer, read aloud, with pictures first.

| Cabinet | What it asks | Built from |
| --- | --- | --- |
| Count & Match | how many rocks, dots, fingers; match a number to a ten frame; one more, one less | Number Rocket's Year R skills |
| Sound Pop | hear a sound, tap its letters | the phonics sounds taught so far (the grown-ups' phonics setting) |
| Word Pop | hear a tricky word, find it | his tricky-word lists (the booklet words if he has none) |
| Shape Parade | repeating patterns, 2-D shapes, longer and shorter, heavier and lighter | Number Rocket's Year R skills |
| Try Again | questions he missed before | the arcade's own record |

**Ebony-Rose (Year 3).**

| Cabinet | What it asks | Built from |
| --- | --- | --- |
| Mental Maths | add and subtract three-digit numbers, 10 or 100 more or less, counting in 4s, 8s, 50s and 100s | Year 3 maths |
| Table Blaster | times tables facts, including missing numbers | her school tables; facts she has missed come back more often |
| Spelling Sprint | which spelling is right (the word and two near misses) | the Year 3 and 4 words |
| Word Meanings | which word means...? | the Year 3 and 4 words with meanings (only meanings that don't give the word away) |
| Mixed Bag | a bit of all four | |
| Try Again | questions she missed before | the arcade's own record |

## Ways to play

**Ezra** taps a cabinet and plays straight away: 6 questions. The first two in each cabinet each
day are warm-ups, with only two answers to choose from. Once he has played a cabinet twice, the
end card also offers a **Big round** of 8 (a glowing star button, and Penny says so).

**Ebony-Rose** has three ways to play every cabinet except Try Again:

- **Warm-up**: 4 easy ones. Only two answers to choose from, and number answers become choices.
- **Practice**: 8, no clock. A clue after a first wrong answer, then the hint,
  and the right answer glows (how soon depends on the child's learning level).
- **Challenge**: 12 in a row, no clock.

Ebony-Rose has a clock switch on the cabinet screen. It is **off** unless she switches it on.
With it on, the challenge is as many as she can in 60 seconds: one try each, and a wrong answer
shows the right one before moving on. Ezra's arcade never has a clock.
The clock counts play, not time: it waits while the app is hidden or paused, and while a word is
being said (3 seconds at the most).

## Scores, bests and review

- Each cabinet and way of playing keeps a **personal best**, the **last score** and the number of
  plays. A timed score is kept apart from an untimed one, and the floor shows both ("Best 7 / 8",
  and the stopwatch with her best on the clock). Ezra's floor shows no scores.
- The end of a round shows how many were right first time (a row of coins for Ezra), and for
  Ebony-Rose the accuracy, her best, and the change since last time.
- Kind words only: a new best, every one right, "That's 2 more than last time!", "The same as last
  time. Nice and steady!", or "Every go makes your brain stronger." Never anything about being
  slow, and never anyone else's score: there are no leaderboards and the two children's scores
  are never shown together.
- **Review**: the end of a round lists the ones to practise with the right answers (Ezra can tap
  to hear each one), and a **Try these** button plays them again straight away.
- **Try Again cabinet**: missed questions wait here (up to 20). Getting one right first time takes
  it off the list.
- Every answer goes through the Hub's shared scoring (`src/homework/scoring.ts`): the day's goal
  and ticket, the learning level of its own subject, the skill itself, and the tables facts to
  practise. A round of 4 or more counts as a round; shorter ones add up (4 answers make one).

## Tested

- Ezra (844 x 390, touch only): opened the arcade. Try Again with nothing in it said so and
  stayed on the floor. Then a warm-up (Count & Match) and a practice round at Sound Pop, Word Pop
  and Shape Parade, with one wrong answer on purpose in two of them: the end showed it under
  "Let's look again". A score was kept for every cabinet, and a second go at Sound Pop gave
  "A new best!". Try Again then had the 2 missed questions; getting them right emptied it.
  He has no clock switch, and his big round was 12 questions with no clock. Scores and bests
  were still there after a reload, then back to the classroom. No button smaller than 56 px, no
  errors.
- Ebony-Rose (1280 x 800, keyboard only): the same checks with Mental Maths (warm-up), Table
  Blaster, Spelling Sprint, Word Meanings and Mixed Bag, using the number pad (digits, Backspace
  and Enter) as well as choices. The clock was off until she switched it on; the timed challenge
  showed the clock, ended after 61 s ("7 right in 60 seconds"), and its score was kept apart
  from the untimed ones. Still there after a reload. No button smaller than 56 px, no errors.
- Opening the arcade from the classroom took 0.09 s (Ezra) and 0.23 s (Ebony-Rose).
- Fixed after those runs and checked again: the end card no longer stretches to the full height
  on a big screen, and the review row sits together in the middle (screenshot `la-11`).
- The classroom was checked at both sizes with the arcade in the back row (`la-12`).
- This was in a desktop browser with software graphics and no speech voices; it has not been tried
  on a real tablet. Sounds and spoken words were not heard, only timed.
- Unit tests: `tests/learningArcade.test.ts` (12), with the full suite at 611 passing.
- Screenshots: `docs/screenshots/la-01` to `la-06` (Ezra) and `la-07` to `la-12` (Ebony-Rose).

## Files

- `src/homework/arcade/arcade.ts`: the arcade floor, choosing how to play, a round (choices and
  the number pad, clock), the end of a round, scores and Try Again.
- `src/homework/arcade/cabinets.ts`: the cabinets and their questions.
- `src/homework/arcade/art.ts`: Penny, the cabinets, the room, the rosette and the stopwatch.
- `src/homework/activities.ts`, `classroom.ts`: the new `arcade` table for both children. It
  stands in the back row like the Discovery Table, so the front row still fits the screen.
- `tests/learningArcade.test.ts`: checks on every cabinet's questions, scores, Try Again, and a
  practice round played to the end for both children.
