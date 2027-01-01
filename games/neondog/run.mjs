// Every rule of a run: the level, the dog, the drones and the delivery.
// Nothing here draws or reads input devices, so tests can play whole runs.
export const TILE = 50;
export const FLOOR_Y = 450;
export const WORLD_HEIGHT = 560;
export const LEVEL_TILES = 150;
export const LEVEL_WIDTH = LEVEL_TILES * TILE;
export const PIT = 0, GROUND = 1, PUDDLE = 2, WIRE = 3;

const GRAVITY = 1200;
const JUMP_VELOCITY = -600;
const SHORT_JUMP_VELOCITY = -390; // what is left when the button is let go early
const RUN_SPEED = 300;
const JUMP_BUFFER = 0.12; // a press just before landing still jumps
const COYOTE_TIME = 0.1;  // so does one just after running off an edge
const KNOCKBACK_TIME = 0.18;
const FOOT_INSET = 14;    // the paws are narrower than the body
const START_X = 100;

const overlaps = (a, b, inset = 0) =>
    a.x < b.x + b.width - inset && a.x + a.width - inset > b.x &&
    a.y < b.y + b.height - inset && a.y + a.height - inset > b.y;

export function generateLevel(random = Math.random) {
    const tiles = new Array(LEVEL_TILES).fill(GROUND);
    const platforms = [], entities = [];

    // Every obstacle is followed by at least three plain tiles, so there is
    // always room to land and jump again.
    let plain = 0;
    for (let c = 14; c < LEVEL_TILES - 12; c++) {
        const roll = random();
        if (plain >= 3 && roll < 0.1) {
            tiles[c] = tiles[c + 1] = tiles[c + 2] = PIT;
            c += 2;
            plain = 0;
        } else if (plain >= 3 && roll < 0.35) {
            tiles[c] = roll < 0.24 ? PUDDLE : WIRE;
            plain = 0;
        } else {
            plain++;
            if (random() < 0.1) entities.push(drone(c * TILE, FLOOR_Y - 100 - random() * 30, 50));
        }
    }

    // Pipes climb like a staircase. The newspaper waits on top of one.
    let news = null, cooldown = 0;
    for (let c = 12; c < LEVEL_TILES - 20; c++) {
        cooldown--;
        const overdue = !news && c > LEVEL_TILES / 2.5;
        if (!overdue && (random() >= 0.15 || cooldown > 0)) continue;
        cooldown = 10;
        const steps = 2 + Math.floor(random() * 2);
        const baseY = FLOOR_Y - 115 - random() * 25;
        for (let i = 0; i < steps; i++) {
            const pipe = { x: c * TILE + i * 110, y: baseY - i * 85, width: 120 + random() * 60, height: 25 };
            platforms.push(pipe);
            if (!news && c > LEVEL_TILES / 3 && i === steps - 1) {
                news = { type: 'news', x: pipe.x + pipe.width / 2 - 20, y: pipe.y - 50, width: 40, height: 40 };
                entities.push(news);
            } else if (random() < 0.3) {
                entities.push(drone(pipe.x + 10, pipe.y - 60, 40));
            }
        }
    }

    const kostas = { type: 'hobo', x: (LEVEL_TILES - 5) * TILE, y: FLOOR_Y - 100, width: 100, height: 100 };
    entities.push(kostas);
    return { tiles, platforms, entities, news, kostas };
}

function drone(x, y, size) {
    return { type: 'drone', x, y, vx: 0, vy: 0, width: size, height: size, stunned: 0, wasStunned: false };
}

export function createRun(random = Math.random) {
    return {
        ...generateLevel(random),
        time: 0, lives: 3, distance: 0, bonus: 0, score: 0,
        hasNewspaper: false,
        asking: 0,     // Kostas wants the newspaper first
        outcome: null, // 'gameover' or 'victory'
        events: [],    // what just happened, for effects
        dog: {
            x: START_X, y: FLOOR_Y - 48, vx: 0, vy: 0, width: 60, height: 48,
            facingRight: true, grounded: true, state: 'idle',
            jumpBuffer: 0, coyote: 0, jumping: false,
            barkBuffer: 0, barkCooldown: 0, barkTime: 0,
            invincible: 0, knockback: 0, landing: 0
        }
    };
}

