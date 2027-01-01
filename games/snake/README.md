# Neon Snake

Serve the repository with `python3 -m http.server 8000`, then open
`http://localhost:8000/games/snake/` or select Neon Snake in the Arcade Hub.
There is no build step or additional dependency.

## Playing

- Solo: arrow keys or WASD. On touchscreens, swipe anywhere or use the arrow buttons, which the pause screen can hide.
- Two players: P1 uses WASD, P2 uses arrows. On a touchscreen each player swipes on their own half. First to three round wins takes the match; tied rounds are replayed. Rematch resets the tally.
- Space or Escape pauses; the visible Pause button works on touchscreens. Resume includes a one-second countdown. Switching tabs or leaving the game window automatically pauses play. Use Resume after returning.
- After a run, use Play again or Space. A qualifying solo score can be saved with one to three letters/numbers, or skipped.

## Adventure

Twenty-five levels in five worlds (`levels.js`), the fifth of each a boss. Eat the level's apples to open the burrow, then
reach it. Every crash costs one of three hearts and restarts the snake, but apples already
eaten still count. A star fruit counts as two apples. Finishing a level opens the next one;
results are kept in `neon_snake_levels` by level id, so never rename or reuse an id.

Walls stop a head. Portals come in pairs and keep the snake's direction. Gates in groups 0
and 1 take turns, open for 2.6 seconds each, flicker before closing and never close on a body.
Moving blocks wait for a body in their way. In Star Void the edges join up.
Each level has three stars: finish it, keep all three hearts, and reach its combo (`COMBOS` in
`levels.js`). They may come from different tries. Stars unlock the skins in `snake-art.js`, which
`cards.js` shows. A combo grows while bites come within 28 steps of each other; in endless games it
multiplies the points up to five times.

Vs computer (`versus.js`): three opponents, first to 12 apples or last one alive, best of three.

`music.js` holds a song for each world and `sound.js` the effects. Both are synthesized in the
browser; there are no audio files.

Solo games also drop three powers (`POWERS` in `engine.js`): slow time, ghost and magnet. Some levels
have rival snakes (`rivals.js`) that race for the apples; one that crashes leaves two star fruits and
returns after seven seconds. Bosses (`bosses.js`) are hurt by sting berries, one hit each, and grow
fiercer at half health. Every attack is shown before it lands. `brain.js` steers rivals, the Void
Serpent and the automatic player.

Pace is set per level (`step`), 25% slower in Relaxed and 22% faster in Fast.

## Endless and two players

Relaxed runs at 170 ms per move, Fast at 90 ms. Classic starts at 140 ms,
speeds up by 6 ms every five apples, and caps at 86 ms. In two-player Classic,
both players' apples contribute to the shared pace.

Normal apples always remain available: one in solo, two in multiplayer when
space permits. They give 10 points and one segment. Optional star fruit give
50 points and three segments; purple mushrooms cost 20 points and shorten
the snake by up to two segments. Length never falls below three and scores
never fall below zero. Shrink first cancels any pending growth.

The first optional bonus appears after six seconds of active play. Each bonus
lasts eight seconds, indicated by its ring; later spawn opportunities are 14
seconds apart. Pauses and countdowns freeze the simulation and food timers.

The board is 28 by 20 cells, scaled to fill the window. Upright screens play it turned
(20 by 28); rotating a phone mid-run pauses and turns the running game.

Two turns can be buffered. Collisions are resolved simultaneously after
accounting for moving tails and growth. Entering a vacating tail is legal;
head-on collisions and head swaps eliminate both players. Filling the board
completes the run instead of retrying food placement forever.

## Records and preferences

New solo scores use separate `snake_solo_relaxed`, `snake_solo_classic`, and
`snake_solo_fast` IDs in the existing high-score storage helper. Multiplayer
uses a match tally and does not enter solo leaderboards. Old mixed-mode
`snake` scores are preserved under Previous version scores, including in the
Hub's Trophy Room. All records are local to the current browser/device.

Sound and music start on. Sound, music, skin, difficulty and reduced-effects choices are remembered
when browser storage is available. Reduced effects initially follows the OS
reduced-motion preference and disables particles, floating scores, glow, idle
movement and the crash shake.

## Verification

Run the deterministic rule regressions with Node 22 or newer:

```sh
node --test games/snake/*.test.mjs
```

`levels.test.mjs` checks every layout, `powers.test.mjs` the powers, rivals and bosses,
`extras.test.mjs` combos, stars, skins, races and music, and the two
`playthrough-*.test.mjs` files have the automatic player in `autoplay.mjs` win every level in both orientations.

The suite covers buffered input, vacating/growing tails, simultaneous
collisions, growth/shrink limits, scoring, permanent apples, bonus expiry,
board completion and speed limits.

Browser checks should cover:

- Menu and board at 320, 768, 1024 and 1440 px, plus the Hub iframe.
- Start countdown, pause/resume, automatic pause and frozen bonus rings.
- Eat an apple, end the run, save initials with Enter, skip, and play again.
- Difficulty-specific records and the Hub's leaderboard selector.
- A multiplayer tie, three round wins, and a rematch with zeroed counters.
- Touch swipes, direction buttons, pointer cancellation and visible Pause.
- Keyboard focus in dialogs, persistent mute/reduced effects, and no runtime errors.

`engine.js` contains the simulation; `game.js` controls screens and input;
`renderer.js` draws the board and owns effects; `records.js` renders safe score
tables using the shared storage helper; `snake-path.js` turns cells
into a smooth line; `snake-art.js`, `food-art.js`, `scene.js` and `menu-art.js` are
the pictures, all painted in code with the helpers in `paint.js`. `looks.js` holds each
world's colours and plants; `terrain.js` has the rules for walls, portals, gates and movers and
`terrain-art.js` paints them; `boss-art.js` paints bosses and their attacks; `level-menu.js` and `progress.js` are the level screen and its saves. `layout.js` sizes and turns the board;
`controls.js` reads keys by physical position (any keyboard layout) and swipes.
