import test from 'node:test';
import assert from 'node:assert/strict';
import { levels } from '../levels.js';
import { finishLeg } from './route-finder.mjs';

const together = levels.filter(level => level.coop);

test('there are three levels for two players', () => assert.equal(together.length, 3));

for (const level of together) {
    test(`${level.name}: every crossing works while a partner holds the plate`, () => {
        for (const [from, to, held] of level.steps) {
            const result = finishLeg(level, { from, stops: [{ ...to, rest: true }] }, { strength: 0.95, hazardMargin: 2, held });
            assert(result.found, `${from.col},${from.row} to ${to.col},${to.row}: stuck near ${result.nearest}`);
        }
    });

    test(`${level.name}: a crossing that needs a partner cannot be made alone`, () => {
        for (const [from, to, held] of level.steps) {
            if (!held.length) continue;
            const result = finishLeg(level, { from, stops: [{ ...to, rest: true }] }, { limit: 6000 });
            assert(!result.found, `${from.col},${from.row} to ${to.col},${to.row} was made alone`);
        }
    });
}
