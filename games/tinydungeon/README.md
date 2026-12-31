# Tiny Dungeon

A ten-floor, turn-based dungeon crawler. Open `index.html` through the repository’s static server. No build step or dependencies are required.

## Controls and turn rules

| Action | Keyboard | Touch |
|---|---|---|
| Move / bump attack | WASD or arrows | Swipe, tap a neighbouring tile, or direction pad |
| Walk to a place | Click an explored tile | Tap an explored tile |
| Class ability | Q; Mage/Rogue then choose direction | Ability, then direction |
| Second ability (level 3) | R; Fighter then chooses direction | Second ability button |
| Aim weapon (including spear reach) | F, then direction | Aim, then direction |
| Interact / collect / descend | E | Use, or tap the feature or your own tile |
| Quick potion | H | Potion |
| Inventory | I; Escape closes | Pack / Close |
| Wait | Space | Wait |
| Cancel targeting | Escape or repeat Q/F | Repeat Ability/Aim |

Opening inventory and choosing a perk are free. Moving, attacking, guarding, drinking, equipping, dropping and using a room feature spend a turn. Invalid actions do not. Holding a direction key keeps walking over open floor; it stops when an enemy is in view or a known trap, marked tile or obstacle is next, and never repeats an attack. Letter shortcuts follow the physical key on non-Latin keyboard layouts such as Greek. Walk beside room features and press E; stand **on** stairs to descend. Items are collected by walking over them; dropped items stay at your feet until E or a later visit.

A tapped walk takes real turns one at a time and uses only explored tiles. It stops as soon as an enemy comes into view, the hero is hurt, or a choice opens. While an enemy is in view, each tap is a single step.

Marked tiles resolve on the next enemy turn. Committed attacks have a recovery turn, creating a counterattack opportunity (the phase-two Demon King is explicitly faster). Enemies use four-direction movement and pathfinding. Each regular monster also has one signature ability (see `TRAITS` in `data.mjs`), explained in the log when it is first met. Hover over a monster, or press and hold it on a phone, to read it again. Guarding or dodging a hit also stops its side effect. Walls block sight and bolts. The arrival chamber is a sanctuary that enemies do not enter.

## Classes and builds

- **Fighter:** guard reduces damage for one enemy turn. A block empowers the next attack, which cleaves adjacent enemies.
- **Mage:** six arc bolts per floor; every third kill restores one charge. Staffs and Focus rings improve bolts.
- **Priest:** three charges of healing plus a one-turn ward; shrines and entering a floor refill charges. Potions restore an extra 4 HP. Waiting never heals.
- **Rogue:** two-tile Shadowstep, a three-turn cooldown, and one-attack evasion. A successful dodge empowers the next hit. Heavy plate shortens the step and increases the cooldown.

At level 3 each class gains a second ability with its own recovery time:

- **Shield rush (Fighter):** charge up to four tiles, strike, push back and stun.
- **Frost nova (Mage):** hit and freeze every monster in sight within three tiles.
- **Sunburst (Priest):** burn every monster in sight within four tiles, the undead worst, and heal for each.
- **Smoke bomb (Rogue):** vanish for three turns; the next hit is empowered. Guardians see through it.

Nine rare relics each bend a rule, from a sword that sets monsters alight to a plume that saves you once. Guardians and hidden vaults always offer one, elites sometimes drop one, and the merchant sells one from floor 6. Each perk choice offers one steady stat and two of the other perks.

Starting weapons are equipped. Even levels offer three perk choices. Reaching floor 4 unlocks Second wind for future runs; defeating a guardian unlocks Finisher. All classes remain available. Unlocks add build options, not permanent stat bonuses.

## Exploration

Each floor has six rooms joined in a loop, drawn in one of four layouts that never repeat back to back: old halls, winding caves, a pillared gallery or cramped warrens. The plan is also mirrored at random. One route leads through a shrine and a blood chest (6 HP for one of three relics); the other includes an optional elite and a free armory choice. Every floor includes a potion and a single-use camp recovery. Loot pools change with depth. Floors 4 and 8 require defeating their guardians before descending. Floor 10 selects the Ancient Dragon, Demon King, or Archlich; all final bosses gain a second phase below half health. The Dragon widens its breath lane, the Demon King removes its charge recovery turn, and the Archlich summons more support.

From floor 2 there is more to find:

