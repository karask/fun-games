// Draws the enemies, the bosses and their shots. Fixed parts are baked once as
// pixel art, two units to a pixel, and then moved like paper puppets.
import { pixelArt, light, CYAN, AMBER, GREEN, RED } from './art.mjs?v=4';
import { box, leap, TURRET } from './enemies.mjs?v=4';

const TAU = Math.PI * 2;
const shape = (c, color, points) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.fill();
};
const oval = (c, color, x, y, rx, ry = rx, turn = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, TAU);
    c.fill();
};
const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
const stripes = (c, x, y, w, h, size = 5) => {
    c.save();
    c.beginPath(); c.rect(x, y, w, h); c.clip();
    rect(c, '#e0a52c', x, y, w, h);
    for (let i = -h; i < w; i += size * 2) shape(c, '#1d1a14', [[x + i, y + h], [x + i + size, y + h], [x + i + size + h, y], [x + i + h, y]]);
    c.restore();
};
const rivets = (c, color, points) => points.forEach(([x, y]) => rect(c, color, x, y, 1, 1));
// Metal lit from above, in three steps.
const plate = (c, [dark, mid, bright], x, y, w, h) => {
    rect(c, dark, x, y, w, h);
    rect(c, mid, x, y, w - 1, h - Math.max(2, h * 0.25));
    rect(c, bright, x, y, w - 1, Math.max(1, h * 0.12));
};
const STEEL = ['#39435a', '#56637e', '#8b98b0'], RUST = ['#5a2a1c', '#8c4526', '#c26a35'], DARK = ['#1b2232', '#2b3345', '#4b566c'];

// ── Parts. Everything faces left. ───────────────────────────────

const rat = step => pixelArt(44, 24, c => {
    c.strokeStyle = '#9a5a6a'; c.lineWidth = 2; // a cable for a tail
    c.beginPath(); c.moveTo(33, 14); c.quadraticCurveTo(38, 4 + step * 3, 42, 9 - step * 3); c.stroke();
    for (const [x, k] of [[14, 0], [20, 1], [28, 1], [33, 0]]) { rect(c, '#39435a', x + ((step ^ k) ? 2 : -2), 17, 3, 5); }
    oval(c, '#4a4458', 24, 13, 12, 7);
    oval(c, '#6c647e', 23, 11, 10, 4.5);
    shape(c, '#56637e', [[21, 6], [34, 8], [34, 13], [20, 11]]); // armour on its back
    rect(c, '#8b98b0', 21, 6, 12, 1);
    rivets(c, '#dfe6f2', [[23, 9], [31, 10]]);
    shape(c, '#5a5268', [[2, 15], [12, 7], [17, 10], [16, 18], [7, 18]]);
    shape(c, '#7f7692', [[4, 14], [12, 8], [15, 10], [9, 13]]);
    oval(c, '#b06a7c', 15, 6, 3.4, 3.4);
    oval(c, '#e39aa8', 15, 6, 1.7, 1.7);
    oval(c, '#e39aa8', 2.5, 15, 1.5, 1.5);
    shape(c, '#fff3d6', [[5, 18], [8, 18], [7, 21], [6, 21]]);
    rect(c, '#ff4a4a', 9, 11, 3, 2);
    rect(c, '#ffd0c0', 9, 11, 1, 1);
});

const guardBody = () => pixelArt(34, 40, c => {
    plate(c, STEEL, 8, 8, 20, 22);
    plate(c, DARK, 11, 14, 13, 9);
    oval(c, '#f2a63a', 17, 18, 3.5); oval(c, '#fff0c0', 16, 17, 1.5); // its lamp
    stripes(c, 8, 26, 19, 4, 3);
    shape(c, STEEL[0], [[10, 9], [13, 1], [24, 1], [27, 9]]);
    shape(c, STEEL[1], [[11, 8], [14, 2], [23, 2], [25, 8]]);
    rect(c, '#10131d', 10, 4, 12, 3); rect(c, '#ff4a4a', 11, 5, 5, 1);
    oval(c, STEEL[0], 27, 13, 4.5, 5); oval(c, STEEL[2], 26.500, 11, 2.6, 1.6);
    rect(c, '#c26a35', 24, 22, 3, 5);
    rivets(c, '#dfe6f2', [[10, 10], [25, 10], [10, 24], [22, 11]]);
});
const guardFoot = () => pixelArt(13, 12, c => { rect(c, STEEL[0], 5, 0, 4, 7); shape(c, DARK[2], [[1, 11], [3, 6], [11, 6], [12, 11]]); rect(c, STEEL[2], 3, 6, 7, 1); });
const guardShield = () => pixelArt(14, 38, c => {
    shape(c, '#14536a', [[3, 2], [10, 5], [11, 32], [4, 36], [1, 28], [1, 9]]);
    shape(c, '#1f87a0', [[4, 4], [8, 6], [9, 31], [5, 33], [3, 27], [3, 10]]);
    shape(c, '#7fe9ff', [[3, 9], [5, 5], [5, 31], [3, 27]]);
    rect(c, '#d6ffff', 6, 15, 2, 8); rect(c, '#14536a', 5, 11, 4, 1); rect(c, '#14536a', 5, 26, 4, 1);
});

