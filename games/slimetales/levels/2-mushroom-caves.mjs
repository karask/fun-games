import { LevelBuilder } from '../level-builder.mjs';

// Mushroom Caves: springy caps throw the slime high. Squeezing cancels a bounce.

const springCaps = () => new LevelBuilder()
    .flat(14).shroom(10, 0, 2).hint(9, 'Mushrooms throw you high')
    .up(5).flat(6).down(5)
    .flat(8).flag(3)
    // Caps over goo: bounce from one to the next.
    .gap(19).pillar(3, 0, 3).shroom(3, 0, 3).pillar(10, 1, 3).shroom(10, 1, 3)
    .creature('moth', 8, 2, { dy: 4, period: 260 })
    .up(2).flat(8).flag(4)
    .down(2).flat(5)
    // Bouncing here means thorns. Squeeze across instead.
    .flat(10).shroom(1, 0, 8).roof(1, 8, 4).fang(1, 4, 8).hint(-2, 'Hold ↓ to stay down')
    .flat(8).shroom(5, 0, 2).plat(1, 2, 2)
    .up(6).flat(5).down(4)
    .flat(4).down(2).flat(14).end(10).creature('beetle', 3, 0, { dx: 4 });

const wallflowers = () => new LevelBuilder({ height: 22, floor: 18 })
    .flat(12)
    // First chimney: safe floor, two close walls.
    .flat(4).box(-2, 9, 2, 7).hint(1, 'Grip, then jump across', 4)
    .up(8).flat(7).flag(4)
    // Sticky moss: hold up to hang from it and cross the thorns.
    .down(3).flat(6).thorns(9, 2).box(-2, 13, 11, 9).sticky(-2, 4, 11).hint(-3, 'Hold ↑ to cling to sticky moss', 2)
    .flat(5).box(0, 13, 2, 9).sticky(0, 4, 2)
    .down(5).flat(7).flag(3)
    // Second chimney rises out of a thorn bed; a cap throws you into it.
    .flat(3).shroom(0, 0, 3)
    .thorns(5, 1).box(0, 12, 2, 7).box(3, 0, 2, 1)
    .up(11).flat(6).flag(3)
    .gap(6).plat(2, -2, 2).creature('moth', 5, 0, { dy: 3, period: 260 })
    .down(5).flat(6).mark(3)
    .gap(8).pillar(3, -2, 2).shroom(3, -2, 2)
    .up(3).flat(5).mark(2)
    .down(9).flat(12).end(8);

const sporeCanopy = () => new LevelBuilder({ height: 22, floor: 18 })
    .flat(12).shroom(9, 0, 2)
    // Bounce up through the canopy, then travel across the treetops.
    .gap(34).plat(1, 6, 5).plat(9, 7, 3).plat(15, 6, 3).spike(17, 7).pillar(21, 1, 3).shroom(21, 1, 3).plat(27, 7, 5)
    .creature('moth', 24, 7, { dy: 3, period: 240 })
    .up(5).flat(7).flag(3)
    .gap(20).pillar(3, -4, 2).shroom(3, -4, 2).box(7, 6, 2, 5).pillar(11, -4, 2).shroom(11, -4, 2).plat(15, 1, 3)
    .flat(7).flag(3)
    .down(5).flat(14).shroom(2, 0, 9).spike(4, 1).spike(7, 1).roof(0, 14, 9)
    .up(2).flat(4).up(2).flat(4).down(4)
    .flat(13).end(9).creature('beetle', 2, 0, { dx: 4 });

const hollowTree = () => new LevelBuilder({ height: 50, floor: 46 }).room(28)
    .spawn(5).hint(6, 'Up to the crown!')
    .shroom(21, 0, 3)
    .plat(14, 6, 5).mark(16, 6).plat(8, 8, 4).mark(9, 8).box(2, 10, 5, 1).mark(5, 10).shroom(2, 10, 2)
    .plat(8, 15, 5).flag(10, 15)
    // Chimney inside the trunk.
    .plat(15, 17, 3).box(18, 26, 2, 7).box(23, 24, 3, 6)
    .plat(12, 26, 5).flag(13, 26)
    .plat(7, 28, 3).mark(8, 28).box(2, 29, 4, 1).shroom(3, 29, 2).spike(5, 30)
    .plat(7, 34, 4).mark(8, 34).plat(14, 35, 3).mark(15, 35).box(20, 34, 6, 1).shroom(23, 34, 2).mark(21, 34)
    .plat(14, 40, 6).end(17, 40)
    .creature('moth', 12, 37, { dx: 5, period: 280 }).creature('spider', 15, 22, { dy: -3, period: 240 });

const level = (name, build) => ({ name, ...build().build() });

export const mushroomCaves = [
    level('Spring Caps', springCaps),
    level('Wallflowers', wallflowers),
    level('Spore Canopy', sporeCanopy),
    level('The Hollow Tree', hollowTree),
];
