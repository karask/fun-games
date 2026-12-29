import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHarness, makeMap, TILE } from './harness.mjs';

const FLOOR = 14 * 32;

test('a mushroom launches much higher than a jump, and squeezing cancels it', () => {
    const map = makeMap();
    for (let col = 2; col < 8; col++) map[14][col] = TILE.BOUNCE;
    const top = squeeze => {
        const game = createHarness({ map, x: 128, y: FLOOR - 120, grounded: false });
        game.key('ArrowDown', squeeze);
        game.step(20);
        let best = game.player.bottom;
        for (let i = 0; i < 40; i++) { game.step(); best = Math.min(best, game.player.bottom); }
        return FLOOR - best;
    };
    assert(top(false) > 200, 'bounces about seven tiles');
    assert(top(true) < 5, 'stays down while squeezing');
});

test('letting go of jump does not cut a bounce short', () => {
    const map = makeMap();
    for (let col = 2; col < 8; col++) map[14][col] = TILE.BOUNCE;
    const game = createHarness({ map, x: 128, y: FLOOR - 60, grounded: false });
    game.key('ArrowUp', true);
    game.step(14);
    game.key('ArrowUp', false);
    let best = FLOOR;
    for (let i = 0; i < 40; i++) { game.step(); best = Math.min(best, game.player.bottom); }
    assert(FLOOR - best > 200);
});

test('crystal holds briefly, falls away, then grows back', () => {
    const map = makeMap();
    for (let col = 2; col < 8; col++) map[10][col] = TILE.CRUMBLE;
    const game = createHarness({ map, x: 128, y: 10 * 32 - 38 });
    game.step(20);
    assert.equal(game.player.bottom, 320, 'still holding');
    game.step(60);
    assert.equal(game.player.bottom, FLOOR, 'fell through');
    assert(game.run('crumbles.isGone(4, 10)'));
    game.step(120);
    assert(!game.run('crumbles.isGone(4, 10)'), 'grown back');
});

test('platforms carry a standing slime sideways and up, and can be jumped from', () => {
    for (const [dx, dy] of [[6, 0], [0, -6]]) {
        const game = createHarness({ x: 4 * 32, y: 12 * 32 - 38 });
        game.run(`movers = [new MovingPlatform({ col: 3, row: 12, w: 3, dx: ${dx}, dy: ${dy}, period: 200 })]`);
        for (let i = 0; i < 100; i++) {
            game.step();
            assert(game.player.grounded, `left the platform at tick ${i}`);
        }
        assert(Math.abs(game.player.x - (4 + dx) * 32) < 2);
        assert(Math.abs(game.player.bottom - (12 + dy) * 32) < 2);
        game.key('ArrowUp', true);
        game.step(12);
        assert(game.player.bottom < (12 + dy) * 32 - 50, 'jumps off');
    }
});

test('one player returns to the last flag touched, and passing an earlier flag does not lose it', () => {
    const game = createHarness();
    game.run(`levelData.spawnP1 = levelData.spawnP2 = { col: 3, row: 14 };
        levelData.revivalFlags = [{ col: 10, row: 14 }, { col: 20, row: 14 }];
        for (const col of [10, 20, 10]) { players[0].x = col * 32; update(); }
        players[0].pop();`);
    game.step(40);
    assert.equal(game.player.alive, true);
    assert(Math.abs(game.player.x - 20 * 32) < 4);
    assert.equal(game.run('deaths'), 1);
    game.run('checkpoint = -1; players[0].x = 30 * 32; players[0].pop();');
    game.step(40);
    assert(Math.abs(game.player.x - 3 * 32) < 4, 'without a flag, back to the start');
});
