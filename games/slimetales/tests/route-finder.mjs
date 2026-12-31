import { readFileSync } from 'node:fs';
import { levels, worlds, TILE } from '../levels.js';

// An automatic player. It drives the shipped controller with ordinary key
// presses and searches for a way from one flag to the next, just as a player
// returning to that flag would have to find one.
//
// `strength` below 1 weakens its jump and run, and `reach` makes hazards wider.
// A level that can still be finished that way leaves room for human error.
const gameURL = new URL('../game.js', import.meta.url);
const text = readFileSync(gameURL, 'utf8');
const modules = {};
for (const [, names, file] of text.matchAll(/^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+\.m?js)['"];?$/gm)) {
    const loaded = await import(new URL(file, gameURL));
    for (const name of names.split(',').map(value => value.trim())) modules[name] = loaded[name];
}
modules.SlimeBody = class { jump() {} impact() {} };
const source = text.replace(/^import .*;\s*$/gm, '').replace(/^init\(\);\s*$/m, '');

function loadGame({ strength = 1, hazardMargin = 4 }) {
    const noop = () => {};
    const element = () => ({ style: {}, classList: { add: noop, remove: noop }, addEventListener: noop,
        setAttribute: noop, focus: noop, getContext: () => ({}) });
    const code = source
        .replace('const JUMP_FORCE = -10.5', `const JUMP_FORCE = ${-10.5 * strength}`)
        .replace('const BOUNCE_FORCE = -15.8', `const BOUNCE_FORCE = ${-15.8 * strength}`)
        .replace('const MOVE_ACCEL = 0.9', `const MOVE_ACCEL = ${0.9 * strength}`)
        .replace('const margin = 4;', `const margin = ${hazardMargin};`)
        .replace('const CREATURE_MARGIN = 5;', `const CREATURE_MARGIN = ${hazardMargin};`);
    return new Function('document', 'window', 'localStorage', 'requestAnimationFrame', ...Object.keys(modules), `${code}
        addParticle = () => {};
        return {
            keys,
            begin(level, spot, time) {
                levelData = level; tileMap = level.map; levelTime = time; crumbles.reset();
                movers = (level.movers || []).map(m => new MovingPlatform(m, TILE_SIZE));
                gadgets = new Gadgets(level);
                creatures = (level.creatures || []).map(spec => new Creature(spec));
                boss = level.boss ? new Boss(level.boss, level.arena) : null;
                const p = new Slime(spot.col * 32 - 2, spot.row * 32 - 38, 1);
                p.animate = () => {}; players = [p];
                return { p, movers, crumbles, gadgets, creatures, boss };
            },
            setTime(time) { levelTime = time; for (const m of movers) m.place(time); },
            tick() {
                levelTime++;
                for (const m of movers) m.step(levelTime);
                crumbles.step(); moveActors(); players[0].update();
                if (boss) boss.events.length = 0;
            }
        };`)({ getElementById: element, addEventListener: noop }, { addEventListener: noop, matchMedia: () => ({ matches: false }) },
        { getItem: () => null }, noop, ...Object.values(modules));
}

const SAVED = ['x', 'y', 'vx', 'vy', 'width', 'height', 'shrunk', 'grounded', 'jumpHeld', 'jumpBuffer', 'coyoteTime',
    'wallSide', 'wallJumpTime', 'gripping', 'facing', 'bouncing', 'hanging', 'slamming', 'downHeld', 'downTap'];
const ACTIONS = [];
for (const side of [1, 0, -1]) for (const other of ['', 'ArrowUp', 'ArrowDown']) ACTIONS.push({ side, other });
ACTIONS.push({ side: 0, other: 'Slam' }); // down, up, down

export function findRoute(level, from, to, { strength, hazardMargin, startTime = 0, ticks = 6, limit = 250000, fine = 6, hurry = 0, rest = false, piece = false, held = [], resume = null } = {}) {
    const game = loadGame({ strength, hazardMargin });
    const { p, movers, crumbles, gadgets, creatures } = game.begin(level, from, startTime);
    p.grounded = true;
    gadgets.held = held; // gates a partner is holding
    const goalX = to ? to.col * 32 + 16 : 0, goalY = to ? to.row * 32 : 0;
    const slams = level.map.some(row => row.includes(8)) || creatures.some(c => c.kind === 'crab');
    const actions = slams ? ACTIONS : ACTIONS.slice(0, -1);
    const save = () => ({ v: SAVED.map(name => p[name]), ride: p.ride ? movers.indexOf(p.ride) : -1,
        crumble: crumbles.tiles.size ? [...crumbles.tiles] : null,
        gadgets: gadgets.plates.length || gadgets.broken.size ? gadgets.save() : null,
        dead: creatures.map(c => c.dead) });
    const blank = gadgets.save();
    const load = node => {
        SAVED.forEach((name, i) => { p[name] = node.v[i]; });
        p.ride = movers[node.ride] || null;
        p.alive = true; p.jumpPressed = false;
        crumbles.tiles = new Map(node.crumble);
        game.setTime(startTime + node.time);
        gadgets.load(node.gadgets || blank);
        creatures.forEach((c, i) => { c.dead = node.dead[i]; });
        p.downPressed = false;
    };
    const key = () => {
        let k = `${Math.round(p.x / fine)},${Math.round(p.y / fine)},${Math.round(p.vx / 2)},${Math.round(p.vy / 2)},` +
            `${p.height < 31 ? 1 : 0}${p.grounded ? 1 : 0}${p.jumpHeld ? 1 : 0}${p.gripping ? 1 : 0}${p.wallJumpTime > 4 ? 1 : 0}`;
        for (const m of movers) if (Math.abs(m.x + m.width / 2 - p.x) < 260 && Math.abs(m.y - p.y) < 260)
            k += `|${Math.round(m.x / 24)},${Math.round(m.y / 24)},${Math.sign(Math.round(m.dx * 4))}${Math.sign(Math.round(m.dy * 4))}`;
        for (const [tile, age] of crumbles.tiles) if (Math.abs(parseInt(tile) * 32 - p.x) < 260) k += `;${tile}:${age >> 4}`;
        k += `${p.hanging ? 'h' : ''}${p.slamming ? 's' : ''}${gadgets.broken.size}q${Math.min(5, gadgets.squeezed[0] >> 2)}`;
        for (const piece of gadgets.pieces) if (piece) k += `p${piece.plate}:${piece.left >> 6}`;
        for (const c of creatures) if (!c.dead && Math.abs(c.x - p.x) < 200 && Math.abs(c.y - p.y) < 200)
            k += `c${Math.round(c.x / 20)},${Math.round(c.y / 20)}${c.shot ? Math.round(c.shot.x / 30) : ''}${c.faint ? 'f' : ''}`;
        return k;
    };
    const buckets = [], nodes = [], seen = new Set();
    let lowest = 0, waiting = 0, explored = 0;
    const push = node => {
        let priority = Math.floor((Math.abs(node.v[0] - goalX) + Math.abs(node.v[1] - goalY)) / 5 + node.time * hurry);
        if (piece) priority = Math.max(0, priority - gadgets.squeezed[0]);
        (buckets[priority] ||= []).push(nodes.push(node) - 1);
        lowest = Math.min(lowest, priority);
        waiting++;
    };
    push(resume ? { ...resume, parent: -1 } : { ...save(), time: 0, parent: -1 });
    while (waiting && explored < limit) {
        while (!buckets[lowest]?.length) lowest++;
        const index = buckets[lowest].pop(), node = nodes[index];
        waiting--; explored++;
        for (let a = 0; a < actions.length; a++) {
            const { side, other } = actions[a];
            load(node);
            game.keys.ArrowRight = side > 0; game.keys.ArrowLeft = side < 0;
            game.keys.ArrowUp = other === 'ArrowUp'; game.keys.ArrowDown = other === 'ArrowDown';
            let won = false;
            for (let t = 0; t < ticks && p.alive && !won; t++) {
                if (other === 'Slam') game.keys.ArrowDown = t % 4 < 2;
                game.tick();
                won = p.alive && (!rest || p.grounded) && (!piece || gadgets.pieces[0]) && Math.abs(p.x + p.width / 2 - goalX) < 28 && Math.abs(p.y + p.height - goalY) < 36;
            }
            if (!p.alive || p.y > level.height * 32) continue;
            if (won) {
                const path = [a];
                for (let i = index; nodes[i].parent >= 0; i = nodes[i].parent) path.push(nodes[i].action);
                const trail = [];
                for (let i = index; i >= 0; i = nodes[i].parent) trail.push([nodes[i].v[0] + nodes[i].v[4] / 2, nodes[i].v[1] + nodes[i].v[5] / 2]);
                return { found: true, trail: trail.reverse(), seconds: (node.time + ticks) / 60, explored, actions: path.reverse(), ticks,
                    state: { ...save(), time: node.time + ticks } };
            }
            const k = key();
            if (seen.has(k)) continue;
            seen.add(k);
            push({ ...save(), time: node.time + ticks, parent: index, action: a });
        }
    }
    let furthest = nodes[0], best = Infinity;
    for (const n of nodes) {
        const d = Math.abs(n.v[0] - goalX) + Math.abs(n.v[1] - goalY);
        if (d < best) { best = d; furthest = n; }
    }
    return { found: false, exhausted: !waiting, explored,
        nearest: [Math.round(furthest.v[0] / 32), Math.round((furthest.v[1] + 38) / 32)] };
}

// Every stretch between two flags, with the resting places along it.
export function legs(level) {
    const flags = [...level.revivalFlags, level.endFlag];
    return flags.map((to, i) => ({
        from: i ? flags[i - 1] : level.spawnP1,
        stops: [...(level.marks || []).filter(mark => mark.flag === i).map(mark => ({ ...mark, rest: true })), to],
    }));
}

// Finish one stretch, trying a patient search before a hasty one.
export function finishLeg(level, { from, stops }, options = {}) {
    let resume = null, seconds = 0, explored = 0;
    const trail = [];
    for (const to of stops) {
        let result;
        for (const hurry of [0, 0.15, 0.5]) {
            result = findRoute(level, from, to, { limit: 40000, ...options, hurry, resume, rest: to.rest, piece: to.piece });
            explored += result.explored;
            if (result.found || result.exhausted) break;
        }
        if (!result.found) return { ...result, explored, stuckBefore: to };
        resume = result.state;
        trail.push(...result.trail);
        seconds = result.state.time / 60;
    }
    return { found: true, seconds, explored, trail };
}

// Beat a boss. Time only moves forward in a fight, so this keeps a crowd of
// varied attempts alive and advances them together, a tenth of a second at a time.
export function winFight(level, { strength, hazardMargin, crowd = 160, ticks = 6, longest = 150 } = {}) {
    const game = loadGame({ strength, hazardMargin });
    const { p, crumbles, boss } = game.begin(level, level.spawnP1, 0);
    p.grounded = true;
    const save = () => ({ v: SAVED.map(name => p[name]), crumble: [...crumbles.tiles], boss: boss.save() });
    const hits = [];
    let group = [save()], time = 0;
    while (group.length && time < longest * 60) {
        const next = new Map();
        let ahead = boss.info.hp;
        for (const node of group) for (const { side, other } of ACTIONS) {
            SAVED.forEach((name, i) => { p[name] = node.v[i]; });
            p.alive = true; p.jumpPressed = p.downPressed = false; p.ride = null;
            crumbles.tiles = new Map(node.crumble);
            boss.load(node.boss);
            Object.assign(game.keys, { ArrowRight: side > 0, ArrowLeft: side < 0, ArrowUp: other === 'ArrowUp', ArrowDown: other === 'ArrowDown' });
            for (let t = 0; t < ticks && p.alive; t++) {
                if (other === 'Slam') game.keys.ArrowDown = t % 4 < 2;
                game.tick();
            }
            if (!p.alive) continue;
            const { hp } = boss.s;
            if (hp <= 0) return { found: true, seconds: (time + ticks) / 60, hits: [...hits, time / 60] };
            if (hp > ahead) continue;
            if (hp < ahead) { ahead = hp; next.clear(); if (hp < boss.info.hp - hits.length) hits.push(time / 60); }
            const k = `${Math.round(p.x / 20)},${Math.round(p.y / 20)},${Math.sign(Math.round(p.vx / 2))},${Math.sign(Math.round(p.vy / 3))}${p.slamming}${p.jumpHeld}`;
            if (!next.has(k)) next.set(k, save());
        }
        // Thin the crowd evenly so that it stays spread over the room.
        const all = [...next.values()].sort((a, b) => a.v[0] - b.v[0]), step = Math.max(1, all.length / crowd);
        group = [];
        for (let i = 0; i < all.length; i += step) group.push(all[Math.floor(i)]);
        time += ticks;
    }
    return { found: false, seconds: time / 60, hits, heartsLeft: boss.info.hp - hits.length };
}
