# Neon Dog

Hermes finds the newspaper and delivers it to Kostas. There are twelve levels in four districts (streets, rooftops, sewers, drone factory) with three hidden bones each, and an endless run. Hydrants save the place and refill the lives.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or the arrows | ← → |
| Jump (hold to go higher) | W, ↑ or Space | Jump |
| Bark (stuns drones) | E or B | Bark |
| Pause | P or Escape | Pause button |
| Full screen | F | |

- `levels.mjs` holds the twelve levels, written with the words of `builder.mjs`, which turns them into a grid of blocks, platforms and machines.
- `run.mjs` holds every rule, without drawing or input. It runs at a fixed 60 steps a second. Lifts, lasers, presses, drops and vents depend only on the time. It also makes the endless streets.
- `view.mjs` decides how much of the world each screen shows, and where the camera goes.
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

`tests/levels.test.mjs` searches every level, and a sample of endless streets, the way a patient player would. It fails if the newspaper, a bone, the hydrant or Kostas cannot be reached, or if Hermes can get stuck. Drones are left out of that search, because a bark clears them.
