import { COURT } from './court.mjs?v=stage-5';

// Things that stand on a championship court. `x` is in court units and `y` is a
// share of the distance between the walls, so a court works at any shape.
//   post    a round bumper; can drift up and down or circle the middle
//   bar     a long bumper lying across the court; can slide
//   block   a bar that shatters when hit and grows back for the next serve
//   flow    a current that carries the ball sideways
//   boost   a pad that speeds the ball up
//   well    gravity that bends the ball towards its middle
//   portal  a pair of holes: in through one, out through the other, once per shot
const R = COURT.radius;
const SLOWEST = .34; // Least share of its speed that the ball keeps towards a goal.

export function place(thing, time, height) {
    let { x, y } = thing;
    y *= height;
    if (thing.circle) {
        const turn = time / thing.period * Math.PI * 2 + (thing.phase || 0);
        x = COURT.width / 2 + Math.cos(turn) * thing.circle; y = height / 2 + Math.sin(turn) * thing.circle * .86;
    } else if (thing.slide) y += Math.sin(time / thing.period * Math.PI * 2 + (thing.phase || 0)) * thing.slide * height;
    return { x, y, half: (thing.half || 0) * height, r: thing.r };
}

// Keeps the ball's speed, and enough of it towards a goal that no rally stalls.
function steady(ball, vx, vy) {
    const least = ball.speed * SLOWEST, size = Math.hypot(vx, vy) || 1;
    vx *= ball.speed / size; vy *= ball.speed / size;
    if (Math.abs(vx) < least) { vx = vx < 0 ? -least : least; vy = Math.sign(vy || 1) * Math.sqrt(ball.speed ** 2 - vx ** 2); }
    ball.vx = vx; ball.vy = vy;
}

// A swung paddle leaves the ball curving for a moment.
export function drift(ball, step) {
    if (!ball.curve) return;
    steady(ball, ball.vx, ball.vy + ball.curve * step);
    ball.curve *= 1 - step / .55;
    if (Math.abs(ball.curve) < 12) ball.curve = 0;
}

// Applies every obstacle to the ball for one step. `gone` holds the shattered blocks.
// The same function moves the real ball and looks ahead, so both always agree.
export function touch(ball, things, time, height, step, gone, tell) {
    for (let i = 0; i < things.length; i++) {
        const thing = things[i];
        if (gone.has(i)) continue;
        if (thing.kind === 'flow') {
            if (Math.abs(ball.x - thing.x) < thing.w / 2 && Math.abs(ball.y - thing.y * height) < thing.h * height / 2) steady(ball, ball.vx, ball.vy + thing.push * step);
            continue;
        }
        if (thing.kind === 'well') {
            const dx = thing.x - ball.x, dy = thing.y * height - ball.y, away = Math.hypot(dx, dy);
            if (away > 1 && away < thing.r) { const pull = thing.pull * Math.sin(away / thing.r * Math.PI) * step; steady(ball, ball.vx + dx / away * pull, ball.vy + dy / away * pull); }
            continue;
        }
        if (thing.kind === 'boost') {
            const inside = Math.hypot(ball.x - thing.x, ball.y - thing.y * height) < thing.r + R * .5;
            if (inside && ball.pad !== i) {
                ball.pad = i; ball.speed = Math.max(ball.speed, Math.min(COURT.maxBallSpeed, ball.speed + 110)); steady(ball, ball.vx, ball.vy);
                tell?.({ type: 'boost', x: ball.x, y: ball.y, i });
            } else if (!inside && ball.pad === i) ball.pad = null;
            continue;
        }
        if (thing.kind === 'portal') {
            // Each pair works once per shot, so a ball can never circle through it.
            if ((ball.used || 0) & 1 << i) continue;
            const ends = [[thing.x, thing.y * height], [thing.x2, thing.y2 * height]];
            const near = ends.findIndex(([x, y]) => Math.hypot(ball.x - x, ball.y - y) < thing.r);
            if (near < 0) continue;
            tell?.({ type: 'portal', x: ball.x, y: ball.y, toX: ends[1 - near][0], toY: ends[1 - near][1], i });
            ball.used = (ball.used || 0) | 1 << i; [ball.x, ball.y] = ends[1 - near];
            continue;
        }
        const now = place(thing, time, height);
        const closest = Math.max(now.y - now.half, Math.min(now.y + now.half, ball.y));
        const dx = ball.x - now.x, dy = ball.y - closest, reach = now.r + R, away = Math.hypot(dx, dy);
        if (away >= reach) continue;
        const nx = away ? dx / away : -Math.sign(ball.vx), ny = away ? dy / away : 0;
        ball.x = now.x + nx * reach; ball.y = Math.max(R, Math.min(height - R, closest + ny * reach));
        const towards = ball.vx * nx + ball.vy * ny;
        if (towards >= 0) continue;
        // A trace of scatter, fixed by where the ball hit, breaks endless loops.
        const scatter = Math.sin(ball.x * 12.99 + ball.y * 78.23) * .09;
        const vx = ball.vx - 2 * towards * nx, vy = ball.vy - 2 * towards * ny;
        steady(ball, vx * Math.cos(scatter) - vy * Math.sin(scatter), vx * Math.sin(scatter) + vy * Math.cos(scatter));
        if (thing.kind === 'block') gone.add(i);
        tell?.({ type: thing.kind === 'block' ? 'shatter' : 'bump', x: ball.x - nx * R, y: ball.y - ny * R, i });
    }
}
