import { mix, light, fade, random, noise, surface, linear, disc, glow, rgb } from './paint.js';
import { LOOKS } from './looks.js';
import { paintTerrain } from './terrain-art.js';

// A single broad leaf with splits, veins and a lit edge.
function leaf(g, x, y, length, angle, color, edge, lit) {
    g.save(); g.translate(x, y); g.rotate(angle);
    const wide = length * .36, notches = 5;
    const outline = () => {
        g.beginPath(); g.moveTo(0, 0);
        for (const side of [-1, 1]) {
            const order = side < 0 ? [0, 1, 2, 3, 4] : [4, 3, 2, 1, 0];
            for (const i of order) {
                const a = i / notches, b = (i + .78) / notches, w = t => side * wide * Math.sin(Math.PI * Math.min(1, t * .9 + .1)) ** .7;
                const near = [length * (b + .04), w(b) * .42], tip = [length * Math.min(1, b + .12), w(b)], back = [length * (a + .02), w(a + .05)];
                if (side < 0) { g.quadraticCurveTo(...back, ...tip); g.lineTo(...near); } else { g.lineTo(...near); g.lineTo(...tip); g.quadraticCurveTo(...back, length * a, side * wide * .12); }
            }
            if (side < 0) g.lineTo(length * 1.08, 0);
        }
        g.closePath();
    };
    outline(); g.fillStyle = linear(g, 0, 0, length, 0, [0, color], [1, mix(color, edge, .22 * lit)]); g.fill();
    g.strokeStyle = fade(edge, .32 * lit); g.lineWidth = Math.max(.6, length * .006); g.stroke();
    g.strokeStyle = fade(edge, .25 * lit);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(length, 0);
    for (let i = 1; i < 6; i++) for (const side of [-1, 1]) { g.moveTo(length * i / 7, 0); g.lineTo(length * (i / 7 + .12), side * wide * .5); }
    g.stroke(); g.restore();
}
function fern(g, x, y, length, angle, color, edge, lit) {
    g.save(); g.translate(x, y); g.rotate(angle); g.lineCap = 'round';
    for (let i = 1; i <= 16; i++) for (const side of [-1, 1]) {
        const t = i / 17, px = length * t, py = -length * .12 * t * t, r = length * .2 * Math.sin(Math.PI * (t * .8 + .18));
        disc(g, px + r * .35, py + side * r * .5, r * .56, mix(color, edge, .28 * lit * t), r * .15, side * 1.05);
    }
    g.strokeStyle = fade(edge, .4 * lit); g.lineWidth = Math.max(.6, length * .01);
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(length * .5, 0, length, -length * .12); g.stroke(); g.restore();
}
function toadstool(g, x, y, size, color) {
    glow(g, x, y - size * .8, size * 2.6, color, .3);
    g.fillStyle = linear(g, x - size * .2, 0, x + size * .2, 0, [0, mix(color, '#0a1030', .55)], [.5, light(color, .6)], [1, mix(color, '#0a1030', .6)]);
    g.beginPath(); g.moveTo(x - size * .13, y - size); g.quadraticCurveTo(x - size * .08, y - size * .4, x - size * .2, y); g.lineTo(x + size * .2, y); g.quadraticCurveTo(x + size * .08, y - size * .4, x + size * .13, y - size); g.fill();
    g.fillStyle = linear(g, 0, y - size * 1.6, 0, y - size * .8, [0, light(color, .45)], [.6, color], [1, mix(color, '#0a1030', .5)]);
    g.beginPath(); g.moveTo(x - size * .7, y - size * .85); g.bezierCurveTo(x - size * .6, y - size * 1.75, x + size * .6, y - size * 1.75, x + size * .7, y - size * .85); g.quadraticCurveTo(x, y - size * .65, x - size * .7, y - size * .85); g.fill();
    for (const [dx, dy, r] of [[-.3, -1.15, .09], [.08, -1.33, .11], [.36, -1.08, .07]]) disc(g, x + dx * size, y + dy * size, r * size, '#ffffffb0', r * size * .7);
}

