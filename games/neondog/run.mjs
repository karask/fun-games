// The rules of a run: the dog, his moves, the machines and the delivery.
// Enemies and bosses have files of their own.
// Nothing here draws or reads input devices, so tests can play whole runs.
import { Builder, TILE, AIR, SOLID, PUDDLE, WIRE, BELT_RIGHT, BELT_LEFT, GOO, CRATE, cellAt, isSolid } from './builder.mjs?v=5';
import { GRAVITY, MAX_FALL, overlaps, middle, cellUnder, say, hurt, loseLife, setGate } from './common.mjs?v=5';
import { hunter, ratAt, along, isEnemy, moveEnemy, barkAt, moveShots } from './enemies.mjs?v=5';
import { createBoss, moveBoss, barkAtBoss } from './bosses.mjs?v=5';

const JUMP_VELOCITY = -600;
const SHORT_JUMP_VELOCITY = -390; // what is left when the button is let go early
const BOUNCE_VELOCITY = -830;
const VENT_VELOCITY = -360;
const RUN_SPEED = 300;
const BELT_SPEED = 130;
const JUMP_BUFFER = 0.12; // a press just before landing still jumps
const COYOTE_TIME = 0.1;  // so does one just after running off an edge
const DASH_SPEED = 780, DASH_TIME = 0.18, DASH_REST = 0.45;
const WALL_SLIDE = 110, WALL_JUMP = -570, WALL_PUSH = 0.16;
export const CHARGE = 0.65; // how long to hold for a strong bark
const PAWS = 14;          // the paws are narrower than the body
const BODY = 4;
const PLANK_LIFE = 0.55, PLANK_BACK = 2.5;
const LASER_WARNING = 0.5;
export const PRESS = { shake: 0.45, slam: 0.12, hold: 0.45, rise: 0.5 };
const DRIP_FALL = 520;

// ── The endless street ──────────────────────────────────────────

// Streets get busier the further the run goes.
export function endlessStreet(random = Math.random, stage = 0) {
    const b = new Builder(), length = 130;
    const busy = Math.min(1, stage / 6);
    b.begin(2).g(10);
    // Every obstacle is followed by at least three plain tiles, so there is
    // always room to land and jump again.
    while (b.cursor < length) {
        b.g(3 + Math.floor(random() * (5 - 3 * busy)));
        const roll = random();
        if (roll < 0.3) b.gap(random() < busy * 0.6 ? 4 : 3);
        else if (roll < 0.65) b.puddle();
        else b.wire();
    }
    b.g(15);
    // Pipes climb like a staircase. The newspaper waits on top of one.
    let news = false;
    for (let c = 12 - b.cursor; c < length - 8 - b.cursor; c += 10) {
        const at = c + b.cursor, due = at > length / 3 && !news;
        if (!due && random() < 0.35) continue;
        const steps = 2 + Math.floor(random() * 2);
        for (let i = 0; i < steps; i++) b.pipe(c + i * 3, 2 + i * 2, 3);
        if (due) {
            b.news(c + (steps - 1) * 3 + 1, steps * 2);
            news = true;
        }
    }
    b.kostas(-6);
    const level = b.build();
    for (let c = 16; c < length; c++) {
        if (random() < 0.09 + busy * 0.07) level.entities.push(hunter(c * TILE, level.base - 100 - random() * 30));
        if (random() < 0.02 + busy * 0.03) level.entities.push(hunter(c * TILE, level.base - 290 - random() * 60));
    }
    // From the second street on, rats run on the longer stretches.
    const row = Math.round(level.base / TILE), plain = c => cellAt(level, c, row) === SOLID;
    for (let c = 20; stage > 0 && c < length; c++) {
        if (![0, 1, 2, 3].every(i => plain(c + i)) || random() > 0.05 + busy * 0.12) continue;
        level.entities.push(ratAt((c + 1) * TILE, level.base));
        c += 8;
    }
    return level;
}

