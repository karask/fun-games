// Everything the ship can gain during a run. Rules only: no drawing, no page access.
const TAU = Math.PI * 2;
// `text` describes what the next level brings.
export const UPGRADES = {
    cannon: { name: 'Plasma Cannon', max: 6, type: 'weapon', color: '#5ff5ea', text: () => '+30% bolt damage' },
    rapid: { name: 'Overclock', max: 5, type: 'weapon', color: '#ffe14d', text: () => '+15% fire rate' },
    split: { name: 'Split Shot', max: 3, type: 'weapon', color: '#a99bff', text: () => 'One more bolt in every shot' },
    pierce: { name: 'Piercing Rounds', max: 3, type: 'weapon', color: '#9fd0ff', text: () => 'Bolts pass through one more enemy' },
    missiles: { name: 'Homing Missiles', max: 5, type: 'weapon', color: '#ff8a4d', text: n => n === 1 ? 'Launches a missile that seeks and explodes' : n % 2 ? 'One more missile, bigger blasts' : 'Stronger missiles, faster launches' },
    laser: { name: 'Lance Laser', max: 5, type: 'weapon', color: '#ff4f8a', text: n => n === 1 ? 'A beam burns through everything in line' : 'Stronger beam, shorter recharge' },
    drone: { name: 'Wing Drone', max: 3, type: 'weapon', color: '#63f5a0', text: n => n === 1 ? 'A drone flies with you and shoots' : 'One more drone, and better guns' },
    blades: { name: 'Plasma Blades', max: 4, type: 'weapon', color: '#d98bff', text: n => n === 1 ? 'Two blades circle the ship' : n === 3 ? 'One more blade; blades cut enemy shots' : 'One more blade, sharper edges' },
    chain: { name: 'Chain Lightning', max: 4, type: 'weapon', color: '#7db8ff', text: n => n === 1 ? 'Some hits leap to nearby enemies' : 'Leaps more often, further and harder' },
    nova: { name: 'Dash Nova', max: 3, type: 'weapon', color: '#ff6fd0', text: n => n === 1 ? 'Dashing blasts enemies and wipes out shots' : 'Bigger, stronger blast' },
    shield: { name: 'Energy Shield', max: 3, type: 'ship', color: '#5aa2ff', text: n => n === 1 ? 'Absorbs one hit, then recharges in 16 seconds' : `Recharges in ${20 - n * 4} seconds` },
    hull: { name: 'Reinforced Hull', max: 4, type: 'ship', color: '#ff7b93', text: () => '+25 maximum hull, and repairs 40' },
    repair: { name: 'Nanobots', max: 3, type: 'ship', color: '#8dff9a', text: n => `Repairs ${(n * .5).toFixed(1)} hull every second` },
    engine: { name: 'Ion Thrusters', max: 3, type: 'ship', color: '#3ea8ff', text: () => '+8% speed, dash recharges 18% faster' },
    salvage: { name: 'Salvage Magnet', max: 2, type: 'ship', color: '#ffc46b', text: () => 'Pickups come from further away and drop more often' }
};
// Offered only when nothing else is left.
export const OVERDRIVE = { name: 'Overdrive', max: Infinity, type: 'weapon', color: '#ffffff', text: () => '+10% to all damage, and repairs 20' };
export const upgradeInfo = id => UPGRADES[id] || OVERDRIVE;

/** Three different offers. The first choice of a run always includes a new weapon. */
export function offer(owned, random = Math.random, first = !Object.keys(owned).length) {
    const open = Object.keys(UPGRADES).filter(id => (owned[id] || 0) < UPGRADES[id].max);
    const picks = [];
    const take = list => { if (list.length) { const id = list[Math.floor(random() * list.length)]; picks.push(id); open.splice(open.indexOf(id), 1); } };
    if (first) take(['missiles', 'laser', 'drone', 'blades'].filter(id => !owned[id]));
    // What the ship already has comes up more often, so a plan can work out.
    while (picks.length < 3 && open.length) take(open.flatMap(id => owned[id] ? [id, id] : [id]));
    while (picks.length < 3) picks.push('overdrive');
    return [...new Set(picks)];
}

/** `ship` may scale the hull, speed, dash time, bolt damage and time between shots. */
export function shipStats(owned, ship = {}) {
    const { hull = 1, speed = 1, dash = 1, damage = 1, fireRate = 1 } = ship;
    const n = id => owned[id] || 0;
    return {
        power: 1 + n('overdrive') * .1, damage: 25 * damage * (1 + n('cannon') * .3), fireRate: .2 * fireRate * .87 ** n('rapid'),
        bolts: 1 + n('split'), pierce: n('pierce'), maxHealth: Math.round(100 * hull) + n('hull') * 25, repair: n('repair') * .5,
        speed: 250 * speed * (1 + n('engine') * .08), dashTime: 2 * dash * .82 ** n('engine'),
        magnet: 90 + n('salvage') * 80, drops: .09 + n('salvage') * .04
    };
}

export const makeArsenal = () => ({ missiles: [], beams: [], arcs: [], drones: [], blades: [], bladeAngle: 0,
    missileWait: 1, laserWait: 1.5, shieldUp: false, shieldWait: 0 });

/**
 * Runs the automatic weapons. `world` offers { player, enemies, W, H, random, power,
 * strike(enemy, damage), blast(x, y, radius, damage), bolt(x, y, angle, damage), cutShots(x, y, radius) }.
 */
