import { mix, light, dark, fade, random, gradient, radial, shape, noise, texture, rgb, glow, surface } from './paint.mjs';

// Each world has a still picture, painted once, and a few moving parts drawn every frame.
// Both use arena units; the bricks hang over the upper half, so that part stays calm and dark.
const W = 800;
const add = (g, draw) => { g.save(); g.globalCompositeOperation = 'lighter'; draw(); g.restore(); };

function clouds(g, H, seed, color, { scale = 3, low = .45, high = .8, alpha = .5, top = 0, bottom = 1, stretch = 1 } = {}) {
    const n = noise(seed), [r, gr, b] = rgb(color), ratio = H / W;
    const image = texture(200, Math.round(200 * ratio), (x, y) => {
        const warp = n(x * scale + 5, y * scale * ratio, 3);
        const v = n(x * scale + warp * 1.6, y * scale * ratio * stretch + warp, 5);
        const edge = Math.min(1, Math.max(0, (y - top) / .15)) * Math.min(1, Math.max(0, (bottom - y) / .15));
        return [r, gr, b, alpha * edge * Math.max(0, Math.min(1, (v - low) / (high - low)))];
    });
    g.drawImage(image, 0, 0, W, H);
}
function stars(g, H, r, count, limit = 1) {
    for (let i = 0; i < count; i++) {
        const x = r() * W, y = r() * H * limit, size = .5 + r() ** 4 * 1.6;
        g.globalAlpha = .25 + r() * .7;
        g.fillStyle = ['#ffffff', '#cfe4ff', '#ffe6cf'][Math.floor(r() * 3)];
        g.beginPath(); g.arc(x, y, size, 0, 7); g.fill();
        if (size > 1.5) add(g, () => glow(g, x, y, size * 6, '#bcd8ff', .5));
    }
    g.globalAlpha = 1;
}
// Mirror what is already painted above the line y into the area below it.
function reflect(g, H, y, strength, tint) {
    const scale = g.canvas.width / W, depth = H - y;
    const copy = surface(W / 2, depth / 2), c = copy.getContext('2d');
    c.translate(0, copy.height); c.scale(1, -1);
    c.drawImage(g.canvas, 0, (y - depth * 1.5) * scale, W * scale, depth * 1.5 * scale, 0, 0, copy.width, copy.height);
    g.fillStyle = tint; g.fillRect(0, y, W, depth);
    g.globalAlpha = strength;
    const r = random(3);
    for (let row = 0; row < depth; row += 2) {
        const wave = Math.sin(row * .55) * (1 + row / depth * 5) + (r() - .5) * 3;
        g.drawImage(copy, 0, row / 2, copy.width, 1, wave, y + row, W, 2.2);
    }
    g.globalAlpha = 1;
}
function vignette(g, H, color) {
    g.fillStyle = gradient(g, 0, 0, 0, H * .5, [0, fade(color, .62)], [.75, fade(color, .3)], [1, fade(color, 0)]);
    g.fillRect(0, 0, W, H * .5);
    const r = Math.hypot(W, H) * .62;
    g.save(); g.translate(W / 2, H * .55); g.fillStyle = radial(g, 0, 0, r, [0, fade(color, 0)], [.62, fade(color, 0)], [1, fade(color, .8)]);
    g.fillRect(-W / 2, -H * .55, W, H); g.restore();
}

