// Explores every level completely, and a sample of endless streets, several at
// a time.
import test from 'node:test';
import assert from 'node:assert/strict';
import { availableParallelism } from 'node:os';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { LEVELS } from '../levels.mjs';
import { endlessStreet } from '../run.mjs';
import { explore } from './routes.mjs';

// A repeatable stand-in for Math.random.
const seeded = seed => () => {
    seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917 | 0;
    return ((seed ^ (seed >>> 13)) >>> 0) / 4294967296;
};

if (!isMainThread) {
    const { level, seed } = workerData;
    const { found, full, traps, crates } = explore(level !== undefined ? LEVELS[level].make() : endlessStreet(seeded(seed), seed % 8));
    parentPort.postMessage({ found: Object.keys(found).sort(), full, traps, crates });
} else {
    const explored = what => new Promise((resolve, reject) => {
        new Worker(new URL(import.meta.url), { workerData: what }).once('message', resolve).once('error', reject);
    });
    test('levels', { concurrency: Math.min(4, availableParallelism()) }, async t => {
        await Promise.all(LEVELS.map(({ name, boss }, i) => t.test(`${i + 1}. ${name}: everything can be reached and nothing traps the dog`, async () => {
            const { found, full, traps, crates } = await explored({ level: i });
            assert.equal(crates, 0, 'every crate can be broken');
            assert.ok(!full, 'the whole level was searched');
            assert.deepEqual(found, boss ? ['hobo', 'hydrant'] : ['bone0', 'bone1', 'bone2', 'hobo', 'hydrant', 'news']);
            assert.deepEqual(traps, []);
        })));
    });
    test('endless streets', { concurrency: Math.min(4, availableParallelism()) }, async t => {
        await Promise.all(Array.from({ length: 24 }, (_, seed) => t.test(`street ${seed} can be finished`, async () => {
            const { found, full, traps } = await explored({ seed });
            assert.ok(!full);
            assert.deepEqual(found, ['hobo', 'news']);
            assert.deepEqual(traps, []);
        })));
    });
}
