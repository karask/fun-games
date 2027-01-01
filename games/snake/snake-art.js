import { smoothPath } from './snake-path.js';
import { mix, light, dark, fade, surface, linear, radial, disc } from './paint.js';

// The player's skins come first, with the stars that unlock them. The rest belong to computer snakes.
export const SKINS = {
    viper: { name: 'Viper', stars: 0, base: '#5fd62f', deep: '#0e5a33', mark: '#0b7a4b', accent: '#d8ff5a', rim: '#35f2d0', eye: '#ffe14d', pattern: 'diamond' },
    cobra: { name: 'Night Cobra', stars: 5, base: '#4a7dff', deep: '#1a1f7a', mark: '#7a2bd6', accent: '#ff7be5', rim: '#6fd8ff', eye: '#ffb0f2', pattern: 'band' },
    bee: { name: 'Bumblebee', stars: 10, base: '#ffce26', deep: '#5a3200', mark: '#21140c', accent: '#fff3a8', rim: '#ffe15a', eye: '#fff6c9', pattern: 'band', crest: 'feelers' },
    koi: { name: 'Koi', stars: 16, base: '#fff1e6', deep: '#8a3a3a', mark: '#ff5a36', accent: '#ffb38a', rim: '#ff9f7a', eye: '#7de6ff', pattern: 'spot', crest: 'fins' },
    toxic: { name: 'Toxic', stars: 23, base: '#27402a', deep: '#081410', mark: '#101c14', accent: '#b6ff2a', rim: '#b6ff2a', eye: '#d8ff5a', pattern: 'line' },
    frost: { name: 'Frostbite', stars: 30, base: '#a9e6ff', deep: '#1f4f9a', mark: '#4f9dff', accent: '#ffffff', rim: '#e6fbff', eye: '#9ff0ff', pattern: 'diamond', crest: 'fins' },
    coral: { name: 'Coral King', stars: 38, base: '#ff2f57', deep: '#4a0620', mark: '#1b0d18', accent: '#fff6e6', rim: '#ff8fa8', eye: '#ffffff', pattern: 'ring', crest: 'crown' },
    galaxy: { name: 'Galaxy', stars: 47, base: '#3a1d9a', deep: '#0b0530', mark: '#c23df0', accent: '#ffffff', rim: '#ff7be5', eye: '#7df0ff', pattern: 'stars' },
    rainbow: { name: 'Rainbow', stars: 56, base: '#ff5fa8', deep: '#4a1470', mark: '#8d4bff', accent: '#ffffff', rim: '#ffffff', eye: '#fff27a', pattern: 'rainbow' },
    gold: { name: 'Golden Dragon', stars: 66, base: '#ffc42e', deep: '#8a3c00', mark: '#e0451a', accent: '#fff8c9', rim: '#fff0a0', eye: '#ff6a3c', pattern: 'diamond', crest: 'horns' },
    pip: { base: '#ff9ccf', deep: '#8a2a6a', mark: '#ff5fae', accent: '#fff0fa', rim: '#ffc4e8', eye: '#9ff0ff', pattern: 'spot', crest: 'feelers' },
    rival: { base: '#ff7a2f', deep: '#6e1030', mark: '#b3123f', accent: '#ffe06a', rim: '#ffb04a', eye: '#fff27a', pattern: 'band' },
    serpent: { base: '#5a2bb8', deep: '#12052e', mark: '#1b0a45', accent: '#ffcf4a', rim: '#ff6fe0', eye: '#ff4f5e', pattern: 'diamond', crest: 'horns' },
};
export const PLAYER_SKINS = Object.keys(SKINS).filter(id => SKINS[id].name);
const STEP = 2, PERIOD = 40, WIDTH = 20, STRIP = PERIOD + 24, RUN = 10;
const textures = new Map();

const stunned = skin => Object.fromEntries(Object.entries(skin).map(([key, value]) => [key, String(value)[0] === '#' ? mix(value, '#59627c', .72) : value]));

