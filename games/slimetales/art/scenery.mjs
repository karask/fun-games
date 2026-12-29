import { alpha, darken, ellipse, glow, lighten, makeCanvas, mix, noise, poly, sequence, softPoly, vertical } from './kit.mjs';

// The view behind each level: three painted layers that slide at different
// speeds. Distant layers are paler and softer, so nothing back there can be
// mistaken for ground or thorns. Every layer repeats seamlessly sideways.
const WIDTH = 1440;

export class Scenery {
    constructor(theme, viewHeight) {
        this.theme = theme;
        this.height = Math.ceil(viewHeight * 1.18);
        this.viewHeight = viewHeight;
        this.layers = [
            { slide: 0.08, scale: 0.6, paint: paintFar },
            { slide: 0.2, scale: 0.8, paint: paintMiddle, haze: 0.34 },
            { slide: 0.38, scale: 0.9, paint: paintNear },
        ].map(layer => {
            const canvas = makeCanvas(WIDTH * layer.scale, this.height * layer.scale);
            const ctx = canvas.getContext('2d');
            ctx.scale(layer.scale, layer.scale);
            layer.paint(ctx, theme, this.height);
            if (layer.haze) {
                // Air between us and the middle ground, so its ledges look out of reach.
                ctx.globalCompositeOperation = 'source-atop';
                ctx.fillStyle = alpha(mix(theme.far, theme.mid, 0.45), layer.haze);
                ctx.fillRect(0, 0, WIDTH, this.height);
            }
            return { ...layer, canvas };
        });
    }

    draw(ctx, camera, width, height, climb, time) {
        const { theme } = this;
        ctx.fillStyle = vertical(ctx, 0, height, ...theme.sky);
        ctx.fillRect(0, 0, width, height);
        const breathe = 1 + Math.sin(time * 0.012) * 0.05;
        const lightX = width * 0.55 - (camera.x * 0.03) % 200;
        glow(ctx, lightX, height * 0.56, Math.max(width, height) * 0.62 * breathe, theme.glow, 0.62);
        const drop = -(this.height - height) * climb;
        for (const { canvas, slide } of this.layers) {
            const offset = ((camera.x * slide) % WIDTH + WIDTH) % WIDTH;
            for (let x = -offset; x < width; x += WIDTH) ctx.drawImage(canvas, x, drop, WIDTH, this.height);
            if (slide < 0.1) {
                // Mist between the far wall and the middle ground.
                ctx.fillStyle = vertical(ctx, height * 0.35, height, alpha(theme.glow, 0), alpha(theme.glow, 0.16));
                ctx.fillRect(0, height * 0.35, width, height * 0.65);
            }
        }
        drawMotes(ctx, theme, camera, width, height, time);
    }
}

// Draw a feature, and again one width over when it crosses the seam.
function wrapped(ctx, x, reach, draw) {
    for (const shift of [-WIDTH, 0, WIDTH]) {
        if (x + shift + reach < 0 || x + shift - reach > WIDTH) continue;
        ctx.save();
        ctx.translate(x + shift, 0);
        draw();
        ctx.restore();
    }
}

// A repeating ridge line made of whole waves.
function ridge(x, seed) {
    const t = x / WIDTH * Math.PI * 2;
    return Math.sin(t * 2 + seed) * 0.4 + Math.sin(t * 5 + seed * 2.3) * 0.32 + Math.sin(t * 11 + seed * 4.1) * 0.17 + Math.sin(t * 23 + seed) * 0.09;
}

function ground(ctx, H, level, sway, seed, color, light) {
    const top = x => H - level - ridge(x, seed) * sway;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= WIDTH; x += 12) ctx.lineTo(x, top(x));
    ctx.lineTo(WIDTH, H);
    ctx.closePath();
    ctx.fillStyle = vertical(ctx, H - level - sway, H, lighten(color, 0.06), darken(color, 0.4));
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x += 12) x ? ctx.lineTo(x, top(x)) : ctx.moveTo(x, top(x));
    ctx.stroke();
    return top;
}

function ceiling(ctx, depth, sway, seed, color) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    for (let x = 0; x <= WIDTH; x += 12) ctx.lineTo(x, depth + ridge(x, seed) * sway);
    ctx.lineTo(WIDTH, 0);
    ctx.closePath();
    ctx.fillStyle = vertical(ctx, 0, depth + sway, darken(color, 0.5), color);
    ctx.fill();
}

