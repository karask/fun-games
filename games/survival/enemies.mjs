// What each enemy is and how it behaves. No drawing and no page access, so it can be tested alone.
// `arena` gives the surroundings: { player, W, H, wave, random, shot(), spawn(), hazard() }.
const TAU = Math.PI * 2;
export const BOSS_EVERY = 5;
export const turnToward = (from, to, step) => {
    const gap = Math.atan2(Math.sin(to - from), Math.cos(to - from));
    return from + Math.max(-step, Math.min(step, gap));
};
const clamp = (v, low, high) => Math.max(low, Math.min(high, v));

// Enemies toughen without limit, because the ship keeps gaining upgrades too.
export const toughness = wave => 1 + (wave - 1) * .1 + (wave - 1) ** 2 * .012 + Math.max(0, wave - 12) ** 2 * .035;
export const harm = (base, wave) => Math.round(base * (1 + Math.max(0, wave - 10) * .05));
// `from` is the first wave a kind appears in; `health` and `shield` are for toughness 1.
export const KINDS = {
    mauler: { from: 1, weight: 5, size: 18, damage: 15, score: 10, health: 65, speed: w => Math.min(175, 110 + w * 6) },
    stalker: { from: 2, weight: 3, size: 17, damage: 12, score: 20, health: 50, speed: w => Math.min(135, 95 + w * 3) },
    wasp: { from: 3, weight: 3, size: 12, damage: 15, score: 20, health: 40, speed: w => Math.min(210, 150 + w * 5) },
    brood: { from: 4, weight: 2, size: 21, damage: 15, score: 20, health: 65, speed: w => Math.min(125, 80 + w * 3) },
    mite: { from: Infinity, size: 9, damage: 8, score: 5, health: 20, speed: w => Math.min(215, 160 + w * 4) },
    warden: { from: 6, weight: 2, size: 20, damage: 18, score: 40, health: 65, speed: w => Math.min(95, 62 + w * 2), shield: 55 }
};

export function makeEnemy(kind, wave, x, y, random = Math.random) {
    const k = KINDS[kind], health = Math.round(k.health * toughness(wave)), shield = Math.round((k.shield || 0) * toughness(wave));
    return { kind, x, y, size: k.size, damage: harm(k.damage, wave), scoreValue: k.score, speed: k.speed(wave),
        health, maxHealth: health, shield, maxShield: shield,
        angle: 0, clock: 1 + random() * 1.4, mode: 'move', tell: 0, side: random() < .5 ? -1 : 1,
        spawnTime: .65, hitFlash: 0, shieldFlash: 0, phase: random() };
}

/** The enemies of one wave in order of arrival. Each new kind is sure to show up in its first wave. */
export function waveRoster(wave, random = Math.random) {
    if (wave % BOSS_EVERY === 0) return ['boss'];
    const open = Object.entries(KINDS).filter(([, k]) => k.from <= wave);
    const total = open.reduce((sum, [, k]) => sum + k.weight, 0);
    const roster = Array.from({ length: Math.min(50, Math.round(13 + wave * 2.2)) }, () => {
        let pick = random() * total;
        for (const [kind, k] of open) if ((pick -= k.weight) < 0) return kind;
        return 'mauler';
    });
    open.filter(([, k]) => k.from === wave).forEach(([kind], i) => { roster[2 + i * 3] = kind; });
    return roster;
}
export const spawnDelay = wave => Math.max(.4, 1.2 - wave * .05);
export const crowdLimit = wave => Math.min(26, 7 + Math.floor(wave * .7));

/** A raised shield stops shots that come at its front. */
export function shieldBlocks(e, bullet) {
    if (!(e.shield > 0)) return false;
    const incoming = Math.atan2(-bullet.dy, -bullet.dx) - e.angle;
    return Math.cos(incoming) > Math.cos(1.15);
}

