import { createGame, queueTurn, stepGame, getStepMs, retry } from './engine.js';
import { turnBoard } from './layout.js';
import { think } from './brain.js';

function seeded(seed) { return () => (seed = seed * 16807 % 2147483647) / 2147483647; }

// Plays a level with the same thinking as the rival snakes. Crashes are counted, but never end the run.
export function autoplay(level, seed, { upright = false, limit = 900000, inspect = () => {} } = {}) {
    const game = createGame({ level, random: seeded(seed) });
    if (upright) turnBoard(game);
    let crashes = 0, longest = 3;
    const causes = [];
    while (!game.won && game.elapsed < limit) {
        const [player] = game.players, { exit } = game.terrain;
        const turn = think(game, player, exit.open ? exit : game.foods.find(food => food.type === 'normal'), getStepMs(game));
        if (turn && turn !== player.direction) queueTurn(player, turn);
        inspect(game, stepGame(game));
        longest = Math.max(longest, player.segments.length);
        if (game.over && !game.won) { crashes++; causes.push(player.cause); game.hearts = 3; retry(game); }
    }
    return { won: game.won, seconds: Math.round(game.elapsed / 1000), crashes, longest, causes };
}
