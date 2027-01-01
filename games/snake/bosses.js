// Five bosses. Each holds its ground as a solid block and shows every attack before it lands. Like all
// machinery here, a boss waits for a snake's body in its way: only running a head into it costs a heart.
import { DIRECTIONS, sameCell } from './directions.js';
import { snakes } from './terrain.js';

export const BOSS_NAMES = { toad: 'King Mosshop', octopus: 'Madame Inkwell', drake: 'Cinderjaw', mammoth: 'Old Tuskfrost', serpent: 'The Void Serpent' };
const ATTACK_CAUSE = { ink: 'Swam into the ink', fire: 'Burned by dragon fire', hole: 'Fell into a black hole' };

export function createBoss({ boss }) {
    if (!boss || boss.kind === 'serpent') return boss ? { kind: 'serpent', wait: 4000 } : null;
    const [x, y] = boss.at, [w, h] = boss.size;
    return { kind: boss.kind, x, y, w, h, axis: boss.axis, range: boss.range, phase: 'rest', wait: 2600, step: 0, way: 1, air: false, target: null };
}
const covers = (box, { x, y }) => x >= box.x && x < box.x + box.w && y >= box.y && y < box.y + box.h;
export const bossAt = (boss, cell) => Boolean(boss?.w && !boss.air && covers(boss, cell));
const cellsIn = ({ x, y, w, h }) => Array.from({ length: w * h }, (_, i) => ({ x: x + i % w, y: y + Math.floor(i / w) }));

export const raging = game => game.apples * 2 >= game.level.apples;
export const activeHazard = (game, cell) => game.hazards?.find(hazard => sameCell(hazard, cell) && game.elapsed >= hazard.from && game.elapsed < hazard.until);
export const hazardCause = hazard => ATTACK_CAUSE[hazard.kind];
// How soon a cell turns dangerous, from 0 (safe) to 1 (now). Used by computer-steered snakes.
export function looming(game, cell) {
    let threat = 0;
    for (const hazard of game.hazards || []) if (sameCell(hazard, cell) && hazard.until > game.elapsed) threat = Math.max(threat, 1 - Math.max(0, hazard.from - game.elapsed) / 2000);
    const { boss } = game;
    if (boss?.target && covers(boss.target, cell)) threat = 1;
    if (boss?.w && !boss.air && covers({ x: boss.x - 1, y: boss.y - 1, w: boss.w + 2, h: boss.h + 2 }, cell)) threat = Math.max(threat, .3);
    return threat;
}

const pick = (game, list) => list[Math.floor(game.random() * list.length)];
function attack(game, cells, kind, warning, lasts) {
    for (const cell of cells) {
        if (cell.x < 0 || cell.y < 0 || cell.x >= game.width || cell.y >= game.height || bossAt(game.boss, cell)) continue;
        if (game.terrain.walls.some(wall => sameCell(wall, cell)) || sameCell(game.terrain.exit, cell)) continue;
        game.hazards.push({ ...cell, kind, from: game.elapsed + warning, until: game.elapsed + warning + lasts });
    }
}
const free = (game, box, spare = []) => {
    const busy = [...snakes(game).flatMap(snake => snake.segments), ...spare];
    return cellsIn(box).every(cell => cell.x >= 0 && cell.y >= 0 && cell.x < game.width && cell.y < game.height &&
        !busy.some(other => sameCell(other, cell)) && !game.terrain.walls.some(wall => sameCell(wall, cell)));
};
// Slides one cell if nothing is in the way.
function slide(game, axis, way) {
    const { boss } = game, [low, high] = boss.range[axis], next = { ...boss, [axis]: boss[axis] + way };
    if (next[axis] < low || next[axis] > high) return 'end';
    if (!free(game, next)) return 'blocked';
    boss[axis] = next[axis];
    return 'moved';
}
const other = axis => axis === 'x' ? 'y' : 'x';
const middle = (boss, axis) => boss[axis] + Math.floor(boss[axis === 'x' ? 'w' : 'h'] / 2);

