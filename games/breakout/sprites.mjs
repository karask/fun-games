import { mix, light, dark, fade, random, gradient, radial, shape, surface } from './paint.mjs';

// Bricks are painted once per world and size, then stamped every frame.
export const PAD = 9;            // Room around a brick for its glow.
const VARIANTS = 3, GLINTS = 9;

const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
function glass(g, w, h, color, seed) {
    const r = random(seed), b = Math.min(5, h * .2);
    g.save(); box(g, 0, 0, w, h, 5); g.clip();
    g.fillStyle = gradient(g, 0, 0, 0, h, [0, light(color, .12)], [.35, dark(color, .38)], [.72, dark(color, .3)], [1, color]); g.fillRect(0, 0, w, h);
    // Cut edges: four bevels around a clear window.
    g.fillStyle = gradient(g, 0, 0, 0, b, [0, light(color, .8)], [1, light(color, .3)]); shape(g, [[0, 0], [w, 0], [w - b, b], [b, b]]); g.fill();
    g.fillStyle = light(color, .22); shape(g, [[0, 0], [b, b], [b, h - b], [0, h]]); g.fill();
    g.fillStyle = dark(color, .3); shape(g, [[w, 0], [w, h], [w - b, h - b], [w - b, b]]); g.fill();
    g.fillStyle = gradient(g, 0, h - b, 0, h, [0, dark(color, .25)], [1, dark(color, .5)]); shape(g, [[0, h], [b, h - b], [w - b, h - b], [w, h]]); g.fill();
    // Light gathered at the bottom, as in thick colored glass.
    g.globalCompositeOperation = 'lighter';
    g.save(); g.translate(w * (.35 + r() * .3), h - b); g.scale(1, .42); g.fillStyle = radial(g, 0, 0, w * .48, [0, fade(light(color, .25), .8)], [.5, fade(color, .3)], [1, fade(color, 0)]); g.fillRect(-w, -w, w * 2, w * 2); g.restore();
    g.globalCompositeOperation = 'source-over';
    // Reflections of a window.
    const at = b + 4 + r() * w * .25;
    g.fillStyle = gradient(g, 0, b, 0, h * .8, [0, '#ffffff70'], [1, '#ffffff05']);
    shape(g, [[at + h * .32, b], [at + h * .32 + 11 + r() * 8, b], [at + 9, h - b], [at, h - b]]); g.fill();
    shape(g, [[at + h * .32 + 25, b], [at + h * .32 + 29, b], [at + 22, h - b], [at + 18, h - b]]); g.fill();
    g.restore();
    g.strokeStyle = fade(light(color, .55), .9); g.lineWidth = 1; box(g, .5, .5, w - 1, h - 1, 4.5); g.stroke();
    g.fillStyle = '#ffffffd0'; g.beginPath(); g.ellipse(7, 2.6, 4, 1, 0, 0, 7); g.fill();
}
function metal(g, w, h, base, seed) {
    const r = random(seed);
    g.fillStyle = gradient(g, 0, 0, 0, h, [0, light(base, .5)], [.12, light(base, .12)], [.5, base], [.52, dark(base, .22)], [1, dark(base, .55)]);
    box(g, 0, 0, w, h, 4); g.fill();
    g.save(); g.clip(); g.lineWidth = .6;
    for (let i = 0; i < 44; i++) { const y = r() * h, x = r() * w; g.strokeStyle = r() < .5 ? '#ffffff14' : '#0000001f'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 + r() * 26, y); g.stroke(); }
    g.restore();
}
function bolt(g, x, y, s) {
    g.fillStyle = '#00000080'; g.beginPath(); g.arc(x + .5, y + .7, s + .5, 0, 7); g.fill();
    g.fillStyle = radial(g, x - s * .3, y - s * .4, s * 1.7, [0, '#ffffff'], [.5, '#8c98ac'], [1, '#2a3040']); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
}
function armored(g, w, h, world, seed, hurt) {
    const t = h * .16, tint = mix('#cfd8ea', world.accent, .16), crystal = mix('#dfe9ff', world.accent, .35);
    metal(g, w, h, mix('#7d879c', world.accent, .12), seed);
    g.fillStyle = '#05070dcc'; box(g, t + 2, t, w - t * 2 - 4, h - t * 2, 3); g.fill();
    // A faceted diamond panel inside the frame.
    const x = t + 3.5, y = t + 1.2, pw = w - x * 2, ph = h - y * 2, n = 5;
    for (let i = 0; i < n; i++) {
        const a = x + pw * i / n, c = x + pw * (i + 1) / n, m = (a + c) / 2, mid = y + ph * .5;
        [[[a, y], [c, y], [m, mid], .5], [[a, y], [m, mid], [a, y + ph], .1], [[c, y], [c, y + ph], [m, mid], -.38], [[a, y + ph], [m, mid], [c, y + ph], -.14]].forEach(([p, q, s, tone]) => {
            g.fillStyle = tone > 0 ? light(crystal, tone) : dark(mix(crystal, world.colors[1], .35), -tone * (hurt ? 1.5 : 1)); shape(g, [p, q, s]); g.fill();
        });
    }
    g.strokeStyle = fade(light(tint, .6), .9); g.lineWidth = .9; box(g, .5, .5, w - 1, h - 1, 4); g.stroke();
    const s = Math.min(1.9, h * .07);
    for (const [bx, by] of [[3.6, h * .2], [w - 3.6, h * .2], [3.6, h * .8], [w - 3.6, h * .8]]) bolt(g, bx, by, s);
}
function cracks(g, w, h, seed, color) {
    const r = random(seed), cx = w * (.35 + r() * .3), cy = h * (.35 + r() * .3), lines = [];
    for (let i = 0; i < 9; i++) {
        let angle = i / 9 * Math.PI * 2 + r() * .5, x = cx, y = cy; const line = [[x, y]];
        for (let k = 0; k < 4; k++) { const step = 5 + r() * 9; angle += (r() - .5) * .9; x += Math.cos(angle) * step * 1.35; y += Math.sin(angle) * step * .7; line.push([x, y]); if (r() < .4) lines.push([[x, y], [x + Math.cos(angle + 1) * 8, y + Math.sin(angle + 1) * 5]]); }
        lines.push(line);
    }
    g.save(); box(g, 1, 1, w - 2, h - 2, 4); g.clip();
    g.fillStyle = fade(light(color, .6), .5); g.beginPath(); g.arc(cx, cy, h * .13, 0, 7); g.fill();
    for (const [width, tone, offset] of [[2.6, '#05070db0', .9], [1.2, '#ffffffee', 0]]) {
        g.strokeStyle = tone; g.lineWidth = width; g.lineJoin = 'bevel'; g.beginPath();
        for (const line of lines) line.forEach(([x, y], i) => i ? g.lineTo(x + offset, y + offset) : g.moveTo(x + offset, y + offset)); g.stroke();
    }
    g.restore();
}
function steel(g, w, h, world, seed) {
    metal(g, w, h, mix('#39414f', world.deep, .25), seed);
    g.strokeStyle = '#00000070'; g.lineWidth = 1.4; box(g, 4, 3.4, w - 8, h - 6.8, 2); g.stroke();
    g.strokeStyle = '#ffffff2b'; g.lineWidth = .8; box(g, 4.8, 4.4, w - 9.6, h - 8.4, 2); g.stroke();
    // Cross brace.
    g.save(); box(g, 5, 4.4, w - 10, h - 8.8, 1); g.clip();
    for (const [o, c] of [[1, '#00000066'], [0, mix('#5b6577', world.accent, .1)]]) { g.strokeStyle = c; g.lineWidth = h * .13; g.beginPath(); g.moveTo(w * .25, h + o); g.lineTo(w * .5, o); g.lineTo(w * .75, h + o); g.stroke(); }
    g.restore();
    const s = Math.min(2.2, h * .085);
    for (const [x, y] of [[8.5, h * .27], [w - 8.5, h * .27], [8.5, h * .73], [w - 8.5, h * .73]]) bolt(g, x, y, s);
    g.strokeStyle = fade(world.accent, .28); g.lineWidth = .9; box(g, .5, .5, w - 1, h - 1, 4); g.stroke();
}
function blast(g, w, h, seed) {
    metal(g, w, h, '#4a2c20', seed);
    g.save(); box(g, 0, 0, w, h, 4); g.clip();
    for (const side of [0, 1]) for (let i = -1; i < 4; i++) { const x = (side ? w - 15 : 0) + i * 6; g.fillStyle = i % 2 ? '#ffb52e' : '#1c1310'; shape(g, [[x, 0], [x + 6, 0], [x + 1, h], [x - 5, h]]); g.fill(); }
    g.fillStyle = '#1b100c'; g.fillRect(14, 0, w - 28, h);
    g.restore();
    const x = 15, y = h * .14, pw = w - 30, ph = h * .72;
    g.fillStyle = gradient(g, 0, y, 0, y + ph, [0, '#ffe9a0'], [.35, '#ff9a2e'], [1, '#d6330f']); box(g, x, y, pw, ph, ph * .4); g.fill();
    g.fillStyle = radial(g, w / 2, h / 2, ph * .75, [0, '#ffffff'], [.35, '#fff0a8'], [1, '#ffb03000']); g.fillRect(x, y, pw, ph);
    g.fillStyle = '#ffffffb0'; box(g, x + 4, y + ph * .1, pw - 8, ph * .17, 2); g.fill();
    g.fillStyle = '#2a1510'; for (const k of [.2, .8]) g.fillRect(x + pw * k - 1.3, y, 2.6, ph);
    g.strokeStyle = '#ffd89acc'; g.lineWidth = .9; box(g, .5, .5, w - 1, h - 1, 4); g.stroke();
}

