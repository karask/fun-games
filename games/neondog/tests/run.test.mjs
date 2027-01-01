import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../run.mjs';
import { Builder, TILE, SOLID, cellAt, isSolid } from '../builder.mjs';
import { LEVELS } from '../levels.mjs';
import { Progress } from '../progress.mjs';
import { fitView, cameraTarget } from '../view.mjs';

const DT = 1 / 60;
const seeded = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A street built for one test. The newspaper waits at the far end.
const street = (lay, from = {}) => {
    const b = new Builder().begin();
    lay(b);
    const run = R.createRun(b.news(8, 0).kostas(14).g(20).build());
    Object.assign(run.dog, from);
    return run;
};
const play = (run, seconds, input = {}) => { for (let t = 0; t < seconds - 1e-9; t += DT) R.step(run, input, DT); };
const jump = (run, input = {}) => R.step(run, { ...input, jump: true, jumpPressed: true }, DT);
const height = run => run.level.base - run.dog.y - run.dog.height;
const until = (run, input, done, seconds = 10) => {
    for (let t = 0; t < seconds; t += DT) { R.step(run, input, DT); if (done(run)) return true; }
    return false;
};

test('the dog can go back for a newspaper he ran past', () => {
    const run = street(b => b.g(10));
    const news = { ...run.news };
    run.news.y -= 200;
    play(run, 6, { right: true });
    assert.equal(R.goalDirection(run)[0], -1);
    run.news.y = news.y;
    assert.ok(until(run, { left: true }, r => r.hasNewspaper));
    assert.equal(R.goalDirection(run)[0], 1);
});

test('the street has an end at both sides, and Kostas wants his newspaper', () => {
    const run = street(b => b.g(10));
    run.news.y -= 200;
    play(run, 2, { left: true });
    assert.ok(run.dog.x >= 0 && run.dog.x < 5);
    assert.ok(until(run, { right: true }, r => r.asking > 0));
    play(run, 10, { right: true });
    assert.ok(run.dog.x + run.dog.width <= run.level.width);
    assert.equal(run.lives, 3);
    assert.equal(run.outcome, null);
});

test('a fall, into a pit or goo, costs one life and returns the dog to firm ground', () => {
    for (const lay of [b => b.g(10).gap(3).g(5), b => b.g(10).pool(3).g(5)]) {
        const run = street(lay);
        assert.ok(until(run, { right: true }, r => r.lives === 2));
        assert.ok(run.dog.x + run.dog.width <= 500 && run.dog.grounded);
        play(run, 1);
        assert.equal(run.lives, 2);
        assert.equal(height(run), 0);
    }
});

test('both a tap and a full jump clear a pit from its edge', () => {
    for (const hold of [false, true]) {
        const run = street(b => b.g(10).gap(3).g(10));
        until(run, { right: true }, r => r.dog.x >= 430);
        jump(run, { right: true });
        play(run, 1.2, { right: true, jump: hold });
        assert.equal(run.lives, 3, `hold ${hold}`);
    }
});

test('jumps: higher when held, one per press, forgiving at edges and on landing', () => {
    const peak = hold => {
        const run = street(b => b.g(10));
        jump(run);
        let top = 0;
        for (let i = 0; i < 60; i++) { R.step(run, { jump: hold }, DT); top = Math.max(top, height(run)); }
        return top;
    };
    assert.ok(peak(true) > 140 && peak(false) < 80 && peak(false) > 25);

    const run = street(b => b.g(10));
    jump(run);
    play(run, 1.5, { jump: true });
    assert.ok(run.dog.grounded, 'holding does not jump again');
    Object.assign(run.dog, { y: run.dog.y - 20, grounded: false, vy: 100 });
    jump(run);
    play(run, 0.2, { jump: true });
    assert.ok(run.dog.vy < 0, 'a press just before landing counts');

    const edge = street(b => b.g(10).gap(3).g(5));
    until(edge, { right: true }, r => !r.dog.grounded);
    jump(edge, { right: true });
    assert.ok(edge.dog.vy < 0, 'a press just after the edge counts');
});

test('walls and ceilings stop the dog; hidden walls do not', () => {
    const wall = street(b => b.g(10).up(3).g(5).dn(3));
    play(wall, 3, { right: true });
    assert.ok(wall.dog.x + wall.dog.width < 510);

    const low = street(b => b.lid(0, 10, 2).g(10));
    jump(low);
    let top = 0;
    for (let i = 0; i < 40; i++) { R.step(low, { jump: true }, DT); top = Math.max(top, height(low)); }
    assert.ok(top <= 52 && low.dog.grounded);

    const secret = street(b => b.g(10).secret(0, 0, 3, 3).g(6));
    play(secret, 3, { right: true });
    assert.ok(secret.dog.x > 600);
});

test('hazards hurt once, then give time to recover', () => {
    const run = street(b => b.g(10).puddle().g(5));
    assert.ok(until(run, { right: true }, r => r.lives === 2));
    assert.ok(run.dog.vx < 0, 'knocked back');
    play(run, 1, { right: true });
    assert.equal(run.lives, 2);
});