export const tileAt = (run, x) => run.tiles[Math.floor(x / TILE)] ?? GROUND;

const paws = dog => [dog.x + FOOT_INSET, dog.x + dog.width - FOOT_INSET];

// jumpPressed and barkPressed are true only for the step of the press.
export function step(run, input, dt) {
    if (run.outcome) return;
    const dog = run.dog;
    run.time += dt;
    for (const timer of ['jumpBuffer', 'coyote', 'barkBuffer', 'barkCooldown', 'barkTime', 'invincible', 'knockback', 'landing']) {
        dog[timer] = Math.max(0, dog[timer] - dt);
    }
    run.asking = Math.max(0, run.asking - dt);
    if (input.jumpPressed) dog.jumpBuffer = JUMP_BUFFER;
    if (input.barkPressed) dog.barkBuffer = 0.3;

    if (dog.barkBuffer > 0 && dog.barkCooldown <= 0 && dog.grounded) bark(run);

    if (dog.barkTime > 0) {
        dog.vx = 0;
    } else if (dog.knockback <= 0) {
        const direction = (input.right ? 1 : 0) - (input.left ? 1 : 0);
        dog.vx = direction * RUN_SPEED;
        if (direction) dog.facingRight = direction > 0;
        if (dog.jumpBuffer > 0 && (dog.grounded || dog.coyote > 0)) {
            dog.vy = JUMP_VELOCITY;
            dog.grounded = false;
            dog.jumping = true;
            dog.jumpBuffer = dog.coyote = dog.landing = 0;
        }
    }
    if (dog.jumping && !input.jump) {
        dog.vy = Math.max(dog.vy, SHORT_JUMP_VELOCITY);
        dog.jumping = false;
    }

    moveDog(run, dt);
    if (run.outcome) return;
    dog.state = dog.barkTime > 0 ? 'bark' : !dog.grounded || dog.landing > 0 ? 'jump' : dog.vx ? 'run' : 'idle';

    run.distance = Math.max(run.distance, Math.floor(dog.x - START_X));
    for (const e of [...run.entities]) {
        if (run.outcome) break;
        if (e.type === 'drone') moveDrone(run, e, dt);
        else if (e.type === 'news') {
            if (!overlaps(dog, e)) continue;
            run.hasNewspaper = true;
            run.entities.splice(run.entities.indexOf(e), 1);
            run.events.push({ type: 'news', x: e.x + 20, y: e.y + 20 });
        } else if (overlaps(dog, e)) {
            if (run.hasNewspaper) run.outcome = 'victory';
            else run.asking = 1.5;
        }
    }
    run.score = run.distance + run.bonus;
}

function moveDog(run, dt) {
    const dog = run.dog;
    const wasGrounded = dog.grounded;
    const feetBefore = dog.y + dog.height;
    dog.vy += GRAVITY * dt;
    if (dog.vy >= 0) dog.jumping = false;
    dog.x = Math.max(0, Math.min(LEVEL_WIDTH - dog.width, dog.x + dog.vx * dt));
    dog.y += dog.vy * dt;

    // Below street level the sides of a pit are solid.
    if (feetBefore > FLOOR_Y + 12) {
        let [left, right] = paws(dog);
        if (tileAt(run, left) !== PIT) dog.x = (Math.floor(left / TILE) + 1) * TILE - FOOT_INSET;
        else if (tileAt(run, right) !== PIT) dog.x = Math.floor(right / TILE) * TILE - dog.width + FOOT_INSET - 0.01;
    }

    dog.grounded = false;
    const [left, right] = paws(dog);
    if (dog.vy >= 0) {
        const feet = dog.y + dog.height;
        let landing = null;
        for (const p of run.platforms) {
            if (right > p.x && left < p.x + p.width && feet >= p.y && feetBefore <= p.y + 12) landing = p.y;
        }
        const overGround = tileAt(run, left) !== PIT || tileAt(run, right) !== PIT;
        if (landing === null && overGround && feet >= FLOOR_Y && feetBefore <= FLOOR_Y + 12) landing = FLOOR_Y;
        if (landing !== null) {
            dog.y = landing - dog.height;
            dog.vy = 0;
            dog.grounded = true;
            if (!wasGrounded) dog.landing = 0.15;
            if (landing === FLOOR_Y && [PUDDLE, WIRE].some(t => tileAt(run, left) === t || tileAt(run, right) === t)) hurt(run);
        }
    }
    if (wasGrounded && !dog.grounded && dog.vy >= 0) dog.coyote = COYOTE_TIME;
    if (dog.y > WORLD_HEIGHT + 60) fall(run);
}

