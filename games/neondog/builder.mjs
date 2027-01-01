// Builds a level from left to right. Heights count tiles above the start of
// the level; every item is placed `dx` tiles ahead of the cursor and `dy`
// tiles above the ground at the cursor, and then the ground is laid.
export const TILE = 50;
export const AIR = 0, SOLID = 1, PUDDLE = 2, WIRE = 3, BELT_RIGHT = 4, BELT_LEFT = 5, GOO = 6, SECRET = 7, CRATE = 8, GATE = 9;

const DEEP = 4; // rows of ground kept under the lowest floor

export class Builder {
    constructor() {
        this.cursor = 0;
        this.height = 0;
        this.columns = [];   // ground of each column: { top, type } or null
        this.edits = [];     // blocks placed over or cut out of the ground
        this.platforms = [];
        this.gadgets = [];
        this.entities = [];
        this.lids = [];
        this.start = null;
        this.ring = null;
    }

    // ── Ground ──────────────────────────────────────────────────
    g(n, type = SOLID) {
        for (let i = 0; i < n; i++) this.columns[this.cursor++] = { top: this.height, type };
        return this;
    }
    up(n = 1) { this.height += n; return this; }
    dn(n = 1) { this.height -= n; return this; }
    gap(n) { for (let i = 0; i < n; i++) this.columns[this.cursor++] = null; return this; }
    puddle() { return this.g(1, PUDDLE); }
    wire() { return this.g(1, WIRE); }
    belt(n, direction = 1) { return this.g(n, direction > 0 ? BELT_RIGHT : BELT_LEFT); }
    // A pool of goo, one step lower than its banks.
    pool(n) {
        for (let i = 0; i < n; i++) this.columns[this.cursor++] = { top: this.height - 3, type: SOLID, goo: this.height - 1 };
        return this;
    }

    // ── Blocks ──────────────────────────────────────────────────
    edit(type, dx, dy, w, h) { this.edits.push({ type, c: this.cursor + dx, y: this.height + dy, w, h }); return this; }
    solid(dx, dy, w, h) { return this.edit(SOLID, dx, dy, w, h); }
    secret(dx, dy, w, h) { return this.edit(SECRET, dx, dy, w, h); } // looks solid, is not
    crate(dx, dy, w, h) { return this.edit(CRATE, dx, dy, w, h); }   // only a strong bark breaks it
    dig(dx, dy, w, h) { return this.edit(AIR, dx, dy, w, h); }
    // Rock from `clear` tiles above the ground to the top of the level.
    lid(dx, n, clear) { this.lids.push({ c: this.cursor + dx, n, y: this.height + clear }); return this; }

    // ── Things to stand on ──────────────────────────────────────
    stand(kind, dx, dy, w, more = {}) {
        this.platforms.push({ kind, c: this.cursor + dx, h: this.height + dy, w, ...more });
        return this;
    }
    pipe(dx, dy, w) { return this.stand('pipe', dx, dy, w); }
    plank(dx, dy, w) { return this.stand('plank', dx, dy, w); }   // gives way
    awning(dx, dy, w) { return this.stand('awning', dx, dy, w); } // bounces
    // Glides by [x, y] tiles and back in `time` seconds.
    lift(dx, dy, w, by, time = 4, phase = 0) { return this.stand('lift', dx, dy, w, { by, time, phase }); }
    raft(dx, dy, w, by, time = 4, phase = 0) { return this.stand('raft', dx, dy, w, { by, time, phase }); }

    // ── Machines ────────────────────────────────────────────────
    gadget(kind, dx, dy, more) { this.gadgets.push({ kind, c: this.cursor + dx, h: this.height + dy, ...more }); return this; }
    laser(dx, dy, tall, { time = 2, on = 1, phase = 0 } = {}) { return this.gadget('laser', dx, dy, { tall, time, on, phase }); }
    press(dx, tall, { time = 2, phase = 0, w = 2 } = {}) { return this.gadget('press', dx, 0, { tall, time, phase, w }); }
    drip(dx, tall, { time = 2, phase = 0 } = {}) { return this.gadget('drip', dx, 0, { tall, time, phase }); }
    vent(dx, tall, { time = 0, on = 0, phase = 0, dy = 0 } = {}) { return this.gadget('vent', dx, dy, { tall, time, on, phase }); }

    // ── Who and what is there ───────────────────────────────────
    entity(type, dx, dy, more = {}) { this.entities.push({ type, c: this.cursor + dx, h: this.height + dy, ...more }); return this; }
    begin(dx = 2) { this.start = { c: this.cursor + dx, h: this.height }; return this; }
    news(dx, dy) { return this.entity('news', dx, dy); }
    bone(dx, dy) { return this.entity('bone', dx, dy); }
    hydrant(dx, dy = 0) { return this.entity('hydrant', dx, dy); }
    kostas(dx, dy = 0) { return this.entity('hobo', dx, dy); }
    drone(dx, dy, { x = 2, y = 0, time = 4, phase = 0 } = {}) { return this.entity('drone', dx, dy, { by: [x, y], time, phase }); }