// ── A run ───────────────────────────────────────────────────────

export function createRun(made, { endless = false } = {}) {
    const level = { ...made, grid: made.grid.slice() }; // crates break, gates close
    const run = {
        level, endless,
        time: 0, lives: 3, falls: 0, distance: 0, bonus: 0, score: 0, streets: 0,
        bones: new Set(), hasNewspaper: false,
        asking: 0,     // Kostas wants the newspaper first
        outcome: null, // 'gameover' or 'victory'
        events: [],    // what just happened, for effects
        platforms: level.platforms.map(p => ({ ...p })),
        entities: level.entities.map(e => ({ ...e })),
        shots: [], boss: null,
        hydrant: null, safe: null,
        dog: {
            x: level.start.x, y: level.start.y - 48, vx: 0, vy: 0, width: 60, height: 48,
            facingRight: true, grounded: true, state: 'idle', on: -1,
            jumpBuffer: 0, coyote: 0, jumping: false,
            barkBuffer: 0, barkCooldown: 0, barkTime: 0,
            dash: 0, dashBuffer: 0, dashRest: 0, airDash: true, // one dash in the air until he lands
            wall: 0, wallTime: 0, push: 0, sliding: false,
            charge: 0, strong: false,
            invincible: 0, knockback: 0, landing: 0
        }
    };
    run.news = run.entities.find(e => e.type === 'news');
    run.kostas = run.entities.find(e => e.type === 'hobo');
    run.safe = { x: run.dog.x, y: run.dog.y };
    callBoss(run);
    movePlatforms(run, 0);
    return run;
}

// The boss waits at full strength, with the way out closed.
function callBoss(run) {
    const { level } = run;
    if (!level.arena || run.boss?.state === 'gone') return;
    run.boss = createBoss(level);
    run.shots = [];
    setGate(level, level.arena.gates[0], false);
    setGate(level, level.arena.gates[1], true);
}

// The next street of an endless run keeps the score and gives back a life.
export function nextStreet(run, level) {
    const next = createRun(level, { endless: true });
    next.streets = run.streets + 1;
    next.lives = Math.min(3, run.lives + 1);
    next.bonus = run.score + 500;
    next.score = next.bonus;
    return next;
}

// After losing every life in a level: back to the last hydrant, with what was
// already found.
export function retry(run) {
    const { dog } = run, at = run.hydrant;
    run.outcome = null;
    run.lives = 3;
    Object.assign(dog, {
        x: at ? at.x - 13 : run.level.start.x, y: (at ? at.y + at.height : run.level.start.y) - dog.height,
        vx: 0, vy: 0, grounded: true, jumping: false, on: -1, invincible: 1.5, knockback: 0, barkTime: 0, charge: 0, dash: 0, facingRight: true
    });
    callBoss(run);
    run.safe = { x: dog.x, y: dog.y };
}

const paws = dog => [dog.x + PAWS, dog.x + dog.width - PAWS];