// Branching coral with round tips.
function coral(g, x, y, length, angle, color, edge, lit) {
    const branch = (x0, y0, size, turn, depth) => {
        const x1 = x0 + Math.cos(turn) * size, y1 = y0 + Math.sin(turn) * size;
        g.lineWidth = length * .035 * (depth + 1); g.strokeStyle = mix(color, edge, .1 * lit * (4 - depth));
        g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(turn + .5) * size * .5, y0 + Math.sin(turn + .5) * size * .5, x1, y1); g.stroke();
        if (!depth) { disc(g, x1, y1, length * .035, mix(color, edge, .55 * lit)); return; }
        for (const bend of depth === 3 ? [-.62, -.05, .55] : [-.5, .42]) branch(x1, y1, size * .72, turn + bend, depth - 1);
    };
    g.save(); g.lineCap = 'round'; branch(x, y, length * .36, angle, 3); g.restore();
}
function kelp(g, x, y, length, angle, color, edge, lit) {
    g.save(); g.translate(x, y); g.rotate(angle);
    for (const [shift, size] of [[-.1, .8], [.1, .9], [0, 1]]) {
        const end = length * size, at = t => shift * length + Math.sin(t * 7 + shift * 20) * length * .06;
        g.beginPath(); g.moveTo(0, at(0) - length * .03);
        for (let i = 1; i <= 12; i++) g.lineTo(end * i / 12, at(i / 12) - length * .05 * Math.sin(Math.PI * Math.min(1, i / 12 + .15)) * (i % 2 ? 1 : .6));
        for (let i = 12; i >= 0; i--) g.lineTo(end * i / 12, at(i / 12) + length * .05 * Math.sin(Math.PI * Math.min(1, i / 12 + .15)) * (i % 2 ? .6 : 1));
        g.closePath(); g.fillStyle = linear(g, 0, 0, end, 0, [0, color], [1, mix(color, edge, .3 * lit)]); g.fill();
        g.strokeStyle = fade(edge, .3 * lit); g.lineWidth = Math.max(.5, length * .006); g.stroke();
    }
    g.restore();
}
// A jagged basalt spike with a glowing crack.
function spike(g, x, y, length, angle, color, edge, lit) {
    g.save(); g.translate(x, y); g.rotate(angle);
    const w = length * .2;
    g.beginPath(); g.moveTo(0, -w); g.lineTo(length * .3, -w * .72); g.lineTo(length * .42, -w * .8); g.lineTo(length * .74, -w * .22); g.lineTo(length, 0); g.lineTo(length * .66, w * .36); g.lineTo(length * .5, w * .5); g.lineTo(length * .22, w * .94); g.lineTo(0, w); g.closePath();
    g.fillStyle = linear(g, 0, -w, 0, w, [0, mix(color, edge, .2 * lit)], [.45, color], [1, mix(color, '#000000', .35)]); g.fill();
    g.strokeStyle = fade(edge, .3 * lit); g.lineWidth = Math.max(.6, length * .007); g.stroke();
    g.strokeStyle = fade(edge, .75 * lit); g.lineWidth = Math.max(.7, length * .012); g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, w * .1); g.lineTo(length * .18, -w * .2); g.lineTo(length * .3, w * .16); g.lineTo(length * .48, -w * .1); g.lineTo(length * .62, w * .06); g.moveTo(length * .3, w * .16); g.lineTo(length * .4, w * .42); g.stroke();
    g.restore();
}
function crystal(g, x, y, length, angle, color, edge, lit) {
    for (const [turn, size] of [[-.42, .62], [.46, .55], [0, 1]]) {
        g.save(); g.translate(x, y); g.rotate(angle + turn);
        const end = length * size, w = end * .13, neck = end * .78;
        const side = (y0, y1, tint) => { g.fillStyle = linear(g, 0, 0, end, 0, [0, mix(color, '#000018', .25)], [1, mix(color, edge, tint * lit)]); g.beginPath(); g.moveTo(0, y0); g.lineTo(neck, y0); g.lineTo(end, 0); g.lineTo(neck, y1); g.lineTo(0, y1); g.fill(); };
        side(-w, -w * .2, .62); side(-w * .2, w * .5, .3); side(w * .5, w, .12);
        g.strokeStyle = fade(edge, .45 * lit); g.lineWidth = Math.max(.6, length * .005);
        g.beginPath(); g.moveTo(0, -w); g.lineTo(neck, -w); g.lineTo(end, 0); g.lineTo(neck, w); g.lineTo(0, w); g.moveTo(0, -w * .2); g.lineTo(neck, -w * .2); g.lineTo(end, 0); g.stroke(); g.restore();
    }
}
function pine(g, x, y, length, angle, color, edge, lit) {
    g.save(); g.translate(x, y); g.rotate(angle);
    for (let i = 0; i < 5; i++) {
        const from = length * (.1 + i * .17), to = from + length * .3, w = length * (.27 - i * .045);
        g.beginPath(); g.moveTo(to, 0); g.quadraticCurveTo(from + length * .1, -w * .5, from, -w); g.quadraticCurveTo(from + length * .05, 0, from, w); g.quadraticCurveTo(from + length * .1, w * .5, to, 0);
        g.fillStyle = mix(color, edge, .08 * i * lit); g.fill();
        g.beginPath(); g.moveTo(to, 0); g.quadraticCurveTo(from + length * .1, -w * .5, from, -w); g.quadraticCurveTo(from + length * .12, -w * .36, to, 0); g.fillStyle = fade(edge, .5 * lit); g.fill();
    }
    g.restore();
}
function rock(g, x, y, length, angle, color, edge, lit) {
    const r = length * .3, next = random(Math.round(x * 7 + y)), cx = x + Math.cos(angle) * length * .55, cy = y + Math.sin(angle) * length * .55;
    g.beginPath(); for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2, d = r * (.78 + next() * .36); g.lineTo(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } g.closePath();
    g.fillStyle = linear(g, cx - r, cy - r, cx + r, cy + r, [0, mix(color, edge, .38 * lit)], [.5, color], [1, mix(color, '#000000', .5)]); g.fill();
    g.strokeStyle = fade(edge, .35 * lit); g.lineWidth = Math.max(.6, r * .03); g.stroke();
    for (const [dx, dy, s] of [[-.3, -.2, .2], [.25, .15, .26], [.1, -.5, .12]]) { disc(g, cx + dx * r, cy + dy * r, s * r, mix(color, '#000000', .35), s * r * .8); disc(g, cx + dx * r + r * .03, cy + dy * r + r * .04, s * r * .8, color, s * r * .62); }
}
const PLANTS = { leaf, fern, coral, kelp, spike, crystal, pine, rock };

