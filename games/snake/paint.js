// Small drawing helpers shared by the scene, the snakes and the food.
export const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => {
    const x = rgb(a), y = rgb(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
export const light = (color, t) => mix(color, '#ffffff', t);
export const dark = (color, t) => mix(color, '#000000', t);
export const fade = (color, alpha) => color + Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0');

export function random(seed) {
    return () => {
        seed = seed + 0x6D2B79F5 | 0;
        let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
}
export function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.ceil(width));
    canvas.height = Math.max(1, Math.ceil(height));
    return canvas;
}
export function linear(g, x0, y0, x1, y1, ...stops) {
    const fill = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
}
export function radial(g, x, y, r, ...stops) {
    const fill = g.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([at, color]) => fill.addColorStop(at, color));
    return fill;
}
export function disc(g, x, y, r, fill, ry = r, turn = 0) {
    g.fillStyle = fill;
    g.beginPath(); g.ellipse(x, y, r, ry, turn, 0, Math.PI * 2); g.fill();
}
export const glow = (g, x, y, r, color, alpha) => disc(g, x, y, r, radial(g, x, y, r, [0, fade(color, alpha)], [.4, fade(color, alpha * .4)], [1, fade(color, 0)]));

// Smooth noise in 0..1.
export function noise(seed) {
    const next = random(seed), table = Float32Array.from({ length: 4096 }, next);
    const at = (x, y) => table[(x & 63) + (y & 63) * 64];
    const value = (x, y) => {
        const ix = Math.floor(x), iy = Math.floor(y);
        let fx = x - ix, fy = y - iy;
        fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
        const a = at(ix, iy), b = at(ix + 1, iy), c = at(ix, iy + 1), d = at(ix + 1, iy + 1);
        return a + (b - a) * fx + (c - a + (a - b - c + d) * fx) * fy;
    };
    return (x, y) => {
        let sum = 0, amp = .5;
        for (let i = 0; i < 4; i++) { sum += value(x, y) * amp; amp *= .5; x = x * 2 + 17.3; y = y * 2 + 9.1; }
        return sum / .9375;
    };
}
