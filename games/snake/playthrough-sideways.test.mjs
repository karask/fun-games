import assert from 'node:assert/strict';
import test from 'node:test';
import { LEVELS } from './levels.js';
import { autoplay } from './autoplay.mjs';

for (const level of LEVELS) test(`${level.name} is won by an automatic player, sideways`, () => {
    const result = autoplay(level, 7 + level.index, { upright: false });
    assert.ok(result.won, JSON.stringify(result));
});
