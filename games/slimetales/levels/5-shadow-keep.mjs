import { LevelBuilder } from '../level-builder.mjs';

// Shadow Keep: everything learned so far, combined.

const gatehouse = () => new LevelBuilder({ height: 20, floor: 16 })
    .flat(12).creature('beetle', 7, 0, { dx: 3 })
    .gap(4).flat(8).roof(2, 5, 1)
    .thorns(4, 3).flat(4)
    // Scale the gate.
    .flat(4).box(-2, 10, 2, 7).up(9).flat(5).flag(2)
    .gap(13).ice(2, -1, 3).shroom(7, -3, 2).box(7, -4, 2, 1)
    .creature('wisp', 5, 0, { dy: 3, period: 420 })
    .flat(5).mark(1).spikes(3).down(3)
    .flat(7).flag(2).roof(4, 3, 1)
    .gap(14).lift(0, 0, 3, 5, 0, 220).fang(4, 5, 2).box(4, 6, 2, 1).pillar(11, 1, 2).mark(11, 1)
    .down(3).flat(6).mark(4).spikes(2).down(3)
    .flat(14).end(10).creature('wisp', 3, 0, { dx: 4, period: 360 });

const clockworkHall = () => new LevelBuilder({ height: 22, floor: 18 })
    .flat(10)
    .gap(22).lift(1, 0, 3, 0, 4, 220).lift(7, 1, 3, 0, 4, 220, 0.33).lift(13, 2, 3, 0, 4, 220, 0.66).plat(18, 5, 2)
    .up(4).flat(7).flag(3)
    .gap(18).lift(0, 0, 3, 7, 0, 260).ice(11, 1, 2).wind(14, -2, 4, 10)
    .up(5).flat(7).flag(3)
    .flat(14).plate(1).mark(1, 0, true).mark(12).gate(11, 4, 4).box(11, 9, 1, 5).creature('beetle', 5, 0, { dx: 4 })
    // Slip beneath the great gears.
    .gap(22).lift(0, 0, 4, 18, 0, 460).fang(5, 2, 2).box(5, 6, 2, 4).fall(10, 2, 2).fang(15, 2, 2).box(15, 6, 2, 4)
    .flat(6).mark(2).down(5).flat(5).spikes(2).down(4)
    .flat(13).end(9).creature('wisp', 2, 0, { dx: 4, period: 360 });

const longDark = () => new LevelBuilder({ height: 24, floor: 20 })
    .flat(10).shroom(7, 0, 2)
    .gap(26).plat(2, 6, 2).pillar(7, 0, 2).shroom(7, 0, 2).ice(12, 6, 3).pillar(18, 1, 2).shroom(18, 1, 2).fang(15, 11, 3).box(15, 12, 3, 1)
    .creature('wisp', 16, 3, { dy: 3, period: 420 })
    .up(6).flat(7).flag(3)
    .flat(9).roof(1, 7, 1)
    .thorns(5, 1).box(0, 9, 1, 6).box(4, 0, 1, 1)
    .up(8).flat(6).flag(3)
    .gap(20).ice(1, -2, 2).ice(5, -4, 2).pillar(9, -7, 2).shroom(9, -7, 2).ice(14, -2, 3)
    .down(3).flat(6).flag(2)
    .thorns(10, 3).box(-2, 9, 12, 5).sticky(-2, 4, 12).flat(5).box(0, 9, 2, 5).sticky(0, 4, 2)
    .down(4).flat(9).spikes(3, 7).down(4)
    .flat(13).end(9).creature('crab', 2, 0, { dx: 4 });

const slimeMaster = () => new LevelBuilder({ height: 24, floor: 20 })
    .flat(10).hint(4, 'Everything you have learned')
    // Hop and squeeze.
    .thorns(3).flat(9).roof(2, 5, 1).thorns(4).flat(7).flag(3)
    // Bounce into the chimney.
    .flat(3).shroom(0, 0, 3).thorns(5, 1).box(0, 13, 2, 8).box(3, 0, 2, 1)
    .up(12).flat(7).flag(3)
    // Down across the crystal.
    .gap(19).ice(2, -1, 3).ice(7, -3, 2).ice(11, -5, 3).ice(16, -6, 2).creature('wisp', 10, -1, { dy: 3, period: 420 })
    .down(7).flat(7).flag(3)
    // Ride beneath the falls.
    .gap(19).lift(0, 0, 4, 15, 0, 420).fall(5, 2, 1).fall(11, 1, 2).fang(14, 2, 2).box(14, 5, 2, 3)
    .flat(7).flag(3)
    // Hang over the thorns, then hold the gate while you deal with the crab.
    .thorns(8, 2).box(-2, 15, 10, 11).sticky(-2, 4, 10).flat(6).box(0, 15, 2, 11).sticky(0, 4, 2).flag(4)
    .flat(15).plate(1).mark(1, 0, true).mark(13).gate(12, 4, 4).box(12, 14, 1, 10).creature('crab', 5, 0, { dx: 4 })
    // The last climb.
    .flat(5).lift(1, 1, 3, 0, 6, 260)
    .up(7).flat(5).mark(1).shroom(3, 0, 2)
    .gap(12).ice(1, 5, 3).mark(2, 5).ice(6, 3, 2).mark(6, 3).plat(9, 1, 2)
    .flat(14).end(9).hint(8, 'You did it!');

const level = (name, build) => ({ name, ...build().build() });

export const shadowKeep = [
    level('The Gatehouse', gatehouse),
    level('Clockwork Hall', clockworkHall),
    level('The Long Dark', longDark),
    level('Slime Master', slimeMaster),
];