// What stands in the distance, between the sky and the nearest plants.
const MIDDLE = {
    trunks(g, width, height, size, { sky }, next) {
        for (let i = 0; i < 11; i++) {
            const x = (i + next()) / 11 * width, w = size * (.018 + next() * .03);
            g.fillStyle = linear(g, 0, 0, 0, height, [0, fade(sky[0], .9)], [.6, fade(mix(sky[1], '#02060f', .45), .75)], [1, fade(sky[2], .1)]);
            g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * .4, height * .5, x - w * 1.5, height); g.lineTo(x + w * 1.5, height); g.quadraticCurveTo(x + w * .4, height * .5, x + w, 0); g.fill();
        }
    },
    rays(g, width, height, size, { edge }, next) {
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 9; i++) {
            const x = (i + next()) / 9 * width, w = size * (.02 + next() * .05);
            g.fillStyle = linear(g, 0, 0, 0, height * .85, [0, fade(edge, .17)], [1, fade(edge, 0)]);
            g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 2.6 - size * .2, height); g.lineTo(x - w * 2.6 - size * .2, height); g.fill();
        }
        g.restore();
        for (let i = 0; i < 46; i++) { const r = 1.5 + next() * 6, x = next() * width, y = next() * height; g.strokeStyle = '#d5fbff66'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); disc(g, x - r * .35, y - r * .35, r * .2, '#ffffffaa'); }
    },
    volcanoes(g, width, height, size, { sky, bloom }, next) {
        for (let i = 0; i < 4; i++) {
            const x = (i + .2 + next() * .6) / 4 * width, top = height * (.34 + next() * .26), w = size * (.24 + next() * .16), mouth = w * .13;
            glow(g, x, top, size * .24, bloom[0], .7);
            g.fillStyle = linear(g, 0, top, 0, height, [0, mix(sky[0], sky[1], .5)], [1, sky[0]]);
            g.beginPath(); g.moveTo(x - mouth, top); g.quadraticCurveTo(x - w * .3, top + (height - top) * .5, x - w, height); g.lineTo(x + w, height); g.quadraticCurveTo(x + w * .3, top + (height - top) * .5, x + mouth, top); g.fill();
            disc(g, x, top, mouth, bloom[1], mouth * .25);
            g.strokeStyle = bloom[0]; g.lineWidth = Math.max(1.5, size * .006); g.lineJoin = 'round'; g.beginPath(); g.moveTo(x, top);
            for (let k = 1; k < 7; k++) g.lineTo(x + (next() - .5) * w * .1 * k, top + (height - top) * k / 7); g.stroke();
        }
    },
    aurora(g, width, height, size, { bloom, leaf: tones }, next) {
        g.save(); g.globalCompositeOperation = 'lighter';
        for (let band = 0; band < 3; band++) for (let x = 0; x < width; x += 3) {
            const y = height * (.16 + band * .1) + Math.sin(x / size * 5 + band * 2) * size * .07, tall = size * (.2 + .08 * Math.sin(x / size * 13 + band));
            g.fillStyle = linear(g, 0, y - tall, 0, y + size * .04, [0, fade(bloom[band % 2], 0)], [.75, fade(bloom[band % 2], .15)], [1, fade(bloom[band % 2], 0)]); g.fillRect(x, y - tall, 3, tall + size * .04);
        }
        g.restore();
        for (let layer = 0; layer < 2; layer++) for (let i = -1; i < 7; i++) {
            const x = (i + next()) / 6 * width, top = height * (.5 + layer * .12 + next() * .1), w = size * .26;
            g.fillStyle = linear(g, 0, top, 0, height, [0, mix(tones[1], tones[2], .6 - layer * .4)], [1, tones[0]]); g.beginPath(); g.moveTo(x, top); g.lineTo(x + w, height); g.lineTo(x - w, height); g.fill();
            g.fillStyle = '#eafcffaa'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + w * .2, top + (height - top) * .2); g.lineTo(x + w * .05, top + (height - top) * .15); g.lineTo(x - w * .08, top + (height - top) * .22); g.lineTo(x - w * .17, top + (height - top) * .17); g.fill();
        }
    },
    planets(g, width, height, size, { bloom }, next) {
        for (let i = 0; i < 5; i++) glow(g, next() * width, next() * height, size * (.2 + next() * .25), bloom[i % 4], .2);
        for (const [x, y, r, color, ring] of [[.8, .2, .1, bloom[3], true], [.16, .58, .055, bloom[0], false], [.62, .74, .035, bloom[1], false]]) {
            const cx = x * width, cy = y * height, radius = r * size;
            glow(g, cx, cy, radius * 2, color, .35);
            disc(g, cx, cy, radius, linear(g, cx - radius, cy - radius, cx + radius, cy + radius, [0, light(color, .5)], [.5, color], [1, '#0a0420']));
            if (ring) { g.strokeStyle = fade(light(color, .5), .8); g.lineWidth = radius * .12; g.beginPath(); g.ellipse(cx, cy, radius * 1.8, radius * .45, -.35, -.35, Math.PI + .35); g.stroke(); }
        }
    },
};

