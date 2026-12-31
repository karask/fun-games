import { readFileSync } from 'node:fs';
import { levels, worlds, TILE } from '../levels.js';
import { FixedStepClock } from '../physics-clock.mjs';
import { MovingPlatform, CrumbleTiles } from '../moving-parts.mjs';
import { SLIME_COLORS } from '../art/slime.mjs';

// An automatic player. It drives the shipped controller with ordinary key
// presses and searches for a way from one flag to the next, just as a player
// returning to that flag would have to find one.
//
// `strength` below 1 weakens its jump and run, and `reach` makes hazards wider.
// A level that can still be finished that way leaves room for human error.
const source = readFileSync(new URL('../game.js', import.meta.url), 'utf8')
    .replace(/^import .*;\s*$/gm, '').replace(/^init\(\);\s*$/m, '');

function loadGame({ strength = 1, hazardMargin = 4 }) {
    const noop = () => {};
    const element = () => ({ style: {}, classList: { add: noop, remove: noop }, addEventListener: noop,
        setAttribute: noop, focus: noop, getContext: () => ({}) });
    const code = source
        .replace('const JUMP_FORCE = -10.5', `const JUMP_FORCE = ${-10.5 * strength}`)
        .replace('const BOUNCE_FORCE = -15.8', `const BOUNCE_FORCE = ${-15.8 * strength}`)
        .replace('const MOVE_ACCEL = 0.9', `const MOVE_ACCEL = ${0.9 * strength}`)
        .replace('const margin = 4;', `const margin = ${hazardMargin};`);
    class StillBody { jump() {} impact() {} }
    return new Function('document', 'window', 'localStorage', 'requestAnimationFrame', 'levels', 'worlds', 'TILE',
        'FixedStepClock', 'SlimeBody', 'MovingPlatform', 'CrumbleTiles', 'SLIME_COLORS', `${code}
        spawnLandParticles = spawnTrailParticle = spawnDeathParticles = spawnReviveParticles = () => {};
        return {
            keys,
            begin(level, spot, time) {
                levelData = level; tileMap = level.map; levelTime = time; crumbles.reset();
                movers = (level.movers || []).map(m => new MovingPlatform(m, TILE_SIZE));
                const p = new Slime(spot.col * 32 - 2, spot.row * 32 - 38, 1);
                p.animate = () => {}; players = [p];
                return { p, movers, crumbles };
            },
            setTime(time) { levelTime = time; for (const m of movers) m.place(time); },
            tick() { levelTime++; for (const m of movers) m.step(levelTime); crumbles.step(); players[0].update(); }
        };`)({ getElementById: element, addEventListener: noop }, { addEventListener: noop, matchMedia: () => ({ matches: false }) },
        { getItem: () => null }, noop, levels, worlds, TILE, FixedStepClock, StillBody, MovingPlatform, CrumbleTiles, SLIME_COLORS);
}

const SAVED = ['x', 'y', 'vx', 'vy', 'width', 'height', 'shrunk', 'grounded', 'jumpHeld', 'jumpBuffer', 'coyoteTime',
    'wallSide', 'wallJumpTime', 'gripping', 'facing', 'bouncing'];
const ACTIONS = [];
for (const side of [1, 0, -1]) for (const other of ['', 'ArrowUp', 'ArrowDown']) ACTIONS.push({ side, other });

export function findRoute(level, from, to, { strength, hazardMargin, startTime = 0, ticks = 6, limit = 250000, fine = 6, hurry = 0, rest = false, resume = null } = {}) {
    const game = loadGame({ strength, hazardMargin });
    const { p, movers, crumbles } = game.begin(level, from, startTime);
    p.grounded = true;
    const goalX = to.col * 32 + 16, goalY = to.row * 32;
    const save = () => ({ v: SAVED.map(name => p[name]), ride: p.ride ? movers.indexOf(p.ride) : -1,
        crumble: crumbles.tiles.size ? [...crumbles.tiles] : null });
    const load = node => {
        SAVED.forEach((name, i) => { p[name] = node.v[i]; });
        p.ride = movers[node.ride] || null;
        p.alive = true; p.jumpPressed = false;
        crumbles.tiles = new Map(node.crumble);
        game.setTime(startTime + node.time);
    };
    const key = () => {
        let k = `${Math.round(p.x / fine)},${Math.round(p.y / fine)},${Math.round(p.vx / 2)},${Math.round(p.vy / 2)},` +
            `${p.height < 31 ? 1 : 0}${p.grounded ? 1 : 0}${p.jumpHeld ? 1 : 0}${p.gripping ? 1 : 0}${p.wallJumpTime > 4 ? 1 : 0}`;
        for (const m of movers) if (Math.abs(m.x + m.width / 2 - p.x) < 260 && Math.abs(m.y - p.y) < 260)
            k += `|${Math.round(m.x / 24)},${Math.round(m.y / 24)},${Math.sign(Math.round(m.dx * 4))}${Math.sign(Math.round(m.dy * 4))}`;
        for (const [tile, age] of crumbles.tiles) if (Math.abs(parseInt(tile) * 32 - p.x) < 260) k += `;${tile}:${age >> 4}`;
        return k;
    };
    const buckets = [], nodes = [], seen = new Set();
    let lowest = 0, waiting = 0, explored = 0;
    const push = node => {
        const priority = Math.floor((Math.abs(node.v[0] - goalX) + Math.abs(node.v[1] - goalY)) / 5 + node.time * hurry);
        (buckets[priority] ||= []).push(nodes.push(node) - 1);
        lowest = Math.min(lowest, priority);
        waiting++;
    };
    push(resume ? { ...resume, parent: -1 } : { ...save(), time: 0, parent: -1 });
    while (waiting && explored < limit) {
        while (!buckets[lowest]?.length) lowest++;
        const index = buckets[lowest].pop(), node = nodes[index];
        waiting--; explored++;
        for (let a = 0; a < ACTIONS.length; a++) {
            const { side, other } = ACTIONS[a];
            load(node);
            game.keys.ArrowRight = side > 0; game.keys.ArrowLeft = side < 0;
            game.keys.ArrowUp = other === 'ArrowUp'; game.keys.ArrowDown = other === 'ArrowDown';
            let won = false;
            for (let t = 0; t < ticks && p.alive && !won; t++) {
                game.tick();
                won = p.alive && (!rest || p.grounded) && Math.abs(p.x + p.width / 2 - goalX) < 28 && Math.abs(p.y + p.height - goalY) < 36;
            }
            if (!p.alive || p.y > level.height * 32) continue;
            if (won) {
                const path = [a];
                for (let i = index; nodes[i].parent >= 0; i = nodes[i].parent) path.push(nodes[i].action);
                return { found: true, seconds: (node.time + ticks) / 60, explored, actions: path.reverse(), ticks,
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
    for (const to of stops) {
        let result;
        for (const hurry of [0, 0.15, 0.5]) {
            result = findRoute(level, from, to, { limit: 40000, ...options, hurry, resume, rest: to.rest });
            explored += result.explored;
            if (result.found || result.exhausted) break;
        }
        if (!result.found) return { ...result, explored, stuckBefore: to };
        resume = result.state;
        seconds = result.state.time / 60;
    }
    return { found: true, seconds, explored };
}
