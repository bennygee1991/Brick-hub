# Brick Hub: rules for Claude Code

Family app for two children: Ezra (4, Reception, cannot read yet) and Ebony-Rose (7, Year 3). Brick Town has ten games; the Homework Hub has eight learning areas. Vite, TypeScript, Three.js, a small Node home server.

The design is in the master pack folder (added with `--add-dir`; called PACK here). Start with `PACK/BUILD-PLAN.md`. Progress is in `docs/BUILD-TRACKER.md`.

## Commands
- `npm test` · `npm run typecheck` · `npm run build` · `npm run dev`
- `npm run models -- <area> [name] --render` builds Blender models
- After the shared changes: `npm run sprites -- <area>`, `npm run palette`, `npm run smoke -- <game>`

## Every session
1. Read the next unticked session in `docs/BUILD-TRACKER.md`, its prompts in `PACK/games/<game>/changes.md`, and that game's `design.md` sections.
2. Line numbers in the packs are from commits 2faf18f and 00d8f37 and will have moved. Find the function by name.
3. If a prompt disagrees with `PACK/shared/changes.md`, the shared one wins. If it disagrees with a "Decided" line in the pack's README, the decision wins.
4. Do only that session's changes. Put other ideas in `docs/later.md`.
5. Run the checks, look at the screen, tick the tracker, commit. Leave the app working.

## Never
- Lose or reset a child's progress. Never rename a saved id. Every save change has a migration and a test.
- Add birthday content or wording, holidays, anything scary, fighting, "Game Over", or anything like gambling.
- Time Ezra, or make him read. Everything he needs is spoken and shown.
- Use a colour outside `src/core/palette.ts` and `art/blender/lib/toybrick.py`.
- Put faces on vehicles or trains, or Brick Town characters in the Homework Hub.
- Change question banks, clues or the learning rules, unless a prompt says so.
- Touch Bible Quest (`src/bible`, `bible/`), beyond shared code it already uses.
- Skip or weaken a test, push to the home server, or use real family data in tests.

## Art
- The Python script in `art/blender/<area>/` is the original. Never edit a `.glb` or an atlas by hand.
- Always open the preview picture and compare it with the prompt before saying a model is done.
- Every model has a code-made fallback, so a missing file never breaks a game.
- Characters that exist are reused, not remade. Shared things come from `art/blender/shared/`.

## Style
- British English in everything the children see or hear. Buttons at least 56 px, 72 px for Ezra.
- One finished level is always at least one star.

## This repo's own rules
- Work on branch `ccr-b227d137-em62zq`. **A push there deploys to the home server by itself (Coolify).** So push only when Bennygee says yes, after the saves (`hh.db`, `bt.db`) are backed up. Commits are fine at any time. No pull request unless asked.
- Nothing a child types, says or draws leaves the home server, and no family names or details go to outside services. No typed chat, no speech recognition.
- Family play is on the home server only. Computer players are always labelled.
- The home server never needs Blender. It serves the finished files.
- Report only what was tested. A browser here is not the family's tablet.