const turretBase = () => pixelArt(30, 18, c => {
    shape(c, DARK[1], [[2, 17], [7, 6], [23, 6], [28, 17]]);
    shape(c, STEEL[1], [[6, 14], [9, 7], [21, 7], [23, 14]]);
    rect(c, STEEL[2], 9, 7, 12, 1);
    stripes(c, 4, 14, 22, 3, 3);
});
const turretGun = () => pixelArt(38, 20, c => { // points right, turns round x 13
    plate(c, DARK, 18, 6, 18, 7); rect(c, STEEL[2], 33, 5, 3, 9); rect(c, '#ff5a4a', 35, 8, 2, 3);
    oval(c, STEEL[0], 13, 10, 10, 8.5); oval(c, STEEL[1], 12.500, 8.500, 8, 5.5); oval(c, STEEL[2], 12, 5.5, 5, 1.6);
    oval(c, '#2a0f16', 15, 10, 4); oval(c, '#ff4a4a', 15, 10, 2.6); rect(c, '#ffd0c0', 14, 8, 2, 1);
});

const jumper = open => pixelArt(30, 36, c => {
    oval(c, '#1d5a3a', 15, 20, 12, 13); oval(c, '#2f8a4c', 14, 18, 10, 10); oval(c, '#6fd05a', 11, 13, 5, 3.4, -0.5);
    shape(c, '#236a42', [[4, 26], [1, 34], [8, 30], [12, 35], [15, 31], [19, 35], [22, 30], [29, 34], [26, 25]]);
    for (const x of [9, 20]) { oval(c, '#123322', x, 9, 5.4); oval(c, '#f6ffcf', x, 8.500, 4); rect(c, '#9a1f2a', x - 2, 7, 2, 4); }
    if (open) {
        oval(c, '#3d0f1d', 14, 23, 8, 6); oval(c, '#c8415c', 14, 26, 5, 2.4);
        for (const x of [8, 12, 16, 20]) shape(c, '#fff3d6', [[x - 1.5, 18], [x + 1.5, 18], [x, 22]]);
    } else { rect(c, '#123322', 7, 23, 15, 2); for (const x of [9, 14, 19]) shape(c, '#fff3d6', [[x - 1, 23], [x + 2, 23], [x, 20]]); }
});

// The street sweeper: an old street cleaning truck with teeth.
const sweeperBody = () => pixelArt(88, 52, c => {
    shape(c, '#5d6d2a', [[24, 8], [82, 4], [86, 12], [86, 42], [24, 44]]); // the tank
    shape(c, '#90a33c', [[26, 10], [81, 6], [84, 12], [84, 32], [26, 34]]);
    shape(c, '#c6d45e', [[26, 10], [81, 6], [82, 9], [26, 13]]);
    for (const x of [40, 56, 72]) rect(c, '#5d6d2a', x, 9, 1, 27);
    shape(c, RUST[1], [[60, 20], [74, 17], [78, 30], [64, 34]]); shape(c, RUST[2], [[63, 21], [72, 19], [73, 22], [64, 25]]);
    stripes(c, 26, 35, 58, 6, 5);
    shape(c, '#39435a', [[4, 20], [12, 6], [30, 6], [30, 46], [3, 46]]); // the cab
    shape(c, '#56637e', [[6, 20], [13, 8], [28, 8], [28, 40], [5, 40]]);
    shape(c, '#8b98b0', [[12, 9], [28, 8], [28, 10], [12, 11]]);
    shape(c, '#140a12', [[7, 21], [13, 11], [25, 11], [25, 23], [7, 23]]); // the windscreen is an eye
    oval(c, '#7a1420', 15, 18, 5, 4); oval(c, '#ff3f3a', 14, 18, 3.6, 3); rect(c, '#ffe2c8', 12, 16, 2, 2);
    shape(c, '#39435a', [[6, 9], [20, 14], [20, 11], [9, 6]]); // an angry brow
    rect(c, '#1a0f16', 2, 29, 24, 12); // the grille is a mouth
    for (let i = 0; i < 5; i++) { shape(c, '#e8ddc4', [[3 + i * 5, 29], [7 + i * 5, 29], [5 + i * 5, 34]]); shape(c, '#c9b48c', [[1 + i * 5, 41], [5 + i * 5, 41], [3 + i * 5, 36]]); }
    rect(c, '#39435a', 78, 0, 4, 8); rect(c, '#8b98b0', 78, 0, 1, 8); // exhaust
    rect(c, '#e0a52c', 15, 2, 9, 4); rect(c, '#fff0b0', 16, 2, 4, 2);
    rivets(c, '#dfe6f2', [[28, 15], [28, 25], [82, 15], [50, 15], [34, 30]]);
});
const wheel = () => pixelArt(30, 30, c => {
    oval(c, '#15171f', 15, 15, 14); 
    c.save(); c.translate(15, 15); for (let i = 0; i < 10; i++) { c.rotate(TAU / 10); rect(c, '#2b3040', -2, -14, 3, 4); } c.restore();
    oval(c, '#39435a', 15, 15, 8); oval(c, '#8b98b0', 15, 15, 6); oval(c, '#39435a', 15, 15, 3);
    for (const [x, y] of [[15, 10], [15, 20], [10, 15], [20, 15]]) rect(c, '#1b2232', x - 1, y - 1, 2, 2);
});
const brush = () => pixelArt(34, 34, c => {
    c.translate(17, 17);
    for (let i = 0; i < 22; i++) { c.rotate(TAU / 22); shape(c, i % 2 ? '#d98a2b' : '#f2b94a', [[-2, 0], [2, 0], [1, -16], [-1, -15]]); }
    oval(c, '#39435a', 0, 0, 6); oval(c, '#8b98b0', 0, -1, 3);
});

