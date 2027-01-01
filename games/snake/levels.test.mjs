import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, stepGame, retry, DIRECTIONS } from './engine.js';
import { LEVELS, WORLDS } from './levels.js';
import { land, obstacle, gateState, trackOf, jump, GATE_HALF } from './terrain.js';
import { autoplay } from './autoplay.mjs';
import { createProgress } from './progress.js';
import { snakeLines } from './snake-path.js';

test('there are twenty levels, four to a world, with ids and names of their own', () => {
    assert.equal(LEVELS.length, 20);
    for (const world of WORLDS) assert.equal(LEVELS.filter(level => level.world === world.id).length, 4);
    assert.equal(new Set(LEVELS.map(level => level.id)).size, 20);
    assert.equal(new Set(LEVELS.map(level => level.name)).size, 20);
});

for (const level of LEVELS) test(`${level.name} is laid out fairly`, () => {
    const game = createGame({ level }), { terrain, players: [player], meadow } = game;
    const inside = ({ x, y }) => x >= 0 && y >= 0 && x < 28 && y < 20;
    const walls = new Set(terrain.walls.map(({ x, y }) => x + ',' + y)), free = ({ x, y }) => inside({ x, y }) && !walls.has(x + ',' + y);
    assert.ok([...terrain.walls, ...terrain.gates].every(inside));
    assert.ok([terrain.exit, ...terrain.portals.flat(), ...player.segments].every(free));
    // Five clear cells ahead of the start, for the time it takes to look around.
    const d = DIRECTIONS[player.direction], [head] = player.segments;
    const runway = Array.from({ length: 5 }, (_, i) => ({ x: head.x + d.x * (i + 1), y: head.y + d.y * (i + 1) }));
    for (const cell of runway) assert.ok(free(cell) && !terrain.gates.some(gate => gate.x === cell.x && gate.y === cell.y), `blocked at ${cell.x},${cell.y}`);
    // Coming out of a portal always leaves at least two cells to react, whichever way you went in.
    for (const pair of terrain.portals) for (const [from, to] of [pair, [...pair].reverse()]) for (const { x, y } of Object.values(DIRECTIONS)) {
        if (!free({ x: from.x - x, y: from.y - y })) continue;
        for (const i of [1, 2]) assert.ok(!obstacle({ ...game, elapsed: 0 }, land({ ...game, terrain: { ...terrain, portals: [] } }, { x: to.x + x * i, y: to.y + y * i })), `portal to ${to.x},${to.y}`);
    }
    for (const mover of terrain.movers) {
        const { x, y, w, h } = trackOf(mover);
        for (let i = 0; i < w * h; i++) {
            const cell = { x: x + i % w, y: y + Math.floor(i / w) };
            assert.ok(free(cell), `track at ${cell.x},${cell.y}`);
            assert.ok(![terrain.exit, ...player.segments, ...runway, ...terrain.portals.flat()].some(other => other.x === cell.x && other.y === cell.y));
        }
    }
    assert.ok(meadow.length > 120, `only ${meadow.length} cells for food`);
});

test('levels are won by an automatic player, sideways and upright', () => {
    for (const level of LEVELS) for (const upright of [false, true]) {
        const result = autoplay(level, 7 + level.index, { upright });
        assert.ok(result.won, `${level.name}: ${JSON.stringify(result)}`);
    }
});

const plain = { id: 'x', apples: 2, step: 100, start: [5, 5], exit: [20, 15] };
const play = (more, place = {}) => {
    const game = createGame({ level: { ...plain, ...more } });
    Object.assign(game.players[0], place); game.foods = [];
    return game;
};
const head = game => game.players[0].segments[0];

test('a portal carries the head to its twin and keeps its direction; joined edges wrap', () => {
    const game = play({ portals: [[[6, 5], [20, 9]]] });
    stepGame(game); assert.deepEqual(head(game), { x: 20, y: 9 });
    stepGame(game); assert.deepEqual(head(game), { x: 21, y: 9 });
    const edge = play({ start: [27, 5], wrap: true });
    stepGame(edge); assert.deepEqual(head(edge), { x: 0, y: 5 });
    const { leave, enter } = jump(edge, { x: 27, y: 5 }, { x: 0, y: 5 });
    assert.deepEqual([leave, enter], [{ x: 28, y: 5 }, { x: -1, y: 5 }]);
});

