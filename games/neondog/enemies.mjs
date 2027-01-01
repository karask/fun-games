// The enemies on the road, and everything they shoot. A bark stuns them, a
// strong bark finishes them, and the dog can bounce on their heads.
import { TILE, SOLID } from './builder.mjs?v=5';
import { GRAVITY, MAX_FALL, overlaps, middle, cellUnder, solidAt, say, hurt } from './common.mjs?v=5';

export const along = (path, time) => (1 - Math.cos((time / path.time + path.phase) * Math.PI * 2)) / 2;
const remove = (run, e) => run.entities.splice(run.entities.indexOf(e), 1);

// A drone that waits for the dog and then flies at him.
export const hunter = (x, y) => ({ type: 'drone', x, y, home: [x, y], path: null, vx: 0, vy: 0, width: 50, height: 50, stunned: 0, wasStunned: false });
export const ratAt = (x, floor) => ({ type: 'rat', x, y: floor - 34, home: [x, floor - 34], width: 58, height: 34, vx: 0, vy: 0, left: true, mood: 0, stunned: 0, wasStunned: false });

// ── Each kind ───────────────────────────────────────────────────

const MOVES = {
    drone(run, e, dt) {
        const dog = run.dog;
        if (e.path) { // on patrol, or on the way back to it
            const part = along(e.path, run.time);
            const dx = e.home[0] + e.path.by[0] * part - e.x, dy = e.home[1] + e.path.by[1] * part + Math.sin(run.time * 3.3) * 5 - e.y;
            const far = Math.hypot(dx, dy), most = 260 * dt;
            e.x += far > most ? dx / far * most : dx;
            e.y += far > most ? dy / far * most : dy;
            e.left = e.path.by[0] === 0 ? dog.x < e.x : Math.sin((run.time / e.path.time + e.path.phase) * Math.PI * 2) * e.path.by[0] < 0;
            return;
        }
        // Hunters wait for the dog to come near, whatever the screen shows,
        // and are gone once they are far behind.
        if (e.x > dog.x + 850) return;
        if (e.x < dog.x - 1500) return remove(run, e);
        e.left = true;
        e.x -= 120 * dt;
        e.y += Math.sin(run.time * 3.3 + e.width) * 50 * dt;
    },

    // Trots up and down, and runs at a dog it sees in front of it.
    rat(run, e, dt) {
        const dog = run.dog, away = middle(dog) - middle(e);
        if (Math.abs(away) > 900) return;
        const sees = Math.abs(away) < 280 && Math.abs(dog.y + dog.height - e.y - e.height) < 60 && (away < 0) === e.left;
        e.mood = sees ? Math.min(1, e.mood + dt / 0.4) : Math.max(0, e.mood - dt);
        walk(run, e, e.mood > 0 && e.mood < 1 && sees ? 0 : e.mood === 1 ? 215 : 75, dt);
    },

    // Carries a shield in front and is slow to turn round.
    guard(run, e, dt) {
        const away = middle(run.dog) - middle(e);
        if (Math.abs(away) > 900) return;
        const near = Math.abs(away) < 420 && Math.abs(run.dog.y - e.y) < 160;
        e.turning = near && (away < 0) !== e.left ? e.turning + dt : 0;
        if (e.turning > 0.9) { e.left = !e.left; e.turning = 0; }
        walk(run, e, e.turning ? 0 : near ? 80 : 50, dt);
    },

    // Aims with a red line, which holds still just before the shot.
    turret(run, e, dt) {
        const dog = run.dog, dx = middle(dog) - middle(e), dy = dog.y + dog.height / 2 - e.y - 14;
        if (Math.abs(dx) > 480 || Math.abs(dy) > 320) { e.aim = 0; return; }
        e.aim += dt;
        if (e.aim < TURRET.wait + TURRET.follow) { e.angle = Math.atan2(dy, dx); e.left = dx < 0; }
        if (e.aim < TURRET.wait + TURRET.follow + TURRET.hold) return;
        e.aim = 0;
        shoot(run, 'bolt', middle(e) + Math.cos(e.angle) * 30, e.y + 14 + Math.sin(e.angle) * 30, Math.cos(e.angle) * 380, Math.sin(e.angle) * 380);
    },

    // Leaps out of the goo to a beat.
    jumper(run, e) {
        const { up, falling } = leap(e, run.time);
        e.y = e.home[1] - up * e.tall;
        e.falling = falling;
        e.hidden = up <= 0;
    }
};

export const TURRET = { wait: 0.9, follow: 0.8, hold: 0.35 };

// 0 in the goo, 1 at the top. It bubbles for a moment before every leap.
export function leap(e, time) {
    const t = ((time / e.time + e.phase) % 1) * e.time, start = e.time - 1.3;
    if (t < start) return { up: 0, falling: false, bubbles: t > start - 0.7 };
    const part = (t - start) / 1.3;
    return { up: 4 * part * (1 - part), falling: part > 0.5, bubbles: false };
}

