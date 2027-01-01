// The five bosses: how they move, what they shoot and where a ball can hurt them.
// Nothing here draws or touches the page. Times are 60 Hz frames, sizes are arena units at scale 1.
const W = 800, TAU = Math.PI * 2;
export const BOSSES = {
    drone: { name: 'Skybreaker', hp: 12, every: 150, tip: 'Its bombs shrink your paddle. Dodge them, or hit them with the ball.' },
    kraken: { name: 'Inkmaw', hp: 12, every: 170, tip: 'It can only be hurt while its eye is open.' },
    titan: { name: 'Magma Titan', hp: 13, every: 220, tip: 'Get past its stone fists.' },
    cryo: { name: 'The Frozen Heart', hp: 14, every: 165, tip: 'Break the shards that circle it. They freeze back after a while.' },
    void: { name: 'The Singularity', hp: 18, every: 160, tip: 'It bends the path of the ball.' },
};
export const JAM_TIME = 210, DYING_TIME = 150;
const SHARD_BACK = 11 * 60;

export function createBoss(kind, scale = 1) {
    const { name } = BOSSES[kind], hp = Math.round(BOSSES[kind].hp * scale);
    const guards = kind === 'cryo' ? 4 : kind === 'void' ? 3 : kind === 'titan' ? 2 : 0;
    return {
        kind, name, hp, maxHp: hp, x: W / 2, y: 0, s: 1, t: 0, move: 0, shot: 200, flash: 0, charge: 0, dying: 0, open: 1, fade: 1, hurt: 0,
        guards: Array.from({ length: guards }, (_, i) => ({ i, hits: kind === 'cryo' ? 2 : Infinity, back: 0, flash: 0, x: 0, y: 0, r: 20 })),
    };
}
// 0 calm, 1 angry below 60% health, 2 furious below 30%.
export const rage = boss => boss.hp > boss.maxHp * .6 ? 0 : boss.hp > boss.maxHp * .3 ? 1 : 2;

export function placeBoss(boss, arena) {
    const k = (arena.ui - 1) / .9;
    boss.s = 1 + .5 * k;
    const t = boss.move / 60, reach = W / 2 - 120 * boss.s, homeY = arena.height * (.235 + .01 * k), deep = 16 * boss.s;
    const at = {
        drone: [Math.sin(t * .62) * reach, Math.sin(t * 1.24) * deep],
        kraken: [Math.sin(t * .4) * reach * .9, Math.sin(t * .93) * deep],
        titan: [Math.sin(t * .33) * reach * .55, Math.sin(t * .8) * deep * .4],
        cryo: [Math.sin(t * .5) * reach * .75, Math.sin(t * 1) * deep * .8],
        void: [boss.jump || 0, Math.sin(t * .7) * deep],
    }[boss.kind];
    boss.x = W / 2 + (boss.kind === 'void' ? at[0] * reach : at[0]); boss.y = homeY + at[1];
    for (const g of boss.guards) {
        if (boss.kind === 'titan') {
            const side = g.i ? 1 : -1, beat = Math.sin(t * 1.1 + g.i * 1.9);
            g.x = boss.x + side * (82 + beat * 22) * boss.s; g.y = boss.y + (46 + Math.sin(t * .8 + g.i * 2.4) * 26) * boss.s; g.r = 27 * boss.s;
        } else {
            const a = t * (boss.kind === 'cryo' ? .8 : -.95) + g.i / boss.guards.length * TAU, far = boss.kind === 'cryo' ? 92 : 104;
            g.x = boss.x + Math.cos(a) * far * boss.s; g.y = boss.y + Math.sin(a) * far * .82 * boss.s; g.r = (boss.kind === 'cryo' ? 17 : 15) * boss.s; g.angle = a;
        }
    }
}

// Circles that balls bounce off. Only the body loses health.
export function bossParts(boss) {
    if (boss.dying || boss.fade < .6) return [];
    const at = (x, y, r, kind = 'body') => ({ x: boss.x + x * boss.s, y: boss.y + y * boss.s, r: r * boss.s, kind });
    const body = {
        drone: [at(0, 0, 44), at(-62, 2, 24), at(62, 2, 24)],
        kraken: [at(0, -14, 50), at(0, 24, 36)],
        titan: [at(0, -14, 50), at(0, 28, 38)],
        cryo: [at(0, 0, 46)],
        void: [at(0, 0, 50)],
    }[boss.kind];
    return [...body, ...boss.guards.filter(g => g.hits > 0).map(g => ({ x: g.x, y: g.y, r: g.r, kind: 'guard', guard: g }))];
}

