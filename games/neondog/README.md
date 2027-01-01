# Neon Dog

Hermes finds the newspaper on top of the pipes and delivers it to Kostas at the end of the street.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Move | A / D or the arrows | ← → |
| Jump (hold to go higher) | W, ↑ or Space | Jump |
| Bark (stuns drones) | E or B | Bark |
| Pause | P or Escape | Pause button |
| Full screen | F | |

- `run.mjs` holds every rule, without drawing or input. It runs at a fixed 60 steps a second.
- `view.mjs` decides how much of the world each screen shows, and where the camera goes.
- `game.js` handles input, menus and drawing. Touch buttons and the fixed-step clock come from `games/slimetales`.

Tests, including an automatic player that must finish 300 random levels:

```sh
node --test games/neondog/tests/*.test.mjs
```