// Rock column from floor to ceiling with painted facets.
function pillar(ctx, H, width, color, light, seed) {
    const r = sequence(seed), steps = 9, left = [], right = [];
    for (let i = 0; i <= steps; i++) {
        const t = i / steps, waist = 0.5 + Math.abs(t - 0.5) ** 1.6 * 1.7;
        left.push([-width * waist * r(0.8, 1.15), t * H]);
        right.push([width * waist * r(0.8, 1.15), t * H]);
    }
    poly(ctx, [...left, ...right.reverse()]);
    const g = ctx.createLinearGradient(-width, 0, width, 0);
    g.addColorStop(0, darken(color, 0.28)); g.addColorStop(0.45, color); g.addColorStop(1, darken(color, 0.38));
    ctx.fillStyle = g;
    ctx.fill();
    right.reverse();
    for (let i = 0; i < steps; i++) {
        const a = left[i], b = left[i + 1], c = right[i], d = right[i + 1], cut = r(0.25, 0.7);
        poly(ctx, [[a[0] * (1 - cut) + c[0] * cut, a[1]], c, d, [b[0] * (1 - r(0.3, 0.7)) + d[0] * 0.5, b[1] + r(-14, 14)]]);
        ctx.fillStyle = alpha(i % 2 ? '#000000' : light, i % 2 ? 0.12 : 0.05);
        ctx.fill();
    }
    ctx.strokeStyle = alpha(light, 0.35);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    left.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.stroke();
}

export function mushroom(ctx, x, y, size, cap, light, lit = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = ctx.createLinearGradient(-size * 0.16, 0, size * 0.16, 0);
    ctx.fillStyle.addColorStop(0, mix(cap, '#ffffff', 0.45)); ctx.fillStyle.addColorStop(1, darken(cap, 0.35));
    ctx.beginPath();
    ctx.moveTo(-size * 0.1, -size * 0.8);
    ctx.quadraticCurveTo(-size * 0.06, -size * 0.3, -size * 0.17, 0);
    ctx.lineTo(size * 0.17, 0);
    ctx.quadraticCurveTo(size * 0.05, -size * 0.3, size * 0.1, -size * 0.8);
    ctx.fill();
    ctx.fillStyle = darken(cap, 0.45);
    ellipse(ctx, 0, -size * 0.76, size * 0.52, size * 0.13); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-size * 0.6, -size * 0.74);
    ctx.bezierCurveTo(-size * 0.55, -size * 1.42, size * 0.55, -size * 1.42, size * 0.6, -size * 0.74);
    ctx.quadraticCurveTo(0, -size * 0.92, -size * 0.6, -size * 0.74);
    ctx.fillStyle = vertical(ctx, -size * 1.3, -size * 0.74, lighten(cap, 0.28), cap, darken(cap, 0.2));
    ctx.fill();
    ctx.fillStyle = alpha(light, 0.75);
    for (const [dx, dy, r] of [[-0.24, -1.02, 0.08], [0.06, -1.14, 0.06], [0.28, -0.96, 0.07]]) {
        ellipse(ctx, dx * size, dy * size, r * size, r * size * 0.7); ctx.fill();
    }
    ctx.restore();
    if (lit) glow(ctx, x, y - size * 0.9, size * 1.5, cap, 0.4 * lit);
}

export function crystal(ctx, x, y, size, color, lean = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(lean);
    const w = size * 0.2;
    poly(ctx, [[-w, 0], [-w * 1.15, -size * 0.68], [0, -size], [0, 0]]);
    ctx.fillStyle = vertical(ctx, -size, 0, lighten(color, 0.55), color); ctx.fill();
    poly(ctx, [[0, 0], [0, -size], [w * 1.1, -size * 0.72], [w, 0]]);
    ctx.fillStyle = vertical(ctx, -size, 0, color, darken(color, 0.45)); ctx.fill();
    ctx.strokeStyle = alpha('#ffffff', 0.35);
    ctx.lineWidth = Math.max(0.8, size * 0.02);
    ctx.beginPath(); ctx.moveTo(-w * 0.55, -size * 0.12); ctx.lineTo(-w * 0.6, -size * 0.66); ctx.stroke();
    ctx.restore();
}

function crystals(ctx, x, y, size, color, seed) {
    const r = sequence(seed);
    for (const lean of [-0.62, 0.58, -0.28, 0.3, 0]) crystal(ctx, x + lean * size * 0.35, y + 4, size * (1 - Math.abs(lean) * 0.75) * r(0.85, 1.1), color, lean);
    glow(ctx, x, y - size * 0.45, size * 1.1, color, 0.35);
}

