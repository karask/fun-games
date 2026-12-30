# Slime Tales

Serve the repository (for example, `python3 -m http.server 8000`) and open
`/games/slimetales/`, or launch Slime Tales in the Arcade Hub.

There are 20 levels in five worlds, each with its own idea. See [the level
guide](LEVELS.md) for the intent of each one and how they are checked.

Flags are checkpoints: a popped slime returns to the last one touched straight
away. With two players, touching any flag also brings back a popped partner.

## Controls

- Player 1 uses the arrow keys, and Space also jumps. Player 2 uses WASD; with
  one player, WASD works as well as the arrows.
- Press up to jump. Hold for a full jump, or release early for a shorter hop.
  Each jump requires a new press. A short grace period at ledges and a landing
  input buffer make closely timed jumps forgiving.
- Hold down to squeeze. The slime flattens and spreads in open space, compresses
  sideways for narrow shafts, and recovers when there is room. Releasing down
  inside a tunnel cannot force the slime into its ceiling.
- Press toward a solid wall while airborne to grip and slide slowly. Press jump
  to push away, or down to let go. Spikes and toxic tiles remain hazardous.

- On a phone or tablet, use the on-screen buttons. Fingers can slide between
  left and right. With two players, each player gets a set of buttons; hold the
  phone sideways for the widest view.
- Press Escape or P, or tap the pause button, to pause, restart or leave a level.
  R restarts at once, and F fills the screen. Switching window also pauses.
- Menus work with the arrow keys, Enter and Escape as well as the mouse.

## How it works

`viewport.mjs` chooses how much of the world to show for the screen's size and
shape, so the picture is never stretched. `touch.mjs` turns fingers into the same
key codes the keyboard sends, so both inputs share one controller.

`game.js` keeps a responsive platform controller with collision dimensions that
change smoothly while squeezing. Movement retains the existing 60 Hz tuning;
`physics-clock.mjs` advances it at a fixed timestep regardless of display refresh
rate. Long suspended-tab gaps are discarded, and losing focus clears held input.

`slime-body.mjs` maintains a ring of 20 points, linked by damped springs and pulled
toward the controller's changing shape. Landing impulses spread the body; jumps
stretch it; acceleration and the face lag behind movement. Each point is projected
out of solid terrain, so contact flattens the outline locally. The renderer clips
the face and highlights inside that outline. Reduced-motion preferences suppress
the additional stretch and crawling ripples.

This is a hybrid controller and deformable skin, not a fluid simulation or a copy
of Slime Laboratory's engine. The controller provides predictable platforming;
the springs provide softness. Both players share the same physics.

`moving-parts.mjs` holds the moving platforms and the crystal that breaks and
grows back. Mushrooms are ordinary tiles handled by the controller.

## Graphics

Everything in play is drawn by code in `art/`; there are no image files to load.

- `themes.mjs`: the colours and decorations of each world. Start here to change a look.
- `scenery.mjs`: the distant layers, painted once per world and slid at different speeds.
- `terrain.mjs`: rock, brick and steel, painted in pieces as the camera reaches them.
- `props.mjs`: thorns, goo, mushrooms, crystal, platforms and flags.
- `slime.mjs`: the slimes and their moods.
- `stage.mjs`: puts it all together for `game.js`. `kit.mjs` has the shared brushes.

Background art stays hazy and dull so that it is never mistaken for a platform or
a hazard. If a device cannot keep up, the game lowers its drawing resolution.

## Verification

```sh
for t in physics moving-parts squeeze-works viewport levels; do
  node games/slimetales/tests/$t.test.mjs
done
node games/slimetales/tests/touch.browser.mjs   # needs Playwright with Chromium
```

The tests run the shipped controller. They cover movement, squeezing, gripping,
bouncing, moving platforms, crystal, checkpoints and screen fitting. The level
test finishes all 20 levels with an automatic player and takes about 30 seconds.
The browser test uses emulated touch at phone sizes, and a keyboard
at computer sizes, on the game's own page and inside the hub.
