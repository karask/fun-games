import { light, dark, fade, mix, gradient, radial, shape, glow } from './paint.mjs';
import { rage, DYING_TIME } from './bosses.mjs';

// Bosses are drawn around 0,0 at scale 1, about 60 units to each side.
const TAU = Math.PI * 2;
const add = (g, draw) => { g.save(); g.globalCompositeOperation = 'lighter'; draw(); g.restore(); };
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const oval = (g, x, y, rx, ry, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, TAU); g.fill(); };
const both = draw => { draw(-1); draw(1); };
const mirror = (g, points, side) => shape(g, points.map(([x, y]) => [x * side, y]));

// ── Skybreaker: an armored police gunship ──
function drone(g, b, t) {
    const anger = rage(b), red = anger ? '#ff3d5a' : '#ff4fa8', wide = Math.sin(t * .9) * 26;
    add(g, () => {
        // Search light.
        g.fillStyle = gradient(g, 0, 30, 0, 260, [0, fade('#bfeaff', .32)], [1, fade('#bfeaff', 0)]);
        shape(g, [[-9, 30], [9, 30], [wide + 62, 260], [wide - 62, 260]]); g.fill();
    });
    both(side => {
        // Arm and rotor.
        g.fillStyle = gradient(g, 0, -10, 0, 16, [0, '#8b96ad'], [.5, '#4a5368'], [1, '#1b202c']); mirror(g, [[24, -14], [62, -9], [64, 7], [28, 18]], side); g.fill();
        g.fillStyle = '#10141d'; oval(g, side * 64, 2, 27, 25);
        g.fillStyle = radial(g, side * 64, 2, 25, [0, '#3a445a'], [.7, '#1a2130'], [1, '#0a0d14']); circle(g, side * 64, 2, 23);
        for (let i = 0; i < 3; i++) { g.save(); g.translate(side * 64, 2); g.rotate(t * 17 * side + i * TAU / 3); g.fillStyle = '#aebbd455'; g.beginPath(); g.ellipse(11, 0, 11, 3.6, .3, 0, TAU); g.fill(); g.restore(); }
        g.lineWidth = 4.5; g.strokeStyle = gradient(g, 0, -24, 0, 28, [0, '#dfe7f5'], [.4, '#76829a'], [1, '#232936']); g.beginPath(); g.arc(side * 64, 2, 25, 0, TAU); g.stroke();
        add(g, () => { g.strokeStyle = fade('#35e6ff', .9); g.lineWidth = 1.6; g.beginPath(); g.arc(side * 64, 2, 21, .3, 2.84); g.stroke(); glow(g, side * 64, 26, 15 + Math.sin(t * 20) * 2, '#35e6ff', .8); });
        g.fillStyle = '#e8eef9'; circle(g, side * 64, 2, 5); g.fillStyle = '#39435a'; circle(g, side * 64, 2, 3);
    });
    // Hull.
    const hull = [[0, -42], [24, -37], [40, -18], [43, 8], [30, 32], [12, 44], [0, 46]];
    const outline = [...hull, ...hull.slice(1, -1).reverse().map(([x, y]) => [-x, y])];
    shape(g, outline); g.fillStyle = gradient(g, 0, -42, 0, 46, [0, '#eef3fc'], [.18, '#9fabc2'], [.5, '#545f78'], [1, '#161b27']); g.fill();
    g.strokeStyle = '#06080e'; g.lineWidth = 1.4; g.stroke();
    both(side => {
        g.fillStyle = gradient(g, 0, -34, 0, 30, [0, '#c8d2e6'], [1, '#2c3446']); mirror(g, [[6, -38], [22, -33], [37, -15], [39, 4], [30, -2], [17, -20]], side); g.fill();
        g.strokeStyle = '#0a0d1599'; g.lineWidth = 1; g.beginPath(); g.moveTo(side * 30, -2); g.lineTo(side * 27, 30); g.moveTo(side * 17, -20); g.lineTo(side * 30, -2); g.stroke();
        add(g, () => { g.strokeStyle = fade(light(red, .25), .9); g.lineWidth = 2; g.beginPath(); g.moveTo(side * 34, 10); g.lineTo(side * 25, 29); g.stroke(); glow(g, side * 30, 20, 13, red, .8); });
        // Police lights.
        const on = Math.sin(t * 9 + side) > 0; g.fillStyle = on ? light(side > 0 ? '#3c8dff' : '#ff3d5a', .5) : '#333b4e'; g.fillRect(side * 12 - 5, -47, 10, 7);
        if (on) add(g, () => glow(g, side * 12, -45, 26, side > 0 ? '#3c8dff' : '#ff3d5a', .9));
    });
    // Eye.
    g.fillStyle = '#07090f'; oval(g, 0, 2, 25, 19);
    g.strokeStyle = '#aab6cc'; g.lineWidth = 2; g.stroke();
    const look = Math.sin(t * .9) * 5;
    add(g, () => glow(g, look, 3, 40 + b.charge * 22, red, .75 + b.charge * .25));
    g.fillStyle = radial(g, look - 2, 0, 14, [0, '#ffffff'], [.3, light(red, .5)], [.7, red], [1, dark(red, .6)]); circle(g, look, 2, 12);
    g.fillStyle = '#1a0210'; oval(g, look, 2, 3, 8); g.fillStyle = '#ffffffcc'; oval(g, look - 4, -3, 3, 1.8, -.5);
    // Cannon.
    g.fillStyle = gradient(g, -8, 0, 8, 0, [0, '#c4cfe2'], [.5, '#59647b'], [1, '#1b202c']); g.fillRect(-8, 32, 16, 17); g.fillStyle = '#05070c'; oval(g, 0, 49, 7, 3);
    if (b.charge) add(g, () => glow(g, 0, 50, 26 * b.charge, '#ffb35a', b.charge));
}

