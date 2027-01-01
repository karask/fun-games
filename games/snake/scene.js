import { mix, light, fade, random, noise, surface, linear, disc, glow, rgb } from './paint.js';

// One palette per place, so later worlds only need new colours and plants.
export const JUNGLE = {
    sky: ['#0b0830', '#0a2347', '#053b41'], soil: ['#060b1d', '#0c2230', '#123a35', '#1b1644'],
    line: '#3fe8d6', leaf: ['#06222c', '#0a3a38', '#0f5a45'], edge: '#39f0c8', bloom: ['#ff4fb4', '#4fe9ff', '#b6ff4a', '#a56bff'],
};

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

// The ground the snake moves on: dark enough that the snake and the food always stand out.
export function paintBoard(columns, rows, scale, world = JUNGLE) {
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
        (i % 3 ? leaf : fern)(g, x, y, 38 + next() * 46, out + next() * 1.2 - .6, mix(world.soil[0], world.leaf[1], .7), world.edge, .45);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < columns * rows / 9; i++) {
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
    return canvas;
}

// The jungle at night behind the menu and around the board.
export function paintSurroundings(canvas, width, height, ratio, world = JUNGLE) {
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    const g = canvas.getContext('2d'), size = Math.max(420, Math.min(1000, Math.max(width, height)));
    g.scale(ratio, ratio);
    g.fillStyle = linear(g, 0, 0, 0, height, [0, world.sky[0]], [.55, world.sky[1]], [1, world.sky[2]]); g.fillRect(0, 0, width, height);
    glow(g, width * .72, height * .2, size * .55, '#5a6bff', .28); glow(g, width * .2, height * .85, size * .5, world.edge, .16);
    const next = random(5), pick = list => list[Math.floor(next() * list.length)];
    for (let i = 0; i < 90; i++) disc(g, next() * width, next() * height * .6, .4 + next() * .9, `rgba(200,230,255,${.15 + next() * .5})`);
    // Distant trunks fade into mist.
    for (let i = 0; i < 11; i++) {
        const x = (i + next()) / 11 * width, w = size * (.018 + next() * .03);
        g.fillStyle = linear(g, 0, 0, 0, height, [0, fade(world.sky[0], .9)], [.6, fade(mix(world.sky[1], '#02060f', .45), .75)], [1, fade(world.sky[2], .1)]);
        g.beginPath(); g.moveTo(x - w, 0); g.quadraticCurveTo(x - w * .4, height * .5, x - w * 1.5, height); g.lineTo(x + w * 1.5, height); g.quadraticCurveTo(x + w * .4, height * .5, x + w, 0); g.fill();
    }
    for (let layer = 0; layer < 3; layer++) {
        const count = 7 + layer * 2, reach = size * (.3 - layer * .03);
        for (let i = 0; i < count; i++) for (const side of [0, 1]) {
            const y = (i + next()) / count * height, x = side ? width + reach * .12 : -reach * .12;
            (next() < .6 ? leaf : fern)(g, x, y, reach * (.6 + next() * .5), (side ? Math.PI : 0) + (next() - .5) * 1.5, world.leaf[2 - layer], world.edge, .9 - layer * .3);
        }
        const across = Math.ceil(width / (reach * .42));
        for (let i = 0; i <= across; i++) (next() < .5 ? leaf : fern)(g, i / across * width, height + reach * .12, reach * (.42 + next() * .36), -Math.PI / 2 + (next() - .5) * 1.1, world.leaf[2 - layer], world.edge, .9 - layer * .3);
        if (layer === 1) for (let i = 0; i < Math.max(4, width / 170); i++) toadstool(g, next() * width, height - size * .01 - next() * size * .05, size * (.03 + next() * .04), pick(world.bloom));
    }
    for (let i = 0; i < 26; i++) { const x = next() * width, y = next() * height, color = pick(world.bloom); glow(g, x, y, 9, color, .6); disc(g, x, y, 1.2, light(color, .7)); }
}
