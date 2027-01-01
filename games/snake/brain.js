import { DIRECTIONS } from './directions.js';
import { land, obstacle, snakes } from './terrain.js';
import { looming } from './bosses.js';

// Picks the next direction for a computer-steered snake: the shortest way to the target that leaves
// room for its whole body. Returns null when every way is blocked.
export function think(game, snake, target, stepMs) {
    const taken = new Set(snakes(game).flatMap(other => other.segments.slice(0, other.growPending > 0 ? undefined : -1)).map(({ x, y }) => y * 64 + x));
    const ahead = { ...game, elapsed: game.elapsed + stepMs }, now = DIRECTIONS[snake.direction];
    // Gates open again and movers move on, so only solid things count for planning. It circles nearby until the way is free.
    const solid = new Map();
    const open = cell => {
        const key = cell.y * 64 + cell.x;
        if (!solid.has(key)) solid.set(key, taken.has(key) || ['Hit the wall', 'Ran into the boss'].includes(obstacle(game, cell)));
        return !solid.get(key);
    };
    const options = cell => Object.entries(DIRECTIONS).map(([name, d]) => [name, land(game, { x: cell.x + d.x, y: cell.y + d.y })]);
    let best = null;
    for (const [name, cell] of options(snake.segments[0])) {
        const d = DIRECTIONS[name];
        if (d.x === -now.x && d.y === -now.y) continue;
        if (!open(cell) || obstacle(ahead, cell) || obstacle(game, cell)) continue;
        // Movers can step next to the head: keep clear of them too, and of other heads.
        const nearMover = game.terrain?.movers.some(m => cell.x >= m.x - (m.axis === 'x') && cell.x < m.x + m.w + (m.axis === 'x') && cell.y >= m.y - (m.axis === 'y') && cell.y < m.y + m.h + (m.axis === 'y'));
        const nearHead = snakes(game).some(other => other !== snake && Math.abs(other.segments[0].x - cell.x) + Math.abs(other.segments[0].y - cell.y) <= 1);
        const start = cell.y * 64 + cell.x, far = new Map([[start, 0]]), queue = [cell];
        for (const at of queue) for (const [, next] of options(at)) {
            const key = next.y * 64 + next.x;
            if (!far.has(key) && open(next)) { far.set(key, far.get(at.y * 64 + at.x) + 1); queue.push(next); }
        }
        const score = (far.size < snake.segments.length * 1.5 ? -1e6 + far.size * 100 : 0) - (nearMover || nearHead ? 1e5 : 0) - looming(game, cell) * 4e4
            - (target ? far.get(target.y * 64 + target.x) ?? 5000 : 0);
        if (!best || score > best[0]) best = [score, name];
    }
    return best && best[1];
}
