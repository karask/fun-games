// What the player has done so far, kept in the browser.
const KEY = 'neondog_progress';

export class Progress {
    constructor(storage) {
        this.storage = storage;
        this.levels = {};
        try {
            const saved = JSON.parse(storage?.getItem(KEY) ?? '{}');
            if (saved && typeof saved.levels === 'object' && saved.levels) this.levels = saved.levels;
        } catch { /* start afresh */ }
    }
    of(index) { return this.levels[index] ?? { done: false, bones: [], time: null }; }
    // A level opens once the one before it is delivered.
    isOpen(index) { return index === 0 || this.of(index - 1).done; }
    next(count) {
        for (let i = 0; i < count; i++) if (!this.of(i).done) return i;
        return count - 1;
    }
    bones() { return Object.values(this.levels).reduce((n, l) => n + (l.bones?.length ?? 0), 0); }
    // Bones add up over several visits; only the best time counts.
    record(index, { bones, time }) {
        const old = this.of(index);
        const best = old.time === null || time < old.time;
        this.levels[index] = { done: true, bones: [...new Set([...old.bones, ...bones])].sort(), time: best ? time : old.time };
        try { this.storage?.setItem(KEY, JSON.stringify({ levels: this.levels })); } catch { /* private window: play on without saving */ }
        return { best: best && old.time !== null };
    }
}

export const clockText = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
