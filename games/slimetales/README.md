# Slime Tales

Serve the repository (for example, `python3 -m http.server 8000`) and open
`/games/slimetales/`, or launch Slime Tales in the Arcade Hub.

There are 20 levels in five worlds, each with its own idea. See [the level
guide](LEVELS.md) for the intent of each one and how they are checked. Three more
levels are for two players together; they appear on the map in a two-player game.

Each level has three stars: finish it, find every gem (or finish without a pop
where there are none), and beat the target time. Gems are kept as soon as they are
touched. Stars open new slime colours. Progress is saved in the browser.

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
  R restarts at once, M turns all sound on or off, and F fills the screen. Switching window also pauses.
- Tap down twice in the air to slam. A slam breaks cracked rock and shelled
  creatures. Hold up under pink sticky moss to cling to it. Squeeze on a plate to
  leave a piece of yourself there, which holds its gate open for ten seconds.
- Land on creatures to squash them. Touching them any other way pops the slime.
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

`gadgets.mjs` holds cracked rock, plates, gates and rising air. `creatures.mjs`
has the six creatures; where each is depends only on level time. `bosses.mjs` has
the five bosses. Nothing in a fight is random, and a boss keeps its whole state
as plain data, so tests can replay it.

`rewards.mjs` keeps gems, stars, best times and colours; `levels/treasure.mjs` says
where the gems are. `sound.mjs` makes every sound and tune as it plays, so there are
no audio files. `map.mjs` builds the world map and `story.mjs` has the story's words.

## Graphics

Everything in play is drawn by code in `art/`; there are no image files to load.

- `themes.mjs`: the colours and decorations of each world. Start here to change a look.
- `scenery.mjs`: the distant layers, painted once per world and slid at different speeds.
- `terrain.mjs`: rock, brick and steel, painted in pieces as the camera reaches them.
- `props.mjs`: thorns, goo, mushrooms, crystal, platforms and flags.
- `slime.mjs`: the slimes and their moods.
- `creatures.mjs` and `bosses.mjs`: everything that lives in the levels.
- `gems.mjs`: the gems. `pictures.mjs`: the map's panels and the story's scenes.
- `stage.mjs`: puts it all together for `game.js`. `kit.mjs` has the shared brushes.

Background art stays hazy and dull so that it is never mistaken for a platform or
a hazard. If a device cannot keep up, the game lowers its drawing resolution.

## Verification

```sh
for t in physics moving-parts squeeze-works powers viewport rewards together levels; do
  node games/slimetales/tests/$t.test.mjs
done
node games/slimetales/tests/touch.browser.mjs   # needs Playwright with Chromium
```

The tests run the shipped controller. They cover movement, squeezing, gripping,
bouncing, moving platforms, crystal, checkpoints and screen fitting. The level
test finishes all 20 levels and beats all five bosses with an automatic player. It
takes about 40 seconds. The rewards test proves that every gem can be reached and
every target time beaten; the together test, that each two-player crossing works
with a partner and not alone.
The browser test uses emulated touch at phone sizes, and a keyboard
at computer sizes, on the game's own page and inside the hub.
