// ══════════════════════════════════════════════════════════════
// SLIME TALES — Level Data: five worlds of four levels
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

export { TILE };

export const worlds = [
    { name: 'Mossy Hollow', color: '#7ddc7a', levels: mossyHollow, theme: {
        sky: ['#07131a', '#0b2024', '#12302a'], rock: '#27383a', rockTop: '#33494a', edge: '#324649', edgeTop: '#46605f',
        seam: '#172426', moss: '#3f9a3a', mossLight: '#6cc858' } },
    { name: 'Mushroom Caves', color: '#ff9f7a', levels: mushroomCaves, theme: {
        sky: ['#170c1f', '#24122e', '#3a1c36'], rock: '#40293f', rockTop: '#553651', edge: '#50344e', edgeTop: '#6d4a67',
        seam: '#291a2b', moss: '#b0603f', mossLight: '#e58c5c' } },
    { name: 'Toxic Works', color: '#c4e34f', levels: toxicWorks, theme: {
        sky: ['#0d130b', '#182011', '#263316'], rock: '#3a3d30', rockTop: '#4d5140', edge: '#484c3c', edgeTop: '#666b52',
        seam: '#23251c', moss: '#a08a2c', mossLight: '#d3b944' } },
    { name: 'Crystal Cavern', color: '#7fdcff', levels: crystalCavern, theme: {
        sky: ['#071226', '#0d2140', '#173a5c'], rock: '#27405e', rockTop: '#34557a', edge: '#32506f', edgeTop: '#4f7ba3',
        seam: '#18293f', moss: '#6fc3e0', mossLight: '#c8f4ff' } },
    { name: 'Shadow Keep', color: '#d79bff', levels: shadowKeep, theme: {
        sky: ['#0b0714', '#170d26', '#2b1238'], rock: '#322b45', rockTop: '#443a5c', edge: '#3f3656', edgeTop: '#5d5078',
        seam: '#1d182b', moss: '#8a3fae', mossLight: '#c274e6' } },
];

export const levels = worlds.flatMap((world, w) => world.levels.map(level => ({ ...level, world: w })))
    .map((level, i) => ({ ...level, id: i + 1 }));
