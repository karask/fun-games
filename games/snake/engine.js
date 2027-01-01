import { createTerrain, moveTerrain, obstacle, land, foodCells } from './terrain.js';

// Levels are short, so each bite counts for more.
const LEVEL_FOOD = { normal: { grow: 2, points: 1 }, golden: { grow: 3, points: 2 }, shrink: { grow: -5, points: 0 } };
// The simulation uses active play time only; rendering, pauses and countdowns live in game.js.
export const DIRECTIONS = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
export const HEARTS = 3;
export const FOOD_TYPES = {
    normal: { grow: 1, points: 10 },
    golden: { grow: 3, points: 50 },
    shrink: { grow: -2, points: -20 },
};
const sameCell = (a, b) => a.x === b.x && a.y === b.y;

export function createGame({ mode = 1, difficulty = 'classic', random = Math.random, width = 28, height = 20, level = null } = {}) {
    const players = Array.from({ length: mode }, (_, index) => {
        const x = index === 0 ? Math.floor(width / 4) : width - 1 - Math.floor(width / 4);
        return {
            id: index + 1,
            segments: Array.from({ length: 3 }, (_, i) => ({ x: x + (index === 0 ? -i : i), y: Math.floor(height / 2) })),
            direction: index === 0 ? 'right' : 'left', lastDirection: index === 0 ? 'right' : 'left', turns: [],
            growPending: 0, tailFrom: null, score: 0, dead: false, cause: '',
        };
    });
    const game = { players, foods: [], elapsed: 0, apples: 0, over: false, cleared: false, random, width, height, mode, difficulty, nextBonusAt: 6000, level, terrain: null };
    if (level) {
        Object.assign(game, { terrain: createTerrain(level), hearts: HEARTS, won: false });
        placeSnake(game);
        const [head, , tail] = players[0].segments, { x, y } = DIRECTIONS[players[0].direction];
        game.meadow = foodCells(game, Array.from({ length: 8 }, (_, i) => ({ x: tail.x + x * i, y: tail.y + y * i })).filter(cell => !obstacle(game, cell)).concat(head));
    }
    replenishApples(game);
    return game;
}

// Puts the snake at the level's start, three cells long. Upright boards mirror the start.
function placeSnake(game) {
    const { start, facing = 'right' } = game.level, upright = game.height > game.width;
    const direction = upright ? { right: 'down', down: 'right', left: 'up', up: 'left' }[facing] : facing;
    const { x: dx, y: dy } = DIRECTIONS[direction], [x, y] = upright ? [start[1], start[0]] : start;
    Object.assign(game.players[0], {
        segments: [0, 1, 2].map(i => ({ x: x - dx * i, y: y - dy * i })),
        direction, lastDirection: direction, turns: [], growPending: 0, tailFrom: null, dead: false, cause: '',
    });
}

// After a crash in a level: one heart less, a fresh snake, and the apples eaten so far still count.
export function retry(game) {
    if (!game.level || game.won || game.hearts <= 1) return false;
    game.hearts--;
    game.over = false;
    placeSnake(game);
    return true;
}

export function queueTurn(player, direction) {
    if (!Object.hasOwn(DIRECTIONS, direction) || player.dead || player.turns.length >= 2) return false;
    const previous = DIRECTIONS[player.turns.at(-1) || player.direction];
    const next = DIRECTIONS[direction];
    // Only perpendicular turns are useful; repeated keys cannot fill the buffer.
    if (previous.x * next.x + previous.y * next.y !== 0) return false;
    player.turns.push(direction);
    return true;
}

export function getStepMs(game) {
    if (game.level) {
        const pace = { relaxed: 1.25, fast: .78 }[game.difficulty] || 1;
        return Math.round((game.level.step - Math.min(20, game.apples * 1.5)) * pace);
    }
    if (game.difficulty === 'relaxed') return 170;
    if (game.difficulty === 'fast') return 90;
    return Math.max(86, 140 - Math.floor(game.apples / 5) * 6);
}

function spawnFood(game, type) {
    const occupied = new Set([...game.players.flatMap(p => p.segments), ...game.foods].map(p => `${p.x},${p.y}`));
    const empty = [];
    if (game.level) empty.push(...game.meadow.filter(cell => !occupied.has(`${cell.x},${cell.y}`)));
    else for (let y = 0; y < game.height; y++) {
        for (let x = 0; x < game.width; x++) {
            if (!occupied.has(`${x},${y}`)) empty.push({ x, y });
        }
    }
    if (empty.length === 0) return false;
    const position = empty[Math.floor(game.random() * empty.length)];
    game.foods.push({ ...position, type, expiresAt: type === 'normal' ? null : game.elapsed + 8000 });
    return true;
}

