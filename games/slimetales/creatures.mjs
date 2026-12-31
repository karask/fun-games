// The creatures that live in the levels. Where each one is depends only on
// level time, like the moving platforms, so a level always has the same rhythm.
const T = 32;
const SIZES = {
    beetle: [36, 26], crab: [42, 28], moth: [36, 26], spider: [32, 30], wisp: [30, 34], spitter: [36, 30],
};
const BALL_SPEED = 3.1;

export class Creature {
    constructor({ kind, col, row, dx = 0, dy = 0, period = 300, phase = 0, face = -1, reach = 8 }) {
        Object.assign(this, { kind, period, phase, reach });
        [this.w, this.h] = SIZES[kind];
        this.homeX = col * T + T / 2;
        this.homeY = row * T;
        this.rangeX = dx * T;
        this.rangeY = dy * T;
        this.face = face;
        this.dead = false;
        this.shot = null;
        this.x = this.homeX; this.y = this.homeY;
        this.place(0);
    }

    // x is the middle and y the bottom.
    place(time) {
        const turn = time / this.period + this.phase;
        const along = (1 - Math.cos(turn * Math.PI * 2)) / 2;
        const x = this.x, y = this.y;
        this.x = this.homeX + this.rangeX * along;
        this.y = this.homeY + this.rangeY * along;
        if (this.kind === 'moth') this.y += Math.sin(time * 0.09) * 5;
        if (this.rangeX && Math.abs(this.x - x) > 0.01) this.face = Math.sign(this.x - x);
        this.vy = this.y - y;
        this.faint = false;
        if (this.kind === 'wisp') {
            // Fades in and out; harmless while faint, with a moment of warning.
            const beat = (time / 210 + this.phase * 1.7) % 1;
            this.glow = beat < 0.5 ? 1 : beat < 0.6 ? 1 - (beat - 0.5) * 10 : beat < 0.86 ? 0 : (beat - 0.86) / 0.14;
            this.faint = beat >= 0.5;
        }
        if (this.kind === 'spitter') {
            const age = ((turn % 1) + 1) % 1 * this.period, travel = age * BALL_SPEED;
            this.windUp = Math.max(0, 1 - (this.period - age) / 40);
            this.shot = travel < this.reach * T ? { x: this.x + this.face * (20 + travel), y: this.y - 15, r: 9 } : null;
        }
    }

    // What touching this creature does: 'squash', 'boing', 'pop' or nothing.
    meet(slime, margin) {
        const { shot } = this;
        if (shot && slime.x + margin < shot.x + shot.r && slime.x + slime.width - margin > shot.x - shot.r &&
            slime.y + margin < shot.y + shot.r && slime.bottom - margin > shot.y - shot.r) return 'pop';
        if (this.dead || this.faint) return null;
        return meetBox(slime, this, margin, this.kind === 'wisp' ? null : this.kind === 'crab' ? 'slam' : 'stomp');
    }

    // Close enough to the ground to be shaken loose by a slam landing nearby.
    shaken(x, floor) {
        return !this.dead && ['beetle', 'crab', 'spitter'].includes(this.kind) && Math.abs(this.x - x) < 76 && Math.abs(this.y - floor) < 8;
    }
}

// Shared by creatures and bosses. `weak` is what hurts it from above.
export function meetBox(slime, { x, y, w, h, vy = 0 }, margin, weak) {
    const top = y - h;
    if (slime.x + margin >= x + w / 2 || slime.x + slime.width - margin <= x - w / 2 || slime.y + margin >= y || slime.bottom <= top) return null;
    const cameFromAbove = slime.vy > vy && slime.bottom - slime.vy <= top + 9 - Math.min(0, vy);
    if (cameFromAbove && weak) return weak === 'stomp' || slime.slamming ? 'squash' : 'boing';
    // Brushing the very top edge is forgiven.
    if (slime.bottom <= top + margin) return null;
    return 'pop';
}