// ── Inkmaw: a one-eyed deep sea kraken ──
function kraken(g, b, t) {
    const skin = '#b03a86', belly = '#ff8f9c', deep = '#3a1250', anger = rage(b);
    const arm = (side, i, front) => {
        const base = [side * (12 + i * 11), 30 - i * 4], sway = t * (1.5 + anger * .4) + i * 1.2 + side, length = 13 - i * .6, points = [];
        let [x, y] = base, angle = Math.PI / 2 - side * (.15 + i * .4);
        for (let k = 0; k < 13; k++) { points.push([x, y, 9.5 * (1 - k / 13.5)]); angle += side * (-.055 - i * .035) + Math.sin(sway - k * .48) * .17; x += Math.cos(angle) * length * .72; y += Math.sin(angle) * length * .72; }
        const left = points.map(([px, py, w], k) => { const [nx, ny] = points[Math.min(12, k + 1)], d = Math.hypot(nx - px, ny - py) || 1; return [px - (ny - py) / d * w, py + (nx - px) / d * w]; });
        const right = points.map(([px, py, w], k) => { const [nx, ny] = points[Math.min(12, k + 1)], d = Math.hypot(nx - px, ny - py) || 1; return [px + (ny - py) / d * w, py - (nx - px) / d * w]; });
        shape(g, [...left, ...right.reverse()]); g.fillStyle = gradient(g, 0, 20, side * 30, 110, [0, mix(skin, deep, front ? .1 : .5)], [1, mix(belly, skin, front ? .35 : .7)]); g.fill();
        g.strokeStyle = fade(light(belly, .3), front ? .5 : .2); g.lineWidth = 1.1; g.stroke();
        if (front) points.forEach(([px, py, w], k) => { if (k > 1 && k % 2 === 0 && w > 1.6) { g.fillStyle = '#ffd9df'; circle(g, px + side * w * .35, py, w * .34); g.fillStyle = '#a13a78'; circle(g, px + side * w * .35, py, w * .15); } });
    };
    for (const i of [3, 1]) both(side => arm(side, i, false));
    // Mantle.
    const puff = 1 + Math.sin(t * 2.1) * .025;
    g.save(); g.scale(puff, 2 - puff);
    g.beginPath(); g.moveTo(0, -72); g.bezierCurveTo(34, -72, 58, -44, 56, -14); g.bezierCurveTo(55, 14, 40, 20, 38, 36); g.quadraticCurveTo(0, 54, -38, 36); g.bezierCurveTo(-40, 20, -55, 14, -56, -14); g.bezierCurveTo(-58, -44, -34, -72, 0, -72);
    g.fillStyle = radial(g, -16, -40, 108, [0, light(skin, .42)], [.35, skin], [.75, mix(skin, deep, .6)], [1, deep]); g.fill();
    g.save(); g.clip();
    for (let i = 0; i < 22; i++) { const a = i * 2.4, d = 20 + (i * 17 % 40), x = Math.cos(a) * d * 1.1, y = -28 + Math.sin(a) * d * .9; g.fillStyle = fade(i % 3 ? '#ffb3c8' : '#62f5e0', .3 + .25 * Math.sin(t * 2 + i)); circle(g, x, y, 1.8 + i % 4); }
    g.fillStyle = gradient(g, 0, -72, 0, -30, [0, '#ffffff55'], [1, '#ffffff00']); oval(g, -14, -52, 26, 13, -.35);
    g.fillStyle = gradient(g, 0, 10, 0, 50, [0, fade(belly, 0)], [1, fade(belly, .7)]); g.fillRect(-60, 8, 120, 44);
    g.restore(); g.restore();
    both(side => { g.fillStyle = mix(skin, deep, .3); g.beginPath(); g.moveTo(side * 44, -40); g.quadraticCurveTo(side * 80, -52 + Math.sin(t * 2) * 7, side * 70, -14); g.quadraticCurveTo(side * 58, -12, side * 53, -8); g.fill(); g.strokeStyle = fade(belly, .4); g.lineWidth = 1; g.stroke(); });
    // The eye and its armored lid.
    const open = b.open;
    add(g, () => glow(g, 0, -10, 62, '#62f5e0', .5 * open));
    g.fillStyle = dark(deep, .4); oval(g, 0, -10, 34, 27);
    g.save(); g.beginPath(); g.ellipse(0, -10, 30, 23, 0, 0, TAU); g.clip();
    g.fillStyle = radial(g, 0, -12, 32, [0, '#fffbe0'], [.7, '#ffe27a'], [1, '#d98b2e']); g.fillRect(-32, -36, 64, 52);
    const lx = Math.sin(t * .7) * 8;
    g.fillStyle = radial(g, lx, -10, 17, [0, '#0c6a70'], [.6, '#22d3c0'], [1, '#074a55']); circle(g, lx, -10, 16); g.fillStyle = '#050208'; g.beginPath(); g.roundRect(lx - 12, -14 - b.charge, 24, 8 + b.charge * 3, 4); g.fill();
    g.fillStyle = '#ffffff'; circle(g, lx - 6, -18, 3.6); circle(g, lx + 6, -5, 1.6);
    const lid = (1 - open) * 24 + (anger ? 5 : 2);
    both(side => { g.fillStyle = gradient(g, 0, -36, 0, 16, [0, '#8b6a9c'], [.5, '#4a2c62'], [1, '#8b6a9c']); g.fillRect(-32, side < 0 ? -36 : 15 - lid + 1, 64, lid + 2); g.fillStyle = '#e9c8ff99'; g.fillRect(-32, side < 0 ? -36 + lid : 15 - lid, 64, 1.6); });
    g.restore();
    g.strokeStyle = mix(belly, skin, .4); g.lineWidth = 4; g.beginPath(); g.ellipse(0, -10, 32, 25, 0, 0, TAU); g.stroke();
    both(side => { g.strokeStyle = dark(deep, .3); g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(side * 40, -42); g.quadraticCurveTo(side * 22, -46, side * 7, -34 + anger * 3); g.stroke(); });
    // Beak.
    g.fillStyle = '#2b0d35'; oval(g, 0, 28, 17, 9 + b.charge * 6);
    g.fillStyle = gradient(g, 0, 18, 0, 44, [0, '#ffe9b0'], [1, '#a8662e']); const gape = b.charge * 6; shape(g, [[-12, 23 - gape], [12, 23 - gape], [0, 36 - gape]]); g.fill(); shape(g, [[-9, 35 + gape], [9, 35 + gape], [0, 27 + gape]]); g.fill();
    for (const i of [2, 0]) both(side => arm(side, i, true));
}

