import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { levels, solo } from '../levels.js';
import { COLORS, gemsOf, goals, Record, timeToBeat } from '../rewards.mjs';
import { STORY } from '../story.mjs';
import { createSound, EFFECTS, TUNES } from '../sound.mjs';
import { finishLeg, legs } from './route-finder.mjs';

const REACH = 26; // game.js takes a gem from 28 pixels away

if (!isMainThread) {
    parentPort.on('message', index => {
        const level = levels[index], problems = [], trail = [], byLeg = [];
        let seconds = 0;
        for (const leg of legs(level)) {
            const result = finishLeg(level, leg, {});
            byLeg.push(result.trail); trail.push(...result.trail); seconds += result.seconds;
        }
        const gems = gemsOf(level), near = (path, gem) => Math.min(...path.map(([x, y]) => Math.hypot(x - gem.x, y - gem.y)));
        gems.filter(gem => !gem.big).forEach((gem, i) => { if (near(trail, gem) > REACH) problems.push(`gem ${i} is off the route`); });
        // The big one is a detour that must still lead on to the next flag.
        const big = gems.at(-1), leg = legs(level)[byLeg.map(path => near(path, big)).reduce((best, d, i, all) => d < all[best] ? i : best, 0)];
        const stop = { col: Math.floor(big.x / 32), row: Math.round((big.y + 19) / 32), rest: false };
        if (!finishLeg(level, { from: leg.from, stops: [stop, leg.stops.at(-1)] }, { limit: 20000 }).found) problems.push('the big gem cannot be reached');
        if (seconds * 1.2 > timeToBeat(level)) problems.push(`${timeToBeat(level)}s is too short; the route takes ${seconds.toFixed(1)}s`);
        parentPort.postMessage({ index, problems });
    });
} else {
    const store = () => { const data = {}; return { getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } }; };
    const numbered = levels.slice(0, solo).filter(level => !level.boss);

    test('every gem can be reached and every target time beaten', async () => {
        const queue = numbered.map(level => levels.indexOf(level)), failures = [];
        await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((done, fail) => {
            const worker = new Worker(new URL(import.meta.url), { workerData });
            const next = () => queue.length ? worker.postMessage(queue.shift()) : worker.terminate().then(done);
            worker.on('error', fail);
            worker.on('message', ({ index, problems }) => { failures.push(...problems.map(p => `${levels[index].id}: ${p}`)); next(); });
            next();
        })));
        assert.deepEqual(failures, []);
    });

    test('every level has three goals, and gems never sit in rock', () => {
        for (const level of levels) {
            assert.equal(goals(level).length, 3);
            assert(timeToBeat(level) > 0);
            for (const gem of gemsOf(level)) assert.equal(level.map[Math.floor(gem.y / 32)][Math.floor(gem.x / 32)], 0, `${level.name} ${gem.x},${gem.y}`);
        }
        assert(numbered.every(level => gemsOf(level).length === 11));
    });

    test('gems and stars add up over several tries and survive a reload', () => {
        const storage = store(), level = numbered[0], record = new Record(storage);
        for (let i = 0; i < 6; i++) record.collect(level, i);
        assert.deepEqual(record.finish(level, { seconds: 999, pops: 3 }).fresh, [true, false, false]);
        const later = new Record(storage);
        assert.equal(later.gemCount(level), 6);
        for (let i = 6; i < 11; i++) later.collect(level, i);
        const second = later.finish(level, { seconds: 20, pops: 0 });
        assert.deepEqual(second.fresh, [false, true, true]);
        assert.equal(second.record, true);
        assert.equal(later.finish(level, { seconds: 30, pops: 0 }).record, false);
        assert.equal(later.best(level).time, 20);
        assert.equal(later.starCount(level), 3);
    });

    test('colours open with stars, and two players never match', () => {
        const record = new Record(store());
        assert.equal(record.wear(0, 2), false);
        assert.equal(record.wear(0, 1), true);
        assert.deepEqual(record.data.colors, [1, 0]);
        const opened = numbered.concat(levels.filter(level => level.boss)).flatMap(level => {
            gemsOf(level).forEach((_, i) => record.collect(level, i));
            return record.finish(level, { seconds: 1, pops: 0 }).colors;
        });
        assert.equal(opened.length, COLORS.length - 2, 'playing alone opens every colour');
    });

    test('a damaged or missing record starts afresh', () => {
        for (const storage of [null, { getItem: () => '{broken', setItem() { throw new Error('full'); } }]) {
            const record = new Record(storage);
            record.collect(numbered[0], 0);
            assert.equal(record.gems, 1);
        }
    });

    test('tunes are whole and sound stays quiet without a sound device', () => {
        for (const name of [0, 1, 2, 3, 4, 'boss', 'menu']) assert(TUNES[name], `tune ${name}`);
        assert(Object.keys(EFFECTS).length >= 20);
        const sound = createSound({});
        sound.start(); sound.tune('menu'); sound.play('jump'); sound.rest(true);
        const on = sound.isOn('music'); sound.toggle('music');
        assert.notEqual(sound.isOn('music'), on);
    });

    test('the story has a page for the start, each later world and the end', () => {
        for (const part of ['start', 'world1', 'world2', 'world3', 'world4', 'end']) for (const page of STORY[part]) assert(page.text && page.cast.length && page.scene >= 0);
    });
}
