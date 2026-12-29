// Small drawing helpers shared by the art modules.

// Repeatable randomness from whole numbers, so scenery never flickers.
export function noise(x, y = 0, seed = 0) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 2147483647 - 1640531);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = Math.imul(h ^ (h >>> 16), 2246822519);
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
}

export function sequence(seed) {
    let i = 0;
    return (min = 0, max = 1) => min + (max - min) * noise(i++, seed, 77);
}

export function smoothNoise(x, seed = 0) {
    const i = Math.floor(x), t = x - i, s = t * t * (3 - 2 * t);
    return noise(i, seed, 5) * (1 - s) + noise(i + 1, seed, 5) * s;
}

const parsed = new Map();
function rgb(hex) {
    if (!parsed.has(hex)) parsed.set(hex, [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));
    return parsed.get(hex);
}
export function mix(a, b, t) {
    const x = rgb(a), y = rgb(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export const lighten = (color, t) => mix(color, '#ffffff', t);
export const darken = (color, t) => mix(color, '#000000', t);
export function alpha(color, a) {
    return `rgba(${rgb(color).join(',')},${a})`;
}

export function makeCanvas(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
}

// Straight-edged shape from a list of points.
export function poly(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
}

// The same points with softened corners.
export function softPoly(ctx, points, radius = 4) {
    const n = points.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
        const [ax, ay] = points[(i + n - 1) % n], [bx, by] = points[i], [cx, cy] = points[(i + 1) % n];
        const la = Math.hypot(ax - bx, ay - by) || 1, lc = Math.hypot(cx - bx, cy - by) || 1;
        const ra = Math.min(radius, la / 2) / la, rc = Math.min(radius, lc / 2) / lc;
        const sx = bx + (ax - bx) * ra, sy = by + (ay - by) * ra;
        if (i) ctx.lineTo(sx, sy); else ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(bx, by, bx + (cx - bx) * rc, by + (cy - by) * rc);
    }
    ctx.closePath();
}

export function ellipse(ctx, x, y, rx, ry, turn = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, Math.PI * 2);
}

export function vertical(ctx, y0, y1, ...stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((color, i) => g.addColorStop(i / (stops.length - 1), color));
    return g;
}

// Soft light, kept as a picture because blurring every frame is slow.
const glows = new Map();
export function glow(ctx, x, y, radius, color, strength = 1) {
    if (!glows.has(color)) {
        const canvas = makeCanvas(128, 128), g = canvas.getContext('2d');
        const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
        fade.addColorStop(0, alpha(color, 0.75));
        fade.addColorStop(0.35, alpha(color, 0.3));
        fade.addColorStop(0.7, alpha(color, 0.07));
        fade.addColorStop(1, alpha(color, 0));
        g.fillStyle = fade;
        g.fillRect(0, 0, 128, 128);
        glows.set(color, canvas);
    }
    const before = ctx.globalAlpha, mode = ctx.globalCompositeOperation;
    ctx.globalAlpha = before * strength;
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(glows.get(color), x - radius, y - radius, radius * 2, radius * 2);
    ctx.globalCompositeOperation = mode;
    ctx.globalAlpha = before;
}