- **Traps** (spikes, gas vents, fire runes) come into view a few steps away, and never block a passage. Tapped walks go around them. Walking monsters set them off too, so they can be lured in.
- **Cracked walls** hide a vault with gold and a relic. Walk into the wall to break it.
- **A merchant** waits on floors 3, 6 and 9. Monsters drop gold; spare gear can be sold.
- **Encounters** (fountain, altar, captive, tome) appear on some other floors. Each states its price, happens at most once per run, and can be declined.

## Difficulty

Easy, Normal and Hard are chosen on the title screen and remembered. They scale monster health and attack, and Normal and Hard grow a little steeper on every floor; Easy adds two vials and more gold, Hard adds more monsters. Values are in `DIFFICULTIES` in `data.mjs`.

## Saves and replay

Actions automatically save to this browser. **Save & menu** suspends the adventure; **Continue** restores it after reload. Starting another class replaces the suspended run. A completed run clears its snapshot and shows class, floor, level, turns, kills, XP, equipment, perks, seed and outcome. Initials are optional.

Custom seeds reproduce the same run when class, difficulty, unlocks and decisions match. Daily seed uses the UTC date. Saves contain the RNG state, current threats, exploration and pending choices. Snapshot version 1 is validated before use, and runs saved by earlier versions still load; incompatible or malformed saves are ignored. Storage denial leaves gameplay available but prevents persistence. Sound is synthesized only after a gesture; its toggle is saved separately.

## Implementation decisions

`engine.mjs` owns serializable state and deterministic turn rules, independent of the DOM. `floors.mjs` draws floor plans, vaults and trap positions; `rng.mjs` holds the seeded generator. `data.mjs` owns content and balancing values. `renderer.mjs` owns the camera, light, fog, animation and time-based effects. `game.js` owns DOM, keyboard/touch controls and persistence; `input.mjs` turns taps and swipes into legal steps. `audio.mjs` bounds and throttles synthesized voices.

Constructive partitioning replaces rejection-based room placement: six rooms and connected alternate routes are guaranteed without retries. A free-cell allocator prevents initial overlaps. Loose items dropped during play intentionally may share a floor cell. Shared visibility drives both drawing and inspection. Rendering never advances game rules, and terminal states transition synchronously without stale callbacks.

All artwork is original vector painting in `art/`, drawn in code at the exact resolution of the screen, so there are no image downloads and nothing blurs on high-density phones:

- `kit.mjs`: shapes plus one shared lighting recipe (tinted outline, cel shadow, warm top-left rim).
- `heroes.mjs`, `monsters.mjs`, `bosses.mjs`: 4 heroes, 20 monsters and 5 bosses. Each painter takes a loop position and a wind-up flag for its attack pose.
- `relics.mjs`, `shapes.mjs`: rare relics, second-ability icons and the building blocks shared with everyday gear.
- `places.mjs`: the merchant, encounters, traps and cracked walls.
- `items.mjs`, `tiles.mjs`, `splash.mjs`: gear, room features, action icons, four themed tile sets and the title scene.
- `sprites.mjs`: paints animation frames on demand, at most a few per display frame, and caches them per floor.

Open `tests/art.html` through the static server to review every painting, or `tests/art.html?windup` for attack poses. To add a creature, add a painter under the name used in `data.mjs`.

The dungeon fills the height left by the panels, so the game never scrolls. The map sits in the header, outside the playable area. Threatened tiles carry corner marks as well as colour. Reduced motion disables camera easing, lunges, shake, particles and flicker.

## Verification

```sh
node games/tinydungeon/tests/engine.test.mjs
node games/tinydungeon/tests/traits.test.mjs
node games/tinydungeon/tests/floors.test.mjs
node games/tinydungeon/tests/relics.test.mjs
node games/tinydungeon/tests/input.test.mjs
node games/tinydungeon/tests/audio.test.mjs
node games/tinydungeon/review/audit.mjs
node games/tinydungeon/tests/playthrough.mjs
# With isolated Chrome CDP on 9223 and the local static server on 8765:
node games/tinydungeon/tests/browser.mjs
```

The engine suite checks 5,000 generated layouts across all ten floors, spawn uniqueness, connectivity, restart state, FOV, XP overflow, saving, terminal turns, four class mechanics, inventory costs, guardian gates and five boss patterns. Audio tests check gesture unlock, mute persistence, throttling, lifecycle and unavailable devices.

The playthrough probe runs 20 deterministic seeds per class and difficulty with no HP/stat/map cheats. Its navigation is omniscient, so its outcomes are regression evidence, **not human win-rate estimates**. See `VERIFICATION.md` for this implementation’s results and browser checks. Long-term difficulty and replay value still benefit from human playtesting.