const motherBody = () => pixelArt(94, 46, c => {
    for (const [x, back] of [[12, 0], [82, 0], [30, 1], [64, 1]]) shape(c, back ? '#2b3345' : '#56637e', [[x - 2, 7], [x + 2, 7], [47 + (x - 47) * 0.45, 27], [47 + (x - 47) * 0.45 - 4, 24]]);
    oval(c, '#2a2038', 47, 27, 33, 15); oval(c, '#5b3f78', 46, 25, 31, 12); oval(c, '#8a5fae', 44, 20, 24, 6); oval(c, '#c79be6', 40, 17, 13, 2);
    shape(c, '#39435a', [[30, 15], [37, 5], [58, 5], [64, 15]]); shape(c, '#6b7892', [[33, 14], [38, 6], [56, 6], [59, 14]]);
    for (let i = 0; i < 4; i++) { rect(c, '#1a1426', 36 + i * 6, 8, 4, 4); rect(c, i % 2 ? '#ffd45e' : '#ff8a5c', 36 + i * 6, 8, 3, 2); }
    oval(c, '#140a12', 47, 29, 12, 9); oval(c, '#7a1420', 47, 29, 9.5, 7.2); oval(c, '#ff3f3a', 47, 29, 6.5, 5.4); oval(c, '#ffb08a', 46, 27, 3, 2.4);
    for (const side of [-1, 1]) { oval(c, '#140a12', 47 + side * 20, 28, 4); oval(c, '#ff3f3a', 47 + side * 20, 28, 2.5); stripes(c, 47 + side * 27 - 4, 24, 8, 6, 3); }
    shape(c, '#39435a', [[40, 38], [54, 38], [51, 45], [43, 45]]); rect(c, '#8b98b0', 41, 38, 12, 1);
    shape(c, RUST[1], [[60, 17], [70, 20], [68, 25], [61, 22]]);
});
const claw = () => pixelArt(16, 24, c => {
    c.strokeStyle = '#6b7892'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(8, 1); c.lineTo(12, 9); c.lineTo(5, 15); c.lineTo(7, 22); c.stroke();
    oval(c, '#aebbd2', 12, 9, 2); oval(c, '#aebbd2', 5, 15, 2);
});

