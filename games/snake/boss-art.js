import { mix, light, dark, fade, linear, radial, disc, glow } from './paint.js';
import { SKINS, drawHead } from './snake-art.js';
import { chargeLane, raging, BOSS_NAMES } from './bosses.js';

const CELL = 20;
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };

function bossEye(g, x, y, r, iris, look, { lid = 0, slit = true } = {}) {
    disc(g, x, y, r * 1.2, '#00000066'); disc(g, x, y, r, radial(g, x, y, r, [0, light(iris, .7)], [.55, iris], [1, dark(iris, .6)]));
    disc(g, x + look.x * r * .32, y + look.y * r * .32, slit ? r * .3 : r * .48, '#08040f', r * .6);
    disc(g, x + look.x * r * .3 - r * .2, y + look.y * r * .3 - r * .28, r * .17, '#ffffff');
    if (lid) { g.fillStyle = lid; g.beginPath(); g.arc(x, y, r * 1.08, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill(); }
}

// Each boss is painted around its own centre, in board units.
function toad(g, { clock, look, hurt, rage, air, aiming }) {
    const breath = air ? 0 : Math.sin(clock * 2.6) * .9 + (aiming ? Math.sin(clock * 40) * .7 : 0), base = rage ? '#9a7a24' : '#3f9a3a';
    for (const side of [-1, 1]) {
        g.save(); g.scale(side, 1); g.fillStyle = linear(g, 10, 0, 30, 20, [0, dark(base, .15)], [1, dark(base, .5)]); g.strokeStyle = '#0a2a14'; g.lineWidth = 1.2;
        g.beginPath(); g.moveTo(10, 6); g.bezierCurveTo(34, air ? 20 : -2, 32, air ? 40 : 22, 17, air ? 36 : 25); g.bezierCurveTo(12, 24, 10, 18, 10, 6); g.fill(); g.stroke();
        for (const toe of [-5, 0, 5]) { g.beginPath(); g.ellipse(18 + toe, air ? 36 : 26, 2.1, 4, toe * .06, 0, 7); g.fill(); g.stroke(); }
        g.beginPath(); g.ellipse(22, air ? -14 : -8, 5, 8, .5, 0, 7); g.fill(); g.stroke(); g.restore();
    }
    const body = () => { g.beginPath(); g.ellipse(0, 2, 24 + breath, 23 + breath * .6, 0, 0, 7); };
    body(); g.fillStyle = radial(g, -6, -8, 36, [0, light(base, .4)], [.5, base], [1, dark(base, .62)]); g.fill(); g.strokeStyle = '#0a2a14'; g.lineWidth = 1.6; g.stroke();
    g.save(); body(); g.clip();
    for (const [x, y, r] of [[-14, 8, 4.4], [12, 12, 5], [-4, 17, 3.6], [17, 0, 3.2], [-18, -4, 3], [3, 5, 3], [-8, -2, 2.4], [8, -1, 2]]) { disc(g, x, y, r, dark(base, .35)); disc(g, x - .6, y - .8, r * .74, light(base, .25)); disc(g, x - 1, y - 1.2, r * .28, '#eaffb0'); }
    for (const [x, y, r] of [[-12, 20, 7], [9, 22, 8], [20, 14, 5]]) disc(g, x, y, r, '#1d6e38aa', r * .6);
    g.restore();
    g.strokeStyle = '#0a2a14'; g.lineWidth = 1.8; g.lineCap = 'round'; g.beginPath(); g.moveTo(-15, -9); g.quadraticCurveTo(0, rage ? -1 : -4, 15, -9); g.stroke();
    for (const side of [-1, 1]) { disc(g, side * 11, -17, 8.2, dark(base, .3)); disc(g, side * 11, -17.6, 7.6, base); bossEye(g, side * 11, -18, 5.8, '#ffc83a', look, { lid: dark(base, .2), slit: false }); disc(g, side * 2.6, -11.6, .9, '#0a2a14'); }
    // A crown of gold and flowers.
    g.fillStyle = linear(g, 0, -40, 0, -26, [0, '#fff2a0'], [1, '#e08a10']); g.strokeStyle = '#7a4200'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(-8, -25); g.lineTo(-10, -35); g.lineTo(-4.6, -30.6); g.lineTo(0, -38); g.lineTo(4.6, -30.6); g.lineTo(10, -35); g.lineTo(8, -25); g.quadraticCurveTo(0, -22.6, -8, -25); g.fill(); g.stroke();
    for (const [x, y, c] of [[-10, -35.4, '#ff4fb4'], [0, -38.4, '#4fe9ff'], [10, -35.4, '#ff4fb4'], [0, -27, '#ff3b53']]) disc(g, x, y, 1.9, c);
}

function octopus(g, { clock, look, rage, squirt }) {
    const base = rage ? '#d12c6a' : '#8d3fd1', puff = 1 + squirt * .12;
    const arm = i => {
        const a = i / 8 * Math.PI * 2 + .2 + Math.sin(clock * .9 + i) * .08, points = [];
        for (let k = 0; k <= 22; k++) { const t = k / 22, r = 14 + t * 42, bend = a + Math.sin(clock * 2 + i * 1.7 - t * 4) * .26 * t + (i % 2 ? .5 : -.5) * t * t; points.push([Math.cos(bend) * r, Math.sin(bend) * r, 9.6 * (1 - t) + 1.8]); }
        return points;
    };
    for (let i = 0; i < 8; i++) {
        const points = arm(i);
        for (const [x, y, r] of points) disc(g, x, y + 2, r + 1.2, '#0000002a');
        for (const [x, y, r] of points) disc(g, x, y, r + .9, dark(base, .66));
        points.forEach(([x, y, r], k) => disc(g, x, y, r, mix(base, dark(base, .35), k / 22)));
        points.forEach(([x, y, r], k) => { if (k % 3 === 0 && k > 3) { disc(g, x, y, r * .55, '#ffc4e8'); disc(g, x, y, r * .26, dark(base, .3)); } else disc(g, x - r * .3, y - r * .35, r * .3, '#ffffff44'); });
    }
    g.save(); g.scale(puff, 2 - puff);
    const dome = () => { g.beginPath(); g.moveTo(-20, 12); g.bezierCurveTo(-32, -14, -18, -35, 0, -35); g.bezierCurveTo(18, -35, 32, -14, 20, 12); g.bezierCurveTo(14, 23, -14, 23, -20, 12); g.closePath(); };
    dome(); g.fillStyle = radial(g, -8, -18, 46, [0, light(base, .5)], [.45, base], [1, dark(base, .65)]); g.fill(); g.strokeStyle = dark(base, .7); g.lineWidth = 1.6; g.stroke();
    g.save(); dome(); g.clip(); for (const [x, y, r] of [[-12, -24, 4], [4, -28, 2.6], [14, -18, 3.6], [-20, -10, 2.6], [8, -12, 1.8], [-3, -17, 2.2]]) { disc(g, x, y, r, light(base, .3) + '99', r * .75); } disc(g, -9, -26, 7, '#ffffff38', 3.4, -.5); g.restore();
    for (const side of [-1, 1]) {
        bossEye(g, side * 10.5, 1, 8, '#ffe14d', look, { lid: dark(base, .25) });
        g.strokeStyle = '#1c0526'; g.lineWidth = 1.5; g.lineCap = 'round'; for (const k of [0, 1, 2]) { g.beginPath(); g.moveTo(side * (13 + k * 2.4), -7 + k * 1.8); g.lineTo(side * (16 + k * 3.4), -11.6 + k * 2.4); g.stroke(); }
    }
    disc(g, 0, 15, 3.4 + squirt * 2, '#1c0526', 2.6 + squirt * 2.6);
    // A pearl necklace, because she is a lady.
    for (let i = -4; i <= 4; i++) disc(g, i * 4.4, 19.6 - Math.abs(i) * .9, 1.9, radial(g, i * 4.4 - .6, 19 - Math.abs(i) * .9, 2.2, [0, '#ffffff'], [1, '#c9b8e8']));
    g.restore();
}

// Faces right; turned towards the board when drawn.
function drake(g, { clock, look, rage, heat }) {
    const base = rage ? '#e0301c' : '#a32626', jaw = .1 + heat * .42, glowing = '#ffb02e';
    glow(g, 0, 0, 52, '#ff5a1f', .35 + heat * .3);
    for (const side of [-1, 1]) {
        g.save(); g.scale(1, side);
        // Swept wings and horns.
        g.fillStyle = linear(g, -26, 10, 0, 34, [0, '#2a0a12'], [1, dark(base, .25)]); g.strokeStyle = fade(glowing, .7); g.lineWidth = 1;
        g.beginPath(); g.moveTo(-4, 12); g.lineTo(-14, 30); g.quadraticCurveTo(-16, 23, -21, 25); g.quadraticCurveTo(-21, 18, -28, 17); g.quadraticCurveTo(-24, 11, -28, 6); g.lineTo(-12, 6); g.closePath(); g.fill(); g.stroke();
        for (const [x, y, tx, ty, w] of [[-2, 11, -26, 26, 4], [5, 12, -8, 27, 2.6]]) { g.fillStyle = linear(g, x, y, tx, ty, [0, '#5a4034'], [1, '#ffeec2']); g.beginPath(); g.moveTo(x + w, y); g.quadraticCurveTo(x - 4, y + 12, tx, ty); g.quadraticCurveTo(x - 14, y + 6, x - w, y - 2); g.fill(); }
        g.restore();
    }
    g.fillStyle = radial(g, 8, 0, 24, [0, '#fff6b0'], [.4, '#ff9a1f'], [1, '#7a0a10']); g.beginPath(); g.moveTo(-6, 0); g.arc(-6, 0, 33, -jaw * .9, jaw * .9); g.closePath(); g.fill();
    for (const side of [-1, 1]) {
        g.save(); g.translate(-8, 0); g.rotate(side * jaw); g.translate(8, 0); g.scale(1, side);
        g.fillStyle = '#fff6dc'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(25 - i * 4.6, 1.5); g.lineTo(23 - i * 4.6, -4.4 + i * .4); g.lineTo(21 - i * 4.6, 1.5); g.fill(); }
        const half = () => { g.beginPath(); g.moveTo(-24, 0); g.lineTo(-22, 10); g.bezierCurveTo(-14, 19, 2, 18, 9, 12); g.bezierCurveTo(16, 11, 26, 11, 29, 5.4); g.quadraticCurveTo(30, 1, 28, 0); g.closePath(); };
        half(); g.fillStyle = radial(g, -4, 4, 36, [0, light(base, .32)], [.5, base], [1, '#2c0610']); g.fill(); g.strokeStyle = '#22040a'; g.lineWidth = 1.4; g.stroke();
        g.save(); half(); g.clip();
        g.strokeStyle = dark(base, .5); g.lineWidth = .9; for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-22 + i * 5.6 + (row % 2) * 2.8, 2 + row * 4, 3, -1.3, 1.3); g.stroke(); }
        g.strokeStyle = fade(glowing, .65 + .3 * Math.sin(clock * 5)); g.lineWidth = 1.5; g.beginPath(); g.moveTo(-22, 5); g.lineTo(-15, 8); g.lineTo(-11, 5); g.lineTo(-3, 9); g.moveTo(13, 7); g.lineTo(18, 5); g.lineTo(23, 7); g.stroke();
        g.restore();
        bossEye(g, 3, 9.4, 5, '#ffe14d', { x: look.x, y: look.y * side });
        g.fillStyle = '#2c0610'; g.beginPath(); g.moveTo(-4, 5); g.quadraticCurveTo(4, 2, 11, 7.6); g.lineTo(9, 4); g.quadraticCurveTo(2, 0, -6, 2); g.fill();
        disc(g, 25, 4.6, 1.6, '#22040a', 1); g.restore();
    }
    g.fillStyle = '#ffeec2'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-22 + i * 6, -2.4); g.lineTo(-27 + i * 6, 0); g.lineTo(-22 + i * 6, 2.4); g.fill(); }
}