// jumpPressed, barkPressed and dashPressed are true only for the step of the
// press; `bark` stays true while the button is held.
export function step(run, input, dt) {
    if (run.outcome) return;
    const dog = run.dog;
    run.time += dt;
    for (const timer of ['jumpBuffer', 'coyote', 'barkBuffer', 'barkCooldown', 'barkTime', 'invincible', 'knockback', 'landing', 'dashBuffer', 'dashRest', 'wallTime', 'push']) {
        dog[timer] = Math.max(0, dog[timer] - dt);
    }
    run.asking = Math.max(0, run.asking - dt);
    if (input.jumpPressed) dog.jumpBuffer = JUMP_BUFFER;
    if (input.barkPressed) dog.barkBuffer = 0.3;

    if (input.dashPressed) dog.dashBuffer = 0.12;

    if (dog.barkBuffer > 0 && dog.barkCooldown <= 0) bark(run, false);
    // Keep holding to gather a strong bark, and let go to send it.
    if (input.bark && dog.knockback <= 0) {
        if (dog.charge < CHARGE && dog.charge + dt >= CHARGE) say(run, 'charged', middle(dog), dog.y);
        dog.charge += dt;
    } else {
        if (dog.charge >= CHARGE) bark(run, true);
        dog.charge = 0;
    }

    if (dog.dash > 0) dog.dash = Math.max(0, dog.dash - dt);
    if (dog.grounded) dog.airDash = true;
    if (dog.dashBuffer > 0 && dog.dash <= 0 && dog.dashRest <= 0 && dog.knockback <= 0 && dog.airDash) {
        const way = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        if (way) dog.facingRight = way > 0;
        Object.assign(dog, { dash: DASH_TIME, dashRest: DASH_TIME + DASH_REST, dashBuffer: 0, airDash: dog.grounded, barkTime: 0, push: 0, jumping: false });
        say(run, 'dash', middle(dog), dog.y + dog.height / 2);
    }

    const wallJump = dog.jumpBuffer > 0 && !dog.grounded && dog.coyote <= 0 && dog.wallTime > 0 && dog.knockback <= 0;
    if (wallJump) {
        Object.assign(dog, { vx: -dog.wall * RUN_SPEED, vy: WALL_JUMP, facingRight: dog.wall < 0, push: WALL_PUSH, dash: 0, jumping: true, jumpBuffer: 0, wallTime: 0, airDash: true });
        say(run, 'kick', dog.wall > 0 ? dog.x + dog.width : dog.x, dog.y + dog.height / 2);
    } else if (dog.dash > 0 && !(dog.jumpBuffer > 0 && dog.grounded)) {
        dog.vx = dog.facingRight ? DASH_SPEED : -DASH_SPEED;
        dog.vy = 0;
    } else if (dog.barkTime > 0 && dog.grounded) {
        dog.vx = 0;
    } else if (dog.knockback <= 0 && dog.push <= 0) {
        dog.dash = 0;
        const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        dog.vx = direction * RUN_SPEED;
        if (direction) dog.facingRight = direction > 0;
        if (dog.jumpBuffer > 0 && (dog.grounded || dog.coyote > 0)) {
            dog.vy = JUMP_VELOCITY;
            dog.grounded = false;
            dog.on = -1;
            dog.jumping = true;
            dog.jumpBuffer = dog.coyote = dog.landing = 0;
        }
    }
    if (dog.jumping && !input.jump) {
        dog.vy = Math.max(dog.vy, SHORT_JUMP_VELOCITY);
        dog.jumping = false;
    }

    movePlatforms(run, dt);
    moveDog(run, dt);
    touchWalls(run, input);
    if (run.outcome) return;
    useGadgets(run);
    dog.state = dog.dash > 0 ? 'dash' : dog.barkTime > 0 ? 'bark' : dog.sliding ? 'wall' : !dog.grounded || dog.landing > 0 ? 'jump' : dog.vx ? 'run' : 'idle';

    run.distance = Math.max(run.distance, Math.floor(dog.x - run.level.start.x));
    for (const e of [...run.entities]) {
        if (run.outcome) break;
        if (isEnemy(e)) moveEnemy(run, e, dt);
        else if (overlaps(dog, e)) meet(run, e);
    }
    if (!run.outcome) moveBoss(run, dt);
    if (!run.outcome) moveShots(run, dt);
    run.score = run.distance + run.bonus;
}

function meet(run, e) {
    const at = { x: e.x + e.width / 2, y: e.y + e.height / 2 };
    const take = () => run.entities.splice(run.entities.indexOf(e), 1);
    if (e.type === 'news') {
        run.hasNewspaper = true;
        take();
        run.events.push({ type: 'news', ...at });
    } else if (e.type === 'bone') {
        run.bones.add(e.index);
        take();
        run.events.push({ type: 'bone', ...at });
    } else if (e.type === 'hydrant') {
        if (run.hydrant === e) return;
        run.hydrant = e;
        run.lives = 3;
        run.events.push({ type: 'hydrant', ...at });
    } else if (e.type === 'tip') {
        take();
        say(run, 'tip', at.x, at.y, { text: e.text });
    } else if (run.hasNewspaper) run.outcome = 'victory';
    else run.asking = 1.5;
}