// The croc is a head, in two halves, on a scaly neck.
const crocTop = () => pixelArt(78, 36, c => {
    shape(c, '#1d5a3a', [[2, 24], [8, 16], [34, 14], [44, 3], [60, 4], [76, 14], [77, 35], [40, 33], [4, 31]]);
    shape(c, '#3a8f4a', [[4, 23], [9, 18], [35, 16], [45, 5], [59, 6], [73, 15], [74, 27], [40, 26], [6, 27]]);
    shape(c, '#7fd05a', [[8, 19], [35, 16], [45, 6], [57, 6], [50, 9], [38, 19], [12, 21]]);
    for (const [x, y] of [[56, 14], [64, 17], [60, 22], [68, 23], [50, 21], [30, 21], [22, 23]]) rect(c, '#1d5a3a', x, y, 4, 2);
    for (let i = 0; i < 4; i++) shape(c, '#c6e86a', [[52 + i * 7, 6 + i * 3], [56 + i * 7, 1 + i * 3], [59 + i * 7, 9 + i * 3]]);
    oval(c, '#0f2a1c', 46, 11, 6.5); oval(c, '#ffe45e', 46, 11, 5); rect(c, '#1a0f16', 44, 7, 2, 8); shape(c, '#1d5a3a', [[38, 7], [53, 3], [53, 6], [39, 10]]);
    oval(c, '#0f2a1c', 9, 18, 2, 1.4);
    for (let i = 0; i < 7; i++) shape(c, '#fff3d6', [[5 + i * 5.5, 29], [9 + i * 5.5, 29], [7 + i * 5.5, 35]]);
    plate(c, STEEL, 24, 15, 9, 7); rivets(c, '#dfe6f2', [[26, 17], [30, 17]]); // a patch of scrap
});
const crocJaw = () => pixelArt(72, 22, c => {
    shape(c, '#184a30', [[4, 9], [40, 9], [70, 2], [71, 18], [40, 20], [10, 17]]);
    shape(c, '#8a2438', [[8, 8], [42, 8], [62, 4], [60, 10], [10, 12]]);
    shape(c, '#e0607a', [[18, 8], [42, 8], [56, 6], [50, 10], [20, 11]]);
    shape(c, '#b6d67a', [[6, 13], [40, 13], [68, 9], [69, 16], [40, 18], [11, 16]]);
    for (let i = 0; i < 6; i++) shape(c, '#fff3d6', [[6 + i * 6, 10], [10 + i * 6, 10], [8 + i * 6, 4]]);
});
const crocScale = () => pixelArt(34, 30, c => {
    oval(c, '#1d5a3a', 17, 15, 15, 13); oval(c, '#2f7a42', 16, 14, 13, 10.5); oval(c, '#b6d67a', 9, 16, 6, 9);
    for (const y of [11, 16, 21]) rect(c, '#8fae5a', 4, y, 9, 1);
    for (const [x, y] of [[18, 8], [23, 14], [17, 18], [24, 21]]) rect(c, '#1d5a3a', x, y, 4, 2);
    shape(c, '#c6e86a', [[28, 7], [34, 13], [28, 19]]);
});

const foremanBody = () => pixelArt(66, 54, c => {
    shape(c, RUST[0], [[6, 8], [60, 8], [64, 20], [54, 50], [12, 50], [2, 20]]);
    shape(c, RUST[1], [[8, 10], [58, 10], [61, 20], [53, 42], [13, 42], [4, 20]]);
    shape(c, RUST[2], [[8, 10], [58, 10], [59, 13], [7, 13]]);
    stripes(c, 12, 43, 42, 6, 5);
    rect(c, '#1a1017', 18, 18, 30, 20); // the hatch, where the core sits
    rivets(c, '#ffd9a8', [[10, 16], [55, 16], [15, 38], [50, 38], [10, 24], [55, 24]]);
    for (const x of [7, 54]) { plate(c, DARK, x, 26, 5, 9); }
});
const foremanDoor = () => pixelArt(17, 22, c => { plate(c, STEEL, 1, 1, 15, 20); stripes(c, 1, 15, 15, 4, 3); rivets(c, '#dfe6f2', [[3, 4], [12, 4]]); rect(c, STEEL[0], 7, 7, 2, 6); });
const foremanHead = () => pixelArt(40, 28, c => {
    plate(c, STEEL, 6, 8, 28, 18);
    shape(c, '#c98a1c', [[2, 11], [5, 4], [14, 1], [26, 1], [34, 4], [38, 11]]); shape(c, '#f2c04a', [[5, 9], [8, 4], [15, 2], [25, 2], [31, 5], [33, 9]]); rect(c, '#fff0b0', 13, 3, 8, 1); // a hard hat
    rect(c, '#10131d', 6, 12, 24, 7); rect(c, '#ff4a3a', 8, 14, 7, 3); rect(c, '#ff4a3a', 19, 14, 7, 3); rect(c, '#ffe2c8', 8, 14, 2, 1); rect(c, '#ffe2c8', 19, 14, 2, 1);
    for (let i = 0; i < 5; i++) rect(c, '#1b2232', 10 + i * 4, 21, 2, 4);
});
const foremanArm = () => pixelArt(28, 46, c => {
    oval(c, RUST[0], 15, 8, 9, 8); oval(c, RUST[2], 14, 5, 5, 2.4);
    plate(c, DARK, 11, 13, 8, 14); rect(c, STEEL[2], 12, 13, 2, 14);
    plate(c, STEEL, 4, 26, 21, 17); stripes(c, 4, 38, 20, 4, 4); rivets(c, '#dfe6f2', [[7, 30], [20, 30]]);
});
const foremanLeg = () => pixelArt(24, 28, c => { plate(c, DARK, 8, 0, 9, 18); rect(c, STEEL[2], 9, 0, 2, 18); shape(c, STEEL[0], [[2, 27], [5, 16], [20, 16], [23, 27]]); shape(c, STEEL[1], [[5, 24], [7, 17], [18, 17], [19, 24]]); });