// ── Neon City ─────────────────────────────────────────
function skyline(g, r, ground, low, high, front, haze, lit, signs) {
    for (let x = -30 - r() * 30; x < W + 20;) {
        const w = 34 + r() * 52, h = low + (high - low) * r() ** 1.4, y = ground - h;
        const body = gradient(g, 0, y, 0, ground, [0, front], [1, haze]);
        g.fillStyle = body;
        const style = r();
        if (style < .25) { shape(g, [[x, ground], [x, y + 20], [x + w * .3, y], [x + w, y + 8], [x + w, ground]]); g.fill(); }
        else {
            g.fillRect(x, y, w, h);
            if (style < .6) g.fillRect(x + w * .2, y - 14, w * .6, 15);
            if (style > .75) { g.fillRect(x + w * .48, y - 46, 2.5, 47); add(g, () => glow(g, x + w * .48 + 1, y - 46, 9, '#ff4a5e')); }
        }
        // Lit side edge gives the block some volume.
        g.fillStyle = fade(lit[0], .16); g.fillRect(x + w - 2, y + 9, 2, h);
        const cell = 5 + r() * 2.5, tone = lit[Math.floor(r() * lit.length)], density = .12 + r() * .4;
        for (let wy = y + 14; wy < ground - 6; wy += cell * 1.5) for (let wx = x + 5; wx < x + w - 7; wx += cell) {
            if (r() > density) continue;
            g.fillStyle = fade(r() < .8 ? tone : '#ffe9c0', .35 + r() * .6); g.fillRect(wx, wy, cell * .55, cell * .7);
        }
        if (signs && r() < signs) {
            const color = lit[Math.floor(r() * lit.length)], sh = Math.min(h * .55, 60 + r() * 70), sx = x + w * (r() < .5 ? .08 : .68), sy = y + 24;
            add(g, () => { glow(g, sx + 6, sy + sh / 2, sh * .9, color, .5); });
            g.fillStyle = dark(color, .78); g.fillRect(sx, sy, 13, sh);
            g.strokeStyle = light(color, .35); g.lineWidth = 1.5; g.strokeRect(sx, sy, 13, sh);
            g.fillStyle = light(color, .6);
            for (let k = sy + 6; k < sy + sh - 9; k += 12) {
                g.fillRect(sx + 3, k, 7, 1.8); if (r() < .7) g.fillRect(sx + 3, k + 3.4, 1.8, 4); if (r() < .7) g.fillRect(sx + 8, k + 3.4, 1.8, 4); if (r() < .5) g.fillRect(sx + 3, k + 6.4, 7, 1.6);
            }
        }
        x += w + (r() < .2 ? 8 : -1);
    }
}
function city(g, H) {
    const r = random(21), ground = H * .9;
    g.fillStyle = gradient(g, 0, 0, 0, ground, [0, '#070619'], [.4, '#15103c'], [.68, '#46186a'], [.86, '#a42c78'], [1, '#ff7a6b']);
    g.fillRect(0, 0, W, H);
    stars(g, H, r, 90, .5);
    const mx = 585, my = ground - H * .33, mr = Math.min(118, H * .13);
    add(g, () => glow(g, mx, my, mr * 2.6, '#ff6fb0', .55));
    g.fillStyle = gradient(g, 0, my - mr, 0, my + mr, [0, '#ffe7c9'], [.5, '#ff9fae'], [1, '#d2408f']);
    g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.save(); g.clip(); clouds(g, H, 9, '#8c2f7c', { scale: 9, alpha: .5, low: .5, high: .7 }); g.restore();
    clouds(g, H, 4, '#ff5fa8', { scale: 2.5, alpha: .38, top: .3, bottom: .95, stretch: 2.6 });
    clouds(g, H, 14, '#2b3fae', { scale: 2, alpha: .35, bottom: .7, stretch: 2 });
    skyline(g, r, ground, H * .14, H * .36, '#33175e', '#a8397f', ['#ff9fce', '#a98bff']);
    g.fillStyle = gradient(g, 0, ground - H * .25, 0, ground, [0, '#ff5fa800'], [1, '#ff5fa855']); g.fillRect(0, 0, W, ground);
    skyline(g, r, ground, H * .08, H * .27, '#190f3f', '#571f68', ['#4fe3ff', '#ff6fb8', '#ffc46b'], .25);
    g.fillStyle = gradient(g, 0, ground - H * .16, 0, ground, [0, '#35a6ff00'], [1, '#6b4dff4d']); g.fillRect(0, 0, W, ground);
    skyline(g, r, ground, H * .03, H * .17, '#080618', '#1b0f38', ['#3df0ff', '#ff4fa8', '#ffb64a', '#7dffb0'], .55);
    reflect(g, H, ground, .62, '#0a0620');
    g.fillStyle = gradient(g, 0, ground - 3, 0, ground + 8, [0, '#ffffff00'], [.4, '#ff9fd066'], [1, '#ffffff00']); g.fillRect(0, ground - 3, W, 11);
}
function cityLive(g, H, t) {
    const ground = H * .9;
    add(g, () => {
        // Traffic in the air.
        for (let i = 0; i < 9; i++) {
            const dir = i % 2 ? 1 : -1, speed = 26 + i * 7 % 31, x = ((i * 173 + t * speed) % (W + 80)) - 40;
            const px = dir > 0 ? x : W - x, y = ground - H * (.1 + (i * 37 % 17) / 100) + Math.sin(t + i) * 2;
            glow(g, px, y, 7, dir > 0 ? '#ff4a5e' : '#fff2cf', .95); glow(g, px + dir * 7, y, 5, dir > 0 ? '#fff2cf' : '#ff4a5e', .8);
        }
        g.strokeStyle = '#9fd8ff'; g.lineWidth = 1;
        for (let layer = 0; layer < 2; layer++) {
            g.globalAlpha = .1 + layer * .08; g.beginPath();
            for (let i = 0; i < 34; i++) {
                const y = (i * 97 + t * (620 + layer * 260)) % (H + 60) - 40, x = (i * 61.7 + layer * 31 - y * .09 + 900) % W;
                g.moveTo(x, y); g.lineTo(x - 3, y + 22 + layer * 12);
            }
            g.stroke();
        }
    });
}

