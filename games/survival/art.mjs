// All sprites are drawn in code, nose pointing right, in units where the hit circle has radius 50.
// Each animation frame is baked once into its own small canvas, so the glow costs nothing in play.
import { BOSS_COLORS, bossSprites } from './bosses-art.mjs?v=6';
import { shipSprites } from './ships-art.mjs?v=6';
import { UPGRADES } from './upgrades.mjs?v=6';
const TAU = Math.PI * 2;
const FRAMES = 12;

export const COLORS = { ship: '#5ff5ea', mauler: '#ff4f7b', stalker: '#c77bff', wasp: '#ffb44a', brood: '#b4f03c', mite: '#b4f03c', warden: '#5aa2ff', shot: '#ff4d8d',
    health: '#63f5a0', rapidFire: '#ffe14d', multiShot: '#a99bff', ...BOSS_COLORS };

function plate(c, d, light, dark, { rim, width = 2, axis = [0, -50, 0, 50] } = {}) {
    const path = new Path2D(d);
    const g = c.createLinearGradient(...axis);
    g.addColorStop(0, dark); g.addColorStop(.5, light); g.addColorStop(1, dark);
    c.fillStyle = g; c.fill(path);
    // A soft top light and a dark base inside the outline give each plate its thickness.
    c.save(); c.clip(path);
    c.strokeStyle = '#0009'; c.lineWidth = 7; c.stroke(path);
    c.strokeStyle = '#ffffff2e'; c.lineWidth = 3.5; c.stroke(path);
    c.restore();
    c.strokeStyle = '#05070f'; c.lineWidth = 2.5; c.lineJoin = 'round'; c.stroke(path);
    if (rim) neon(c, path, rim, width);
}
function neon(c, d, color, width = 2.5, blur = 9) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    c.save(); c.lineCap = c.lineJoin = 'round';
    c.shadowColor = color; c.shadowBlur = blur * (c.px || 1);
    c.strokeStyle = color; c.lineWidth = width; c.stroke(path); c.stroke(path);
    c.shadowBlur = 0; c.strokeStyle = '#ffffffb0'; c.lineWidth = width * .38; c.stroke(path);
    c.restore();
}
function orb(c, x, y, r, color, core = '#fff') {
    c.save(); c.shadowColor = color; c.shadowBlur = r * 1.6 * (c.px || 1);
    const g = c.createRadialGradient(x - r * .25, y - r * .25, 0, x, y, r);
    g.addColorStop(0, core); g.addColorStop(.35, color); g.addColorStop(1, color + '88');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fill(); c.restore();
}
function both(c, draw) { for (const s of [1, -1]) { c.save(); c.scale(1, s); draw(s); c.restore(); } }
function limb(c, points, widths, color, edge) {
    c.lineCap = c.lineJoin = 'round';
    for (const [extra, style] of [[4, '#05070f'], [0, color], [-.72, edge]]) {
        c.strokeStyle = style;
        for (let i = 0; i < points.length - 1; i++) {
            c.lineWidth = extra < 0 ? widths[i] * .22 : widths[i] + extra;
            c.beginPath(); c.moveTo(...points[i]); c.lineTo(...points[i + 1]); c.stroke();
        }
    }
}