// ── Moving ──────────────────────────────────────────────────────

function movePlatforms(run, dt) {
    for (const p of run.platforms) {
        if (p.path) {
            const part = along(p.path, run.time);
            const x = p.home[0] + p.path.by[0] * part, y = p.home[1] + p.path.by[1] * part;
            p.dx = dt ? x - p.x : 0;
            p.dy = dt ? y - p.y : 0;
            p.x = x;
            p.y = y;
        }
        if (p.gone > 0) {
            p.gone = Math.max(0, p.gone - dt);
            if (p.gone === 0) p.worn = 0;
        } else if (p.worn > 0) {
            p.worn += dt;
            if (p.worn > PLANK_LIFE) {
                p.gone = PLANK_BACK;
                run.events.push({ type: 'crack', x: p.x + p.width / 2, y: p.y + 8, width: p.width });
            }
        }
    }
}

function moveDog(run, dt) {
    const dog = run.dog, { level } = run;
    const wasGrounded = dog.grounded;
    const carrier = run.platforms[dog.on];
    if (carrier && !carrier.gone) {
        dog.y = carrier.y - dog.height;
        slide(run, carrier.dx);
    }
    const feetBefore = dog.y + dog.height;
    if (dog.dash <= 0) dog.vy = Math.min(dog.sliding ? WALL_SLIDE : MAX_FALL, dog.vy + GRAVITY * dt);

    let belt = 0;
    if (wasGrounded && dog.on < 0) {
        const under = cellUnder(run, dog.x + dog.width / 2, feetBefore + 2);
        belt = under === BELT_RIGHT ? BELT_SPEED : under === BELT_LEFT ? -BELT_SPEED : 0;
    }
    slide(run, (dog.vx + belt) * dt);
    dog.y += dog.vy * dt;
    dog.grounded = false;
    dog.on = -1;

    const [left, right] = paws(dog);
    const spans = y => [left, (left + right) / 2, right].map(x => cellUnder(run, x, y));
    if (dog.vy < 0) {
        if (spans(dog.y).some(isSolid)) { // a knock on the head
            dog.y = (Math.floor(dog.y / TILE) + 1) * TILE;
            dog.vy = 0;
            dog.jumping = false;
        }
    } else {
        dog.jumping = false;
        const feet = dog.y + dog.height;
        let landing = Infinity, on = -1;
        run.platforms.forEach((p, i) => {
            const before = p.y - p.dy;
            if (!p.gone && right > p.x && left < p.x + p.width && feet >= p.y && feetBefore <= before + 12 && p.y < landing) { landing = p.y; on = i; }
        });
        const rowTop = Math.floor(feet / TILE) * TILE;
        const under = spans(feet);
        if (feetBefore <= rowTop + 12 && under.some(isSolid) && rowTop <= landing) { landing = rowTop; on = -1; }
        if (landing < Infinity) {
            dog.y = landing - dog.height;
            if (!wasGrounded) dog.landing = 0.15;
            const p = run.platforms[on];
            if (p?.kind === 'awning') {
                dog.vy = BOUNCE_VELOCITY;
                dog.landing = 0;
                p.sag = run.time;
                run.events.push({ type: 'bounce', x: dog.x + dog.width / 2, y: landing });
            } else {
                dog.vy = 0;
                dog.grounded = true;
                dog.on = on;
                if (p?.kind === 'plank' && !p.worn) p.worn = dt;
                if (on < 0) {
                    if (under.some(t => t === PUDDLE || t === WIRE)) hurt(run);
                    else if (under.every(isSolid) && dog.knockback <= 0) keepSafe(run, landing);
                }
            }
        }
    }
    if (wasGrounded && !dog.grounded && dog.vy >= 0) dog.coyote = COYOTE_TIME;
    if (dog.y > level.height + 60 || cellUnder(run, dog.x + dog.width / 2, dog.y + dog.height - 8) === GOO) fall(run);
}

