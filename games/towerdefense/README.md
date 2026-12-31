# Kingdom Defense — The Crystal Watch

A tower defense game on Canvas 2D, made for phones first. Open it through the Arcade Hub, or serve the repository and visit `/games/towerdefense/`:

```sh
python3 -m http.server 8000
```

There is no build step and nothing to install. The creatures and the vector painting kit come from Tiny Dungeon (`../tinydungeon/art`), so both folders must be served.

## Playing

Six realms, each ending in a different boss, on Easy, Normal or Hard. Every realm is open from the start.

- **Build:** tap an open tile, choose a tower, then press Build (or tap the tile again). With a mouse, choose a tower and click a tile.
- **Upgrade:** tap a tower. After level 3 each tower takes one of two paths, such as Longbow or Volley. Selling returns 60% of what was spent. "Target" switches between first, strongest and fastest.
- **Waves:** tap the wave strip to see who is coming and how to beat them. Once a wave has fully arrived, the next can be called early for bonus gold.
- **Spells:** Meteor strikes where you tap; Freeze holds every enemy for three seconds. Both recharge.
- **Losing:** each escaped enemy costs one of 20 lives. An escaped boss ends the battle.
- **Stars:** three for losing no lives, two for keeping at least 14, one for surviving.

Keys: `1–5` towers, `Q`/`W` spells, arrows and Enter to build or inspect, Space for the next wave, `U` to upgrade the chosen tower, `F` for speed, `P` or Escape to pause. The game also pauses when it loses focus.

The best stars and score of each realm are saved on the device. Their sum is the campaign score, which can enter the Arcade Hub leaderboard after winning the last realm. Medals from the older three-realm version carry over to the realms of the same name.

## Code

- `data.mjs`: every number for towers, enemies, spells and difficulty.
- `realms.mjs`: maps, waves and the smooth roads enemies walk.
- `engine.mjs`: the battle itself, without a screen. It reports what happened through `events`.
- `renderer.mjs`: draws a battle. `art/` holds the painters for terrain, scenery and towers.
- `game.js`: menus, shop, panels, input and the loop. `records.mjs`: saved progress. `audio.mjs`: synthesized sound.

The map is 9 × 13 tiles, upright like a phone. On wide screens the renderer swaps the axes and lays it on its side; the battle never knows. The engine advances in fixed 1/60 s steps, so results do not depend on frame rate or screen.

## Checks

```sh
node --test games/towerdefense/tests/*.test.mjs
node games/towerdefense/review/balance.mjs normal   # simple bots play every realm
```

`tests/art.html` shows every painted part. `tests/scene.html?realm=5&wave=9&time=20` stages a crowded battle.