export function stepEnemy(e, arena, dt) {
    const { player, W, H } = arena;
    const dx = player.x - e.x, dy = player.y - e.y, distance = Math.hypot(dx, dy) || 1, toPlayer = Math.atan2(dy, dx);
    const move = (angle, speed) => { e.x += Math.cos(angle) * speed * dt; e.y += Math.sin(angle) * speed * dt; };
    const inside = e.x > 0 && e.x < W && e.y > 0 && e.y < H;
    e.clock -= dt;
    if (e.kind === 'stalker') {
        // Keeps its distance, circles, and spits at the player.
        e.angle = turnToward(e.angle, toPlayer, 5 * dt);
        if (e.mode === 'aim') {
            e.tell = 1 - Math.max(0, e.clock) / .5;
            if (e.clock <= 0) {
                arena.shot(e.x + Math.cos(toPlayer) * e.size, e.y + Math.sin(toPlayer) * e.size, toPlayer, Math.min(270, 175 + arena.wave * 6), harm(10, arena.wave));
                e.mode = 'move'; e.tell = 0; e.clock = Math.max(1.5, 2.9 - arena.wave * .07);
            }
            return;
        }
        const range = Math.min(210, Math.min(W, H) * .38);
        move(!inside || distance > range + 30 ? toPlayer : distance < range - 30 ? toPlayer + Math.PI : toPlayer + e.side * Math.PI / 2, e.speed);
        if (inside) {
            e.x = clamp(e.x, e.size, W - e.size); e.y = clamp(e.y, e.size, H - e.size);
            if (e.clock <= 0) { e.mode = 'aim'; e.clock = .5; }
        }
    } else if (e.kind === 'wasp') {
        // Closes in, hangs still for a moment, then lunges in a straight line.
        if (e.mode === 'aim') {
            e.tell = 1 - Math.max(0, e.clock) / .5;
            if (e.clock > .15) e.angle = turnToward(e.angle, toPlayer, 6 * dt);
            if (e.clock <= 0) { e.mode = 'lunge'; e.clock = .5; e.tell = 0; }
        } else if (e.mode === 'lunge') {
            move(e.angle, 540);
            if (e.clock <= 0) { e.mode = 'move'; e.clock = 1.3; }
        } else {
            e.angle = turnToward(e.angle, toPlayer, 7 * dt);
            move(e.angle, e.speed);
            if (inside && e.clock <= 0 && distance < 230) { e.mode = 'aim'; e.clock = .5; }
        }
    } else if (e.kind === 'warden') {
        // Turns slowly, so its open back can be reached.
        e.angle = turnToward(e.angle, toPlayer, 1.15 * dt);
        move(toPlayer, e.speed);
    } else {
        e.angle = toPlayer;
        move(toPlayer, Math.min(e.speed, distance / dt));
    }
}

/** Keep a crowd from stacking into one spot. */
export function spread(enemies, dt) {
    for (let i = 0; i < enemies.length; i++) for (let j = i + 1; j < enemies.length; j++) {
        const a = enemies[i], b = enemies[j];
        if (a.spawnTime > 0 || b.spawnTime > 0 || a.mode === 'lunge' || b.mode === 'lunge') continue;
        const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy), gap = (a.size + b.size) * .95 - distance;
        if (gap <= 0 || distance === 0) continue;
        const push = Math.min(gap, 90 * dt) / distance / 2;
        if (!a.boss) { a.x -= dx * push * (b.boss ? 2 : 1); a.y -= dy * push * (b.boss ? 2 : 1); }
        if (!b.boss) { b.x += dx * push * (a.boss ? 2 : 1); b.y += dy * push * (a.boss ? 2 : 1); }
    }
}

