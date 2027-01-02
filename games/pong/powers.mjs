import { COURT, STEP } from './court.mjs?v=stage-4';

// Powers float on the court during a rally. A ball that passes through one wins
// it for whoever hit that ball last.
export const POWERS = {
    grow: { name: 'Long paddle', color: '#5dff9b', seconds: 10 },
    shrink: { name: 'Shrink ray', color: '#ff7a4f', seconds: 9 },
    freeze: { name: 'Freeze', color: '#8fe9ff', seconds: 5 },
    shield: { name: 'Shield', color: '#ffd84f', seconds: 0 },
    multi: { name: 'Three balls', color: '#ff8fe8', seconds: 0 },
    charge: { name: 'Full charge', color: '#ff4f4f', seconds: 0 },
};
export const KINDS = Object.keys(POWERS);
export const ENERGY_FULL = 6;
export const SMASH_SPEED = 1040;

export class Powers {
    constructor(match, on) {
        this.match = match;
        this.on = on;
        this.orbs = [];
        this.next = 3;
        this.left = [{}, {}];          // Seconds left of each power, by side.
        this.shields = [false, false];
        this.energy = [0, 0];
        this.armed = [false, false];
    }

    clearCourt() { this.orbs = []; this.next = 2.5 + this.match.random() * 2; }
    has(side, kind) { return (this.left[side][kind] || 0) > 0; }
    size(side) { return (this.has(side, 'grow') ? 1.45 : 1) * (this.has(side, 'shrink') ? .66 : 1); }
    pace(side) { return this.has(side, 'freeze') ? .38 : 1; }

    charge(side, amount = 1) {
        if (this.armed[side] || this.energy[side] >= ENERGY_FULL) return;
        this.energy[side] = Math.min(ENERGY_FULL, this.energy[side] + amount);
        if (this.energy[side] === ENERGY_FULL) this.match.events.push({ type: 'charged', side });
    }
    arm(side) {
        if (this.energy[side] < ENERGY_FULL || this.armed[side]) return false;
        this.energy[side] = 0; this.armed[side] = true;
        this.match.events.push({ type: 'armed', side });
        return true;
    }

    step() {
        for (const left of this.left) for (const kind in left) left[kind] = Math.max(0, left[kind] - STEP);
        const match = this.match;
        if (!this.on || match.phase !== 'playing') return;
        this.next -= STEP;
        if (this.next <= 0 && this.orbs.length < 2 && match.rally >= 2) {
            this.next = 5 + match.random() * 3;
            const kind = KINDS[Math.floor(match.random() * KINDS.length) % KINDS.length];
            const x = 250 + match.random() * 300, y = (.16 + match.random() * .68) * match.height;
            this.orbs.push({ kind, x, y, r: 17, life: 9 });
        }
        for (const orb of this.orbs) {
            orb.life -= STEP;
            const ball = match.balls.find(one => one.owner !== null && Math.hypot(one.x - orb.x, one.y - orb.y) < orb.r + COURT.radius);
            if (ball) { orb.life = 0; this.take(ball.owner, orb.kind, ball); match.events.push({ type: 'power', side: ball.owner, kind: orb.kind, x: orb.x, y: orb.y }); }
        }
        this.orbs = this.orbs.filter(orb => orb.life > 0);
    }

    take(side, kind, ball) {
        const { seconds } = POWERS[kind];
        if (kind === 'shield') this.shields[side] = true;
        else if (kind === 'charge') this.charge(side, ENERGY_FULL);
        else if (kind === 'multi') this.match.split(ball, side);
        else this.left[kind === 'grow' ? side : 1 - side][kind] = seconds;
    }
}
