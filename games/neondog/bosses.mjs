// The four bosses. Each repeats a pattern: it attacks, tires, and lies open
// to barks for a moment. Two points of harm end that moment, and every third
// of its strength it loses makes it faster. A bark takes one point, a strong
// bark two.
import { TILE } from './builder.mjs?v=4';
import { overlaps, middle, say, hurt, setGate } from './common.mjs?v=4';
import { shoot, lob } from './enemies.mjs?v=4';

export const BOSSES = {
    sweeper: { name: 'THE STREET SWEEPER', width: 170, height: 112, hp: 6 },
    mother: { name: 'MOTHER DRONE', width: 180, height: 92, hp: 6 },
    croc: { name: 'THE GOO CROC', width: 150, height: 84, hp: 6 },
    foreman: { name: 'THE FOREMAN', width: 140, height: 164, hp: 8, tough: true }
};
const OPEN = 2.8;

export function createBoss(level) {
    const { arena } = level, kind = BOSSES[arena.kind];
    const x = arena.kind === 'sweeper' || arena.kind === 'foreman' ? arena.right - kind.width - 20 : (arena.left + arena.right - kind.width) / 2;
    const y = arena.kind === 'croc' ? arena.floor + 130 : arena.kind === 'mother' ? arena.floor - 290 : arena.floor - kind.height;
    return {
        kind: arena.kind, name: kind.name, width: kind.width, height: kind.height, tough: kind.tough,
        x, y, vx: 0, vy: 0, left: true, hp: kind.hp, full: kind.hp,
        state: 'asleep', t: 0, count: 0, open: false, taken: 0, flash: 0, mark: 0, from: [x, y]
    };
}

const phase = b => Math.floor((b.full - b.hp) / 2); // 0, 1, 2 …
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

function enter(b, state) {
    b.state = state;
    b.t = 0;
    b.count = 0;
    b.from = [b.x, b.y];
    b.open = state === 'open';
    if (b.open) b.taken = 0;
}

export function moveBoss(run, dt) {
    const b = run.boss, { arena } = run.level, dog = run.dog;
    if (!b || b.state === 'gone') return;
    b.t += dt;
    b.flash = Math.max(0, b.flash - dt);
    if (b.state === 'asleep') {
        if (dog.x < arena.left + TILE) return;
        setGate(run.level, arena.gates[0], true);
        Object.assign(run.safe, { x: arena.left + TILE * 1.2, y: arena.floor - dog.height });
        say(run, 'wake', middle(b), b.y);
        return enter(b, 'wake');
    }
    if (b.state === 'dying') {
        if (b.t < 2) {
            if (Math.floor(b.t * 8) > b.count) { b.count++; say(run, 'boom', b.x + (b.count * 67 % b.width), b.y + (b.count * 41 % b.height)); }
            return;
        }
        enter(b, 'gone');
        say(run, 'bigboom', middle(b), b.y + b.height / 2);
        for (const c of arena.gates) setGate(run.level, c, false);
        run.news = { type: 'news', x: (arena.left + arena.right) / 2 - 20, y: arena.floor - 50, width: 40, height: 40 };
        run.entities.push(run.news);
        run.lives = 3;
        return;
    }
    if (b.state === 'wake') { if (b.t > 1.4) enter(b, FIRST[b.kind]); }
    else if (b.state === 'hit') { if (b.t > 0.7) enter(b, NEXT[b.kind]); }
    else if (b.state === 'open' && b.t > OPEN) enter(b, NEXT[b.kind]);
    else PATTERNS[b.kind][b.state]?.(run, b, dt, phase(b), arena);
    for (const s of run.shots) {
        if (!s.mine || !overlaps({ x: s.x - 10, y: s.y - 10, width: 20, height: 20 }, b)) continue;
        s.life = 0;
        if (!b.open && b.state !== 'hit' && b.state !== 'dying') { say(run, 'stun', s.x, s.y); enter(b, 'fall'); }
    }
    const harmless = ['open', 'hit', 'wake', 'lurk', 'fall', 'dying', 'gone'];
    if (!harmless.includes(b.state) && overlaps(dog, b, 16)) hurt(run, middle(b));
}