// ── Magma Titan: a stone mask over a burning core ──
const cracksAt = [[[-36, -40], [-26, -26], [-30, -12], [-20, 0]], [[34, -44], [24, -32], [30, -18]], [[-8, -58], [-3, -44], [-10, -34]], [[38, 8], [28, 16], [32, 30], [20, 38]], [[-40, 14], [-30, 20], [-33, 34]], [[10, -54], [14, -42]]];
function stone(g, points, tone, rim) {
    shape(g, points); const ys = points.map(p => p[1]), top = Math.min(...ys), low = Math.max(...ys);
    g.fillStyle = gradient(g, 0, top, 0, low, [0, light(tone, .3)], [.3, tone], [1, dark(tone, .6)]); g.fill(); g.strokeStyle = fade(rim, .55); g.lineWidth = 1.3; g.lineJoin = 'round'; g.stroke();
}
function titan(g, b, t) {
    const anger = rage(b), heat = .65 + Math.sin(t * 3) * .15 + b.hurt * .3, lava = anger > 1 ? '#fff0a0' : '#ffb43c', mouth = 5 + b.charge * 15 + Math.sin(t * 1.3) * 1.5;
    add(g, () => { glow(g, 0, 0, 125, '#ff5a1c', .55 * heat); for (let i = 0; i < 9; i++) { const k = (t * .55 + i / 9) % 1; glow(g, Math.sin(i * 2.3) * 42 + Math.sin(t * 2 + i) * 6, -48 - k * 62, 20 * (1 - k), i % 2 ? '#ff6a1c' : '#ffc04a', (1 - k) * .8); } });
    // Horns and crown.
    both(side => { stone(g, [[34, -42], [52, -58], [64, -84], [70, -56], [60, -32], [46, -20]].map(([x, y]) => [x * side, y]), '#4a2a26', '#ff7a3a'); add(g, () => glow(g, side * 64, -80, 12, '#ff8a2a', .8)); });
    for (const [x, h, w] of [[-22, 20, 9], [-7, 29, 10], [9, 26, 10], [24, 18, 9]]) stone(g, [[x - w, -48], [x - w * .3, -52 - h], [x + w * .6, -50 - h * .7], [x + w, -46]], '#5a322b', '#ff7a3a');
    // Inner fire seen through eyes and mouth.
    g.fillStyle = radial(g, 0, 4, 62, [0, '#fff6c0'], [.4, '#ffae34'], [1, '#c92f0a']); oval(g, 0, 2, 46, 52);
    // Jaw.
    stone(g, [[-36, 26 + mouth], [-24, 30 + mouth], [-12, 27 + mouth], [0, 31 + mouth], [12, 27 + mouth], [24, 30 + mouth], [36, 26 + mouth], [32, 47 + mouth], [14, 58 + mouth], [-14, 58 + mouth], [-32, 47 + mouth]], '#4d2b27', '#ff8a3a');
    // Face, with holes for the eyes.
    const face = [[0, -60], [26, -56], [46, -38], [52, -8], [45, 18], [36, 30], [24, 24], [12, 30], [0, 24], [-12, 30], [-24, 24], [-36, 30], [-45, 18], [-52, -8], [-46, -38], [-26, -56]];
    const eye = side => [[10, -12], [34, -22 - anger * 3], [39, -12], [32, -2], [16, -1]].map(([x, y]) => [x * side, y]);
    g.beginPath(); for (const ring of [face, eye(1), eye(-1)]) { ring.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
    g.fillStyle = gradient(g, 0, -60, 0, 32, [0, '#9a6a58'], [.3, '#6a3e35'], [1, '#2c1614']); g.fill('evenodd'); g.strokeStyle = '#ff9a5a88'; g.lineWidth = 1.5; g.stroke();
    // Carved planes.
    g.fillStyle = '#ffffff1c'; shape(g, [[0, -58], [25, -54], [14, -34], [0, -30], [-14, -34], [-25, -54]]); g.fill();
    stone(g, [[-7, -26], [7, -26], [12, 10], [0, 16], [-12, 10]], '#7a4a3e', '#ffb07a');
    both(side => { stone(g, [[5, -20], [38, -36 - anger * 3], [45, -26], [34, -21], [10, -10]].map(([x, y]) => [x * side, y]), '#3a201d', '#ff8a4a'); g.fillStyle = '#00000038'; mirror(g, [[16, 4], [44, 0], [40, 18], [22, 20]], side); g.fill(); });
    for (let i = -2; i <= 2; i++) { const x = i * 12; g.fillStyle = '#d9b9a2'; shape(g, [[x - 4, 25], [x + 4, 25], [x, 33]]); g.fill(); }
    add(g, () => {
        both(side => glow(g, side * 25, -11, 25, lava, .9 * heat)); glow(g, 0, 32 + mouth / 2, 32 + b.charge * 34, '#ff9a2e', .5 + b.charge * .5);
        g.lineCap = 'round'; cracksAt.slice(0, 3 + anger * 2).forEach(line => { for (const [w, c] of [[5, fade('#ff5a1c', .35 * heat)], [1.8, fade(lava, heat)]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } });
    });
}
function fist(g, guard, t, r) {
    const side = guard.i ? 1 : -1; g.save(); g.scale(r / 27, r / 27); g.rotate(side * .12 + Math.sin(t * 1.3 + guard.i) * .1);
    add(g, () => glow(g, 0, 0, 46, '#ff5a1c', .5));
    stone(g, [[-24, -12], [-14, -26], [14, -26], [25, -12], [26, 10], [15, 25], [-15, 25], [-26, 10]], '#5e372f', '#ff8a4a');
    for (let i = 0; i < 4; i++) stone(g, [[-24 + i * 12.5, 2], [-13 + i * 12.5, 2], [-12 + i * 12.5, 21], [-22 + i * 12.5, 23]], '#7a4b3f', '#ffa066');
    stone(g, [[-20, -14], [18, -17], [22, -3], [-18, 1]], '#8a5748', '#ffb07a');
    add(g, () => { g.strokeStyle = '#ffb43ccc'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, -24); g.lineTo(-3, -12); g.lineTo(-9, 0); g.stroke(); });
    g.restore();
}

// ── The Frozen Heart: a cut crystal with something beating inside ──
function cryo(g, b, t) {
    const beat = Math.max(0, Math.sin(t * (3 + rage(b) * 1.5))) ** 4, n = 8, outer = [], inner = [];
    for (let i = 0; i < n; i++) { const a = i / n * TAU + TAU / 16; outer.push([Math.cos(a) * (i % 2 ? 50 : 55), Math.sin(a) * (i % 2 ? 55 : 50)]); inner.push([Math.cos(a) * 27, Math.sin(a) * 27]); }
    add(g, () => {
        glow(g, 0, 0, 120, '#5fc8ff', .55 + beat * .2); g.save(); g.rotate(t * .12); g.strokeStyle = '#c8f4ff66'; g.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(56, 0); g.lineTo(88, 0); for (const x of [66, 75]) { g.moveTo(x, 0); g.lineTo(x + 8, -8); g.moveTo(x, 0); g.lineTo(x + 8, 8); } g.stroke(); } g.restore();
    });
    both(side => { for (const [x, y, w, h, a] of [[34, -36, 15, 44, .6], [44, -4, 13, 34, 1.25], [18, -46, 13, 38, .22]]) { g.save(); g.translate(side * x, y); g.rotate(side * a); g.fillStyle = gradient(g, -w / 2, 0, w / 2, 0, [0, '#e8fbff'], [.48, '#7cc8f4'], [.5, '#3a7fd0'], [1, '#1c4690']); shape(g, [[-w / 2, 8], [-w / 2, -h * .6], [0, -h], [w / 2, -h * .6], [w / 2, 8]]); g.fill(); g.restore(); } });
    outer.forEach((p, i) => {
        const q = outer[(i + 1) % n], r = inner[(i + 1) % n], s = inner[i], a = (i + .5) / n * TAU + TAU / 16, lit = .5 - Math.sin(a + .7) * .5;
        shape(g, [p, q, r, s]); g.fillStyle = gradient(g, p[0], p[1], s[0], s[1], [0, mix('#1d4f9e', '#e6fbff', lit)], [1, mix('#123a80', '#86d4f6', lit)]); g.fill(); g.strokeStyle = '#eafcff99'; g.lineWidth = 1; g.stroke();
    });
    shape(g, inner); g.fillStyle = radial(g, 0, 0, 30, [0, '#1a3f9a'], [1, '#0b1f5c']); g.fill();
    // The heart.
    g.save(); g.scale(1 + beat * .14, 1 + beat * .14); add(g, () => glow(g, 0, 0, 44, '#ff5fb0', .7 + beat * .3));
    g.fillStyle = radial(g, -5, -6, 24, [0, '#ffffff'], [.3, '#ffb0dc'], [.7, '#f0408f'], [1, '#7c1460']); g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-29, -2, -15, -23, 0, -9); g.bezierCurveTo(15, -23, 29, -2, 0, 18); g.fill(); g.restore();
    g.fillStyle = '#ffffff55'; shape(g, [inner[4], inner[5], [-4, -6], [-14, 8]]); g.fill(); g.strokeStyle = '#f2feff'; g.lineWidth = 1.5; shape(g, inner); g.stroke();
    if (b.hp < b.maxHp * .75) { g.strokeStyle = '#ffffffdd'; g.lineWidth = 1.3; g.beginPath(); for (const line of [[[50, -20], [36, -14], [30, -24], [18, -16]], [[-46, 24], [-34, 18], [-30, 28], [-18, 17]], [[10, 52], [6, 38], [14, 30]], [[-30, -46], [-22, -34], [-28, -26]]].slice(0, 2 + rage(b))) line.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
}
function iceShard(g, guard, t, r) {
    g.save(); g.rotate(guard.angle + Math.PI / 2); g.scale(r / 17, r / 17); add(g, () => glow(g, 0, 0, 32, '#7fdcff', .6));
    g.fillStyle = gradient(g, 0, -20, 0, 20, [0, '#f2feff'], [1, '#68bdf0']); shape(g, [[0, -21], [-11, -6], [-9, 11], [0, 20]]); g.fill();
    g.fillStyle = gradient(g, 0, -20, 0, 20, [0, '#8fd4fa'], [1, '#235aa8']); shape(g, [[0, -21], [11, -6], [9, 11], [0, 20]]); g.fill(); g.strokeStyle = '#ffffffcc'; g.lineWidth = 1; g.stroke();
    if (guard.hits === 1) { g.beginPath(); g.moveTo(-9, -4); g.lineTo(0, 1); g.lineTo(-3, 9); g.moveTo(0, 1); g.lineTo(8, -5); g.stroke(); }
    g.restore();
}

