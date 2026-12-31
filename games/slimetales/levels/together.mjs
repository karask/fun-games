import { LevelBuilder } from '../level-builder.mjs';

// Levels for two players. Big plates take a whole slime, so one holds the way
// while the other goes ahead. Every crossing has a plate on both sides, or no
// hazards, so nobody can be left behind for good.
//
// `steps` lists the crossings for tests/together.test.mjs: from, to, and the
// ids the partner is holding at that moment.

const handInHand = () => new LevelBuilder()
    .flat(12).hint(6, 'Big plates need a whole slime')
    .flat(17).bigPlate(1, 0, 1).gate(7, 4, 4, 1).box(7, 14, 1, 10).bigPlate(10, 0, 1).flag(15).hint(9, 'Hold it for your partner', 5)
    .flat(5).bigPlate(1, 0, 2)
    .gap(9).bridge(0, 0, 9, 2)
    .flat(9).bigPlate(1, 0, 2).flag(7).creature('beetle', 5, 0, { dx: 2, period: 260 })
    // One goes over, one goes under, and each opens the other's door.
    .flat(5).plat(2, 2, 3)
    .flat(18).box(0, 5, 18, 1).bigPlate(3, 5, 3).gate(7, 4, 4, 3).bigPlate(10, 0, 4).gate(13, 9, 4, 4).box(13, 14, 1, 5)
    .flat(7).flag(4)
    .flat(12).end(8);

const upstairs = () => new LevelBuilder({ height: 20, floor: 17 })
    .flat(12).plat(5, 2, 3).plat(8, 4, 2).plat(10, 6, 2).hint(5, 'One up, one down', 7)
    .flat(36).box(0, 7, 36, 2)
    .bigPlate(4, 7, 1).gate(9, 5, 5, 1)
    .bigPlate(12, 0, 2).gate(15, 11, 4, 2).box(15, 17, 1, 6)
    .bigPlate(19, 7, 3).gate(23, 5, 5, 3)
    .bigPlate(27, 0, 4).gate(31, 11, 4, 4).box(31, 17, 1, 6)
    .flat(9).flag(5)
    .flat(5).bigPlate(1, 0, 5)
    .gap(12).bridge(0, 0, 12, 5).fall(5, 2, 2)
    .flat(8).bigPlate(1, 0, 5).flag(6)
    .flat(12).end(8);

const trustFall = () => new LevelBuilder({ height: 24, floor: 15 })
    .flat(12).bigPlate(8, 0, 1)
    .thorns(9, 3).bridge(0, 0, 9, 1)
    .flat(8).bigPlate(1, 0, 1).flag(6)
    // Walk out on the bridge, and let your partner drop you.
    .flat(6).bigPlate(2, 0, 2).hint(3, 'Walk out, then let go', 4)
    .section(10, row => row >= 21 ? 1 : 0).bridge(0, 0, 10, 2)
    .section(12, row => row >= 21 || row === 15 || row === 16 ? 1 : 0).bigPlate(4, -6, 2).gate(6, 4, 4, 2).box(6, 15, 1, 11)
    .section(6, row => row >= 21 ? 1 : 0).plat(0, -4, 2).plat(3, -2, 2)
    .flat(8).flag(4)
    .thorns(8, 2).box(-2, 15, 10, 11).sticky(-2, 4, 10)
    .flat(6).box(0, 15, 2, 11).sticky(0, 4, 2).flag(4)
    .flat(12).end(8);

const level = (name, build, time, steps) => ({ name, coop: true, time, steps, ...build().build() });
const at = (col, row) => ({ col, row });

export const together = [
    { world: 0, ...level('Hand in Hand', handInHand, 60, [
        [at(3, 14), at(22, 14), [1]], [at(27, 14), at(44, 14), [2]], [at(50, 14), at(61, 9), []],
        [at(50, 14), at(68, 14), [3]], [at(61, 9), at(80, 14), [4]], [at(68, 14), at(80, 14), []], [at(80, 14), at(91, 14), []],
    ]) },
    { world: 2, ...level('Upstairs, Downstairs', upstairs, 80, [
        [at(3, 17), at(17, 10), []], [at(3, 17), at(25, 17), [1]], [at(17, 10), at(32, 10), [2]],
        [at(25, 17), at(40, 17), [3]], [at(32, 10), at(53, 17), [4]], [at(40, 17), at(53, 17), []],
        [at(53, 17), at(75, 17), [5]], [at(79, 17), at(90, 17), []],
    ]) },
    { world: 4, ...level('Trust Fall', trustFall, 80, [
        [at(3, 15), at(23, 15), [1]], [at(27, 15), at(39, 15), [2]], [at(27, 15), at(50, 21), []],
        [at(31, 15), at(54, 15), [2]], [at(50, 21), at(67, 15), []], [at(54, 15), at(67, 15), []],
        [at(67, 15), at(83, 15), []], [at(83, 15), at(93, 15), []],
    ]) },
];
