import { light, dark, surface, linear, radial, disc, glow } from './paint.js';

const SIZE = 32; // units; a board cell is 20
function shine(g, x, y, rx, ry, turn, alpha = .75) { disc(g, x, y, rx, `rgba(255,255,255,${alpha})`, ry, turn); }

function apple(g) {
    const body = () => {
        g.beginPath(); g.moveTo(0, -5.4);
        g.bezierCurveTo(3, -9, 9.6, -7.6, 9.4, -.6);
        g.bezierCurveTo(9.2, 5.4, 5, 10, 2.2, 9.2);
        g.quadraticCurveTo(0, 8.2, -2.2, 9.2);
        g.bezierCurveTo(-5, 10, -9.2, 5.4, -9.4, -.6);
        g.bezierCurveTo(-9.6, -7.6, -3, -9, 0, -5.4); g.closePath();
    };
    body(); g.fillStyle = radial(g, -3, -3, 15, [0, '#ff9a8a'], [.3, '#ff3b53'], [.75, '#c20d3c'], [1, '#6d0630']); g.fill();
    g.save(); g.clip();
    disc(g, 5.5, 5.5, 7, radial(g, 5.5, 5.5, 7, [0, '#ff6ad455'], [1, '#ff6ad400']));
    disc(g, 0, -6, 3.6, '#6d063088', 1.7);
    g.restore();
    body(); g.strokeStyle = '#ffb3c0'; g.lineWidth = .7; g.stroke();
    g.strokeStyle = '#8a5a2c'; g.lineWidth = 1.5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -5.6); g.quadraticCurveTo(.2, -8.6, 1.8, -10.4); g.stroke();
    g.beginPath(); g.moveTo(1, -8.2); g.quadraticCurveTo(4, -13.4, 9.4, -11.4); g.quadraticCurveTo(6.6, -6.8, 1, -8.2);
    g.fillStyle = linear(g, 1, -8, 9, -12, [0, '#1d9c47'], [1, '#a5ff6a']); g.fill();
    g.strokeStyle = '#0d6a35'; g.lineWidth = .5; g.beginPath(); g.moveTo(1.4, -8.4); g.quadraticCurveTo(5, -10, 8.6, -11.2); g.stroke();
    shine(g, -4.9, -3.2, 1.7, 3, .5); shine(g, -5.9, 1.6, .7, 1.1, .2, .5);
}

function starfruit(g) {
    const star = radius => {
        g.beginPath();
        for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + i * Math.PI / 5, r = (i % 2 ? .54 : 1) * radius;
            g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.closePath(); g.lineJoin = 'round';
    };
    star(9.6); g.strokeStyle = '#fff0a8'; g.lineWidth = 4.2; g.stroke();
    g.strokeStyle = '#d57a00'; g.lineWidth = 3; g.stroke();
    g.fillStyle = radial(g, -2, -3, 13, [0, '#fff7b0'], [.4, '#ffd02e'], [1, '#e88a00']); g.fill();
    // Ridges, as on a real star fruit.
    for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * Math.PI * .4;
        g.beginPath(); g.moveTo(0, 0);
        g.lineTo(Math.cos(a) * 9.4, Math.sin(a) * 9.4); g.lineTo(Math.cos(a + Math.PI / 5) * 5.1, Math.sin(a + Math.PI / 5) * 5.1); g.closePath();
        g.fillStyle = '#b85c0055'; g.fill();
        g.strokeStyle = '#fff6c2'; g.lineWidth = .7; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); g.stroke();
    }
    shine(g, -2.5, -4.5, 1, 2.2, .5, .85);
}