function living(g, w, h, world, seed) {
    const r = random(seed), a = world.second, b = mix(world.colors[5], world.accent, .3);
    g.fillStyle = fade(dark(a, .75), .8); g.beginPath(); g.ellipse(w / 2, h / 2, w * .47, h * .44, 0, 0, 7); g.fill();
    const lobes = Array.from({ length: 15 }, (_, i) => ({ x: w * (.1 + .8 * ((i * .618) % 1)), y: h * (.26 + .5 * r()), s: h * (.2 + r() * .15), c: i % 4 ? a : b })).sort((p, q) => p.y - q.y);
    for (const { x, y, s, c } of lobes) {
        g.fillStyle = radial(g, x - s * .3, y - s * .4, s * 1.5, [0, light(c, .7)], [.4, c], [1, dark(c, .6)]); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
        g.fillStyle = '#ffffffb0'; g.beginPath(); g.arc(x - s * .35, y - s * .42, s * .17, 0, 7); g.fill();
    }
}
function gatePosts(g, w, h, world, closed) {
    if (closed) {
        const c = world.second;
        g.fillStyle = fade(dark(c, .6), .55); g.fillRect(6, h * .14, w - 12, h * .72);
        for (const at of [.27, .5, .73]) {
            g.fillStyle = gradient(g, 0, h * at - h * .14, 0, h * at + h * .14, [0, fade(c, 0)], [.5, light(c, .25)], [1, fade(c, 0)]); g.fillRect(5, h * at - h * .14, w - 10, h * .28);
            g.fillStyle = '#ffffffe0'; g.fillRect(5, h * at - .8, w - 10, 1.6);
        }
    }
    for (const x of [0, w - 9]) { g.save(); g.translate(x, 0); metal(g, 9, h, '#454e60', 3); g.fillStyle = closed ? light(world.second, .4) : dark(world.second, .55); g.fillRect(3, h * .3, 3, h * .4); g.restore(); }
}
function button(g, w, h, world, lit, seed) {
    metal(g, w, h, mix('#566077', world.deep, .2), seed);
    g.fillStyle = '#05070d'; box(g, w * .2, h * .16, w * .6, h * .68, h * .34); g.fill();
    const c = lit ? '#5dffa0' : '#ffcf4a';
    g.fillStyle = gradient(g, 0, h * .22, 0, h * .78, [0, light(c, .7)], [.45, c], [1, dark(c, .5)]); box(g, w * .24, h * .23, w * .52, h * .54, h * .27); g.fill();
    g.strokeStyle = g.fillStyle = '#1a1408'; g.lineWidth = h * .09; g.lineCap = 'round';
    const x = w / 2, y = h * .52, s = h * .15;
    g.beginPath(); g.arc(x, y, s, -.9, Math.PI + .9); g.stroke(); g.beginPath(); g.moveTo(x, y - s * 1.3); g.lineTo(x, y - s * .1); g.stroke();
    for (const bx of [w * .1, w * .9]) bolt(g, bx, h / 2, Math.min(2.2, h * .085));
}