// ── Sunken Reef ───────────────────────────────────────
function coral(g, r, x, y, size, color) {
    const branch = (bx, by, angle, length, width, depth) => {
        const ex = bx + Math.cos(angle) * length, ey = by + Math.sin(angle) * length;
        g.strokeStyle = mix(dark(color, .72), color, 1 - depth / 6); g.lineWidth = width; g.lineCap = 'round';
        g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo((bx + ex) / 2 + (r() - .5) * 8, (by + ey) / 2, ex, ey); g.stroke();
        if (!depth) { g.fillStyle = light(color, .45); g.beginPath(); g.arc(ex, ey, width * .9, 0, 7); g.fill(); return; }
        for (const turn of [-.42, .38]) branch(ex, ey, angle + turn + (r() - .5) * .35, length * (.68 + r() * .16), width * .72, depth - 1);
    };
    add(g, () => glow(g, x, y - size * .5, size * 1.4, color, .22));
    branch(x, y, -Math.PI / 2 + (r() - .5) * .3, size * .32, size * .075, 5);
}
function column(g, x, base, w, h, color, broken) {
    g.fillStyle = gradient(g, x, 0, x + w, 0, [0, dark(color, .45)], [.3, light(color, .1)], [1, dark(color, .55)]);
    g.fillRect(x, base - h, w, h);
    g.strokeStyle = fade('#000000', .18); g.lineWidth = 1.5;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x + w * i / 5, base - h); g.lineTo(x + w * i / 5, base); g.stroke(); }
    if (broken) { g.fillStyle = color; shape(g, [[x, base - h + 1], [x + w * .2, base - h - 12], [x + w * .5, base - h - 3], [x + w * .8, base - h - 17], [x + w, base - h + 1]]); g.fill(); }
    else { g.fillStyle = light(color, .12); g.fillRect(x - 6, base - h - 9, w + 12, 10); }
}
function reef(g, H) {
    const r = random(8), floor = H * .93;
    g.fillStyle = gradient(g, 0, 0, 0, H, [0, '#0e5c78'], [.28, '#084564'], [.62, '#05304c'], [1, '#031a2c']);
    g.fillRect(0, 0, W, H);
    clouds(g, H, 12, '#1fb6b8', { scale: 2.4, alpha: .3, stretch: 1.5 });
    add(g, () => {
        for (let i = 0; i < 9; i++) {
            const x = -60 + i * 105 + r() * 50, w = 18 + r() * 46, lean = 120 + r() * 120;
            g.fillStyle = gradient(g, 0, 0, 0, H * .85, [0, fade('#9ffff0', .2)], [.6, fade('#4fd8e0', .07)], [1, fade('#4fd8e0', 0)]);
            // Nested beams give the light soft edges.
            g.globalAlpha = .26;
            for (let k = 0; k < 5; k++) { const e = w * (k * .17 - .3); shape(g, [[x + e, -5], [x + w - e, -5], [x + w * 2.3 + lean - e * 2.2, H * .85], [x + lean + e * 2.2, H * .85]]); g.fill(); }
            g.globalAlpha = 1;
        }
    });
    // A drowned temple in the distance.
    const far = '#0e5a70', u = Math.min(1.25, H / 900);
    g.fillStyle = gradient(g, 0, floor - 250 * u, 0, floor, [0, far], [1, '#08405a']);
    for (let i = 0; i < 5; i++) column(g, 300 + i * 62, floor, 24, (i === 3 ? 105 : 178) * u, far, i === 3);
    g.fillStyle = mix(far, '#0a4058', .2); g.fillRect(286, floor - 205 * u, 172, 20 * u);
    shape(g, [[280, floor - 204 * u], [372, floor - 246 * u], [464, floor - 204 * u]]); g.fill();
    g.fillStyle = gradient(g, 0, floor - 280 * u, 0, floor, [0, '#0a4d6800'], [1, '#0a4d68cc']); g.fillRect(0, floor - 280 * u, W, 280 * u);
    // Layered rocks.
    const n = noise(31);
    [[.17, '#08415a', 2.2], [.1, '#05293f', 3.4], [.045, '#021420', 5]].forEach(([height, color, rough], layer) => {
        const points = [[0, H]];
        for (let x = 0; x <= W; x += 8) {
            const edge = Math.abs(x / W - .5) * 2;
            points.push([x, H - H * height * (.35 + edge ** 1.6 * .9) - (n(x / W * rough * 2 + layer * 9, layer, 5) - .4) * H * .13]);
        }
        points.push([W, H]);
        g.fillStyle = gradient(g, 0, H * (1 - height * 1.8), 0, H, [0, light(color, .12)], [.5, color], [1, dark(color, .5)]); shape(g, points); g.fill();
        g.strokeStyle = fade('#6ff5e6', .16); g.lineWidth = 2; g.beginPath(); points.slice(1, -1).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
        if (layer === 0) return;
        const hues = ['#ff6f7d', '#ff9d5c', '#c77bff', '#ff5fae', '#5ff0c0'];
        for (let i = 0; i < 6 + layer * 2; i++) {
            const side = i % 2, x = side ? W - r() * 270 : r() * 270, point = points[1 + Math.min(100, Math.round(x / 8))];
            coral(g, r, x, point[1] + 8, (40 + r() * 60) * (layer === 1 ? .8 : 1.25) * u, mix(hues[i % 5], color, layer === 1 ? .45 : .12));
        }
    });
}
function reefLive(g, H, t) {
    add(g, () => {
        for (let i = 0; i < 24; i++) {
            const y = H - (i * 83 + t * (22 + i % 5 * 9)) % (H + 40), x = (i * 131) % W + Math.sin(t * 1.3 + i * 2) * 9, s = 1.5 + i % 4 * 1.3;
            g.globalAlpha = .4; g.strokeStyle = '#baffff'; g.lineWidth = .9; g.beginPath(); g.arc(x, y, s, 0, 7); g.stroke();
            g.fillStyle = '#eaffff'; g.beginPath(); g.arc(x - s * .35, y - s * .35, s * .25, 0, 7); g.fill();
        }
        g.globalAlpha = 1;
        [['#ff8ad8', .58, 110, 23], ['#7fd8ff', .7, 690, 17], ['#b8a0ff', .5, 560, 12]].forEach(([color, at, x0, s], i) => {
            const pulse = Math.sin(t * 1.7 + i * 2), x = x0 + Math.sin(t * .21 + i) * 46, y = H * at + Math.sin(t * .33 + i * 3) * 34, w = s * (1 + pulse * .12), h = s * (1 - pulse * .14);
            glow(g, x, y, s * 3, color, .35);
            g.strokeStyle = fade(color, .4); g.lineWidth = 1.3;
            for (let k = -3; k <= 3; k++) { g.beginPath(); for (let j = 0; j <= 7; j++) { const py = y + 2 + j * s * .42, px = x + k * w * .26 + Math.sin(t * 2 - j * .6 + k) * j * .9; j ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
            g.fillStyle = radial(g, x, y - h * .3, w, [0, fade(light(color, .6), .55)], [.7, fade(color, .3)], [1, fade(light(color, .5), .6)]);
            g.beginPath(); g.moveTo(x - w, y + 3); g.bezierCurveTo(x - w, y - h * 1.35, x + w, y - h * 1.35, x + w, y + 3); g.quadraticCurveTo(x, y - 4, x - w, y + 3); g.fill();
        });
    });
}

// ── Ember Forge ───────────────────────────────────────
function basalt(g, r, H, { from, to, low, high, color, rim, hanging, center }) {
    for (let x = from; x < to;) {
        const w = 17 + r() * 15, side = Math.abs(x + w / 2 - W / 2) / (W / 2), h = (low + (high - low) * r()) * (center + (1 - center) * side ** 1.5);
        const y = hanging ? 0 : H - h, tip = w * .32;
        const face = (a, b, tone) => { shape(g, hanging ? [[a, 0], [b, 0], [b, h - tip * r()], [a, h - tip * r()]] : [[a, H], [b, H], [b, y + tip * .3], [a, y + tip * .3]]); g.fillStyle = tone; g.fill(); };
        const glowAt = hanging ? [[0, color], [.6, color], [1, mix(color, rim, .25)]] : [[0, mix(color, rim, .1)], [.6, mix(color, rim, .18)], [1, mix(color, rim, .6)]];
        face(x, x + w * .38, gradient(g, 0, y, 0, y + h, ...glowAt.map(([a, c]) => [a, dark(c, .35)])));
        face(x + w * .36, x + w, gradient(g, 0, y, 0, y + h, ...glowAt));
        if (!hanging) { g.fillStyle = mix(color, rim, .34); shape(g, [[x, y + tip * .3], [x + w * .3, y - tip * .3], [x + w * .8, y - tip * .2], [x + w, y + tip * .3], [x + w * .4, y + tip * .7]]); g.fill(); }
        g.strokeStyle = fade('#000000', .4); g.lineWidth = 1; g.beginPath(); g.moveTo(x + w * .37, y); g.lineTo(x + w * .37, y + h); g.stroke();
        x += w - 1;
    }
}
function forge(g, H) {
    const r = random(5), shore = H * .87;
    g.fillStyle = gradient(g, 0, 0, 0, shore, [0, '#160708'], [.45, '#3a0d0c'], [.78, '#8c240e'], [1, '#ff8a2e']);
    g.fillRect(0, 0, W, H);
    clouds(g, H, 6, '#ff5a22', { scale: 2.3, alpha: .42, low: .42, top: .25, bottom: 1, stretch: 1.3 });
    clouds(g, H, 16, '#0c0405', { scale: 3, alpha: .75, low: .45, high: .75, bottom: .85 });
    add(g, () => glow(g, 400, shore, 430, '#ff7a24', .6));
    basalt(g, r, shore + 6, { from: -10, to: W, low: H * .1, high: H * .3, color: '#4b150f', rim: '#ff7a2a', center: .25 });
    // Lava falls.
    const n = noise(44);
    for (const [x, w, top] of [[168, 30, .46], [618, 42, .4]]) {
        const y = H * top, h = shore - y;
        // The cliff it pours from.
        for (let k = 0; k < 7; k++) {
            const cw = 21, cx = x + w / 2 + (k - 3.5) * cw, cy = y - 16 + Math.abs(k - 3) ** 1.7 * 13 + r() * 16;
            g.fillStyle = gradient(g, 0, cy, 0, shore, [0, '#3c120e'], [.5, '#5a1a10'], [1, '#a8401a']); shape(g, [[cx, shore], [cx, cy + 5], [cx + 6, cy], [cx + cw, cy + 6], [cx + cw, shore]]); g.fill();
            g.fillStyle = '#00000038'; g.fillRect(cx, cy + 6, 6, shore - cy);
        }
        add(g, () => { for (let k = 0; k < 7; k++) glow(g, x + w / 2, y + h * k / 6, w * 2.6, '#ff6a1c', .3); });
        g.drawImage(texture(24, 120, (u, v) => {
            const s = n(u * 5, v * 2.2 + Math.sin(u * 9) * .2, 4), e = Math.min(1, Math.sin(u * Math.PI) * 2.4), c = rgb(mix(mix('#c02a08', '#ff9a24', Math.min(1, s * 1.7)), '#fff3b8', Math.max(0, s * 2.6 - 1.25)));
            return [...c, e * Math.min(1, v * 12)];
        }), x, y, w, h);
    }
    basalt(g, r, shore + 12, { from: -10, to: W, low: H * .03, high: H * .2, color: '#26090a', rim: '#ff5a1c', center: .1 });
    // The lake: dark crust with bright cracks, flattened towards the far shore.
    g.drawImage(texture(260, 90, (u, v) => {
        const depth = 1 / (1.12 - v * .86), px = (u - .5) * 9 / depth * 2.2, py = 9 / (v + .22);
        const a = Math.abs(n(px + 30, py + 3, 4) - .5) * 2, crack = Math.max(0, 1 - a * 5.5);
        const c = rgb(crack > .5 ? mix('#ff8a1f', '#fff0a8', (crack - .5) * 2) : mix(mix('#5c1408', '#2a0907', v), '#ff7a1a', crack * 2));
        return [...c, 1];
    }), 0, shore, W, H - shore);
    g.fillStyle = gradient(g, 0, shore - 14, 0, shore + 26, [0, '#ffb04800'], [.4, '#ffd07acc'], [1, '#ff8a2e00']); g.fillRect(0, shore - 14, W, 40);
    basalt(g, r, H, { from: -14, to: 150, low: H * .05, high: H * .16, color: '#120507', rim: '#c23a12', center: .2 });
    basalt(g, r, H, { from: 650, to: W, low: H * .05, high: H * .16, color: '#120507', rim: '#c23a12', center: .2 });
    basalt(g, r, H, { from: -14, to: W, low: 8, high: H * .1, color: '#0d0506', rim: '#7c2410', hanging: true, center: .12 });
}
function forgeLive(g, H, t) {
    add(g, () => {
        const pulse = .5 + Math.sin(t * .9) * .5;
        glow(g, 400, H * .9, 460, '#ff6a1c', .1 + pulse * .12);
        glow(g, 183, H * .86, 110, '#ffb648', .25 + Math.sin(t * 5) * .05); glow(g, 639, H * .86, 130, '#ffb648', .28 + Math.sin(t * 4 + 1) * .05);
        for (let i = 0; i < 46; i++) {
            const life = (i * .618 + t * (.05 + i % 7 * .012)) % 1, y = H * (1 - life * 1.02), x = (i * 149) % W + Math.sin(t * .8 + i * 1.7) * 26 + Math.sin(t * 2.3 + i) * 6;
            glow(g, x, y, 2.5 + i % 4 * 1.6, i % 3 ? '#ff8a2e' : '#ffd879', Math.sin(life * Math.PI) * (.6 + .4 * Math.sin(t * 9 + i * 4)));
        }
    });
}

// ── Aurora Ice ────────────────────────────────────────
function peaks(g, r, base, low, high, sunny, shade, haze, step) {
    for (let x = -80; x < W + 80; x += step * (.55 + r() * .5)) {
        const h = low + (high - low) * r(), w = h * (.85 + r() * .4), top = base - h, lean = (r() - .5) * w * .2, rough = [];
        for (let i = 0; i <= 8; i++) rough.push([x + lean * (1 - i / 8) + (i ? (r() - .5) * w * .13 : 0) + w * .05 * i, top + h * i / 8]);
        g.fillStyle = gradient(g, 0, top, 0, base, [0, sunny], [.55, mix(sunny, shade, .55)], [1, haze]);
        shape(g, [[x - w * .75, base], [x - w * .42, base - h * .38], [x - w * .3, base - h * .5], [x - w * .12, base - h * .83], rough[0], ...rough.slice(1)]); g.fill();
        g.fillStyle = gradient(g, 0, top, 0, base, [0, shade], [1, haze]);
        shape(g, [...rough, [x + w * .8, base], [x + w * .5, base - h * .4], [x + w * .33, base - h * .52], [x + w * .14, base - h * .82]]); g.fill();
        // Ridges catching the light.
        g.strokeStyle = fade(light(sunny, .5), .35); g.lineWidth = 1.2;
        for (let k = 0; k < 4; k++) { const sx = x - w * (.06 + k * .12), sy = top + h * (.2 + k * .17); g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - w * .08, sy + h * .12); g.lineTo(sx - w * .05, sy + h * .22); g.stroke(); }
    }
}
function crystal(g, x, y, w, h, lean, color) {
    const tx = x + lean, ty = y - h;
    shape(g, [[x - w / 2, y], [x - w * .42 + lean * .7, y - h * .78], [tx, ty], [x + lean * .8, y - h * .7], [x, y]]); g.fillStyle = gradient(g, 0, ty, 0, y, [0, light(color, .65)], [.5, color], [1, dark(color, .6)]); g.fill();
    shape(g, [[x, y], [x + lean * .8, y - h * .7], [tx, ty], [x + w * .45 + lean * .7, y - h * .74], [x + w / 2, y]]); g.fillStyle = gradient(g, 0, ty, 0, y, [0, color], [.6, dark(color, .5)], [1, dark(color, .8)]); g.fill();
    g.strokeStyle = fade('#ffffff', .5); g.lineWidth = 1; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x + lean * .8, y - h * .7); g.lineTo(x, y); g.stroke();
}
function ice(g, H) {
    const r = random(77), shore = H * .88;
    g.fillStyle = gradient(g, 0, 0, 0, shore, [0, '#050a26'], [.45, '#0c2456'], [.78, '#22609a'], [1, '#8fd6e8']);
    g.fillRect(0, 0, W, H);
    stars(g, H, r, 190, .68);
    clouds(g, H, 19, '#2be0a0', { scale: 1.6, alpha: .34, low: .45, high: .8, top: .05, bottom: .7, stretch: .5 });
    clouds(g, H, 23, '#8a5cff', { scale: 1.8, alpha: .3, low: .5, high: .8, bottom: .55, stretch: .5 });
    peaks(g, r, shore, H * .14, H * .3, '#7fb2d8', '#34659c', '#79bfdb', 150);
    g.fillStyle = gradient(g, 0, shore - H * .2, 0, shore, [0, '#9fe6ef00'], [1, '#9fe6ef66']); g.fillRect(0, shore - H * .2, W, H * .2);
    peaks(g, r, shore, H * .07, H * .2, '#b9dcf2', '#2c5690', '#4d94bd', 130);
    peaks(g, r, shore + 4, H * .02, H * .1, '#dff4ff', '#1d3f78', '#2d6c9c', 90);
    reflect(g, H, shore, .6, '#0d3357');
    g.fillStyle = gradient(g, 0, shore - 4, 0, shore + 10, [0, '#ffffff00'], [.4, '#d8ffff99'], [1, '#ffffff00']); g.fillRect(0, shore - 4, W, 14);
    for (let i = 0; i < 26; i++) {
        const side = i % 2, d = r() ** 1.5, x = side ? W - d * 190 : d * 190, h = H * (.05 + .13 * r() * (1 - d * .7));
        crystal(g, x, H + 6, 16 + r() * 20, h, (side ? -1 : 1) * r() * 26, ['#5fc8f0', '#3f9be0', '#7fe8e8', '#7a9cff'][i % 4]);
    }
}
let ribbon;
function iceLive(g, H, t) {
    if (!ribbon) {
        ribbon = ['#3dffb0', '#58d8ff', '#a86bff'].map(color => {
            const s = surface(8, 128), c = s.getContext('2d');
            c.fillStyle = gradient(c, 0, 0, 0, 128, [0, fade(color, 0)], [.6, fade(color, .32)], [.88, fade(light(color, .4), .75)], [1, fade(color, 0)]); c.fillRect(0, 0, 8, 128);
            return s;
        });
    }
    add(g, () => {
        for (let band = 0; band < 3; band++) for (let i = 0; i < 58; i++) {
            const u = i / 57, x = u * (W + 60) - 30, wave = Math.sin(u * 7 + t * .22 + band * 2) + Math.sin(u * 15 - t * .31 + band) * .4;
            const y = H * (.38 + band * .07) + wave * H * .05, h = H * (.2 + .07 * Math.sin(u * 22 + t * .9 + band * 3));
            g.globalAlpha = .3 * (.55 + .45 * Math.sin(u * 11 - t * .5 + band * 1.7));
            g.drawImage(ribbon[band], x + wave * 12, y - h, 17, h);
        }
        g.globalAlpha = 1; g.fillStyle = '#ffffff';
        for (let i = 0; i < 60; i++) {
            const y = (i * 71 + t * (16 + i % 6 * 8)) % (H + 20) - 10, x = (i * 113 + Math.sin(t * .6 + i) * 22 + W) % W;
            g.globalAlpha = .25 + i % 4 * .13; g.beginPath(); g.arc(x, y, .8 + i % 5 * .42, 0, 7); g.fill();
        }
    });
}