const SPRITES = {
    'ship-vanguard'(c) {
        const N = COLORS.ship;
        both(c, () => {
            // Swept wing, its darker flap, and the wing-tip blade.
            plate(c, 'M12 14L-16 60L-44 78L-50 72L-40 40L-46 14Z', '#3d7389', '#122a40', { axis: [0, 10, -20, 76] });
            plate(c, 'M-22 46L-44 78L-50 72L-42 46Z', '#1c4058', '#0c1b2c', { axis: [0, 40, 0, 80] });
            plate(c, 'M-18 62L10 74L-20 76L-52 84L-50 74Z', '#dff6f6', '#4d8798', { axis: [0, 62, 0, 84] });
            neon(c, 'M10 20L-15 57L-38 70', N, 3);
            neon(c, 'M-32 24L-36 44', '#3ea8ff', 2.4);
            plate(c, 'M46 9L28 32L10 34L14 12Z', '#a9d3da', '#3a6a7e', { axis: [20, 8, 20, 34] });
            // Engine.
            plate(c, 'M-20 14L-52 13L-60 18L-60 32L-52 36L-22 34Q-10 24 -20 14Z', '#5b7f92', '#15293b', { axis: [0, 12, 0, 37] });
            plate(c, 'M-58 17L-68 19L-68 31L-58 33Z', '#30465a', '#0c1624', { axis: [0, 17, 0, 33] });
            neon(c, 'M-44 17L-44 32M-38 17L-38 32', '#3ea8ff', 1.8, 6);
        });
        plate(c, 'M80 0C60 -11 34 -18 6 -19L-42 -15L-56 -7L-56 7L-42 15L6 19C34 18 60 11 80 0Z', '#e6f8f8', '#3f7486', { axis: [0, -19, 0, 19] });
        plate(c, 'M80 0C72 -5 62 -8 52 -11L46 0L52 11C62 8 72 5 80 0Z', '#39627a', '#16283c', { axis: [0, -11, 0, 11] });
        c.strokeStyle = '#1a3a4e'; c.lineWidth = 1.5;
        c.stroke(new Path2D('M4 -18L-2 -8L-2 8L4 18M-26 -16L-30 -6L-30 6L-26 16'));
        // Cockpit glass.
        const glass = new Path2D('M50 0C44 -8 30 -11 14 -9Q8 0 14 9C30 11 44 8 50 0Z');
        const g = c.createLinearGradient(12, -10, 46, 10);
        g.addColorStop(0, '#0b4d73'); g.addColorStop(.5, '#1fc6dd'); g.addColorStop(1, '#073352');
        c.fillStyle = g; c.fill(glass); c.strokeStyle = '#06202f'; c.lineWidth = 2.5; c.stroke(glass);
        c.fillStyle = '#ffffffcc'; c.fill(new Path2D('M42 -3C36 -8 26 -9 17 -7Q27 -6 42 -3Z'));
        neon(c, 'M-52 -4L-34 -4M-52 4L-34 4', N, 2);
    },
    turret(c) {
        both(c, () => {
            plate(c, 'M2 5L42 5L42 11L2 13Z', '#cfe9ee', '#3c5f72', { axis: [0, 4, 0, 13] });
            plate(c, 'M36 3.5L50 3.5L50 12.5L36 12.5Z', '#4b6678', '#111e2c', { axis: [0, 3, 0, 13] });
        });
        plate(c, 'M14 -12L20 0L14 12L-8 14L-18 7L-18 -7L-8 -14Z', '#5e8698', '#14293b', { axis: [0, -14, 0, 14] });
        orb(c, -1, 0, 7, COLORS.ship);
    },
    // A heavy armoured beetle.
    mauler(c, t) {
        const N = COLORS.mauler, w = a => Math.sin(t * TAU + a);
        both(c, s => {
            const gait = s > 0 ? 0 : Math.PI;
            for (const [x, reach, back, phase] of [[22, 66, 22, 0], [-4, 74, -6, 2.1], [-28, 66, -34, 4.2]]) {
                const k = w(phase + gait) * 9, kneeX = x + back * .45 + k * .5;
                limb(c, [[x, 24], [kneeX, 52], [x + back + k, reach]], [11, 7], '#4d1d3b', '#ff8fae');
                orb(c, kneeX, 52, 3.4, N);
            }
            // Mandibles close on the beat.
            c.save(); c.translate(46, 12); c.rotate(.16 + w(0) * .14);
            plate(c, 'M-6 -5C12 -4 30 2 38 -14C40 6 22 17 -2 11Z', '#ffd5cf', '#8a3350', { axis: [0, -14, 10, 14] });
            c.restore();
        });
        plate(c, 'M28 -26C50 -24 62 -12 62 0C62 12 50 24 28 26Z', '#7d3355', '#2b0f27', { axis: [0, -26, 0, 26] });
        both(c, () => {
            plate(c, 'M30 2C18 2 -44 1 -62 3C-60 30 -36 46 -4 46C20 46 34 32 34 20Z', '#a13a62', '#330f2d', { axis: [0, 0, -10, 48] });
            // Ridges across the wing case, and its hooked spines.
            c.strokeStyle = '#260a20'; c.lineWidth = 3; c.stroke(new Path2D('M14 4Q20 24 12 42M-10 4Q-4 26 -14 45M-34 4Q-28 22 -38 38'));
            c.strokeStyle = '#ff9fbd55'; c.lineWidth = 1.4; c.stroke(new Path2D('M17 6Q23 24 15 40M-7 6Q-1 26 -11 43M-31 6Q-25 22 -35 37'));
            plate(c, 'M6 36L16 60L-10 44Z', '#ffc9c9', '#7e2c4b', { axis: [0, 36, 6, 60] });
            plate(c, 'M-20 36L-20 58L-38 36Z', '#ffc9c9', '#7e2c4b', { axis: [0, 36, -10, 60] });
            neon(c, 'M24 12Q0 24 -44 16', N, 2.6);
        });
        both(c, () => {
            c.fillStyle = '#ffd6e24d'; c.fill(new Path2D('M20 9C4 13 -24 13 -44 8C-26 20 4 22 20 9Z'));
        });
        neon(c, 'M28 0L-58 0', N, 3.4, 12);
        plate(c, 'M40 -7L84 0L40 7Z', '#ffe3dc', '#8f3a55', { axis: [0, -7, 0, 7] });
        both(c, () => { orb(c, 49, 13, 5, '#ffdd55'); orb(c, 40, 19, 3.2, '#ffdd55'); });
    },
    // A drifting eye that trails its tentacles.
    stalker(c, t) {
        const N = COLORS.stalker, beat = Math.sin(t * TAU);
        for (let i = 0; i < 7; i++) {
            const y = (i - 3) * 11, long = 62 - Math.abs(i - 3) * 6, points = [], widths = [];
            for (let j = 0; j <= 9; j++) {
                const k = j / 9;
                points.push([-18 - k * long, y * (1 + k * .5) + Math.sin(t * TAU - k * 5 + i * 1.3) * 12 * k]);
                widths.push(10 * (1 - k * .8));
            }
            limb(c, points, widths, '#4a2a86', '#e3b8ff');
            orb(c, ...points[9], 3, N);
        }
        both(c, () => {
            plate(c, 'M14 40L44 62L-2 50Z', '#e9d5ff', '#56379a', { axis: [0, 38, 20, 62] });
            plate(c, 'M-12 42L-8 66L-32 38Z', '#e9d5ff', '#56379a', { axis: [0, 38, -10, 66] });
        });
        const r = 46 + beat * 1.5;
        plate(c, `M${r} 0C${r} 27 24 ${r} -4 ${r}C-34 ${r} -48 22 -42 0C-48 -22 -34 -${r} -4 -${r}C24 -${r} ${r} -27 ${r} 0Z`, '#8a5be0', '#21124f', { axis: [0, -46, 0, 46] });
        both(c, () => {
            neon(c, 'M-34 10Q-22 26 -2 34', N, 2.6);
            for (const [x, y, s] of [[-26, 30, 4], [-34, 18, 3], [-12, 39, 3]]) orb(c, x, y, s * .8, '#ff8af2');
        });
        // Lids, then the eye.
        plate(c, 'M50 0C44 22 26 31 10 29C-6 24 -14 12 -14 0C-14 -12 -6 -24 10 -29C26 -31 44 -22 50 0Z', '#3a1f78', '#160a38', { axis: [0, -30, 0, 30] });
        const white = c.createRadialGradient(14, -5, 2, 16, 0, 25);
        white.addColorStop(0, '#fff'); white.addColorStop(.65, '#ffe3f7'); white.addColorStop(1, '#a04fb5');
        c.fillStyle = white; c.beginPath(); c.ellipse(16, 0, 25, 22, 0, 0, TAU); c.fill();
        orb(c, 24, 0, 14, '#ff3fa4', '#ffd27a');
        c.fillStyle = '#16041f'; c.beginPath(); c.ellipse(27, 0, 4.5, 10, 0, 0, TAU); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(19, -7, 4, 0, TAU); c.fill();
    },
    // A fast blade-nosed hunter.
    wasp(c, t) {
        const N = COLORS.wasp, flap = Math.sin(t * TAU);
        both(c, () => {
            for (const [x, turn, length] of [[4, .5, 1], [-14, .95, .78]]) {
                c.save(); c.translate(x, 12); c.rotate(turn + flap * .2); c.scale(length, length);
                const wing = new Path2D('M0 0C-4 28 -14 62 -34 88C-46 70 -36 24 -12 -4Z');
                const g = c.createLinearGradient(0, 0, -30, 84);
                g.addColorStop(0, '#fff3c4d0'); g.addColorStop(.5, '#ff9a3c88'); g.addColorStop(1, '#ff4f5a55');
                c.fillStyle = g; c.fill(wing); neon(c, wing, N, 2);
                c.strokeStyle = '#fff2c099'; c.lineWidth = 1.5; c.stroke(new Path2D('M-4 4Q-14 40 -32 80M-10 30L-28 42M-16 50L-35 62'));
                c.restore();
            }
            limb(c, [[20, 10], [40, 26], [58, 20 + flap * 3]], [7, 5], '#6b3517', '#ffd98a');
        });
        for (const [x, r] of [[-52, 10], [-38, 15], [-20, 18]])
            plate(c, `M${x + 13} 0C${x + 13} ${r} ${x - 8} ${r} ${x - 15} 0C${x - 8} -${r} ${x + 13} -${r} ${x + 13} 0Z`, '#ffb13d', '#6d2a12', { axis: [0, -r, 0, r] });
        neon(c, 'M-60 0L-88 0', '#ff5a4f', 4);
        plate(c, 'M34 0C30 20 8 24 -10 14L-10 -14C8 -24 30 -20 34 0Z', '#7a3c1d', '#2b1210', { axis: [0, -22, 0, 22] });
        plate(c, 'M26 -16C50 -18 66 -6 104 0C66 6 50 18 26 16Q18 0 26 -16Z', '#ffe0a0', '#a04a18', { axis: [0, -17, 0, 17] });
        both(c, () => {
            neon(c, 'M50 8L88 1', N, 2);
            c.save(); c.translate(42, 10); c.rotate(-.35); c.scale(1.7, 1); orb(c, 0, 0, 5, '#ff3d4f'); c.restore();
        });
    },
    health(c) { gem(c, COLORS.health, '#0d4a35'); neon(c, 'M0 -20L0 20M-20 0L20 0', '#d9ffe8', 11, 10); },
    rapidFire(c) {
        gem(c, COLORS.rapidFire, '#57430c');
        const bolt = new Path2D('M8 -30L-18 4L-3 4L-8 30L18 -6L3 -6Z');
        c.fillStyle = '#fff8cf'; c.fill(bolt); neon(c, bolt, COLORS.rapidFire, 2.5);
    },
    multiShot(c) { gem(c, COLORS.multiShot, '#2b2370'); neon(c, 'M0 20L0 -24M-18 18L-24 -12M18 18L24 -12', '#e9e4ff', 7, 9); }
};
function gem(c, color, dark) {
    plate(c, 'M0 -58L50 -29L50 29L0 58L-50 29L-50 -29Z', '#31475c', '#0c1524', { axis: [-50, -50, 50, 50] });
    plate(c, 'M0 -44L38 -22L38 22L0 44L-38 22L-38 -22Z', color, dark, { axis: [-60, -90, 30, 60] });
    c.fillStyle = '#ffffff38'; c.fill(new Path2D('M0 -44L38 -22L0 0L-38 -22Z'));
    neon(c, 'M0 -58L50 -29L50 29L0 58L-50 29L-50 -29Z', color, 2.6, 12);
}