const MOVES = {
    // Leaps onto a marked spot near the player.
    toad(game, boss, rage, head) {
        if (boss.phase === 'rest') {
            const spots = Array.from({ length: 24 }, () => ({ x: Math.floor(game.random() * (game.width - 2)), y: Math.floor(game.random() * (game.height - 2)), w: 3, h: 3 }))
                .filter(spot => free(game, spot, [...game.foods, ...game.startCells]) && Math.abs(spot.x + 1 - head.x) + Math.abs(spot.y + 1 - head.y) > 5);
            spots.sort((a, b) => Math.hypot(a.x - head.x, a.y - head.y) - Math.hypot(b.x - head.x, b.y - head.y));
            boss.target = spots[0] || null;
            Object.assign(boss, { phase: spots.length ? 'aim' : 'rest', wait: spots.length ? (rage ? 950 : 1250) : 400 });
        } else if (boss.phase === 'aim') Object.assign(boss, { phase: 'leap', wait: 500, air: true });
        else if (free(game, boss.target)) Object.assign(boss, { x: boss.target.x, y: boss.target.y, target: null, air: false, phase: 'rest', wait: rage ? 1400 : 2300, landed: game.elapsed });
    },
    // Squirts ink where the player is heading, and a few blots elsewhere.
    octopus(game, boss, rage, head, direction) {
        const spots = [{ x: head.x + direction.x * 6, y: head.y + direction.y * 6 }];
        for (let i = 0; i < (rage ? 5 : 3); i++) spots.push({ x: Math.floor(game.random() * game.width), y: Math.floor(game.random() * game.height) });
        for (const { x, y } of spots) attack(game, [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }], 'ink', 1400, 4200);
        Object.assign(boss, { phase: 'squirt', wait: rage ? 2000 : 2700, squirted: game.elapsed });
    },
    // Follows the player along the wall, then breathes fire across the whole board.
    drake(game, boss, rage, head) {
        if (boss.phase !== 'rest') { Object.assign(boss, { phase: 'rest', wait: rage ? 1500 : 2400 }); return; }
        const beam = boss.axis === 'y' ? { x: 0, y: boss.y, w: boss.x, h: 3 } : { x: boss.x, y: 0, w: 3, h: boss.y };
        attack(game, cellsIn(beam), 'fire', 1400, 900);
        if (rage) { const at = Math.max(1, Math.min((boss.axis === 'y' ? boss.x : boss.y) - 3, head[other(boss.axis)] - 1)); attack(game, cellsIn(boss.axis === 'y' ? { x: at, y: 0, w: 2, h: game.height } : { x: 0, y: at, w: game.width, h: 2 }), 'fire', 1900, 700); }
        Object.assign(boss, { phase: 'breathe', wait: 2400, breathedAt: game.elapsed + 1400 });
    },
    // Lines up with the player, stamps, and charges to the other side.
    mammoth(game, boss, rage) {
        if (boss.phase === 'rest') Object.assign(boss, { phase: 'aim', wait: rage ? 950 : 1250 });
        else if (boss.phase === 'aim') Object.assign(boss, { phase: 'charge', wait: Infinity, step: 0 });
    },
};

export function stepBoss(game, ms) {
    const { boss } = game;
    game.hazards = game.hazards.filter(hazard => hazard.until > game.elapsed);
    if (!boss || game.terrain.exit.open) return;
    const rage = raging(game), [player] = game.players, head = player.segments[0];
    boss.wait -= ms;
    if (boss.kind === 'serpent') {
        if (!rage || boss.wait > 0) return;
        boss.wait = 3200;
        for (let i = 0; i < 2; i++) { const x = Math.floor(game.random() * (game.width - 1)), y = Math.floor(game.random() * (game.height - 1)); attack(game, [{ x, y }, { x: x + 1, y }, { x, y: y + 1 }, { x: x + 1, y: y + 1 }], 'hole', 1500, 5000); }
        return;
    }
    const cross = boss.kind === 'mammoth' ? other(boss.axis) : boss.axis;
    if (boss.phase === 'rest' && ['drake', 'mammoth'].includes(boss.kind)) {
        for (boss.step -= ms; boss.step <= 0; boss.step += rage ? 260 : 360) { const gap = head[cross] - middle(boss, cross); if (gap) slide(game, cross, Math.sign(gap)); }
    }
    if (boss.phase === 'charge') {
        for (boss.step -= ms; boss.step <= 0; boss.step += rage ? 55 : 70) if (slide(game, boss.axis, boss.way) === 'end') { Object.assign(boss, { way: -boss.way, phase: 'rest', wait: rage ? 1300 : 2100, step: 300 }); break; }
    }
    if (boss.wait <= 0) MOVES[boss.kind](game, boss, rage, head, DIRECTIONS[player.direction]);
}

// The lane a charging mammoth is about to cross.
export function chargeLane({ kind, phase, axis, x, y, w, h, range }) {
    if (kind !== 'mammoth' || phase !== 'aim') return null;
    const [low, high] = range[axis];
    return axis === 'x' ? { x: low, y, w: high - low + w, h } : { x, y: low, w, h: high - low + h };
}

const swapBox = box => box && { ...box, x: box.y, y: box.x, w: box.h, h: box.w };
export function turnBoss(game) {
    game.hazards = game.hazards.map(hazard => ({ ...hazard, x: hazard.y, y: hazard.x }));
    if (!game.boss?.w) return;
    const { boss } = game;
    Object.assign(boss, swapBox(boss), { target: swapBox(boss.target), axis: boss.axis && other(boss.axis), range: boss.range && { x: boss.range.y, y: boss.range.x } });
}
// After a crash the board is cleared of attacks, so a fresh snake never starts under one.
export function calmBoss(game) {
    game.hazards = [];
    const { boss } = game;
    if (!boss) return;
    if (boss.air) Object.assign(boss, { air: false, target: null });
    if (!['charge'].includes(boss.phase)) Object.assign(boss, { phase: 'rest', target: null });
    if (boss.phase === 'rest') boss.wait = 2400;
}
