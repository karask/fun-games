// Computer snakes that race for the food. Trap one against your body and it bursts into star fruit.
import { DIRECTIONS, layOut, sameCell } from './directions.js';
import { snakes, obstacle, land } from './terrain.js';
import { think } from './brain.js';

const RETURN_MS = 7000;
export function createRivals(level) {
    return (level.rivals || []).map(({ at, facing, length = 5 }, index) => ({ id: 11 + index, skin: 'rival', home: { at, facing, length }, segments: [], backAt: 1500, powers: {}, turns: [], dead: true }))
        .concat(level.boss?.kind === 'serpent' ? [{ id: 20, skin: 'serpent', boss: true, home: { at: level.boss.at, facing: level.boss.facing, length: level.boss.length }, segments: [], backAt: 0, powers: {}, turns: [], dead: true }] : []);
}
export function sendAway(game, rival, ms = RETURN_MS) {
    Object.assign(rival, { segments: [], dead: true, tailFrom: null, backAt: game.elapsed + ms });
}

// Brings rivals back when their home is free, and lets each one choose its next turn.
export function steerRivals(game, stepMs) {
    if (!game.rivals.length || game.terrain.exit.open) return;
    const [player] = game.players, head = player.segments[0], ahead = DIRECTIONS[player.direction];
    for (const rival of game.rivals) {
        if (rival.dead) {
            if (game.elapsed < rival.backAt) continue;
            const length = rival.boss ? Math.max(5, rival.home.length - game.apples) : rival.home.length, fresh = layOut(game, rival.home.at, rival.home.facing, length), d = DIRECTIONS[fresh.direction];
            const runway = [1, 2, 3].map(i => land(game, { x: fresh.segments[0].x + d.x * i, y: fresh.segments[0].y + d.y * i }));
            const busy = snakes(game).flatMap(snake => snake.segments);
            if ([...fresh.segments, ...runway].some(cell => obstacle(game, cell) || busy.some(other => sameCell(other, cell)))) continue;
            Object.assign(rival, fresh, { bornAt: game.elapsed });
            continue;
        }
        let target = game.foods.find(food => food.type === 'normal');
        // The Void Serpent cuts the player off instead of eating; now and then it loses the scent.
        if (rival.boss) target = Math.floor(game.elapsed / 2500) % 3 === 2 ? { x: Math.floor(game.width / 2), y: Math.floor(game.height / 2) } : land(game, { x: head.x + ahead.x * 5, y: head.y + ahead.y * 5 });
        else if (game.random() < .08) continue;
        const turn = think(game, rival, target, stepMs);
        if (turn && turn !== rival.direction) rival.turns = [turn];
    }
}