// Sideways, stopping at walls.
function slide(run, dx) {
    const dog = run.dog;
    dog.x = Math.max(0, Math.min(run.level.width - dog.width, dog.x + dx));
    const left = dog.x + BODY, right = dog.x + dog.width - BODY;
    const blocked = x => [dog.y + 4, dog.y + dog.height / 2, dog.y + dog.height - 13].some(y => isSolid(cellUnder(run, x, y)));
    // A few units at a time, so slipping off a ledge is smooth.
    const most = Math.abs(dx) + 3;
    if (blocked(right) && dx >= 0) dog.x -= Math.min(most, right - Math.floor(right / TILE) * TILE + 0.01);
    else if (blocked(left) && dx <= 0) dog.x += Math.min(most, (Math.floor(left / TILE) + 1) * TILE - left);
    else if (blocked(right)) dog.x -= Math.min(most, right - Math.floor(right / TILE) * TILE + 0.01);
    else if (blocked(left)) dog.x += Math.min(most, (Math.floor(left / TILE) + 1) * TILE - left);
}

// Against a wall in the air he slides down slowly and can jump off it.
function touchWalls(run, input) {
    const dog = run.dog, high = dog.y + 10, low = dog.y + dog.height - 14;
    const wallAt = x => isSolid(cellUnder(run, x, high)) && isSolid(cellUnder(run, x, low));
    const side = dog.grounded ? 0 : wallAt(dog.x + dog.width - BODY + 3) ? 1 : wallAt(dog.x + BODY - 3) ? -1 : 0;
    if (side) { dog.wall = side; dog.wallTime = COYOTE_TIME; }
    dog.sliding = side !== 0 && dog.vy > 0 && Boolean(side > 0 ? input.right : input.left);
    if (dog.sliding) dog.facingRight = side > 0;
}

// Remember the last firm ground with plain ground on both sides of it.
function keepSafe(run, floor) {
    const c = Math.floor((run.dog.x + run.dog.width / 2) / TILE), r = Math.round(floor / TILE);
    const plain = n => cellAt(run.level, n, r) === SOLID && !isSolid(cellAt(run.level, n, r - 1));
    if (!plain(c) || !plain(c - 1) || !plain(c + 1)) return;
    run.safe.x = (c + 0.5) * TILE - run.dog.width / 2;
    run.safe.y = floor - run.dog.height;
}

// ── Harm ────────────────────────────────────────────────────────

// A fall costs one life and puts the dog back on the last firm ground.
function fall(run) {
    const dog = run.dog;
    loseLife(run);
    Object.assign(dog, { x: run.safe.x, y: run.safe.y, vx: 0, vy: 0, grounded: true, on: -1, jumping: false, dash: 0, push: 0 });
}

// ── Machines: where they are depends only on the time ───────────

export const phaseOf = (g, time) => (((time / g.time + g.phase) % 1) + 1) % 1 * g.time;

// 0 off, between 0 and 1 warming up, 1 burning.
export function laserPower(g, time) {
    const t = phaseOf(g, time), off = g.time - g.on;
    return t >= off ? 1 : t > off - LASER_WARNING ? 0.3 : 0;
}

// How far down a press is, from 0 to 1, and whether it is about to fall.
export function pressState(g, time) {
    const t = phaseOf(g, time), { shake, slam, hold, rise } = PRESS;
    const start = g.time - shake - slam - hold - rise;
    if (t < start) return { down: 0, shaking: false };
    if (t < start + shake) return { down: 0, shaking: true };
    if (t < start + shake + slam) return { down: (t - start - shake) / slam, shaking: false };
    if (t < start + shake + slam + hold) return { down: 1, shaking: false };
    return { down: 1 - (t - start - shake - slam - hold) / rise, shaking: false };
}

