import { mix, light, dark, fade, random, gradient, radial, noise, cells, texture, rgb, glow, surface } from './paint.mjs?v=stage-3';

// The court is a sheet of glass and each arena is what lies below it, seen from
// straight above. Nothing has an "up", so a turned court looks just as right.
// `paint` makes the still picture once; `live` draws its few moving parts.
export const W = 800, H = 580;
const add = (g, draw) => { g.save(); g.globalCompositeOperation = 'lighter'; draw(); g.restore(); };
const clamp = (v, low = 0, high = 1) => Math.max(low, Math.min(high, v));
const smooth = (low, high, v) => { const t = clamp((v - low) / (high - low)); return t * t * (3 - 2 * t); };
const blend = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Colours along a ramp, from stops of [position, hex].
function ramp(...stops) {
    const list = stops.map(([at, color]) => [at, rgb(color)]);
    return t => {
        if (t <= list[0][0]) return list[0][1];
        for (let i = 1; i < list.length; i++) {
            if (t <= list[i][0]) return blend(list[i - 1][1], list[i][1], (t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]));
        }
        return list.at(-1)[1];
    };
}
function fill(g, detail, pixel) { g.drawImage(texture(W, H, detail, pixel), 0, 0, W, H); }

// ── Skyline: a city far below ─────────────────────────
const STREETS_X = [-8, 104, 196, 318, 400, 500, 612, 700, 808], STREETS_Y = [-6, 92, 186, 290, 392, 486, 586];
const CARS = Array.from({ length: 64 }, (_, i) => {
    const r = random(i + 400), along = r() < .55, lines = along ? STREETS_Y : STREETS_X;
    return { along, line: lines[1 + Math.floor(r() * (lines.length - 2))], dir: r() < .5 ? -1 : 1, start: r() * 900, speed: 14 + r() * 22 };
});
let openStreet = null;
function city(g, detail) {
    const r = random(77), haze = noise(5);
    fill(g, detail * .5, (x, y) => {
        const n = haze(x / 90, y / 90, 3), m = haze(x / 160 + 30, y / 160, 3);
        return blend(blend([20, 12, 46], [122, 28, 120], smooth(.35, .75, n)), [16, 86, 138], smooth(.45, .75, m) * .8);
    });
    // Lit roads with lamps and lane marks.
    for (const [lines, wide] of [[STREETS_Y, true], [STREETS_X, false]]) for (const at of lines) {
        g.fillStyle = '#0d0a20cc';
        wide ? g.fillRect(0, at - 11, W, 22) : g.fillRect(at - 11, 0, 22, H);
        g.fillStyle = '#ffd9a055';
        for (let k = 0; k < (wide ? W : H); k += 14) wide ? g.fillRect(k, at - .5, 7, 1) : g.fillRect(at - .5, k, 1, 7);
        add(g, () => {
            for (let k = 10; k < (wide ? W : H); k += 30) for (const side of [-11, 11]) {
                const tone = r() < .6 ? '#ffa45c' : '#ff5fb0';
                wide ? glow(g, k, at + side, 15, tone, .5) : glow(g, at + side, k, 15, tone, .5);
            }
        });
    }
    // Towers lean away from the middle, as they do when seen from above.
    const towers = [];
    for (let a = 0; a < STREETS_X.length - 1; a++) for (let b = 0; b < STREETS_Y.length - 1; b++) {
        const x0 = STREETS_X[a] + 15, x1 = STREETS_X[a + 1] - 15, y0 = STREETS_Y[b] + 15, y1 = STREETS_Y[b + 1] - 15;
        const nx = x1 - x0 > 82 ? 3 : 2, ny = 2;
        if (r() < .1) { towers.push({ park: true, x: x0, y: y0, w: x1 - x0, h: y1 - y0 }); continue; }
        for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
            const w = (x1 - x0) / nx, h = (y1 - y0) / ny, pad = 1.5 + r() * 3;
            towers.push({ x: x0 + i * w + pad, y: y0 + j * h + pad, w: w - pad * 2, h: h - pad * 2, tall: .03 + r() ** 2.2 * .25 });
        }
    }
    const far = t => Math.hypot(t.x + t.w / 2 - W / 2, t.y + t.h / 2 - H / 2);
    towers.sort((a, b) => far(b) - far(a));
    const street = surface(W / 2, H / 2), mask = street.getContext('2d', { willReadFrequently: true });
    mask.scale(.5, .5); mask.fillRect(0, 0, W, H); mask.globalCompositeOperation = 'destination-out';
    const lamps = ['#ffd58a', '#7fe9ff', '#ff8fd0', '#b9a2ff'];
    for (const t of towers) {
        if (t.park) {
            g.fillStyle = gradient(g, t.x, t.y, t.x + t.w, t.y + t.h, [0, '#123f3a'], [1, '#0b2a33']); g.fillRect(t.x, t.y, t.w, t.h);
            for (let i = 0; i < 26; i++) {
                const x = t.x + r() * t.w, y = t.y + r() * t.h, s = 3 + r() * 5;
                g.fillStyle = mix('#0c3b34', '#3fbf86', r() * .7); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
                g.fillStyle = '#a8ffd02a'; g.beginPath(); g.arc(x - s * .25, y - s * .25, s * .5, 0, 7); g.fill();
            }
            add(g, () => glow(g, t.x + t.w / 2, t.y + t.h / 2, 26, '#7dffd0', .5));
            continue;
        }
        const up = (x, y) => [W / 2 + (x - W / 2) * (1 + t.tall), H / 2 + (y - H / 2) * (1 + t.tall)];
        const base = [[t.x, t.y], [t.x + t.w, t.y], [t.x + t.w, t.y + t.h], [t.x, t.y + t.h]], roof = base.map(([x, y]) => up(x, y));
        const tone = lamps[Math.floor(r() * 4)], hue = ['#231a4c', '#1b2452', '#34194e', '#172f4f'][Math.floor(r() * 4)];
        const outline = points => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
        for (let side = 0; side < 4; side++) {
            const next = (side + 1) % 4, a = base[side], b = base[next], c = roof[next], d = roof[side];
            outline([a, b, c, d]); g.fillStyle = gradient(g, ...a, ...d, [0, dark(hue, .55)], [1, light(hue, side % 2 ? .1 : .02)]); g.fill();
            mask.beginPath(); [a, b, c, d].forEach(([x, y], i) => i ? mask.lineTo(x, y) : mask.moveTo(x, y)); mask.fill();
            const long = Math.hypot(b[0] - a[0], b[1] - a[1]), high = Math.hypot(d[0] - a[0], d[1] - a[1]);
            const columns = Math.floor(long / 4.5), rows = Math.floor(high / 3.4);
            for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
                if (r() > .42) continue;
                const u = (i + .5) / columns, v = (j + .5) / rows;
                const x = (a[0] + (b[0] - a[0]) * u) * (1 - v) + (d[0] + (c[0] - d[0]) * u) * v;
                const y = (a[1] + (b[1] - a[1]) * u) * (1 - v) + (d[1] + (c[1] - d[1]) * u) * v;
                g.fillStyle = fade(r() < .75 ? tone : '#fff3d0', .35 + r() * .6); g.fillRect(x - 1, y - 1, 2, 1.8);
            }
        }
        const [x, y] = roof[0], w = roof[1][0] - x, h = roof[3][1] - y;
        mask.fillRect(x, y, w, h);
        g.fillStyle = gradient(g, x, y, x + w, y + h, [0, light(hue, .16 + t.tall * .5)], [1, hue]); g.fillRect(x, y, w, h);
        g.strokeStyle = fade(light(hue, .5), .5); g.lineWidth = .8; g.strokeRect(x + 1.2, y + 1.2, w - 2.4, h - 2.4);
        const style = r();
        if (style < .08) {
            // Landing pad.
            const q = Math.min(w, h) * .32; g.strokeStyle = '#ffe08a'; g.lineWidth = 1.2; g.beginPath(); g.arc(x + w / 2, y + h / 2, q, 0, 7); g.stroke();
            g.fillStyle = '#ffe08a'; g.fillRect(x + w / 2 - q * .45, y + h / 2 - q * .5, q * .2, q); g.fillRect(x + w / 2 + q * .25, y + h / 2 - q * .5, q * .2, q); g.fillRect(x + w / 2 - q * .45, y + h / 2 - q * .1, q * .9, q * .2);
            add(g, () => { for (const [cx, cy] of roof) glow(g, cx, cy, 6, '#ff4a5e', .9); });
        } else if (style < .17) {
            g.fillStyle = '#39d6ff'; g.fillRect(x + w * .2, y + h * .2, w * .6, h * .45); g.fillStyle = '#c8faff'; g.fillRect(x + w * .24, y + h * .26, w * .3, 1.2);
            add(g, () => glow(g, x + w / 2, y + h * .42, w * .7, '#29bfff', .45));
        } else {
            for (let i = 0; i < 3; i++) {
                const bw = w * (.14 + r() * .2), bh = h * (.14 + r() * .2), bx = x + 3 + r() * (w - bw - 6), by = y + 3 + r() * (h - bh - 6);
                g.fillStyle = '#05041466'; g.fillRect(bx + 1.5, by + 1.5, bw, bh); g.fillStyle = light(hue, .3); g.fillRect(bx, by, bw, bh); g.fillStyle = light(hue, .12); g.fillRect(bx + 1, by + 1, bw - 2, bh - 2);
            }
            if (style > .72) {
                g.strokeStyle = light(tone, .35); g.lineWidth = 1.6; g.strokeRect(x + .8, y + .8, w - 1.6, h - 1.6);
                add(g, () => glow(g, x + w / 2, y + h / 2, Math.max(w, h) * .95, tone, .3));
            }
        }
    }
    if (detail >= .5 || !openStreet) openStreet = mask.getImageData(0, 0, W / 2, H / 2).data;
}
function cityLive(g, t) {
    add(g, () => {
        for (const car of CARS) {
            const size = car.along ? W : H, run = (car.start + t * car.speed) % (size + 40) - 20, at = car.dir > 0 ? run : size - run;
            const lane = car.line + car.dir * 5 * (car.along ? 1 : -1), x = car.along ? at : lane, y = car.along ? lane : at;
            if (x < 0 || y < 0 || x >= W || y >= H || !openStreet?.[(Math.floor(x / 2) + Math.floor(y / 2) * W / 2) * 4 + 3]) continue;
            const dx = car.along ? car.dir : 0, dy = car.along ? 0 : car.dir;
            glow(g, x + dx * 4, y + dy * 4, 7, '#fff3d6', .95); glow(g, x - dx * 3, y - dy * 3, 5, '#ff3b52', .9);
        }
    });
}

