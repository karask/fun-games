import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Combos, starsFor, countStars } from './combos.mjs';
import { SKINS, opensAt } from './skins.mjs';
import { FOES } from './foes.mjs';
import { Tour } from './progress.mjs';
import { PongMatch } from './engine.mjs';

const hit = (side = 0, more = {}) => ({ type: 'hit', side, x: 0, y: 0, smash: false, curve: 0, offset: 0, ...more });

test('a combo grows with each return, raises the points and ends with a lost ball', () => {
    const combos = new Combos();
    for (let i = 0; i < 3; i++) combos.read([hit()]);
    assert.equal(combos.points[0], 30);
    assert.deepEqual(combos.read([hit()]).map(trick => trick.text), ['×2']);
    assert.equal(combos.points[0], 50);
    combos.read([{ type: 'point', side: 0 }]); assert.equal(combos.now[0], 4); assert.equal(combos.points[0], 250);
    combos.read([{ type: 'point', side: 1 }]); assert.deepEqual([combos.now[0], combos.best[0]], [0, 4]);
});

test('smashes, curves and corner shots are named tricks', () => {
    const combos = new Combos(), name = more => combos.read([hit(0, more)])[0]?.text;
    assert.deepEqual([name({ smash: true }), name({ curve: -400 }), name({ offset: .9 })], ['Smash', 'Curve', 'Corner']);
    assert.equal(combos.read([hit(1)]).length, 0);
});

test('the engine reports what combos need', () => {
    const match = new PongMatch(() => .5); match.start({ mode: 'versus' }); match.phase = 'playing';
    Object.assign(match.ball, { x: 46, y: 280, vx: -360, vy: 0 });
    for (let i = 0; i < 5 && !match.events.length; i++) match.step([]);
    assert.ok(match.events[0].offset > .6);
});

test('stars are kept from match to match, and old progress has its first star', () => {
    const data = {}, storage = { getItem: key => data[key] ?? null, setItem: (key, value) => { data[key] = value; } };
    const combos = new Combos(); combos.best[0] = 10;
    assert.equal(starsFor({ winner: 1, scores: [2, 5] }, combos), 4);
    assert.equal(starsFor({ winner: 0, scores: [5, 2] }, new Combos()), 3);
    data.fun_games_pong_tour = JSON.stringify({ beaten: ['pip'], losses: {} });
    const tour = new Tour(storage); assert.equal(tour.total, 1);
    tour.record(FOES[1], false, 4); tour.record(FOES[1], true, 1);
    assert.equal(countStars(new Tour(storage).starsOf(FOES[1])), 2);
    assert.ok(new Tour(storage).beaten.has('dash'));
});

test('paddles open in order, the first at once and the last within reach', () => {
    assert.ok(opensAt(SKINS[0], 0)); assert.equal(new Set(SKINS.map(skin => skin.id)).size, SKINS.length);
    SKINS.reduce((before, skin) => { assert.ok(skin.stars > before.stars); return skin; });
    assert.ok(SKINS.at(-1).stars <= FOES.length * 3);
});
