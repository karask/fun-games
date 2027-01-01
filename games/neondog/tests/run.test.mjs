import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../run.mjs';
import { fitView, cameraTarget } from '../view.mjs';

const DT = 1 / 60;
const seeded = seed => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// An empty street, for tests that place their own obstacles.
function street() {
    const run = R.createRun(seeded(1));
    run.tiles.fill(R.GROUND);
    run.platforms = [];
    run.entities = [run.kostas];
    return run;
}
const play = (run, seconds, input = {}) => { for (let t = 0; t < seconds; t += DT) R.step(run, input, DT); };
const jump = (run, input = {}) => R.step(run, { ...input, jump: true, jumpPressed: true }, DT);

test('levels always leave room to land, and hold one newspaper and Kostas', () => {
    for (let seed = 0; seed < 500; seed++) {
        const level = R.generateLevel(seeded(seed));
        assert.equal(level.entities.filter(e => e.type === 'news').length, 1);
        assert.equal(level.tiles.length, R.LEVEL_TILES);
        const obstacles = level.tiles.map(t => t === R.GROUND ? '.' : t === R.PIT ? 'o' : 'x').join('');
        assert.doesNotMatch(obstacles, /[ox]\.{0,2}[ox](?<!oo)|xx|o{4}/, `seed ${seed}`);
    }
});

test('the dog can go back for a newspaper it ran past', () => {
    const run = street();
    run.news = { type: 'news', x: 600, y: R.FLOOR_Y - 250, width: 40, height: 40 };
    run.entities.push(run.news);
    play(run, 10, { right: true });
    assert.equal(R.goalDirection(run), -1);
    run.news.y = R.FLOOR_Y - 50;
    play(run, 9, { left: true });
    assert.ok(run.hasNewspaper);
    assert.equal(R.goalDirection(run), 1);
});

test('the street has an end at both sides', () => {
    const run = street();
    play(run, 2, { left: true });
    assert.equal(run.dog.x, 0);
    play(run, 30, { right: true });
    assert.equal(run.dog.x, R.LEVEL_WIDTH - run.dog.width);
    assert.equal(run.lives, 3);
    assert.equal(run.outcome, null, 'Kostas wants the newspaper');
    assert.ok(run.asking > 0 || run.dog.x > run.kostas.x);
});

test('a fall costs one life and returns the dog to firm ground before the pit', () => {
    const run = street();
    run.tiles.fill(R.PIT, 10, 13);
    for (let i = 0; run.lives === 3 && i < 600; i++) R.step(run, { right: true }, DT);
    assert.equal(run.lives, 2);
    assert.ok(run.dog.x + run.dog.width < 500 && run.dog.grounded);
    play(run, 1);
    assert.equal(run.lives, 2);
});

test('both a tap and a full jump clear a pit from its edge', () => {
    for (const hold of [false, true]) {
        const run = street();
        run.tiles.fill(R.PIT, 10, 13);
        while (run.dog.x < 430) R.step(run, { right: true }, DT);
        jump(run, { right: true });
        play(run, 1.2, { right: true, jump: hold });
        assert.equal(run.lives, 3, `hold ${hold}`);
    }
});

test('jumps: higher when held, one per press, forgiving at edges and on landing', () => {
    const peak = hold => {
        const run = street();
        jump(run);
        let top = Infinity;
        for (let i = 0; i < 60; i++) { R.step(run, { jump: hold }, DT); top = Math.min(top, run.dog.y); }
        return R.FLOOR_Y - run.dog.height - top;
    };
    assert.ok(peak(true) > 140 && peak(false) < 80 && peak(false) > 25);

    const run = street();
    jump(run);
    play(run, 1.5, { jump: true });
    assert.ok(run.dog.grounded, 'holding does not jump again');

    run.dog.y -= 20;
    run.dog.grounded = false;
    run.dog.vy = 100;
    jump(run);
    play(run, 0.2, { jump: true });
    assert.ok(run.dog.vy < 0, 'a press just before landing counts');

    const edge = street();
    edge.tiles.fill(R.PIT, 10, 13);
    while (edge.dog.grounded) R.step(edge, { right: true }, DT);
    jump(edge, { right: true });
    assert.ok(edge.dog.vy < 0, 'a press just after the edge counts');
});