// scale: device pixels per arena unit. w, h: brick size in arena units.
export function paintBricks(world, w, h, scale) {
    const make = (glowColor, strength, draw) => {
        const canvas = surface((w + PAD * 2) * scale, (h + PAD * 2) * scale), g = canvas.getContext('2d');
        g.setTransform(canvas.width / (w + PAD * 2), 0, 0, canvas.height / (h + PAD * 2), 0, 0);
        g.translate(PAD, PAD);
        if (glowColor) {
            g.save(); g.shadowColor = glowColor; g.shadowBlur = 7 * scale; g.globalAlpha = strength; g.fillStyle = glowColor; box(g, 1, 1, w - 2, h - 2, 5); g.fill(); g.restore();
            g.fillStyle = '#05060c'; box(g, 0, 0, w, h, 5); g.fill();
        }
        draw(g);
        return canvas;
    };
    const set = (glowColor, strength, draw) => Array.from({ length: VARIANTS }, (_, i) => make(glowColor, strength, g => draw(g, 7 + i * 31)));
    const sprites = {
        basic: world.colors.map(color => set(color, .6, (g, seed) => glass(g, w, h, color, seed))),
        strong: set(world.accent, .28, (g, seed) => armored(g, w, h, world, seed, false)),
        hurt: set(world.accent, .28, (g, seed) => { armored(g, w, h, world, seed, true); cracks(g, w, h, seed + 1, world.accent); }),
        unbreakable: set('#000000', .5, (g, seed) => steel(g, w, h, world, seed)),
        explosive: set('#ff8a2a', .75, (g, seed) => blast(g, w, h, seed)),
        living: set(null, 0, (g, seed) => living(g, w, h, world, seed)),
        gate: [make(world.second, .7, g => gatePosts(g, w, h, world, true)), make(null, 0, g => gatePosts(g, w, h, world, false))],
        switch: [make('#ffcf4a', .6, g => button(g, w, h, world, false, 5)), make('#5dffa0', .8, g => button(g, w, h, world, true, 5))],
        flash: make('#ffffff', .8, g => { g.fillStyle = '#ffffff'; box(g, 0, 0, w, h, 5); g.fill(); }),
        // A band of light that crosses a brick now and then.
        glints: Array.from({ length: GLINTS }, (_, i) => make(null, 0, g => {
            box(g, 0, 0, w, h, 5); g.clip();
            const x = (i + .5) / GLINTS * (w + 44) - 22;
            g.transform(1, 0, -.45, 1, 0, 0);
            g.fillStyle = gradient(g, x - 13, 0, x + 27, 0, [0, '#ffffff00'], [.5, '#ffffff8c'], [1, '#ffffff00']); g.fillRect(x - 13, 0, 40, h);
        })),
    };
    sprites.pick = (brick, gatesOpen) => {
        if (brick.type === 'gate') return sprites.gate[brick.open ? 1 : 0];
        if (brick.type === 'switch') return sprites.switch[gatesOpen ? 1 : 0];
        const variant = (brick.row * 7 + brick.col * 5) % VARIANTS;
        if (brick.type === 'basic') return sprites.basic[brick.colIdx][variant];
        if (brick.type === 'strong') return (brick.hits < brick.maxHits ? sprites.hurt : sprites.strong)[variant];
        return sprites[brick.type][variant];
    };
    return sprites;
}
export function brickColor(brick, world) {
    if (brick.type === 'explosive') return '#ff9a35';
    if (brick.type === 'living') return world.second;
    if (brick.type === 'strong') return mix('#dfe9ff', world.accent, .3);
    if (brick.type === 'unbreakable') return '#8b97ab';
    return world.colors[brick.colIdx];
}