// The ground the snake moves on: dark enough that the snake and the food always stand out.
export function paintBoard(columns, rows, scale, world = LOOKS.jungle, terrain = null) {
    const W = columns * 20, H = rows * 20, canvas = surface(W * scale, H * scale), g = canvas.getContext('2d');
    const field = noise(7), small = surface(columns * 5, rows * 5), s = small.getContext('2d'), image = s.createImageData(small.width, small.height);
    const [low, mid, moss, violet] = world.soil.map(rgb);
    for (let y = 0, i = 0; y < small.height; y++) for (let x = 0; x < small.width; x++, i += 4) {
        const a = field(x / 22, y / 22), b = field(x / 13 + 31, y / 13 + 8), c = field(x / 30 + 11, y / 30 + 47);
        const green = Math.max(0, b - .52) * 2.6, purple = Math.max(0, c - .5) * 2.4;
        for (let k = 0; k < 3; k++) image.data[i + k] = (low[k] + (mid[k] - low[k]) * a) * (1 - green - purple * .5) + moss[k] * green + violet[k] * purple * .5;
        image.data[i + 3] = 255;
    }
    s.putImageData(image, 0, 0);
    g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, canvas.width, canvas.height);
    g.scale(scale, scale);
    const next = random(columns * 31 + rows), pick = list => list[Math.floor(next() * list.length)];
    // Plants creep in from the edges only, away from most of the play.
    for (let i = 0; i < 26; i++) {
        const side = i % 4, along = next(), deep = next() * 14;
        const [x, y, out] = side === 0 ? [along * W, -deep, Math.PI / 2] : side === 1 ? [W + deep, along * H, Math.PI] : side === 2 ? [along * W, H + deep, -Math.PI / 2] : [-deep, along * H, 0];
        g.globalAlpha = .55;
        PLANTS[world.plants[i % 3]](g, x, y, 38 + next() * 46, out + next() * 1.2 - .6, mix(world.soil[0], world.leaf[1], .7), world.edge, .45);
    }
    g.globalAlpha = 1;
    if (world.grass) for (let i = 0; i < columns * rows / 9; i++) {
        const x = next() * W, y = next() * H;
        g.strokeStyle = fade(pick(world.leaf), .75); g.lineWidth = .9; g.lineCap = 'round';
        g.beginPath(); for (const bend of [-3, 0, 3]) { g.moveTo(x, y); g.quadraticCurveTo(x + bend * .3, y - 3, x + bend, y - 4 - next() * 3); } g.stroke();
    }
    // The grid helps with judging distances.
    g.fillStyle = '#ffffff07';
    for (let y = 0; y < rows; y++) for (let x = y % 2; x < columns; x += 2) g.fillRect(x * 20, y * 20, 20, 20);
    g.strokeStyle = fade(world.line, .075); g.lineWidth = .7; g.beginPath();
    for (let x = 1; x < columns; x++) { g.moveTo(x * 20, 0); g.lineTo(x * 20, H); }
    for (let y = 1; y < rows; y++) { g.moveTo(0, y * 20); g.lineTo(W, y * 20); }
    g.stroke();
    for (const [x0, y0, x1, y1] of [[0, 0, 0, 34], [0, H, 0, H - 34], [0, 0, 34, 0], [W, 0, W - 34, 0]]) {
        g.fillStyle = linear(g, x0, y0, x1, y1, [0, fade(world.line, .2)], [.25, fade(world.line, .06)], [1, fade(world.line, 0)]); g.fillRect(0, 0, W, H);
    }
    if (terrain) paintTerrain(g, terrain, W, H, world);
    return canvas;
}

