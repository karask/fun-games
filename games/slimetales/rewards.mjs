import { treasure } from './levels/treasure.mjs';

// Gems, stars, best times and the colours they unlock.
const KEY = 'slimetales_record';
const BOSS_TIMES = { thornback: 40, duchess: 40, boiler: 45, shellking: 50, shadow: 60 };

export const COLORS = [
    { name: 'Bubblegum', base: '#ee2bd6', stars: 0 },
    { name: 'Blueberry', base: '#1fa9f2', stars: 0 },
    { name: 'Lime', base: '#6fd01f', stars: 5 },
    { name: 'Tangerine', base: '#ff8a1f', stars: 11 },
    { name: 'Mint', base: '#18cfa4', stars: 18 },
    { name: 'Cherry', base: '#ee2f3f', stars: 26 },
    { name: 'Lemon', base: '#f0c414', stars: 35 },
    { name: 'Grape', base: '#8a4bff', stars: 45 },
    { name: 'Snow', base: '#a9bfe0', stars: 56 },
    { name: 'Rainbow', base: '#ee2bd6', stars: 68, rainbow: true },
];

// Eleven gems in a numbered level: ten small, then the big one.
export function gemsOf(level) {
    const found = level.id && treasure[level.id];
    return found ? [...found.small.map(([x, y]) => ({ x, y })), { x: found.big[0], y: found.big[1], big: true }] : [];
}

export const timeToBeat = level => level.time || BOSS_TIMES[level.boss] || treasure[level.id].time;

export function goals(level) {
    return [
        level.boss ? 'Beat the boss' : 'Reach the end',
        gemsOf(level).length ? 'Find every gem' : 'Finish without a pop',
        `Finish within ${timeToBeat(level)} seconds`,
    ];
}

export const clock = seconds => `${Math.floor(seconds / 60)}:${(seconds % 60).toFixed(1).padStart(4, '0')}`;
const bits = n => { let count = 0; for (; n; n &= n - 1) count++; return count; };

export class Record {
    constructor(storage) {
        this.storage = storage;
        this.data = { best: {}, colors: [0, 1], seen: [] };
        try {
            const saved = JSON.parse(storage.getItem(KEY));
            if (saved && typeof saved === 'object') Object.assign(this.data, saved);
        } catch { /* a missing or damaged record starts afresh */ }
        if (this.data.colors[0] === this.data.colors[1]) this.data.colors = [0, 1];
    }

    save() { try { this.storage.setItem(KEY, JSON.stringify(this.data)); } catch { /* not saved */ } }

    best(level) { return this.data.best[level.name] || { stars: [false, false, false], time: null, gems: 0 }; }
    starCount(level) { return this.best(level).stars.filter(Boolean).length; }
    get stars() { return Object.values(this.data.best).reduce((sum, best) => sum + best.stars.filter(Boolean).length, 0); }
    get gems() { return Object.values(this.data.best).reduce((sum, best) => sum + bits(best.gems), 0); }
    gemCount(level) { return bits(this.best(level).gems); }

    // Gems are kept as soon as they are touched, over as many tries as it takes.
    collect(level, index) {
        const best = this.best(level);
        this.data.best[level.name] = { ...best, gems: best.gems | 1 << index };
        this.save();
    }

    // Returns the stars this run earned for the first time, and any new colours.
    finish(level, { seconds, pops }) {
        const before = this.best(level), had = this.stars, all = gemsOf(level).length;
        const earned = [true, all ? bits(before.gems) === all : pops === 0, seconds <= timeToBeat(level)];
        const faster = before.time === null || seconds < before.time;
        this.data.best[level.name] = { ...before, stars: before.stars.map((star, i) => star || earned[i]), time: faster ? seconds : before.time };
        this.save();
        return { fresh: earned.map((star, i) => star && !before.stars[i]), record: faster && before.time !== null,
            colors: COLORS.filter(color => color.stars > had && color.stars <= this.stars) };
    }

    // The two players never wear the same colour; choosing the other's swaps.
    wear(player, color) {
        if (COLORS[color].stars > this.stars) return false;
        const { colors } = this.data;
        if (colors[1 - player] === color) colors[1 - player] = colors[player];
        colors[player] = color;
        this.save();
        return true;
    }

    // True the first time only.
    firstTime(story) {
        if (this.data.seen.includes(story)) return false;
        this.data.seen.push(story);
        this.save();
        return true;
    }
}