test('a snake in a portal or across an edge is drawn with its full length and no stray lines', () => {
    for (const more of [{ portals: [[[6, 5], [20, 9]]] }, { start: [27, 5], wrap: true }]) {
        const game = play(more);
        for (let i = 0; i < 5; i++) {
            stepGame(game);
            for (const progress of [0, .5, 1]) {
                const { lines, total } = snakeLines(game.players[0], progress, (a, b) => jump(game, a, b));
                assert.ok(Math.abs(total - 40) < .01, `step ${i} at ${progress}: ${total}`);
                for (const { line } of lines) for (let k = 1; k < line.length; k++) assert.ok(Math.hypot(line[k].x - line[k - 1].x, line[k].y - line[k - 1].y) < 20.01);
            }
        }
    }
});

test('a closed gate stops a head, warns first, and never cuts a body', () => {
    assert.deepEqual([gateState(0, 0).closed, gateState(0, 1).closed], [false, true]);
    assert.equal(gateState(GATE_HALF - 100, 0).soon, true);
    const shut = play({ gates: [[6, 5, 1, 1, 1]] });
    stepGame(shut); assert.equal(shut.players[0].cause, 'Ran into a closed gate');
    const through = play({ gates: [[6, 5, 1, 1, 0]] });
    stepGame(through); stepGame(through); through.elapsed = GATE_HALF;
    stepGame(through); assert.equal(through.players[0].dead, false);
});

test('a mover waits for a body in its way, and stops a head', () => {
    const waiting = play({ movers: [{ at: [4, 4], size: [1, 1], axis: 'y', reach: 3, ms: 50 }] });
    stepGame(waiting); assert.equal(waiting.terrain.movers[0].y, 4); assert.equal(waiting.players[0].dead, false);
    const ahead = play({ movers: [{ at: [6, 5], size: [1, 1], axis: 'y', reach: 1, ms: 9999 }] });
    stepGame(ahead); assert.equal(ahead.players[0].cause, 'Hit a moving block');
});

test('the burrow opens after the last apple and wins the level; a crash costs a heart but no apples', () => {
    const game = play({ exit: [8, 5] });
    game.apples = 1; game.foods = [{ x: 6, y: 5, type: 'normal', expiresAt: null }];
    assert.ok(stepGame(game).some(event => event.type === 'exit-open'));
    assert.deepEqual(game.foods, []);
    stepGame(game); assert.ok(stepGame(game).some(event => event.type === 'clear'));
    assert.equal(game.won, true); assert.equal(retry(game), false);

    const star = play({ apples: 5 });
    star.foods = [{ x: 6, y: 5, type: 'golden', expiresAt: 9999 }];
    stepGame(star); assert.equal(star.apples, 2);

    const crash = play({ start: [25, 5] });
    crash.apples = 1; stepGame(crash); stepGame(crash); stepGame(crash);
    assert.equal(crash.over, true); assert.equal(retry(crash), true);
    assert.deepEqual([crash.hearts, crash.apples, crash.over, head(crash).x], [2, 1, false, 25]);
    crash.hearts = 1; assert.equal(retry(crash), false);
});

test('progress opens the next level, keeps the best result and survives damaged data', () => {
    const memory = text => ({ text, getItem() { return this.text; }, setItem(_, value) { this.text = value; } });
    const store = memory(null), progress = createProgress(store, LEVELS);
    assert.deepEqual([progress.isOpen(0), progress.isOpen(1), progress.next], [true, false, 0]);
    progress.finish('first-bite', 2, 50000); progress.finish('first-bite', 1, 40000);
    const again = createProgress(store, LEVELS);
    assert.deepEqual(again.result('first-bite'), { hearts: 2, ms: 40000 });
    assert.deepEqual([again.isOpen(1), again.isOpen(2), again.next, again.finished], [true, false, 1, 1]);
    for (const bad of ['{', '[]', '{"first-bite":{"hearts":99,"ms":1}}', '{"first-bite":null}']) assert.equal(createProgress(memory(bad), LEVELS).finished, 0);
});
