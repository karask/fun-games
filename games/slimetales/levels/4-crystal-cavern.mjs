import { LevelBuilder } from '../level-builder.mjs';

// Crystal Cavern: brittle crystal holds for half a second, then grows back.

const thinIce = () => new LevelBuilder()
    .flat(10)
    .dip(6, 2).ice(0, 0, 6).hint(1, 'Crystal breaks. Keep moving!')
    .flat(6)
    .gap(14).ice(0, 0, 14)
    .flat(7).flag(3)
    // The gate is too far from its plate, unless part of you stays.
    .flat(15).plate(3).mark(3, 0, true).mark(13).gate(12, 4, 4).box(12, 14, 1, 10).hint(4, 'Squeeze on the plate to leave a piece of you', 4)
    .gap(18).ice(2, 1, 3).ice(7, 2, 3).ice(12, 1, 3).creature('moth', 10, 4, { dy: 3, period: 260 })
    .flat(4).spikes(3)
    .gap(12).ice(1, 0, 10).spike(5, 1)
    .flat(7).flag(3)
    // Break through on purpose: the way on is underneath.
    .up(3).flat(4).section(7, row => row >= 14 ? 1 : 0).ice(0, 0, 4).box(4, 9, 3, 9).hint(2, 'Let it break', 3)
    .down(3).flat(11).creature('crab', 5, 0, { dx: 4 }).hint(3, 'Shells need a slam: ↓ ↓', 5)
    .gap(8).ice(2, 0, 4)
    .flat(12).end(8);

const shatterRun = () => new LevelBuilder({ height: 20, floor: 16 })
    .flat(10)
    .thorns(24, 3).ice(1, 1, 3).ice(6, 2, 2).ice(10, 3, 3).ice(15, 2, 2).ice(19, 1, 4).roof(6, 14, 8).fang(9, 8, 4)
    .flat(7).flag(3)
    // Climb on crystal before it goes.
    .flat(9).ice(3, 2, 3).ice(0, 4, 2).ice(4, 6, 3)
    .up(7).flat(6).mark(2)
    .gap(17).ice(2, -1, 2).ice(6, -2, 2).ice(10, -3, 2).ice(14, -2, 2)
    .down(2).flat(7).flag(3)
    .flat(16).plate(1).mark(1, 0, true).mark(14).gate(13, 4, 4).box(13, 11, 1, 7).creature('crab', 6, 0, { dx: 4 })
    .gap(16).ice(0, 0, 16).fall(5, 1, 2).fall(10, 1, 1)
    .flat(5).down(5)
    .flat(13).end(9).creature('crab', 2, 0, { dx: 4 });

const echoDrop = () => new LevelBuilder({ height: 54, floor: 50 }).room(28)
    // Down, not up. Lines of thorns mark where not to fall.
    .box(2, 44, 8, 2).spawn(4, 44).hint(7, 'The way home is down', 47)
    .ice(10, 44, 5).box(15, 44, 11, 2)
    .plat(6, 38, 9).spike(6, 39).spike(14, 39)
    .box(2, 33, 14, 1).spike(2, 34, 5).box(20, 33, 6, 1).spike(21, 34, 5).flag(12, 33)
    .box(14, 28, 12, 1).ice(10, 28, 4).box(2, 28, 8, 1).spike(17, 29, 9)
    .box(6, 22, 20, 1).spike(6, 23).cracked(20, 22, 3).spike(14, 23, 2).flag(10, 22)
    // A narrow shaft; land away from the thorn, then slip out to the left.
    .box(17, 18, 1, 4).box(23, 21, 3, 9).spike(20, 13).mark(18, 12)
    .box(2, 12, 24, 1).spike(2, 13, 4).spike(13, 13).ice(6, 12, 3).creature('crab', 15, 12, { dx: 5 })
    .plat(3, 6, 6).mark(5, 6).spike(12, 1, 3).end(22);

const glassTower = () => new LevelBuilder({ height: 54, floor: 50 }).room(28)
    .spawn(4)
    .ice(9, 2, 3).mark(10, 2).ice(14, 4, 3).mark(15, 4).ice(19, 6, 3).mark(20, 6).plat(23, 8, 3).mark(24, 8)
    .ice(17, 10, 3).mark(18, 10).ice(11, 11, 3).mark(12, 11).box(4, 12, 5, 1).flag(6, 12)
    // Crystal chimney.
    .plat(2, 14, 2).mark(2, 14).box(6, 22, 2, 7).mark(6, 22).ice(9, 22, 4).box(14, 23, 3, 1).flag(15, 23)
    .shroom(16, 23, 1).ice(19, 28, 3).box(23, 30, 3, 1).shroom(24, 30, 2).mark(23, 30)
    .ice(17, 36, 4).ice(11, 37, 3).ice(5, 38, 3).spike(14, 37).plat(2, 40, 2).mark(2, 40)
    .ice(6, 42, 3).ice(11, 43, 3).plat(16, 44, 6).end(19, 44)
    .creature('moth', 13, 34, { dx: 5, period: 260 });

const level = (name, build) => ({ name, ...build().build() });

export const crystalCavern = [
    level('Thin Ice', thinIce),
    level('Shatter Run', shatterRun),
    level('Echo Drop', echoDrop),
    level('Glass Tower', glassTower),
];
