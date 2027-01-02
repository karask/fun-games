# Cyber Pong

## Play

Open `/games/pong/` or choose Cyber Pong in the Arcade Hub. Play a quick,
first-to-five match against the CPU or another player on the same device.

- Solo versus the CPU (easy / normal / hard), plus local two-player play. Solo
  accepts W/S, A/D, arrows, mouse, or a finger anywhere on the screen. Versus uses
  letters for player 1 and arrows for player 2, or one finger on each half.
- The court fills the screen. It is 800 units from goal to goal and 400 to 580
  across (`layout.mjs`). On an upright screen it is drawn turned, with player 1
  at the bottom; the rules do not change. Turning the screen pauses the match.
- Every CPU level can be beaten. The CPU reads each shot once and can read it
  wrong, more so when the ball is fast or comes off a wall. `autoplay.mjs` plays
  whole matches to measure this, and a test keeps the levels in order.
- Fixed 120 Hz simulation with bounded frame catch-up and swept paddle contacts.
  Paddle position aims the shot; paddle movement adds a little spin. Rally speed
  increases to a cap, with a minimum horizontal speed to avoid vertical stalls.
- A short serve countdown, first to five, pause/resume, automatic pause on lost
  focus, full match reset, immediate rematch, and optional record entry.
- Tour: 25 opponents, four and a boss in each world, opened in order. `foes.mjs` holds how each
  one plays (speed, reading errors, aim, paddle size, power) and its court.
  `obstacles.mjs` moves bumpers, sliding bars, ice blocks, currents, speed pads and
  portals; the same code moves the ball and looks ahead for the CPU. Faces are in
  `portraits.mjs`, obstacle art in `obstacle-art.mjs`. Progress is saved in
  `fun_games_pong_tour` (`progress.mjs`). After two losses in a row an opponent errs
  10% more per further loss, up to 40%, and the game says it is getting tired.
- Powers and smashes (`powers.mjs`) are on in the tour after the first opponent, and
  optional in Solo and Versus. Six returns fill the smash: Space, a click,
  the SMASH button or a double tap makes the next hit a very fast one. In Versus player 1 uses Space and
  player 2 Enter, and on a touch screen each has a button. Swinging fast
  through the ball bends the shot back on its way. Powers float on the court and go
  to whoever hit the ball last: long paddle, shrink ray, freeze, shield, three balls,
  full charge. Missing any ball ends the point; extra balls leave after two hits.
- Bosses (`boss-moves.mjs`) announce each move 0.8 s ahead: blocks that come back,
  ink over the ball, fireballs that shrink and shards that freeze your paddle, and a
  ball that splits in three beside a black hole. They speed up at your third point.
  A ball nobody has hit for 5 s ignores obstacles, so no rally can hang.
- Combos (`combos.mjs`): each return adds one until you lose a ball, and every four
  raise what returns, tricks and points are worth, up to five times. A tour match has
  three stars: win, concede two points at most, reach a combo of 10. Stars are kept.
- Ten paddles (`skins.mjs`) open at 0 to 60 stars. They change looks, never strength.
  The choice is saved in `fun_games_pong_paddles`, one for each player.
- Music (`music.mjs`) is played note by note in the browser, one song for each world,
  harder for a boss, fuller in a long rally. No audio files. Sound and music start on;
  the toolbar turns them off (`fun_games_pong_sound`, `fun_games_pong_music`).
- Five courts to choose from (Skyline, Lagoon, Magma, Aurora, Orbit). Each is seen
  from straight above through a sheet of glass, so it has no "up" and can be turned.
  All art is painted in code: `arenas.mjs` (what lies below), `sprites.mjs` (paddles
  and ball), `paint.mjs` (helpers). The choice is saved in `fun_games_pong_court`.
- Still pictures are painted once and kept; only small moving parts are drawn each
  frame. Reduced motion stops the movement, sparks, shake and the menu's demo rally.
- Distinct pink/cyan sides, visible rally and speed indicators, restrained
  hit/trail effects, optional synthesized sound, and reduced motion.
- Preserve the existing `pong` longest-rally leaderboard and Arcade Hub launch.
  Do not require a record submission to leave the results screen.

Press **Space** to start and to smash, **P / Escape** to pause or resume, or use the on-screen
buttons. Leaving the window pauses the match and clears held controls. Sound and
music have toolbar buttons; the preference is saved locally. Rally records are
shared across modes, following the existing leaderboard format.

## Implementation

Vanilla ES modules and Canvas 2D, without dependencies or a build step. Keep
simulation and timing in `engine.mjs`; `game.js` handles DOM, input and audio, and
`renderer.mjs` handles drawing and effects. Responsive styles live in `style.css`.
Use four-space indentation:

```js
if (match.phase === 'playing') {
    match.step(input);
}
```

Build incrementally: prove the simulation and scoring first, connect the complete
menu/match flow next, then verify and tune presentation in Chrome. Changes stay
inside `games/pong`. Run tests before commits; ask before adding dependencies or
changing shared storage formats; never overwrite unrelated edits.

## Verification

Serve: `python3 -m http.server 8021 --bind 127.0.0.1`

Test: `node --test games/pong/*.test.mjs`

Use Node's built-in runner for collision, spin, clamping, scoring, countdown,
pause, CPU and timing regressions. Browser checks cover real keyboard and pointer
input, menu/start, pause and lost focus, complete match/rematch, optional initials,
solo and versus, small screens and the Arcade Hub iframe. Inspect screenshots,
console/network errors and keyboard focus before completing the change.