// One boss guards each region of space. Attacks repeat in order; below half health they come faster.
export const BOSSES = [
    { kind: 'queen', name: 'THE HIVE QUEEN', color: '#ffb44a', size: 46, health: 1050, speed: 75, minion: 'wasp', attacks: ['fan', 'charge', 'summon', 'ring'] },
    { kind: 'oracle', name: 'THE ALL-SEEING', color: '#c77bff', size: 48, health: 1150, speed: 55, minion: 'stalker', attacks: ['spiral', 'beam', 'fan', 'summon'] },
    { kind: 'colossus', name: 'THE MAGMA COLOSSUS', color: '#ff7a3c', size: 54, health: 1250, speed: 50, minion: 'mauler', attacks: ['mortar', 'charge', 'ring', 'mortar', 'summon'] },
    { kind: 'hydra', name: 'THE VENOM HYDRA', color: '#a8f03c', size: 50, health: 1250, speed: 60, minion: 'brood', attacks: ['fan', 'spiral', 'summon', 'mortar', 'ring'] },
    { kind: 'emperor', name: 'THE RIFT EMPEROR', color: '#ff4f7b', size: 52, health: 1350, speed: 80, minion: 'warden', attacks: ['beam', 'charge', 'spiral', 'mortar', 'summon', 'ring'] }
];
export function makeBoss(wave, W) {
    const number = Math.max(1, Math.round(wave / BOSS_EVERY)) - 1, boss = BOSSES[number % BOSSES.length];
    const round = Math.floor(number / BOSSES.length), health = Math.round(boss.health * toughness(wave));
    return { ...boss, boss: true, x: W / 2, y: -boss.size * 1.6, health, maxHealth: health, shield: 0,
        damage: harm(15 + number * 2, wave), number, scoreValue: 300 + number * 100, angle: Math.PI / 2, mode: 'enter', clock: 0, turn: -1,
        fired: 0, tell: 0, spawnTime: 0, entering: true, hitFlash: 0, shieldFlash: 0, phase: 0, round };
}

// Later bosses fire faster and hit harder.
const pace = (e, base) => base + Math.min(8, e.number) * 11;
const sting = e => 8 + e.number * 2;

// Shots leave from the boss's edge, not from under it.
const burst = (e, arena, angle, speed) => arena.shot(e.x + Math.cos(angle) * e.size * .8, e.y + Math.sin(angle) * e.size * .8, angle, speed, sting(e));