test('lifts carry, awnings bounce, belts push, vents raise and planks give way', () => {
    const lift = street(b => b.g(4).lift(0, 0, 3, [6, 0], 4).gap(9).g(4), { x: 245, y: 0 });
    lift.dog.y = lift.level.base - 60;
    play(lift, 2);
    assert.ok(lift.dog.grounded && lift.dog.x > 500, `x ${lift.dog.x}`);

    const awning = street(b => b.awning(2, 1, 2).g(10));
    jump(awning);
    let top = 0;
    for (let i = 0; i < 90; i++) { R.step(awning, { jump: true }, DT); top = Math.max(top, height(awning)); }
    assert.ok(top > 300, `bounced to ${top}`);

    const belt = street(b => b.belt(10));
    play(belt, 1);
    assert.ok(belt.dog.x > 220);

    const vent = street(b => b.vent(2, 6).g(10));
    play(vent, 1.2);
    assert.ok(height(vent) > 220);

    const plank = street(b => b.g(4).plank(0, 0, 2).gap(2).g(5), { x: 220 });
    play(plank, 0.4);
    assert.ok(plank.dog.grounded);
    play(plank, 0.6);
    assert.ok(!plank.dog.grounded || plank.lives < 3);
    plank.dog.x = 20;
    play(plank, 4);
    assert.equal(plank.platforms[0].gone, 0, 'and come back');
});

test('lasers, presses and drops hurt only at their time', () => {
    for (const lay of [b => b.laser(2, 0, 4, { time: 4, on: 1 }), b => b.press(2, 5, { time: 4 }), b => b.drip(2, 5, { time: 4, phase: 0.5 })]) {
        const run = street(b => lay(b).g(10));
        play(run, 1);
        assert.equal(run.lives, 3);
        play(run, 3);
        assert.equal(run.lives, 2);
    }
});

test('a bark stuns drones in front, pays once, and patrols go back to their path', () => {
    const run = street(b => b.drone(6, 1, { x: 0, time: 4 }).g(10));
    const drone = run.entities.find(e => e.type === 'drone');
    R.step(run, {}, DT);
    R.step(run, { barkPressed: true }, DT);
    play(run, 0.1);
    assert.equal(run.bonus, 0, 'out of reach');
    play(run, 1.1);
    run.dog.x = 150;
    R.step(run, { barkPressed: true }, DT);
    assert.ok(drone.stunned > 0);
    assert.equal(run.bonus, 10);
    play(run, 1.1);
    R.step(run, { barkPressed: true }, DT);
    assert.equal(run.bonus, 10);
    play(run, 5);
    assert.ok(Math.abs(drone.y - drone.home[1]) < 10);
});

test('a hydrant saves the place, fills the lives, and the finds stay', () => {
    const run = street(b => b.bone(4, 0).hydrant(7).g(10).gap(3).g(4));
    run.lives = 1;
    until(run, { right: true }, r => r.hydrant);
    assert.equal(run.lives, 3);
    run.lives = 1;
    until(run, { right: true }, r => r.outcome);
    assert.equal(run.outcome, 'gameover');
    R.retry(run);
    assert.deepEqual([run.outcome, run.lives, run.bones.size], [null, 3, 1]);
    play(run, 0.2);
    assert.ok(run.dog.grounded && Math.abs(run.dog.x - run.hydrant.x) < 20);
});

// ── The endless run ─────────────────────────────────────────────

test('endless streets have one newspaper and room to land after every obstacle', () => {
    for (let seed = 0; seed < 300; seed++) {
        const level = R.endlessStreet(seeded(seed), seed % 8), r = Math.round(level.base / TILE);
        assert.equal(level.entities.filter(e => e.type === 'news').length, 1);
        const row = Array.from({ length: level.cols }, (_, c) => cellAt(level, c, r) === SOLID ? '.' : isSolid(cellAt(level, c, r)) ? 'x' : 'o').join('');
        assert.doesNotMatch(row, /[ox]\.{1,2}[ox]|x[ox]|ox|o{5}/, `seed ${seed}`);
    }
});

test('the next street keeps the score and gives back a life', () => {
    const run = R.createRun(R.endlessStreet(seeded(3)), { endless: true });
    play(run, 1, { right: true });
    run.lives = 1;
    const next = R.nextStreet(run, R.endlessStreet(seeded(4), 1));
    assert.equal(next.lives, 2);
    assert.equal(next.score, run.score + 500);
    play(next, 1, { right: true });
    assert.ok(next.score > run.score + 500);
});

// ── Saving and seeing ───────────────────────────────────────────

test('progress opens levels in order, adds up bones and keeps the best time', () => {
    const store = new Map(), storage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const p = new Progress(storage);
    assert.deepEqual([p.isOpen(0), p.isOpen(1), p.next(12)], [true, false, 0]);
    p.record(0, { bones: [0], time: 50 });
    p.record(0, { bones: [2], time: 70 });
    const again = new Progress(storage);
    assert.deepEqual(again.of(0), { done: true, bones: [0, 2], time: 50 });
    assert.deepEqual([again.isOpen(1), again.next(12), again.bones()], [true, 1, 2]);
    store.set('neondog_progress', 'broken');
    assert.equal(new Progress(storage).next(12), 0);
    assert.equal(new Progress(null).record(0, { bones: [], time: 1 }).best, false);
});

test('the view keeps the dog on screen in every level', () => {
    for (const [w, h] of [[412, 576], [360, 440], [863, 330], [1366, 700], [1920, 1000], [2560, 1080]]) {
        const view = fitView(w, h);
        for (const { make } of LEVELS) {
            const level = make();
            for (const part of [0, 0.3, 0.7, 1]) for (const facingRight of [true, false]) {
                const dog = { x: part * (level.width - 60), y: 100 + part * (level.floor - 148), width: 60, height: 48, facingRight };
                const c = cameraTarget(dog, view, level);
                assert.ok(c.x >= 0 && c.x + view.width <= level.width);
                assert.ok(dog.x >= c.x && dog.x + 60 <= c.x + view.width);
                assert.ok(dog.y >= c.y + 50 && dog.y + 48 <= c.y + view.height, `${w}x${h}`);
            }
        }
    }
});