const tyre = () => pixelArt(18, 18, c => { oval(c, '#15171f', 9, 9, 8); oval(c, '#3a4150', 9, 9, 5.5); oval(c, '#15171f', 9, 9, 3.5); rect(c, '#6b7892', 5, 3, 4, 1); });
const crate = () => pixelArt(30, 30, c => {
    rect(c, '#4e3524', 2, 2, 26, 26); rect(c, '#8a6242', 4, 4, 22, 22);
    for (const y of [9, 15, 21]) rect(c, '#5f422b', 4, y, 22, 1);
    shape(c, '#b48a5e', [[4, 23], [7, 26], [26, 7], [23, 4]]); shape(c, '#6f4c30', [[7, 26], [8, 26], [26, 8], [26, 7]]);
    for (const [x, y, w, h] of [[2, 2, 26, 3], [2, 25, 26, 3], [2, 2, 3, 26], [25, 2, 3, 26]]) { rect(c, '#a97c52', x, y, w, h); }
    rect(c, '#d0a473', 2, 2, 26, 1); rivets(c, '#dfe6f2', [[3, 3], [26, 3], [3, 26], [26, 26]]);
});

let baked = null;
const parts = () => baked ??= {
    rat: [rat(0), rat(1)], guardBody: guardBody(), guardFoot: guardFoot(), guardShield: guardShield(), turretBase: turretBase(), turretGun: turretGun(),
    jumper: [jumper(false), jumper(true)], sweeperBody: sweeperBody(), wheel: wheel(), brush: brush(), motherBody: motherBody(), claw: claw(),
    crocTop: crocTop(), crocJaw: crocJaw(), crocScale: crocScale(),
    foremanBody: foremanBody(), foremanDoor: foremanDoor(), foremanHead: foremanHead(), foremanArm: foremanArm(), foremanLeg: foremanLeg(), tyre: tyre(), crate: crate()
};

// Puts a part with its pivot (in its own pixels) at x, y.
function put(ctx, part, x, y, px = part.width / 2, py = part.height / 2, turn = 0, scale = 2) {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(part, -px * scale, -py * scale, part.width * scale, part.height * scale);
    ctx.restore();
}

export function dizzy(ctx, x, y, time, radius = 24, count = 3) {
    for (let i = 0; i < count; i++) {
        const a = time * 5 + i * TAU / count;
        rect(ctx, '#ffd45e', x + Math.cos(a) * radius - 3, y + Math.sin(a) * radius * 0.25, 6, 6);
    }
}

const shadow = (ctx, x, y, r) => oval(ctx, 'rgba(2, 3, 8, 0.5)', x, y + 2, r, 5);

// ── Enemies ─────────────────────────────────────────────────────

// Stands at x, y facing left; turned round when it looks right.
function standing(ctx, e, draw) {
    ctx.save();
    ctx.translate(e.x + e.width / 2, e.y + e.height);
    if (!e.left) ctx.scale(-1, 1);
    draw();
    ctx.restore();
    if (e.stunned > 0) dizzy(ctx, e.x + e.width / 2, e.y - 10, e.stunned);
}

export function drawRat(ctx, e, time) {
    const { rat } = parts(), alert = e.mood > 0 && e.mood < 1;
    shadow(ctx, e.x + e.width / 2, e.y + e.height, 26);
    standing(ctx, e, () => {
        if (e.stunned > 0) return put(ctx, rat[0], 0, 0, 22, 2, Math.PI + Math.sin(e.stunned * 20) * 0.06, 1.5);
        put(ctx, rat[Math.floor(time * (e.mood === 1 ? 18 : 7)) % 2], 0, alert ? -4 : 0, 22, 22, alert ? 0.14 : 0, 1.6);
        light(ctx, -20, -18, 16, 12, RED, e.mood > 0 ? 0.9 : 0.5);
    });
    if (alert) mark(ctx, e.x + e.width / 2, e.y - 26);
}

// "!" over something that is about to attack.
function mark(ctx, x, y, color = '#ffd45e') {
    rect(ctx, '#14141f', x - 5, y - 15, 10, 26);
    rect(ctx, color, x - 3, y - 13, 6, 13);
    rect(ctx, color, x - 3, y + 3, 6, 6);
}

export function drawGuard(ctx, e, time) {
    const p = parts(), off = e.stunned > 0, step = off || e.turning ? 0 : time * 5;
    shadow(ctx, e.x + e.width / 2, e.y + e.height, 30);
    standing(ctx, e, () => {
        for (const k of [0, 1]) put(ctx, p.guardFoot, -8 + k * 20 + Math.sin(step + k * Math.PI) * 7, 1 - Math.max(0, Math.cos(step + k * Math.PI)) * 5, 6, 11);
        const bob = off ? 6 : Math.abs(Math.sin(step)) * 2;
        put(ctx, p.guardBody, 4, -10 + bob, 17, 32, off ? 0.14 : 0);
        put(ctx, p.guardShield, off ? -34 : -28, off ? -4 : -6 + bob, 7, 36, off ? -1.2 : 0);
        if (!off) light(ctx, -30, -42, 30, 46, CYAN, 0.45 + Math.sin(time * 5) * 0.1);
        light(ctx, 0, -48, 24, 24, AMBER, off ? 0.1 : 0.5);
    });
    if (e.turning > 0.3) mark(ctx, e.x + e.width / 2, e.y - 26);
}