test('hazards and drones hurt once, then give time to recover', () => {
    const run = street();
    run.tiles[10] = R.PUDDLE;
    for (let i = 0; run.lives === 3 && i < 200; i++) R.step(run, { right: true }, DT);
    assert.equal(run.lives, 2);
    assert.ok(run.dog.vx < 0, 'knocked back');
    play(run, 1, { right: true });
    assert.equal(run.lives, 2);
});

test('a bark stuns drones in front, and pays once', () => {
    const run = street();
    const drone = { type: 'drone', x: 220, y: R.FLOOR_Y - 90, vx: 0, vy: 0, width: 50, height: 50, stunned: 0, wasStunned: false };
    run.entities.push(drone);
    R.step(run, { barkPressed: true }, DT);
    assert.ok(drone.stunned > 0);
    assert.equal(run.bonus, 10);
    play(run, 1.1);
    R.step(run, { barkPressed: true }, DT);
    assert.equal(run.bonus, 10);
    play(run, 1);
    assert.equal(run.lives, 3);
});

// Plays like a person would: run, hop over what is ahead, bark at drones,
// climb the pipes, go back for the newspaper when it was missed.
function autoplay(seed) {
    const run = R.createRun(seeded(seed));
    const dog = run.dog;
    run.lives = 1e6;
    let hold = 0, footing = R.FLOOR_Y;
    for (let i = 0; i < 60 * 180 && !run.outcome; i++) {
        const stairs = run.platforms.filter(p => p.x <= run.news.x && p.x > run.news.x - 420).sort((a, b) => b.y - a.y);
        const feet = dog.y + dog.height;
        if (dog.grounded) footing = feet;
        let goal = run.hasNewspaper ? run.kostas.x + 50 : run.news.x + 20;
        let climb = false;
        if (!run.hasNewspaper) {
            const next = stairs.find(p => p.y < footing - 5);
            if (next && Math.abs(next.x - dog.x) < 700) {
                goal = next.x + next.width / 2;
                climb = dog.grounded && Math.abs(goal - dog.x - 30) < 110;
            }
        }
        const gap = goal - (dog.x + 30);
        const dir = Math.abs(gap) < 8 ? 0 : Math.sign(gap);
        const front = dir > 0 ? dog.x + 46 : dog.x + 14;
        const danger = feet > R.FLOOR_Y - 5 && [20, 40].some(d => R.tileAt(run, front + dir * d) !== R.GROUND);
        const drone = run.entities.some(e => e.type === 'drone' && !e.stunned && e.x > dog.x && e.x < dog.x + 170 && Math.abs(e.y - dog.y) < 90);
        const press = dog.grounded && (danger || climb);
        if (press) hold = 30;
        hold--;
        R.step(run, { left: dir < 0, right: dir > 0, jump: hold > 0, jumpPressed: press, barkPressed: drone && dog.grounded && !danger }, DT);
    }
    return { outcome: run.outcome, hits: 1e6 - run.lives, seconds: run.time };
}

test('every level can be finished', () => {
    const runs = Array.from({ length: 300 }, (_, seed) => autoplay(seed));
    const stuck = runs.map((r, seed) => r.outcome === 'victory' ? null : seed).filter(s => s !== null);
    if (process.env.REPORT) {
        const sorted = key => runs.map(r => r[key]).sort((a, b) => a - b);
        for (const key of ['hits', 'seconds']) console.log(key, [0.1, 0.5, 0.9].map(q => sorted(key)[Math.floor(q * 300)].toFixed(1)));
        console.log('with three lives:', runs.filter(r => r.hits < 3).length / 300);
    }
    assert.deepEqual(stuck, []);
});

test('the view keeps the whole street height and the dog inside it', () => {
    for (const [w, h] of [[412, 660], [360, 560], [863, 360], [1366, 768], [1920, 1080], [2560, 1080]]) {
        const view = fitView(w, h);
        assert.ok(view.width >= 500, `${w}x${h}`);
        for (const x of [0, 3000, R.LEVEL_WIDTH - 60]) for (const y of [60, 402]) for (const facingRight of [true, false]) {
            const c = cameraTarget({ x, y, width: 60, height: 48, facingRight }, view);
            assert.ok(c.x >= 0 && c.x + view.width <= R.LEVEL_WIDTH);
            assert.ok(x >= c.x && x + 60 <= c.x + view.width);
            assert.ok(y >= c.y + 50 && y + 48 <= c.y + view.height, `${w}x${h} y ${y}`);
        }
    }
});