// The height of a falling drop, or null while it still gathers.
export function dripAt(g, time) {
    const t = phaseOf(g, time), y = g.top + Math.max(0, t - 0.5) * DRIP_FALL;
    return t < 0.5 ? null : y < g.floor - 8 ? y : null;
}

export const ventOn = (g, time) => !g.time || phaseOf(g, time) < g.on;

export const PRESS_HEAD = 46;

function useGadgets(run) {
    const dog = run.dog, centre = middle(dog);
    for (const g of run.level.gadgets) {
        if (g.x > dog.x + 200 || g.x + g.width < dog.x - 200) continue;
        const touches = (x, y, width, height) => overlaps({ x: dog.x + 8, y: dog.y + 4, width: dog.width - 16, height: dog.height - 4 }, { x, y, width, height });
        if (g.kind === 'laser') {
            if (laserPower(g, run.time) === 1 && touches(g.x + 20, g.top, 10, g.floor - g.top)) hurt(run, g.x + 25);
        } else if (g.kind === 'press') {
            const reach = (g.floor - g.top - PRESS_HEAD) * pressState(g, run.time).down;
            if (reach > 4 && touches(g.x + 4, g.top, g.width - 8, reach + PRESS_HEAD)) hurt(run, g.x + g.width / 2);
        } else if (g.kind === 'drip') {
            const y = dripAt(g, run.time);
            if (y !== null && touches(g.x + 18, y, 14, 18)) hurt(run, g.x + 25);
        } else if (g.kind === 'vent') {
            const feet = dog.y + dog.height;
            if (ventOn(g, run.time) && centre > g.x - 4 && centre < g.x + g.width + 4 && feet > g.top && feet <= g.floor + 2) {
                dog.vy = Math.max(VENT_VELOCITY, Math.min(dog.vy, 200) - 75);
                dog.grounded = dog.jumping = false;
                dog.airDash = true;
                dog.on = -1;
            }
        }
    }
}

// ── Barking ─────────────────────────────────────────────────────

function bark(run, strong) {
    const dog = run.dog;
    dog.barkTime = 0.4;
    dog.barkCooldown = strong ? 0.6 : 1;
    dog.barkBuffer = 0;
    dog.strong = strong;
    say(run, strong ? 'strong' : 'bark', middle(dog), dog.y + dog.height / 2);
    const reach = strong
        ? { x: dog.x - 170, y: dog.y - 130, width: dog.width + 340, height: 240 }
        : { x: dog.facingRight ? dog.x + 20 : dog.x - 120, y: dog.y - 60, width: dog.width + 100, height: 140 };
    if (strong) smash(run, reach);
    barkAt(run, reach, strong);
    barkAtBoss(run, reach, strong);
}

// Crates fall apart together with every crate that touches them.
function smash(run, reach) {
    const { level } = run, open = [];
    for (let c = Math.floor(reach.x / TILE); c <= (reach.x + reach.width) / TILE; c++)
        for (let r = Math.floor(reach.y / TILE); r <= (reach.y + reach.height) / TILE; r++) open.push([c, r]);
    while (open.length) {
        const [c, r] = open.pop();
        if (r < 0 || cellAt(level, c, r) !== CRATE) continue;
        level.grid[r * level.cols + c] = AIR;
        say(run, 'break', (c + 0.5) * TILE, (r + 0.5) * TILE);
        open.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
    }
}

// Which way the next goal is, as [x, y] signs, for the arrow in the status bar.
export function goalDirection(run) {
    const goal = run.hasNewspaper ? run.kostas : run.news ?? run.boss;
    const dx = goal.x + goal.width / 2 - (run.dog.x + run.dog.width / 2), dy = goal.y + goal.height - (run.dog.y + run.dog.height);
    return [Math.abs(dx) < 60 ? 0 : Math.sign(dx), Math.abs(dy) < 90 ? 0 : Math.sign(dy)];
}
