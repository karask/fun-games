import { FOES } from './foes.mjs?v=stage-5';
import { countStars } from './combos.mjs?v=stage-5';

const KEY = 'fun_games_pong_tour';

// Which opponents are beaten, and how many times in a row the next one has won.
export class Tour {
    constructor(storage) {
        this.storage = storage;
        let saved = null;
        try { saved = JSON.parse(storage?.getItem(KEY)); } catch { /* Start afresh. */ }
        this.beaten = new Set(Array.isArray(saved?.beaten) ? saved.beaten.filter(id => FOES.some(foe => foe.id === id)) : []);
        this.stars = saved?.stars && typeof saved.stars === 'object' ? saved.stars : {};
        this.losses = saved?.losses && typeof saved.losses === 'object' ? saved.losses : {};
    }
    isOpen(foe) {
        const index = FOES.findIndex(one => one.id === foe.id);
        return index === 0 || this.beaten.has(foe.id) || this.beaten.has(FOES[index - 1].id);
    }
    // The first opponent still to beat, or the last one when all are beaten.
    next() { return FOES.find(foe => !this.beaten.has(foe.id)) || FOES.at(-1); }
    get finished() { return FOES.every(foe => this.beaten.has(foe.id)); }
    // After two losses in a row an opponent tires, a little more with each loss.
    relief(foe) { return Math.min(.4, Math.max(0, (Number(this.losses[foe.id]) || 0) - 1) * .1); }
    // Stars stay once won. An opponent beaten before there were stars has the first one.
    starsOf(foe) { return (Number(this.stars[foe.id]) & 7) | (this.beaten.has(foe.id) ? 1 : 0); }
    get total() { return FOES.reduce((sum, foe) => sum + countStars(this.starsOf(foe)), 0); }
    record(foe, won, stars = 0) {
        this.stars[foe.id] = this.starsOf(foe) | stars;
        if (won) { this.beaten.add(foe.id); delete this.losses[foe.id]; } else this.losses[foe.id] = (Number(this.losses[foe.id]) || 0) + 1;
        try { this.storage?.setItem(KEY, JSON.stringify({ beaten: [...this.beaten], losses: this.losses, stars: this.stars })); } catch { /* Lasts for this visit. */ }
    }
}
