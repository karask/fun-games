import { COURT, STEP } from './court.mjs?v=stage-5';

// What a boss does besides returning the ball. Every move is announced by a
// short wind-up, so it can be seen coming.
const WIND_UP = .8;

export class BossMoves {
    constructor(match, foe) {
        this.match = match;
        this.list = foe?.moves || [];
        this.clear();
        this.turn = 0;
    }
    clear() { this.shots = []; this.clouds = []; this.casting = null; this.wait = 2.2; }
    // Once you have three points a boss loses its temper.
    get angry() { return this.list.length > 0 && this.match.scores[0] >= 3; }

    step() {
        const match = this.match;
        if (!this.list.length) return;
        for (const cloud of this.clouds) cloud.life -= STEP;
        this.clouds = this.clouds.filter(cloud => cloud.life > 0);
        if (match.phase !== 'playing') return;
        if (this.casting) {
            this.casting.left -= STEP;
            if (this.casting.left <= 0) { this.cast(this.casting.move); this.casting = null; }
        } else if ((this.wait -= STEP) <= 0) {
            const move = this.list[this.turn++ % this.list.length];
            this.casting = { move, left: WIND_UP };
            this.wait = move.every * (this.angry ? .62 : 1);
            match.events.push({ type: 'windup', move: move.kind });
        }
        const you = match.paddles[0], line = you.x + COURT.paddleWidth;
        for (const shot of this.shots) {
            shot.x += shot.vx * STEP; shot.y += shot.vy * STEP;
            if (shot.y < 8 || shot.y > match.height - 8) shot.vy *= -1;
            if (!shot.past && shot.x <= line + 6) {
                shot.past = true;
                if (shot.y > you.y - 7 && shot.y < you.y + you.height + 7) {
                    match.powers.left[0][shot.effect] = shot.effect === 'freeze' ? 2.2 : 5;
                    match.events.push({ type: 'struck', x: shot.x, y: shot.y, effect: shot.effect });
                    shot.x = -99;
                }
            }
        }
        this.shots = this.shots.filter(shot => shot.x > -20);
    }

    cast(move) {
        const match = this.match, boss = match.paddles[1], y = boss.y + boss.height / 2;
        match.events.push({ type: 'cast', move: move.kind, y });
        if (move.kind === 'shots') {
            // Fired at where you stand now: step aside.
            const you = match.paddles[0], aim = you.y + you.height / 2, count = move.count + (this.angry ? 1 : 0), flight = (boss.x - 40) / move.speed;
            for (let i = 0; i < count; i++) {
                const spread = (i - (count - 1) / 2) * 105;
                this.shots.push({ x: boss.x - 10, y, vx: -move.speed, vy: (aim + spread - y) / flight, effect: move.effect });
            }
        } else if (move.kind === 'ink') {
            for (let i = 0; i < move.count + (this.angry ? 1 : 0); i++) this.clouds.push({ x: 210 + match.random() * 330, y: (.15 + match.random() * .7) * match.height, r: 62 + match.random() * 22, life: 4.5, full: 4.5 });
        } else if (move.kind === 'summon') {
            match.things.forEach((thing, i) => {
                // Never on top of a ball.
                if (thing.summoned && !match.balls.some(ball => Math.abs(ball.x - thing.x) < 30)) match.gone.delete(i);
            });
            for (const ball of match.balls) ball.path = null;
        } else if (move.kind === 'split') match.powers.armed[1] = match.splitNext = true;
    }
}
