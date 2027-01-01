import { turnTerrain } from './terrain.js';
import { turnBoss } from './bosses.js';
import { TURNED } from './directions.js';

// The board has the same number of cells on every screen. Upright screens play it
// turned on its side, so a cell is always as large as the space allows.
export const LONG = 28;
export const SHORT = 20;

export const isUpright = (width, height) => height > width;
export const boardSize = upright => upright ? { width: SHORT, height: LONG } : { width: LONG, height: SHORT };

// Largest whole-device-pixel cell that fits, so grid lines stay crisp.
export function fitCell(availableW, availableH, columns, rows, ratio = 1) {
    return Math.max(4, Math.floor(Math.min(availableW / columns, availableH / rows) * ratio) / ratio);
}

const swap = ({ x, y }) => ({ x: y, y: x });

// Mirrors a running game across its diagonal. Distances, turns and collisions are unchanged,
// so a phone can be rotated in the middle of a run.
export function turnBoard(game) {
    if (game.terrain) { game.terrain = turnTerrain(game.terrain); game.meadow = game.meadow.map(swap); game.startCells = game.startCells.map(swap); turnBoss(game); }
    [game.width, game.height] = [game.height, game.width];
    game.foods = game.foods.map(food => ({ ...food, ...swap(food), drift: food.drift && swap(food.drift) }));
    for (const player of [...game.players, ...(game.rivals || [])]) {
        if (!player.segments.length) continue;
        player.segments = player.segments.map(swap);
        player.tailFrom = player.tailFrom && swap(player.tailFrom);
        player.lastDirection = TURNED[player.lastDirection];
        player.direction = TURNED[player.direction];
        player.turns = player.turns.map(turn => TURNED[turn]);
    }
    return game;
}
