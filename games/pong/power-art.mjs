import { light, dark, fade, gradient, radial, surface, glow } from './paint.mjs?v=stage-4';
import { POWERS, ENERGY_FULL } from './powers.mjs?v=stage-4';
import { COURT } from './court.mjs?v=stage-4';

const TAU = Math.PI * 2;
// Signs for the powers, drawn in a 24 x 24 square around the middle.
const SIGNS = {
    grow(g) { g.fillRect(-2.5, -6, 5, 12); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-5, s * 7.5); g.lineTo(0, s * 12); g.lineTo(5, s * 7.5); } g.fill(); },
    shrink(g) { g.fillRect(-2.5, -3, 5, 6); g.beginPath(); for (const s of [-1, 1]) { g.moveTo(-5, s * 11); g.lineTo(0, s * 5.5); g.lineTo(5, s * 11); } g.fill(); },
    freeze(g) { g.lineWidth = 2.2; g.lineCap = 'round'; for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -10.5); g.moveTo(-3, -9); g.lineTo(0, -6); g.lineTo(3, -9); g.stroke(); g.restore(); } },
    shield(g) { g.beginPath(); g.moveTo(0, -10.5); g.quadraticCurveTo(5, -7, 9, -7); g.quadraticCurveTo(9.5, 5, 0, 11); g.quadraticCurveTo(-9.5, 5, -9, -7); g.quadraticCurveTo(-5, -7, 0, -10.5); g.fill(); },
    multi(g) { for (const [x, y] of [[0, -5.5], [-6, 4.5], [6, 4.5]]) { g.beginPath(); g.arc(x, y, 4.3, 0, TAU); g.fill(); } },
    charge(g) { g.beginPath(); for (const [x, y] of [[3, -11], [-7, 2], [-1, 2], [-3, 11], [7, -2], [1, -2]]) g.lineTo(x, y); g.closePath(); g.fill(); },
};
const kept = new Map();
export function badge(kind) {
    if (!kept.has(kind)) {
        const color = POWERS[kind].color, canvas = surface(176, 176), g = canvas.getContext('2d'); g.scale(4, 4); g.translate(22, 22);
        g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(Math.cos(i * TAU / 6) * 20, Math.sin(i * TAU / 6) * 20); g.closePath();
        g.fillStyle = radial(g, -5, -7, 32, [0, light(color, .25)], [.4, dark(color, .25)], [1, dark(color, .78)]); g.fill(); g.strokeStyle = light(color, .55); g.lineWidth = 2; g.stroke();
        g.fillStyle = '#ffffff2e'; g.beginPath(); g.ellipse(-3, -11, 11, 4.5, -.2, 0, TAU); g.fill();
        g.fillStyle = g.strokeStyle = '#ffffff'; g.shadowColor = '#000000aa'; g.shadowBlur = 5; SIGNS[kind](g); kept.set(kind, canvas);
    }
    return kept.get(kind);
}

