# Neon Dog

Hermes finds the newspaper and delivers it to its reader, a different one in every level. There are twelve levels in four districts (streets, rooftops, sewers, drone factory) with three hidden bones each, a boss at the end of each district, and an endless run. Hydrants save the place and refill the lives.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or the arrows | ← → |
| Jump (hold to go higher) | W, ↑ or Space | Jump |
| Bark (stuns drones) | E or B | Bark |
| Pause | P or Escape | Pause button |
| Full screen | F | |

- `levels.mjs` holds the twelve levels and four boss fights, written with the words of `builder.mjs`, which turns them into a grid of blocks, platforms and machines.
- Moves: run, jump, kick off walls, dash (X or Q, one per jump, nothing hurts during it), bark (E or B) and a strong bark (hold, then let go) that breaks crates.
- `enemies.mjs` holds the drones, rats, guards, guns and goo jumpers, and every shot. `bosses.mjs` holds the four bosses and their patterns. `common.mjs` is what they share with the dog. `creatures.mjs` draws them all.
- `run.mjs` holds every other rule, without drawing or input. It runs at a fixed 60 steps a second. Lifts, lasers, presses, drops and vents depend only on the time. It also makes the endless streets.
- `view.mjs` decides how much of the world each screen shows, and where the camera goes.
- `story.mjs` holds every line people say, and `people.mjs` draws them (Kostas has a picture).
- `medals.mjs` sets the gold, silver and bronze times from the length of a level.
- `sound.mjs` makes all music and effects while the game runs, without audio files. Music and sounds can be switched off separately (M switches both), and the choice is saved.
- `progress.mjs` saves finished levels, bones and best times in the browser. The shared scoreboard keeps the best endless runs.
- `game.js` handles input, menus, Hermes and what he meets. Touch buttons and the fixed-step clock come from `games/slimetales`.
- `scenery.mjs` draws the backgrounds, the blocks, the machines and the weather. Blocks are drawn once per eight columns and kept.
- `art.mjs` makes the drones, bones, hydrants, gears and neon signs as pixel art. `sheet.mjs` says where each piece sits in `assets/street.png`.
- Reduced-motion preferences switch off rain, lightning and flicker. If frames stay slow, the game draws fewer pixels.
- When changing a module, raise the `?v=` number in the imports, so browsers do not mix old and new files.

Tests:

```sh
node --test games/neondog/tests/*.test.mjs
```

`tests/levels.test.mjs` searches every level, and a sample of endless streets, the way a patient player would, with every move. It fails if the newspaper, a bone, the hydrant or Kostas cannot be reached, if a crate cannot be broken, or if Hermes can get stuck. Enemies are left out of that search. It takes about three minutes on four cores.

`tests/bosses.test.mjs` fights every boss with a player that looks a second ahead, and checks that standing still loses.