// Along the ground, turning at walls, edges and wet or live tiles.
function walk(run, e, speed, dt) {
    const way = e.left ? -1 : 1, front = e.left ? e.x - 2 : e.x + e.width + 2, feet = e.y + e.height;
    if (solidAt(run, front, feet - 10) || solidAt(run, front, feet - 55) || cellUnder(run, front, feet + 5) !== SOLID) {
        e.left = !e.left;
        e.turning = 0;
        e.mood = 0;
        return;
    }
    e.x += way * speed * dt;
    e.pace = speed;
}

export const isEnemy = e => e.type in MOVES;

export function moveEnemy(run, e, dt) {
    const dog = run.dog;
    if (e.stunned > 0) {
        e.stunned = Math.max(0, e.stunned - dt);
        if (e.type === 'jumper') { // sinks back
            e.y = Math.min(e.home[1], e.y + 300 * dt);
            e.hidden = e.y >= e.home[1];
            return;
        }
        e.vy = Math.min(MAX_FALL, e.vy + GRAVITY * dt);
        e.y += e.vy * dt;
        const feet = e.y + e.height;
        if (e.vy > 0 && solidAt(run, middle(e), feet)) {
            e.y = Math.floor(feet / TILE) * TILE - e.height;
            e.vy = 0;
        } else if (e.perch && e.vy > 0 && feet >= e.perch) {
            e.y = e.perch - e.height;
            e.vy = 0;
        }
        if (e.y > run.level.height + 200) remove(run, e);
        return;
    }
    MOVES[e.type](run, e, dt);
    if (e.hidden || !overlaps(dog, e, 10)) return;
    if (dog.vy > 60 && dog.y + dog.height < e.y + 30 && e.type !== 'jumper') { // on its head
        dog.vy = -470;
        dog.airDash = true;
        if (e.type === 'guard') say(run, 'clang', middle(e), e.y);
        else stun(run, e);
    } else hurt(run, middle(e));
}

function stun(run, e) {
    if (!e.wasStunned) run.bonus += 10;
    say(run, 'stun', middle(e), e.y + e.height / 2, { bonus: !e.wasStunned });
    e.wasStunned = true;
    e.stunned = 3;
    e.vy = e.type === 'drone' ? -100 : -160;
    e.aim = e.mood = 0;
}

// What a bark does to the enemies inside `reach`.
export function barkAt(run, reach, strong) {
    const dog = run.dog;
    for (const e of [...run.entities]) {
        if (!isEnemy(e) || e.hidden || !overlaps(reach, e)) continue;
        if (strong) {
            run.bonus += 20;
            say(run, 'smash', middle(e), e.y + e.height / 2);
            if (e.type === 'jumper') e.stunned = 6;
            else remove(run, e);
        } else if (e.type === 'guard' && !e.stunned && (middle(dog) < middle(e)) === e.left) {
            say(run, 'clang', e.left ? e.x : e.x + e.width, e.y + 30);
        } else stun(run, e);
    }
    for (const s of run.shots) {
        if (s.mine || s.kind === 'wave' || !overlaps(reach, box(s))) continue;
        s.mine = true;
        s.life = 2;
        // Straight back at the boss, or the way the dog is looking.
        const b = run.boss, speed = 620;
        const a = b ? Math.atan2(b.y + b.height / 2 - s.y, middle(b) - s.x) : dog.facingRight ? 0 : Math.PI;
        Object.assign(s, { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, fall: 0 });
        say(run, 'reflect', s.x, s.y);
    }
}

// ── Shots ───────────────────────────────────────────────────────

const SIZE = { bolt: 9, junk: 15, goo: 13, wave: 20 };
export const box = s => s.kind === 'wave'
    ? { x: s.x - 16, y: s.y - 38, width: 32, height: 38 }
    : { x: s.x - SIZE[s.kind], y: s.y - SIZE[s.kind], width: SIZE[s.kind] * 2, height: SIZE[s.kind] * 2 };

export function shoot(run, kind, x, y, vx, vy, fall = 0) {
    run.shots.push({ kind, x, y, vx, vy, fall, life: 4, mine: false });
    say(run, 'shot', x, y, { kind });
}

// A throw that comes down at x after `time` seconds.
export function lob(run, kind, x, y, toX, toY, time) {
    shoot(run, kind, x, y, (toX - x) / time, (toY - y - GRAVITY * time * time / 2) / time, GRAVITY);
}

export function moveShots(run, dt) {
    run.shots = run.shots.filter(s => {
        s.life -= dt;
        s.vy += s.fall * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const b = box(s), stop = s.kind === 'wave' ? solidAt(run, s.x, s.y - 10) || !solidAt(run, s.x, s.y + 5) : solidAt(run, s.x, s.y);
        if (s.life <= 0 || stop) {
            if (stop) say(run, 'splash', s.x, s.y, { kind: s.kind });
            return false;
        }
        if (s.mine) {
            const hit = run.entities.find(e => isEnemy(e) && !e.hidden && !e.stunned && overlaps(b, e));
            if (hit) { stun(run, hit); return false; }
            return true;
        }
        if (overlaps(run.dog, b, 4)) {
            if (run.dog.dash > 0 || run.dog.invincible > 0) return true;
            hurt(run, s.x);
            return false;
        }
        return true;
    });
}
