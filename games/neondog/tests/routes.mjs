// Searches a level the way a patient player would, and reports what can be
// reached. Drones are left out: a bark always clears them.
import * as R from '../run.mjs';
import { TILE } from '../builder.mjs';

const DT = 1 / 60, FRAMES = 6;
const MOVES = [];
for (const jump of [false, true]) for (const dir of [1, -1, 0]) MOVES.push({ dir, jump });

const copy = run => ({ ...run, dog: { ...run.dog }, safe: { ...run.safe }, platforms: run.platforms.map(p => p.path || p.kind === 'plank' ? { ...p } : p), entities: [], events: [], bones: new Set() });

// Machines repeat, so the same place at the same beat is the same situation.
function clockOf(level) {
    const times = [...level.gadgets.map(g => g.time), ...level.platforms.map(p => p.path?.time)].filter(Boolean);
    if (!times.length) return null;
    const gcd = (a, b) => b ? gcd(b, a % b) : a;
    const cycle = times.reduce((a, b) => a * b / gcd(a, b));
    return t => Math.floor((t % cycle) / 0.5);
}

export function explore(level, limit = 400000) {
    const start = R.createRun(level);
    start.lives = 1e9;
    const targets = level.entities.filter(e => e.type !== 'drone').map(e => ({ e, name: e.type === 'bone' ? `bone${e.index}` : e.type }));
    const clock = clockOf(level);
    const grain = clock ? 14 : 10;
    const key = run => {
        const d = run.dog;
        return `${Math.round(d.x / grain)},${Math.round(d.y / grain)},${Math.round(d.vy / 150)},${d.jumping ? 1 : 0},${clock ? clock(run.time) : 0}`;
    };
    const found = {}, ids = new Map([[key(start), 0]]), before = [[]], stood = [null];
    let layer = [{ run: start, id: 0 }];
    while (layer.length && ids.size < limit) {
        const next = [];
        for (const node of layer) for (const { dir, jump } of MOVES) {
            const d = node.run.dog;
            if (jump && !d.grounded && !d.jumping) continue;
            const run = copy(node.run);
            let hurt = false;
            for (let i = 0; i < FRAMES && !hurt; i++) {
                R.step(run, { left: dir < 0, right: dir > 0, jump, jumpPressed: jump && i === 0 && d.grounded }, DT);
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
    return { found, states: ids.size, full: ids.size >= limit, traps: [...all].filter(at => !good.has(at)) };
}
