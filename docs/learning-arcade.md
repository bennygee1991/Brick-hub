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

Every cabinet except Try Again has three:

- **Warm-up**: 4 easy ones. Only two answers to choose from, and number answers become choices.
- **Practice** (Ezra: **Play**): 8, no clock. A clue after a first wrong answer, then the hint,
  and the right answer glows (how soon depends on the child's learning level).
- **Challenge** (Ezra: **Big round**): 12 in a row, no clock.

Ebony-Rose has a clock switch on the cabinet screen. It is **off** unless she switches it on.
With it on, the challenge is as many as she can in 60 seconds: one try each, and a wrong answer
shows the right one before moving on. Ezra's arcade never has a clock.

## Scores, bests and review

- Each cabinet and way of playing keeps a **personal best**, the **last score** and the number of
  plays. A timed score is kept apart from an untimed one.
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
- Every answer counts towards the day's goal and tickets and the child's learning level, like
  everywhere else in the Hub.

## Files

- `src/homework/arcade/arcade.ts`: the arcade floor, choosing how to play, a round (choices and
  the number pad, clock), the end of a round, scores and Try Again.
- `src/homework/arcade/cabinets.ts`: the cabinets and their questions.
- `src/homework/arcade/art.ts`: Penny, the cabinets, the room, the rosette and the stopwatch.
- `src/homework/activities.ts`, `classroom.ts`: the new `arcade` table (both children; the tables
  sit a little closer together to fit seven).
- `tests/learningArcade.test.ts`: checks on every cabinet's questions, scores, Try Again, and a
  practice round played to the end for both children.