const RAINBOW = ['#ff4f6e', '#ff9a2e', '#ffe14d', '#5fe04a', '#35d6ff', '#8d5bff'];
function markings(skin, s, u) {
    if (skin.pattern === 'rainbow') return RAINBOW[Math.floor(s / PERIOD * 6) % 6];
    if (skin.pattern === 'line') return Math.abs(Math.abs(u) - .42) < .15 ? skin.accent : Math.abs(u) < .2 && s % 10 < 5 ? skin.accent : Math.abs(u) < .3 ? skin.mark : skin.base;
    if (skin.pattern === 'spot') {
        const d = Math.min(Math.hypot(s - 9, u * 9 + 3), Math.hypot(s - 29, u * 9 - 3.5), Math.hypot(s - 39, u * 9 + 6));
        return d < 4.4 ? skin.mark : d < 5.6 ? skin.accent : skin.base;
    }
    if (skin.pattern === 'ring') return s % 20 < 9 ? skin.base : (s % 20 < 12 || s % 20 >= 17) ? skin.accent : skin.mark;
    if (skin.pattern === 'stars') {
        const n = Math.sin(s * 12.9 + Math.round(u * 6) * 78.2) * 43758.5, r = n - Math.floor(n), cloud = Math.sin(s / PERIOD * Math.PI * 2 + u * 2);
        return r > .86 ? skin.accent : r > .76 ? skin.rim : cloud > .35 ? mix(skin.base, skin.mark, (cloud - .35) * 1.1) : cloud < -.5 ? '#1f4fd0' : skin.base;
    }
    if (skin.pattern === 'band') {
        const d = Math.abs((s % 20) / 10 - 1) + Math.abs(u) * .18;
        return d < .34 ? skin.mark : d < .5 ? skin.accent : skin.base;
    }
    const d = Math.abs((s % 20) / 10 - 1) + Math.abs(u) * .95;
    return d < .5 ? skin.mark : d < .78 ? skin.accent : Math.abs(u) > .72 ? mix(skin.base, skin.deep, .35) : skin.base;
}

// A repeating strip of snakeskin: overlapping scales, then round shading, then a bright rim.
function skinTexture(skin, scale) {
    const key = JSON.stringify(skin) + scale.toFixed(2);
    if (textures.has(key)) return textures.get(key);
    if (textures.size > 30) textures.clear();
    const canvas = surface(STRIP * scale, WIDTH * scale), g = canvas.getContext('2d');
    g.scale(scale, scale);
    g.fillStyle = skin.deep;
    g.fillRect(0, 1, STRIP, WIDTH - 2);
    const long = 4, across = 2.9;
    for (let column = STRIP / 4 + 1; column >= -2; column--) for (const half of [1, 0]) {
        const s = (column + half / 2) * long;
        for (let row = -3; row <= 3; row++) {
            const y = WIDTH / 2 + (row + half / 2) * across, u = (y - WIDTH / 2) / (WIDTH / 2);
            if (Math.abs(u) > .98) continue;
            const color = markings(skin, ((s + 2) % PERIOD + PERIOD) % PERIOD, u);
            g.beginPath();
            g.moveTo(s - .6, y);
            g.quadraticCurveTo(s + 1, y - across * .62, s + 2.8, y - across * .36);
            g.quadraticCurveTo(s + 4.4, y - .4, s + 4.7, y);
            g.quadraticCurveTo(s + 4.4, y + .4, s + 2.8, y + across * .36);
            g.quadraticCurveTo(s + 1, y + across * .62, s - .6, y);
            g.fillStyle = linear(g, s, y, s + 4.7, y, [0, dark(color, .38)], [.55, color], [1, light(color, .38)]);
            g.fill();
        }
    }
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = linear(g, 0, 0, 0, WIDTH, [0, fade(dark(skin.deep, .6), .9)], [.16, fade(skin.deep, .5)], [.34, fade(skin.deep, 0)], [.42, '#ffffff2e'],
        [.5, '#ffffff4a'], [.58, '#ffffff2e'], [.66, fade(skin.deep, 0)], [.84, fade(skin.deep, .5)], [1, fade(dark(skin.deep, .6), .9)]);
    g.fillRect(0, 0, STRIP, WIDTH);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = skin.rim;
    g.fillRect(0, 1, STRIP, .9); g.fillRect(0, WIDTH - 1.9, STRIP, .9);
    textures.set(key, canvas);
    return canvas;
}

const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const taper = length => Math.min(56, length * .8);
function girth(s, length, bulges) {
    let width = (.72 + .2 * smooth(s / 22)) * (.02 + .98 * Math.max(0, Math.min(1, (length - s) / taper(length))) ** .62);
    for (const bulge of bulges) width += .3 * Math.exp(-(((s - bulge) / 9) ** 2));
    return width;
}