// ── Lagoon: shallow water over coral ──────────────────
function web(x, y, a, b) {
    const one = Math.abs(a(x / 46, y / 46, 2) - .5), two = Math.abs(b(x / 38 + 9, y / 38, 2) - .5);
    return Math.max(0, 1 - one * 16) ** 2 * .6 + Math.max(0, 1 - two * 18) ** 2 * .6;
}
function lagoon(g, detail) {
    const n = noise(31), a = noise(32), b = noise(33), r = random(34);
    const sea = ramp([0, '#03203f'], [.35, '#06587c'], [.55, '#0fa0ad'], [.72, '#5fd9c4'], [.86, '#e6e2b0'], [1, '#fff3cf']);
    const depth = (x, y) => clamp((n(x / 190 + n(x / 120, y / 120, 2) * .8, y / 190, 5) - .24) * 1.75);
    fill(g, detail, (x, y) => {
        const d = depth(x, y), c = sea(d), shine = web(x, y, a, b) * (30 + 70 * d), ripple = d > .8 ? (Math.sin(x * .5 + n(x / 20, y / 20, 2) * 14) * 7) : 0;
        return [c[0] + shine * .7 + ripple, c[1] + shine + ripple, c[2] + shine + ripple];
    });
    // Coral heads in clusters, where the water is neither deep nor dry.
    const tones = ['#ff6f91', '#ff9a5a', '#c77dff', '#ffd166', '#5ff0b0', '#ff5fc4'];
    for (let c = 0; c < 46; c++) {
        const cx = r() * W, cy = r() * H, d = depth(cx, cy), color = tones[Math.floor(r() * 6)], under = mix(color, '#0b6a86', .42 - d * .2);
        if (d < .3 || d > .8) continue;
        const size = 10 + r() * 16;
        for (let i = 0; i < 13; i++) {
            const q = r() * 6.3, s = Math.sqrt(r()) * size * 1.5, x = cx + Math.cos(q) * s, y = cy + Math.sin(q) * s, m = size * (.2 + r() * .34);
            g.fillStyle = '#02253a55'; g.beginPath(); g.arc(x + 3, y + 3, m * 1.08, 0, 7); g.fill();
            if (i % 3) {
                // Branching coral: a rosette of fingers with pale tips.
                for (let k = 0; k < 9; k++) {
                    const w = k / 9 * 6.283 + i, ex = x + Math.cos(w) * m * 1.25, ey = y + Math.sin(w) * m * 1.25;
                    g.strokeStyle = dark(under, .18); g.lineWidth = m * .36; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke();
                    g.fillStyle = light(under, .42); g.beginPath(); g.arc(ex, ey, m * .17, 0, 7); g.fill();
                }
                g.fillStyle = under; g.beginPath(); g.arc(x, y, m * .5, 0, 7); g.fill();
            } else {
                // Brain coral: a dome with winding grooves.
                g.fillStyle = radial(g, x - m * .3, y - m * .3, m * 1.5, [0, light(under, .45)], [.55, under], [1, dark(under, .5)]); g.beginPath(); g.arc(x, y, m, 0, 7); g.fill();
                g.strokeStyle = fade(dark(under, .55), .6); g.lineWidth = 1;
                for (let k = .3; k < 1; k += .24) { g.beginPath(); for (let w = 0; w < 6.4; w += .3) g.lineTo(x + Math.cos(w) * m * (k + Math.sin(w * 5 + i) * .07), y + Math.sin(w) * m * (k + Math.sin(w * 5 + i) * .07)); g.stroke(); }
            }
        }
    }
}
let ripples = null;
function ray(g, x, y, turn, flap, size) {
    const body = () => {
        g.beginPath(); g.moveTo(size, 0); g.bezierCurveTo(size * .7, -size * .3, size * .2, -size * (1 + flap), -size * .25, -size * (1.25 + flap));
        g.bezierCurveTo(-size * .15, -size * .6, -size * .5, -size * .25, -size * .75, 0); g.bezierCurveTo(-size * .5, size * .25, -size * .15, size * .6, -size * .25, size * (1.25 + flap));
        g.bezierCurveTo(size * .2, size * (1 + flap), size * .7, size * .3, size, 0); g.closePath();
    };
    g.save(); g.translate(x + 12, y + 14); g.rotate(turn); g.fillStyle = '#01182e66'; body(); g.fill(); g.restore();
    g.save(); g.translate(x, y); g.rotate(turn); g.strokeStyle = '#123a56'; g.lineWidth = size * .08; g.beginPath(); g.moveTo(-size * .7, 0); g.quadraticCurveTo(-size * 1.5, flap * 30, -size * 2.1, -flap * 20); g.stroke();
    body(); g.fillStyle = gradient(g, 0, -size * 1.3, 0, size * 1.3, [0, '#1d5c7c'], [.5, '#0f2f4a'], [1, '#1d5c7c']); g.fill();
    g.fillStyle = '#d4f4ff99'; for (const s of [-1, 1]) for (const k of [0, 1, 2]) { g.beginPath(); g.arc(size * (.25 - k * .3), s * size * (.3 + k * .12), size * .06, 0, 7); g.fill(); }
    g.restore();
}
function lagoonLive(g, t) {
    if (!ripples) {
        const a = noise(32), b = noise(36);
        ripples = texture(W + 120, H + 120, .5, (x, y) => { const v = web(x, y, a, b); return [190, 255, 245, clamp(v)]; });
    }
    add(g, () => { g.globalAlpha *= .2; g.drawImage(ripples, -60 + Math.sin(t * .23) * 55, -60 + Math.cos(t * .19) * 55, W + 120, H + 120); });
    for (let i = 0; i < 2; i++) {
        const q = t * (.07 + i * .02) + i * 2.6, x = W / 2 + Math.cos(q) * (300 - i * 90), y = H / 2 + Math.sin(q * 1.3 + i) * (190 - i * 50);
        const vx = -Math.sin(q) * (300 - i * 90), vy = Math.cos(q * 1.3 + i) * (190 - i * 50) * 1.3;
        ray(g, x, y, Math.atan2(vy, vx), Math.sin(t * 2 + i * 2) * .16, 27 - i * 7);
    }
    for (let i = 0; i < 26; i++) {
        const q = t * .16 + Math.floor(i / 13) * 3, k = i % 13, x = W / 2 + Math.sin(q) * 330 + Math.cos(k * 2.4) * (8 + k * 2.6), y = H / 2 + Math.sin(q * 1.7) * 200 + Math.sin(k * 2.4) * (6 + k * 1.8);
        const turn = Math.atan2(Math.cos(q * 1.7) * 340, Math.cos(q) * 330);
        g.save(); g.translate(x, y); g.rotate(turn + Math.sin(t * 7 + i) * .15); g.fillStyle = i < 13 ? '#ffb44a' : '#ffe9f2';
        g.beginPath(); g.ellipse(0, 0, 5, 2, 0, 0, 7); g.moveTo(-4, 0); g.lineTo(-8, -2.5); g.lineTo(-8, 2.5); g.fill(); g.restore();
    }
}

