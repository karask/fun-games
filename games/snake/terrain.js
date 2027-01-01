import { bossAt, activeHazard, hazardCause } from './bosses.js';

// Everything on a level's board besides the snakes and the food. Movers and gates never hurt a snake
// from the side: movers wait for a body in their way, and a gate stays open while one is passing.
// Every snake on the board: the players and the computer's.
export const snakes = game => game.rivals?.length ? [...game.players, ...game.rivals.filter(rival => !rival.dead)] : game.players;
export const GATE_HALF = 2600, GATE_WARNING = 800;
const adjacent = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
const same = (a, b) => a.x === b.x && a.y === b.y;

function cellsOf(rects) {
    return rects.flatMap(([x, y, w, h, group]) => Array.from({ length: w * h }, (_, i) => ({ x: x + i % w, y: y + Math.floor(i / w), group })));
}

export function createTerrain(level) {
    const gates = cellsOf(level.gates || []);
    return {
        wrap: Boolean(level.wrap),
        walls: cellsOf(level.walls || []).filter(wall => !gates.some(gate => same(gate, wall))).map(({ x, y }) => ({ x, y })),
        gates,
        portals: (level.portals || []).map(([a, b]) => [{ x: a[0], y: a[1] }, { x: b[0], y: b[1] }]),
        // A mover is w x h cells and slides `reach` cells along its axis and back.
        movers: (level.movers || []).map(({ at: [x, y], size: [w, h], axis, reach, start = 0, ms = 260 }) => ({
            home: { x, y }, x: x + (axis === 'x' ? start : 0), y: y + (axis === 'y' ? start : 0), w, h, axis, reach, ms, way: 1, wait: ms, moved: 0, last: null,
        })),
        exit: { x: level.exit[0], y: level.exit[1], open: false },
    };
}

const covers = (mover, { x, y }) => x >= mover.x && x < mover.x + mover.w && y >= mover.y && y < mover.y + mover.h;
export const trackOf = ({ home, w, h, axis, reach }) => ({ x: home.x, y: home.y, w: w + (axis === 'x' ? reach : 0), h: h + (axis === 'y' ? reach : 0) });

export function gateState(elapsed, group) {
    const at = (elapsed + group * GATE_HALF) % (GATE_HALF * 2);
    return { closed: at >= GATE_HALF, soon: at < GATE_HALF && at >= GATE_HALF - GATE_WARNING };
}

export function moveTerrain(game, ms) {
    for (const mover of game.terrain?.movers || []) {
        mover.moved += ms;
        mover.wait -= ms;
        if (mover.wait > 0) continue;
        mover.wait += mover.ms;
        const at = mover[mover.axis] - mover.home[mover.axis];
        if (at + mover.way < 0 || at + mover.way > mover.reach) mover.way *= -1;
        const next = { ...mover, [mover.axis]: mover[mover.axis] + mover.way };
        const blocked = snakes(game).some(snake => snake.segments.some(cell => covers(next, cell)));
        mover.last = { x: mover.x, y: mover.y };
        mover.moved = 0;
        if (!blocked) { mover.x = next.x; mover.y = next.y; }
    }
}

export const outside = ({ width, height, terrain }, { x, y }) => !terrain?.wrap && (x < 0 || y < 0 || x >= width || y >= height);

// Why a head can't enter this cell, or '' when it can. Snakes are judged elsewhere.
export function obstacle(game, { x, y }) {
    const { terrain, width, height } = game;
    if (x < 0 || y < 0 || x >= width || y >= height) return 'Hit the wall';
    if (!terrain) return '';
    if (terrain.walls.some(wall => wall.x === x && wall.y === y)) return 'Hit the wall';
    if (terrain.movers.some(mover => covers(mover, { x, y }))) return 'Hit a moving block';
    if (bossAt(game.boss, { x, y })) return 'Ran into the boss';
    const hazard = activeHazard(game, { x, y });
    if (hazard) return hazardCause(hazard);
    const gate = terrain.gates.find(cell => cell.x === x && cell.y === y);
    return gate && gateState(game.elapsed, gate.group).closed ? 'Ran into a closed gate' : '';
}

// Where a head stepping onto this cell really ends up: across the edge, or out of the other portal.
export function land(game, cell) {
    const { terrain, width, height } = game;
    if (!terrain) return cell;
    if (terrain.wrap) cell = { x: (cell.x + width) % width, y: (cell.y + height) % height };
    for (const [a, b] of terrain.portals) {
        if (same(cell, a)) return { ...b };
        if (same(cell, b)) return { ...a };
    }
    return cell;
}

// How a snake got from one of its cells to the next when they don't touch:
// it left towards `leave` and came in from `enter`.
export function jump(game, from, to) {
    if (!game?.terrain || adjacent(from, to)) return null;
    for (const [a, b] of game.terrain.portals) {
        if (same(to, b) && adjacent(from, a)) return { leave: a, enter: b };
        if (same(to, a) && adjacent(from, b)) return { leave: b, enter: a };
    }
    const dx = to.x === from.x ? 0 : Math.sign(from.x - to.x), dy = to.y === from.y ? 0 : Math.sign(from.y - to.y);
    return { leave: { x: from.x + dx, y: from.y + dy }, enter: { x: to.x - dx, y: to.y - dy }, edge: true };
}

// Cells where food may appear: reachable, off the machinery, not in a dead end, not under the start.
export function foodCells(game, start) {
    const { terrain, width, height, level } = game, key = ({ x, y }) => y * width + x;
    const solid = new Set(terrain.walls.map(key));
    const around = ({ x, y }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => land(game, { x: x + dx, y: y + dy }))
        .filter(cell => cell.x >= 0 && cell.y >= 0 && cell.x < width && cell.y < height && !solid.has(key(cell)));
    const seen = new Map([[key(start[0]), start[0]]]);
    for (const cell of seen.values()) for (const next of around(cell)) if (!seen.has(key(next))) seen.set(key(next), next);
    const busy = new Set([...start, terrain.exit, ...terrain.gates, ...cellsOf(level.keepClear || [])].map(key));
    for (const portal of terrain.portals.flat()) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) busy.add(key({ x: portal.x + dx, y: portal.y + dy }));
    for (const mover of terrain.movers) { const { x, y, w, h } = trackOf(mover); for (let i = 0; i < w * h; i++) busy.add(key({ x: x + i % w, y: y + Math.floor(i / w) })); }
    return [...seen.values()].filter(cell => !busy.has(key(cell)) && around(cell).length > 2);
}

const swap = point => ({ ...point, x: point.y, y: point.x });
export function turnTerrain(terrain) {
    return {
        ...terrain, walls: terrain.walls.map(swap), gates: terrain.gates.map(swap), portals: terrain.portals.map(pair => pair.map(swap)), exit: swap(terrain.exit),
        movers: terrain.movers.map(mover => ({ ...swap(mover), home: swap(mover.home), last: mover.last && swap(mover.last), w: mover.h, h: mover.w, axis: mover.axis === 'x' ? 'y' : 'x' })),
    };
}
