# Homework Hub – Claude Code Build Brief

7 December 2026 · Bennygee

## Summary

Build **Homework Hub**: a self-hosted, tablet-first web app where Ebony-Rose (Year 3) and Ezra (Reception) do short, game-like practice sessions matched to the England National Curriculum and EYFS, and parents see progress. It runs on the family home server (Ubuntu, Docker, reached over Tailscale), works offline on the tablets, and has no ads, no accounts with outside services and no tracking.

Three things make it more than a worksheet app:

- **Ezra's Number Rocket**: an adaptive maths track that starts at Reception level and keeps climbing (times tables, place value, early fractions) as fast as he masters it.
- **Ezra's Sound Safari**: phonics practice for hearing and spotting sounds in words, blending, and finishing spellings, following the phase order schools use.
- **Ebony-Rose's Year 3 Quest**: a map of Year 3 English, maths and foundation subjects, plus a spellings slot for the weekly list from school.

The app stands alone. It can later post stars to the family hub star chart and points to the Brick Town games leaderboard through one small, optional API.

**Guesses to confirm** (marked *[guess]* through the brief): the tablets are iPads or Android tablets on the home Wi-Fi; sessions of 10 to 15 minutes; one parent PIN shared by both parents; core content is written into the app, and a weekly Claude review adds new content only after a parent approves it. Everything else can be changed in the build.

## Children and learning tracks

Each child gets their own profile, home screen and tracks. Neither child needs to type a password: they tap their own avatar on a "Who's learning?" screen.

| Child | School year (2026/27) | Reading level assumed | Tracks |
| --- | --- | --- | --- |
| Ebony-Rose | Year 3 (Key Stage 2) | Reads independently | Year 3 Quest: Maths, Spelling and Grammar, Reading, Science, Topic (history, geography, French) |
| Ezra | Reception (EYFS) | Pre-reader or early reader *[guess]* | Number Rocket (adaptive maths), Sound Safari (phonics and spelling) |

**Design rules that follow from the ages:**

- **Ezra's screens need no reading.** Every instruction is spoken aloud, with a big replay button. Answers are taps, drags or a giant number pad. Text appears only as the thing being learned (a letter, a word, a number).
- **Ebony-Rose's screens read like a game, not a test.** Short instructions with an optional speaker button, and questions in small rounds of 5 to 8.
- **Sessions are short.** A daily quest of three activities, about 10 to 15 minutes *[guess]*, then a celebration and a clear "done for today". Extra play is allowed but never required.
- **Difficulty adapts per skill, not per child.** Ezra can be on Year 4 times tables and Reception phonics at the same time, which is the point.

## Curriculum content maps