// A bark inside `reach`. The Foreman only feels strong ones.
export function barkAtBoss(run, reach, strong) {
    const b = run.boss;
    if (!b || ['asleep', 'dying', 'gone'].includes(b.state) || !overlaps(reach, b)) return;
    if (!b.open || (b.tough && !strong)) return say(run, 'clang', middle(run.dog) < middle(b) ? b.x : b.x + b.width, b.y + b.height / 2, { weak: b.open });
    const n = strong ? 2 : 1;
    b.hp = Math.max(0, b.hp - n);
    b.taken += n;
    b.flash = 0.25;
    run.bonus += 50 * n;
    say(run, 'bosshit', middle(b), b.y + b.height / 2);
    if (b.hp === 0) {
        run.shots = [];
        enter(b, 'dying');
    } else if (b.taken >= 2) enter(b, 'hit');
}

const FIRST = { sweeper: 'aim', mother: 'hover', croc: 'lurk', foreman: 'crouch' };
const NEXT = { sweeper: 'throw', mother: 'hover', croc: 'spit', foreman: 'crouch' };

// Glides to a place within the state's first `time` seconds.
function glide(b, x, y, time) {
    const part = Math.min(1, b.t / time), ease = part * part * (3 - 2 * part);
    b.x = b.from[0] + (x - b.from[0]) * ease;
    b.y = b.from[1] + (y - b.from[1]) * ease;
    return part === 1;
}