// Upgrade icons: a glowing badge with one clear picture.
const GLYPHS = {
    cannon: (c, n) => { plate(c, 'M-26 -9L8 -9L8 -15L24 -15L24 15L8 15L8 9L-26 9Z', '#dff6f6', '#3c6a7c', { axis: [0, -15, 0, 15] }); orb(c, 34, 0, 9, n); },
    rapid: (c, n) => { for (const x of [-20, 0, 20]) neon(c, `M${x - 9} -18L${x + 7} 0L${x - 9} 18`, n, 6); },
    split: (c, n) => { for (const r of [-.55, 0, .55]) { c.save(); c.translate(-24, 0); c.rotate(r); neon(c, 'M14 0L46 0M37 -8L47 0L37 8', n, 4.5); c.restore(); } },
    pierce: (c, n) => { c.strokeStyle = '#8fa8ba'; c.lineWidth = 5; for (const x of [-8, 10]) { c.beginPath(); c.ellipse(x, 0, 7, 22, 0, 0, TAU); c.stroke(); } neon(c, 'M-34 0L32 0M20 -10L34 0L20 10', n, 5); },
    missiles: (c, n) => { c.rotate(-.7); plate(c, 'M-20 -9L14 -9Q32 -6 36 0Q32 6 14 9L-20 9Z', '#f4f8fa', '#61788a', { axis: [0, -9, 0, 9] }); both(c, () => plate(c, 'M-20 8L-30 22L-12 22L-4 8Z', n, '#7c2f16', { axis: [0, 8, 0, 22] })); neon(c, 'M-26 0L-38 0', n, 8); },
    laser: (c, n) => { neon(c, 'M-36 0L36 0', n, 13, 16); both(c, () => neon(c, 'M-30 17L30 17', n, 2)); },
    drone: (c, n) => { both(c, () => { limb(c, [[0, 6], [-4, 26]], [7], '#2c5a4a', '#c8ffe2'); plate(c, 'M-18 22L16 22L20 29L-22 29Z', '#9fe8c4', '#2a6048', { axis: [0, 22, 0, 29] }); }); plate(c, 'M26 0L8 13L-16 11L-22 0L-16 -11L8 -13Z', '#c9f5df', '#2f6d52', { axis: [0, -13, 0, 13] }); orb(c, 6, 0, 7, n); },
    blades: (c, n) => { for (let i = 0; i < 3; i++) { c.save(); c.rotate(i / 3 * TAU); plate(c, 'M10 -6C26 -12 36 -28 30 -40C44 -24 40 2 14 8Z', n, '#4a2170', { axis: [10, 8, 34, -30] }); c.restore(); } orb(c, 0, 0, 8, n); },
    chain: (c, n) => { neon(c, 'M-34 -12L-12 -4L-16 8L8 -6L4 10L32 2', n, 4.5, 14); for (const [x, y] of [[-34, -12], [34, 2], [6, 12]]) orb(c, x, y, 7, n); },
    nova: (c, n) => { orb(c, 0, 0, 11, n); for (let i = 0; i < 8; i++) { c.save(); c.rotate(i / 8 * TAU); neon(c, 'M20 0L36 0', n, i % 2 ? 3 : 6); c.restore(); } },
    shield: (c, n) => { plate(c, 'M0 -36L28 -24Q30 14 0 36Q-30 14 -28 -24Z', n, '#1b3d78', { axis: [-20, -40, 30, 40] }); neon(c, 'M-12 -2L-3 9L14 -12', '#eaf4ff', 6); },
    hull: (c, n) => { for (const y of [14, 0, -14]) plate(c, `M-30 ${y - 2}L0 ${y - 17}L30 ${y - 2}L30 ${y + 8}L0 ${y - 7}L-30 ${y + 8}Z`, n, '#6d2238', { axis: [-30, 0, 30, 0] }); },
    repair: (c, n) => { neon(c, 'M-24 0L24 0M0 -24L0 24', n, 11); for (const [x, y] of [[-25, -25], [25, -25], [-25, 25], [25, 25]]) orb(c, x, y, 4.5, n); },
    engine: (c, n) => { c.rotate(-Math.PI / 2); plate(c, 'M30 -12L2 -18L-8 -13L-8 13L2 18L30 12Z', '#cfe0ea', '#3e566a', { axis: [0, -18, 0, 18] }); c.fillStyle = n; c.fill(new Path2D('M-10 -12Q-28 -8 -40 0Q-28 8 -10 12Z')); neon(c, 'M-12 0L-28 0', '#d5f0ff', 6); },
    salvage: (c, n) => { c.rotate(-Math.PI / 2); plate(c, 'M-22 -28L6 -28Q34 -24 34 0Q34 24 6 28L-22 28L-22 12L4 12Q16 10 16 0Q16 -10 4 -12L-22 -12Z', n, '#8a4a18', { axis: [0, -28, 0, 28] }); both(c, () => { c.fillStyle = '#f4f8fa'; c.fillRect(-22, 13, 11, 14); }); },
    overdrive: (c, n) => { for (const y of [16, 0, -16]) neon(c, `M-20 ${y + 8}L0 ${y - 8}L20 ${y + 8}`, n, 6); }
};
for (const [id, draw] of Object.entries(GLYPHS)) SPRITES['icon-' + id] = c => {
    const color = UPGRADES[id]?.color || '#ffffff';
    c.scale(1.7, 1.7);
    plate(c, 'M0 -58L50 -29L50 29L0 58L-50 29L-50 -29Z', '#22384e', '#0a1322', { axis: [-50, -50, 50, 50] });
    const g = c.createRadialGradient(0, 0, 4, 0, 0, 52);
    g.addColorStop(0, color + '55'); g.addColorStop(1, color + '00');
    c.fillStyle = g; c.fill(new Path2D('M0 -58L50 -29L50 29L0 58L-50 29L-50 -29Z'));
    neon(c, 'M0 -58L50 -29L50 29L0 58L-50 29L-50 -29Z', color, 2.4, 10);
    c.save(); draw(c, color); c.restore();
};
SPRITES.drone = c => { c.scale(1.9, 1.9); GLYPHS.drone(c, '#63f5a0'); };
SPRITES.missile = c => { c.rotate(.7); c.scale(1.6, 1.6); GLYPHS.missiles(c, '#ff8a4d'); };
SPRITES.blade = c => {
    plate(c, 'M-40 -10C-10 -30 40 -26 78 12C40 0 0 2 -40 14Z', '#f0d4ff', '#7a35b8', { axis: [0, -24, 0, 14] });
    neon(c, 'M-34 -8C-6 -26 40 -22 74 9', '#d98bff', 5, 12);
};
Object.assign(SPRITES, bossSprites({ plate, neon, orb, both, limb }), shipSprites({ plate, neon, orb, both }));
const STILL = ['turret', 'health', 'rapidFire', 'multiShot', 'drone', 'missile', 'blade'];