// ── Magma: a cracked crust ────────────────────────────
function magmaParts(detail) {
    const plate = cells(51), small = cells(52), n = noise(53);
    const hot = ramp([0, '#3d0500'], [.35, '#c62700'], [.65, '#ff7a12'], [.88, '#ffd34d'], [1, '#fff6c8']);
    const at = (x, y) => {
        const wx = x + (n(x / 60, y / 60, 3) - .5) * 60, wy = y + (n(x / 60 + 40, y / 60, 3) - .5) * 60;
        const big = plate(wx / 96, wy / 96), little = small(wx / 30, wy / 30), river = Math.abs(n(x / 210 + 3, y / 210 + 8, 3) - .5);
        const gap = .05 + Math.max(0, .1 - river) * 3.4;
        return { big, little, heat: clamp(1 - big.edge / gap) ** .7, fine: clamp(1 - little.edge / .055) * (.18 + .5 * clamp(1 - big.edge / .32)) };
    };
    const still = texture(W, H, detail, (x, y) => {
        const { big, little, heat, fine } = at(x, y), grit = n(x / 9, y / 9, 3);
        const rock = blend([20, 14, 20], [72, 50, 54], clamp(grit * .75 + little.id * .28 - .12)), dome = clamp(.5 + big.edge * 1.3), warm = clamp(1 - big.edge / .3) ** 2;
        let c = [rock[0] * dome + warm * 125, rock[1] * dome + warm * 28, rock[2] * dome + warm * 6];
        c = blend(c, hot(.45), fine);
        return heat > 0 ? blend(c, hot(heat * (.62 + grit * .6)), smooth(0, .25, heat)) : c;
    });
    return { still, at };
}
let veins = null;
function magma(g, detail) { g.drawImage(magmaParts(detail).still, 0, 0, W, H); }
function magmaLive(g, t) {
    if (!veins) {
        const { at } = magmaParts(.02), phase = noise(55);
        veins = [0, 1].map(k => texture(W, H, .4, (x, y) => { const { heat } = at(x, y); return [255, 190, 90, heat * clamp((k ? phase(x / 80, y / 80, 2) : 1 - phase(x / 80, y / 80, 2)) * 1.6 - .4)]; }));
    }
    add(g, () => {
        const still = g.globalAlpha;
        veins.forEach((vein, k) => { g.globalAlpha = still * (.4 + .4 * Math.sin(t * .9 + k * Math.PI)); g.drawImage(vein, 0, 0, W, H); });
        g.globalAlpha = still;
        for (let i = 0; i < 26; i++) {
            const life = (t * (.16 + i % 5 * .03) + i * .37) % 1, x = (i * 197.3 + Math.floor(t * .16 + i * .37) * 61) % W, y = (i * 131.7) % H;
            glow(g, x + Math.sin(life * 5 + i) * 14, y - life * 34, 3 + life * 5, '#ffa43a', Math.sin(life * Math.PI));
        }
    });
}