function loseLife(run) {
    const dog = run.dog;
    run.lives--;
    dog.invincible = 1.5;
    run.events.push({ type: 'hurt', x: dog.x + dog.width / 2, y: Math.min(dog.y, FLOOR_Y) + dog.height / 2 });
    if (run.lives <= 0) run.outcome = 'gameover';
}

function hurt(run, from = null) {
    const dog = run.dog;
    if (dog.invincible > 0) return;
    loseLife(run);
    const awayRight = from === null ? !dog.facingRight : dog.x + dog.width / 2 > from;
    dog.vx = awayRight ? 150 : -150;
    dog.vy = -300;
    dog.grounded = dog.jumping = false;
    dog.knockback = KNOCKBACK_TIME;
}

// A fall costs one life and puts the dog back on firm ground before the pit.
function fall(run) {
    const dog = run.dog;
    loseLife(run);
    let c = Math.floor((dog.x + dog.width / 2) / TILE);
    while (c > 1 && !(run.tiles[c] === GROUND && run.tiles[c - 1] === GROUND && run.tiles[c + 1] === GROUND)) c--;
    dog.x = (c + 0.5) * TILE - dog.width / 2;
    dog.y = FLOOR_Y - dog.height;
    dog.vx = dog.vy = 0;
    dog.grounded = true;
    dog.jumping = false;
}

function bark(run) {
    const dog = run.dog;
    dog.barkTime = 0.4;
    dog.barkCooldown = 1;
    dog.barkBuffer = 0;
    const reach = { x: dog.facingRight ? dog.x + dog.width : dog.x - 120, y: dog.y - 60, width: 120, height: 140 };
    for (const e of run.entities) {
        if (e.type !== 'drone' || !overlaps(reach, e)) continue;
        if (!e.wasStunned) run.bonus += 10;
        run.events.push({ type: 'stun', x: e.x + e.width / 2, y: e.y + e.height / 2, bonus: !e.wasStunned });
        e.wasStunned = true;
        e.stunned = 3;
        e.vy = -100;
    }
}

function moveDrone(run, e, dt) {
    const dog = run.dog;
    // Drones wait for the dog to come near, whatever the screen shows, and
    // are gone once they are far behind.
    if (e.x > dog.x + 850) return;
    if (e.x < dog.x - 1500 || e.y > WORLD_HEIGHT + 200) {
        run.entities.splice(run.entities.indexOf(e), 1);
        return;
    }
    if (e.stunned > 0) {
        e.stunned = Math.max(0, e.stunned - dt);
        e.vy += GRAVITY * dt;
        e.y += e.vy * dt;
        if (e.y + e.height > FLOOR_Y && e.y + e.height < FLOOR_Y + 30 && tileAt(run, e.x + e.width / 2) !== PIT) {
            e.y = FLOOR_Y - e.height;
            e.vy = 0;
        }
        return;
    }
    e.x -= 120 * dt;
    e.y += Math.sin(run.time * 3.3 + e.width) * 50 * dt;
    if (overlaps(dog, e, 10)) hurt(run, e.x + e.width / 2);
}

// Which way the next goal is, for the arrow in the status bar.
export function goalDirection(run) {
    const goal = run.hasNewspaper ? run.kostas : run.news;
    const gap = goal.x + goal.width / 2 - (run.dog.x + run.dog.width / 2);
    return Math.abs(gap) < 60 ? 0 : Math.sign(gap);
}