// Seen from above, charging to the right.
function mammoth(g, { clock, look, rage, stamping, charging }) {
    const base = rage ? '#7a5f9a' : '#7d6a5c', fur = light(base, .28), step = charging ? Math.sin(clock * 30) * 4 : stamping ? Math.abs(Math.sin(clock * 16)) * 4 : 0;
    for (const [x, y, s] of [[-24, 1, 1], [-24, -1, -1], [10, 1, -1], [10, -1, 1]]) { disc(g, x + step * s, y * 23, 7.6, dark(base, .6), 6); disc(g, x + 4 + step * s, y * 23, 3, '#d8c7b0', 4); }
    const body = () => { g.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * Math.PI * 2, jag = 1 + (i % 2 ? .055 : 0); g.lineTo(-9 + Math.cos(a) * 29 * jag, Math.sin(a) * 24 * jag); } g.closePath(); };
    body(); g.fillStyle = radial(g, -12, -6, 38, [0, fur], [.5, base], [1, dark(base, .6)]); g.fill(); g.strokeStyle = dark(base, .7); g.lineWidth = 1.2; g.stroke();
    g.lineCap = 'round'; g.lineWidth = 1.5;
    for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 3.4 * Math.sqrt(i), x = -9 + Math.cos(a) * r * 1.05, y = Math.sin(a) * r * .9; g.strokeStyle = i % 3 ? fade(dark(base, .4), .8) : fade(light(base, .5), .8); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 4, y + 1, x - 7, y + Math.sin(a) * 3); g.stroke(); }
    // Frost on its back.
    for (const [x, y, r] of [[-26, -6, 6], [-14, 8, 7], [-4, -10, 5], [-20, 12, 4]]) { disc(g, x, y, r, '#eafcffcc', r * .6); disc(g, x - 1, y - 1, r * .5, '#ffffff', r * .3); }
    for (const side of [-1, 1]) {
        g.save(); g.scale(1, side);
        g.fillStyle = linear(g, 8, 10, 8, 27, [0, base], [1, dark(base, .45)]); g.strokeStyle = dark(base, .7); g.lineWidth = 1.2; g.beginPath(); g.moveTo(13, 9); g.bezierCurveTo(16, 24, 4, 31, -2, 24); g.quadraticCurveTo(-1, 14, 7, 9); g.fill(); g.stroke();
        g.strokeStyle = '#8a7a66'; g.lineWidth = 6.6; g.beginPath(); g.moveTo(24, 8); g.bezierCurveTo(34, 20, 43, 17, 41, 5); g.stroke(); g.strokeStyle = '#fff8e6'; g.lineWidth = 4.6; g.stroke(); g.restore();
    }
    disc(g, 18, 0, 16.5, dark(base, .7), 15.6); disc(g, 18, 0, 15.4, radial(g, 14, -4, 22, [0, fur], [.6, base], [1, dark(base, .5)]), 14.5);
    g.strokeStyle = dark(base, .6); g.lineWidth = 9; const sway = Math.sin(clock * 2.4) * 3; g.beginPath(); g.moveTo(28, 0); g.quadraticCurveTo(36, sway * .4, 38, sway); g.stroke(); g.strokeStyle = light(base, .12); g.lineWidth = 7; g.stroke();
    g.strokeStyle = dark(base, .35); g.lineWidth = 1; for (const x of [30, 33, 36]) { g.beginPath(); g.moveTo(x, -3 + sway * .5); g.lineTo(x, 3 + sway * .5); g.stroke(); }
    for (const side of [-1, 1]) bossEye(g, 22, side * 8, 3.8, rage ? '#ff5a5a' : '#7de6ff', look, { slit: false });
    g.fillStyle = dark(base, .5); for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(6, i * 3.4 - 2); g.lineTo(17, i * 2.6); g.lineTo(6, i * 3.4 + 2); g.fill(); }
}
const PAINT = { toad, octopus, drake, mammoth };

