// Points for style. Every return adds to your combo, and it lasts until you lose
// a ball, even across serves. Each four returns raise what everything is worth.
export const STEP_UP = 4, TOP = 5, CORNER = .78;
export const times = combo => Math.min(TOP, 1 + Math.floor(combo / STEP_UP));

export class Combos {
    constructor() { this.reset(); }
    reset() { this.now = [0, 0]; this.best = [0, 0]; this.points = [0, 0]; }

    // Reads what happened in the last step. Returns the tricks worth showing.
    read(events) {
        const tricks = [];
        for (const { type, side, smash, curve, offset, x, y } of events) {
            if (type === 'hit') {
                const before = times(this.now[side]);
                this.now[side]++;
                this.best[side] = Math.max(this.best[side], this.now[side]);
                const trick = smash ? ['Smash', 40] : Math.abs(curve) > 150 ? ['Curve', 20] : Math.abs(offset) > CORNER ? ['Corner', 15] : null;
                const gained = this.add(side, 10 + (trick ? trick[1] : 0));
                if (trick) tricks.push({ side, x, y, text: trick[0], gained });
                if (times(this.now[side]) > before) tricks.push({ side, x, y, text: `×${times(this.now[side])}`, gained: 0 });
            } else if (type === 'power') this.add(side, 25);
            else if (type === 'point') { this.add(side, 100); this.now[1 - side] = 0; }
        }
        return tricks;
    }
    add(side, points) { const gained = points * times(this.now[side]); this.points[side] += gained; return gained; }
}

// The three stars of a tour match, one bit each. A combo counts even in a defeat.
export const GOALS = [
    { text: 'Win', done: match => match.winner === 0 },
    { text: 'Concede 2 at most', done: match => match.winner === 0 && match.scores[1] <= 2 },
    { text: 'Combo of 10', done: (match, combos) => combos.best[0] >= 10 },
];
export const starsFor = (match, combos) => GOALS.reduce((sum, goal, i) => sum | (goal.done(match, combos) ? 1 << i : 0), 0);
export const countStars = mask => (mask & 1) + (mask >> 1 & 1) + (mask >> 2 & 1);