// ── Aurora: ice floes on a dark sea ───────────────────
function ice(g, detail) {
    const floe = cells(61), crack = cells(62), n = noise(63);
    fill(g, detail, (x, y) => {
        const wx = x + (n(x / 50, y / 50, 3) - .5) * 44, wy = y + (n(x / 50 + 20, y / 50, 3) - .5) * 44;
        const big = floe(wx / 118, wy / 118), lit = floe((wx + 5) / 118, (wy + 5) / 118), shard = crack(wx / 34, wy / 34), grain = n(x / 14, y / 14, 3);
        const open = .1 + Math.max(0, n(x / 170, y / 170 + 5, 3) - .5) * 1.5, land = smooth(open, open + .025, big.edge);
        const green = smooth(.45, .72, n(x / 200 + 7, y / 150, 3)), violet = smooth(.5, .75, n(x / 180, y / 220 + 50, 3));
        let sea = blend([4, 20, 46], [20, 150, 132], green * .75); sea = blend(sea, [104, 50, 170], violet * .6);
        sea = sea.map(v => v + (grain - .5) * 22);
        let top = blend([126, 176, 214], [226, 242, 252], clamp(grain * .9 + big.id * .35 - .1)); top = blend(top, [120, 236, 208], green * .32); top = blend(top, [178, 150, 240], violet * .34);
        const rim = clamp((big.edge - lit.edge) * 9, -1, 1) * clamp(1 - (big.edge - open) / .14);
        const line = clamp(1 - shard.edge / .035) * .3;
        return blend(sea.map(v => v + clamp(1 - (open - big.edge) / .05) * 52 * (1 - land)), top.map(v => v * .74 + rim * 56 - line * 90), land);
    });
}
function iceLive(g, t) {
    add(g, () => {
        const still = g.globalAlpha;
        for (const [k, color] of [[0, '#35ffb0'], [1, '#8f6bff'], [2, '#3fd0ff']]) {
            const x = W / 2 + Math.sin(t * .17 + k * 2.1) * 330, y = H / 2 + Math.cos(t * .13 + k * 1.7) * 180; glow(g, x, y, 250, color, .3);
        }
        g.fillStyle = '#ffffff';
        for (let i = 0; i < 46; i++) {
            const x = (i * 83.1 + t * (9 + i % 7 * 3)) % W, y = (i * 47.7 + t * (5 + i % 5 * 3) + Math.sin(t + i) * 4) % H;
            g.globalAlpha = still * (.3 + .4 * (i % 3) / 2); g.beginPath(); g.arc(x, y, .8 + i % 4 * .4, 0, 7); g.fill();
        }
    });
}

