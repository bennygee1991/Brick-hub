# Block Builder

A slice of hillside to dig into and build on, with Digby the Mole as foreman. The code is in `src/games/blocks/`.

## How it plays

1. **The Quarry gate** opens first: three worlds on a shelf, Digby's board, and the challenges. A world is cleared only by
   holding its crate for a second and a half, then saying Yes twice. Gems, stars, challenges and snaps always stay.
2. **In a world**: the belt along the bottom has Dig, the last blocks used (five on a tablet, three on a phone), More and
   Undo. Tap a block to dig or build. Too far away? The child's animal walks over and does it.
3. **Digby's board** has thirty blueprints on five boards. Four stars on a board open the next.
   - Easy: pick a spot, then tap the glowing blocks. The right block goes in by itself. Always three stars.
   - Normal and up: copy the picture anywhere. One star for most of the shape (press the tick), two for all of it, three
     with the right blocks. The eye button lights the blocks up, for up to two stars.
4. **Snap** puts the build in the village quarry.

## Rules worth knowing

- **Water** runs six blocks from the pond at most, and can be scooped up. A hole beside the pond fills on the next tick.
- **Undo** remembers thirty steps. A tap, a whole drag, or a boom with everything it set off is one step. A gem that was
  dug comes back as plain stone.
- **Ladders** aren't solid: the stick goes up and down, and on Easy pushing at the wall climbs. Pushing at a wall for a
  second and a half on Easy offers a ladder.
- **Night** is a quarter of the day. "Always day" is on the pause card, and is on to begin with for Easy. The sun button
  gives a minute of night.

## Coins and gems

Everything that pays goes through `rewards.ts` and the family purse: **40 coins a day at most**, and once-only rewards
have a name so they can't be paid twice. One the limit holds back is paid another day.

| For | Coins |
| --- | --- |
| A build challenge | 5, once |
| Each new blueprint star | 1 (and 2 gems the first time) |
| Every 2 gems found | 1 |
| A snap | 1 for every 6 new blocks, up to 8. Nothing new, nothing paid |

On a gold-carriage trip a results card's coins are doubled, and the extra is on top of the limit. Gems never turn into
coins or coins into gems.

## The save (version 2)

`save.ts`. Three worlds in `worlds`, each with its own `upd` time, so two tablets join world by world and the newer copy of
each one wins; `cleared` stops a cleared world coming back from the other tablet. The step from version 1 is `blocksV2` in
`src/core/saveSteps.ts`. Undo isn't saved.

## Files

`world` (the grid and its rules) · `player` · `pathing` · `history` (undo) · `blueprints` · `rewards` · `save` · `challenges`
are pure and tested. `index` runs the game, with `acts` (tap, boom, snap), `job` (blueprints), `aim` (camera and pointer)
and `keep` (clock and saving). `view` draws the blocks, `sky` the rest. `hud`, `gate`, `digby` and `icons` are the screen.
In a test page, `window.__blocks` moves the child and builds.

## Art

`art/blender/blocks/`: `blocks_core` (every block, one node each), `digby`, `backdrop_meadow`, `tray`; the gem is in
`art/blender/shared/`. `kit.ts` turns the block kit into plain shapes that can be drawn hundreds of times. If a file
does not load, the code-made version is used, and `?nomodels` shows how that looks.
