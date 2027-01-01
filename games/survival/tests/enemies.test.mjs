import test from 'node:test';
import assert from 'node:assert/strict';
import { BOSSES, KINDS, hazardHits, makeBoss, makeEnemy, shieldBlocks, stepBoss, stepEnemy, waveRoster } from '../enemies.mjs';

const world = (extra = {}) => {
    const log = { shots: [], spawned: [], hazards: [] };
    return { log, W: 800, H: 600, wave: 6, random: () => .5, player: { x: 400, y: 300, vx: 0, vy: 0, size: 15 },
        shot: (...a) => log.shots.push(a), spawn: (...a) => log.spawned.push(a), hazard: h => log.hazards.push(h), ...extra };
};
test('each new enemy is certain to appear in its first wave, and bosses come alone', () => {
    for (const [kind, k] of Object.entries(KINDS)) if (k.from < 99) assert.ok(waveRoster(k.from, () => 0).includes(kind), kind);
    assert.deepEqual(waveRoster(5), ['boss']); assert.deepEqual(waveRoster(10), ['boss']);
});
test('a stalker warns before it shoots and aims at the player', () => {
    const arena = world(), e = makeEnemy('stalker', 3, 200, 300, () => 0); let warned = false;
    for (let i = 0; i < 600 && !arena.log.shots.length; i++) { stepEnemy(e, arena, 1 / 120); warned ||= e.tell > .5; }
    assert.ok(warned); const [x, y, angle] = arena.log.shots[0];
    assert.ok(Math.abs(angle - Math.atan2(300 - y, 400 - x)) < .15);
});
test('a wasp stops to warn, then lunges in the direction it showed', () => {
    const arena = world(), e = makeEnemy('wasp', 3, 250, 300, () => 0);
    while (e.mode !== 'aim') stepEnemy(e, arena, 1 / 120);
    const x = e.x; for (let i = 0; i < 30; i++) stepEnemy(e, arena, 1 / 120); assert.equal(e.x, x);
    while (e.mode !== 'lunge') stepEnemy(e, arena, 1 / 120);
    const shown = e.angle; arena.player.y = 0; stepEnemy(e, arena, 1 / 120); assert.equal(e.angle, shown);
});
test('a warden shield stops shots from the front only, until it breaks', () => {
    const e = { angle: 0, shield: 50 };
    assert.equal(shieldBlocks(e, { dx: -1, dy: 0 }), true); assert.equal(shieldBlocks(e, { dx: 1, dy: 0 }), false);
    e.shield = 0; assert.equal(shieldBlocks(e, { dx: -1, dy: 0 }), false);
});
test('every boss uses all its attacks, stays in the arena and keeps going in any shape of screen', () => {
    for (const [i, boss] of BOSSES.entries()) for (const [W, H] of [[800, 600], [485, 989], [1073, 447]]) {
        const arena = world({ W, H, player: { x: W / 2, y: H * .8, vx: 0, vy: 0, size: 15 } }), e = makeBoss((i + 1) * 5, W), seen = new Set();
        e.health = e.maxHealth * .4;
        for (let n = 0; n < 120 * 45; n++) { stepBoss(e, arena, 1 / 120); seen.add(e.mode); if (!e.entering) assert.ok(e.x >= e.size && e.x <= W - e.size && e.y >= e.size && e.y <= H - e.size); }
        for (const attack of boss.attacks) assert.ok(seen.has(attack), boss.name + ' ' + attack);
    }
});
test('beams and blasts are harmless until their warning ends', () => {
    const player = { x: 300, y: 100, size: 15 }, owner = { x: 100, y: 100 };
    const beam = { type: 'beam', owner, angle: 0, width: 30, warn: 1, age: .9 };
    assert.equal(hazardHits(beam, player), false); beam.age = 1.1; assert.equal(hazardHits(beam, player), true);
    assert.equal(hazardHits(beam, { ...player, x: 20 }), false); assert.equal(hazardHits(beam, { ...player, y: 150 }), false);
});
