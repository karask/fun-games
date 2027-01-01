// Drawn pieces: everything that does not come from a picture file is made here
// once, as small pixel art that matches the sheets, and then only copied.
import { SHEET } from './sheet.mjs?v=5';

const makeCanvas = (width, height) => Object.assign(document.createElement('canvas'), { width: Math.ceil(width), height: Math.ceil(height) });

// Draw small, harden the edges and add a dark outline, so shapes drawn with
// ordinary canvas calls come out as pixel art.
export function pixelArt(width, height, draw, outline = [10, 10, 20]) {
    const canvas = makeCanvas(width, height), ctx = canvas.getContext('2d', { willReadFrequently: true });
    draw(ctx);
    const image = ctx.getImageData(0, 0, canvas.width, canvas.height), { data } = image;
    const solid = new Uint8Array(canvas.width * canvas.height);
    for (let i = 0; i < solid.length; i++) {
        solid[i] = data[i * 4 + 3] > 110 ? 1 : 0;
        data[i * 4 + 3] = solid[i] * 255;
    }
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        const i = y * canvas.width + x;
        if (solid[i]) continue;
        const touches = (x > 0 && solid[i - 1]) || (x < canvas.width - 1 && solid[i + 1]) || solid[i - canvas.width] || solid[i + canvas.width];
        if (touches) data.set([...outline, 255], i * 4);
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
}

