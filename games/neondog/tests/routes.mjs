// Searches a level the way a patient player would, and reports what can be
// reached. Enemies are left out: a bark always clears them. A boss counts as
// beaten; tests/bosses.test.mjs fights it.
import * as R from '../run.mjs';
import { TILE, AIR, CRATE, GATE } from '../builder.mjs';

const DT = 1 / 60, FRAMES = 6;
const MOVES = [];
for (const jump of [false, true]) for (const dir of [1, -1, 0]) MOVES.push({ dir, jump });
for (const dir of [1, -1]) MOVES.push({ dir, jump: false, dash: true });

const copy = run => ({ ...run, dog: { ...run.dog }, safe: { ...run.safe }, platforms: run.platforms.map(p => p.path || p.kind === 'plank' ? { ...p } : p), entities: [], events: [], bones: new Set() });

// Machines repeat, so the same place at the same beat is the same situation.
function clockOf(level) {
    const times = [...level.gadgets.map(g => g.time), ...level.platforms.map(p => p.path?.time)].filter(Boolean);
    if (!times.length) return null;
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const cycle = times.reduce((a, b) => a * b / gcd(a, b));
    return t => Math.floor((t % cycle) / 0.5);
}

// Searches, breaks the crates he can get at, and searches again.
export function explore(made, limit = 900000) {
    const level = { ...made, arena: null, grid: made.grid.map(t => t === GATE ? AIR : t) };
    for (let round = 0; ; round++) {
        const result = search(level, limit);
        const inReach = (c, r) => result.firm.some(([x, y]) => x - 170 < (c + 1) * TILE && x + 230 > c * TILE && y - 130 < (r + 1) * TILE && y + 110 > r * TILE);
        const loose = [];
        level.grid.forEach((t, i) => { if (t === CRATE && inReach(i % level.cols, Math.floor(i / level.cols))) loose.push(i); });
        const crates = level.grid.filter(t => t === CRATE).length;
        if (!loose.length) return { ...result, crates, rounds: round };
        while (loose.length) {
            const i = loose.pop();
            if (level.grid[i] !== CRATE) continue;
            level.grid[i] = AIR;
            loose.push(i - 1, i + 1, i - level.cols, i + level.cols);
        }
    }
}

function search(level, limit) {
    const start = R.createRun(level);
    start.lives = 1e9;
    const targets = level.entities.filter(e => ['news', 'bone', 'hydrant', 'hobo'].includes(e.type)).map(e => ({ e, name: e.type === 'bone' ? `bone${e.index}` : e.type }));
    const clock = clockOf(level);
    const grain = clock ? 18 : 12;
    const key = run => {
        const d = run.dog;
        return `${Math.round(d.x / grain)},${Math.round(d.y / grain)},${Math.round(d.vy / 190)},${(d.jumping ? 1 : 0) + (d.airDash ? 2 : 0)},${Math.ceil(d.dash * 10)}${Math.ceil(d.push * 10)}${d.dashRest > 0.25 ? 1 : 0},${clock ? clock(run.time) : 0}`;
    };
    const found = {}, ids = new Map([[key(start), 0]]), before = [[]], stood = [null];
    let layer = [{ run: start, id: 0 }];
    while (layer.length && ids.size < limit) {
        const next = [];
        for (const node of layer) for (const { dir, jump, dash } of MOVES) {
            const d = node.run.dog;
            const press = jump && (d.grounded || (d.wallTime > 0 && d.vy > -150));
            if (jump && !press && !d.jumping) continue;
            if (dash && (!d.airDash || d.dashRest > 0)) continue;
            const run = copy(node.run);
            let hurt = false;
            for (let i = 0; i < FRAMES && !hurt; i++) {
                R.step(run, { left: dir < 0, right: dir > 0, jump, jumpPressed: press && i === 0, dashPressed: dash && i === 0 }, DT);
                hurt = run.falls > node.run.falls;
                for (const { e, name } of targets) {
                    const g = run.dog;
                    if (!found[name] && g.x < e.x + e.width && g.x + g.width > e.x && g.y < e.y + e.height && g.y + g.height > e.y) found[name] = { time: run.time };
                }
            }
            if (hurt) continue;
            const k = key(run), known = ids.get(k);
            if (known !== undefined) { before[known].push(node.id); continue; }
            const id = ids.size;
            ids.set(k, id);
            before.push([node.id]);
            stood.push(run.dog.grounded && run.dog.on < 0 ? [run.dog.x, run.dog.y] : null);
            next.push({ run, id });
        }
        layer = next;
    }
    // Places on firm ground from which Kostas cannot be reached any more.
    const k = level.entities.find(e => e.type === 'hobo');
    const home = new Uint8Array(ids.size), queue = [];
    stood.forEach((s, id) => { if (s && s[0] < k.x + 100 && s[0] + 60 > k.x && Math.abs(s[1] + 48 - k.y - 100) < 10) { home[id] = 1; queue.push(id); } });
    while (queue.length) for (const id of before[queue.pop()]) if (!home[id]) { home[id] = 1; queue.push(id); }
    const good = new Set(), all = new Set();
    stood.forEach((s, id) => {
        if (!s) return;
        const at = `${Math.floor((s[0] + 30) / TILE)},${Math.round((s[1] + 48) / TILE)}`;
        all.add(at);
        if (home[id]) good.add(at);
    });
    const firm = [...new Set(stood.filter(Boolean).map(s => s.map(v => Math.round(v / 10) * 10).join()))].map(s => s.split(',').map(Number));
    return { found, firm, states: ids.size, full: ids.size >= limit, traps: [...all].filter(at => !good.has(at)) };
}