// Each attack gets its running time `t` and whether the boss is angry. It returns true when it is over.
const ATTACKS = {
    ring(e, arena, t, angry) {
        e.tell = Math.min(1, t / .6);
        const shots = (angry ? 15 : 12) + Math.min(6, e.number);
        while (e.fired < 3 && t > .6 + e.fired * .6) {
            for (let i = 0; i < shots; i++) burst(e, arena, (i + e.fired * .5) / shots * TAU, pace(e, 135));
            e.fired++;
        }
        return e.fired >= 3;
    },
    fan(e, arena, t, angry) {
        const volleys = angry ? 5 : 4;
        while (e.fired < volleys && t > .4 + e.fired * .42) {
            const shots = e.fired % 2 ? 4 : 5;
            for (let i = 0; i < shots; i++) arena.shot(e.x + Math.cos(e.angle) * e.size * .8, e.y + Math.sin(e.angle) * e.size * .8, e.angle + (i - (shots - 1) / 2) * .22, pace(e, 190), sting(e));
            e.fired++;
        }
        return e.fired >= volleys;
    },
    spiral(e, arena, t, angry) {
        e.tell = Math.min(1, t / .5);
        while (e.fired < 30 && t > .5 + e.fired * .09) {
            const arms = angry ? 4 : 3;
            for (let i = 0; i < arms; i++) burst(e, arena, e.turnStart + e.fired * .21 * e.turnSide + i / arms * TAU, pace(e, 140));
            e.fired++;
        }
        return e.fired >= 30;
    },
    charge(e, arena, t, angry) {
        const one = 1.45, lunge = Math.floor(t / one), part = t - lunge * one;
        if (lunge >= (angry ? 3 : 2)) return true;
        e.lane = part < .75; e.tell = e.lane ? part / .75 : 0;
        if (part < .6) e.angle = turnToward(e.angle, Math.atan2(arena.player.y - e.y, arena.player.x - e.x), 8 * arena.dt);
        else if (part > .75 && part < 1.25) { e.x += Math.cos(e.angle) * 620 * arena.dt; e.y += Math.sin(e.angle) * 620 * arena.dt; }
        return false;
    },
    summon(e, arena, t, angry) {
        e.tell = Math.min(1, t / .6);
        if (t < .6) return false;
        for (let i = 0, count = angry ? 4 : 3; i < count; i++) {
            const a = i / count * TAU + e.angle;
            arena.spawn(e.minion, clamp(e.x + Math.cos(a) * 95, 30, arena.W - 30), clamp(e.y + Math.sin(a) * 95, 30, arena.H - 30));
        }
        return true;
    },
    mortar(e, arena, t, angry) {
        const count = angry ? 9 : 6, { player } = arena;
        while (e.fired < count && t > .2 + e.fired * .24) {
            // Every other shell leads the player; the rest close off the way out.
            const near = e.fired % 2 === 0, a = arena.random() * TAU, d = near ? 20 : 70 + arena.random() * 80;
            arena.hazard({ type: 'blast', x: clamp(player.x + player.vx * (near ? .55 : 0) + Math.cos(a) * d, 20, arena.W - 20),
                y: clamp(player.y + player.vy * (near ? .55 : 0) + Math.sin(a) * d, 20, arena.H - 20), radius: 58, warn: 1, life: 1.15, damage: sting(e) + 5 });
            e.fired++;
        }
        return e.fired >= count;
    },
    beam(e, arena, t, angry) {
        if (!e.fired) {
            e.fired = 1;
            for (const side of angry ? [-.5, 0, .5] : [0]) arena.hazard({ type: 'beam', owner: e, angle: e.angle + side, width: 30, warn: .95, life: 1.6, damage: sting(e) + 7 });
        }
        e.tell = Math.min(1, t / .95); e.locked = true;
        if (t < 1.75) return false;
        e.locked = false;
        return true;
    }
};
export function stepBoss(e, arena, dt) {
    arena.dt = dt;
    const { player, W, H } = arena, dx = player.x - e.x, dy = player.y - e.y, distance = Math.hypot(dx, dy) || 1;
    e.clock += dt;
    if (e.entering) {
        e.y += (H * .24 + e.size * 1.6) / 1.8 * dt;
        if (e.clock >= 1.8) { e.entering = false; e.mode = 'rest'; e.clock = 0; }
        return;
    }
    const angry = e.health < e.maxHealth / 2;
    const charging = e.mode === 'charge';
    if (!charging && !e.locked) {
        e.angle = turnToward(e.angle, Math.atan2(dy, dx), 3.2 * dt);
        const wanted = Math.min(210, Math.min(W, H) * .4), approach = clamp((distance - wanted) / 60, -1, 1) * e.speed * (angry ? 1.3 : 1);
        e.x += (dx / distance * approach - dy / distance * e.speed * .35) * dt;
        e.y += (dy / distance * approach + dx / distance * e.speed * .35) * dt;
    }
    if (e.mode === 'rest') {
        if (e.clock >= (angry ? .55 : 1.1)) {
            e.turn = (e.turn + 1) % e.attacks.length;
            e.mode = e.attacks[e.turn]; e.clock = 0; e.fired = 0;
            e.turnStart = arena.random() * TAU; e.turnSide = arena.random() < .5 ? -1 : 1;
        }
    } else if (ATTACKS[e.mode](e, arena, e.clock, angry)) { e.mode = 'rest'; e.clock = 0; e.tell = 0; e.lane = false; }
    e.x = clamp(e.x, e.size, W - e.size); e.y = clamp(e.y, e.size, H - e.size);
}

/** Whether a blast or beam is touching the player right now. */
export function hazardHits(h, player) {
    if (h.age < h.warn) return false;
    if (h.type === 'blast') return Math.hypot(player.x - h.x, player.y - h.y) < h.radius + player.size * .6;
    const dx = player.x - h.owner.x, dy = player.y - h.owner.y, c = Math.cos(h.angle), s = Math.sin(h.angle);
    return dx * c + dy * s > 0 && Math.abs(dy * c - dx * s) < h.width / 2 + player.size * .6;
}
