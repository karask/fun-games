import { LevelBuilder } from '../level-builder.mjs';
import { BOSSES } from '../bosses.mjs';

// One closed room per boss, small enough to see most of on a phone.
const WIDTH = 24, WALL = 2;

function arena(kind, furnish = room => room) {
    const room = new LevelBuilder({ height: 19, floor: 16 }).room(WIDTH, WALL).spawn(4).hint(6, BOSSES[kind].tip, 5);
    const level = furnish(room).build();
    return { name: BOSSES[kind].name, ...level, boss: kind,
        arena: { left: WALL * 32, right: (WIDTH - WALL) * 32, floor: 16 * 32 } };
}

export const bossLevels = [
    arena('thornback'),
    arena('duchess', room => room.shroom(5, 0, 2).shroom(17, 0, 2)),
    arena('boiler', room => room.plat(2, 3, 3).plat(19, 3, 3)),
    arena('shellking', room => room.ice(5, 3, 3).ice(16, 3, 3)),
    arena('shadow', room => room.plat(2, 3, 3).plat(19, 3, 3)),
];