// ── Orbit: a ringed world and a nebula ────────────────
function orbit(g, detail) {
    const n = noise(71), m = noise(72), r = random(73);
    fill(g, detail * .6, (x, y) => {
        const warp = n(x / 150, y / 150, 3) * 1.8, a = n(x / 170 + warp, y / 170 + warp * .6, 5), b = m(x / 220 + 4, y / 220 - warp * .5, 4), dust = smooth(.5, .7, m(x / 90 + warp, y / 90, 4));
        let c = blend([7, 6, 24], [132, 36, 150], smooth(.42, .78, a)); c = blend(c, [22, 110, 190], smooth(.48, .78, b) * .8); c = blend(c, [255, 150, 120], smooth(.66, .84, a) * .8);
        return c.map(v => v * (1 - dust * .55));
    });
    for (let i = 0; i < 420; i++) {
        const x = r() * W, y = r() * H, s = .4 + r() ** 5 * 1.7; g.globalAlpha = .35 + r() * .65; g.fillStyle = ['#fff', '#cfe4ff', '#ffe3c8'][i % 3]; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
        if (s > 1.4) add(g, () => glow(g, x, y, s * 7, '#a8cdff', .7));
    }
    g.globalAlpha = 1;
    const planet = (px, py, R, bands, turn, seed) => {
        const k = noise(seed), color = ramp(...bands), size = R * 2 + 4, disc = texture(size, size, Math.min(2, detail * 1.6), (x, y) => {
            const dx = (x - size / 2) / R, dy = (y - size / 2) / R, d = dx * dx + dy * dy; if (d > 1) return [0, 0, 0, 0];
            const z = Math.sqrt(1 - d), u = dx * Math.cos(turn) + dy * Math.sin(turn), v = -dx * Math.sin(turn) + dy * Math.cos(turn);
            const swirl = k(u * 3 + 5, v * 9 + 5, 4), c = color(clamp(.5 + v * .5 + (swirl - .5) * .2)), lit = clamp(.1 + (dx * -.55 + dy * -.45 + z * .72) * 1.1), air = (1 - z) ** 3;
            return [c[0] * lit + air * 70, c[1] * lit + air * 90, c[2] * lit + air * 150, clamp((1 - Math.sqrt(d)) * R * .8)];
        });
        g.drawImage(disc, px - size / 2, py - size / 2, size, size);
    };
    const X = 598, Y = 176, R = 92, tilt = -.42;
    add(g, () => glow(g, X, Y, R * 2.3, '#ff9a6b', .35));
    const rings = half => {
        g.save(); g.translate(X, Y); g.rotate(tilt); g.scale(1, .3); g.beginPath(); g.rect(-300, half ? 0 : -300, 600, 300); g.clip();
        for (let q = R * 1.3; q < R * 2.15; q += 1.5) {
            const v = n(q / 7, 3, 3); g.strokeStyle = fade(mix('#a86f8f', '#ffe2b8', v), q > R * 1.72 && q < R * 1.79 ? .05 : .25 + v * .6); g.lineWidth = 1.7; g.beginPath(); g.arc(0, 0, q, 0, 7); g.stroke();
        }
        g.restore();
    };
    rings(false); planet(X, Y, R, [[0, '#8a3d6b'], [.25, '#e07a5f'], [.42, '#ffd9a0'], [.55, '#d9705f'], [.72, '#ffe6bd'], [1, '#7a3a7a']], tilt, 74); rings(true);
    planet(166, 436, 46, [[0, '#0b3d7a'], [.35, '#1f9fc9'], [.5, '#e9fbff'], [.62, '#2bb58f'], [1, '#0b4a86']], .5, 75);
    planet(262, 380, 9, [[0, '#8c8796'], [1, '#d8d2dd']], 0, 76);
}
function orbitLive(g, t) {
    for (let i = 0; i < 9; i++) {
        const x = (i * 139 + t * (5 + i % 4 * 3)) % (W + 60) - 30, y = (i * 211 + t * (i % 3 - 1) * 2 + H * 9) % H, s = 3 + i % 4 * 2;
        g.save(); g.translate(x, y); g.rotate(t * (.2 + i % 3 * .15) + i); g.fillStyle = gradient(g, -s, -s, s, s, [0, '#b9a8b8'], [1, '#2c2438']);
        g.beginPath(); for (let k = 0; k < 9; k++) { const q = k / 9 * 6.283, d = s * (.75 + ((i * 7 + k * 5) % 9) / 18); g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.fill();
        g.fillStyle = '#1c162a88'; g.beginPath(); g.arc(s * .2, -s * .1, s * .25, 0, 7); g.fill(); g.restore();
    }
    add(g, () => {
        for (let i = 0; i < 22; i++) glow(g, (i * 173.3) % W, (i * 97.9) % H, 7, '#dcebff', .25 + .6 * Math.max(0, Math.sin(t * 1.3 + i * 1.9)));
        const run = t * 90 % 2600; if (run < 900) { g.strokeStyle = gradient(g, run - 90, run * .4 - 36, run, run * .4, [0, '#ffffff00'], [1, '#ffffff']); g.lineWidth = 1.6; g.beginPath(); g.moveTo(run - 90, run * .4 - 36); g.lineTo(run, run * .4); g.stroke(); }
    });
}

// `glass` tints the court, `dim` is how strongly, and `line` colours its markings.
export const ARENAS = [
    { id: 'skyline', name: 'Skyline', paint: city, live: cityLive, glass: '#080620', dim: .55, line: '#a79bff' },
    { id: 'lagoon', name: 'Lagoon', paint: lagoon, live: lagoonLive, glass: '#021c33', dim: .56, line: '#a9fff0' },
    { id: 'magma', name: 'Magma', paint: magma, live: magmaLive, glass: '#140408', dim: .5, line: '#ffc48a' },
    { id: 'aurora', name: 'Aurora', paint: ice, live: iceLive, glass: '#04122e', dim: .62, line: '#c4f4ff' },
    { id: 'orbit', name: 'Orbit', paint: orbit, live: orbitLive, glass: '#06041a', dim: .42, line: '#d5b8ff' },
];
export const arenaById = id => ARENAS.find(arena => arena.id === id) || ARENAS[0];

// The still picture at `scale` pixels per court unit.
export function paintArena(arena, scale) {
    const canvas = surface(W * scale, H * scale), g = canvas.getContext('2d');
    g.scale(scale, scale);
    arena.paint(g, Math.min(.8, scale));
    return canvas;
}
