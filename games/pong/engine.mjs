import { STEP, COURT } from './court.mjs?v=stage-3';
import { touch } from './obstacles.mjs?v=stage-3';

export { STEP, COURT };
// The CPU reads each incoming shot once, and can read it wrong. `error` is how far
// off a slow, straight shot it may be; `pace` adds to that as the ball speeds up
// and `bounce` for every wall the shot uses. `aim` is how far from the middle of
// its paddle it tries to hit the ball.
const CPU = {
    easy: { speed: 270, reaction: 0.28, error: 28, pace: 24, bounce: 8, aim: 0 },
    normal: { speed: 365, reaction: 0.18, error: 19, pace: 19, bounce: 7, aim: 10 },
    hard: { speed: 455, reaction: 0.11, error: 14, pace: 15, bounce: 6, aim: 16 },
};
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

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
        this.ball.y = clamp(this.ball.y * scale, COURT.radius, height - COURT.radius);
        this.cpuTarget *= scale;
        this.path = null;
        for (const paddle of this.paddles) {
            const half = paddle.height / 2;
            paddle.y = clamp((paddle.y + half) * scale - half, 0, height - paddle.height);
        }
    }

    // `foe` is a championship opponent (foes.mjs); `relief`, 0 to 1, makes it err more.
    start({ mode = 'solo', difficulty = 'normal', foe = null, relief = 0 } = {}) {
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
        this.paddles = [26, COURT.width - 38].map((x, side) => {
            const height = COURT.paddleHeight * (side ? this.cpu.size : 1);
            return { x, height, y: (this.height - height) / 2, vy: 0 };
        });
        this.cpuTarget = this.height / 2;
        this.serve(this.random() < 0.5 ? -1 : 1);
    }

    serve(direction) {
        const angle = (this.random() * 0.6 + 0.2) * (this.random() < 0.5 ? -1 : 1);
        this.ball = {
            x: COURT.width / 2, y: this.height / 2, speed: COURT.ballSpeed,
            vx: direction * Math.cos(angle) * COURT.ballSpeed,
            vy: Math.sin(angle) * COURT.ballSpeed,
        };
        this.serveTime = 1.4;
        this.cpuRead = null;
        this.path = null;
        this.gone.clear();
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
            const cpu = side === 1 && this.mode === 'solo';
            const control = cpu ? { target: this.aimCPU() } : (input[side] || {});
            const pointing = Number.isFinite(control.target);
            const speed = cpu ? this.cpu.speed : pointing ? COURT.pointerSpeed : COURT.paddleSpeed;
            const paddle = this.paddles[side], previous = paddle.y;
            const distance = pointing
                ? control.target - (paddle.y + paddle.height / 2)
                : clamp(control.axis || 0, -1, 1) * speed * STEP;
            paddle.y = clamp(paddle.y + clamp(distance, -speed * STEP, speed * STEP),
                0, this.height - paddle.height);
            paddle.vy = (paddle.y - previous) / STEP;
        }
        if (this.phase === 'serving') {
            this.serveTime = Math.max(0, this.serveTime - STEP);
            if (this.serveTime <= 1e-9) {
                this.phase = 'playing';
                this.events.push({ type: 'serve' });
            }
            return;
        }
        this.moveBall();
        if (this.things.length && this.phase === 'playing') {
            touch(this.ball, this.things, this.time, this.height, STEP, this.gone, event => {
                this.events.push(event);
                // A changed course is a new shot to read.
                if (event.type !== 'boost') this.cpuRead = null;
            });
        }
        if (this.ball.x < -COURT.radius) this.score(1);
        else if (this.ball.x > COURT.width + COURT.radius) this.score(0);
    }

    // Where the ball will meet a side's paddle, after any bounces. With obstacles
    // it may come back before it gets there; then `comes` is false.
    arrival(side) {
        const ball = this.ball, paddle = this.paddles[side];
        const face = side === 0 ? paddle.x + COURT.paddleWidth + COURT.radius : paddle.x - COURT.radius;
        if (this.things.length) return this.path?.side === side ? this.path : this.path = this.lookAhead(side, face);
        const flight = Math.max(0, (face - ball.x) / ball.vx);
        const span = this.height - 2 * COURT.radius;
        const projected = ball.y - COURT.radius + ball.vy * flight;
        const wrapped = ((projected % (2 * span)) + 2 * span) % (2 * span);
        return { comes: true, y: COURT.radius + (wrapped > span ? 2 * span - wrapped : wrapped),
            bounces: Math.abs(Math.floor(projected / span)), at: this.time + flight };
    }

    // Plays the shot forward to the next paddle. The result holds until someone hits the ball.
    lookAhead(side, face) {
        const ball = { ...this.ball }, gone = new Set(this.gone), low = COURT.radius, high = this.height - COURT.radius;
        let time = this.time, bounces = 0;
        for (let steps = 0; steps < 1200; steps++) {
            if (side ? ball.x >= face : ball.x <= face) return { comes: true, side, y: ball.y, bounces, at: time };
            if (side ? ball.x < 45 : ball.x > COURT.width - 45) break;
            time += STEP;
            ball.x += ball.vx * STEP; ball.y += ball.vy * STEP;
            if (ball.y < low) { ball.y = 2 * low - ball.y; ball.vy *= -1; bounces++; }
            if (ball.y > high) { ball.y = 2 * high - ball.y; ball.vy *= -1; bounces++; }
            touch(ball, this.things, time, this.height, STEP, gone, event => { if (event.type !== 'boost') bounces++; });
        }
        return { comes: false, side, y: this.height / 2, bounces, at: time };
    }

    aimCPU() {
        const ball = this.ball, cpu = this.cpu, me = this.paddles[1], you = this.paddles[0];
        const arrival = this.phase === 'playing' && ball.vx > 0 ? this.arrival(1) : null;
        if (!arrival?.comes) {
            this.cpuRead = null;
            return this.cpuTarget = cpu.home === 'mirror' ? you.y + you.height / 2
                : cpu.home === 'stay' ? me.y + me.height / 2 : this.height / 2;
        }
        if (!this.cpuRead) {
            const haste = (ball.speed - COURT.ballSpeed) / (COURT.maxBallSpeed - COURT.ballSpeed);
            const spread = cpu.error + cpu.pace * haste + cpu.bounce * Math.min(arrival.bounces, 3);
            const bell = (this.random() + this.random() + this.random() + this.random() - 2) * 1.732;
            this.cpuRead = { wait: cpu.reaction, offset: bell * spread + this.placement(arrival), swipe: this.random() < 0.5 ? -1 : 1 };
        }
        this.cpuRead.wait -= STEP;
        if (this.cpuRead.wait <= 0) {
            this.cpuTarget = arrival.y + this.cpuRead.offset;
            // A spinner starts a little to one side and sweeps through the ball.
            if (cpu.style === 'spin') this.cpuTarget += this.cpuRead.swipe * (arrival.at - this.time < 0.06 ? 30 : -16);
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

    moveBall() {
        const ball = this.ball;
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
                this.events.push({ type: 'wall', x: ball.x, y: ball.y });
            } else {
                this.returnShot(hit);
            }
        }
    }

    returnShot(side) {
        const ball = this.ball, paddle = this.paddles[side];
        const offset = clamp((ball.y - paddle.y - paddle.height / 2) / (paddle.height / 2), -1, 1);
        ball.speed = Math.min(ball.speed + (side ? this.cpu.power : 28), COURT.maxBallSpeed);
        const aimedY = Math.sin(offset * 1.02) * ball.speed
            + clamp(paddle.vy, -COURT.paddleSpeed, COURT.paddleSpeed) * 0.24;
        // Keep enough horizontal velocity to cross the court even on edge hits.
        ball.vy = clamp(aimedY, -ball.speed * 0.88, ball.speed * 0.88);
        ball.vx = (side === 0 ? 1 : -1) * Math.sqrt(ball.speed ** 2 - ball.vy ** 2);
        this.path = null;
        ball.used = 0;
        this.rally++;
        this.bestRally = Math.max(this.bestRally, this.rally);
        this.events.push({ type: 'hit', side, x: ball.x, y: ball.y });
    }

    score(side) {
        this.scores[side]++;
        this.lastScorer = side;
        this.rally = 0;
        this.events.push({ type: 'point', side });
        if (this.scores[side] === COURT.winningScore) {
            this.winner = side;
            this.phase = 'over';
        } else {
            // The player who conceded receives the next serve.
            this.serve(side === 0 ? 1 : -1);
        }
    }
}
