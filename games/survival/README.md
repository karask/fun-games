# Neon Survival

An endless arena shooter for phones and computers. Open `index.html` through the repository's local HTTP server.

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD (any keyboard language) or arrows | Drag anywhere; a short drag moves slowly |
| Fire | Hold Space for the closest enemy, or hold the left button to aim | Automatic at the closest enemy |
| Dash | Shift or right click | Dash button |
| Pause | P, Escape or the Pause button | Pause button |

The controls on screen follow the last input used. The dash lasts 0.16 seconds, protects for 0.22 seconds, and recharges in 2 seconds. It follows the movement direction, or the last one while stationary. Losing focus or turning the screen pauses the game. Auto-aim ignores enemies that are still spawning, because they cannot be hit yet.

The run is a series of waves with a short break after each. Rifts at the edge warn of incoming enemies.

| Enemy | First wave | Behaviour |
| --- | --- | --- |
| Mauler (beetle) | 1 | Walks straight at you |
| Stalker (eye) | 2 | Keeps its distance and shoots after a short glow |
| Wasp | 3 | Stops, shows its lane, then lunges along it |
| Brood | 4 | Splits into three mites |
| Warden | 6 | Carries a front shield; break it or hit the back |

Every fifth wave is a boss, one for each of the five regions of space: the Hive Queen, the All-Seeing, the Magma Colossus, the Venom Hydra and the Rift Emperor. Attacks are announced by a glow, a lane, a circle or a thin line before they strike, and get faster below half health. After the fifth boss the cycle repeats, tougher.

After each wave the run stops and offers three upgrades; pick one by tapping it, or with 1, 2, 3 or the arrow keys and Enter. There are fifteen, each with several levels: ten weapons (stronger, faster, more or piercing bolts, missiles, a laser, drones, blades, chain lightning and a dash blast) and five for the ship (shield, hull, repairs, engine, magnet). Owned upgrades are more likely to be offered again. The pause and results screens show the whole set. Enemies toughen with every wave to match.

Hits grant 0.85 seconds of recovery protection. Green `+` pickups restore up to 30 hull. Yellow lightning grants rapid fire; violet bars grant triple shot. Weapon boosts last 10 seconds. Pickups expire after 10 seconds and drift toward the player within 90 world units, or more with the magnet. The HUD and rings around the player show remaining boost time.

There are sixteen missions. Each earns a star, and stars unlock five more ships with their own strengths and starting upgrades. Progress, the chosen ship and the sound settings are kept in the browser under `fun_games_survival_progress`.

Music and effects are synthesised by `sound.mjs` while the game runs, with no audio files and no outside service. Each region of space, the title and the bosses have their own song. Music and sounds can be switched off separately in the menu and on the pause screen; M switches both. Browsers keep the page silent until the first tap or key press.

`physics.mjs` runs simulation at 120 Hz, caps catch-up after stalls at 100 ms, normalizes diagonal movement, and checks the full bullet segment for collisions. The arena fills the window and takes its shape, but always covers 480,000 square units (800 × 600), so every screen gets the same room to move. `renderer.mjs` draws it at up to 2× pixel density, limited to 3.6 million pixels. `enemies.mjs` holds every enemy, wave and boss rule without any drawing. `progress.mjs` holds the ships and missions. `upgrades.mjs` holds the upgrades and the automatic weapons, also without drawing. `art.mjs`, `bosses-art.mjs` and `ships-art.mjs` hold the ship, enemy and pickup drawings; each animation frame is baked once. `scenery.mjs` draws the sky and the floor grid that bends around blasts. If frames stay slow for two seconds, the game lowers its drawing resolution. When changing a module or stylesheet, raise the `?v=` number where it is loaded. Reduced-motion preferences disable screen shake, grid waves, parallax, pulsing and flashes.

Run regression checks:

```sh
node --test games/survival/tests/*.test.mjs
```

Tests cover refresh-rate independence, stalled frames, movement and dash bounds, bullet tunneling, damage recovery, pause/input clearing, fatal-hit ordering, restarting/menu transitions, arena shape, touch, mouse and non-Latin keyboard input. Browser checks should also cover start → move/fire/dash → pause/resume → game over → replay/menu, on a phone in both orientations and on a large monitor.
