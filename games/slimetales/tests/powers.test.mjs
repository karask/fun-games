import test from 'node:test';
import assert from 'node:assert/strict';
import { createHarness, makeMap, TILE } from './harness.mjs';
import { Creature } from '../creatures.mjs';
import { PIECE_TIME } from '../gadgets.mjs';

const tap = (game, code, hold = 2) => { game.key(code, true); game.step(hold); game.key(code, false); game.step(2); };
const slam = game => { tap(game, 'ArrowDown'); tap(game, 'ArrowDown'); };

test('holding up clings to a sticky ceiling, and moves along it', () => {
    const map = makeMap();
    for (let c = 0; c < 20; c++) map[10][c] = TILE.STICKY;
    const game = createHarness({ map });
    game.key('ArrowUp', true);
    game.step(40);
    assert.equal(game.player.hanging, true);
    assert.equal(game.player.y, 11 * 32);
    const from = game.player.x;
    game.key('ArrowRight', true);
    game.step(60);
    assert(game.player.x > from + 60 && game.player.hanging);
    game.key('ArrowUp', false);
    game.step(30);
    assert.equal(game.player.hanging, false);
    assert.equal(game.player.grounded, true, 'letting go drops');
});

test('plain rock cannot be clung to', () => {
    const map = makeMap();
    map[10].fill(TILE.SOLID);
    const game = createHarness({ map });
    game.key('ArrowUp', true);
    game.step(40);
    assert.equal(game.player.hanging, false);
});

test('a slam breaks cracked rock; landing or squeezing on it does not', () => {
    const map = makeMap(80, 24, 14);
    for (let c = 0; c < 8; c++) { map[14][c] = TILE.CRACKED; for (let r = 15; r < 20; r++) map[r][c] = TILE.AIR; }
    const game = createHarness({ map });
    tap(game, 'ArrowUp', 20);
    game.step(40);
    tap(game, 'ArrowDown', 30);
    assert.equal(game.player.bottom, 14 * 32);
    game.key('ArrowUp', true); game.step(12); game.key('ArrowUp', false);
    slam(game);
    game.step(40);
    assert.equal(game.player.bottom, 20 * 32, 'falls through to the floor below');
});

test('one press of down in the air does not slam', () => {
    const game = createHarness({ y: 100, grounded: false });
    tap(game, 'ArrowDown', 6);
    assert.equal(game.player.slamming, false);
});

function plateRoom() {
    const map = makeMap();
    for (let r = 10; r < 14; r++) map[r][12] = TILE.GATE;
    const game = createHarness({ map });
    game.run(`Object.assign(levelData, { plates: [{ col: 2, row: 14, w: 3, id: 1 }], gates: [{ col: 12, row: 10, h: 4, id: 1 }] });
        gadgets = new Gadgets(levelData);`);
    return game;
}

test('standing on a plate opens its gate, and stepping off closes it', () => {
    const game = plateRoom();
    game.step(3);
    assert.equal(game.run('isSolid(12, 12)'), false);
    game.key('ArrowRight', true); game.step(45); game.key('ArrowRight', false); game.step(20);
    assert.equal(game.run('isSolid(12, 12)'), true);
});

test('squeezing on a plate leaves a piece that holds the gate for a while', () => {
    const game = plateRoom();
    tap(game, 'ArrowDown', 40);
    game.key('ArrowRight', true); game.step(160);
    assert(game.player.x > 14 * 32, 'walks through the gate');
    game.key('ArrowRight', false);
    game.step(PIECE_TIME);
    assert.equal(game.run('isSolid(12, 12)'), true, 'the piece comes back');
    assert.equal(game.run('gadgets.pieces[0]'), null);
});

test('rising air lifts the slime', () => {
    const game = createHarness();
    game.run('gadgets = new Gadgets({ winds: [{ col: 0, row: 4, w: 10, h: 10 }] })');
    game.step(80);
    assert(game.player.bottom < 7 * 32 && game.player.alive);
});

function meet(kind, { y, vy = 0, slamming = false }) {
    const game = createHarness({ x: 300, y, grounded: false });
    game.run(`creatures = [new Creature({ kind: '${kind}', col: 9, row: 14 })]; players[0].vy = ${vy}; players[0].slamming = ${slamming};`);
    game.step(6);
    return { alive: game.player.alive, dead: game.run('creatures[0].dead'), rising: game.player.vy < 0 };
}

test('jumping on a creature squashes it; touching its side pops the slime', () => {
    assert.deepEqual(meet('beetle', { y: 14 * 32 - 26 - 50, vy: 5 }), { alive: true, dead: true, rising: true });
    assert.equal(meet('beetle', { y: 14 * 32 - 38 }).alive, false);
});

test('a crab only gives way to a slam', () => {
    assert.deepEqual(meet('crab', { y: 14 * 32 - 28 - 50, vy: 5 }), { alive: true, dead: false, rising: true });
    assert.deepEqual(meet('crab', { y: 14 * 32 - 28 - 60, vy: 13, slamming: true }), { alive: true, dead: true, rising: true });
});

test('a wisp is harmless while it is faint', () => {
    const wisp = new Creature({ kind: 'wisp', col: 4, row: 10 });
    const slime = { x: wisp.x - 18, y: wisp.y - 38, width: 36, height: 38, bottom: wisp.y, vy: 0 };
    wisp.place(20);
    assert.equal(wisp.meet(slime, 4), 'pop');
    wisp.place(150);
    assert.equal(wisp.meet(slime, 4), null);
});

test('two taps inside one slow frame still slam', () => {
    const game = createHarness({ y: 100 });
    game.step(2);
    for (let i = 0; i < 2; i++) { game.key('ArrowDown', true); game.key('ArrowDown', false); }
    game.step(1);
    assert.equal(game.player.slamming, true);
});