// Returns true when the hit did damage.
export function hurtBoss(boss, amount, part) {
    if (boss.dying) return false;
    if (part?.guard) {
        part.guard.flash = 8;
        if (part.guard.hits < Infinity && --part.guard.hits <= 0) { part.guard.hits = 0; part.guard.back = SHARD_BACK; }
        return false;
    }
    if (boss.open < .5) return false;
    boss.hp = Math.max(0, boss.hp - amount); boss.flash = 10; boss.hurt = 1;
    if (!boss.hp) boss.dying = DYING_TIME;
    return true;
}

// live: a ball is in play, so the boss may attack. Returns new shots.
export function updateBoss(boss, dt, { arena, live, paddleX, random = Math.random }) {
    boss.t += dt; boss.flash = Math.max(0, boss.flash - dt); boss.hurt = Math.max(0, boss.hurt - dt * .02);
    for (const g of boss.guards) {
        g.flash = Math.max(0, g.flash - dt);
        if (g.back > 0) { g.back = Math.max(0, g.back - dt); if (!g.back) g.hits = 2; }
    }
    if (boss.dying) { boss.dying = Math.max(1, boss.dying - dt); placeBoss(boss, arena); return []; }
    const level = rage(boss);
    boss.move += dt * (1 + level * .28);
    if (boss.kind === 'kraken') {
        // Open for about five seconds, closed for two.
        const wanted = boss.t % 430 < 310 ? 1 : 0;
        boss.open += Math.max(-.06 * dt, Math.min(.06 * dt, wanted - boss.open));
    }
    if (boss.kind === 'void' && level) {
        // It slips out of sight and returns somewhere else.
        boss.blink = (boss.blink || 0) + dt;
        const phase = boss.blink % (level > 1 ? 330 : 430);
        boss.fade = phase < 30 ? 1 - phase / 30 : phase < 60 ? (phase - 30) / 30 : 1;
        if (phase >= 30 && phase - dt < 30) { const spots = [-.85, -.3, .3, .85].filter(x => Math.abs(x - (boss.jump || 0)) > .4); boss.jump = spots[Math.floor(random() * spots.length)]; }
    }
    placeBoss(boss, arena);
    if (!live) { boss.charge = 0; return []; }
    boss.shot -= dt;
    boss.charge = Math.max(0, Math.min(1, 1 - boss.shot / 45));
    if (boss.shot > 0 || boss.fade < 1) return [];
    boss.shot = BOSSES[boss.kind].every * (1 - level * .17); boss.charge = 0;
    const speed = 2.5 * arena.speed, s = boss.s;
    const shot = (x, y, angle, pace = 1, more = {}) => ({ kind: boss.kind, x: boss.x + x * s, y: boss.y + y * s, vx: Math.sin(angle) * speed * pace, vy: Math.cos(angle) * speed * pace, r: 9 * s, turn: 0, ...more });
    const aim = Math.max(-.6, Math.min(.6, Math.atan2(paddleX - boss.x, arena.height - boss.y)));
    switch (boss.kind) {
        case 'drone': return level ? [shot(-62, 30, 0), shot(62, 30, 0)] : [shot(0, 46, 0)];
        case 'kraken': return [shot(0, 50, aim, .85, { r: 12 * s }), ...(level > 1 ? [shot(0, 50, -aim, .85, { r: 12 * s })] : [])];
        case 'titan': return (level ? [-.38, 0, .38] : [-.22, .22]).map(a => shot(0, 44, a, .95, { r: 11 * s }));
        case 'cryo': return (level > 1 ? [-70, 0, 70] : level ? [-45, 45] : [0]).map(x => ({ ...shot(0, 30, 0, 1.15), x: Math.max(30, Math.min(W - 30, (level ? boss.x : paddleX * .5 + boss.x * .5) + x * s)) }));
        case 'void': return [-1, 0, 1].slice(level ? 0 : 1, level ? 3 : 2).map(k => shot(0, 30, aim + k * .3, .8, { curve: k * -.0035 || .002, r: 10 * s }));
    }
}