    rat(dx, dy = 0) { return this.entity('rat', dx, dy); }
    guard(dx, dy = 0) { return this.entity('guard', dx, dy); }
    turret(dx, dy = 0) { return this.entity('turret', dx, dy); }
    jumper(dx, tall = 4, { time = 3, phase = 0 } = {}) { return this.entity('jumper', dx, -1, { tall, time, phase }); } // in a pool
    tip(dx, text) { return this.entity('tip', dx, 0, { text }); }
    // A boss's arena of w tiles from here, with a gate at each end; `pools`
    // are the middles of its pools, in tiles from the left gate.
    arena(kind, w, pools = []) { this.ring = { kind, c: this.cursor, w, h: this.height, pools }; return this; }

    build({ theme = 'street', headroom = 5 } = {}) {
        const { columns } = this, cols = columns.length;
        const tops = columns.filter(Boolean).map(c => c.top);
        const high = Math.max(...tops, ...this.edits.map(e => e.y + e.h), ...this.platforms.map(p => p.h + Math.max(0, p.by?.[1] ?? 0)), ...this.entities.map(e => e.h)) + headroom;
        const low = Math.min(...tops) - DEEP;
        const rows = high - low;
        const grid = new Uint8Array(cols * rows);
        const row = h => high - 1 - h; // the row whose floor is at height h
        const set = (c, h, type) => { if (c >= 0 && c < cols && row(h) >= 0 && row(h) < rows) grid[row(h) * cols + c] = type; };
        columns.forEach((column, c) => {
            if (!column) return;
            for (let h = low; h < column.top; h++) set(c, h, SOLID);
            set(c, column.top - 1, column.type);
            if (column.goo !== undefined) for (let h = column.top; h < column.goo; h++) set(c, h, GOO);
        });
        for (const lid of this.lids) for (let c = lid.c; c < lid.c + lid.n; c++) for (let h = lid.y; h < high; h++) set(c, h, SOLID);
        for (const e of this.edits) for (let c = e.c; c < e.c + e.w; c++) for (let h = e.y; h < e.y + e.h; h++) set(c, h, e.type);

        const X = c => c * TILE, Y = h => (high - h) * TILE;
        const path = ({ by, time = 4, phase = 0 }) => by ? { by: [by[0] * TILE, -by[1] * TILE], time, phase } : null;
        const size = { news: [40, 40], bone: [36, 30], hydrant: [34, 46], hobo: [100, 100], drone: [50, 50], rat: [58, 34], guard: [60, 74], turret: [50, 46], jumper: [44, 52], tip: [50, 250] };
        const entities = this.entities.map(e => {
            const [width, height] = size[e.type];
            const x = X(e.c) + (e.type === 'hobo' ? 0 : (TILE - width) / 2);
            const lift = e.type === 'news' || e.type === 'bone' ? 10 : 0;
            const made = { type: e.type, x, y: Y(e.h) - height - lift, width, height };
            if (e.type === 'drone') Object.assign(made, { home: [made.x, made.y], path: path(e), vx: 0, vy: 0, stunned: 0, wasStunned: false });
            if (['rat', 'guard', 'turret', 'jumper'].includes(e.type)) Object.assign(made, { home: [made.x, made.y], vx: 0, vy: 0, stunned: 0, wasStunned: false, left: true, mood: 0, turning: 0, aim: 0, angle: Math.PI, perch: Y(e.h) });
            if (e.type === 'jumper') Object.assign(made, { home: [made.x, Y(e.h) + 6], y: Y(e.h) + 6, tall: e.tall * TILE, time: e.time, phase: e.phase, hidden: true });
            if (e.type === 'tip') made.text = e.text;
            return made;
        });
        entities.filter(e => e.type === 'bone').forEach((bone, i) => { bone.index = i; });
        const ring = this.ring;
        const arena = ring && { kind: ring.kind, left: X(ring.c + 1), right: X(ring.c + ring.w - 1), floor: Y(ring.h), gates: [ring.c, ring.c + ring.w - 1], pools: ring.pools.map(c => X(ring.c + c)) };
        return {
            arena, theme, cols, rows, grid, entities,
            width: cols * TILE, height: rows * TILE, base: Y(0),
            floor: Y(Math.min(...tops)),
            start: { x: X(this.start.c), y: Y(this.start.h) },
            platforms: this.platforms.map(p => ({ kind: p.kind, x: X(p.c), y: Y(p.h), home: [X(p.c), Y(p.h)], width: p.w * TILE, height: 25, path: path(p), dx: 0, dy: 0, worn: 0, gone: 0 })),
            gadgets: this.gadgets.map(g => ({
                kind: g.kind, time: g.time, on: g.on, phase: g.phase,
                x: X(g.c), width: (g.w ?? 1) * TILE, floor: Y(g.h), top: Y(g.h + g.tall)
            }))
        };
    }
}

export const cellAt = (level, c, r) => c < 0 || c >= level.cols ? SOLID : r >= level.rows ? AIR : r < 0 ? above(level.grid[c]) : level.grid[r * level.cols + c];
// Whatever closes the top row goes on for ever, so nobody climbs over it.
const above = type => isSolid(type) ? type : AIR;
export const isSolid = type => (type >= SOLID && type <= BELT_LEFT) || type === CRATE || type === GATE;
