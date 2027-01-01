import { BOSSES } from './bosses.mjs';
import { COLS } from './levels.mjs';
import { WORLDS, LEVELS_PER_WORLD } from './worlds.mjs';

// Endless mode: waves made up on the spot. The same seed always gives the same waves, so a saved run can go on.
const KINDS = Object.keys(BOSSES), ROUND = WORLDS.length * LEVELS_PER_WORLD, HALF = COLS / 2;
export const waveWorld = wave => WORLDS[Math.floor((wave - 1) % ROUND / LEVELS_PER_WORLD)];
export function createRandom(seed) {
    let a = seed >>> 0;
    return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
// Where bricks go, for the left half; the right half mirrors it. x runs from the edge (0) to the middle (4).
const SHAPES = [
    (x, y, n) => x + y >= 3 && x - y >= 4 - n,                                       // diamond
    (x, y) => (x + y) % 2 === 0,                                                     // checkers
    (x, y) => y % 2 === 0 || x % 4 === 0,                                            // floors
    (x, y, n) => x >= Math.abs(y - (n - 1) / 2) - .5,                                // arrow heads
    (x, y) => x !== 2 || y === 0,                                                    // pillars
    (x, y, n) => y === 0 || y === n - 1 || x === 0 || x >= 3,                        // box
    (x, y, n) => Math.abs((n - 1 - y) - Math.abs(Math.sin(x * 1.3)) * (n - 1)) < 1.7, // waves
    (x, y) => x >= y - 1,                                                            // funnel
    (x, y) => (x + 2 * y) % 5 !== 1,                                                 // weave
];
const FIRST = ['Warm-up', 'Broken', 'Silent', 'Restless', 'Hidden', 'Twin', 'Burning', 'Falling', 'Electric', 'Lost'];
const SECOND = ['Signal', 'Towers', 'Circuit', 'Crown', 'Garden', 'Mirror', 'Engine', 'Orbit', 'Maze', 'Gate'];

const made = new Map();
export function waveData(wave, seed) {
    const key = wave + ':' + seed;
    if (!made.has(key)) { if (made.size > 8) made.clear(); made.set(key, build(wave, seed)); }
    return made.get(key);
}
function build(wave, seed) {
    const random = createRandom(seed * 7919 + wave * 104729), pick = list => list[Math.floor(random() * list.length)];
    const place = waveWorld(wave).id, hard = Math.min(1, (wave - 1) / 30), round = Math.floor((wave - 1) / ROUND);
    const feel = { ballSpeed: 6 + Math.min(2.8, (wave - 1) * .1), paddleW: 110 - Math.min(28, wave - 1), powerupFreq: .24 + hard * .08, slides: {} };
    if (wave % LEVELS_PER_WORLD === 0) {
        const boss = KINDS[Math.floor((wave - 1) % ROUND / LEVELS_PER_WORLD)];
        const row = () => mirror(Array.from({ length: HALF }, () => random() < .55 ? pick(['1', '2', '3', '4']) : '.'));
        return { ...feel, boss, name: BOSSES[boss].name, tip: BOSSES[boss].tip, hpScale: 1 + round * .35, powerupFreq: .35, rows: [...Array(8).fill('.'.repeat(COLS)), row(), mirror(['2', '.', '1', '1', '.'])] };
    }
    const extra = place === 'void' ? pick(['forge', 'ice']) : place;
    const height = 4 + Math.floor(random() * 2 + hard * 1.2), shape = pick(SHAPES), colors = pick(['1122334', '5544332', '1324567', '6611223', '7744115', '3331225']);
    const grid = Array.from({ length: height }, (_, y) => Array.from({ length: HALF }, (_, x) => shape(x, y, height) ? colors[y % colors.length] : '.'));
    // A thin pattern gets a solid floor, so no wave is over in seconds.
    if (grid.flat().filter(mark => mark !== '.').length < 13) grid.push(Array(HALF).fill(colors[0]));
    const cells = grid.flatMap((row, y) => row.flatMap((mark, x) => mark === '.' ? [] : [[x, y]]));
    const put = (mark, count, fits = () => true) => { for (let tries = 0; count > 0 && tries < 60; tries++) { const [x, y] = pick(cells); if (/[1-7]/.test(grid[y][x]) && fits(x, y)) { grid[y][x] = mark; count--; } } };
    const steel = [];
    put('s', Math.round(1 + hard * 3 + random()));
    put('x', random() < .7 ? 1 : 2);
    // Steel never touches steel, not even at a corner, so it can't wall anything in.
    if (wave > 2) put('u', Math.round(random() * (1 + hard)), (x, y) => x < HALF - 1 && steel.every(([a, b]) => Math.max(Math.abs(a - x), Math.abs(b - y)) > 1) && steel.push([x, y]));
    if (place === 'reef' || place === 'void') put('r', 2);
    const rows = grid.map(mirror);
    if (extra === 'forge') rows.push('..gg..gg..', 'w........w');
    if (extra === 'ice') rows.push('A........B', '..........', 'B........A');
    if (place !== 'city' || wave > 5) rows.slice(0, height).forEach((row, y) => {
        const gap = Math.min(row.search(/[^.]/), 2);
        if (gap > 0 && !row.includes('u') && random() < .55) feel.slides[y] = [gap, 7 + Math.floor(random() * 4), pick([0, .25, .5])];
    });
    return { ...feel, name: `${pick(FIRST)} ${pick(SECOND)}`, tip: '', rows };
}
function mirror(half) { return [...half, ...[...half].reverse()].join(''); }