export function drawTurret(ctx, e, time) {
    const p = parts(), off = e.stunned > 0, x = e.x + e.width / 2, y = e.y + 14;
    put(ctx, p.turretBase, x, e.y + e.height, 15, 17);
    const { wait, follow, hold } = TURRET, aiming = !off && e.aim > wait, locked = e.aim > wait + follow;
    if (aiming) {
        const beam = ctx.createLinearGradient(x, y, x + Math.cos(e.angle) * 520, y + Math.sin(e.angle) * 520);
        beam.addColorStop(0, `rgba(255, 60, 70, ${locked ? 0.95 : 0.5})`);
        beam.addColorStop(1, 'rgba(255, 60, 70, 0)');
        ctx.strokeStyle = beam;
        ctx.lineWidth = locked ? 4 : 1.5;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(e.angle) * 520, y + Math.sin(e.angle) * 520); ctx.stroke();
    }
    ctx.save();
    ctx.translate(x, y);
    const a = off ? (e.left ? Math.PI - 0.6 : 0.6) : e.angle;
    if (Math.cos(a) < 0) { ctx.scale(-1, 1); ctx.rotate(Math.PI - a); } else ctx.rotate(a);
    put(ctx, p.turretGun, 0, 0, 13, 10, 0, 1.5);
    if (!off) light(ctx, 30, 0, 14 + (locked ? 16 : 0), 14 + (locked ? 16 : 0), RED, locked ? 1 : 0.5 + Math.sin(time * 6) * 0.15);
    ctx.restore();
    if (off) dizzy(ctx, x, e.y - 14, time);
}

export function drawJumper(ctx, e, time) {
    const { bubbles } = leap(e, time), x = e.x + e.width / 2;
    if (bubbles && !e.stunned) for (let i = 0; i < 6; i++) {
        const age = (time * 1.6 + i / 6) % 1;
        oval(ctx, '#b6ff8a', x + Math.sin(i * 2.4) * 20, e.home[1] - age * 20, 3 + (1 - age) * 5);
    }
    if (e.hidden) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(e.x - 60, e.home[1] - 700, 180, 708); ctx.clip(); // below that is goo
    light(ctx, x, e.y + 26, 50, 50, GREEN, 0.4);
    put(ctx, parts().jumper[e.falling ? 0 : 1], x, e.y + 26, 15, 18, e.stunned ? time * 8 : Math.sin(time * 9) * 0.08, 1.7);
    ctx.restore();
}

export const drawCrate = (ctx, x, y) => put(ctx, parts().crate, x + 25, y + 25, 15, 15, 0, 50 / 28);

export function drawGate(ctx, x, y, time, calm) {
    const flicker = calm ? 0.8 : 0.7 + Math.sin(time * 13 + y) * 0.15;
    rect(ctx, `rgba(255, 60, 110, ${0.3 * flicker})`, x + 10, y, 30, 50);
    for (const [dx, w, color] of [[10, 3, '#ff5a8c'], [37, 3, '#ff5a8c'], [23, 4, '#ffd0de']]) rect(ctx, color, x + dx, y, w, 50);
    for (let i = 0; i < 2; i++) rect(ctx, 'rgba(255, 190, 210, 0.7)', x + 12, y + ((time * 60 + i * 25) % 50), 26, 2);
    light(ctx, x + 25, y + 25, 60, 50, '255, 60, 110', 0.25);
}

// ── Shots ───────────────────────────────────────────────────────

