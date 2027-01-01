import { createGame, queueTurn, stepGame, getStepMs, retry, DIRECTIONS } from './engine.js';
import { land, obstacle } from './terrain.js';
import { turnBoard } from './layout.js';

function seeded(seed) { return () => (seed = seed * 16807 % 2147483647) / 2147483647; }

// A cautious automatic player: shortest way to the goal that leaves room for the whole body.
export function autoplay(level, seed, { upright = false, limit = 900000 } = {}) {
    const game = createGame({ level, random: seeded(seed) });
    if (upright) turnBoard(game);
    let crashes = 0, longest = 3;
    while (!game.won && game.elapsed < limit) {
        const player = game.players[0], body = new Set(player.segments.slice(0, -1).map(({ x, y }) => x + ',' + y));
        const ahead = { ...game, elapsed: game.elapsed + getStepMs(game) };
        const open = (cell, now) => !body.has(cell.x + ',' + cell.y) && !(now ? obstacle(ahead, cell) || obstacle(game, cell) : blocked(game, cell));
        const options = cell => Object.entries(DIRECTIONS).map(([name, d]) => [name, land(game, { x: cell.x + d.x, y: cell.y + d.y })]);
        const target = game.terrain.exit.open ? game.terrain.exit : game.foods.find(food => food.type === 'normal');
        let best = null;
        for (const [name, cell] of options(player.segments[0])) {
            const d = DIRECTIONS[name], now = DIRECTIONS[player.direction];
            if (d.x === -now.x && d.y === -now.y) continue;
            if (!open(cell, true)) continue;
            // Movers can step next to the head: keep clear of them too.
            const risky = game.terrain.movers.some(m => cell.x >= m.x - (m.axis === 'x') && cell.x < m.x + m.w + (m.axis === 'x') && cell.y >= m.y - (m.axis === 'y') && cell.y < m.y + m.h + (m.axis === 'y'));
            const far = new Map([[cell.x + ',' + cell.y, 0]]), queue = [cell];
            for (const at of queue) for (const [, next] of options(at)) {
                const key = next.x + ',' + next.y;
                if (!far.has(key) && open(next, false)) { far.set(key, far.get(at.x + ',' + at.y) + 1); queue.push(next); }
            }
            const score = (far.size < player.segments.length * 1.5 ? -1e6 + far.size * 100 : 0) - (risky ? 1e5 : 0) - (far.get(target?.x + ',' + target?.y) ?? 5000);
            if (!best || score > best[0]) best = [score, name];
        }
        if (best && best[1] !== player.direction) queueTurn(player, best[1]);
        stepGame(game);
        longest = Math.max(longest, player.segments.length);
        if (game.over && !game.won) { crashes++; game.hearts = 3; retry(game); }
    }
    return { won: game.won, seconds: Math.round(game.elapsed / 1000), crashes, longest };
}
// Gates open again and movers move on, so only walls count for planning. It circles nearby until the way is free.
const blocked = (game, cell) => obstacle(game, cell) === 'Hit the wall';
