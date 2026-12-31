import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { levels as all, solo, worlds, TILE } from '../levels.js';
import { finishLeg, legs, winFight } from './route-finder.mjs';
import { createHarness } from './harness.mjs';

// The two-player levels have tests of their own.
const levels = all.slice(0, solo);

// Every stretch must be possible with a weaker jump and run and with wider
// hazards, so no level asks for a perfect input.
const HANDICAP = { strength: 0.95, hazardMargin: 2 };

if (!isMainThread) {
    parentPort.on('message', index => {
        if (levels[index].boss) {
            const fight = winFight(levels[index], { ...HANDICAP, crowd: 120, longest: 70 });
            parentPort.postMessage({ index, problems: fight.found ? [] : [`cannot be beaten; hits at ${fight.hits}`] });
            return;
        }
        const problems = legs(levels[index]).flatMap(leg => {
            const result = finishLeg(levels[index], leg, HANDICAP);
            return result.found ? [] : [`stuck near ${result.nearest} between ${leg.from.col},${leg.from.row} ` +
                `and ${result.stuckBefore.col},${result.stuckBefore.row}`];
        });
        parentPort.postMessage({ index, problems });
    });
} else {
    const numbered = levels.filter(level => !level.boss);
    test('there are five worlds of four levels, numbered in order, each ending with a boss', () => {
        assert.equal(worlds.length, 5);
        assert(all.slice(solo).every(level => level.coop));
        assert.deepEqual(numbered.map(level => level.id), Array.from({ length: 20 }, (_, i) => i + 1));
        assert.equal(new Set(levels.map(level => level.name)).size, 25);
        levels.forEach((level, i) => assert.equal(Boolean(level.boss), i % 5 === 4));
    });

    for (const level of numbered) {
        test(`${level.id} ${level.name}: starts, flags and finish have safe standing space`, () => {
            for (const spot of [level.spawnP1, level.spawnP2, ...level.revivalFlags, level.endFlag]) {
                const game = createHarness({ map: level.map, x: spot.col * 32 - 2, y: spot.row * 32 - 38 });
                game.step(40);
                const where = `${spot.col},${spot.row}`;
                assert.equal(game.player.alive, true, `hazard at ${where}`);
                assert.equal(game.player.bottom, spot.row * 32, `no floor at ${where}`);
                assert.equal(game.player.height, 38, `no headroom at ${where}`);
            }
            assert(level.revivalFlags.length >= 2, 'at least two checkpoints');
            assert(level.map.every(row => row.length === level.width && row.every(tile => tile <= TILE.GATE)));
        });
    }

    test('every stretch between flags, and every boss, can be finished with room for error', async () => {
        const queue = levels.map((_, i) => i), failures = [];
        await Promise.all(Array.from({ length: Math.min(4, availableParallelism()) }, () => new Promise((done, fail) => {
            const worker = new Worker(new URL(import.meta.url), { workerData });
            const next = () => queue.length ? worker.postMessage(queue.shift()) : worker.terminate().then(done);
            worker.on('error', fail);
            worker.on('message', ({ index, problems }) => {
                for (const problem of problems) failures.push(`${levels[index].id || 'Boss'} ${levels[index].name}: ${problem}`);
                next();
            });
            next();
        })));
        assert.deepEqual(failures, []);
    });
}
