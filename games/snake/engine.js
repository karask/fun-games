import { DIRECTIONS, sameCell, layOut } from './directions.js';
import { createTerrain, moveTerrain, obstacle, outside, land, foodCells, snakes } from './terrain.js';
import { createBoss, stepBoss, calmBoss, bossAt } from './bosses.js';
import { think } from './brain.js';
import { createRivals, steerRivals, sendAway } from './rivals.js';

// Levels are short, so each bite counts for more.
const LEVEL_FOOD = { normal: { grow: 2, points: 1 }, golden: { grow: 3, points: 2 }, shrink: { grow: -5, points: 0 } };
// The simulation uses active play time only; rendering, pauses and countdowns live in game.js.
export { DIRECTIONS };
export const HEARTS = 3;
export const FOOD_TYPES = {
    normal: { grow: 1, points: 10 },
    golden: { grow: 3, points: 50 },
    shrink: { grow: -2, points: -20 },
};
// Powers appear among the bonus food in solo games, and last this long once eaten.
export const POWERS = { slow: 7000, ghost: 7000, magnet: 10000 };
const SLOWDOWN = 1.55, PULL = 6;
// Eating again within this many steps keeps a combo alive. In endless games a combo multiplies the points.
export const COMBO_STEPS = 28;
export const comboTimes = count => count >= 15 ? 5 : count >= 10 ? 4 : count >= 6 ? 3 : count >= 3 ? 2 : 1;
export const comboLeft = (game, player) => Math.max(0, 1 - (game.steps - player.comboAt) / COMBO_STEPS);
const meal = (game, type) => POWERS[type] ? { grow: 0, points: game.level ? 0 : 10 } : (game.level ? LEVEL_FOOD : FOOD_TYPES)[type];
export const hasPower = (game, player, power) => (player.powers?.[power] || 0) > game.elapsed;

export function createGame({ mode = 1, difficulty = 'classic', random = Math.random, width = 28, height = 20, level = null, rival = null, race = 0 } = {}) {
    const players = Array.from({ length: mode }, (_, index) => {
        const x = index === 0 ? Math.floor(width / 4) : width - 1 - Math.floor(width / 4);
        // Against the computer the snakes start in lanes of their own.
        const row = Math.floor(height / 2) + (rival ? (index === 0 ? -4 : 4) : 0);
        return {
            id: index + 1,
            segments: Array.from({ length: 3 }, (_, i) => ({ x: x + (index === 0 ? -i : i), y: row })),
            direction: index === 0 ? 'right' : 'left', lastDirection: index === 0 ? 'right' : 'left', turns: [],
            growPending: 0, tailFrom: null, score: 0, bites: 0, combo: 0, bestCombo: 0, comboAt: 0, powers: {}, dead: false, cause: '',
        };
    });
    const game = { players, foods: [], steps: 0, rival, race, elapsed: 0, apples: 0, over: false, cleared: false, random, width, height, mode, difficulty, nextBonusAt: 6000, level, terrain: null };
    if (level) {
        Object.assign(game, { terrain: createTerrain(level), hearts: HEARTS, won: false, boss: createBoss(level), hazards: [], rivals: createRivals(level) });
        placeSnake(game);
        const [head, , tail] = players[0].segments, { x, y } = DIRECTIONS[players[0].direction];
        game.startCells = Array.from({ length: 8 }, (_, i) => ({ x: tail.x + x * i, y: tail.y + y * i })).filter(cell => !obstacle(game, cell)).concat(head);
        game.meadow = foodCells(game, game.startCells);
    }
    replenishApples(game);
    return game;
}

// Puts the snake at the level's start, three cells long.
function placeSnake(game) {
    Object.assign(game.players[0], layOut(game, game.level.start, game.level.facing || 'right', 3), { powers: {}, combo: 0 });
}

// After a crash in a level: one heart less, a fresh snake, and the apples eaten so far still count.
export function retry(game) {
    if (!game.level || game.won || game.hearts <= 1) return false;
    game.hearts--;
    game.over = false;
    for (const rival of game.rivals) sendAway(game, rival, rival.boss ? 1200 : 2500);
    calmBoss(game);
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
    return Math.round(paceMs(game) * (hasPower(game, game.players[0], 'slow') ? SLOWDOWN : 1));
}
function paceMs(game) {
    if (game.level) {
        const pace = { relaxed: 1.25, fast: .78 }[game.difficulty] || 1;
        return Math.round((game.level.step - Math.min(20, game.apples * 1.5)) * pace);
    }
    if (game.difficulty === 'relaxed') return 170;
    if (game.difficulty === 'fast') return 90;
    return Math.max(86, 140 - Math.floor(game.apples / 5) * 6);
}

