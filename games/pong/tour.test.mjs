import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PongMatch, COURT, STEP } from './engine.mjs';
import { touch, place } from './obstacles.mjs';
import { FOES, foesOf } from './foes.mjs';
import { Tour } from './progress.mjs';
import { playMatch, PLAYERS, seeded } from './autoplay.mjs';

const ballAt = (x, y, vx, vy) => ({ x, y, vx, vy, speed: Math.hypot(vx, vy) });
const store = () => { const data = {}; return { getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } }; };

test('each of five worlds has four opponents and then a boss', () => {
    assert.equal(new Set(FOES.map(foe => foe.id)).size, 25);
    for (const world of new Set(FOES.map(foe => foe.world))) assert.deepEqual(foesOf(world).map(foe => Boolean(foe.boss)), [false, false, false, false, true]);
    assert.equal(new Set(FOES.map(foe => foe.world)).size, 5);
});

test('obstacles leave the serve spot and the walls clear', () => {
    for (const foe of FOES) for (const thing of foe.things) for (const height of [400, 580]) for (let time = 0; time < 12; time += .1) {
        if (!['post', 'bar', 'block'].includes(thing.kind)) continue;
        const now = place(thing, time, height);
        assert.ok(now.x > 200 && now.x < 640, foe.id);
        assert.ok(now.y - now.half - now.r >= 0 && now.y + now.half + now.r <= height, `${foe.id} touches a wall`);
    }
});

test('bumpers turn the ball back at the same speed, and blocks shatter until the next serve', () => {
    const block = { kind: 'block', x: 400, y: .5, half: .1, r: 9 }, gone = new Set(), events = [];
    const ball = ballAt(386, 250, 500, 0);
    touch(ball, [block], 0, 500, STEP, gone, event => events.push(event.type));
    assert.ok(ball.vx < 0);
    assert.ok(Math.abs(Math.hypot(ball.vx, ball.vy) - 500) < 1e-6);
    assert.deepEqual([...gone], [0]);
    assert.deepEqual(events, ['shatter']);
    const match = new PongMatch(() => .5);
    match.start({ foe: { ...FOES[0], things: [block] } });
    match.gone.add(0); match.serve(1);
    assert.equal(match.gone.size, 0);
});

test('a portal carries the ball across once per shot, and a pad speeds it up once', () => {
    const portal = { kind: 'portal', x: 300, y: .2, x2: 500, y2: .8, r: 20 };
    const ball = ballAt(300, 100, 400, 0);
    touch(ball, [portal], 0, 500, STEP, new Set());
    assert.deepEqual([ball.x, ball.y], [500, 400]);
    touch(ball, [portal], 0, 500, STEP, new Set());
    assert.deepEqual([ball.x, ball.y], [500, 400]);
    const fast = ballAt(400, 250, 400, 0), pad = { kind: 'boost', x: 400, y: .5, r: 21 };
    touch(fast, [pad], 0, 500, STEP, new Set()); touch(fast, [pad], 0, 500, STEP, new Set());
    assert.equal(fast.speed, 510);
});

test('looking ahead finds where the ball really arrives on every court', () => {
    for (const foe of FOES) {
        const match = new PongMatch(seeded(7));
        match.start({ foe });
        while (match.phase === 'serving') match.step([]);
        const side = match.ball.vx < 0 ? 0 : 1, path = { ...match.arrival(side) };
        if (!path.comes) continue;
        const paddle = match.paddles[side], face = side ? paddle.x - COURT.radius : paddle.x + COURT.paddleWidth + COURT.radius;
        let last = match.ball.y;
        while (side ? match.ball.x < face - 8 : match.ball.x > face + 8) { match.step([]); if (match.phase !== 'playing') break; last = match.ball.y; }
        assert.ok(Math.abs(last - path.y) < 22, `${foe.id}: ${last} ${path.y}`);
    }
});

test('every opponent can be beaten, every match ends, and the tour gets harder', () => {
    const rate = FOES.map(foe => Array.from({ length: 16 }, (_, i) => {
        const result = playMatch({ player: PLAYERS.regular, foe, powers: true, across: i % 2 ? 400 : 580, seed: i + 1 });
        assert.ok(result.finished, foe.id);
        return result.won;
    }).filter(Boolean).length / 16);
    assert.ok(rate.every(share => share > .1), rate.join());
    const mean = list => list.reduce((a, b) => a + b) / list.length;
    assert.ok(mean(rate.slice(0, 7)) > mean(rate.slice(7, 14)) && mean(rate.slice(7, 14)) > mean(rate.slice(14)), rate.join());
});

test('progress opens opponents in order, tires them after losses, and survives a reload', () => {
    const storage = store(), tour = new Tour(storage);
    assert.equal(tour.next().id, FOES[0].id);
    assert.ok(!tour.isOpen(FOES[1]));
    tour.record(FOES[0], false); assert.equal(tour.relief(FOES[0]), 0);
    tour.record(FOES[0], false); assert.equal(tour.relief(FOES[0]), .1);
    tour.record(FOES[0], true);
    const again = new Tour(storage);
    assert.ok(again.isOpen(FOES[1]) && !again.isOpen(FOES[2]));
    assert.equal(again.relief(FOES[0]), 0);
    assert.equal(new Tour({ getItem: () => '{broken', setItem() {} }).beaten.size, 0);
});