const PATTERNS = {
    // Charges across the yard until it hits the wall.
    sweeper: {
        aim(run, b, dt, p) {
            if (b.t < 0.1) b.left = middle(run.dog) < middle(b);
            if (b.t > 0.85 - p * 0.1) { const again = b.again; enter(b, 'charge'); b.again = again; }
        },
        charge(run, b, dt, p, arena) {
            b.x += (b.left ? -1 : 1) * Math.min(1, b.t * 3) * (430 + p * 50) * dt;
            if (b.x > arena.left + 4 && b.x + b.width < arena.right - 4) return;
            b.x = clamp(b.x, arena.left + 4, arena.right - b.width - 4);
            say(run, 'slam', b.left ? b.x : b.x + b.width, arena.floor - 50);
            b.again = (b.again ?? 0) + 1;
            if (p === 2 && b.again < 2) { enter(b, 'aim'); return; }
            b.again = 0;
            enter(b, 'open');
        },
        throw(run, b, dt, p, arena) {
            b.left = middle(run.dog) < middle(b);
            if (p === 0) return enter(b, 'aim');
            if (b.t > 0.5 + b.count * 0.45 && b.count < 1 + p) {
                b.count++;
                lob(run, 'junk', middle(b), b.y, middle(run.dog) + (b.count - 1) * 60 * (b.left ? 1 : -1), arena.floor - 20, 1.05);
            }
            if (b.t > 1.2 + p * 0.45) enter(b, 'aim');
        },
        fall(run, b) { enter(b, 'open'); }
    },

    // Shoots from above, then sweeps the roof from one side to the other.
    mother: {
        hover(run, b, dt, p, arena) {
            const centre = (arena.left + arena.right - b.width) / 2, room = (arena.right - arena.left - b.width) / 2 - 20;
            if (b.t < 0.8) { glide(b, centre, arena.floor - 290, 0.8); return; }
            b.x = centre + Math.sin((b.t - 0.8) * 1.7) * room;
            b.y = arena.floor - 290 + Math.sin(b.t * 3) * 8;
            b.left = middle(run.dog) < middle(b);
            const gap = 0.95 - p * 0.12, shots = 3 + p;
            b.mark = ((b.t - 0.8) % gap) / gap; // how nearly the next shot is ready
            if (b.count < shots && b.t > 0.8 + (b.count + 1) * gap) {
                b.count++;
                const x = middle(b), y = b.y + b.height, a = Math.atan2(run.dog.y + 24 - y, middle(run.dog) - x);
                shoot(run, 'bolt', x, y, Math.cos(a) * (330 + p * 30), Math.sin(a) * (330 + p * 30));
            }
            if (b.t > 1.2 + shots * gap) { b.mark = 0; enter(b, 'aside'); b.left = middle(run.dog) < (arena.left + arena.right) / 2; }
        },
        aside(run, b, dt, p, arena) { // at the far side, low: the sweep comes next
            if (glide(b, b.left ? arena.right - b.width - 6 : arena.left + 6, arena.floor - b.height - 6, 0.9) && b.t > 1.35 - p * 0.1) enter(b, 'sweep');
        },
        sweep(run, b, dt, p, arena) {
            b.x += (b.left ? -1 : 1) * Math.min(1, b.t * 4) * (440 + p * 50) * dt;
            if (b.x > arena.left + 4 && b.x + b.width < arena.right - 4) return;
            b.x = clamp(b.x, arena.left + 4, arena.right - b.width - 4);
            say(run, 'slam', b.left ? b.x : b.x + b.width, arena.floor - 50);
            enter(b, 'open');
        },
        fall(run, b, dt, p, arena) { if (glide(b, clamp(b.from[0], arena.left + 60, arena.right - b.width - 60), arena.floor - b.height - 2, 0.5)) enter(b, 'open'); }
    },

    // Bubbles in the pool nearest to the dog, then snaps at where he stands.
    croc: {
        lurk(run, b, dt, p, arena) {
            if (b.t < 0.2) {
                const near = [...arena.pools].sort((m, n) => Math.abs(m - middle(run.dog)) - Math.abs(n - middle(run.dog)))[0];
                b.pool = near;
                b.x = near - b.width / 2;
                b.y = arena.floor + 130;
            }
            b.left = middle(run.dog) < middle(b);
            if (b.t < 1.15 - p * 0.13) return;
            const lunges = b.lunges ?? 0;
            if (lunges >= 2 + Math.min(1, p)) { b.lunges = 0; enter(b, 'rise'); return; }
            b.lunges = lunges + 1;
            b.mark = clamp(middle(run.dog), b.pool - 330, b.pool + 330);
            enter(b, 'lunge');
            say(run, 'leap', b.pool, arena.floor + 20);
        },
        lunge(run, b, dt, p, arena) {
            const part = b.t / (1.25 - p * 0.08), up = Math.sin(Math.PI * Math.min(1, part));
            b.x = b.pool + (b.mark - b.pool) * up - b.width / 2;
            b.y = arena.floor + 130 - up * (165 + b.height / 2);
            if (part >= 1) enter(b, 'lurk');
        },
        rise(run, b, dt, p, arena) {
            if (glide(b, b.pool - b.width / 2, arena.floor - 50, 0.5)) enter(b, 'open');
        },
        spit(run, b, dt, p, arena) {
            b.left = middle(run.dog) < middle(b);
            if (p > 0 && b.t > 0.3 + b.count * 0.35 && b.count < 1 + p) {
                b.count++;
                lob(run, 'goo', middle(b) + (b.left ? -50 : 50), b.y + 10, middle(run.dog) + (b.count - 2) * 70, arena.floor - 20, 1);
            }
            if (b.t < 0.5 + p * 0.35) return;
            b.y += 420 * dt;
            if (b.y > arena.floor + 130) { b.lunges = 0; enter(b, 'lurk'); }
        },
        fall(run, b) { b.lunges = 0; enter(b, 'open'); }
    },

    // Jumps on the dog, shakes the floor, shoots, and overheats.
    foreman: {
        crouch(run, b, dt, p, arena) {
            b.left = middle(run.dog) < middle(b);
            if (b.t < 0.7 - p * 0.06) return;
            b.mark = clamp(middle(run.dog), arena.left + b.width / 2 + 6, arena.right - b.width / 2 - 6) - b.width / 2;
            enter(b, 'jump');
        },
        jump(run, b, dt, p, arena) {
            const part = Math.min(1, b.t / 0.85);
            b.x = b.from[0] + (b.mark - b.from[0]) * part;
            b.y = arena.floor - b.height - Math.sin(Math.PI * part) * 230;
            if (part < 1) return;
            say(run, 'slam', middle(b), arena.floor);
            for (const way of [-1, 1]) shoot(run, 'wave', middle(b) + way * 70, arena.floor, way * (300 + p * 25), 0);
            b.jumps = (b.jumps ?? 0) + 1;
            if (b.jumps >= 2 + Math.min(1, Math.floor(p / 2))) { b.jumps = 0; enter(b, 'volley'); } else enter(b, 'crouch');
        },
        volley(run, b, dt, p) {
            b.left = middle(run.dog) < middle(b);
            const shots = 2 + Math.floor(p / 2), gap = 0.75;
            b.mark = (b.t % gap) / gap;
            if (b.count < shots && b.t > 0.5 + (b.count + 1) * gap) {
                b.count++;
                const x = middle(b) + (b.left ? -60 : 60), y = b.y + 70, a = Math.atan2(run.dog.y + 24 - y, middle(run.dog) - x);
                shoot(run, 'bolt', x, y, Math.cos(a) * 360, Math.sin(a) * 360);
            }
            if (b.t > 0.9 + shots * gap) { b.mark = 0; enter(b, 'open'); }
        },
        fall(run, b, dt, p, arena) { if (glide(b, b.from[0], arena.floor - b.height, 0.25)) { b.jumps = 0; enter(b, 'open'); } }
    }
};
