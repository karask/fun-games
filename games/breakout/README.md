# Neon Breakout

A 20-level arcade game with mouse, touch and keyboard controls. Serve through the repository's local HTTP server and open `games/breakout/`.

## Controls

- Mouse: the paddle follows the pointer anywhere in the window.
- Touch: slide a finger anywhere on the screen, including below the arena. The paddle follows the movement, not the position, so the finger never has to cover the ball. Tap to launch. An active laser fires while the finger is down.
- Left/right arrows or A/D: keyboard movement. Keys are read by position, so they work with a Greek keyboard layout.
- Space, click, or **Launch / Fire**: release attached balls or fire an active laser. Hold Space for continuous laser fire.
- P, Escape, or **Pause**: pause/resume. Losing window focus automatically pauses and clears held input.

The dotted guide shows the serve direction. Paddle edges send sharper shots; paddle returns preserve the current ball speed. All balls must be lost before one life is deducted. Each new life resets boosts and provides an attached ball. Break every non-steel brick to advance.

## Progress

Every level you reach stays open in the level picker. The current run (level, score, lives) is saved at the start of each level, so **Continue** returns there after quitting or a reload. Starting from a chosen level begins with no score.

## When a level drags on

With three or fewer breakable bricks left, balls bend slightly towards the nearest one they can see. If nothing is hit for 20 seconds (12 with three or fewer left), lightning hits a random breakable brick once.

## Sound

Sound effects are enabled by default and start only after player interaction. **Sound on / off** is available on the splash screen and during play; the setting is saved locally. Synthesized cues distinguish launching, walls, paddle returns, ordinary/armored/steel bricks, explosions, pickups, lasers, lost lives, level clears, and the end of a run. Pausing, losing focus, or returning to the menu silences active effects. Collision cues are rate-limited and capped at ten simultaneous voices.

## Bricks and boosts

Colored bricks break in one hit; violet armored bricks require two and display damage. Gold blast bricks damage nearby bricks and can trigger chain reactions. Steel reflects balls and blocks lasers without taking damage.

There are eight pickups: wide paddle (10 seconds), slow ball (8⅓ seconds), multiball (up to six balls), laser (8⅓ seconds), extra life (up to three), small ball (8⅓ seconds), through ball (6⅔ seconds), and magnet (5 seconds). Repeated timed pickups refresh their effect rather than compound it. Through balls damage each brick once per crossing but still bounce off steel. Magnet catches remain attached until released. The footer shows remaining boost time and the current brick rally; rallies do not multiply score.

## Levels

`levels.mjs` holds the 20 levels as text pictures with a legend at the top. Each world adds something: armored and blast bricks in Neon City, sliding rows and living bricks in Sunken Reef, gates and switches in Ember Forge, portals in Aurora Ice, and all of them in Deep Void. Ball speed, paddle width and boost chance change in even steps from level to level.

- **Sliding rows** move on a visible track. A brick that runs into a ball counts as hit.
- **Living bricks** grow back after 11 seconds, pay once, and are not needed to clear a level.
- **Gates** act like steel until a switch opens them for 9 seconds; the bar under the switch shows the time left.
- **Portals** carry a ball to their twin. After four trips without touching the paddle they let it pass, so a ball can't be trapped between them.

## Implementation and verification

`physics.mjs` runs gameplay at 120 Hz with half-frame updates in the level data's original 60 Hz units. It sweeps the ball against rectangle faces and rounded corners, resolves earliest collisions, and caps stall catch-up at 100 ms. Launch, paddle returns and slow expiration use a single level-speed source. Explosions run inside the simulation, avoiding delayed callbacks affecting a new level. One animation loop serves every screen.

`layout.mjs` picks the arena shape: 800 × 560 on wide screens, and up to 800 × 1400 on upright ones, where bricks, ball, paddle and speeds grow with the height. Turning the device mid-game reshapes the level in place and pauses. `controls.mjs` holds keys and touch, `progress.mjs` the saved progress. The canvas renders at up to 2× pixel density, and steps down when a device cannot keep up; reduced-motion preferences stop the backdrop, trails, glass pieces, camera shake and rings.

## Graphics

Everything is drawn in code, with no picture files. Levels belong to five worlds of four levels: Neon City, Sunken Reef, Ember Forge, Aurora Ice and Deep Void (`worlds.mjs`). `backdrops.mjs` paints each world once per size and animates a few parts of it. `sprites.mjs` paints the bricks once per world and stamps them afterwards. `scene.mjs` draws a whole frame from a read-only view of the game, and `menu-scene.mjs` composes the picture on the menu, which is also the hub's thumbnail. `shards.mjs` cuts broken bricks into pieces. `paint.mjs` has the shared colors, noise and glow.

Run tests:

```sh
node --test games/breakout/tests/*.test.mjs
```

Coverage includes frame-rate independence, high-speed and corner collisions, paddle angles, scaled pointer coordinates, power-up duration and refresh behavior, explosions, life loss, multiball release, transitions, and reachable destructible bricks across all 20 levels. Reachability checks verify geometry, not a full campaign playthrough.