// ── Deep Void ─────────────────────────────────────────
function voidSpace(g, H, bossFight) {
    const r = random(99), n = noise(61), ratio = H / W;
    g.fillStyle = '#05020f'; g.fillRect(0, 0, W, H);
    g.drawImage(texture(240, Math.round(240 * ratio), (x, y) => {
        const px = x * 2.6, py = y * 2.6 * ratio, a = n(px, py, 4), b = n(px + a * 2.4 + 4, py + a * 1.8 + 7, 5), c = n(px * 1.7 + b * 2, py * 1.7 - a + 20, 5);
        const body = Math.max(0, b * 1.9 - .72), fire = Math.max(0, c * 2.1 - .95) * body, dust = Math.max(0, 1 - Math.abs(c - .5) * 9) * .25;
        return [14 + body * 88 + fire * 220 - dust * 50, 5 + body * 26 + fire * 90 - dust * 26, 30 + body * 145 + fire * 105 - dust * 50, 1];
    }), 0, 0, W, H);
    stars(g, H, r, 260);
    // A ringed planet rising from the lower corner.
    const R = Math.min(210, H * .19), px = 150, py = H - R * .62;
    const ring = (from, to) => {
        g.save(); g.translate(px, py); g.rotate(-.34); g.scale(1, .24);
        for (let i = 0; i < 26; i++) {
            const k = i / 25, rr = R * (1.36 + k * .82), a = (.2 + .6 * n(k * 9, 3, 3)) * (k > .55 && k < .63 ? .12 : 1);
            g.strokeStyle = fade(mix('#ffd9a0', '#c583ff', k), a); g.lineWidth = R * .036; g.beginPath(); g.arc(0, 0, rr, from, to); g.stroke();
        }
        g.restore();
    };
    add(g, () => glow(g, px, py, R * 1.9, '#9a5cff', .4));
    ring(Math.PI, Math.PI * 2);
    g.save(); g.beginPath(); g.arc(px, py, R, 0, 7); g.clip();
    g.translate(px, py); g.rotate(-.34);
    g.drawImage(texture(120, 120, (x, y) => {
        const v = n(x * 2 + 3, y * 9 + n(x * 4, y * 5, 3) * 1.7, 4);
        return [...rgb(mix(mix('#4a1e7c', '#d0589c', Math.min(1, v * 1.5)), '#ffd59a', Math.max(0, v * 2.6 - 1.35))), 1];
    }), -R, -R, R * 2, R * 2);
    g.restore();
    g.fillStyle = (() => { const s = g.createRadialGradient(px + R * .5, py - R * .55, R * .1, px + R * .2, py - R * .2, R * 1.35); s.addColorStop(0, '#ffffff26'); s.addColorStop(.35, '#05020f00'); s.addColorStop(.8, '#05020fd9'); s.addColorStop(1, '#05020ff5'); return s; })();
    g.beginPath(); g.arc(px, py, R + .7, 0, 7); g.fill();
    g.strokeStyle = '#ffc9f0'; g.globalAlpha = .55; g.lineWidth = 1.6; g.beginPath(); g.arc(px, py, R, -1.75, .25); g.stroke(); g.globalAlpha = 1;
    ring(0, Math.PI);
    // A black hole far away, unless the boss is one.
    if (bossFight) return;
    const bx = 628, by = H * .62, b = Math.min(46, H * .05);
    add(g, () => { glow(g, bx, by, b * 4.2, '#ff8a4a', .45); glow(g, bx, by, b * 2.3, '#ffd59a', .6); });
    g.save(); g.translate(bx, by); g.rotate(.22);
    const disc = (from, to) => { for (let i = 0; i < 12; i++) { g.strokeStyle = fade(mix('#fff6d8', '#ff5a3c', i / 11), .75 - i * .05); g.lineWidth = b * .1; g.beginPath(); g.ellipse(0, 0, b * (1.25 + i * .13), b * (.2 + i * .03), 0, from, to); g.stroke(); } };
    disc(Math.PI, Math.PI * 2);
    g.fillStyle = '#020006'; g.beginPath(); g.arc(0, 0, b, 0, 7); g.fill();
    g.strokeStyle = '#ffe9b8'; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, b * 1.04, 0, 7); g.stroke();
    disc(0, Math.PI); g.restore();
}
function voidLive(g, H, t) {
    add(g, () => {
        for (let i = 0; i < 26; i++) { const a = Math.max(0, Math.sin(t * (.6 + i % 5 * .2) + i * 2.4)); glow(g, (i * 211) % W, (i * 137.5 * H / 560) % (H * .9), 4 + i % 3 * 3, i % 2 ? '#cfe0ff' : '#ffc9f5', a * .9); }
        glow(g, 628, H * .62, 120, '#ffb06a', .12 + Math.sin(t * 1.4) * .06);
        const k = t % 7;
        if (k < .9) { const x = 760 - k * 620, y = H * .18 + k * 260; for (let i = 0; i < 12; i++) glow(g, x + i * 7, y - i * 2.9, 7 - i * .45, '#dff2ff', (1 - i / 12) * (1 - k / .9)); }
    });
    for (let i = 0; i < 6; i++) {
        const x = (i * 167 + t * (4 + i * 1.5)) % (W + 80) - 40, y = H * (.52 + (i * 29 % 40) / 100), s = 4 + i * 7 % 9;
        g.save(); g.translate(x, y); g.rotate(t * .15 * (i % 2 ? 1 : -1) + i);
        g.fillStyle = gradient(g, -s, -s, s, s, [0, '#8a76a8'], [.5, '#3c2f58'], [1, '#150d26']);
        shape(g, [[-s, -s * .3], [-s * .4, -s], [s * .5, -s * .8], [s, 0], [s * .5, s * .8], [-s * .5, s * .7]]); g.fill(); g.restore();
    }
}

const BACKDROPS = { city: [city, cityLive], reef: [reef, reefLive], forge: [forge, forgeLive], ice: [ice, iceLive], void: [voidSpace, voidLive] };
export function paintBackdrop(world, height, scale, bossFight = false) {
    const canvas = surface(W * scale, height * scale), g = canvas.getContext('2d');
    g.setTransform(canvas.width / W, 0, 0, canvas.height / height, 0, 0);
    BACKDROPS[world.id][0](g, height, bossFight);
    vignette(g, height, world.deep);
    return canvas;
}
export const animateBackdrop = (world, g, height, time) => BACKDROPS[world.id][1](g, height, time);