function gear(ctx, x, y, radius, color, light) {
    const teeth = Math.round(radius / 7);
    ctx.beginPath();
    for (let i = 0; i < teeth * 4; i++) {
        const a = i / (teeth * 4) * Math.PI * 2, r = i % 4 < 2 ? radius : radius * 0.84;
        ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.moveTo(x + radius * 0.3, y); ctx.arc(x, y, radius * 0.3, 0, Math.PI * 2, true);
    ctx.fillStyle = vertical(ctx, y - radius, y + radius, lighten(color, 0.12), darken(color, 0.3));
    ctx.fill('evenodd');
    ctx.strokeStyle = alpha(light, 0.25); ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, radius * 0.62, 0, Math.PI * 2); ctx.strokeStyle = alpha('#000000', 0.25); ctx.lineWidth = radius * 0.08; ctx.stroke();
}

function pipe(ctx, x0, y0, x1, y1, width, color) {
    const across = y0 === y1;
    const g = across ? ctx.createLinearGradient(0, y0 - width / 2, 0, y0 + width / 2) : ctx.createLinearGradient(x0 - width / 2, 0, x0 + width / 2, 0);
    g.addColorStop(0, darken(color, 0.3)); g.addColorStop(0.3, lighten(color, 0.2)); g.addColorStop(1, darken(color, 0.5));
    ctx.strokeStyle = g; ctx.lineWidth = width; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.lineWidth = width * 1.25;
    const length = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 30; d < length; d += 150) {
        const t = d / length, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (across ? 12 : 0), y + (across ? 0 : 12)); ctx.stroke();
    }
}

function arch(ctx, H, width, top, color, light, lit) {
    // A tall window: dark frame, glowing panes.
    const shape = grow => {
        ctx.beginPath();
        ctx.moveTo(-width - grow, H); ctx.lineTo(-width - grow, top + width);
        ctx.quadraticCurveTo(-width - grow, top - width * 0.1 - grow, 0, top - width * 0.6 - grow);
        ctx.quadraticCurveTo(width + grow, top - width * 0.1 - grow, width + grow, top + width);
        ctx.lineTo(width + grow, H); ctx.closePath();
    };
    shape(10); ctx.fillStyle = lighten(color, 0.08); ctx.fill();
    shape(0); ctx.fillStyle = vertical(ctx, top, H, alpha(light, lit), alpha(light, lit * 0.25)); ctx.fill();
    ctx.strokeStyle = darken(color, 0.25); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, top - width * 0.6); ctx.lineTo(0, H);
    for (let y = top + width; y < H; y += width * 1.5) { ctx.moveTo(-width, y); ctx.lineTo(width, y); }
    ctx.stroke();
}

function paintFar(ctx, theme, H) {
    const color = theme.far, r = sequence(11);
    if (theme.id === 'keep') {
        ctx.fillStyle = vertical(ctx, H * 0.2, H, alpha(color, 0.55), color);
        // A skyline of towers.
        for (let i = 0; i < 13; i++) {
            const x = i * WIDTH / 13 + r(-20, 20), w = r(34, 66), top = H * r(0.3, 0.62);
            wrapped(ctx, x, w + 20, () => {
                ctx.fillStyle = vertical(ctx, top, H, mix(color, theme.glow, 0.22), color);
                ctx.fillRect(-w / 2, top, w, H - top);
                poly(ctx, [[-w / 2 - 8, top], [0, top - w * 1.25], [w / 2 + 8, top]]); ctx.fill();
                ctx.fillStyle = alpha(theme.lights[0], 0.55);
                for (let y = top + 24; y < H * 0.86; y += 46) if (noise(i, y | 0) > 0.45) { ellipse(ctx, noise(y | 0, i) * 16 - 8, y, 3, 6); ctx.fill(); }
            });
        }
        return;
    }
    ceiling(ctx, H * 0.12, H * 0.06, 3, color);
    for (let i = 0; i < 7; i++) {
        const x = i * WIDTH / 7 + r(-50, 50), w = r(30, 62), seed = i + 20;
        wrapped(ctx, x, w * 2, () => {
            if (theme.id === 'works') {
                const top = H * noise(i, 3) * 0.35 + H * 0.12;
                ctx.fillStyle = vertical(ctx, top, H, mix(color, theme.glow, 0.15), color);
                ctx.fillRect(-w, top, w * 2, H);
                ellipse(ctx, 0, top, w, 12); ctx.fill();
                pipe(ctx, w * 1.5, 0, w * 1.5, H, 16, color);
                ctx.strokeStyle = alpha('#000000', 0.12); ctx.lineWidth = 4;
                for (let y = top + 50; y < H; y += 70) { ctx.beginPath(); ctx.moveTo(-w, y); ctx.lineTo(w, y); ctx.stroke(); }
            } else if (theme.id === 'crystal') {
                for (const [dx, s, lean] of [[-52, 0.3, -0.42], [58, 0.26, 0.44], [22, 0.38, 0.18], [-12, 0.5, -0.06]]) {
                    ctx.globalAlpha = 0.62; crystal(ctx, dx, H * 0.94, H * s, mix(color, theme.sky[1], 0.3), lean); ctx.globalAlpha = 1;
                }
            } else pillar(ctx, H, w * 1.15, mix(color, theme.glow, 0.12), theme.glow, seed);
        });
    }
    ground(ctx, H, H * 0.16, H * 0.06, 1, mix(color, theme.glow, 0.08), alpha(theme.glow, 0.25));
}