// `up` is the turn that keeps signs upright for the reader on a turned court.
export function drawPowers(g, match, colors, up, t) {
    const { powers } = match;
    for (const orb of powers.orbs) {
        const color = POWERS[orb.kind].color, fading = orb.life < 2 ? .45 + .55 * Math.abs(Math.sin(orb.life * 7)) : 1, grown = Math.min(1, (9 - orb.life) * 4), size = orb.r * 2.5 * grown * (1 + Math.sin(t * 4) * .05);
        g.save(); g.globalAlpha = fading; g.translate(orb.x, orb.y); g.globalCompositeOperation = 'lighter'; glow(g, 0, 0, 46, color, .9);
        g.strokeStyle = fade(light(color, .4), .8); g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 25, t * 2 + i * TAU / 3, t * 2 + i * TAU / 3 + 1.1); g.stroke(); }
        g.globalCompositeOperation = 'source-over'; g.rotate(up); g.drawImage(badge(orb.kind), -size / 2, -size / 2, size, size); g.restore();
    }
    for (const side of [0, 1]) {
        const paddle = match.paddles[side], x = paddle.x + COURT.paddleWidth / 2, y = paddle.y + paddle.height / 2, out = side ? 1 : -1;
        if (powers.shields[side]) {
            const edge = side ? COURT.width - 5 : 5; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = gradient(g, edge, 0, edge - out * 26, 0, [0, '#ffd84fbb'], [1, '#ffd84f00']); g.fillRect(Math.min(edge, edge - out * 26), 0, 26, match.height);
            g.strokeStyle = '#fff3c0'; g.lineWidth = 2.5; g.beginPath(); for (let k = 0; k <= match.height; k += 12) g.lineTo(edge - out * (4 + Math.sin(k * .09 + t * 6) * 2.5), k); g.stroke(); g.restore();
        }
        g.save(); g.globalCompositeOperation = 'lighter';
        if (powers.armed[side]) { for (let k = 0; k < 7; k++) { const q = (t * 2 + k * .37) % 1; glow(g, x - out * 7 + Math.sin(k * 9 + t * 8) * 3, paddle.y + paddle.height * ((k + .5) / 7) - q * 5, 20 * (1.1 - q * .5), k % 2 ? '#ffcf3d' : '#ff4a1c', .9); } }
        if (powers.has(side, 'grow')) glow(g, x, y, paddle.height * .6, POWERS.grow.color, .35 + .15 * Math.sin(t * 6));
        g.globalCompositeOperation = 'source-over';
        if (powers.has(side, 'freeze')) { g.fillStyle = '#c8f4ffaa'; g.strokeStyle = '#f4feff'; g.lineWidth = 1.3; g.beginPath(); for (let k = 0; k <= 12; k++) g.lineTo(x - 13 - k % 2 * 4, paddle.y - 5 + k * (paddle.height + 10) / 12); for (let k = 12; k >= 0; k--) g.lineTo(x + 12 + k % 2 * 4, paddle.y - 5 + k * (paddle.height + 10) / 12); g.closePath(); g.fill(); g.stroke(); }
        g.restore();
        // Energy lamps along the back of the bat.
        if (match.powersOn) for (let k = 0; k < ENERGY_FULL; k++) { const on = powers.armed[side] || k < powers.energy[side], full = powers.armed[side] || powers.energy[side] === ENERGY_FULL; g.fillStyle = on ? full ? '#fff0b0' : light(colors[side], .3) : '#ffffff26'; g.beginPath(); g.arc(x + out * 20, y + (k - (ENERGY_FULL - 1) / 2) * 8, full ? 2.8 : 2.2, 0, TAU); g.fill(); }
    }
}

export function drawClouds(g, match, t) {
    for (const cloud of match.boss.clouds) {
        const age = cloud.full - cloud.life, here = Math.min(1, age * 3, cloud.life * 1.4);
        g.save(); g.globalAlpha = here;
        for (let k = 0; k < 9; k++) { const a = k * 2.4 + t * .25, d = cloud.r * (k ? .62 : 0), r = cloud.r * (.62 + .1 * Math.sin(t * 2 + k)), x = cloud.x + Math.cos(a) * d, y = cloud.y + Math.sin(a) * d; g.fillStyle = radial(g, x, y, r, [0, '#0a0718'], [.62, '#120a26f0'], [1, '#1a0f3600']); g.fillRect(x - r, y - r, r * 2, r * 2); }
        g.restore();
    }
}
export function drawShots(g, match, t) {
    for (const shot of match.boss.shots) {
        const ice = shot.effect === 'freeze'; g.save(); g.translate(shot.x, shot.y); g.rotate(Math.atan2(shot.vy, shot.vx)); g.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 6; k++) glow(g, -k * 9, Math.sin(t * 20 + k * 2) * k * .7, 21 - k * 2.6, ice ? '#5fc8ff' : k ? '#ff4a14' : '#ffb02e', .95 - k * .13);
        g.globalCompositeOperation = 'source-over';
        if (ice) { g.beginPath(); for (const [x, y] of [[15, 0], [2, -6], [-11, 0], [2, 6]]) g.lineTo(x, y); g.closePath(); g.fillStyle = gradient(g, 0, -6, 0, 6, [0, '#ffffff'], [1, '#6fc4f5']); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke(); } else { g.fillStyle = radial(g, 1, 0, 9, [0, '#fffbe0'], [.5, '#ffcf4a'], [1, '#ff5a14']); g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); }
        g.restore();
    }
}
export function drawWell(g, thing, height, t) {
    const x = thing.x, y = thing.y * height; g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, thing.r, '#7a3dff', .55);
    for (let k = 0; k < 3; k++) { const q = 1 - (t * .32 + k / 3) % 1; g.strokeStyle = fade('#c9a0ff', (1 - q) * .55); g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, thing.r * q, 0, TAU); g.stroke(); }
    for (let k = 0; k < 40; k++) { const q = 1 - (t * .28 + k * .618) % 1, a = k * 2.4 + (1 - q) * 4; g.fillStyle = fade(k % 3 ? '#e6d0ff' : '#ffcf8f', (1 - q) * .9); g.beginPath(); g.arc(x + Math.cos(a) * thing.r * q, y + Math.sin(a) * thing.r * q, 1.5, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.fillStyle = radial(g, x, y, 26, [0, '#000000'], [.7, '#050010'], [.88, '#6a2fc8'], [1, '#ffd9a000']); g.beginPath(); g.arc(x, y, 26, 0, TAU); g.fill(); g.restore();
}
