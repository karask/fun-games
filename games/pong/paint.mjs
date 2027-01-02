// Small drawing helpers shared by the arenas and the sprites.
const parse = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
    const x = parse(a), y = parse(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const light = (c, t) => mix(c, '#ffffff', t);
export const dark = (c, t) => mix(c, '#000000', t);
export const fade = (c, a) => c + Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, '0');

export function random(seed) {
    return () => {
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function surface(w, h) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(w)); canvas.height = Math.max(1, Math.ceil(h));
    return canvas;
}
export function gradient(g, x0, y0, x1, y1, ...stops) {
    const fill = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
}
export function radial(g, x, y, r, ...stops) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
}
export function shape(g, points) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath();
}

// Smooth noise in 0..1.
export function noise(seed) {
    const r = random(seed), table = Float32Array.from({ length: 4096 }, r);
    const at = (x, y) => table[(x & 63) + (y & 63) * 64];
    const value = (x, y) => {
        const ix = Math.floor(x), iy = Math.floor(y);
        let fx = x - ix, fy = y - iy;
        fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
        const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
        return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
    };
    return (x, y, octaves = 4) => {
        let sum = 0, amp = .5, total = 0;
        for (let i = 0; i < octaves; i++) { sum += value(x, y) * amp; total += amp; amp *= .5; x = x * 2 + 17.3; y = y * 2 + 9.1; }
        return sum / total;
    };
}
// Cells around scattered points: distance to the nearest point, distance to the
// nearest border between two cells, and a steady random number for each cell.
export function cells(seed) {
    const r = random(seed), table = Float32Array.from({ length: 4096 * 3 }, r);
    return (x, y) => {
        const ix = Math.floor(x), iy = Math.floor(y);
        let first = 9, second = 9, id = 0;
        for (let cy = iy - 1; cy <= iy + 1; cy++) for (let cx = ix - 1; cx <= ix + 1; cx++) {
            const k = ((cx & 63) + (cy & 63) * 64) * 3;
            const d = Math.hypot(cx + table[k] - x, cy + table[k + 1] - y);
            if (d < first) { second = first; first = d; id = table[k + 2]; } else if (d < second) second = d;
        }
        return { near: first, edge: second - first, id };
    };
}
// A picture computed point by point. The function gets court units, whatever the resolution.
export function texture(width, height, scale, pixel) {
    const canvas = surface(width * scale, height * scale), w = canvas.width, h = canvas.height;
    const g = canvas.getContext('2d'), image = g.createImageData(w, h);
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
        const [r, gr, b, a = 1] = pixel(x / scale, y / scale);
        image.data[i] = r; image.data[i + 1] = gr; image.data[i + 2] = b; image.data[i + 3] = a * 255;
    }
    g.putImageData(image, 0, 0);
    return canvas;
}
export const rgb = parse;

const glows = new Map();
// Soft round light, drawn with "lighter" blending instead of slow canvas shadows.
export function glow(g, x, y, r, color, alpha = 1) {
    let sprite = glows.get(color);
    if (!sprite) {
        sprite = surface(64, 64);
        const s = sprite.getContext('2d');
        s.fillStyle = radial(s, 32, 32, 32, [0, fade(color, 1)], [.18, fade(color, .62)], [.45, fade(color, .2)], [.75, fade(color, .05)], [1, fade(color, 0)]);
        s.fillRect(0, 0, 64, 64);
        glows.set(color, sprite);
    }
    const before = g.globalAlpha;
    g.globalAlpha = before * alpha;
    g.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = before;
}
