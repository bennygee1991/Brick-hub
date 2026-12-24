# Later

Ideas and differences found during the big build, to pick up another time.

- **zod warning (found in S-01).** `npm audit` flags `zod` below 4.6.6: very large made-up data could use up memory. The fix is a jump from version 3 to 4, which can break things, so it needs its own small session.
- **Clickety Junction Train Yard.** An unfinished version (`core/yard.ts`, `ui/yard.ts`, `scenes/showroom.ts` and others) was built before the design pack arrived and has not been committed. Compare it with the pack's Clickety Must changes before session Clickety M1.
- **The town draws more than it did (found in S-15).** About 990 draw calls and 746,000 triangles at phone size, against 356 and 666,000 when phones were last slimmed down. Visitors, gardens, road details, weather and shadows have gone in since. Phones ran hot before, so it wants its own session: `npm run smoke -- town`, or `?perf`.
- **On-screen button size, every game but Bolt.** The rule for the round buttons along the top (`.screen.game .btn.round`, 64 px) also catches the Jump and action buttons, so they are 64 px everywhere, not the 96 and 76 they were meant to be, and the grown-ups' Small, Medium and Large choice does nothing for them. One line fixes it (`:not(.tbtn)`), but every game then needs a look at phone size. Found in Bolt 11, which sets its own sizes.
- **Clock hand colours in Maths Quest.** The pack's art sheet asks for purple and teal hands. The clues say "the short red hand" and "the long blue hand", so changing them means rewording every clock clue at the same time. Found in MQ-06.
- Maths Quest: Ezra's mountain is "Little Mountain" on the map but "Measuring Mountain" on its own page and when he wins it, as the pack says. One name would be clearer for a child who can't read.