// ── The Singularity: an eye in a black hole ──
function singularity(g, b, t) {
    const anger = rage(b), hot = anger > 1 ? '#ff4a5e' : anger ? '#ff8a4a' : '#ffc46a';
    add(g, () => { glow(g, 0, 0, 150, '#8a4aff', .55); glow(g, 0, 0, 92, hot, .6); });
    const disc = (from, to) => { g.save(); g.rotate(.18 + Math.sin(t * .5) * .08); add(g, () => { for (let i = 0; i < 14; i++) { const r = 58 + i * 4.3, k = i / 13; g.strokeStyle = fade(mix(mix('#fff8de', hot, Math.min(1, k * 2)), '#7a2cff', Math.max(0, k * 2 - 1)), .72 - k * .45); g.lineWidth = 4.2; g.setLineDash([26 + i * 5, 5 + i % 3 * 5]); g.lineDashOffset = -t * (95 - i * 4); g.beginPath(); g.ellipse(0, 0, r, r * .27, 0, from, to); g.stroke(); } }); g.restore(); g.setLineDash([]); };
    disc(Math.PI, TAU);
    g.fillStyle = '#030008'; circle(g, 0, 0, 50);
    add(g, () => { g.strokeStyle = light(hot, .5); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 51, 0, TAU); g.stroke(); g.strokeStyle = fade(hot, .35); g.lineWidth = 8; g.beginPath(); g.arc(0, 0, 53, 0, TAU); g.stroke(); });
    // Iris.
    const look = Math.sin(t * .8) * 6, squeeze = 1 - Math.max(0, Math.sin(t * .9) - .97) * 30;
    g.save(); g.scale(1, Math.max(.06, squeeze)); g.beginPath(); g.moveTo(-41, 0); g.quadraticCurveTo(0, -38, 41, 0); g.quadraticCurveTo(0, 38, -41, 0); g.closePath(); g.clip();
    g.fillStyle = radial(g, 0, 0, 44, [0, '#5a1a8a'], [.7, '#240a48'], [1, '#0c0220']); g.fillRect(-44, -30, 88, 60);
    add(g, () => { glow(g, look, 0, 40, hot, .9); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU + t * .15, r = 17 + Math.sin(i * 5.1) * 3; g.strokeStyle = fade(i % 2 ? '#fff0c0' : hot, .8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(look + Math.cos(a) * 6, Math.sin(a) * 6); g.lineTo(look + Math.cos(a + .2) * r, Math.sin(a + .2) * r); g.stroke(); } });
    g.fillStyle = '#020004'; oval(g, look, 0, 4 + b.charge * 5, 15); g.fillStyle = '#ffffffdd'; circle(g, look - 7, -8, 2.8); g.restore();
    disc(0, Math.PI);
}
function satellite(g, guard, t, r) {
    g.save(); g.scale(r / 15, r / 15); g.rotate(guard.angle); add(g, () => glow(g, 0, 0, 30, '#b27aff', .7));
    g.fillStyle = gradient(g, -14, -14, 14, 14, [0, '#e9ddff'], [.45, '#7a68a0'], [1, '#1e1534']); shape(g, [[-15, 0], [-8, -13], [8, -13], [15, 0], [8, 13], [-8, 13]]); g.fill(); g.strokeStyle = '#f4ecff'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#0d0620'; circle(g, 0, 0, 7); g.fillStyle = radial(g, 0, 0, 5.5, [0, '#ffffff'], [.5, '#c78aff'], [1, '#5a22b0']); circle(g, 0, 0, 5); g.restore();
}

