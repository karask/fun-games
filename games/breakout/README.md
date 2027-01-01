# Neon Breakout

An arcade game with 20 levels, five bosses and an endless mode, with mouse, touch and keyboard controls. Serve through the repository's local HTTP server and open `games/breakout/`.

## Controls

- Mouse: the paddle follows the pointer anywhere in the window.
- Touch: slide a finger anywhere on the screen, including below the arena. The paddle follows the movement, not the position, so the finger never has to cover the ball. Tap to launch. An active laser fires while the finger is down.
- Left/right arrows or A/D: keyboard movement. Keys are read by position, so they work with a Greek keyboard layout.
- Space, click, or **Launch / Fire**: release attached balls or fire an active laser. Hold Space for continuous laser fire.
- P, Escape, or **Pause**: pause/resume. Losing window focus automatically pauses and clears held input.

The dotted guide shows the serve direction. Paddle edges send sharper shots; paddle returns preserve the current ball speed. All balls must be lost before one life is deducted. Each new life resets boosts and provides an attached ball. Break every non-steel brick to advance, or beat the boss.

## Progress

Every level you reach stays open in the level picker. The current run (level, score, lives) is saved at the start of each level, so **Continue** returns there after quitting or a reload. Starting from a chosen level begins with no score. Playing an earlier level again leaves the saved run alone.

Each level has three stars: clear it, lose no life, and reach the points shown at the start. Each star is kept once earned, so they can come from different tries. The points ask for combos: 1.6 times what the bricks are worth, or 1.3 times for the bricks and hits of a boss stage.

## Combos

Every broken brick and every hit on a boss adds one to the combo, and every eight raise the multiplier, up to ×5. The combo ends when a ball comes back to the paddle without hitting anything that counts, or when a life is lost. Brick sounds climb a scale with the combo.

## Endless mode

Waves are made on the spot by `endless.mjs` from a seed: nine mirrored shapes, each world's own bricks, slowly faster balls and a smaller paddle. Every fifth wave is a boss; beating it returns a life, and bosses get tougher on each round of 25 waves. The run is saved at each wave, with its own high scores and best wave.

## When a level drags on

With three or fewer breakable bricks left, balls bend slightly towards the nearest one they can see. If nothing is hit for 20 seconds (12 with three or fewer left), lightning hits a random breakable brick once. On a boss level both help against the boss instead.

## Sound

Sound effects and music are enabled by default and start only after player interaction. **Sound on / off** is available on the splash screen and during play; the setting is saved locally. Synthesized cues distinguish launching, walls, paddle returns, ordinary/armored/steel bricks, explosions, pickups, lasers, lost lives, level clears, and the end of a run. Pausing, losing focus, or returning to the menu silences active effects. Collision cues are rate-limited and capped at ten simultaneous voices.

`music.mjs` plays a song for each world, with a faster version for its boss, note by note with Web Audio. There are no audio files. **Music on / off** is on the menu and the pause screen.

## Bricks and boosts

Colored bricks break in one hit; violet armored bricks require two and display damage. Gold blast bricks damage nearby bricks and can trigger chain reactions. Steel reflects balls and blocks lasers without taking damage.

There are eleven pickups: wide paddle (10 seconds), slow ball (8⅓ seconds), multiball (up to six balls), laser (8⅓ seconds), extra life (up to three), small ball (8⅓ seconds), through ball (6⅔ seconds), magnet (5 seconds), shield (12 seconds), fireball (7 seconds) and rockets (five over 3⅓ seconds). The shield sends lost balls back up. A fireball also hits the bricks around its target and does double damage to a boss. Rockets find a brick or the boss by themselves. Extra lives drop half as often as the rest and pay 250 points at full lives. Repeated timed pickups refresh their effect rather than compound it. Through balls damage each brick once per crossing but still bounce off steel. Magnet catches remain attached until released. The footer shows remaining boost time and the current combo.

## Levels

`levels.mjs` holds the 20 levels and the rows of the five boss stages as text pictures with a legend at the top. Each world adds something: armored and blast bricks in Neon City, sliding rows and living bricks in Sunken Reef, gates and switches in Ember Forge, portals in Aurora Ice, and all of them in Deep Void. Ball speed, paddle width and boost chance change in even steps from level to level.

- **Sliding rows** move on a visible track. A brick that runs into a ball counts as hit.
- **Living bricks** grow back after 11 seconds, pay once, and are not needed to clear a level.
- **Gates** act like steel until a switch opens them for 9 seconds; the bar under the switch shows the time left.
- **Portals** carry a ball to their twin. After four trips without touching the paddle they let it pass, so a ball can't be trapped between them.

## Bosses

Each world ends with a boss. The stage is cleared when its health runs out, whatever bricks are left. The low rows are there for their boosts, and the boss drops one for every three points of damage. Shots never take a life: one that hits the paddle shrinks it for 3½ seconds, and a ball destroys any shot it meets. Losing a life keeps the boss's damage.

- **Skybreaker** (Neon City): bombs straight down, two at a time when damaged.
- **Inkmaw** (Sunken Reef): can only be hurt while its eye is open.
- **Magma Titan** (Ember Forge): two stone fists block the ball.
- **The Frozen Heart** (Aurora Ice): ice shards circle it, break in two hits and freeze back.
- **The Singularity** (Deep Void): bends the path of the ball and jumps from place to place.

`bosses.mjs` holds health, movement, attacks and hit areas; `boss-art.mjs` draws them.

## Implementation and verification

`physics.mjs` runs gameplay at 120 Hz with half-frame updates in the level data's original 60 Hz units. It sweeps the ball against rectangle faces and rounded corners, resolves earliest collisions, and caps stall catch-up at 100 ms. Launch, paddle returns and slow expiration use a single level-speed source. Explosions run inside the simulation, avoiding delayed callbacks affecting a new level. One animation loop serves every screen.

`layout.mjs` picks the arena shape: 800 × 560 on wide screens, and up to 800 × 1400 on upright ones, where bricks, ball, paddle and speeds grow with the height. Turning the device mid-game reshapes the level in place and pauses. `controls.mjs` holds keys and touch, `progress.mjs` the saved progress. The canvas renders at up to 2× pixel density, and steps down when a device cannot keep up; reduced-motion preferences stop the backdrop, trails, glass pieces, camera shake and rings.

## Graphics

Everything is drawn in code, with no picture files. Levels belong to five worlds of four levels and a boss: Neon City, Sunken Reef, Ember Forge, Aurora Ice and Deep Void (`worlds.mjs`). `backdrops.mjs` paints each world once per size and animates a few parts of it. `sprites.mjs` paints the bricks once per world and stamps them afterwards. `scene.mjs` draws a whole frame from a read-only view of the game, and `menu-scene.mjs` composes the picture on the menu, which is also the hub's thumbnail. `shards.mjs` cuts broken bricks into pieces. `paint.mjs` has the shared colors, noise and glow.

Run tests:

```sh
node --test games/breakout/tests/*.test.mjs
```

Coverage includes frame-rate independence, high-speed and corner collisions, paddle angles, scaled pointer coordinates, power-up duration and refresh behavior, explosions, life loss, multiball release, transitions, and reachable destructible bricks across all 25 stages, the boss fights, combos, stars, the saved endless run, 3,000 endless waves, and the notes of every song. Reachability checks verify geometry, not a full campaign playthrough.
