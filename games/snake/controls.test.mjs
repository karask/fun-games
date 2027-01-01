import assert from 'node:assert/strict';
import test from 'node:test';
import { readKey, createSwipes, swipeOwner } from './controls.js';
import { turnBoard, fitCell, boardSize } from './layout.js';
import { createGame, queueTurn, stepGame } from './engine.js';
import { snakeLines, smoothPath, headAngle } from './snake-path.js';

test('WASD follows the physical key on a Greek layout', () => {
    for (const [key, code, direction] of [['ς', 'KeyW', 'up'], ['α', 'KeyA', 'left'], ['σ', 'KeyS', 'down'], ['δ', 'KeyD', 'right']]) {
        assert.deepEqual(readKey({ key, code }, 1), { direction, player: 0 });
    }
});

test('arrows steer player two only in a two-player game; shortcuts are left alone', () => {
    const arrow = { key: 'ArrowUp', code: 'ArrowUp' };
    assert.equal(readKey(arrow, 1).player, 0);
    assert.equal(readKey(arrow, 2).player, 1);
    assert.equal(readKey({ key: 's', code: 'KeyS', ctrlKey: true }, 1), null);
    assert.equal(readKey({ key: 'x', code: 'KeyX' }, 1), null);
});

test('two fingers steer two snakes at once, and one finger can chain turns', () => {
    const turns = [];
    const swipes = createSwipes((direction, player) => turns.push([direction, player]));
    swipes.start(1, 50, 50, swipeOwner(50, 50, 800, 400));
    swipes.start(2, 700, 50, swipeOwner(700, 50, 800, 400));
    swipes.move(1, 80, 52); swipes.move(2, 700, 20); swipes.move(1, 82, 90);
    swipes.end(1); swipes.move(1, 200, 90);
    assert.deepEqual(turns, [['right', 0], ['up', 1], ['down', 0]]);
});

test('a turned game plays out exactly like the original', () => {
    const script = { 2: 'down', 5: 'right', 7: 'up', 9: 'left' };
    const mirrored = { down: 'right', right: 'down', up: 'left', left: 'up' };
    const a = createGame({ random: () => .3 }), b = turnBoard(createGame({ random: () => .3 }));
    b.foods = []; a.foods = [];
    assert.deepEqual([b.width, b.height], [boardSize(true).width, boardSize(true).height]);
    for (let i = 0; i < 10; i++) {
        if (script[i]) { queueTurn(a.players[0], script[i]); queueTurn(b.players[0], mirrored[script[i]]); }
        stepGame(a); stepGame(b); a.foods = []; b.foods = [];
    }
    assert.deepEqual(b.players[0].segments, a.players[0].segments.map(({ x, y }) => ({ x: y, y: x })));
});

test('the glide is continuous from one step to the next', () => {
    const game = createGame();
    game.foods = [{ x: 0, y: 0, type: 'normal', expiresAt: null }];
    stepGame(game);
    const before = snakeLines(game.players[0], 1).lines[0].line;
    const angle = headAngle(game.players[0], 1);
    queueTurn(game.players[0], 'up');
    stepGame(game);
    const after = snakeLines(game.players[0], 0).lines[0].line;
    assert.deepEqual(after[0], before[0]);
    assert.deepEqual(after.at(-1), before.at(-1));
    assert.ok(Math.abs(Math.sin(headAngle(game.players[0], 0) - angle)) < 1e-9);
});

test('cells are as large as the space allows', () => {
    assert.equal(fitCell(400, 600, 20, 28), 20);
    assert.equal(fitCell(1300, 900, 28, 20), 45);
});

test('the drawn body stays within its own cells and has no gaps, even in tight turns', () => {
    const segments = [[5, 5], [5, 6], [6, 6], [6, 5], [7, 5], [7, 6]].map(([x, y]) => ({ x, y }));
    for (const progress of [0, .02, .5, .98, 1]) {
        const { points } = smoothPath(snakeLines({ segments, tailFrom: { x: 7, y: 7 } }, progress).lines[0].line);
        for (let i = 1; i < points.length; i++) {
            const gap = Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
            assert.ok(gap <= 2.001, `gap of ${gap}`);
        }
        assert.ok(points.every(({ x, y, angle }) => Number.isFinite(x + y + angle) && x >= 109 && x <= 151 && y >= 109 && y <= 151));
    }
});