// points come from smoothPath with its default step.
// offset is how far along the whole snake this line starts; total is the whole snake's length.
export function drawBody(g, skin, { points, length }, { scale, offset = 0, total = length, thick = 1, bulges = [], greyTo = 0, glowing = true }) {
    const base = g.getTransform();
    if (glowing && points.length > 1) {
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.lineCap = g.lineJoin = 'round';
        g.beginPath();
        for (let i = 0; i < points.length; i += 3) g.lineTo(points[i].x, points[i].y);
        for (const [width, alpha] of [[34, .028], [31, .032], [28, .036], [25, .04], [22, .05]]) { g.lineWidth = width; g.strokeStyle = fade(skin.rim, alpha); g.stroke(); }
        g.restore();
    }
    // A soft shadow lifts the snake off the ground.
    g.save(); g.translate(0, 3.5); g.lineCap = g.lineJoin = 'round'; g.beginPath();
    for (let i = 0; i < points.length - 4; i += 3) g.lineTo(points[i].x, points[i].y);
    g.lineWidth = 15; g.strokeStyle = '#00000055'; g.stroke(); g.restore();

    const lively = skinTexture(skin, scale), grey = greyTo > 0 ? skinTexture(stunned(skin), scale) : null;
    // Straight, even stretches are drawn a whole cell at a time, which keeps very long snakes fast.
    const even = i => {
        const near = offset + (i - RUN + 1) * STEP, far = offset + i * STEP;
        if (near < 24 || far > total - taper(total) - 2 || (grey && near < greyTo && far >= greyTo) || bulges.some(s => s > near - 32 && s < far + 32)) return false;
        for (let k = 0; k < RUN; k++) if (Math.abs(points[i - k].angle - points[i].angle) > 1e-6) return false;
        return true;
    };
    for (let i = points.length - 1; i >= 0; i--) {
        let long = STEP + 1.6;
        if (i >= RUN && even(i)) { i -= RUN - 1; long = RUN * STEP + 1; }
        // On a bend the outside edge needs longer slices to stay closed.
        else if (Math.abs((points[i + 1] || points[i]).angle - (points[i - 1] || points[i]).angle) > .02) long = STEP + 4;
        const { x, y, angle } = points[i], s = offset + i * STEP, tall = WIDTH * thick * girth(s, total, bulges);
        if (s > total || s < 0) continue;
        const cos = Math.cos(angle), sin = Math.sin(angle);
        g.setTransform(base.a * cos, base.d * sin, -base.a * sin, base.d * cos, base.e + base.a * x, base.f + base.d * y);
        g.drawImage(s < greyTo ? grey : lively, (s % PERIOD) * scale, 0, long * scale, WIDTH * scale, -.8, -tall / 2, long, tall);
    }
    g.setTransform(base);
}

function headShape(g) {
    g.beginPath();
    g.moveTo(-11, 0);
    g.bezierCurveTo(-11, -6, -8, -8, -5, -10.4);
    g.bezierCurveTo(-1, -12.6, 5, -10.6, 9, -7.4);
    g.bezierCurveTo(13, -5.4, 15, -3.2, 15, 0);
    g.bezierCurveTo(15, 3.2, 13, 5.4, 9, 7.4);
    g.bezierCurveTo(5, 10.6, -1, 12.6, -5, 10.4);
    g.bezierCurveTo(-8, 8, -11, 6, -11, 0);
    g.closePath();
}

