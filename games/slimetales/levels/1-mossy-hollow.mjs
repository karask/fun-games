import { LevelBuilder } from '../level-builder.mjs';
import { squeezeWorks } from './squeeze-works.mjs';

// Mossy Hollow: running, jumping, thorns, squeezing and gripping.

const firstSteps = () => new LevelBuilder()
    .flat(12).hint(4, '← → to move')
    .dip(2).hint(0, '↑ to jump')
    .flat(9)
    .up(1).flat(4).up(1).flat(4).up(1).flat(5).down(3)
    .flat(9).flag(3).hint(4, 'Flags save your place')
    .gap(3).hint(1, 'Hold ↑ to jump further')
    .flat(7)
    .up(2).flat(6).down(1)
    .flat(10).spikes(5).hint(4, 'Mind the thorns')
    .gap(9).plat(3, 1, 3)
    .flat(10).flag(2).plat(6, 2, 3).creature('beetle', 5, 0, { dx: 3 }).hint(4, 'Jump on beetles to squash them', 5)
    .up(4).flat(5).down(2).flat(4).down(1)
    .flat(5).spikes(3).gap(3)
    .flat(12).end(8).hint(7, 'Home is this way');

const steppingStones = () => new LevelBuilder()
    .flat(9)
    .gap(16).plat(3, 1, 4).plat(9, 2, 4)
    .flat(7).creature('beetle', 2, 0, { dx: 3, period: 240 })
    .gap(17).plat(3, 0, 3).plat(8, 1, 3).plat(8, 3, 3).plat(13, 0, 2).hint(8, 'High road or low road?', 6)
    .flat(8).flag(3)
    // Climb over the ridge, then drop down the far side in steps.
    .plat(6, 2, 2)
    .up(4).flat(4).up(1).flat(3)
    .gap(10).plat(3, -1, 4)
    .down(3).flat(3)
    .gap(4).down(1).flat(8).flag(2).creature('beetle', 4, 0, { dx: 3 }).down(1)
    .gap(21).plat(3, 1, 3).plat(8, 3, 3).plat(13, 1, 2).plat(17, 1, 2)
    .up(1).flat(12).end(8);

const thornGarden = () => new LevelBuilder()
    .flat(13).spikes(8).hint(7, 'Tap ↑ for a small hop')
    // Hanging thorns reward a short hop over a long one.
    .flat(16).spikes(3, 9).roof(1, 13, 5).fang(1, 5, 13)
    .flat(7).flag(3)
    .thorns(3).flat(4).thorns(4).flat(4)
    .up(1).thorns(4, 3).flat(3).spikes(2).up(1).flat(7).creature('beetle', 2, 0, { dx: 3 })
    .down(2).flat(6).flag(2)
    // A thorn moat with islands, under a thorny roof.
    .thorns(22, 3).pillar(3, 1, 3).pillar(9, 0, 3).pillar(15, 1, 4).roof(0, 22, 7).fang(6, 7, 3).fang(12, 7, 3)
    // Spiders hang over the islands and drop in time.
    .creature('spider', 10, 5, { dy: -4, period: 230 })
    .flat(9).spikes(4)
    .up(2).flat(3).up(2).flat(4).spikes(3).down(3)
    .flat(12).end(8);

const level = (name, build) => ({ name, ...build().build() });

export const mossyHollow = [
    level('First Steps', firstSteps),
    level('Stepping Stones', steppingStones),
    level('Thorn Garden', thornGarden),
    squeezeWorks,
];