// The Void Serpent is a snake with a crest of golden horns.
export function drawCrest(g, { x: cx, y: cy }, angle) {
    g.save(); g.translate(cx, cy); g.rotate(angle); g.fillStyle = '#ffcf4a'; g.strokeStyle = '#6a3a00'; g.lineWidth = .8;
    for (const side of [-1, 1]) for (const [x, y, size] of [[-6, 9, 14], [-11, 5, 11]]) { g.beginPath(); g.moveTo(x + 3, side * y); g.quadraticCurveTo(x - size * .5, side * (y + size * .5), x - size, side * (y + size * .3)); g.quadraticCurveTo(x - size * .4, side * (y + 1), x - 2, side * (y - 4)); g.closePath(); g.fill(); g.stroke(); }
    g.restore();
}
// A boss's face for the level screen, in a box of the given size.
export function paintPortrait(g, kind, width, height) {
    const look = { x: 0, y: .6 }, k = height / ({ toad: 74, octopus: 100, drake: 66, mammoth: 60, serpent: 44 })[kind];
    glow(g, width / 2, height / 2, width * .6, '#ff4f8f', .5);
    g.save(); g.translate(width / 2, height * (kind === 'toad' ? .58 : .5)); g.scale(k, k);
    if (kind === 'serpent') { const head = { x: 0, y: -2 }; drawHead(g, SKINS.serpent, { ...head, angle: Math.PI / 2, size: 1.42, look }); drawCrest(g, head, Math.PI / 2); } else PAINT[kind](g, { clock: 0, look, heat: .3, squirt: 0 });
    g.restore();
}