function paintMiddle(ctx, theme, H) {
    const color = theme.mid, r = sequence(29), light = theme.glow;
    if (theme.id !== 'keep') ceiling(ctx, H * 0.08, H * 0.07, 5, color);
    for (let i = 0; i < 5; i++) {
        const built = theme.id === 'keep' || theme.id === 'works';
        const x = i * WIDTH / 5 + (built ? 0 : r(-60, 60)), s = r(0.8, 1.2);
        wrapped(ctx, x, 230, () => {
            if (theme.id === 'moss') {
                pillar(ctx, H, 58 * s, color, light, 60 + i);
                // Ledges with small glowing life, as on the title picture.
                for (const side of [-1, 1]) {
                    const y = H * (0.45 + noise(i, side) * 0.32);
                    softPoly(ctx, [[side * 20, y - 14], [side * 60, y - 4], [side * 98, y + 4], [side * 84, y + 22], [side * 30, y + 70]], 10);
                    ctx.globalAlpha = 0.55; ctx.fillStyle = lighten(color, 0.05); ctx.fill(); ctx.globalAlpha = 0.8;
                    if (side > 0) crystals(ctx, side * 66, y + 2, 26, theme.lights[i % 3], i);
                    else for (const [dx, z] of [[56, 20], [74, 14], [86, 10]]) mushroom(ctx, side * dx, y + 4, z, mix(theme.lights[0], '#2fae7a', 0.35), '#eaffea', 0.8);
                    ctx.globalAlpha = 1;
                }
            } else if (theme.id === 'fungus') {
                const top = 150 * s;
                mushroom(ctx, 0, H * 0.97, top * 1.75, mix(color, theme.lights[i % 2], 0.33), '#ffe2c4', 0.45);
                mushroom(ctx, 118, H * 0.97, top * 0.8, mix(color, theme.lights[(i + 1) % 2], 0.4), '#ffe2c4', 0.5);
            } else if (theme.id === 'works') {
                gear(ctx, 0, H * (0.3 + noise(i, 8) * 0.35), 78 * s, color, light);
                pipe(ctx, -150, 0, -150, H, 30, color);
                pipe(ctx, -150, H * 0.72, 150, H * 0.72, 24, color);
                // A gauge and a lamp.
                ellipse(ctx, -150, H * 0.52, 19, 19); ctx.fillStyle = lighten(color, 0.3); ctx.fill();
                ellipse(ctx, -150, H * 0.52, 14, 14); ctx.fillStyle = '#f1efcf'; ctx.globalAlpha = 0.6; ctx.fill(); ctx.globalAlpha = 1;
                ctx.strokeStyle = '#a33'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-150, H * 0.52); ctx.lineTo(-142, H * 0.52 - 8); ctx.stroke();
                glow(ctx, 100, H * 0.4, 70, theme.lights[0], 0.5);
                ellipse(ctx, 100, H * 0.4, 7, 9); ctx.fillStyle = '#fff2b8'; ctx.fill();
            } else if (theme.id === 'crystal') {
                crystals(ctx, 0, H * 0.95, 210 * s, mix(color, theme.lights[i % 3], 0.42), i);
                crystals(ctx, 150, H * 0.95, 110 * s, mix(color, theme.lights[(i + 1) % 3], 0.38), i + 9);
                ctx.save(); ctx.scale(1, -1); crystals(ctx, 70, -H * 0.05, 120 * s, mix(color, theme.lights[0], 0.3), i + 4); ctx.restore();
            } else {
                ctx.fillStyle = vertical(ctx, 0, H, darken(color, 0.25), color);
                ctx.fillRect(-124, 0, 248, H);
                arch(ctx, H * 0.84, 50, H * 0.36, color, light, 0.42);
                for (const side of [-1, 1]) {
                    ctx.fillStyle = lighten(color, 0.07); ctx.fillRect(side * 104 - 20, 0, 40, H);
                    ctx.fillStyle = alpha('#000000', 0.18); ctx.fillRect(side * 104 + 8, 0, 12, H);
                    // Torches.
                    const y = H * 0.5;
                    ctx.fillStyle = darken(color, 0.5); ctx.fillRect(side * 104 - 3, y, 6, 22);
                    glow(ctx, side * 104, y - 6, 80, theme.lights[0], 0.75);
                    ellipse(ctx, side * 104, y - 8, 5, 10); ctx.fillStyle = '#ffd58a'; ctx.fill();
                }
                // A hanging banner.
                poly(ctx, [[-24, 0], [24, 0], [24, H * 0.24], [0, H * 0.2], [-24, H * 0.24]]);
                ctx.fillStyle = vertical(ctx, 0, H * 0.24, '#5b1f52', '#8c2f63'); ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
            }
        });
    }
    ground(ctx, H, H * 0.09, H * 0.045, 6, color, alpha(light, 0.3));
}