export function drawShot(ctx, s, time) {
    if (s.kind === 'junk') return put(ctx, parts().tyre, s.x, s.y, 9, 9, time * 9, 1.9);
    if (s.kind === 'goo') {
        light(ctx, s.x, s.y, 34, 34, GREEN, 0.6);
        oval(ctx, '#1d5a3a', s.x, s.y, 13); oval(ctx, '#5fd04a', s.x, s.y, 11); oval(ctx, '#d6ff9a', s.x - 4, s.y - 4, 4, 3);
        return;
    }
    if (s.kind === 'wave') {
        const { x, y, width, height } = box(s), way = Math.sign(s.vx);
        light(ctx, s.x, y + 26, 46, 40, AMBER, 0.6);
        for (const [grow, color] of [[0, '#ff7a2b'], [6, '#ffc24a'], [12, '#fff3d0']]) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(s.x - way * (width / 2 + 14 - grow), y + height);
            ctx.quadraticCurveTo(s.x - way * 2, y + height - 6, s.x + way * 4, y + grow + Math.sin(time * 30) * 3);
            ctx.quadraticCurveTo(s.x + way * (22 - grow), y + 16, s.x + way * (16 - grow), y + height);
            ctx.fill();
        }
        return;
    }
    const color = s.mine ? CYAN : RED, a = Math.atan2(s.vy, s.vx);
    light(ctx, s.x, s.y, 36, 36, color, 0.9);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(a);
    oval(ctx, s.mine ? '#1fb9d0' : '#e5283a', -7, 0, 18, 6);
    oval(ctx, '#fff', 2, 0, 8, 4);
    ctx.restore();
}

// ── Bosses ──────────────────────────────────────────────────────

const BOSS = {
    sweeper(ctx, b, time, p) {
        const moving = b.state === 'charge', rev = b.state === 'aim' ? Math.sin(time * 70) * 2 : 0, open = b.state === 'open';
        const roll = b.x / 28 * (b.left ? 1 : -1), bounce = moving ? Math.abs(Math.sin(time * 22)) * 3 : open ? Math.sin(time * 9) * 2 : Math.sin(time * 12);
        put(ctx, p.sweeperBody, rev, -16 - bounce, 44, 46, open ? 0.05 : b.state === 'aim' ? 0.05 : 0);
        for (const x of [22, 62]) put(ctx, p.wheel, x, -26, 15, 15, -roll, 1.75);
        put(ctx, p.brush, -66 + rev, -24, 17, 17, moving || b.state === 'aim' ? -time * 20 : -time * 2, 1.5);
        light(ctx, -58 + rev, -72, 46, 34, RED, open ? 0.2 : 0.8);
        if (!open) light(ctx, -42, -102, 40 + Math.sin(time * 14) * 12, 24, AMBER, 0.8);
        if (b.state === 'aim' || moving) for (let i = 0; i < 4; i++) { // exhaust
            const age = (time * 2.2 + i / 4) % 1;
            light(ctx, 72 + age * 40, -104 - age * 30, 10 + age * 22, 10 + age * 22, '190, 190, 200', 0.5 * (1 - age));
        }
    },
    mother(ctx, b, time, p) {
        const open = b.state === 'open', off = open || b.state === 'fall' || b.state === 'dying', tilt = b.state === 'sweep' ? -0.14 : off ? 0.06 + Math.sin(time * 9) * 0.02 : Math.sin(time * 2) * 0.03;
        ctx.rotate(tilt);
        for (const x of [-36, 32]) put(ctx, p.claw, x, -24, 8, 1, Math.sin(time * 3 + x) * 0.16, 1.4);
        put(ctx, p.motherBody, 0, -46, 47, 23);
        for (const [i, x] of [-70, 70, -34, 34].entries()) { // rotors
            const spin = off ? Math.sin(time * 4 + i) : Math.sin(time * 60 + i * 1.7), w = 32 * Math.abs(spin) + 8;
            rect(ctx, 'rgba(200, 215, 240, 0.25)', x - 38, -84, 76, 3);
            rect(ctx, '#aebbd2', x - w, -85, w * 2, 4);
            rect(ctx, '#39435a', x - 4, -88, 8, 9);
        }
        light(ctx, 0, -34, 60, 46, RED, open ? 0.15 : 0.6);
        if (b.state === 'hover' && b.mark > 0.45) light(ctx, 0, -4, 70 * b.mark, 60 * b.mark, RED, b.mark); // the shot gathers
        if (!off) light(ctx, 0, 0, 90, 30, '170, 110, 255', 0.3);
    },
    croc(ctx, b, time, p) {
        const open = b.state === 'open', gape = b.state === 'lunge' ? 0.42 * Math.max(0, Math.sin(Math.min(1, b.t / 0.8) * Math.PI)) + 0.06 : open ? 0.1 + Math.sin(time * 5) * 0.06 : b.state === 'spit' ? 0.35 : 0.05;
        put(ctx, p.crocJaw, 54, -28, 66, 8, -gape);
        put(ctx, p.crocTop, 58, -32, 70, 28, gape * 0.8 + (open ? -0.08 : 0));
        if (!open) light(ctx, 8, -66, 30, 24, AMBER, 0.6);
        light(ctx, 20, -20, 90, 50, GREEN, 0.2);
    },
    foreman(ctx, b, time, p) {
        const open = b.state === 'open', crouch = b.state === 'crouch' ? Math.min(1, b.t * 3) * 14 : open ? 12 : 0, air = b.state === 'jump' ? 1 : 0;
        const breath = Math.sin(time * 2.4) * 2, swing = air ? -0.9 : b.state === 'volley' ? 0 : Math.sin(time * 2.4) * 0.06;
        for (const x of [-34, 34]) put(ctx, p.foremanLeg, x, air ? 6 : 1, 12, 27);
        put(ctx, p.foremanArm, 64, -112 + crouch + breath, 14, 6, swing - 0.1, 1.9);
        // The core shines when the doors are open.
        const wide = open ? Math.min(1, b.t * 5) : b.state === 'hit' ? Math.max(0, 1 - b.t * 3) : 0, y = -72 + crouch + breath;
        put(ctx, p.foremanBody, 0, y - 12, 33, 29);
        if (wide) {
            light(ctx, 0, y - 14, 60, 50, AMBER, 0.9 * wide);
            oval(ctx, '#ff8a2b', 0, y - 14, 15 + Math.sin(time * 12) * 2); oval(ctx, '#fff3d0', 0, y - 14, 8);
        }
        for (const side of [-1, 1]) put(ctx, p.foremanDoor, side * (15 + wide * 24), y - 14, 8.5, 11, 0, 1.9 - wide * 0.3);
        put(ctx, p.foremanHead, -4, y - 62 + (open ? 8 : 0), 20, 14, open ? 0.12 + Math.sin(time * 6) * 0.04 : 0);
        put(ctx, p.foremanArm, -62, -110 + crouch + breath, 14, 6, b.state === 'volley' ? 1.25 : swing * -1 + 0.1, 2);
        light(ctx, -10, y - 58, 50, 26, RED, open ? 0.15 : 0.7);
        if (b.state === 'volley') light(ctx, -130, -86 + crouch, 60 * b.mark + 10, 60 * b.mark + 10, RED, b.mark);
        for (let i = 0; open && i < 5; i++) { // steam
            const age = (time * 1.3 + i / 5) % 1;
            light(ctx, (i - 2) * 30, y - 50 - age * 70, 14 + age * 24, 14 + age * 24, '200, 210, 225', 0.5 * (1 - age));
        }
    }
};