const baked = new Map();
let bakedBoss = '';
function bake(name, frame, px, flash) {
    const half = 112, canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.max(8, Math.ceil(half * 2 * px));
    const c = canvas.getContext('2d');
    c.px = px; c.setTransform(px, 0, 0, px, half * px, half * px);
    SPRITES[name](c, frame / FRAMES);
    if (flash) {
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#fff3f8d8';
        c.fillRect(-half, -half, half * 2, half * 2);
    }
    return canvas;
}
/** Draw a sprite so its hit circle has the given radius. `time` is in animation cycles. */
export function drawSprite(ctx, name, x, y, radius, angle = 0, time = 0, flash = false) {
    const scale = ctx.getTransform(), density = Math.hypot(scale.a, scale.b);
    const px = Math.max(.02, Math.round(radius / 50 * density * 40) / 40);
    const frames = STILL.includes(name) || /^(icon|ship)-/.test(name) ? 1 : FRAMES;
    const frame = Math.floor((time % 1 + 1) % 1 * frames);
    const key = `${name}|${frame}|${px}|${flash}`;
    let image = baked.get(key);
    if (!image) {
        if (baked.size > 320) baked.clear(); // sizes only change with the window
        if (name in BOSS_COLORS && name !== bakedBoss) {
            // Boss frames are large: keep only the one on screen.
            for (const old of baked.keys()) if (old.startsWith(bakedBoss + '|')) baked.delete(old);
            bakedBoss = name;
        }
        baked.set(key, image = bake(name, frame, px, flash));
    }
    const size = 224 * radius / 50;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    ctx.drawImage(image, -size / 2, -size / 2, size, size);
    ctx.restore();
}

const glows = new Map();
/** A soft round light. Draw it with the 'lighter' composite mode. */
export function glow(ctx, x, y, radius, color, alpha = 1) {
    let image = glows.get(color);
    if (!image) {
        image = document.createElement('canvas'); image.width = image.height = 128;
        const c = image.getContext('2d'), g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        g.addColorStop(0, color); g.addColorStop(.25, color + '80'); g.addColorStop(.55, color + '24'); g.addColorStop(1, color + '00');
        c.fillStyle = g; c.fillRect(0, 0, 128, 128);
        glows.set(color, image);
    }
    const previous = ctx.globalAlpha;
    ctx.globalAlpha = previous * Math.max(0, Math.min(1, alpha));
    ctx.drawImage(image, x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalAlpha = previous;
}
