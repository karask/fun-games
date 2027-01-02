import { light, dark, fade, mix, gradient, radial, random, surface, glow } from './paint.mjs?v=stage-5';
import { drawWell } from './power-art.mjs?v=stage-5';
import { place } from './obstacles.mjs?v=stage-5';

// How obstacles look in each world. Bumpers and bars are painted once and kept.
const TAU = Math.PI * 2, K = 4, kept = new Map();
function sprite(key, w, h, paint) {
    if (!kept.has(key)) {
        const canvas = surface(w * K, h * K), g = canvas.getContext('2d');
        g.scale(K, K); g.translate(w / 2, h / 2); g.lineJoin = 'round'; paint(g); kept.set(key, { canvas, w, h });
    }
    return kept.get(key);
}
const stamp = (g, { canvas, w, h }, x, y) => g.drawImage(canvas, x - w / 2, y - h / 2, w, h);
const disc = (g, r, fill, x = 0, y = 0) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const dome = (g, r, color) => disc(g, r, radial(g, -r * .35, -r * .35, r * 1.5, [0, light(color, .6)], [.45, color], [1, dark(color, .7)]));
const star = (g, points, far, near) => { g.beginPath(); for (let i = 0; i < points * 2; i++) { const a = i / points * Math.PI, q = i % 2 ? near : far; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); };