function spawnFood(game, type) {
    const occupied = new Set([...snakes(game).flatMap(p => p.segments), ...game.foods].map(p => `${p.x},${p.y}`));
    const empty = [];
    if (game.level) empty.push(...game.meadow.filter(cell => !occupied.has(`${cell.x},${cell.y}`) && !bossAt(game.boss, cell) && !bossAt(game.boss?.target, cell)));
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

// Gives a snake what it has just eaten and reports it.
function eat(game, snake, food, events) {
    const isPlayer = game.players.includes(snake);
    let { points } = meal(game, food.type);
    game.foods.splice(game.foods.indexOf(food), 1);
    if (isPlayer) {
        if (food.type === 'shrink') { if (game.race) points = 0; }
        else {
            snake.combo = comboLeft(game, snake) > 0 ? snake.combo + 1 : 1;
            snake.comboAt = game.steps;
            snake.bestCombo = Math.max(snake.bestCombo, snake.combo);
            if (game.mode === 1 && !game.level) points *= comboTimes(snake.combo);
            if (game.race) points = food.type === 'golden' ? 2 : 1;
            if (!POWERS[food.type]) snake.bites += food.type === 'golden' ? 2 : 1;
        }
        snake.score = Math.max(0, snake.score + points);
        if (POWERS[food.type]) snake.powers[food.type] = game.elapsed + POWERS[food.type];
        else if (food.type === 'normal') game.apples++;
        // In a level a star fruit counts as two apples.
        else if (food.type === 'golden' && game.level) game.apples = Math.min(game.level.apples, game.apples + 2);
    }
    events.push({ type: 'food', player: snake.id, food: food.type, points: isPlayer ? points : 0, combo: isPlayer && food.type !== 'shrink' && game.mode === 1 ? snake.combo : 0, x: food.x, y: food.y, berry: Boolean(game.boss) && food.type === 'normal' });
    if (isPlayer && game.boss && food.type === 'normal') events.push({ type: 'bolt', x: food.x, y: food.y });
}

// A magnet draws food one cell closer each step, and hands over what is right beside the head.
function pullFood(game, player, events) {
    const head = player.segments[0], taken = cell => snakes(game).some(snake => snake.segments.some(s => sameCell(s, cell))) || game.foods.some(f => sameCell(f, cell));
    for (const food of [...game.foods]) {
        const dx = head.x - food.x, dy = head.y - food.y, distance = Math.abs(dx) + Math.abs(dy);
        food.drift = null;
        if (food.type === 'shrink' || distance > PULL) continue;
        if (distance === 1) { player.growPending += Math.max(0, meal(game, food.type).grow); eat(game, player, food, events); continue; }
        const ways = [{ x: food.x + Math.sign(dx), y: food.y }, { x: food.x, y: food.y + Math.sign(dy) }];
        if (Math.abs(dy) > Math.abs(dx)) ways.reverse();
        const next = ways.find(cell => !sameCell(cell, food) && !obstacle(game, cell) && !taken(cell));
        if (next) { food.drift = { x: food.x, y: food.y }; Object.assign(food, next); }
    }
}

export function stepGame(game) {
    if (game.over) return [];
    const stepMs = getStepMs(game), [player1] = game.players, events = [];
    // A ghost can't turn solid inside something: the power waits until its head is clear.
    const inside = hasPower(game, player1, 'ghost') && player1.powers.ghost <= game.elapsed + stepMs * 2 &&
        (obstacle(game, player1.segments[0]) || snakes(game).some(snake => snake.segments.some((cell, i) => (snake !== player1 || i) && sameCell(cell, player1.segments[0]))));
    if (inside) player1.powers.ghost += stepMs;
    game.elapsed += stepMs;
    game.steps++;
    for (const player of game.players) if (comboLeft(game, player) === 0) player.combo = 0;
    if (game.rival) steerComputer(game, stepMs);
    game.foods = game.foods.filter(f => f.expiresAt === null || f.expiresAt > game.elapsed);
    for (const food of game.foods) food.drift = null;
    moveTerrain(game, stepMs);
    if (game.level) { stepBoss(game, stepMs); steerRivals(game, stepMs); }
    const everyone = snakes(game).filter(snake => snake.bornAt !== game.elapsed);
    const oldHeads = new Map(everyone.map(snake => [snake, snake.segments[0]]));
    const meals = new Map();

    // Compute every new body (including growth) before judging any collision.
    for (const snake of everyone) {
        snake.lastDirection = snake.direction;
        snake.direction = snake.turns.shift() || snake.direction;
        const direction = DIRECTIONS[snake.direction];
        const head = land(game, { x: snake.segments[0].x + direction.x, y: snake.segments[0].y + direction.y });
        const food = snake.boss ? null : game.foods.find(f => sameCell(head, f));
        if (food) meals.set(snake, food);
        snake.growPending += food ? meal(game, food.type).grow : 0;
        snake.segments.unshift(head);
        snake.tailFrom = null;
        if (snake.growPending > 0) {
            snake.growPending--;
        } else {
            const remove = Math.min(1 - snake.growPending, snake.segments.length - 3);
            // The renderer slides the tail out of the cell it has just left.
            snake.tailFrom = snake.segments.splice(snake.segments.length - remove, remove)[0] ?? null;
            snake.growPending = 0;
        }
    }

    const ghost = player1.powers.ghost > game.elapsed;
    for (const snake of everyone) {
        const head = snake.segments[0], others = everyone.filter(other => other !== snake);
        if (snake === player1 && ghost) { snake.cause = outside(game, head) ? 'Hit the wall' : ''; snake.dead = Boolean(snake.cause); continue; }
        const solid = others.filter(other => !(ghost && other === player1));
        if (solid.some(other => sameCell(head, other.segments[0]) || (sameCell(head, oldHeads.get(other)) && sameCell(other.segments[0], oldHeads.get(snake))))) snake.cause = 'Head-on collision';
        else if (obstacle(game, head)) snake.cause = obstacle(game, head);
        else if (snake.segments.slice(1).some(s => sameCell(head, s))) snake.cause = 'Ran into your own snake';
        else if (solid.some(other => other.segments.some(s => sameCell(head, s)))) snake.cause = 'Hit the other snake';
        snake.dead = Boolean(snake.cause);
    }
    if (game.players.some(p => p.dead)) {
        game.over = true;
        return game.players.filter(p => p.dead).map(p => ({ type: 'death', player: p.id, ...p.segments[0], cause: p.cause }));
    }

    for (const [snake, food] of meals) if (game.foods.includes(food)) eat(game, snake, food, events);
    for (const rival of game.rivals || []) if (rival.dead && rival.segments.length) {
        const cells = rival.segments;
        events.push({ type: 'rival-down', player: rival.id, boss: rival.boss, cells, ...cells[0] });
        rival.cause = '';
        sendAway(game, rival, rival.boss ? 2500 : undefined);
        // A beaten rival leaves star fruit where its body lay.
        if (!rival.boss && !game.terrain.exit.open) for (const cell of [cells[1], cells[4]]) if (cell && !obstacle(game, cell) && !game.foods.some(f => sameCell(f, cell))) game.foods.push({ ...cell, type: 'golden', expiresAt: game.elapsed + 8000 });
    }
    // A race against the computer also ends when a snake has eaten enough. A tie at the line plays on.
    if (game.race) {
        const [one, two] = game.players;
        if (Math.max(one.bites, two.bites) >= game.race && one.bites !== two.bites) {
            game.over = true;
            game.winner = one.bites > two.bites ? 1 : 2;
            return [...events, { type: 'finish', player: game.winner, ...game.players[game.winner - 1].segments[0] }];
        }
    }
    if (hasPower(game, player1, 'magnet')) pullFood(game, player1, events);
    if (game.level) {
        const { exit } = game.terrain, head = player1.segments[0];
        if (!exit.open && game.apples >= game.level.apples) {
            exit.open = true;
            game.foods = [];
            if (game.boss) {
                events.push({ type: 'boss-down', kind: game.boss.kind, x: game.boss.x, y: game.boss.y, w: game.boss.w, h: game.boss.h, cells: game.rivals.find(rival => rival.boss)?.segments });
                game.boss = null; game.hazards = [];
            }
            for (const rival of game.rivals) if (rival.boss) sendAway(game, rival, Infinity);
            events.push({ type: 'exit-open', x: exit.x, y: exit.y });
        } else if (exit.open && sameCell(head, exit)) {
            game.over = game.won = true;
            return [...events, { type: 'clear', player: player1.id, x: exit.x, y: exit.y }];
        }
    }
    replenishApples(game);
    if (!game.over && !game.terrain?.exit.open && game.elapsed >= game.nextBonusAt && !game.foods.some(f => f.type !== 'normal')) {
        spawnFood(game, pickBonus(game));
        game.nextBonusAt = game.elapsed + (game.level ? 11000 : 14000);
    }
    return events;
}

// Player two, when the computer plays it. Careless opponents sometimes look away for a step; fierce ones cut in front.
function steerComputer(game, stepMs) {
    const [player, self] = game.players, { careless, fierce } = game.rival;
    if (self.turns.length || game.random() < careless) return;
    const head = self.segments[0], gap = (from, { x, y }) => Math.abs(from.x - x) + Math.abs(from.y - y), mine = player.segments[0], ahead = DIRECTIONS[player.direction];
    const foods = game.foods.filter(food => food.type !== 'shrink').sort((a, b) => gap(head, a) - gap(head, b));
    // Food it can reach first comes before food the player is closer to.
    let target = foods.find(food => gap(head, food) <= gap(mine, food)) || foods[0];
    if (fierce && gap(head, mine) < 9 && game.random() < fierce) target = { x: Math.max(0, Math.min(game.width - 1, mine.x + ahead.x * 3)), y: Math.max(0, Math.min(game.height - 1, mine.y + ahead.y * 3)) };
    const turn = think(game, self, target, stepMs);
    if (turn && turn !== self.direction) queueTurn(self, turn);
}

// Two-player matches keep to the classic pair. Boss fights offer no star fruit, which would skip half the fight.
function pickBonus(game) {
    const roll = game.random();
    if (game.mode === 2) return roll < .5 ? 'golden' : 'shrink';
    if (!game.boss && roll < .3) return 'golden';
    if (roll < .45) return 'shrink';
    return Object.keys(POWERS)[Math.min(2, Math.floor((roll - .45) / .55 * 3))];
}