function paintNear(ctx, theme, H) {
    const color = theme.near, r = sequence(53);
    const top = ground(ctx, H, H * 0.035, H * 0.04, 9, color, alpha(theme.glow, 0.22));
    if (theme.id === 'works') { pipe(ctx, 0, H * 0.06, WIDTH, H * 0.06, 34, color); return; }
    ceiling(ctx, H * 0.03, H * 0.045, 8, color);
    for (let i = 0; i < 9; i++) {
        const x = i * WIDTH / 9 + r(-40, 40), s = r(0.7, 1.2);
        wrapped(ctx, x, 120, () => {
            const y = top(((x % WIDTH) + WIDTH) % WIDTH) + 8;
            if (theme.id === 'moss' || theme.id === 'fungus') {
                // Hanging vines and round leaves.
                ctx.strokeStyle = lighten(color, 0.08); ctx.lineWidth = 3;
                const drop = H * (0.12 + noise(i, 1) * 0.16);
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(18, drop * 0.6, 4, drop); ctx.stroke();
                ctx.fillStyle = lighten(color, 0.1);
                for (let k = 1; k < 7; k++) { ellipse(ctx, 6 + (k % 2 ? 8 : -5), drop * k / 7, 8, 4, k % 2 ? 0.5 : -0.5); ctx.fill(); }
                if (theme.id === 'fungus') mushroom(ctx, 40, y, 46 * s, lighten(color, 0.1), theme.rim, 0);
            } else if (theme.id === 'crystal') {
                for (const lean of [-0.5, 0.4, 0]) crystal(ctx, lean * 40, y, 60 * s * (1 - Math.abs(lean) * 0.6), lighten(color, 0.1), lean);
            } else {
                // Chains.
                ctx.strokeStyle = lighten(color, 0.14); ctx.lineWidth = 2.5;
                const drop = H * (0.1 + noise(i, 2) * 0.2);
                for (let d = 0; d < drop; d += 11) { ellipse(ctx, 0, d, d % 22 ? 2 : 4.5, 7); ctx.stroke(); }
            }
        });
    }
}

// Fireflies, spores, bubbles, snow or embers drifting through the air.
function drawMotes(ctx, theme, camera, width, height, time) {
    const rise = { moss: -0.12, fungus: 0.22, works: -0.35, crystal: 0.4, keep: -0.5 }[theme.id];
    const count = Math.round(width * height / 17000);
    for (let i = 0; i < count; i++) {
        const depth = 0.3 + noise(i, 1) * 0.5;
        const x = wrap(noise(i, 2) * width + Math.sin(time * 0.008 + i) * 26 - camera.x * depth, width + 40) - 20;
        const y = wrap(noise(i, 3) * height + time * rise * depth - camera.y * depth, height + 40) - 20;
        const pulse = 0.55 + Math.sin(time * 0.04 + i * 2.1) * 0.45, size = 1 + noise(i, 4) * 1.5;
        ctx.globalAlpha = 0.25 + pulse * 0.6;
        ctx.fillStyle = theme.mote;
        ellipse(ctx, x, y, size, size); ctx.fill();
        if (i % 3 === 0) glow(ctx, x, y, size * 7, theme.mote, 0.7);
    }
    ctx.globalAlpha = 1;
}
const wrap = (value, size) => ((value % size) + size) % size;