// The world behind the menu and around the board.
export function paintSurroundings(canvas, width, height, ratio, world = LOOKS.jungle) {
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    const g = canvas.getContext('2d'), size = Math.max(420, Math.min(1000, Math.max(width, height)));
    g.scale(ratio, ratio);
    g.fillStyle = linear(g, 0, 0, 0, height, [0, world.sky[0]], [.55, world.sky[1]], [1, world.sky[2]]); g.fillRect(0, 0, width, height);
    glow(g, width * .72, height * .2, size * .55, '#5a6bff', .28); glow(g, width * .2, height * .85, size * .5, world.edge, .16);
    const next = random(5), pick = list => list[Math.floor(next() * list.length)];
    for (let i = 0; i < world.stars; i++) disc(g, next() * width, next() * height * .6, .4 + next() * .9, `rgba(200,230,255,${.15 + next() * .5})`);
    MIDDLE[world.middle](g, width, height, size, world, next);
    for (let layer = 0; layer < 3; layer++) {
        const count = 7 + layer * 2, reach = size * (.3 - layer * .03);
        for (let i = 0; i < count; i++) for (const side of [0, 1]) {
            const y = (i + next()) / count * height, x = side ? width + reach * .12 : -reach * .12;
            PLANTS[pick(world.plants)](g, x, y, reach * (.6 + next() * .5), (side ? Math.PI : 0) + (next() - .5) * 1.5, world.leaf[2 - layer], world.edge, .9 - layer * .3);
        }
        const across = Math.ceil(width / (reach * .42));
        for (let i = 0; i <= across; i++) PLANTS[pick(world.plants)](g, i / across * width, height + reach * .12, reach * (.42 + next() * .36), -Math.PI / 2 + (next() - .5) * 1.1, world.leaf[2 - layer], world.edge, .9 - layer * .3);
        if (layer === 1 && world.middle === 'trunks') for (let i = 0; i < Math.max(4, width / 170); i++) toadstool(g, next() * width, height - size * .01 - next() * size * .05, size * (.03 + next() * .04), pick(world.bloom));
    }
    for (let i = 0; i < 26; i++) { const x = next() * width, y = next() * height, color = pick(world.bloom); glow(g, x, y, 9, color, .6); disc(g, x, y, 1.2, light(color, .7)); }
}