const BODIES = { drone, kraken, titan, cryo, void: singularity }, GUARDS = { titan: fist, cryo: iceShard, void: satellite };
export function drawBoss(g, boss, view) {
    const t = view.still ? 2 : boss.t / 60, end = boss.dying ? 1 - boss.dying / DYING_TIME : 0, jolt = view.still ? 0 : (boss.flash ? Math.sin(boss.flash * 2.4) * boss.flash * .28 : 0) + (end ? Math.sin(boss.t * 1.9) * 5 * end : 0);
    if (boss.dying === 1) return;
    g.save(); g.globalAlpha = Math.max(.04, boss.fade) * (end > .8 ? (1 - end) * 5 : 1);
    const squeeze = .55 + .45 * boss.fade;
    g.save(); g.translate(boss.x + jolt, boss.y + (boss.flash ? -boss.flash * .3 : 0)); g.scale(boss.s * squeeze, boss.s * squeeze); BODIES[boss.kind](g, boss, t);
    if (boss.flash || end) add(g, () => glow(g, 0, 0, 78 + end * 90, '#ffffff', Math.min(1, boss.flash / 12 + end)));
    g.restore();
    for (const guard of boss.guards) {
        if (guard.hits <= 0 || end) continue;
        g.save(); g.translate(guard.x, guard.y); GUARDS[boss.kind](g, guard, t, guard.r); if (guard.flash) add(g, () => glow(g, 0, 0, guard.r * 1.7, '#ffffff', guard.flash / 10)); g.restore();
    }
    if (end) add(g, () => { for (let i = 0; i < 7; i++) { const k = (end * 6 + i * .37) % 1, a = i * 2.4 + Math.floor(end * 6 + i * .37); glow(g, boss.x + Math.cos(a) * 46 * boss.s, boss.y + Math.sin(a * 1.7) * 38 * boss.s, (18 + k * 62) * boss.s, i % 2 ? '#ffd27a' : '#ff6a3a', 1 - k); } });
    g.restore();
}
export function drawShots(g, view) {
    const t = view.still ? 0 : view.time;
    for (const s of view.shots) {
        const tone = { drone: '#ff5a6c', kraken: '#7a3cff', titan: '#ff7a24', cryo: '#7fdcff', void: '#c26aff' }[s.kind];
        g.save(); g.translate(s.x, s.y); g.scale(s.r / 9, s.r / 9);
        // Tail, against the direction of flight.
        g.save(); g.rotate(Math.atan2(s.vy, s.vx) - Math.PI / 2); add(g, () => { g.fillStyle = gradient(g, 0, -46, 0, 0, [0, fade(tone, 0)], [1, fade(tone, .65)]); shape(g, [[-7, 0], [7, 0], [0, -46]]); g.fill(); glow(g, 0, 0, 26, tone, .9); });
        if (s.kind === 'drone') {
            g.fillStyle = gradient(g, -7, 0, 7, 0, [0, '#dfe6f4'], [.5, '#606c84'], [1, '#1c212d']); g.beginPath(); g.roundRect(-6, -10, 12, 18, 6); g.fill(); g.fillStyle = '#2a3142'; shape(g, [[-9, -14], [-3, -8], [3, -8], [9, -14], [6, -4], [-6, -4]]); g.fill();
            g.fillStyle = Math.sin(t * 18) > 0 ? '#ff8a94' : '#a01c30'; circle(g, 0, 3, 3.2);
        } else if (s.kind === 'cryo') { g.fillStyle = gradient(g, -6, 0, 6, 0, [0, '#f4feff'], [.5, '#8fd6fa'], [1, '#2a68b8']); shape(g, [[0, 16], [-6, -2], [-3, -12], [3, -12], [6, -2]]); g.fill(); }
        g.restore();
        if (s.kind === 'kraken') { g.fillStyle = radial(g, -3, -3, 12, [0, '#b48aff'], [.45, '#3c1470'], [1, '#12041f']); g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * TAU, r = 9 + Math.sin(a * 3 + t * 6) * 1.1; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); g.fillStyle = '#ffffffbb'; oval(g, -3, -4, 2.4, 1.4, -.6); }
        if (s.kind === 'titan') { g.rotate(t * 3); g.fillStyle = radial(g, 0, 0, 10, [0, '#fff6b8'], [.5, '#ff9a2e'], [1, '#7a1c08']); shape(g, [[-8, -4], [-2, -9], [7, -6], [9, 2], [3, 9], [-6, 7]]); g.fill(); g.strokeStyle = '#3a120a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-5, -5); g.lineTo(0, 0); g.lineTo(6, -2); g.moveTo(0, 0); g.lineTo(-1, 7); g.stroke(); }
        if (s.kind === 'void') { g.fillStyle = '#08010f'; circle(g, 0, 0, 7.5); g.strokeStyle = '#ecc8ff'; g.lineWidth = 1.8; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 9, t * 5 + i * TAU / 3, t * 5 + i * TAU / 3 + 1.3); g.stroke(); } }
        g.restore();
    }
}
// Name and health across the top of the arena.
export function drawHealth(g, boss, view) {
    const u = view.ui, w = 420, x = 400 - w / 2, y = 24 * u ** .7, h = 9 * u ** .7, left = boss.hp / boss.maxHp, tone = ['#5dffa0', '#ffc64a', '#ff4a5e'][rage(boss)];
    g.font = `800 ${Math.round(13 * u ** .75)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#ffffff'; g.shadowColor = '#000'; g.shadowBlur = 6; g.fillText(boss.name, 400, y - 4); g.shadowBlur = 0;
    g.fillStyle = '#05070dcc'; g.beginPath(); g.roundRect(x - 3, y + 1, w + 6, h + 6, h); g.fill(); g.strokeStyle = '#ffffff55'; g.lineWidth = 1; g.stroke();
    if (left > 0) { g.fillStyle = gradient(g, 0, y + 4, 0, y + 4 + h, [0, light(tone, .6)], [.5, tone], [1, dark(tone, .35)]); g.beginPath(); g.roundRect(x, y + 4, Math.max(h, w * left), h, h / 2); g.fill(); }
}