Content follows the current England National Curriculum (2014) and the EYFS framework. A revised national curriculum is due for first teaching from September 2028, so store every skill with a curriculum tag that can be remapped later ([Schools Week](https://schoolsweek.co.uk/new-curriculum-to-be-introduced-in-2028-as-review-published/)).

### Ezra: Number Rocket (adaptive maths)

The rocket has 8 stages. A short placement game on first use (about 20 questions, getting harder until he misses a few) sets his starting stage for each strand, so he never grinds through work he already knows. Stage contents follow the year-by-year maths programmes of study ([DfE maths programmes of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)).

| Stage | Rough level | Skills |
| --- | --- | --- |
| 1 Launch pad | Reception (EYFS goals) | Count to 20 and back, subitise dots to 5, number bonds to 5, more or fewer, simple patterns |
| 2 Lift-off | Reception stretch | Number bonds to 10, count to 100, odd and even, doubling and halving to 20, sharing equally |
| 3 Orbit | Year 1 | Add and subtract within 20, count in 2s, 5s and 10s, one more or less to 100, missing numbers |
| 4 Moon | Year 2 | 2, 5 and 10 times tables, place value to 100, add and subtract two-digit numbers, halves and quarters |
| 5 Mars | Year 3 | 3, 4 and 8 times tables, place value to 1,000, related division facts, simple word problems (read aloud) |
| 6 Jupiter | Year 4 | All tables to 12 x 12 with division facts, a 6-second-per-question "speed run" like the Year 4 multiplication check |
| 7 Saturn | Year 5 stretch | Square numbers, factors and multiples, multiply two-digit by one-digit, fractions of amounts |
| 8 Deep space | Puzzle mode | Number puzzles with no ceiling: missing-number pyramids, magic squares, "make 24", multi-step problems |

**Adaptive rules (starting values, tune in testing):**

- A skill counts as mastered at 90% correct over its last 20 questions, with a median answer time under 5 seconds for fact recall.
- Below 70% over the last 10 questions, the engine quietly mixes in easier questions from the stage before. It never shows a "you went down" message.
- Facts he has mastered come back on a spaced-review schedule (Leitner boxes: 1, 3, 7, 14 days), so times tables stay sharp.
- New stages unlock one skill at a time. A parent can unlock or lock any stage from the dashboard.

### Ezra: Sound Safari (phonics and spelling)

Phonics follows the phase order shared by most DfE-validated systematic synthetic phonics programmes (Letters and Sounds style). The DfE list now has 45 validated programmes, and the order of sounds differs slightly between them, so the app must let a parent pick the order *[guess: Little Wandle Letters and Sounds Revised as the default]* ([DfE list of validated phonics programmes](https://www.gov.uk/government/publications/choosing-a-phonics-teaching-programme/list-of-phonics-teaching-programmes)).

| Phase | When (typical) | Sounds and words |
| --- | --- | --- |
| 2 | Reception, autumn | s a t p, i n m d, g o c k, ck e u r, h b f l, ff ll ss; CVC words like sat, pin, dog; first tricky words (the, I, to) |
| 3 | Reception, spring | j v w x, y z zz qu, ch sh th ng nk; ai ee igh oa oo ar or ur ow oi ear air er; words like chip, rain, night |
| 4 | Reception, summer | No new sounds; longer words with adjacent consonants: frog, stamp, crunch, sandpit |
| 5 (stretch) | Year 1 | Alternative spellings: ay, ou, ie, ea, oy, ir, ue, aw, wh, ph, ew, oe, au, split digraphs a-e i-e o-e u-e |

**Activities for each sound:**

1. **Sound spotting**: hear a sound, tap the picture that starts with it, then ends with it, then has it in the middle.
2. **Where's the sound?**: a word is said, the child drags a marker to the beginning, middle or end box.
3. **Blend it**: sound buttons under a word light up as each sound plays, the child blends and taps the matching picture.
4. **Finish the spelling**: a picture and a partly built word (c _ t, sh _ p, r _ _ n). The child drags letter tiles or a digraph tile to complete it. Later rounds leave more gaps until they build the whole word.
5. **Tricky word pop**: tap the bubble that says the spoken tricky word.

**Audio is the hardest part.** Phonics needs pure sounds ("mmm", not "muh"), which device text-to-speech gets wrong. Ship a recorded set of 44 phonemes and record whole words once. The app should include a simple in-app recorder so a parent can record or re-record any sound to match how school says it.

### Ebony-Rose: Year 3 Quest

**Maths** (Year 3 programme of study, same adaptive engine as Ezra, starting at Year 3):

- Place value to 1,000; count in 4s, 8s, 50s and 100s; 10 or 100 more or less
- Add and subtract three-digit numbers, mentally and in columns, with estimating and checking
- 3, 4 and 8 times tables, then all tables to 12 x 12 to prepare for the Year 4 multiplication check
- Fractions: tenths, fractions of amounts, equivalent fractions, adding within one whole
- Measures: length, mass and capacity; money and change; perimeter; telling time including Roman numerals and 24-hour clocks
- Shapes, right angles, parallel and perpendicular lines; reading bar charts and pictograms

**Spelling and grammar:**

- **School spellings slot**: a parent types in the weekly list from school; the app turns it into Look, Say, Cover, Write, Check plus a Friday test game. This is likely the most used feature *[guess]*.
- Year 3 and 4 statutory word list (100 words like accident, believe, February), and prefixes (un-, dis-, mis-, re-, in-), suffixes (-ly, -ation, -ous) and homophones (bear and bare)
- Grammar: a or an, word families, conjunctions (when, because, although), prepositions, adverbs of time, present perfect tense, speech marks, paragraphs

**Reading:** short original passages (fiction, non-fiction and poems, 150 to 400 words) with 5 questions each: find it, explain it, word meaning, predict. Written for the app; no copyrighted text.

**Science** (Year 3 topics): plants, animals including humans (food groups, skeletons and muscles), rocks, fossils and soils, light and shadows, forces and magnets. Format: sort-it games, label-the-diagram, true or false, and simple "what would happen if" questions.

**Topic:** history (Stone Age to Iron Age, a common Year 3 topic *[guess]*), geography (UK countries, cities and counties, compass points, Europe map) and French (greetings, numbers 1 to 20, colours, days). Schools pick their own history and geography topics, so a parent can switch topic packs on or off to match the term.

## Activity types, fun and rewards

The fun comes from bright feedback, collecting and visible progress, not from pressure. Every activity is built from a small set of reusable game types so new content is just data.

**Reusable game types** (each takes a JSON content item):

| Game type | Used for |
| --- | --- |
| Tap the answer (2 to 4 big choices) | Sound spotting, number bonds, grammar, science facts |
| Drag to build | Finish the spelling, place value blocks, sentence building |
| Number pad answer | Times tables, sums, missing numbers |
| Sort into groups | Odd and even, living or not, nouns and verbs |
| Match pairs | Tricky words, fraction pictures, French words |
| Speed run (optional timer) | Times tables and number facts, beating your own best only |
| Reading passage + questions | Ebony-Rose reading |
| Look, Say, Cover, Write, Check | Spellings, with finger-writing on screen or typing |

**Fun layer:**

- **Worlds**: Ezra flies the Number Rocket through planets and explores Sound Safari habitats; Ebony-Rose travels a Quest map with an island per subject. Completed skills light up on the map.
- **Avatar and collection**: each child picks a creature buddy that reacts to answers. Stars earned unlock outfits, stickers and new buddies in a shop. Cosmetic only.
- **Daily quest**: three activities picked by the engine (one new skill, one review, one free choice). Finishing gives a chest with a guaranteed sticker. No random paid-style loot boxes.
- **Celebrations**: short sound and confetti on each correct answer, bigger ones on mastering a skill. Wrong answers get a gentle "try again" and a hint, never a buzzer.
- **Family goal**: both children's stars fill one shared meter toward a parent-set real reward, such as a film night *[guess]*.
- **Gentle streaks**: days in a row are celebrated, but missing a day never resets anything visible.

**Rewards rules:** stars are earned for effort and mastery (finishing a session, a correct answer after a hint, mastering a skill), not just speed. A parent can set real-world rewards and approve them from the dashboard.

## Parent dashboard, safety and privacy

The parent area sits behind a 4 to 6 digit PIN and shows, per child, what they practised, what they have mastered and where they are stuck.

**Dashboard features:**

- **Skill map**: every skill as a tile coloured not started, learning, mastered or needs review, grouped by subject and stage.
- **This week**: minutes practised per day, sessions completed, stars earned, and the 5 trickiest items (for example 7 x 8, or the "igh" sound).
- **Spellings**: enter the weekly school list, see each word's results, print a test sheet.
- **Controls**: daily time limit, quiet hours (no access after bedtime), lock or unlock stages and topic packs, pick the phonics order, re-record sounds.
- **Rewards**: set real-world rewards and approve claims.
- **Data**: export and import a JSON backup, reset a child's progress.

**Kid-safe rules (non-negotiable):**

- No ads, analytics, trackers, third-party fonts, CDNs or embedded videos. Every asset is bundled and served from the home server.
- No chat, no free-text sharing, no external links in child screens.
- No sign-up and no personal data beyond a first name, avatar and year group.
- Reachable only inside the family's Tailscale network or home Wi-Fi, never exposed to the internet.
- A strict Content Security Policy that blocks any outside network call from the tablets, checked by an automated test. The only outside call is the server's opt-in weekly Claude review, described below.
- Content written for the app, original art (or CC0 asset packs, as in Brick Town), British English spelling and UK money and units throughout.

## Tech stack, hosting and data

One Docker container on the home server serves the app and stores progress in SQLite; the tablets cache the app and keep working when the server or Wi-Fi drops. The stack below is a suggestion that matches the Brick Town brief; Claude Code may swap parts if it explains why.

| Part | Choice | Why |
| --- | --- | --- |
| Front end | Vite + React + TypeScript, installable PWA (vite-plugin-pwa) | Same toolchain as Brick Town; installs to the tablet home screen |
| Animation and sound | CSS and Framer Motion for UI, Howler.js for audio, optional PixiJS for game scenes | Light enough for older tablets |
| Offline store | IndexedDB (Dexie) on each tablet with a sync queue | Lessons and attempts work offline and sync later |
| Server | Node + Fastify + SQLite (better-sqlite3), one container | Tiny footprint for the Fujitsu Q520 (8 GB RAM) |
| Content | JSON or YAML files in the repo, validated with zod at build time | New questions are data, not code |
| Question generators | Seeded procedural generators for maths | Endless fresh questions with known difficulty |
| Hosting | docker compose, behind `tailscale serve` with HTTPS | Service workers (offline mode) need HTTPS |
| Backups | Nightly SQLite copy to the server's 2 TB USB drive | Fits the existing backup plan |

**HTTPS matters.** Tablets can only install the app and work offline over HTTPS. The simplest path is installing the Tailscale app on each tablet and opening `https://<server>.<tailnet>.ts.net`; the brief assumes this *[guess]*.

**Core data model:**

- **Child**: name, avatar, year group, settings
- **Skill**: id, subject, strand, stage, curriculum tag, prerequisites
- **ContentItem**: id, skill, game type, payload, difficulty, audio refs
- **Attempt**: child, item, correct, time taken, hints used, timestamp, device
- **SkillState**: child, skill, mastery score, Leitner box, next review date
- **Session**, **StarLedger**, **Reward**, **SpellingList**, **AudioClip**

**Optional integrations (off by default):** an outbound event hook that posts "stars earned" to the family hub star chart and "points earned" to the Brick Town leaderboard, plus a read-only `/api/summary` endpoint. The hub works fully without either.

## Progress tracking and the weekly Claude review

Every Sunday night *[guess]* a script on the server sends each child's week of progress to Claude, which suggests next week's plan and new practice content one step above their level. Nothing reaches the children until a parent approves it.

**What is tracked (already in the data model):** every attempt with right or wrong, time taken and hints used; mastery per skill; review dates; minutes per day; the trickiest items. A nightly job rolls these up into a weekly summary per child.

**How the weekly review works:**

1. **Build the summary.** For each child, the script makes a compact JSON report: year group, skills mastered this week, skills in progress with accuracy and speed, the 10 most-missed items, time practised, and last week's plan.
2. **Ask Claude.** One request per child to the Anthropic API, with the curriculum skill list and content schema in the prompt. Claude returns structured JSON (using structured outputs so it always matches the schema) with: a short note for parents, next week's focus skills, difficulty changes per skill, and a new content pack (for example 40 maths questions, 20 phonics words, 2 reading passages, one stretch puzzle set).
3. **Check it automatically.** The server validates the pack against the content schema, recomputes every maths answer in code, checks phonics words only use sounds the child has been taught (plus one new sound as stretch), and rejects anything with links, names or off-topic text.
4. **Parent approves.** The dashboard shows a "New this week" card per child with the parent note, the plan, and a preview of every new item. A parent can approve all, remove items, or reject the pack. Only approved items go live.
5. **Measure it.** The next week's summary includes how the child did on last week's Claude content, so the plan can adjust up or down.

**The stretch rule** written into the prompt: aim for about 80% success. About 70% of new items at the child's current level, 20% one step above, and 10% "challenge" items two steps above, marked with a special badge. For Ezra's maths, Claude may move him up a stage if mastery data supports it; it never moves a child down, only slows the pace.

**Privacy rules for the API call:**

- No names, photos, voice recordings, school name or free text the children typed. Each child is sent as a random ID (for example `child-7f3a`) with their year group only.
- The API key lives only on the server in an environment file, never in the app or on tablets.
- The script logs exactly what it sent, so a parent can view each week's request in the dashboard.
- One setting turns the whole feature off; the app keeps working on its built-in content.

**Model and cost:** use Claude Opus 5.5 (`claude-opus-5-5`) through the official TypeScript SDK (`@anthropic-ai/sdk`), with structured outputs and the refusal fallback option switched on. It is not urgent, so the script can use the Message Batches API at half price. Rough cost *[estimate]*: about 20,000 tokens in and 10,000 out per child per week, so roughly 25 to 30p per child per week before the batch discount, or about £1 to £2 a month for both children. It needs an Anthropic API account at console.anthropic.com, which is separate from a Claude.ai subscription and billed per use.

## Build phases and acceptance

Build in six phases, each one usable on its own, starting with Ezra's maths because that is what he will enjoy most.

1. **Foundations**: repo, Docker compose, PWA shell, "Who's learning?" screen, parent PIN, data model, sync, the adaptive engine and three game types (tap, drag, number pad).
2. **Number Rocket**: placement game, stages 1 to 8 with maths generators, spaced review, rocket map and buddy.
3. **Sound Safari**: phonics phases 2 to 5, five activity types, bundled phoneme audio and the parent recorder.
4. **Year 3 maths and spellings**: Ebony-Rose's Quest map, maths strands, weekly school spellings, statutory word list.
5. **English, science and topic**: grammar, 20 reading passages to start, science and topic packs.
6. **Polish**: parent dashboard charts, rewards shop, family goal, backups, optional integrations, and the weekly Claude review with parent approval.

**Done means:**

- [ ] Installs from Safari or Chrome on a tablet over the Tailscale HTTPS address, and a full session works with Wi-Fi turned off, then syncs.
- [ ] Ezra can complete every Sound Safari and Number Rocket activity without reading any text.
- [ ] The adaptive engine moves a simulated "strong" child from stage 1 to stage 6 and a simulated struggling child stays put, in automated tests.
- [ ] No request leaves the tablets, and the only one leaving the server is the weekly Claude review, checked by a test that fails on any other outside URL.
- [ ] Lighthouse PWA and accessibility checks pass; touch targets at least 48 px; works on a 2018-era iPad *[guess]*.
- [ ] `docker compose up` on a fresh Ubuntu box gives a working app in under 5 minutes, with a README for backups and adding content.

### Prompt to paste into Claude Code

```text
You are building "Homework Hub", a self-hosted kids' learning web app for my family.
Read the attached brief (homework-hub-brief.md) in full before writing code.

Goals: fun, short, tablet-first practice for Ebony-Rose (Year 3, England National
Curriculum) and Ezra (Reception/EYFS, very strong at maths). Ezra needs an adaptive
maths track (Number Rocket) that ramps beyond Reception, and phonics (Sound Safari):
hearing sounds in words, blending, and finishing spellings.

Hard rules: no ads, analytics, trackers, CDNs or outside network calls
(except the opt-in weekly Claude review on the server, with parent approval); British English;
all assets bundled; runs as one Docker container on a small Ubuntu server behind
`tailscale serve` HTTPS; works offline on tablets as a PWA and syncs later.

Start with Phase 1 and Phase 2 from the brief. First propose the repo layout, data model
and adaptive-engine design in a short plan and wait for my OK. Then build, with tests for
the adaptive engine and maths generators. Mark anything you are guessing with TODO(guess).
```

### Questions for later

- Which phonics programme does Ezra's school use? The app defaults to Little Wandle order until told.
- Which history and geography topics is Ebony-Rose's class doing this year?

### Sources

- [DfE: National curriculum in England, mathematics programmes of study](https://www.gov.uk/government/publications/national-curriculum-in-england-mathematics-programmes-of-study/national-curriculum-in-england-mathematics-programmes-of-study)
- [DfE: List of validated phonics teaching programmes](https://www.gov.uk/government/publications/choosing-a-phonics-teaching-programme/list-of-phonics-teaching-programmes) (updated 2 December 2026)
- [GOV.UK: The national curriculum](https://www.gov.uk/national-curriculum)
- [Schools Week: New curriculum to be introduced in 2028](https://schoolsweek.co.uk/new-curriculum-to-be-introduced-in-2028-as-review-published/)
