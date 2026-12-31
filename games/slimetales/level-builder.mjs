import { TILE } from './tiles.js';

// Levels are built from left to right in short sections. A section is a run of
// ground or a gap; details are then placed relative to it, with `dx` counted
// from its first column and `up` counted in tiles above its floor.
export class LevelBuilder {
    constructor({ height = 18, floor = 14 } = {}) {
        this.h = height;
        this.y = floor;
        this.s = 0;
        this.columns = [];
        this.level = { hints: [], revivalFlags: [], movers: [], marks: [], creatures: [], plates: [], gates: [], winds: [] };
        this.level.spawnP1 = { col: 3, row: floor };
        this.level.spawnP2 = { col: 5, row: floor };
    }

    // ── Sections ─────────────────────────────────────────────
    section(n, tileAt) {
        this.s = this.columns.length;
        for (let i = 0; i < n; i++) this.columns.push(Array.from({ length: this.h }, (_, row) => tileAt(row)));
        return this;
    }
    flat(n) { return this.section(n, row => row >= this.y ? TILE.SOLID : TILE.AIR); }
    up(rows) { this.y -= rows; return this; }
    down(rows) { this.y += rows; return this; }
    // A shallow dip that is safe to fall into.
    dip(n, depth = 1) { return this.section(n, row => row >= this.y + depth ? TILE.SOLID : TILE.AIR); }
    gap(n) {
        return this.section(n, row => row === this.h - 1 ? TILE.SOLID : row === this.h - 2 ? TILE.TOXIC : TILE.AIR);
    }
    // A pit lined with spikes, `depth` tiles below the floor.
    thorns(n, depth = 2) {
        return this.section(n, row => row >= this.y + depth ? TILE.SOLID :
            row === this.y + depth - 1 ? TILE.SPIKE_UP : TILE.AIR);
    }
    // A closed chamber, for levels that climb or descend.
    room(width, wall = 2) {
        this.flat(width);
        return this.box(0, this.y, wall, this.y).box(width - wall, this.y, wall, this.y);
    }

    // ── Details ──────────────────────────────────────────────
    put(dx, up, tile, n = 1) {
        for (let i = 0; i < n; i++) {
            const column = this.columns[this.s + dx + i], row = this.y - up;
            if (!column || row < 0 || row >= this.h) throw new Error(`Outside the map: ${this.s + dx + i},${row}`);
            column[row] = tile;
        }
        return this;
    }
    // Solid rock whose top is `up` tiles above the floor.
    box(dx, up, width, height) {
        for (let i = 0; i < height; i++) this.put(dx, up - i, TILE.SOLID, width);
        return this;
    }
    pillar(dx, up, width) { return this.box(dx, up, width, this.h - this.y + up); }
    plat(dx, up, n) { return this.put(dx, up, TILE.PLATFORM, n); }
    ice(dx, up, n) { return this.put(dx, up, TILE.CRUMBLE, n); }
    shroom(dx, up = 0, n = 2) { return this.put(dx, up, TILE.BOUNCE, n); }
    spikes(...dxs) { for (const dx of dxs) this.put(dx, 1, TILE.SPIKE_UP); return this; }
    spike(dx, up, n = 1) { return this.put(dx, up, TILE.SPIKE_UP, n); }
    fang(dx, up, n = 1) { return this.put(dx, up, TILE.SPIKE_DOWN, n); }
    // Rock from the top of the map down to `clear` tiles above the floor.
    roof(dx, n, clear = 1) { return this.box(dx, this.y, n, this.y - clear); }
    // Goo pouring from the top of the map down to `clear` tiles above the floor.
    fall(dx, n, clear) {
        for (let up = clear + 1; up <= this.y; up++) this.put(dx, up, TILE.TOXIC, n);
        return this;
    }
    // A moving platform; mx and my are how far it travels, in tiles.
    lift(dx, up, w, mx, my, period = 240, phase = 0) {
        this.level.movers.push({ col: this.s + dx, row: this.y - up, w, dx: mx, dy: -my, period, phase });
        return this;
    }
    // Cracked rock, broken by a slam. `up` is its top, as for box().
    cracked(dx, up, width, height = 1) {
        for (let i = 0; i < height; i++) this.put(dx, up - i, TILE.CRACKED, width);
        return this;
    }
    // Sticky moss under rock: hold up to cling to it.
    sticky(dx, up, n) { return this.put(dx, up, TILE.STICKY, n); }
    // A plate opens every gate with the same id while something is on it.
    plate(dx, up = 0, id = 1, w = 2) { this.level.plates.push({ col: this.s + dx, row: this.y - up, w, id }); return this; }
    // Pieces are too light for this one: it takes a whole slime.
    bigPlate(dx, up = 0, id = 1) { this.level.plates.push({ col: this.s + dx, row: this.y - up, w: 3, id, whole: true }); return this; }
    // A bridge that is only there while its plate is held.
    bridge(dx, up, w, id = 1) {
        this.put(dx, up, TILE.GATE, w);
        this.level.gates.push({ col: this.s + dx, row: this.y - up, w, h: 1, id, bridge: true });
        return this;
    }
    // `up` is the height of the gate's top, `h` how tall it is.
    gate(dx, up, h, id = 1) {
        for (let i = 0; i < h; i++) this.put(dx, up - i, TILE.GATE);
        this.level.gates.push({ col: this.s + dx, row: this.y - up, h, id });
        return this;
    }
    // Rising air, `h` tiles tall from `up`.
    wind(dx, up, w, h) { this.level.winds.push({ col: this.s + dx, row: this.y - up - h, w, h }); return this; }
    creature(kind, dx, up, more = {}) {
        const { dy = 0, ...rest } = more;
        this.level.creatures.push({ kind, col: this.s + dx, row: this.y - up, dy: -dy, ...rest });
        return this;
    }
    spawn(dx, up = 0) {
        this.level.spawnP1 = { col: this.s + dx, row: this.y - up };
        this.level.spawnP2 = { col: this.s + dx + 2, row: this.y - up };
        return this;
    }
    flag(dx, up = 0) { this.level.revivalFlags.push({ col: this.s + dx, row: this.y - up }); return this; }
    // A resting place on the intended route. Players never see it; the level
    // tests use it to follow the way through.
    // With `piece`, a part of the slime must be left on a plate by then.
    mark(dx, up = 0, piece = false) {
        this.level.marks.push({ col: this.s + dx, row: this.y - up, flag: this.level.revivalFlags.length, piece });
        return this;
    }
    end(dx, up = 0) { this.level.endFlag = { col: this.s + dx, row: this.y - up }; return this; }
    hint(dx, text, up = 3) { this.level.hints.push({ col: this.s + dx, row: this.y - up, text }); return this; }

    build() {
        const map = Array.from({ length: this.h }, (_, row) => this.columns.map(column => column[row]));
        return { ...this.level, width: this.columns.length, height: this.h, map };
    }
}
