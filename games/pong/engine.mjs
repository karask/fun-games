import { STEP, COURT } from './court.mjs?v=stage-5';
import { touch, drift } from './obstacles.mjs?v=stage-5';
import { Powers, SMASH_SPEED } from './powers.mjs?v=stage-5';
import { BossMoves } from './boss-moves.mjs?v=stage-5';

export { STEP, COURT };
// The CPU reads each incoming shot once, and can read it wrong. `error` is how far
// off a slow, straight shot it may be; `pace` adds to that as the ball speeds up
// and `bounce` for every wall the shot uses. `aim` is how far from the middle of
// its paddle it tries to hit the ball.
const CPU = {
    easy: { speed: 270, reaction: 0.28, error: 28, pace: 24, bounce: 8, aim: 0 },
    normal: { speed: 365, reaction: 0.18, error: 19, pace: 19, bounce: 7, aim: 10 },
    hard: { speed: 455, reaction: 0.11, error: 14, pace: 15, bounce: 6, aim: 16, smash: true },
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const heatOf = ball => (ball.speed - COURT.ballSpeed) / (COURT.maxBallSpeed - COURT.ballSpeed);

export class FrameClock {
    constructor() { this.reset(); }
    reset() { this.last = null; this.remainder = 0; }
    advance(timestamp, step) {
        if (this.last === null) { this.last = timestamp; return; }
        const elapsed = (timestamp - this.last) / 1000;
        this.last = timestamp;
        if (elapsed < 0 || elapsed > 0.25) { this.remainder = 0; return; }
        this.remainder += Math.min(elapsed, 0.1);
        while (this.remainder + 1e-9 >= STEP) {
            step();
            this.remainder = Math.max(0, this.remainder - STEP);
        }
    }
}

export class PongMatch {
    constructor(random = Math.random) {
        this.random = random;
        this.height = COURT.height;
        this.start();
        this.phase = 'menu';
    }

    // The distance between the walls follows the screen, even during a match.
    resize(height) {
        const scale = height / this.height;
        if (scale === 1) return;
        this.height = height;
        for (const ball of this.balls) { ball.y = clamp(ball.y * scale, COURT.radius, height - COURT.radius); ball.path = null; }
        for (const thing of [...this.powers.orbs, ...this.boss.shots, ...this.boss.clouds]) thing.y *= scale;
        this.cpuTarget *= scale;
        for (const paddle of this.paddles) {
            const half = paddle.height / 2;
            paddle.y = clamp((paddle.y + half) * scale - half, 0, height - paddle.height);
        }
    }

    // `foe` is a championship opponent (foes.mjs); `relief`, 0 to 1, makes it err more.
    // `powers` puts powers, smashes and curves in the match.
    start({ mode = 'solo', difficulty = 'normal', foe = null, relief = 0, powers = false } = {}) {
        this.mode = mode;
        this.difficulty = difficulty;
        this.foe = foe;
        this.cpu = { aim: 0, size: 1, power: 28, style: 'plain', home: 'centre', ...(foe || CPU[difficulty]) };
        if (foe) for (const key of ['error', 'pace', 'bounce']) this.cpu[key] *= 1 + relief;
        this.things = foe?.things || [];
        this.time = 0;
        this.gone = new Set();
        this.scores = [0, 0];
        this.rally = 0;
        this.bestRally = 0;
        this.winner = null;
        this.lastScorer = null;
        this.events = [];
        this.powersOn = powers;
        this.powers = new Powers(this, powers);
        this.boss = new BossMoves(this, foe);
        this.paddles = [26, COURT.width - 38].map((x, side) => {
            const height = COURT.paddleHeight * (side ? this.cpu.size : 1);
            return { x, base: height, height, y: (this.height - height) / 2, vy: 0 };
        });
        this.cpuTarget = this.height / 2;
        this.serve(this.random() < 0.5 ? -1 : 1);
    }

    // The ball that matters most: the first one, or the only one.
    get ball() { return this.balls[0]; }
    set ball(ball) { this.balls = [ball]; }

    serve(direction) {
        const angle = (this.random() * 0.6 + 0.2) * (this.random() < 0.5 ? -1 : 1);
        this.ball = {
            x: COURT.width / 2, y: this.height / 2, speed: COURT.ballSpeed,
            vx: direction * Math.cos(angle) * COURT.ballSpeed,
            vy: Math.sin(angle) * COURT.ballSpeed, curve: 0, owner: null,
        };
        this.serveTime = 1.4;
        this.splitNext = false;
        this.gone.clear();
        this.things.forEach((thing, i) => { if (thing.summoned) this.gone.add(i); });
        this.powers.clearCourt();
        this.boss.clear();
        this.phase = 'serving';
    }

    pause() {
        if (this.phase !== 'playing' && this.phase !== 'serving') return;
        this.beforePause = this.phase;
        this.phase = 'paused';
    }

    resume() {
        if (this.phase === 'paused') this.phase = this.beforePause;
    }

    step(input = []) {
        this.events = [];
        if (this.phase !== 'playing' && this.phase !== 'serving') return;
        this.time += STEP;
        for (let side = 0; side < 2; side++) {
            const cpu = side === 1 && this.mode === 'solo', paddle = this.paddles[side];
            const height = paddle.base * this.powers.size(side);
            if (height !== paddle.height) { paddle.y += (paddle.height - height) / 2; paddle.height = height; paddle.y = clamp(paddle.y, 0, this.height - height); }
            const control = cpu ? { target: this.aimCPU() } : (input[side] || {});
            if (control.smash || cpu && this.cpu.smash) this.powers.arm(side);
            const pointing = Number.isFinite(control.target);
            const speed = (cpu ? this.cpu.speed : pointing ? COURT.pointerSpeed : COURT.paddleSpeed) * this.powers.pace(side);
            const previous = paddle.y;
            const distance = pointing
                ? control.target - (paddle.y + paddle.height / 2)
                : clamp(control.axis || 0, -1, 1) * speed * STEP;
            paddle.y = clamp(paddle.y + clamp(distance, -speed * STEP, speed * STEP),
                0, this.height - paddle.height);
            paddle.vy = (paddle.y - previous) / STEP;
        }
        this.powers.step();
        this.boss.step();
        if (this.phase === 'serving') {
            this.serveTime = Math.max(0, this.serveTime - STEP);
            if (this.serveTime <= 1e-9) {
                this.phase = 'playing';
                this.events.push({ type: 'serve' });
            }
            return;
        }
        for (const ball of [...this.balls]) {
            this.moveBall(ball);
            drift(ball, STEP);
            // A ball that nobody has reached for a while flies free of the obstacles.
            ball.idle = (ball.idle || 0) + STEP;
            if (ball.idle > 5 && !ball.free) { ball.free = true; ball.path = ball.read = null; }
            if (this.things.length && !ball.free) {
                touch(ball, this.things, this.time, this.height, STEP, this.gone, event => {
                    this.events.push(event);
                    // A changed course is a new shot to read.
                    if (event.type !== 'boost') ball.read = null;
                    // Another ball may have been counting on a block that is gone.
                    if (event.type === 'shatter') for (const other of this.balls) if (other !== ball) other.path = null;
                });
            }
            const side = ball.x < 8 ? 0 : ball.x > COURT.width - 8 ? 1 : null;
            if (side !== null && this.powers.shields[side]) {
                this.powers.shields[side] = false;
                ball.vx = (side ? -1 : 1) * Math.abs(ball.vx); ball.x = side ? COURT.width - 46 : 46;
                ball.path = ball.read = null; ball.used = 0; ball.owner = side;
                this.events.push({ type: 'shield', side, x: side ? COURT.width : 0, y: ball.y });
            }
            if (ball.x < -COURT.radius) return this.score(1, ball);
            if (ball.x > COURT.width + COURT.radius) return this.score(0, ball);
        }
        this.balls = this.balls.filter(ball => ball.turns === undefined || ball.turns > 0);
    }

    // Two short-lived copies fan out from a ball, flying away from `side`.
    split(ball, side) {
        for (const turn of [-.34, .34]) {
            if (this.balls.length >= 5) return;
            const angle = Math.atan2(ball.vy, Math.abs(ball.vx)) * .5 + turn, speed = Math.min(ball.base || ball.speed, 620);
            this.balls.push({ x: ball.x, y: ball.y, speed, vx: (side ? -1 : 1) * Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                curve: 0, owner: side, used: ball.used, turns: 2 });
        }
        this.events.push({ type: 'split', x: ball.x, y: ball.y, side });
    }

    // Where a ball will meet a side's paddle, after any bounces. With obstacles
    // it may come back before it gets there; then `comes` is false.
    arrival(side, ball = this.ball) {
        const paddle = this.paddles[side];
        const face = side === 0 ? paddle.x + COURT.paddleWidth + COURT.radius : paddle.x - COURT.radius;
        if (this.things.length || ball.curve) return ball.path?.side === side ? ball.path : ball.path = this.lookAhead(side, face, ball);
        const flight = Math.max(0, (face - ball.x) / ball.vx);
        const span = this.height - 2 * COURT.radius;
        const projected = ball.y - COURT.radius + ball.vy * flight;
        const wrapped = ((projected % (2 * span)) + 2 * span) % (2 * span);
        return { comes: true, y: COURT.radius + (wrapped > span ? 2 * span - wrapped : wrapped),
            bounces: Math.abs(Math.floor(projected / span)), at: this.time + flight };
    }

    // Plays the shot forward to the next paddle. The result holds until someone hits the ball.
    lookAhead(side, face, from) {
        const ball = { ...from }, gone = new Set(this.gone), low = COURT.radius, high = this.height - COURT.radius;
        let time = this.time, bounces = 0;
        for (let steps = 0; steps < 1200; steps++) {
            if (side ? ball.x >= face : ball.x <= face) return { comes: true, side, y: ball.y, bounces, at: time };
            if (side ? ball.x < 45 : ball.x > COURT.width - 45) break;
            time += STEP;
            ball.x += ball.vx * STEP; ball.y += ball.vy * STEP;
            if (ball.y < low) { ball.y = 2 * low - ball.y; ball.vy *= -1; ball.curve = 0; bounces++; }
            if (ball.y > high) { ball.y = 2 * high - ball.y; ball.vy *= -1; ball.curve = 0; bounces++; }
            drift(ball, STEP);
            if (this.things.length && !ball.free) touch(ball, this.things, time, this.height, STEP, gone, event => { if (event.type !== 'boost') bounces++; });
        }
        return { comes: false, side, y: this.height / 2, bounces, at: time };
    }

    // The ball that will reach a side first, with its arrival.
    threat(side) {
        let first = null;
        if (this.phase !== 'playing') return first;
        for (const ball of this.balls) {
            if (side ? ball.vx <= 0 : ball.vx >= 0) continue;
            const arrival = this.arrival(side, ball);
            // A ball already past the paddle cannot be helped.
            if (!arrival.comes || (side ? ball.x > this.paddles[1].x : ball.x < this.paddles[0].x + COURT.paddleWidth)) continue;
            if (!first || arrival.at < first.arrival.at) first = { ball, arrival };
        }
        return first;
    }

    aimCPU() {
        const cpu = this.cpu, me = this.paddles[1], you = this.paddles[0], threat = this.threat(1);
        for (const ball of this.balls) if (ball.vx < 0) ball.read = null;
        if (!threat) {
            return this.cpuTarget = cpu.home === 'mirror' ? you.y + you.height / 2
                : cpu.home === 'stay' ? me.y + me.height / 2 : this.height / 2;
        }
        const { ball, arrival } = threat;
        if (!ball.read) {
            const spread = cpu.error + cpu.pace * heatOf(ball) + cpu.bounce * Math.min(arrival.bounces, 3) + Math.abs(ball.curve || 0) * .022;
            const bell = (this.random() + this.random() + this.random() + this.random() - 2) * 1.732;
            ball.read = { wait: cpu.reaction, offset: bell * spread + this.placement(arrival), swipe: this.random() < 0.5 ? -1 : 1 };
        }
        ball.read.wait -= STEP;
        if (ball.read.wait <= 0) {
            this.cpuTarget = arrival.y + ball.read.offset;
            // A spinner starts a little to one side and sweeps through the ball.
            if (cpu.style === 'spin') this.cpuTarget += ball.read.swipe * (arrival.at - this.time < 0.06 ? 30 : -16);
        }
        return this.cpuTarget;
    }

    // Which part of its paddle the CPU wants to hit with. A paddle held below the
    // ball (positive) sends it up, towards y = 0.
    placement(arrival) {
        const cpu = this.cpu, you = this.paddles[0];
        if (cpu.style === 'away') return (you.y + you.height / 2 > this.height / 2 ? 1 : -1) * 20 * cpu.size;
        if (cpu.style === 'walls') return (arrival.y < this.height / 2 ? 1 : -1) * 26 * cpu.size;
        if (cpu.style === 'wild') return (this.random() * 2 - 1) * 30;
        return (this.random() * 2 - 1) * cpu.aim;
    }

    moveBall(ball) {
        let remaining = STEP;
        // Resolve the earliest contact so fast shots cannot skip a paddle or
        // bounce through it when a wall contact happens in the same step.
        for (let contacts = 0; contacts < 4 && remaining > 1e-9; contacts++) {
            let time = remaining, hit = null;
            const wallTime = ball.vy < 0
                ? (COURT.radius - ball.y) / ball.vy
                : (this.height - COURT.radius - ball.y) / ball.vy;
            if (wallTime >= 0 && wallTime <= time) { time = wallTime; hit = 'wall'; }
            const side = ball.vx < 0 ? 0 : 1, paddle = this.paddles[side];
            const face = side === 0 ? paddle.x + COURT.paddleWidth + COURT.radius : paddle.x - COURT.radius;
            const paddleTime = (face - ball.x) / ball.vx;
            const contactY = ball.y + ball.vy * paddleTime;
            if (paddleTime >= 0 && paddleTime <= time &&
                contactY >= paddle.y - COURT.radius &&
                contactY <= paddle.y + paddle.height + COURT.radius) {
                time = paddleTime;
                hit = side;
            }
            ball.x += ball.vx * time;
            ball.y += ball.vy * time;
            remaining -= time;
            if (hit === null) break;
            if (hit === 'wall') {
                ball.vy *= -1;
                ball.curve = 0;
                this.events.push({ type: 'wall', x: ball.x, y: ball.y });
            } else {
                this.returnShot(hit, ball);
            }
        }
    }

    returnShot(side, ball = this.ball) {
        const paddle = this.paddles[side], powers = this.powers;
        const offset = clamp((ball.y - paddle.y - paddle.height / 2) / (paddle.height / 2), -1, 1);
        // After a smash the ball goes back to the speed it had.
        ball.speed = Math.min((ball.base || ball.speed) + (side ? this.cpu.power : 28), COURT.maxBallSpeed);
        ball.base = null;
        const smash = powers.armed[side];
        if (smash) { powers.armed[side] = false; ball.base = ball.speed; ball.speed = SMASH_SPEED; }
        const swing = clamp(paddle.vy, -COURT.paddleSpeed, COURT.paddleSpeed);
        const aimedY = Math.sin(offset * 1.02) * ball.speed * (smash ? .8 : 1) + swing * 0.24;
        // Keep enough horizontal velocity to cross the court even on edge hits.
        ball.vy = clamp(aimedY, -ball.speed * 0.88, ball.speed * 0.88);
        ball.vx = (side === 0 ? 1 : -1) * Math.sqrt(ball.speed ** 2 - ball.vy ** 2);
        // A fast swing makes the shot bend back on its way.
        const extra = Math.max(0, Math.abs(swing) - 200);
        ball.curve = this.powersOn && !smash ? -Math.sign(swing) * extra * 2.4 : 0;
        ball.path = ball.read = null;
        ball.used = ball.idle = 0;
        ball.free = false;
        ball.owner = side;
        if (ball.turns !== undefined) ball.turns--;
        this.rally++;
        this.bestRally = Math.max(this.bestRally, this.rally);
        this.events.push({ type: 'hit', side, x: ball.x, y: ball.y, smash, curve: ball.curve, offset });
        if (this.powersOn && !smash) powers.charge(side);
        if (side && this.splitNext) { this.splitNext = false; this.split(ball, 1); }
    }

    score(side, ball = this.ball) {
        this.scores[side]++;
        this.lastScorer = side;
        this.rally = 0;
        this.events.push({ type: 'point', side, y: ball.y });
        if (this.scores[side] === COURT.winningScore) {
            this.winner = side;
            this.phase = 'over';
        } else {
            // The player who conceded receives the next serve.
            this.serve(side === 0 ? 1 : -1);
        }
    }
}