function eye(g, skin, side, { mood, blink, look }) {
    const x = 2.8, y = side * 6.9, wide = mood === 'scared' ? 1.14 : 1;
    disc(g, x - .2, y, 5.1 * wide, dark(skin.deep, .55), 4.7 * wide);
    if (mood === 'dead') {
        g.strokeStyle = '#ffffff'; g.lineWidth = 1.5; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 2.3, y - 2.3); g.lineTo(x + 2.3, y + 2.3); g.moveTo(x + 2.3, y - 2.3); g.lineTo(x - 2.3, y + 2.3); g.stroke();
        return;
    }
    if (mood === 'happy' || blink > .6) {
        g.strokeStyle = mood === 'happy' ? skin.accent : mix(skin.base, skin.deep, .3); g.lineWidth = 1.7; g.lineCap = 'round';
        disc(g, x, y, 4.2, mix(skin.base, skin.deep, .25), 3.9);
        g.beginPath(); g.arc(x - 1.6, y, 3, -1.05, 1.05); g.stroke();
        return;
    }
    disc(g, x, y, 4.3 * wide, radial(g, x + 1, y - 1, 5.4, [0, '#ffffff'], [.4, light(skin.eye, .45)], [.8, skin.eye], [1, dark(skin.eye, .45)]), 3.95 * wide);
    const px = x + .7 + look.x * 1.4, py = y + look.y * 1.2;
    disc(g, px, py, mood === 'scared' ? 1.1 : 2.5, '#0a0a18', mood === 'scared' ? 1.1 : 1.75);
    disc(g, px + 1, py - .9, mood === 'scared' ? .5 : .95, '#ffffff');
    if (mood !== 'scared') {
        // A heavy brow gives the snake some attitude.
        g.strokeStyle = dark(skin.deep, .3); g.lineWidth = 1.5; g.lineCap = 'round';
        g.beginPath(); g.arc(x, y, 4.7, side > 0 ? -2.5 : .75, side > 0 ? -.75 : 2.5); g.stroke();
    }
}

function skull(g, skin, face) {
    headShape(g);
    g.fillStyle = radial(g, 1, 0, 17, [0, light(skin.base, .32)], [.45, skin.base], [1, skin.deep]);
    g.fill();
    g.save(); g.clip();
    // Crown marking and large head plates.
    g.fillStyle = skin.mark;
    g.beginPath(); g.moveTo(-12, -3.2); g.quadraticCurveTo(-3, -5.4, 1, 0); g.quadraticCurveTo(-3, 5.4, -12, 3.2); g.fill();
    g.strokeStyle = skin.accent; g.lineWidth = .9; g.stroke();
    g.strokeStyle = fade(skin.deep, .5); g.lineWidth = .6;
    g.beginPath();
    for (const side of [-1, 1]) {
        g.moveTo(2, 0); g.quadraticCurveTo(6, side * 1.2, 8.6, side * 4.4);
        g.moveTo(8.6, side * 4.4); g.quadraticCurveTo(9.8, side * 2, 11, 0);
        g.moveTo(-9, side * 6); g.quadraticCurveTo(-5, side * 6.4, -3.6, side * 10);
    }
    g.stroke();
    disc(g, 8, 0, 4.6, '#ffffff38', 2.1);
    g.restore();
    headShape(g);
    g.strokeStyle = skin.rim; g.lineWidth = 1.05; g.stroke();
    for (const side of [-1, 1]) disc(g, 12.6, side * 2, .85, dark(skin.deep, .6), .6, side * .6);
    for (const side of [-1, 1]) eye(g, skin, side, face);
}

function tongue(g, reach) {
    if (reach <= 0) return;
    const end = 14 + 9 * reach, sway = Math.sin(reach * 9) * 1.1;
    g.strokeStyle = '#ff3d77'; g.lineWidth = 1.5; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(12, 0); g.quadraticCurveTo(16, sway, end, sway);
    g.moveTo(end + 4 * reach, sway - 2.8 * reach); g.lineTo(end, sway); g.lineTo(end + 4 * reach, sway + 2.8 * reach); g.stroke();
}

