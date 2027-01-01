// What the player has done so far, kept in the browser.
const KEY = 'neondog_progress';

export class Progress {
    // Levels are saved by id, in the order they are played.
    constructor(storage, ids = Array.from({ length: 12 }, (_, i) => i)) {
        this.ids = ids;
        this.storage = storage;
        this.levels = {};
        try {
            const saved = JSON.parse(storage?.getItem(KEY) ?? '{}');
            if (saved && typeof saved.levels === 'object' && saved.levels) this.levels = saved.levels;
        } catch { /* start afresh */ }
    }
    of(index) { return this.levels[this.ids[index]] ?? { done: false, bones: [], time: null }; }
    // A level opens once the one before it is delivered.
    isOpen(index) { return index === 0 || this.of(index - 1).done || this.of(index).done; }
    next() {
        const open = this.ids.findIndex((_, i) => !this.of(i).done);
        return open < 0 ? this.ids.length - 1 : open;
    }
    bones() { return Object.values(this.levels).reduce((n, l) => n + (l.bones?.length ?? 0), 0); }
    // Bones add up over several visits; only the best time counts.
    record(index, { bones, time }) {
        const old = this.of(index);
        const best = old.time === null || time < old.time;
        this.levels[this.ids[index]] = { done: true, bones: [...new Set([...old.bones, ...bones])].sort(), time: best ? time : old.time };
        try { this.storage?.setItem(KEY, JSON.stringify({ levels: this.levels })); } catch { /* private window: play on without saving */ }
        return { best: best && old.time !== null };
    }
}

export const clockText = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
