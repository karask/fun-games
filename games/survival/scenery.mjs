// The space behind the arena and the energy floor over it.
import { glow } from './art.mjs?v=4';
const TAU = Math.PI * 2;

// The arena drifts to a new region of space every five waves, after its boss.
export const SECTORS = [
    { name: 'AZURE REACH', sky: ['#040a18', '#0b3a5c', '#15807f', '#4d3aa6'], grid: '#46d6e0', planet: ['#9fe9ff', '#1d6f9c', '#06203f'] },
    { name: 'VIOLET MAELSTROM', sky: ['#0b0618', '#43207e', '#a02c8e', '#1d4fa8'], grid: '#b586ff', planet: ['#ffd0f4', '#a43fa4', '#2b0c4a'] },
    { name: 'EMBER FIELDS', sky: ['#120608', '#77261f', '#c0662a', '#6a1d5d'], grid: '#ff9d62', planet: ['#ffe9b0', '#d2602c', '#4a1017'] },
    { name: 'EMERALD DEEP', sky: ['#03100f', '#0b5548', '#4b9a3c', '#12508a'], grid: '#63f0a6', planet: ['#eaffc4', '#3c9f6c', '#082f33'] },
    { name: 'CRIMSON RIFT', sky: ['#11040d', '#6b1138', '#c23a5b', '#3c2296'], grid: '#ff6f9c', planet: ['#ffd9c9', '#c2385b', '#3a0830'] }
];
export const sectorOf = level => Math.floor((level - 1) / 5) % SECTORS.length;