const POSTS = {
    skyline(g, r) { // Neon pylon.
        disc(g, r, '#0b0a1e'); g.strokeStyle = '#ffffff33'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r - .5, 0, TAU); g.stroke(); dome(g, r * .84, '#4a3f8f');
        for (const [q, color] of [[.78, '#ff4fa8'], [.5, '#4fe3ff']]) { g.strokeStyle = fade(color, .35); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, r * q, 0, TAU); g.stroke(); g.strokeStyle = light(color, .5); g.lineWidth = 1.5; g.stroke(); }
        disc(g, r * .2, '#ffffff');
    },
    lagoon(g, r) { // Buoy with a rope ring.
        disc(g, r, '#07344a'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff6e8' : '#ff4f4f'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * .95, i / 8 * TAU, (i + 1) / 8 * TAU); g.fill(); }
        disc(g, r * .95, radial(g, -r * .4, -r * .4, r * 1.7, [0, '#ffffff77'], [.5, '#ffffff00'], [1, '#00102499'])); dome(g, r * .46, '#ffd34d'); disc(g, r * .14, '#fff8d8', -r * .1, -r * .1);
    },
    magma(g, r) { // Basalt column with a molten heart.
        g.beginPath(); for (let i = 0; i < 7; i++) g.lineTo(Math.cos(i / 7 * TAU) * r * 1.06, Math.sin(i / 7 * TAU) * r * 1.06); g.closePath(); g.fillStyle = gradient(g, -r, -r, r, r, [0, '#8a7078'], [1, '#2a1a20']); g.fill(); g.strokeStyle = '#120608'; g.lineWidth = 1.4; g.stroke();
        disc(g, r * .62, '#1a0a0c'); disc(g, r * .54, radial(g, 0, 0, r * .56, [0, '#fff6c8'], [.4, '#ffb52e'], [1, '#d83a08'])); g.strokeStyle = '#ff7a1c'; g.lineWidth = 1.2; for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(Math.cos(i / 7 * TAU) * r * .6, Math.sin(i / 7 * TAU) * r * .6); g.lineTo(Math.cos(i / 7 * TAU) * r, Math.sin(i / 7 * TAU) * r); g.stroke(); }
    },
    aurora(g, r) { // Cut crystal.
        star(g, 6, r * 1.08, r * .86); g.fillStyle = gradient(g, -r, -r, r, r, [0, '#f4fdff'], [.5, '#7fd6f5'], [1, '#2a6fb0']); g.fill(); g.strokeStyle = '#e8fbff'; g.lineWidth = 1.2; g.stroke();
        for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#ffffff3c' : '#0f4a8a33'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(i / 6 * TAU) * r, Math.sin(i / 6 * TAU) * r); g.lineTo(Math.cos((i + 1) / 6 * TAU) * r, Math.sin((i + 1) / 6 * TAU) * r); g.fill(); } star(g, 6, r * .42, r * .34); g.fillStyle = '#ffffffb0'; g.fill();
    },
    orbit(g, r) { // Small moon.
        dome(g, r, '#b7adc9'); const n = random(12); for (let i = 0; i < 9; i++) { const a = n() * TAU, d = Math.sqrt(n()) * r * .74, q = r * (.08 + n() * .16); disc(g, q, '#4d436688', Math.cos(a) * d, Math.sin(a) * d); disc(g, q * .8, '#8d82a5aa', Math.cos(a) * d + .6, Math.sin(a) * d + .6); }
        g.strokeStyle = '#e9dcff88'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, r - .5, 2.6, 5.2); g.stroke();
    },
};
function hull(g, r, half, fill) { g.beginPath(); g.roundRect(-r, -half - r, r * 2, half * 2 + r * 2, r); g.fillStyle = fill; g.fill(); }
const BARS = {
    skyline(g, r, half) { // Flying taxi, from above.
        const end = half + r; hull(g, r, half, gradient(g, -r, 0, r, 0, [0, '#a86a00'], [.3, '#ffcf3d'], [.7, '#ffb51f'], [1, '#8a5200'])); g.strokeStyle = '#3a2200'; g.lineWidth = 1; g.stroke();
        g.fillStyle = '#122040'; g.beginPath(); g.roundRect(-r * .7, -end * .45, r * 1.4, end * .28, 2); g.fill(); g.beginPath(); g.roundRect(-r * .7, end * .28, r * 1.4, end * .22, 2); g.fill(); g.fillStyle = '#7fe9ff99'; g.fillRect(-r * .5, -end * .42, r * .5, end * .22);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1a1a1a' : '#ffffff'; g.fillRect(-r * .6 + i * r * .3, -3 + j * 3, r * .3, 3); }
        for (const s of [-1, 1]) { disc(g, 1.8, '#fff6cf', s * r * .55, -end + 3); disc(g, 1.8, '#ff3b52', s * r * .55, end - 3); }
    },
    magma(g, r, half) { // Iron gate with glowing seams.
        hull(g, r, half, gradient(g, -r, 0, r, 0, [0, '#3a3240'], [.35, '#a79fb5'], [1, '#2a222c'])); g.strokeStyle = '#120a10'; g.lineWidth = 1.2; g.stroke(); const n = Math.max(2, Math.round(half / 11));
        for (let i = 0; i <= n; i++) { const y = -half + i * half * 2 / n; g.fillStyle = '#ff6a1f'; g.fillRect(-r + 1.5, y - 1.6, r * 2 - 3, 3.2); g.fillStyle = '#ffe08a'; g.fillRect(-r + 2.5, y - .6, r * 2 - 5, 1.2); }
    },
    aurora(g, r, half) { // Old tree trunk in the ice.
        hull(g, r, half, gradient(g, -r, 0, r, 0, [0, '#3d2a24'], [.35, '#a8795a'], [1, '#33221e'])); g.strokeStyle = '#1c100c'; g.lineWidth = 1; g.stroke(); g.strokeStyle = '#5a3c2c'; for (const x of [-.45, 0, .45]) { g.beginPath(); g.moveTo(x * r, -half); g.bezierCurveTo(x * r + 2, -half / 3, x * r - 2, half / 3, x * r, half); g.stroke(); }
        g.fillStyle = '#f4fcff'; for (const y of [-half * .7, half * .15, half * .8]) { g.beginPath(); g.ellipse(-r * .3, y, r * .7, 5, .2, 0, TAU); g.fill(); }
    },
};
function slab(g, r, half, seed) { // Block of ice.
    const n = random(seed); g.beginPath(); g.moveTo(-r, -half - r + 3); g.lineTo(-r + 4, -half - r); g.lineTo(r - 2, -half - r + 1); g.lineTo(r, -half); g.lineTo(r - 1, half + r - 4); g.lineTo(r - 5, half + r); g.lineTo(-r + 2, half + r - 1); g.closePath();
    g.fillStyle = gradient(g, -r, -half, r, half, [0, '#effcff'], [.4, '#8fdcf7'], [1, '#3c8fd0']); g.fill(); g.strokeStyle = '#f4feff'; g.lineWidth = 1.5; g.stroke(); g.save(); g.clip(); g.strokeStyle = '#ffffffaa'; g.lineWidth = 1;
    for (let i = 0; i < 4; i++) { const y = -half + n() * half * 2; g.beginPath(); g.moveTo(-r, y); g.lineTo(-r * .1, y + n() * 9 - 4); g.lineTo(r, y + n() * 16 - 8); g.stroke(); } g.fillStyle = '#ffffff66'; g.fillRect(-r + 2.5, -half - r, 2.6, half * 2 + r * 2); g.restore();
}