// Icons on a 24-unit square centered at 0,0, drawn with the current stroke and fill.
const line = (g, ...points) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
export const ICONS = {
    WIDE(g) { line(g, [-9, 0], [9, 0]); line(g, [-5, -4], [-9, 0], [-5, 4]); line(g, [5, -4], [9, 0], [5, 4]); },
    SLOW(g) { g.beginPath(); g.arc(0, 0, 7.5, 0, 7); g.stroke(); line(g, [0, -4], [0, 0], [3.4, 2]); },
    MULTI(g) { disc(g, 0, -4.5, 3.4); disc(g, -5.5, 4, 3.4); disc(g, 5.5, 4, 3.4); },
    LASER(g) { line(g, [-5, 8], [-5, -4]); line(g, [5, 8], [5, -4]); disc(g, -5, -7, 2); disc(g, 5, -7, 2); },
    LIFE(g) { g.beginPath(); g.moveTo(0, 8); g.bezierCurveTo(-13, -1, -7, -10, 0, -4); g.bezierCurveTo(7, -10, 13, -1, 0, 8); g.fill(); },
    SMALL(g) { disc(g, 0, 0, 2.6); line(g, [-9, -4], [-5.5, 0], [-9, 4]); line(g, [9, -4], [5.5, 0], [9, 4]); },
    THROUGH(g) { line(g, [0, 9], [0, -7]); line(g, [-5, -2.5], [0, -8], [5, -2.5]); line(g, [-8, 3], [-3.5, 3]); line(g, [3.5, 3], [8, 3]); },
    SHIELD(g) { g.beginPath(); g.moveTo(0, -8.5); g.lineTo(7.5, -5.5); g.quadraticCurveTo(7.5, 4.5, 0, 9); g.quadraticCurveTo(-7.5, 4.5, -7.5, -5.5); g.closePath(); g.stroke(); },
    FIRE(g) { g.beginPath(); g.moveTo(0, -9); g.bezierCurveTo(2, -4, 8, -2, 7, 4); g.bezierCurveTo(6, 10, -6, 10, -7, 4); g.bezierCurveTo(-7.5, 1, -5, -1, -4, -4); g.quadraticCurveTo(-2, -2, -1.5, -1); g.quadraticCurveTo(1, -4, 0, -9); g.fill(); },
    ROCKET(g) { g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(5, -4, 4, 4); g.lineTo(7, 8); g.lineTo(-7, 8); g.lineTo(-4, 4); g.quadraticCurveTo(-5, -4, 0, -9); g.fill(); },
    MAGNET(g) { g.beginPath(); g.arc(0, -1, 6, Math.PI, 0); g.lineTo(6, 7); g.moveTo(-6, -1); g.lineTo(-6, 7); g.stroke(); line(g, [-9, 7.5], [-3, 7.5]); line(g, [3, 7.5], [9, 7.5]); },
};
