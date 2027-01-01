import test from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, chainFrom, makeArsenal, offer, shipStats, stepArsenal } from '../upgrades.mjs';

const world = (enemies = []) => {
    const log = { strikes: [], blasts: [], bolts: [], cuts: 0 };
    return { log, enemies, W: 800, H: 600, random: () => 0, power: 1, player: { x: 400, y: 300, heading: 0 },
        strike: (e, d) => log.strikes.push([e, d]), blast: (...a) => log.blasts.push(a), bolt: (...a) => log.bolts.push(a), cutShots: () => log.cuts++ };
};
const foe = (x, y) => ({ x, y, size: 15, spawnTime: 0 });
const run = (owned, w, seconds, a = makeArsenal()) => { for (let i = 0; i < seconds * 120; i++) stepArsenal(a, owned, w, 1 / 120); return a; };

test('offers are always different, never maxed, and start with a new weapon', () => {
    for (let i = 0; i < 200; i++) {
        const first = offer({}); assert.equal(new Set(first).size, 3);
        assert.ok(['missiles', 'laser', 'drone', 'blades'].includes(first[0]));
        const later = offer({ split: UPGRADES.split.max, laser: 2 });
        assert.equal(new Set(later).size, 3); assert.ok(!later.includes('split'));
    }
    const all = Object.fromEntries(Object.entries(UPGRADES).map(([id, u]) => [id, u.max]));
    assert.deepEqual(offer(all), ['overdrive']);
});
test('every upgrade describes each of its levels', () => {
    for (const u of Object.values(UPGRADES)) for (let n = 1; n <= u.max; n++) assert.ok(u.text(n).length > 5);
});
test('ship upgrades change the ship', () => {
    const plain = shipStats({}), better = shipStats({ cannon: 1, rapid: 1, hull: 2, engine: 1, overdrive: 1 });
    assert.ok(better.damage > plain.damage && better.fireRate < plain.fireRate && better.speed > plain.speed && better.dashTime < plain.dashTime);
    assert.equal(better.maxHealth, 150); assert.equal(better.power, 1.1);
});
test('missiles find a target behind the ship and explode on it', () => {
    const w = world([foe(150, 300)]); run({ missiles: 1 }, w, 3);
    assert.ok(w.log.blasts.length); assert.ok(Math.hypot(w.log.blasts[0][0] - 150, w.log.blasts[0][1] - 300) < 30);
});
test('the laser strikes everything in line and nothing else', () => {
    const near = foe(500, 300), far = foe(700, 300), aside = foe(500, 480), behind = foe(200, 300), w = world([near, far, aside, behind]);
    run({ laser: 1 }, w, 2); const hit = w.log.strikes.map(s => s[0]);
    assert.deepEqual(hit, [near, far]);
});
test('drones shoot, blades cut and have a pause between cuts, and nothing touches arriving enemies', () => {
    const w = world([foe(462, 300)]); run({ drone: 2, blades: 3 }, w, 1);
    assert.ok(w.log.bolts.length >= 2); assert.ok(w.log.cuts > 0); assert.ok(w.log.strikes.length > 0 && w.log.strikes.length <= 4);
    const arriving = world([{ ...foe(462, 300), spawnTime: .5 }]); run({ drone: 1, blades: 1, laser: 1, missiles: 1 }, arriving, 2);
    assert.equal(arriving.log.strikes.length + arriving.log.bolts.length + arriving.log.blasts.length, 0);
});
test('lightning leaps between nearby enemies without returning', () => {
    const a = foe(100, 100), b = foe(180, 100), c = foe(260, 100), w = world([a, b, c]); w.random = () => 0;
    chainFrom(makeArsenal(), { chain: 2 }, a, w); assert.deepEqual(w.log.strikes.map(s => s[0]), [b, c]);
});