// A soft round light. Drawn with 'lighter' it brightens what is behind it.
const lights = new Map();
export function light(ctx, x, y, radiusX, radiusY, color, alpha) {
    if (!lights.has(color)) {
        const canvas = makeCanvas(128, 128), c = canvas.getContext('2d');
        const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
        glow.addColorStop(0, `rgba(${color}, 1)`);
        glow.addColorStop(0.35, `rgba(${color}, 0.45)`);
        glow.addColorStop(1, `rgba(${color}, 0)`);
        c.fillStyle = glow;
        c.fillRect(0, 0, 128, 128);
        lights.set(color, canvas);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = alpha;
    ctx.drawImage(lights.get(color), x - radiusX, y - radiusY, radiusX * 2, radiusY * 2);
    ctx.restore();
}

export const CYAN = '0, 210, 225', PINK = '255, 60, 150', AMBER = '255, 165, 60', GREEN = '60, 255, 90', RED = '255, 50, 50', PAPER = '255, 226, 150';

// Small brushes for the drawn pieces.
export const TAU = Math.PI * 2;
export const shape = (c, color, points) => {
    c.fillStyle = color;
    c.beginPath();
    points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
    c.fill();
};
export const oval = (c, color, x, y, rx, ry = rx, turn = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, rx, ry, turn, 0, TAU);
    c.fill();
};
export const rect = (c, color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

// Copies a piece of the street sheet, by name.
export function piece(ctx, sheet, name, x, y, width, height, crop = [0, 0, 1, 1]) {
    const [sx, sy, sw, sh] = SHEET[name];
    ctx.drawImage(sheet, sx + sw * crop[0], sy + sh * crop[1], sw * crop[2], sh * crop[3], x, y, width, height);
}

// ── Drone: two rotor frames, seen from the side, flying left ────

function drone(frame, off) {
    return pixelArt(60, 46, c => {
        const shape = (color, points) => {
            c.fillStyle = color;
            c.beginPath();
            points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
            c.fill();
        };
        // rotors on arms
        for (const [x, y, back] of [[14, 9, 0], [46, 7, 1]]) {
            shape(back ? '#39435a' : '#56637e', [[x - 1, y], [x + 3, y], [30 + (x < 30 ? 2 : 0), 22], [28 + (x < 30 ? -2 : 2), 25]]);
            c.fillStyle = '#8b98b0';
            c.fillRect(x - 2, y - 2, 6, 6);
            c.fillStyle = off ? '#4b5468' : '#aebbd2';
            const reach = off ? 9 : frame ? 13 : 6;
            c.fillRect(x + 1 - reach, y - 4, reach * 2, 2);
        }
        // hull
        c.fillStyle = '#39435a';
        c.beginPath(); c.ellipse(31, 25, 19, 11, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#56637e';
        c.beginPath(); c.ellipse(30, 23, 17, 8, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#7d8ba6';
        c.beginPath(); c.ellipse(29, 20, 13, 4, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#aebbd2';
        c.fillRect(22, 17, 9, 1);
        // rust and warning stripes
        shape('#a5522a', [[38, 17], [43, 19], [41, 27], [37, 24]]);
        shape('#7a3a22', [[40, 24], [46, 23], [45, 30], [39, 32]]);
        for (let i = 0; i < 3; i++) shape('#e0a52c', [[27 + i * 5, 28], [29 + i * 5, 28], [27 + i * 5, 33], [25 + i * 5, 33]]);
        // tail fin
        shape('#39435a', [[46, 20], [57, 13], [56, 25], [48, 28]]);
        shape('#56637e', [[48, 20], [55, 15], [55, 19], [49, 23]]);
        // eye
        c.fillStyle = '#141826';
        c.beginPath(); c.ellipse(16, 25, 8, 7, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = off ? '#4b2630' : '#d4202e';
        c.beginPath(); c.ellipse(15, 25, 5.5, 5, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = off ? '#6b3a44' : '#ff7a5c';
        c.beginPath(); c.ellipse(14, 24, 3, 2.6, 0, 0, Math.PI * 2); c.fill();
        if (!off) { c.fillStyle = '#fff3d6'; c.fillRect(12, 22, 3, 2); }
        // claws
        c.strokeStyle = '#8b98b0';
        c.lineWidth = 2;
        for (const x of [25, 37]) {
            c.beginPath(); c.moveTo(x, 34); c.lineTo(x - 4, 39); c.lineTo(x - 1, 43); c.stroke();
        }
    });
}

// ── Barrel with a fire, and a street lamp ───────────────────────

const barrel = () => pixelArt(24, 32, c => {
    const metal = c.createLinearGradient(2, 0, 22, 0);
    for (const [at, color] of [[0, '#2a2430'], [0.3, '#6d4636'], [0.55, '#8a5638'], [1, '#2c2029']]) metal.addColorStop(at, color);
    c.fillStyle = metal;
    c.fillRect(2, 4, 20, 26);
    c.fillStyle = '#1b1620';
    for (const y of [11, 21]) c.fillRect(2, y, 20, 1);
    c.fillStyle = '#b57648';
    for (const y of [4, 12, 22]) c.fillRect(2, y, 20, 1);
    c.fillStyle = '#ffb347';
    for (const [x, y] of [[6, 15], [12, 17], [17, 14], [9, 25], [15, 26]]) c.fillRect(x, y, 3, 3);
});

const flame = n => pixelArt(24, 30, c => {
    const tongue = (color, x, base, width, height, lean) => {
        c.fillStyle = color;
        c.beginPath();
        c.moveTo(x - width, base);
        c.quadraticCurveTo(x - width * 1.2, base - height * 0.5, x + lean, base - height);
        c.quadraticCurveTo(x + width * 1.3, base - height * 0.45, x + width, base);
        c.fill();
    };
    const sway = [-3, 1, 4, 0][n], grow = [0, 4, 1, 6][n];
    tongue('#e5482a', 12, 29, 9, 20 + grow, sway);
    tongue('#ff8a2b', 11, 29, 7, 15 + grow / 2, sway);
    tongue('#ffd45e', 12, 29, 4, 9 + grow / 2, sway / 2);
}, [120, 30, 20]);

const lamp = () => pixelArt(40, 110, c => {
    c.fillStyle = '#2c3446';
    c.fillRect(27, 12, 4, 96);
    c.fillStyle = '#4a566e';
    c.fillRect(27, 12, 1, 96);
    c.fillStyle = '#2c3446';
    c.fillRect(24, 96, 10, 13);
    c.strokeStyle = '#2c3446';
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(29, 14); c.quadraticCurveTo(28, 5, 17, 6); c.stroke();
    c.fillStyle = '#3c475c';
    c.fillRect(6, 4, 15, 5);
    c.fillStyle = '#c9fbff';
    c.fillRect(8, 9, 11, 2);
});

// ── Bones, hydrants and things on roofs ─────────────────────────

const bone = () => pixelArt(26, 20, c => {
    c.fillStyle = '#f4ead2';
    c.save();
    c.translate(13, 10);
    c.rotate(-0.45);
    c.fillRect(-7, -2, 14, 5);
    for (const [x, y] of [[-8, -3], [-8, 3], [8, -3], [8, 3]]) { c.beginPath(); c.arc(x, y, 3.4, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#c9b48c';
    c.fillRect(-7, 1, 14, 2);
    c.restore();
}, [70, 48, 40]);

const hydrant = lit => pixelArt(26, 32, c => {
    const body = c.createLinearGradient(6, 0, 20, 0);
    for (const [at, color] of lit ? [[0, '#0b6f86'], [0.35, '#37e0e8'], [1, '#0a4c66']] : [[0, '#7a1f28'], [0.35, '#e24a48'], [1, '#5d1722']]) body.addColorStop(at, color);
    c.fillStyle = body;
    c.fillRect(7, 9, 12, 19);
    c.fillRect(2, 13, 22, 6);
    c.fillRect(4, 27, 18, 4);
    c.beginPath(); c.arc(13, 9, 6.5, Math.PI, 0); c.fill();
    c.fillRect(11, 1, 4, 3);
    c.fillStyle = lit ? '#d6ffff' : '#ffc2a8';
    c.fillRect(9, 6, 2, 20);
    c.fillStyle = '#1a1722';
    c.beginPath(); c.arc(13, 16, 3, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#c9ccd6';
    c.fillRect(12, 15, 2, 2);
});

const tank = () => pixelArt(40, 56, c => {
    const wood = c.createLinearGradient(3, 0, 37, 0);
    for (const [at, color] of [[0, '#241d28'], [0.35, '#5a4440'], [1, '#1f1a25']]) wood.addColorStop(at, color);
    c.fillStyle = '#2c3446';
    for (const x of [7, 18, 30]) c.fillRect(x, 36, 3, 20);
    c.fillStyle = wood;
    c.fillRect(4, 14, 32, 24);
    c.fillStyle = '#15121b';
    for (const y of [19, 27, 34]) c.fillRect(4, y, 32, 1);
    c.fillStyle = '#39435a';
    c.beginPath(); c.moveTo(2, 15); c.lineTo(20, 3); c.lineTo(38, 15); c.fill();
});

const dish = () => pixelArt(34, 34, c => {
    c.fillStyle = '#39435a';
    c.fillRect(16, 18, 3, 16);
    c.fillStyle = '#6b7892';
    c.beginPath(); c.ellipse(16, 14, 13, 9, -0.6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#39435a';
    c.beginPath(); c.ellipse(17, 13, 9, 6, -0.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#aebbd2';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(17, 13); c.lineTo(25, 4); c.stroke();
    c.fillStyle = '#ff5a5a';
    c.fillRect(24, 2, 3, 3);
});

const cooler = () => pixelArt(40, 26, c => {
    c.fillStyle = '#4b566c';
    c.fillRect(2, 4, 36, 21);
    c.fillStyle = '#6b7892';
    c.fillRect(2, 4, 36, 3);
    for (const x of [12, 28]) {
        c.fillStyle = '#161c2a';
        c.beginPath(); c.arc(x, 15, 6.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#4b566c';
        c.fillRect(x - 6, 14, 12, 2); c.fillRect(x - 1, 9, 2, 12);
    }
});

const gear = () => pixelArt(120, 120, c => {
    c.translate(60, 60);
    c.fillStyle = '#2b3040';
    for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.fillRect(-8, -58, 16, 20); }
    c.beginPath(); c.arc(0, 0, 47, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#3b4257';
    c.beginPath(); c.arc(0, 0, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1e2b';
    for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.arc(0, -25, 9, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#7a4a2c';
    c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill();
});

// ── Neon signs ──────────────────────────────────────────────────

const SIGNS = [
    ['RAMEN', PINK], ['ΚΑΦΕ', AMBER], ['CITY NEWS', CYAN], ['HOTEL', PINK, 1], ['ΠΕΡΙΠΤΕΡΟ', CYAN], ['24H', AMBER],
    ['ARCADE', PINK, 1], ['ΣΟΥΒΛΑΚΙ', PINK], ['BAR', CYAN, 1], ['PETS', GREEN], ['CINEMA', CYAN, 1], ['ΦΟΥΡΝΟΣ', AMBER]
];

export function neonSign(text, color, upright = false) {
    const size = 20, pad = 16, letters = [...text];
    const measure = makeCanvas(1, 1).getContext('2d');
    const font = `bold ${size}px "Courier New", "DejaVu Sans Mono", monospace`;
    measure.font = font;
    const long = upright ? letters.length * size : measure.measureText(text).width;
    const w = upright ? size + 14 : long + 18, h = upright ? long + 12 : size + 12;
    const canvas = makeCanvas((w + pad * 2) * 2, (h + pad * 2) * 2), c = canvas.getContext('2d');
    c.scale(2, 2);
    c.translate(pad, pad);
    c.fillStyle = 'rgba(8, 9, 18, 0.92)';
    c.fillRect(0, 0, w, h);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = font;
    const write = () => {
        c.strokeRect(3, 3, w - 6, h - 6);
        if (upright) letters.forEach((letter, i) => c.fillText(letter, w / 2, 7 + size * (i + 0.5)));
        else c.fillText(text, w / 2, h / 2 + 1);
    };
    c.lineWidth = 2;
    c.shadowColor = `rgb(${color})`;
    c.strokeStyle = c.fillStyle = `rgb(${color})`;
    for (const blur of [22, 10]) { c.shadowBlur = blur; write(); }
    c.shadowBlur = 0;
    c.globalAlpha = 0.55;
    c.lineWidth = 0.8;
    c.strokeStyle = c.fillStyle = '#fff';
    write();
    return { canvas, w: w + pad * 2, h: h + pad * 2, pad, color };
}

export const signs = () => SIGNS.map(([text, color, upright]) => neonSign(text, color, Boolean(upright)));

// Everything is made on first use, once the page is ready.
let baked = null;
export const sprites = () => baked ??= {
    drone: [drone(0), drone(1)], droneOff: drone(0, true),
    barrel: barrel(), flames: [0, 1, 2, 3].map(flame), lamp: lamp(),
    bone: bone(), hydrant: hydrant(false), hydrantLit: hydrant(true), tank: tank(), dish: dish(), cooler: cooler(), gear: gear()
};