function random(seed) { // small repeatable generator, so a resize redraws the same sky
    return () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
}
function rgb(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
function noiseField(seed) {
    const next = random(seed), grid = Array.from({ length: 4096 }, next);
    const at = (x, y) => grid[(y & 63) * 64 + (x & 63)];
    const smooth = v => v * v * (3 - 2 * v);
    const value = (x, y) => {
        const ix = Math.floor(x), iy = Math.floor(y), u = smooth(x - ix), v = smooth(y - iy);
        const top = at(ix, iy) * (1 - u) + at(ix + 1, iy) * u, low = at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u;
        return top * (1 - v) + low * v;
    };
    return (x, y) => value(x, y) * .5 + value(x * 2.1 + 9, y * 2.1) * .27 + value(x * 4.3, y * 4.3 + 5) * .15 + value(x * 8.7, y * 8.7) * .08;
}

const skies = new Map();
const MARGIN = 24; // world units of spare sky for the parallax
function sky(index, W, H, density) {
    const key = [index, W | 0, H | 0, density.toFixed(2)].join();
    if (skies.has(key)) return skies.get(key);
    if (skies.size > 2) skies.delete(skies.keys().next().value);
    const sector = SECTORS[index], colors = sector.sky.map(rgb), seed = index * 977 + 41;
    const fw = W + MARGIN * 2, fh = H + MARGIN * 2;
    // Clouds are smooth, so a small image scaled up looks the same and is quick to compute.
    const small = document.createElement('canvas');
    small.width = Math.ceil(fw / 5); small.height = Math.ceil(fh / 5);
    const sc = small.getContext('2d'), image = sc.createImageData(small.width, small.height);
    const noise = noiseField(seed), other = noiseField(seed + 7);
    for (let y = 0, i = 0; y < small.height; y++) for (let x = 0; x < small.width; x++, i += 4) {
        const u = x / 34, v = y / 34, bend = other(u * .7, v * .7) * 2.6;
        const cloud = Math.max(0, noise(u + bend, v + bend * .6) - .36) * 2.3;
        const warm = Math.max(0, other(u * 1.3 - bend, v * 1.3) - .5) * 2.4;
        const ridge = Math.pow(1 - Math.abs(noise(u * 1.5 + bend, v * 1.5) - .5) * 2, 9) * .55;
        for (let k = 0; k < 3; k++) image.data[i + k] = colors[0][k] + colors[1][k] * cloud * .95
            + colors[2][k] * (ridge * .6 + cloud * cloud * .42) + colors[3][k] * warm * .8;
        image.data[i + 3] = 255;
    }
    sc.putImageData(image, 0, 0);
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(fw * density); canvas.height = Math.ceil(fh * density);
    const c = canvas.getContext('2d'), next = random(seed + 3);
    c.setTransform(density, 0, 0, density, 0, 0);
    c.imageSmoothingQuality = 'high'; c.drawImage(small, 0, 0, fw, fh);
    for (let i = 0; i < 420; i++) {
        const big = next() ** 7;
        c.globalAlpha = .25 + next() * .7; c.fillStyle = next() < .2 ? '#ffdcb8' : next() < .4 ? '#b8dcff' : '#fff';
        c.beginPath(); c.arc(next() * fw, next() * fh, .35 + big * 1.3, 0, TAU); c.fill();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
        const x = next() * fw, y = next() * fh, r = 7 + next() * 12;
        glow(c, x, y, r, '#cfe6ff', .8);
        c.strokeStyle = '#ffffff55'; c.lineWidth = .6;
        c.beginPath(); c.moveTo(x - r, y); c.lineTo(x + r, y); c.moveTo(x, y - r); c.lineTo(x, y + r); c.stroke();
    }
    c.globalCompositeOperation = 'source-over';
    planet(c, fw * (index % 2 ? .2 : .8), fh * (index % 3 === 1 ? .74 : .26), 62 + index % 3 * 16, sector.planet, seed);
    skies.set(key, canvas);
    return canvas;
}
function planet(c, x, y, r, [light, mid, dark], seed) {
    const next = random(seed + 11);
    c.save();
    c.globalCompositeOperation = 'lighter'; glow(c, x, y, r * 1.9, mid, .55); c.globalCompositeOperation = 'source-over';
    const ring = half => {
        c.save(); c.translate(x, y); c.rotate(-.42); c.scale(1, .26);
        for (const [q, w, a] of [[1.5, 9, '70'], [1.72, 5, 'a0'], [1.9, 12, '38']]) {
            c.strokeStyle = light + a; c.lineWidth = w; c.beginPath(); c.arc(0, 0, r * q, half * Math.PI, (half + 1) * Math.PI); c.stroke();
        }
        c.restore();
    };
    ring(1);
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
    c.fillStyle = mid; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.translate(x, y); c.rotate(-.42);
    for (let i = 0; i < 15; i++) {
        c.fillStyle = (next() < .5 ? light : dark) + '40';
        c.beginPath(); c.ellipse((next() - .5) * r * .5, (next() * 2 - 1) * r, r * 1.3, r * (.03 + next() * .1), 0, 0, TAU); c.fill();
    }
    c.rotate(.42);
    const shade = c.createRadialGradient(-r * .5, -r * .5, r * .1, -r * .25, -r * .25, r * 1.45);
    shade.addColorStop(0, light + 'a0'); shade.addColorStop(.4, light + '18'); shade.addColorStop(.62, '#02040c50'); shade.addColorStop(.88, '#02040cd8'); shade.addColorStop(1, '#02040cf0');
    c.fillStyle = shade; c.fillRect(-r, -r, r * 2, r * 2);
    c.restore();
    ring(0);
    c.restore();
    // Keep it behind the action.
    c.fillStyle = '#02040c28'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
}

const fades = new WeakMap(); // each canvas fades between sectors on its own
function drawSky(ctx, index, W, H, density, px, py, time) {
    let state = fades.get(ctx);
    if (!state) fades.set(ctx, state = { shown: index, previous: index, from: -9 });
    if (index !== state.shown) { state.previous = state.shown; state.shown = index; state.from = time; }
    const fade = time < state.from ? 1 : Math.min(1, (time - state.from) / 1.6);
    const x = -MARGIN - px * MARGIN * .8, y = -MARGIN - py * MARGIN * .8;
    const paint = i => ctx.drawImage(sky(i, W, H, density), x, y, W + MARGIN * 2, H + MARGIN * 2);
    if (fade < 1) paint(state.previous);
    ctx.globalAlpha = fade; paint(state.shown); ctx.globalAlpha = 1;
}

/** The sky, then an energy grid that bends away from every shock wave. */
export function drawScenery(ctx, { W, H, player, level, time, ripples, reducedMotion, frame = true }) {
    const m = ctx.getTransform(), density = Math.hypot(m.a, m.b);
    const calm = reducedMotion ? 0 : 1;
    const index = sectorOf(level), color = SECTORS[index].grid;
    drawSky(ctx, index, W, H, density, calm * (player.x / W * 2 - 1), calm * (player.y / H * 2 - 1), time);
    ctx.fillStyle = '#03071266'; ctx.fillRect(0, 0, W, H);

    const columns = Math.round(W / 40), rows = Math.round(H / 40), STEP = 2;
    const nx = columns * STEP, ny = rows * STEP, xs = new Float32Array((nx + 1) * (ny + 1)), ys = new Float32Array(xs.length);
    for (let j = 0, i = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) {
        let x = k / nx * W, y = j / ny * H;
        if (calm) {
            // The ship sinks into the field; blasts send a ring through it.
            let dx = x - player.x, dy = y - player.y, d = dx * dx + dy * dy, pull = 420 / (d + 1500);
            let ox = -dx * pull, oy = -dy * pull;
            for (const r of ripples) {
                dx = x - r.x; dy = y - r.y; d = Math.hypot(dx, dy) || 1;
                const edge = (d - r.age * 420) / 42;
                if (edge > 2.5 || edge < -2.5) continue;
                const push = Math.exp(-edge * edge) * r.power * (1 - r.age / r.life);
                ox += dx / d * push; oy += dy / d * push;
            }
            x += ox; y += oy;
        }
        xs[i] = x; ys[i] = y;
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = color;
    for (const major of [false, true]) {
        ctx.globalAlpha = major ? .24 : .1; ctx.lineWidth = major ? 1.3 : .8; ctx.beginPath();
        for (let j = 0; j <= rows; j++) if ((j % 4 === 0) === major)
            for (let k = 0; k <= nx; k++) { const i = j * STEP * (nx + 1) + k; k ? ctx.lineTo(xs[i], ys[i]) : ctx.moveTo(xs[i], ys[i]); }
        for (let k = 0; k <= columns; k++) if ((k % 4 === 0) === major)
            for (let j = 0; j <= ny; j++) { const i = j * (nx + 1) + k * STEP; j ? ctx.lineTo(xs[i], ys[i]) : ctx.moveTo(xs[i], ys[i]); }
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Sparks of current run along the main lines.
    if (calm) for (let n = 0; n < 8; n++) {
        const along = (time * (.07 + n * .011) + n * .37) % 1;
        const across = n % 2 ? Math.floor((n * 5 % rows) / 4) * 4 / rows : Math.floor((n * 7 % columns) / 4) * 4 / columns;
        const x = n % 2 ? along * W : across * W, y = n % 2 ? across * H : along * H;
        glow(ctx, x, y, 11, color, .8);
    }
    if (!frame) { ctx.restore(); return; }
    // The containment wall.
    for (const [width, alpha] of [[14, .07], [6, .16], [1.6, .75]]) {
        ctx.globalAlpha = alpha; ctx.lineWidth = width; ctx.strokeRect(3, 3, W - 6, H - 6);
    }
    ctx.globalAlpha = 1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
    for (const [x, y, sx, sy] of [[7, 7, 1, 1], [W - 7, 7, -1, 1], [7, H - 7, 1, -1], [W - 7, H - 7, -1, -1]]) {
        glow(ctx, x, y, 34, color, .7);
        ctx.beginPath(); ctx.moveTo(x + 26 * sx, y); ctx.lineTo(x + 6 * sx, y); ctx.lineTo(x, y + 6 * sy); ctx.lineTo(x, y + 26 * sy); ctx.stroke();
    }
    ctx.restore();
}