function replenishApples(game) {
    if (game.level) {
        if (game.apples < game.level.apples && !game.foods.some(f => f.type === 'normal')) spawnFood(game, 'normal');
        return;
    }
    let count = game.foods.filter(f => f.type === 'normal').length;
    while (count < game.mode) {
        if (!spawnFood(game, 'normal')) {
            // A bonus must never occupy the only available apple cell.
            const bonus = game.foods.findIndex(f => f.type !== 'normal');
            if (bonus >= 0) { game.foods.splice(bonus, 1); continue; }
            const occupied = new Set(game.players.flatMap(p => p.segments).map(p => `${p.x},${p.y}`));
            game.cleared = occupied.size === game.width * game.height;
            game.over = game.cleared;
            break;
        }
        count++;
    }
}

export function stepGame(game) {
    if (game.over) return [];
    game.elapsed += getStepMs(game);
    game.foods = game.foods.filter(f => f.expiresAt === null || f.expiresAt > game.elapsed);
    moveTerrain(game, getStepMs(game));
    const oldHeads = game.players.map(p => p.segments[0]);
    const meals = [];

    // Compute both new bodies (including growth) before judging either player's collision.
    for (const player of game.players) {
        player.lastDirection = player.direction;
        player.direction = player.turns.shift() || player.direction;
        const direction = DIRECTIONS[player.direction];
        const head = land(game, { x: player.segments[0].x + direction.x, y: player.segments[0].y + direction.y });
        const food = game.foods.find(f => sameCell(head, f));
        meals.push(food);
        player.growPending += food ? (game.level ? LEVEL_FOOD : FOOD_TYPES)[food.type].grow : 0;
        player.segments.unshift(head);
        player.tailFrom = null;
        if (player.growPending > 0) {
            player.growPending--;
        } else {
            const remove = Math.min(1 - player.growPending, player.segments.length - 3);
            // The renderer slides the tail out of the cell it has just left.
            player.tailFrom = player.segments.splice(player.segments.length - remove, remove)[0] ?? null;
            player.growPending = 0;
        }
    }

    const [p1, p2] = game.players;
    const headCollision = p2 && (sameCell(p1.segments[0], p2.segments[0]) ||
        (sameCell(p1.segments[0], oldHeads[1]) && sameCell(p2.segments[0], oldHeads[0])));
    for (const player of game.players) {
        const head = player.segments[0];
        if (headCollision) player.cause = 'Head-on collision';
        else if (obstacle(game, head)) player.cause = obstacle(game, head);
        else if (player.segments.slice(1).some(s => sameCell(head, s))) player.cause = 'Ran into your own snake';
        else if (game.players.some(other => other !== player && other.segments.some(s => sameCell(head, s)))) player.cause = 'Hit the other snake';
        player.dead = Boolean(player.cause);
    }
    if (game.players.some(p => p.dead)) {
        game.over = true;
        return game.players.filter(p => p.dead).map(p => ({ type: 'death', player: p.id, ...p.segments[0], cause: p.cause }));
    }

    const events = [];
    game.players.forEach((player, index) => {
        const food = meals[index];
        if (!food) return;
        const points = (game.level ? LEVEL_FOOD : FOOD_TYPES)[food.type].points;
        player.score = Math.max(0, player.score + points);
        if (food.type === 'normal') game.apples++;
        // In a level a star fruit counts as two apples.
        else if (food.type === 'golden' && game.level) game.apples = Math.min(game.level.apples, game.apples + 2);
        game.foods.splice(game.foods.indexOf(food), 1);
        events.push({ type: 'food', player: player.id, food: food.type, points, x: food.x, y: food.y });
    });
    if (game.level) {
        const { exit } = game.terrain, head = p1.segments[0];
        if (!exit.open && game.apples >= game.level.apples) {
            exit.open = true;
            game.foods = [];
            events.push({ type: 'exit-open', x: exit.x, y: exit.y });
        } else if (exit.open && sameCell(head, exit)) {
            game.over = game.won = true;
            return [...events, { type: 'clear', player: p1.id, x: exit.x, y: exit.y }];
        }
    }
    replenishApples(game);
    if (!game.over && !game.terrain?.exit.open && game.elapsed >= game.nextBonusAt && !game.foods.some(f => f.type !== 'normal')) {
        spawnFood(game, game.random() < .5 ? 'golden' : 'shrink');
        game.nextBonusAt = game.elapsed + 14000;
    }
    return events;
}