export function drawBoss(ctx, run, time) {
    const b = run.boss, { arena } = run.level;
    if (!b || b.state === 'gone') return;
    const x = b.x + b.width / 2, floor = b.y + b.height;
    if (b.kind === 'croc') {
        if (b.state === 'lurk' || b.state === 'asleep' || b.state === 'wake') { // only bubbles and two eyes
            const at = b.pool ?? arena.pools[1], sure = Math.min(1, b.t / 1.1);
            for (let i = 0; i < 12; i++) { const age = (time * 1.5 + i / 12) % 1; oval(ctx, '#b6ff8a', at + Math.sin(i * 2.4) * 50, arena.floor + 54 - age * 34, 3 + (1 - age) * 8 * sure); }
            light(ctx, at, arena.floor + 40, 110, 70, GREEN, 0.4 + sure * 0.5);
            return;
        }
        ctx.save();
        ctx.beginPath(); ctx.rect(arena.left, arena.floor - 800, arena.right - arena.left, 800); ctx.rect(b.pool - 75, arena.floor, 150, 52); ctx.clip();
        // The neck comes up out of the pool and bends over to the head.
        const way = b.left ? 1 : -1, endX = x + way * 52, endY = b.y + 48, bottom = arena.floor + 110;
        for (let i = 0; i <= 11; i++) {
            const t = i / 11, u = 1 - t, at = (from, by, to) => u * u * from + 2 * u * t * by + t * t * to;
            const px = at(b.pool, b.pool + way * 40, endX), py = at(bottom, Math.min(endY, arena.floor - 20), endY);
            ctx.save();
            ctx.translate(px, py);
            ctx.scale(way, 1);
            put(ctx, parts().crocScale, 0, 0, 17, 15, 0, 1.9 - t * 0.35);
            ctx.restore();
        }
    } else shadow(ctx, x, arena.floor, b.width * 0.5 * Math.max(0.35, 1 - (arena.floor - floor) / 500));
    ctx.save();
    ctx.translate(x, floor);
    if (b.state === 'dying') ctx.translate(Math.sin(b.t * 60) * 4, 0);
    if (b.state === 'hit') ctx.translate(Math.sin(b.t * 50) * 5 * (1 - b.t), 0);
    if (!b.left) ctx.scale(-1, 1);
    BOSS[b.kind](ctx, b, time, parts());
    if (b.flash > 0) light(ctx, 0, -b.height / 2, b.width * 0.9, b.height * 1.1, '255, 255, 255', b.flash * 4);
    ctx.restore();
    if (b.kind === 'croc') ctx.restore();
    if (b.state === 'open') dizzy(ctx, x, b.y - 24, time, 46, 5);
    if (b.state === 'aim' || b.state === 'crouch' || b.state === 'aside') mark(ctx, x, b.y - 34, '#ff6a5c');
}
