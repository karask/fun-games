import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, stepGame, retry, hasPower, getStepMs } from './engine.js';
import { LEVELS } from './levels.js';
import { turnBoard } from './layout.js';
import { chargeLane, raging } from './bosses.js';

const plain = { id: 'x', apples: 4, step: 100, start: [5, 5], exit: [20, 15] };
const play = more => { const game = createGame({ level: { ...plain, ...more } }); game.foods = []; game.nextBonusAt = Infinity; return game; };
const head = game => game.players[0].segments[0];
const apple = (x, y, type = 'normal') => ({ x, y, type, expiresAt: null });
const wall = (x, y) => ({ walls: [[x, y, 1, 1]] });

test('slow time stretches every step, then ends', () => {
    const game = play(), before = getStepMs(game);
    game.foods = [apple(6, 5, 'slow')]; stepGame(game);
    assert.ok(getStepMs(game) > before * 1.4);
    game.elapsed += 7000; assert.equal(getStepMs(game), before);
});

test('a ghost passes through walls and itself, never through the edge, and never turns solid inside something', () => {
    const game = play(wall(6, 5)); game.players[0].powers.ghost = 150;
    stepGame(game); assert.equal(game.over, false); assert.ok(hasPower(game, game.players[0], 'ghost'));
    stepGame(game); stepGame(game); stepGame(game);
    assert.equal(game.over, false); assert.equal(hasPower(game, game.players[0], 'ghost'), false);
    const edge = play({ start: [27, 5] }); edge.players[0].powers.ghost = 9999;
    stepGame(edge); assert.equal(edge.players[0].cause, 'Hit the wall');
});

test('a magnet draws food in and eats it from the next cell', () => {
    const game = play(); game.players[0].powers.magnet = 9999; game.foods = [apple(9, 7)];
    for (let i = 0; i < 4; i++) stepGame(game);
    assert.equal(game.apples, 1);
});

// A rival heading right along row 5, towards the player's side.
const withRival = () => {
    const game = play({ rivals: [{ at: [15, 10], facing: 'right', length: 5 }], start: [5, 15] });
    game.random = () => 0; game.elapsed = 1500; stepGame(game);
    return [game, game.rivals[0]];
};

test('a rival arrives, and steals an apple without giving the player anything', () => {
    const [game, rival] = withRival();
    assert.equal(rival.segments.length, 5);
    const at = rival.segments[0]; game.foods = [apple(at.x + 1, at.y)]; stepGame(game);
    assert.deepEqual([game.apples, game.players[0].score, rival.dead], [0, 0, false]);
    assert.ok(game.foods.some(food => food.type === 'normal'));
});

test('a rival that runs into something bursts into star fruit and comes back later', () => {
    const [game, rival] = withRival(), at = rival.segments[0];
    game.terrain.walls.push({ x: at.x + 1, y: at.y });
    assert.ok(stepGame(game).some(event => event.type === 'rival-down'));
    assert.equal(game.foods.filter(food => food.type === 'golden').length, 2);
    assert.deepEqual([game.over, rival.segments.length], [false, 0]);
});

const fight = id => { const game = createGame({ level: LEVELS.find(level => level.id === id), random: () => .4 }); game.nextBonusAt = Infinity; return game; };

test('each sting berry hurts a boss, the last one beats it, opens the burrow and clears its attacks', () => {
    const game = fight('boss-octopus'), { x, y } = head(game);
    game.apples = game.level.apples - 2; game.foods = [apple(x + 1, y)];
    assert.ok(stepGame(game).some(event => event.type === 'bolt')); assert.ok(raging(game)); assert.ok(game.boss);
    game.hazards = [{ x: 0, y: 0, kind: 'ink', from: 0, until: 1e9 }]; game.foods = [apple(head(game).x + 1, y)];
    const down = stepGame(game).find(event => event.type === 'boss-down');
    assert.equal(down.kind, 'octopus'); assert.deepEqual([game.boss, game.hazards, game.terrain.exit.open], [null, [], true]);
});

test('attacks are harmless during their warning, and only heads are hurt afterwards', () => {
    const game = play(), at = (x, from) => ({ x, y: 5, kind: 'fire', from, until: 1e9 });
    game.hazards = [at(4, 0), at(6, 150)]; stepGame(game); assert.equal(game.over, false);
    game.hazards = [at(7, 150)]; stepGame(game); assert.equal(game.players[0].cause, 'Burned by dragon fire');
});

test('a boss blocks heads, and its hits are kept after losing a heart', () => {
    const game = fight('boss-octopus'); game.apples = 3; game.players[0].segments[0] = { x: game.boss.x - 1, y: game.boss.y + 1 }; game.foods = [];
    game.players[0].direction = 'right'; stepGame(game);
    assert.equal(game.players[0].cause, 'Ran into the boss'); game.hazards = [{ x: 0, y: 0, from: 0, until: 9 }];
    assert.equal(retry(game), true); assert.deepEqual([game.apples, game.hearts, game.hazards.length], [3, 2, 0]);
});

test('turning the phone turns the boss, its attacks and the rivals, and back again', () => {
    const game = fight('boss-mammoth'); for (let i = 0; i < 400 && !chargeLane(game.boss); i++) { game.players[0].powers.ghost = 1e9; game.players[0].turns = [{ right: 'down', down: 'left', left: 'up', up: 'right' }[game.players[0].direction]]; stepGame(game); }
    game.hazards = [{ x: 3, y: 9, kind: 'hole', from: 0, until: 1e9 }];
    const lane = chargeLane(game.boss), copy = structuredClone([game.boss, game.hazards]);
    assert.ok(lane); turnBoard(game);
    const turned = chargeLane(game.boss);
    assert.deepEqual([turned.x, turned.y, turned.w, turned.h], [lane.y, lane.x, lane.h, lane.w]); assert.deepEqual([game.hazards[0].x, game.hazards[0].y], [9, 3]);
    turnBoard(game); assert.deepEqual([game.boss, game.hazards], copy);
});
