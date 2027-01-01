# Neon Survival

An endless arena shooter for phones and computers. Open `index.html` through the repository's local HTTP server.

| | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move | WASD (any keyboard language) or arrows | Drag anywhere; a short drag moves slowly |
| Fire | Hold Space for the closest enemy, or hold the left button to aim | Automatic at the closest enemy |
| Dash | Shift or right click | Dash button |
| Pause | P, Escape or the Pause button | Pause button |

The controls on screen follow the last input used. The dash lasts 0.16 seconds, protects for 0.22 seconds, and recharges in 2 seconds. It follows the movement direction, or the last one while stationary. Losing focus or turning the screen pauses the game. Auto-aim ignores enemies that are still spawning, because they cannot be hit yet.

Armoured beetles and drifting eyes are the slower enemies; amber wasps are the faster ones. Rifts at the edge warn of incoming enemies. Every three levels the fight moves to a new region of space. Hits grant 0.85 seconds of recovery protection. Each 200 points raises the threat level; enemy speed and health have upper limits so movement remains useful late in a run.

Green `+` pickups restore up to 30 hull. Yellow lightning grants rapid fire; violet bars grant triple shot. Weapon boosts last 10 seconds. Pickups expire after 10 seconds and drift toward the player within 90 world units. The HUD and rings around the player show remaining boost time.

`physics.mjs` runs simulation at 120 Hz, caps catch-up after stalls at 100 ms, normalizes diagonal movement, and checks the full bullet segment for collisions. The arena fills the window and takes its shape, but always covers 480,000 square units (800 × 600), so every screen gets the same room to move. `renderer.mjs` draws it at up to 2× pixel density, limited to 3.6 million pixels. `art.mjs` holds the ship, enemy and pickup drawings and bakes each animation frame once; `scenery.mjs` draws the sky and the floor grid that bends around blasts. If frames stay slow for two seconds, the game lowers its drawing resolution. When changing a module or stylesheet, raise the `?v=` number where it is loaded. Reduced-motion preferences disable screen shake, grid waves, parallax, pulsing and flashes.

Run regression checks:

```sh
node --test games/survival/tests/*.test.mjs
```

Tests cover refresh-rate independence, stalled frames, movement and dash bounds, bullet tunneling, damage recovery, pause/input clearing, fatal-hit ordering, restarting/menu transitions, arena shape, touch, mouse and non-Latin keyboard input. Browser checks should also cover start → move/fire/dash → pause/resume → game over → replay/menu, on a phone in both orientations and on a large monitor.
