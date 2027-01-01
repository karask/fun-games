// What the dog, the enemies and the bosses all need.
import { TILE, AIR, GATE, cellAt, isSolid } from './builder.mjs?v=5';

export const GRAVITY = 1200, MAX_FALL = 900;
const KNOCKBACK_TIME = 0.18;

export const overlaps = (a, b, inset = 0) =>
    a.x < b.x + b.width - inset && a.x + a.width - inset > b.x &&
    a.y < b.y + b.height - inset && a.y + a.height - inset > b.y;

export const middle = o => o.x + o.width / 2;
export const cellUnder = (run, x, y) => cellAt(run.level, Math.floor(x / TILE), Math.floor(y / TILE));
export const solidAt = (run, x, y) => isSolid(cellUnder(run, x, y));
export const say = (run, type, x, y, more) => run.events.push({ type, x, y, ...more });

export function loseLife(run) {
    const dog = run.dog;
    run.lives--;
    run.falls++;
    dog.invincible = 1.5;
    dog.charge = 0;
    say(run, 'hurt', middle(dog), Math.min(dog.y, run.level.height - 60) + dog.height / 2);
    if (run.lives <= 0) run.outcome = 'gameover';
}

// Nothing touches the dog in the middle of a dash.
export function hurt(run, from = null) {
    const dog = run.dog;
    if (dog.invincible > 0 || dog.dash > 0) return;
    loseLife(run);
    const awayRight = from === null ? !dog.facingRight : middle(dog) > from;
    dog.vx = awayRight ? 150 : -150;
    dog.vy = -300;
    dog.grounded = dog.jumping = false;
    dog.on = -1;
    dog.knockback = KNOCKBACK_TIME;
}

// Energy gates close the ends of a boss's arena.
export function setGate(level, c, closed) {
    const bottom = Math.round(level.arena.floor / TILE);
    for (let r = 0; r < bottom; r++) level.grid[r * level.cols + c] = closed ? GATE : AIR;
}