export function stepArsenal(a, owned, world, dt) {
    const n = id => owned[id] || 0, { player, random, power } = world;
    const targets = () => world.enemies.filter(e => !(e.spawnTime > 0) && !e.entering);
    const near = (x, y, list = targets()) => list.reduce((best, e) => {
        const d = Math.hypot(e.x - x, e.y - y) - e.size; return !best || d < best.d ? { e, d } : best; }, null)?.e;

    if (n('missiles')) {
        a.missileWait -= dt;
        const list = a.missileWait <= 0 ? targets() : [];
        if (list.length) {
            a.missileWait = 2.3 - n('missiles') * .18;
            for (let i = 0, count = Math.ceil(n('missiles') / 2); i < count; i++) {
                const side = i % 2 ? 1 : -1;
                a.missiles.push({ x: player.x, y: player.y, angle: (player.heading || 0) + side * (1.9 + i * .2), speed: 150, age: 0, target: list[Math.floor(random() * list.length)] });
            }
        }
    }
    for (const m of a.missiles) {
        m.age += dt; m.speed = Math.min(470, m.speed + 520 * dt);
        if (!world.enemies.includes(m.target)) m.target = near(m.x, m.y);
        if (m.target) {
            const gap = Math.atan2(m.target.y - m.y, m.target.x - m.x) - m.angle, turn = Math.atan2(Math.sin(gap), Math.cos(gap));
            m.angle += Math.max(-8 * dt, Math.min(8 * dt, turn));
        }
        m.x += Math.cos(m.angle) * m.speed * dt; m.y += Math.sin(m.angle) * m.speed * dt;
        const hit = targets().some(e => Math.hypot(e.x - m.x, e.y - m.y) < e.size + 7);
        if (hit || m.age > 3.5) { m.done = true; world.blast(m.x, m.y, 44 + n('missiles') * 5, (34 + n('missiles') * 14) * power); }
    }
    a.missiles = a.missiles.filter(m => !m.done);

    if (n('laser')) {
        a.laserWait -= dt;
        const target = a.laserWait <= 0 && near(player.x, player.y);
        if (target) {
            a.laserWait = 3.6 - n('laser') * .35;
            const angle = Math.atan2(target.y - player.y, target.x - player.x), c = Math.cos(angle), s = Math.sin(angle);
            a.beams.push({ angle, life: .28, maxLife: .28, width: 9 + n('laser') * 2 });
            for (const e of targets()) {
                const dx = e.x - player.x, dy = e.y - player.y;
                if (dx * c + dy * s > 0 && Math.abs(dy * c - dx * s) < e.size + 8) world.strike(e, (45 + n('laser') * 32) * power);
            }
        }
    }
    for (const b of a.beams) b.life -= dt;
    a.beams = a.beams.filter(b => b.life > 0);
    for (const arc of a.arcs) arc.life -= dt;
    a.arcs = a.arcs.filter(arc => arc.life > 0);

    while (a.drones.length < n('drone')) a.drones.push({ x: player.x, y: player.y, angle: 0, wait: .4 * a.drones.length, spin: a.drones.length * TAU / 3 });
    for (const d of a.drones) {
        d.spin += dt * .9;
        const ease = 1 - Math.exp(-7 * dt);
        d.x += (player.x + Math.cos(d.spin) * 50 - d.x) * ease; d.y += (player.y + Math.sin(d.spin) * 50 - d.y) * ease;
        const target = near(d.x, d.y);
        d.wait -= dt;
        if (!target) continue;
        d.angle = Math.atan2(target.y - d.y, target.x - d.x);
        if (d.wait <= 0) { d.wait = .55; world.bolt(d.x, d.y, d.angle, (11 + n('drone') * 5) * power); }
    }

    const count = n('blades') ? n('blades') + 1 : 0;
    a.bladeAngle += dt * 3.4; a.blades = [];
    for (let i = 0; i < count; i++) {
        const angle = a.bladeAngle + i / count * TAU, blade = { x: player.x + Math.cos(angle) * 62, y: player.y + Math.sin(angle) * 62, angle };
        a.blades.push(blade);
        if (n('blades') >= 3) world.cutShots(blade.x, blade.y, 15);
        for (const e of targets()) if (!(e.bladeWait > 0) && Math.hypot(e.x - blade.x, e.y - blade.y) < e.size + 14) {
            e.bladeWait = .32; world.strike(e, (18 + n('blades') * 9) * power);
        }
    }
    if (count) for (const e of world.enemies) e.bladeWait = Math.max(0, (e.bladeWait || 0) - dt);

    if (n('shield') && !a.shieldUp) {
        a.shieldWait -= dt;
        if (a.shieldWait <= 0) a.shieldUp = true;
    }
}

/** A bolt hit may jump on to other enemies close by. */
export function chainFrom(a, owned, enemy, world) {
    const level = owned.chain || 0;
    if (!level || world.random() > .16 + level * .07) return;
    let from = enemy; const reached = new Set([enemy]);
    for (let i = 0; i < 1 + level; i++) {
        const next = world.enemies.filter(e => !reached.has(e) && !(e.spawnTime > 0) && !e.entering && Math.hypot(e.x - from.x, e.y - from.y) < 110 + level * 20)
            .sort((p, q) => Math.hypot(p.x - from.x, p.y - from.y) - Math.hypot(q.x - from.x, q.y - from.y))[0];
        if (!next) return;
        a.arcs.push({ x1: from.x, y1: from.y, x2: next.x, y2: next.y, life: .2, maxLife: .2 });
        reached.add(next); world.strike(next, (14 + level * 9) * world.power); from = next;
    }
}