// Remembers where a boss was drawn, so it glides, flinches and falls apart smoothly.
export function createBossArt() {
    let seen = null, hurt = 0, shots = [], fall = null;
    const centre = box => ({ x: (box.x + box.w / 2) * CELL, y: (box.y + box.h / 2) * CELL });

    function warn(g, game, clock, reduced, time) {
        const blink = reduced ? .5 : .5 + .5 * Math.sin(clock * 16);
        const pools = [];
        for (const hazard of game.hazards) {
            const x = hazard.x * CELL, y = hazard.y * CELL, cx = x + 10, cy = y + 10, age = time - hazard.from, left = hazard.until - time, wobble = reduced ? 0 : Math.sin(clock * 3 + hazard.x * 2 + hazard.y);
            if (age < 0) {
                const color = { ink: '#c77dff', fire: '#ff8a2e', hole: '#ff6fe0' }[hazard.kind], near = Math.max(0, 1 + age / 1400);
                g.fillStyle = fade(color, .12 + near * .2 + blink * .14); g.fillRect(x + 1, y + 1, 18, 18);
                g.strokeStyle = fade(color, .5 + blink * .5); g.lineWidth = 1.4; g.strokeRect(x + 3, y + 3, 14, 14);
                continue;
            }
            const grow = ease(age / 180) * ease(left / 260);
            if (hazard.kind !== 'hole') pools.push({ kind: hazard.kind, cx, cy, grow, wobble, odd: (hazard.x + hazard.y) % 2, flick: reduced ? 0 : Math.sin(clock * 22 + hazard.x * 1.3 + hazard.y * 2.1) });
            else {
                // Four cells together make one vortex; a lone cell makes a small one.
                const there = (dx, dy) => game.hazards.some(other => other.kind === 'hole' && other.from === hazard.from && other.x === hazard.x + dx && other.y === hazard.y + dy);
                const block = (dx, dy) => there(dx, 0) && there(0, dy) && there(dx, dy), corner = block(1, 1);
                if (!corner && (block(-1, 1) || block(1, -1) || block(-1, -1))) continue;
                const size = corner ? 2 : 1, mx = cx + (corner ? 10 : 0), my = cy + (corner ? 10 : 0), turn = reduced ? 0 : clock * 3;
                if (!reduced) glow(g, mx, my, 21 * size, '#ff6fe0', .6 * grow);
                disc(g, mx, my, 12.6 * size * grow, radial(g, mx, my, 12.6 * size, [0, '#05010c'], [.45, '#0b0220'], [.8, '#5b1a9a'], [1, '#ff8ff0']));
                g.lineCap = 'round'; for (let arm = 0; arm < 5; arm++) { g.strokeStyle = arm % 2 ? '#ffd0fa' : '#b06cff'; g.lineWidth = .8 * size; g.beginPath(); for (let i = 0; i < 12; i++) { const a = turn + arm * 1.257 + i * .2, r = (11.6 - i * .62) * size * grow; g.lineTo(mx + Math.cos(a) * r, my + Math.sin(a) * r); } g.stroke(); }
                disc(g, mx, my, 5 * size * grow, '#020006');
            }
        }
        // Fire and ink run together, so each colour is laid down for every cell before the next one.
        for (const [color, size, lift] of [['#8f1206', 14.5, 0], ['#ff4a12', 12.2, .5], ['#ffa01f', 8.6, 1.4], ['#fff0a0', 4.6, 2.4]]) for (const { kind, cx, cy, grow, flick } of pools) if (kind === 'fire') {
            const r = size * grow * (.84 + (Math.round(cx * 7 + cy * 13) % 5) * .09), sway = flick * 3.2;
            g.fillStyle = color; g.beginPath(); g.moveTo(cx - r, cy + 2); g.bezierCurveTo(cx - r, cy + r * 1.1, cx + r, cy + r * 1.1, cx + r, cy + 2); g.quadraticCurveTo(cx + r * .8, cy - r * .6, cx + sway, cy - r * 1.25 - lift); g.quadraticCurveTo(cx - r * .8, cy - r * .5, cx - r, cy + 2); g.fill();
        }
        for (const [color, size] of [['#a45cff', 15.6], ['#12042a', 14.2], ['#2b0d5c', 9.5]]) for (const { kind, cx, cy, grow, wobble } of pools) if (kind === 'ink') disc(g, cx, cy, size * grow + wobble * .8, color);
        for (const { kind, cx, cy, grow, wobble, odd } of pools) if (kind === 'ink') { if (odd) disc(g, cx - 3 + wobble, cy - 3, 3.4 * grow, '#9a6be8', 1.5 * grow, -.5); else disc(g, cx + 3, cy + 2 + wobble, 1.9 * grow, '#5b2fa8'); }
        const lane = game.boss && chargeLane(game.boss);
        if (lane) {
            g.fillStyle = fade('#9fe8ff', .1 + blink * .12); g.fillRect(lane.x * CELL, lane.y * CELL, lane.w * CELL, lane.h * CELL);
            const flat = game.boss.axis === 'x', way = game.boss.way, length = (flat ? lane.w : lane.h) * CELL, { x, y } = centre(lane);
            g.strokeStyle = fade('#eafcff', .45 + blink * .5); g.lineWidth = 4; g.lineCap = g.lineJoin = 'round';
            for (let i = 0; i < 7; i++) { const along = way * (((i + (reduced ? .5 : clock * 1.6 % 1)) / 7 - .5) * length); g.beginPath(); for (const [back, out] of [[-8, -14], [4, 0], [-8, 14]]) g.lineTo(...(flat ? [x + along + way * back, y + out] : [x + out, y + along + way * back])); g.stroke(); }
        }
        const { target } = game.boss || {};
        if (target) { const { x, y } = centre(target), r = 30 + (reduced ? 0 : Math.sin(clock * 12) * 2); disc(g, x, y, r, fade('#ff4f5e', .16 + blink * .14)); g.strokeStyle = fade('#ff8f9f', .5 + blink * .5); g.lineWidth = 2.4; g.setLineDash([9, 6]); g.beginPath(); g.arc(x, y, r, clock, clock + Math.PI * 2); g.stroke(); g.setLineDash([]); }
    }

    function creature(g, game, { clock, seconds, reduced, time }) {
        const { boss } = game;
        hurt = Math.max(0, hurt - seconds * 2.6);
        if (!boss?.w) { if (!boss) seen = null; return; }
        const goal = centre(boss);
        if (!seen || seen.kind !== boss.kind || Math.hypot(seen.x - goal.x, seen.y - goal.y) > 400) seen = { kind: boss.kind, ...goal, way: boss.way, angle: 0 };
        let lift = 0;
        if (boss.air && boss.target) {
            const to = centre(boss.target), t = ease(1 - boss.wait / 500); lift = Math.sin(Math.min(1, t) * Math.PI) * 30 + (t >= 1 ? 8 : 0);
            seen.x = goal.x + (to.x - goal.x) * t; seen.y = goal.y + (to.y - goal.y) * t;
        } else { const pull = Math.min(1, seconds * (boss.phase === 'charge' ? 26 : 13)); seen.x += (goal.x - seen.x) * pull; seen.y += (goal.y - seen.y) * pull; }
        const head = game.players[0].segments[0], aim = Math.atan2((head.y + .5) * CELL - seen.y, (head.x + .5) * CELL - seen.x);
        const facing = boss.kind === 'mammoth' ? (boss.axis === 'x' ? 0 : Math.PI / 2) + (boss.way < 0 ? Math.PI : 0) : boss.kind === 'drake' ? (boss.axis === 'y' ? Math.PI : -Math.PI / 2) : 0;
        seen.angle += Math.atan2(Math.sin(facing - seen.angle), Math.cos(facing - seen.angle)) * Math.min(1, seconds * 9 || 1);
        const until = boss.breathedAt - time, heat = boss.phase === 'breathe' ? (until > 0 ? .35 * (1 - until / 1400) : time < boss.breathedAt + 900 ? 1 : .2) : 0;
        g.save();
        disc(g, seen.x, seen.y + 8, boss.w * 9.4 * (1 - lift / 90), '#00000066', boss.h * 7.4 * (1 - lift / 90));
        g.translate(seen.x + (hurt && !reduced ? Math.sin(clock * 70) * hurt * 4 : 0), seen.y - lift);
        const size = 1 + lift / 110; g.scale(size, size); g.rotate(seen.angle);
        PAINT[boss.kind](g, { clock: reduced ? 0 : clock, look: { x: Math.cos(aim - seen.angle), y: Math.sin(aim - seen.angle) }, rage: raging(game), air: boss.air, aiming: boss.phase === 'aim', stamping: boss.phase === 'aim', charging: boss.phase === 'charge', squirt: boss.squirted ? ease(1 - (time - boss.squirted) / 500) : 0, heat });
        g.restore();
        if (hurt > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, seen.x, seen.y, boss.w * 15, '#bff6ff', hurt); g.restore(); }
    }

    function health(g, game) {
        if (!game.boss) return;
        const width = game.width * CELL, span = Math.min(260, width * .6), x = (width - span) / 2, left = 1 - game.apples / game.level.apples, busy = [...game.foods, game.players[0].segments[0]].some(cell => cell.y < 2 && Math.abs(cell.x * CELL + 10 - width / 2) < span / 2 + 30), name = BOSS_NAMES[game.boss.kind];
        // Steps aside when something worth seeing is behind it.
        g.save(); g.globalAlpha = busy ? .3 : 1;
        g.fillStyle = '#05081acc'; g.beginPath(); g.roundRect(x - 5, 4, span + 10, 20, 8); g.fill();
        g.fillStyle = '#3a1030'; g.beginPath(); g.roundRect(x, 15, span, 5, 2.5); g.fill();
        if (left > 0) { g.fillStyle = linear(g, x, 0, x + span, 0, [0, '#ff3b64'], [1, '#ffb03a']); g.beginPath(); g.roundRect(x, 15, span * left, 5, 2.5); g.fill(); }
        g.font = '700 9px system-ui, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffe9f0'; g.fillText(name.toUpperCase(), width / 2, 12.4); g.restore();
    }

    // Sparks fly from a sting berry to the boss.
    function bolts(g, game, clock, seconds) {
        const serpent = game.rivals?.find(rival => rival.boss && !rival.dead)?.segments[0], to = serpent ? { x: serpent.x * CELL + 10, y: serpent.y * CELL + 10 } : seen;
        for (const shot of shots) {
            shot.t += seconds / .38;
            if (!to) { shot.t = 1; continue; }
            const t = Math.min(1, shot.t), x = shot.x + (to.x - shot.x) * t * t, y = shot.y + (to.y - shot.y) * t * t - Math.sin(t * Math.PI) * 26;
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 22, '#5fe9ff', .9); g.restore(); disc(g, x, y, 4.4, '#eaffff');
            g.strokeStyle = '#8ff4ff'; g.lineWidth = 1.6; g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(x + Math.cos(i * 2.3 + clock * 30) * (4 + i * 1.5), y + Math.sin(i * 2.3 + clock * 30) * (4 + i * 1.5)); g.stroke();
            if (shot.t >= 1) hurt = 1;
        }
        shots = shots.filter(shot => shot.t < 1);
        if (fall) {
            fall.t += seconds / .9;
            g.save(); g.globalCompositeOperation = 'lighter'; glow(g, fall.x, fall.y, 40 + fall.t * 110, '#ffe98a', Math.max(0, 1 - fall.t)); g.restore();
            g.strokeStyle = fade('#ffffff', 1 - fall.t); g.lineWidth = 6 * (1 - fall.t); g.beginPath(); g.arc(fall.x, fall.y, 14 + fall.t * 130, 0, Math.PI * 2); g.stroke();
            if (fall.t >= 1) fall = null;
        }
    }
    return {
        warn, creature, health, bolts,
        shoot: ({ x, y }) => shots.push({ x: x * CELL + 10, y: y * CELL + 10, t: 0 }),
        defeat: event => { const at = event.w ? centre(event) : event.cells?.length ? { x: event.cells[0].x * CELL + 10, y: event.cells[0].y * CELL + 10 } : null; if (at) fall = { ...at, t: 0 }; return at; },
        reset: () => { shots = []; fall = null; hurt = 0; },
        forget: () => { seen = null; },
    };
}
