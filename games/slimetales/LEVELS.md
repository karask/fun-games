# The 20 levels

Five worlds of four levels, each ending with a boss. Each world shows its idea somewhere safe, then
builds on it, and ends with a test. The third world onward also mixes in what
came before. Level data lives in `levels/`, built with `level-builder.mjs`.

| Level | What it is about |
| --- | --- |
| **Mossy Hollow** | **Running, jumping, squeezing, gripping** |
| 1 First Steps | Move, jump, flags, one thorn at a time |
| 2 Stepping Stones | Crossing goo, with a high road and a low road |
| 3 Thorn Garden | Short hops under hanging thorns, then a thorn moat |
| 4 The Squeeze Works | Tunnels and the first wall jumps |
| **Mushroom Caves** | **Caps that throw the slime high; squeezing cancels a bounce** |
| 5 Spring Caps | Bounce up, bounce across, then hold down to stay low |
| 6 Wallflowers | Two chimneys; the second starts with a bounce over thorns |
| 7 Spore Canopy | Crossing the treetops by mushroom |
| 8 The Hollow Tree | A climb from root to crown |
| **Toxic Works** | **Moving platforms and pouring goo** |
| 9 All Aboard | Ride across, up, between two, then low under thorns |
| 10 Pipe Dreams | Tunnels joined by lifts |
| 11 Acid Falls | Passing beneath falls on foot and by slab |
| 12 Pump Shaft | A climb by lift |
| **Crystal Cavern** | **Crystal that breaks underfoot and grows back** |
| 13 Thin Ice | Keep moving; once, break through on purpose |
| 14 Shatter Run | Crystal steps over thorns and goo |
| 15 Echo Drop | The way is down, by breaking the right crystal |
| 16 Glass Tower | A climb on crystal |
| **Shadow Keep** | **Everything together** |
| 17 The Gatehouse | Squeeze, scale the gate, bounce, ride |
| 18 Clockwork Hall | Lifts out of step, then one long ride |
| 19 The Long Dark | Mushrooms, crystal and a chimney |
| 20 Slime Master | One short trial for each skill, five stretches |

## Creatures, powers and bosses

| World | New here | Boss, and how it is beaten |
| --- | --- | --- |
| Mossy Hollow | Beetles, spiders on threads | Old Thornback stuns itself on the wall; jump on it |
| Mushroom Caves | Moths, sticky moss to cling to | Duchess Dust flies; bounce up and land on her |
| Toxic Works | Spitters, rising air, slamming | Big Boiler gets stuck after a drop; slam its lid |
| Crystal Cavern | Shelled crabs, plates and gates | The Shell King; slam it while its claws are down |
| Shadow Keep | Wisps that fade in and out | The Shadow Slime tires after hopping, and splits when hit |

The Squeeze Works has no creatures. A gate always stands too far from its plate to
run through, so it asks for a piece of the slime, or a partner.

## Levels for two

Hand in Hand, Upstairs, Downstairs and Trust Fall use big violet plates that need a
whole slime, so one player holds the way open while the other goes ahead. There is a
plate on both sides of every crossing, so nobody is left behind. Both slimes must
reach the last flag, and a popped one returns by itself.

## Gems

`levels/treasure.mjs` puts ten small gems along the proven route and one big gem off
it. After changing a level, run `tests/rewards.test.mjs`: it reports any gem that has
become unreachable and any target time that is too short.

## Measures for designing

- A jump rises just under 3 tiles; ask for 2. A mushroom rises almost 7; ask for 6.
- A level gap of 3 tiles is easy, 4 needs a run-up, 5 is close to the limit.
- Crystal holds for 32 ticks (about half a second) and is back after 170.

## Checks

`tests/levels.test.mjs` plays every stretch between flags with the game's real
movement, but with a jump and run 5% weaker and wider hazards. A level that asks
for a perfect input fails. The same test beats every boss. `mark()` in a level names a resting place on the
intended route, which only that test uses.
