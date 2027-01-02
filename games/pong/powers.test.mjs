import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PongMatch, COURT, STEP } from './engine.mjs';
import { ENERGY_FULL, SMASH_SPEED } from './powers.mjs';
import { FOES } from './foes.mjs';

// A match in play with one ball heading for player 1, and no opponent in the way.
function rallying(foe = null, powers = true) {
    const match = new PongMatch(() => .5);
    match.start({ mode: foe ? 'solo' : 'versus', foe, powers });
    match.phase = 'playing';
    Object.assign(match.ball, { x: 60, y: 250, vx: -360, vy: 0, speed: 360, owner: 1 });
    return match;
}
const until = (match, type, input = [], seconds = 4) => {
    for (let t = 0; t < seconds; t += STEP) { match.step(input); const event = match.events.find(one => one.type === type); if (event) return event; }
    assert.fail(`no ${type}`);
};

test('six returns charge a smash, which is fast once and then over', () => {
    const match = rallying();
    for (let i = 0; i < ENERGY_FULL; i++) { Object.assign(match.ball, { x: 60, y: 250, vx: -360, vy: 0, speed: 360 }); until(match, 'hit'); }
    assert.equal(match.powers.energy[0], ENERGY_FULL);
    Object.assign(match.ball, { x: 60, y: 250, vx: -400, vy: 0, speed: 400 });
    assert.ok(until(match, 'hit', [{ smash: true }]).smash);
    assert.equal(match.ball.speed, SMASH_SPEED);
    assert.equal(match.powers.energy[0], 0);
    assert.ok(!until(match, 'hit').smash);
    assert.ok(match.ball.speed < 500, 'the return is back at rally speed');
});

test('a smash cannot be asked for without charge or with powers off', () => {
    for (const powers of [true, false]) { const match = rallying(null, powers); assert.ok(!until(match, 'hit', [{ smash: true }]).smash); }
});

test('a fast swing bends the shot back, and only with powers on', () => {
    for (const powers of [true, false]) {
        const match = rallying(null, powers);
        match.paddles[0].y = 170;
        const hit = until(match, 'hit', [{ target: 290 }]);
        if (!powers) { assert.equal(hit.curve, 0); continue; }
        assert.ok(hit.curve < 0);
        const before = match.ball.vy; match.step([]); assert.ok(match.ball.vy < before);
        assert.ok(Number.isFinite(match.arrival(1).y));
    }
});

test('a shield saves one point and not two', () => {
    const match = rallying(); match.powers.take(0, 'shield', match.ball);
    Object.assign(match.ball, { x: 30, y: 30 }); match.paddles[0].y = 300;
    until(match, 'shield', [{ target: 400 }]);
    assert.ok(match.ball.vx > 0); assert.deepEqual(match.scores, [0, 0]);
    Object.assign(match.ball, { x: 20, y: 30, vx: -360 });
    until(match, 'point', [{ target: 400 }]);
    assert.deepEqual(match.scores, [0, 1]);
});

test('a power goes to whoever hit the ball last, and wears off', () => {
    const match = rallying();
    Object.assign(match.ball, { x: 400, vx: 360, owner: 0 });
    match.powers.orbs.push({ kind: 'grow', x: 420, y: 250, r: 17, life: 9 });
    assert.equal(until(match, 'power').side, 0);
    match.step([]); assert.ok(match.paddles[0].height > COURT.paddleHeight);
    match.powers.take(0, 'freeze', match.ball); assert.ok(match.powers.has(1, 'freeze') && !match.powers.has(0, 'freeze'));
    match.powers.left[0].grow = STEP; match.step([]); match.step([]);
    assert.equal(match.paddles[0].height, COURT.paddleHeight);
});

test('extra balls come along for a while, and a point clears them', () => {
    const match = rallying(); match.split(match.ball, 0);
    assert.equal(match.balls.length, 3);
    match.ball.x = -50; until(match, 'point');
    assert.equal(match.balls.length, 1);
});

test('every boss announces each move, and its moves end with the rally', () => {
    for (const foe of FOES.filter(one => one.boss)) {
        const match = rallying(foe), seen = new Set(); let winding = null;
        for (let t = 0; t < 30; t += STEP) {
            Object.assign(match.ball, { x: 400, y: 30, vx: -1e-3, vy: 0, idle: 0 });
            match.balls.length = 1; match.step([{ target: 400 }]);
            for (const event of match.events) {
                if (event.type === 'windup') winding = event.move;
                if (event.type === 'cast') { assert.equal(event.move, winding, foe.id); seen.add(event.move); }
            }
        }
        assert.deepEqual([...seen].sort(), [...new Set(foe.moves.map(move => move.kind))].sort(), foe.id);
        match.serve(1); assert.equal(match.boss.shots.length + match.boss.clouds.length, 0);
    }
});

test('a boss shot shrinks or freezes a paddle it touches, and can be dodged', () => {
    const pyrax = FOES.find(foe => foe.id === 'pyrax');
    for (const [y, hit] of [[250, true], [40, false]]) {
        const match = rallying(pyrax); Object.assign(match.ball, { x: 700, vx: -10 });
        match.boss.shots.push({ x: 80, y, vx: -300, vy: 0, effect: 'shrink' });
        for (let i = 0; i < 60; i++) match.step([{ target: 250 }]);
        assert.equal(match.powers.has(0, 'shrink'), hit);
        assert.equal(match.boss.shots.length, 0);
    }
});