// What some skins wear behind the eyes, in head units.
function crest(g, skin, size) {
    if (!skin.crest) return;
    const k = skin.crest === 'horns' ? 1 / 1.42 * Math.max(1, size > 1.3 ? 1 : 1.15) : 1;
    g.save(); g.scale(k, k); g.lineWidth = .8; g.lineCap = g.lineJoin = 'round';
    if (skin.crest === 'horns') {
        g.fillStyle = '#ffcf4a'; g.strokeStyle = '#6a3a00';
        for (const side of [-1, 1]) for (const [x, y, long] of [[-6, 9, 14], [-11, 5, 11]]) { g.beginPath(); g.moveTo(x + 3, side * y); g.quadraticCurveTo(x - long * .5, side * (y + long * .5), x - long, side * (y + long * .3)); g.quadraticCurveTo(x - long * .4, side * (y + 1), x - 2, side * (y - 4)); g.closePath(); g.fill(); g.stroke(); }
    } else if (skin.crest === 'feelers') {
        for (const side of [-1, 1]) { g.strokeStyle = skin.mark; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-2, side * 4); g.quadraticCurveTo(-6, side * 11, -12, side * 12); g.stroke(); disc(g, -12.4, side * 12, 2.4, skin.mark); disc(g, -12.9, side * 11.5, .9, light(skin.rim, .4)); }
    } else if (skin.crest === 'fins') {
        for (const side of [-1, 1]) {
            g.fillStyle = linear(g, -4, side * 8, -14, side * 17, [0, skin.mark], [1, fade(skin.accent, .85)]); g.strokeStyle = skin.rim;
            g.beginPath(); g.moveTo(-1, side * 9); g.quadraticCurveTo(-6, side * 17, -16, side * 17); g.quadraticCurveTo(-12.6, side * 13.6, -14.6, side * 11); g.quadraticCurveTo(-11, side * 9.6, -11, side * 6); g.closePath(); g.fill(); g.stroke();
        }
    } else {
        g.fillStyle = linear(g, -14, 0, -2, 0, [0, '#fff2a0'], [1, '#e08a10']); g.strokeStyle = '#7a4200';
        g.beginPath(); g.moveTo(-3, -6); g.lineTo(-13, -8.4); g.lineTo(-9, -3.4); g.lineTo(-14.6, 0); g.lineTo(-9, 3.4); g.lineTo(-13, 8.4); g.lineTo(-3, 6); g.quadraticCurveTo(-5, 0, -3, -6); g.fill(); g.stroke();
        for (const [x, y, c] of [[-13, -8.4, '#4fe9ff'], [-14.6, 0, '#ffffff'], [-13, 8.4, '#4fe9ff'], [-5.6, 0, '#4fe9ff']]) disc(g, x, y, 1.5, c);
    }
    g.restore();
}
// A small curled-up portrait for the skin picker and the match screen.
export function paintSnake(canvas, skin, ratio = 2) {
    const g = canvas.getContext('2d'); canvas.width = 140 * ratio; canvas.height = 84 * ratio;
    g.scale(ratio, ratio);
    const line = [];
    for (let x = 96; x > 44; x -= 4) line.push({ x, y: 27 });
    for (let a = 0; a <= Math.PI; a += .26) line.push({ x: 44 - Math.sin(a) * 16, y: 43 - Math.cos(a) * 16 });
    for (let x = 44; x < 122; x += 4) line.push({ x, y: 59 + Math.sin((x - 44) / 12) * 2 });
    const path = smoothPath(line, 2, 2);
    drawBody(g, skin, path, { scale: ratio });
    drawHead(g, skin, { x: 97, y: 27, angle: 0, size: 1.3, tongue: .8, look: { x: 1, y: .3 } });
}

// face: mood 'calm' | 'scared' | 'happy' | 'dead', plus mouth, tongue and blink from 0 to 1.
export function drawHead(g, skin, { x, y, angle, size = 1, mouth = 0, tongue: reach = 0, blink = 0, mood = 'calm', look = { x: 0, y: 0 } }) {
    const colors = mood === 'dead' ? stunned(skin) : skin, face = { mood, blink, look };
    g.save();
    g.translate(x, y); g.rotate(angle); g.scale(size, size);
    if (mood === 'dead') reach = Math.max(reach, .8);
    if (mouth < .05) { tongue(g, reach); skull(g, colors, face); crest(g, colors, size); g.restore(); return; }
    // The jaws swing open around the back of the head, showing the mouth and fangs.
    const swing = mouth * .42;
    g.fillStyle = radial(g, 1, 0, 15, [0, '#3a0420'], [.6, '#a3123f'], [1, '#ff4f78']);
    g.beginPath(); g.moveTo(-6, 0); g.arc(-6, 0, 17, -swing, swing); g.closePath(); g.fill();
    tongue(g, mouth * .25);
    for (const side of [-1, 1]) {
        g.save();
        g.translate(-6, 0); g.rotate(side * swing); g.translate(6, 0);
        g.fillStyle = '#ffffff';
        g.beginPath(); g.moveTo(11.4, side * .4); g.lineTo(10, -side * 3.6 * mouth); g.lineTo(8.4, side * .4); g.fill();
        g.beginPath(); g.rect(-20, side > 0 ? 0 : -20, 40, 20); g.clip();
        skull(g, colors, face);
        g.restore();
    }
    crest(g, colors, size);
    g.restore();
}