function mushroom(g) {
    g.beginPath(); g.moveTo(-3.2, 0); g.bezierCurveTo(-2.4, 4, -5, 8, -4.4, 9.4); g.quadraticCurveTo(0, 11.4, 4.4, 9.4); g.bezierCurveTo(5, 8, 2.4, 4, 3.2, 0); g.closePath();
    g.fillStyle = linear(g, -4, 0, 4, 0, [0, '#8f7fc9'], [.4, '#f4ecff'], [1, '#9b86d8']); g.fill();
    const cap = () => { g.beginPath(); g.moveTo(-10, 1.6); g.bezierCurveTo(-10.4, -6.4, -5, -10.6, 0, -10.6); g.bezierCurveTo(5, -10.6, 10.4, -6.4, 10, 1.6); g.quadraticCurveTo(0, 5.2, -10, 1.6); g.closePath(); };
    cap(); g.fillStyle = radial(g, -3, -5, 15, [0, '#e7b8ff'], [.35, '#a44dff'], [.8, '#5a17c4'], [1, '#2c0a78']); g.fill();
    g.save(); g.clip();
    for (const [x, y, r] of [[-1, -6, 2.5], [5.4, -3.6, 1.9], [-6.4, -2, 1.9], [1.8, -.6, 1.5], [-2.9, 1.4, 1]]) disc(g, x, y, r, '#c8fff6', r * .8);
    g.restore();
    cap(); g.strokeStyle = '#d9a8ff'; g.lineWidth = .7; g.stroke();
    shine(g, -5, -6.4, .9, 2.2, .8, .6);
}
// The charged berry that hurts a boss.
function berry(g) {
    for (const [x, y, r] of [[-4.6, 2.6, 5.4], [4.6, 2.6, 5.4], [0, -4, 5.6], [0, 5.6, 5]]) {
        disc(g, x, y, r + .6, '#b8fbff'); disc(g, x, y, r, radial(g, x - 1.6, y - 2, r * 1.5, [0, '#d8feff'], [.35, '#2fd6ff'], [1, '#0b3fa8'])); shine(g, x - 1.7, y - 2, 1, 1.5, .6, .9);
    }
    g.fillStyle = '#fff36b'; g.strokeStyle = '#8a5a00'; g.lineWidth = .8; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(1.8, -6); g.lineTo(-3.4, 1.8); g.lineTo(-.4, 1.8); g.lineTo(-1.8, 8); g.lineTo(4, -.8); g.lineTo(.8, -.8); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#7dff8a'; for (const turn of [-.9, 0, .9]) { g.save(); g.translate(0, -8.6); g.rotate(turn); g.beginPath(); g.moveTo(0, 1); g.quadraticCurveTo(-2, -2.6, 0, -4.6); g.quadraticCurveTo(2, -2.6, 0, 1); g.fill(); g.restore(); }
}
function bubble(g, color) {
    disc(g, 0, 0, 11.6, radial(g, -3, -4, 15, [0, light(color, .55) + 'cc'], [.55, color + '99'], [1, dark(color, .45)]));
    g.strokeStyle = light(color, .6); g.lineWidth = 1.1; g.beginPath(); g.arc(0, 0, 11.4, 0, Math.PI * 2); g.stroke();
}
function hourglass(g) {
    bubble(g, '#37b6ff');
    g.fillStyle = '#eafaff'; g.beginPath(); g.moveTo(-4.6, -6); g.lineTo(4.6, -6); g.lineTo(.9, 0); g.lineTo(4.6, 6); g.lineTo(-4.6, 6); g.lineTo(-.9, 0); g.closePath(); g.fill();
    g.fillStyle = '#ffc64a'; g.beginPath(); g.moveTo(-2.7, -3.4); g.lineTo(2.7, -3.4); g.lineTo(0, .2); g.fill(); g.beginPath(); g.moveTo(-3.6, 5.6); g.quadraticCurveTo(0, 1.6, 3.6, 5.6); g.fill();
    g.strokeStyle = '#b87a2a'; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5.2, -6.8); g.lineTo(5.2, -6.8); g.moveTo(-5.2, 6.8); g.lineTo(5.2, 6.8); g.stroke(); shine(g, -6.6, -6, 1.2, 2.4, .8);
}
function spook(g) {
    bubble(g, '#9a7bff');
    g.beginPath(); g.moveTo(-5.4, 6.6); g.lineTo(-5.4, -1.4); g.bezierCurveTo(-5.4, -9, 5.4, -9, 5.4, -1.4); g.lineTo(5.4, 6.6); g.lineTo(3.4, 4.6); g.lineTo(1.7, 6.6); g.lineTo(0, 4.6); g.lineTo(-1.7, 6.6); g.lineTo(-3.4, 4.6); g.closePath();
    g.fillStyle = linear(g, 0, -7, 0, 7, [0, '#ffffff'], [1, '#d5c8ff']); g.fill();
    for (const x of [-2.1, 2.1]) { disc(g, x, -1.6, 1.25, '#2b1a66', 1.7); disc(g, x + .4, -2.2, .4, '#ffffff'); } disc(g, 0, 1.9, 1, '#2b1a66', 1.2); shine(g, -6.6, -6, 1.2, 2.4, .8);
}
function magnet(g) {
    bubble(g, '#24d3b0');
    g.lineWidth = 4.2; g.lineCap = 'butt'; g.strokeStyle = '#7a0f2a'; g.beginPath(); g.moveTo(-4.4, -5.6); g.lineTo(-4.4, .6); g.arc(0, .6, 4.4, Math.PI, 0, true); g.lineTo(4.4, -5.6); g.stroke();
    g.lineWidth = 3; g.strokeStyle = '#ff2f55'; g.stroke(); g.fillStyle = '#f2f6ff'; g.fillRect(-6.4, -6.4, 4, 3); g.fillRect(2.4, -6.4, 4, 3); shine(g, -6.6, -6.6, 1, 2, .8);
}
const ART = { normal: [apple, '#ff3b64'], golden: [starfruit, '#ffc62e'], shrink: [mushroom, '#a65cff'],
    berry: [berry, '#2fd6ff'], slow: [hourglass, '#37b6ff'], ghost: [spook, '#9a7bff'], magnet: [magnet, '#24d3b0'],
};

// Each picture is painted once per size, with its halo, and then only copied.
export function createFoodArt(scale) {
    const pictures = {};
    for (const [type, [paint, color]] of Object.entries(ART)) {
        const canvas = surface(SIZE * scale, SIZE * scale), g = canvas.getContext('2d');
        g.scale(scale, scale); g.translate(SIZE / 2, SIZE / 2);
        g.save(); g.scale(.98, .98); paint(g); g.restore();
        const halo = surface(64 * scale, 64 * scale), h = halo.getContext('2d');
        h.scale(scale, scale); glow(h, 32, 32, 32, color, .55);
        pictures[type] = { canvas, halo };
    }
    return (g, type, x, y, { size = 1, glowing = 1, shadow = true } = {}) => {
        const { canvas, halo } = pictures[type];
        if (glowing) {
            g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha *= glowing;
            g.drawImage(halo, x - 28, y - 28, 56, 56); g.restore();
        }
        if (shadow) disc(g, x, y + 9.5, 7 * size, '#00000066', 2.6 * size);
        g.drawImage(canvas, x - SIZE / 2 * size, y - SIZE / 2 * size, SIZE * size, SIZE * size);
    };
}
export const foodColor = type => ART[type][1];
