import { LevelBuilder } from '../level-builder.mjs';

// Toxic Works: moving platforms and pouring goo.

const allAboard = () => new LevelBuilder()
    .flat(11).hint(8, 'Hop on and ride')
    .gap(12).lift(1, 0, 3, 6, 0, 260)
    .flat(7).flag(3)
    .flat(5).lift(1, 1, 3, 0, 5, 240)
    .up(6).flat(6).down(3)
    .gap(16).lift(1, 0, 3, 4, 0, 220).lift(12, 1, 3, -3, 0, 220, 0.5)
    .flat(8).flag(3).down(3)
    // Ride beneath thorns: squeeze to fit.
    .gap(15).lift(0, 0, 4, 11, 0, 340).roof(4, 7, 4).fang(4, 4, 7).fang(6, 3, 3).hint(-1, 'Keep low on the ride', 3)
    .flat(5).up(2).flat(4).down(2)
    .flat(12).end(8);

const pipeDreams = () => new LevelBuilder({ height: 20, floor: 16 })
    .flat(10)
    .flat(9).roof(1, 7, 1)
    .gap(5).plat(2, 0, 1)
    .flat(5).roof(2, 3, 1)
    .down(0).flat(6).flag(3)
    // The lift climbs a pipe with thorny lips on both sides.
    .flat(6).lift(1, 1, 3, 0, 7, 300).box(5, 8, 1, 8)
    .up(8).flat(8).roof(2, 5, 1)
    .gap(9).lift(1, 0, 2, 5, 0, 220)
    .flat(6).flag(3)
    .down(4).flat(5).mark(2)
    .flat(10).roof(1, 8, 1)
    .gap(12).lift(1, -1, 3, 0, 3, 220).lift(7, 0, 3, 0, 5, 220, 0.5)
    .up(2).flat(5).mark(2).down(6)
    .flat(12).end(8);

const acidFalls = () => new LevelBuilder({ height: 20, floor: 16 })
    .flat(12).fall(8, 2, 3).hint(5, 'Pass under the falls')
    .gap(4).flat(9).fall(3, 3, 2)
    .gap(14).pillar(3, 0, 3).pillar(9, 1, 3).fall(6, 2, 4)
    .flat(7).flag(3)
    // The slab carries you under one fall after another.
    .gap(20).lift(0, 0, 4, 15, 0, 420).fall(5, 2, 2).fall(10, 3, 1).fall(16, 1, 2).hint(-1, 'Stand, then squeeze', 3)
    .flat(7).flag(3)
    .up(2).flat(5).up(2).flat(4)
    .gap(13).plat(3, 0, 2).plat(8, 1, 3).fall(5, 2, 4)
    .down(2).flat(5).spikes(3).down(2)
    .flat(12).end(8);

const pumpShaft = () => new LevelBuilder({ height: 50, floor: 46 }).room(28)
    .spawn(5)
    .lift(9, 1, 3, 0, 6, 260)
    .plat(14, 7, 4).mark(15, 7).lift(19, 7, 3, 0, 7, 260, 0.5)
    .plat(13, 14, 5).flag(15, 14)
    .spike(8, 15).box(8, 14, 1, 1)
    .lift(9, 15, 3, -6, 4, 300).plat(8, 21, 4).mark(9, 21)
    .lift(13, 22, 3, 7, 0, 260)
    .plat(22, 24, 4).mark(23, 24).box(17, 26, 4, 1).flag(19, 26)
    // Two pumps, with a ledge between them to catch your breath.
    .lift(12, 27, 3, 0, 5, 240).plat(6, 33, 4).mark(7, 33).spike(9, 34)
    .lift(2, 34, 3, 0, 5, 240, 0.5).plat(7, 40, 3).mark(8, 40).plat(13, 41, 6).end(16, 41);

const level = (name, build) => ({ name, ...build().build() });

export const toxicWorks = [
    level('All Aboard', allAboard),
    level('Pipe Dreams', pipeDreams),
    level('Acid Falls', acidFalls),
    level('Pump Shaft', pumpShaft),
];
