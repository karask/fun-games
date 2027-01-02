import assert from 'node:assert/strict';
import { test } from 'node:test';
import { courtFor, acrossAt, sideAt, MIN_ACROSS, MAX_ACROSS } from './layout.mjs';
import { PongMatch, COURT } from './engine.mjs';
import { playMatch, PLAYERS } from './autoplay.mjs';

test('the court fits every screen, keeps its shape and turns on upright ones', () => {
    for (const [w, h] of [[374, 690], [320, 480], [820, 330], [1334, 540], [1888, 830], [800, 800], [300, 1200]]) {
        const court = courtFor(w, h);
        assert.equal(court.upright, h > w);
        assert.ok(court.width <= w && court.height <= h, `${w}x${h}`);
        assert.ok(court.across >= MIN_ACROSS && court.across <= MAX_ACROSS);
        const long = Math.max(court.width, court.height), short = Math.min(court.width, court.height);
        assert.ok(Math.abs(long / short - COURT.width / court.across) < .02, `${w}x${h}`);
    }
});

test('pointers map to the wall-to-wall direction and to the player in front', () => {
    const rect = { left: 10, top: 100, width: 400, height: 800 };
    assert.equal(acrossAt({ clientX: 110, clientY: 0 }, rect, true, 400), 100);
    assert.equal(acrossAt({ clientX: 0, clientY: 300 }, rect, false, 400), 100);
    assert.equal(sideAt({ clientX: 0, clientY: 890 }, rect, true), 0);
    assert.equal(sideAt({ clientX: 0, clientY: 110 }, rect, true), 1);
    assert.equal(sideAt({ clientX: 20, clientY: 0 }, rect, false), 0);
    assert.equal(sideAt({ clientX: 400, clientY: 0 }, rect, false), 1);
});

test('resizing during a match keeps the ball and paddles in the same relative place', () => {
    const match = new PongMatch(() => .5);
    match.start();
    match.ball.y = 375;
    match.resize(400);
    assert.equal(match.ball.y, 300);
    assert.equal(match.paddles[0].y + COURT.paddleHeight / 2, 200);
    match.paddles[0].y = 400 - COURT.paddleHeight;
    match.resize(500);
    assert.ok(match.paddles[0].y <= 500 - COURT.paddleHeight);
});

test('every CPU level can be beaten, and each is harder than the one before', () => {
    const wins = (player, difficulty) => Array.from({ length: 60 }, (_, i) =>
        playMatch({ player: PLAYERS[player], difficulty, across: i % 2 ? 400 : 580, seed: i + 1 }))
        .map(result => { assert.ok(result.finished); return result; }).filter(result => result.won).length / 60;
    assert.ok(wins('beginner', 'easy') > .4);
    const regular = ['easy', 'normal', 'hard'].map(level => wins('regular', level));
    assert.ok(regular[0] > regular[1] && regular[1] > regular[2], regular.join());
    assert.ok(regular[2] > .05);
    const expert = wins('expert', 'hard');
    assert.ok(expert > .6 && expert < 1, expert);
});