const wrap = (v, n) => ((v % n) + n) % n;
// Zones lie on the glass, under everything else.
export function drawZones(g, match, world, t) {
    const height = match.height;
    g.save(); g.globalCompositeOperation = 'lighter';
    match.things.forEach((thing, i) => {
        if (thing.kind === 'well') drawWell(g, thing, height, t);
        else if (thing.kind === 'flow') {
            const w = thing.w, h = thing.h * height, x = thing.x - w / 2, y = thing.y * height - h / 2, down = Math.sign(thing.push);
            g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
            g.fillStyle = gradient(g, x, 0, x + w, 0, [0, '#5fe8ff00'], [.25, '#5fe8ff26'], [.75, '#5fe8ff26'], [1, '#5fe8ff00']); g.fillRect(x, y, w, h);
            g.lineCap = 'round';
            for (let k = 0; k < Math.round(w * h / 1500); k++) {
                const px = x + 8 + (k * 37.7) % (w - 16), long = 14 + k % 4 * 7, py = y + wrap(k * 61.3 + down * t * (90 + k % 5 * 22), h + 60) - 30, edge = Math.sin((px - x) / w * Math.PI);
                g.strokeStyle = fade('#bff8ff', .5 * edge); g.lineWidth = 1.6; g.beginPath(); g.moveTo(px, py - down * long); g.lineTo(px, py); g.stroke();
                g.beginPath(); g.moveTo(px - 4, py - down * 4); g.lineTo(px, py); g.lineTo(px + 4, py - down * 4); g.stroke();
            }
            g.restore();
        } else if (thing.kind === 'boost') {
            const x = thing.x, y = thing.y * height, beat = (t * 1.4) % 1, hit = match.glowing?.[i] || 0;
            glow(g, x, y, thing.r * (2.1 + hit * 1.6), '#ff9a2e', .6 + hit * .4);
            g.strokeStyle = '#ffd98a'; g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, thing.r, 0, TAU); g.stroke(); g.strokeStyle = fade('#ffb84f', 1 - beat); g.lineWidth = 2; g.beginPath(); g.arc(x, y, thing.r * (.3 + beat * .9), 0, TAU); g.stroke();
            // Lightning bolt.
            g.fillStyle = '#fff3cf'; g.beginPath(); for (const [a, b] of [[3, -12], [-7, 2], [-1, 2], [-3, 12], [7, -2], [1, -2]]) g.lineTo(x + a, y + b); g.closePath(); g.fill();
        } else if (thing.kind === 'portal') {
            const shut = (match.ball.used || 0) & 1 << i, tones = ['#a86bff', '#3fe6c8', '#ff8f4f'], tone = tones[match.things.slice(0, i).filter(other => other.kind === 'portal').length % 3];
            for (const [x, y, turn] of [[thing.x, thing.y * height, 1], [thing.x2, thing.y2 * height, -1]]) {
                const r = thing.r * (shut ? .62 : 1); glow(g, x, y, r * 2.4, tone, shut ? .3 : .85);
                g.save(); g.globalCompositeOperation = 'source-over'; disc(g, r, radial(g, x, y, r, [0, '#03020c'], [.55, '#0a0628'], [1, dark(tone, .35)]), x, y); g.restore();
                g.lineCap = 'round'; for (let k = 0; k < 4; k++) { g.strokeStyle = fade(light(tone, .45), shut ? .3 : .9); g.lineWidth = 2.2; g.beginPath(); for (let q = 0; q < 9; q++) { const a = turn * (t * 2.6 + q * .24) + k * TAU / 4, d = r * (1 - q / 11); g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } g.stroke(); }
            }
        }
    });
    g.restore();
}
export function drawThings(g, match, world, t) {
    match.things.forEach((thing, i) => {
        if (!['post', 'bar', 'block'].includes(thing.kind)) return;
        const now = place(thing, match.time, match.height), hit = match.glowing?.[i] || 0;
        if (thing.kind === 'block' && match.gone.has(i)) return;
        const color = { skyline: '#8f7bff', lagoon: '#ffb36b', magma: '#ff6a1f', aurora: '#7fe0ff', orbit: '#c9b0ff' }[world];
        g.save(); g.globalCompositeOperation = 'lighter'; g.translate(now.x, now.y); g.scale(1, (now.half + now.r) / now.r * .9); glow(g, 0, 0, now.r * (1.9 + hit), hit ? mix(color, '#ffffff', hit * .6) : color, .5 + hit * .5); g.restore();
        g.fillStyle = '#00000059'; g.beginPath(); g.roundRect(now.x - now.r + 4, now.y - now.half - now.r + 5, now.r * 2, (now.half + now.r) * 2, now.r); g.fill();
        g.save(); g.translate(now.x, now.y); const grow = 1 + hit * .14; g.scale(grow, grow);
        if (thing.kind === 'post') { if (world === 'orbit' || world === 'lagoon') g.rotate(t * .4 + i); stamp(g, sprite(`post/${world}/${now.r}`, now.r * 2.4, now.r * 2.4, c => POSTS[world](c, now.r)), 0, 0); } else {
            const half = Math.round(now.half), paint = thing.kind === 'block' ? c => slab(c, now.r, half, i + 3) : c => (BARS[world] || BARS.magma)(c, now.r, half);
            stamp(g, sprite(`${thing.kind}/${world}/${half}/${i}`, now.r * 2 + 6, half * 2 + now.r * 2 + 6, paint), 0, 0);
        }
        g.restore();
    });
}
