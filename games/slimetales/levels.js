// ══════════════════════════════════════════════════════════════
// SLIME TALES — Level Data: five worlds of four levels and a boss
// ══════════════════════════════════════════════════════════════
//
// Each world introduces one idea somewhere safe, then builds on it. See
// LEVELS.md for the intent of every level and tests/levels.test.mjs for the
// checks that each one can be finished with room for error.

import { TILE } from './tiles.js';
import { mossyHollow } from './levels/1-mossy-hollow.mjs';
import { mushroomCaves } from './levels/2-mushroom-caves.mjs';
import { toxicWorks } from './levels/3-toxic-works.mjs';
import { crystalCavern } from './levels/4-crystal-cavern.mjs';
import { shadowKeep } from './levels/5-shadow-keep.mjs';
import { together } from './levels/together.mjs';
import { bossLevels } from './levels/bosses.mjs';

export { TILE };

export const worlds = [
    { name: 'Mossy Hollow', color: '#7ddc7a', levels: mossyHollow },
    { name: 'Mushroom Caves', color: '#ff9f7a', levels: mushroomCaves },
    { name: 'Toxic Works', color: '#c4e34f', levels: toxicWorks },
    { name: 'Crystal Cavern', color: '#7fdcff', levels: crystalCavern },
    { name: 'Shadow Keep', color: '#d79bff', levels: shadowKeep },
];

// In play order: four numbered levels, then the boss of that world.
export const levels = worlds.flatMap((world, w) => [
    ...world.levels.map((level, i) => ({ ...level, world: w, id: w * 4 + i + 1 })),
    { ...bossLevels[w], world: w },
]);

// The levels for two players come last and are always open.
export const solo = levels.length;
levels.push(...together);
