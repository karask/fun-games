// Moving platforms glide between two points and ease at each end. Their
// position depends only on level time, so every attempt meets the same rhythm.
export class MovingPlatform {
    constructor({ col, row, w, dx = 0, dy = 0, period = 240, phase = 0 }, tile = 32) {
        this.baseX = col * tile;
        this.baseY = row * tile;
        this.width = w * tile;
        this.rangeX = dx * tile;
        this.rangeY = dy * tile;
        this.period = period;
        this.phase = phase;
        this.dx = this.dy = 0;
        this.place(0);
    }

    place(time) {
        const along = (1 - Math.cos((time / this.period + this.phase) * Math.PI * 2)) / 2;
        this.x = this.baseX + this.rangeX * along;
        this.y = this.baseY + this.rangeY * along;
    }

    step(time) {
        const x = this.x, y = this.y;
        this.place(time);
        this.dx = this.x - x;
        this.dy = this.y - y;
    }
}

const HOLD = 32;     // ticks a tile shakes before it falls
const REGROW = 170;  // ticks from the first step until it is back

export class CrumbleTiles {
    constructor() { this.tiles = new Map(); }

    reset() { this.tiles.clear(); }

    // Every crumbling tile under the slime gives way together, so a landing
    // across two tiles never leaves one of them behind.
    stepOn(col, row, left, right, getTile, CRUMBLE = 7) {
        for (let c = left; c <= right; c++) {
            const key = `${c},${row}`;
            if (getTile(c, row) === CRUMBLE && !this.tiles.has(key)) this.tiles.set(key, 0);
        }
    }

    step() {
        for (const [key, age] of this.tiles) {
            if (age + 1 >= REGROW) this.tiles.delete(key);
            else this.tiles.set(key, age + 1);
        }
    }

    isGone(col, row) { return (this.tiles.get(`${col},${row}`) ?? 0) >= HOLD; }

    look(col, row) {
        const age = this.tiles.get(`${col},${row}`);
        return { gone: age >= HOLD, shake: age !== undefined && age < HOLD };
    }
}
