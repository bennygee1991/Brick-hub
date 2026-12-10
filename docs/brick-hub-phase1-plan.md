# Brick Hub: Phase 1 audit and plan (December 2026)

Source briefs (kept in `docs/briefs/`): the Master Creative Rebuild prompt, the Homework Hub
Year R and Year 3 blueprint, and the Game Worlds Expansion prompt. All three say the same thing
first: audit, plan, then build **one world at a time**, polished and tested with the children
before moving on. This is that audit and plan. Nothing has been rebuilt yet.

## 1. What already exists (worth keeping)

| Area | What's there now | Keep? |
| --- | --- | --- |
| Family core | Two children (Ezra, Year R; Ebony-Rose, Year 3), grown-up PIN, home server sync, pseudonymous ids, train tickets earned by homework | Yes, it is the backbone |
| Homework Hub | One 3D classroom per child (blue "rocket" room, purple "quest" room) with tables for Number Rocket, Times Tables, Maths Quest, Spellings, Tricky Words, French, Discovery Table and Speed Run; spoken instructions; picture visuals | Content and engine yes; the *look* is the part to rebuild |
| Adaptive learning | Per **skill** (not per child): mastery at 90% over 20, fast track, quiet easier mix-ins when struggling, spaced review 1/3/7/14/30 days. Grown-up caps (e.g. Number Rocket max stage, school tables) | Yes, it already matches the blueprint's adaptive rules closely |
| Word lists | Grown-ups paste spellings and tricky words; spelling-test reminders | Yes |
| Brick Town | 3D village, two sides, each child's house, Town Hall boards, shop, station and ticket clock, picture signs | Yes |
| Games | 10 games: Bolt, Tumbledown Tower, Comet Couriers, Turbo Town, Pebble Hollow, Block Builder, Dream House, Dragon's Secret, Bobbin, and Clickety Junction (early access, 2 of 10 milestones) | Yes, expand one at a time |
| Game difficulty | One setting **per player** (Easy, Normal, Hard, Expert) shared by every game | Needs changing (see 3) |
| Tests | 374 unit tests, Playwright checks per milestone, load under 5 s | Yes |

## 2. Gaps against the blueprints

1. **Homework worlds all look alike.** Same classroom, same table style. The blueprint wants eight
   different places (space, inventor's workshop, adventure map, word workshop, detective agency,
   French town, museum, arcade), each with its own characters and art.
2. **Year R and Year 3 differ in numbers, not in teaching style.** Year R needs play-led,
   spoken, hands-on activities (subitising, ten frames, finger patterns, drag to group);
   Year 3 needs explaining, reasoning and multi-step problems.
3. **No per-subject level the grown-up can see and set.** Skills adapt, but there is no
   "Explore / Practise / Develop / Challenge / Extend" per subject, and no switch to turn
   automatic adjustment off.
4. **Game difficulty is per player, not per game.** Changing Turbo Town changes Bolt too.
5. **Accessibility is mixed up with ability.** Easy turns on helpers; there are no separate
   reduced-motion, bigger-text or audio-always settings that leave the learning level alone.
6. **No curriculum tags.** Skills have ids and stages but are not tagged to EYFS / National
   Curriculum statements, so the grown-up area can't say "what they have covered".
7. **No learning journal or real-world missions.**

## 3. Plan, in order (each step shown to you before the next)

### Step 1: Learning foundations (no visual change for the children)
- **Per-subject learning profile** per child: subject → level (Explore, Practise, Develop,
  Challenge, Extend), *auto* on/off, start level. Derived from the existing skill data, so no
  progress is lost. Kept under the family save, with a migration test on real old saves.
- **Curriculum tags** on every question skill: year group, EYFS area or NC statement, prerequisite.
- **Per-game difficulty** per child: `profile.difficulty` becomes the default, and each game can
  override it (Gentle, Standard, Challenge, plus helpers such as longer time windows, more checkpoints).
  Tests: siblings separate; one game's change leaves others alone; survives reload.
- **Accessibility settings** kept apart: reduced motion, larger text, always read aloud, hold-to-tap.
- **Grown-up area**: per subject "can do confidently / practising / might like more support",
  covered skills, change over time. Plain words, no grades.

### Step 2: Number Rocket, the first complete world (the quality bar)
- Its own place: a space port with planets (Number, Addition, Subtraction, Pattern, Fraction,
  Measure). Original characters (the brief suggests a young explorer and a small robot; we design
  our own, no faces copied from anywhere).
- **Ezra (Year R):** numbers to 10 with things to touch: count moon rocks, subitise dice and
  finger patterns, ten frames, one more / one less, more / fewer, bonds to 5 and 10, patterns. All spoken.
- **Ebony-Rose (Year 3):** place value to 1,000, column add and subtract, counting in 4s, 8s,
  50s, 100s, fractions and tenths, estimate then check.
- Show the idea as a picture first, then the question. Wrong answers get a clue and a second go.
- Done when both children play it start to finish on the tablet, the grown-up area shows it
  correctly, and you've watched them try it.

### Step 3 onwards (one at a time, after you've seen the children play the last one)
Spellings and Tricky Words → Times Tables and Maths Quest → Discovery Museum → French Town →
Speed Run → full Homework Hub polish → then Brick Town identity → then games one at a time.

## 4. Decisions for you

1. **Order of work.** The earlier plan was Clickety C5/C6 next, then Paintpot Studio, then
   Wildwhistle. The new briefs put the Homework Hub (foundations, then Number Rocket) first.
   Recommendation: do **Step 1 and Number Rocket next**, and pause Clickety at early access
   (it is playable now) and the new games until then.
2. **Game order.** The two briefs disagree slightly (Master: Pebble Hollow, Bolt, Bobbin,
   Clickety...; Expansion: Pebble Hollow, Bolt, Comet, Turbo...). Recommendation: Clickety
   first (half built, Ezra loves trains), then Pebble Hollow, Bolt, Bobbin.
3. **Characters.** The blueprint names characters (an explorer and robot for Number Rocket, an
   inventor and helper for Times Tables). Happy for us to design our own original versions?

## 5. Ground rules carried forward
- Original art only. The mood pictures in the blueprint are references for feel, never copied.
- Nothing children type, say or draw leaves the home server; names never go to outside services.
- Picture-first, everything spoken, big touch targets, no holiday themes, trains have no faces.
- Test on touch and keyboard, load in under 5 s, report only what was actually tested.
