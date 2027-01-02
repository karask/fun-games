import { light, dark, fade, gradient, radial, surface, glow } from './paint.mjs?v=stage-5';
import { SKINS } from './skins.mjs?v=stage-5';
import { COURT } from './engine.mjs?v=stage-5';

export const SIDES = ['#ff3d8f', '#25d9ff'];
const K = 4, PAD = 24, WIDE = COURT.paddleWidth;

function paintPanels(g, LONG, color) {
    // Panel joints and bolts.
    g.strokeStyle = '#1a1e3299'; g.lineWidth = .9;
    for (const y of [15, 30, LONG - 30, LONG - 15]) { g.beginPath(); g.moveTo(-5, y); g.lineTo(WIDE - 4, y); g.stroke(); }
    g.fillStyle = '#20253a';
    for (const y of [8.5, 22.5, LONG - 22.5, LONG - 8.5]) { g.beginPath(); g.arc(2, y, 1.1, 0, 7); g.fill(); }
    // Engine in the middle of the back.
    g.fillStyle = '#0d1020'; g.beginPath(); g.roundRect(-5.5, 34, 8, LONG - 68, 2.5); g.fill();
    for (let y = 36.5; y < LONG - 37; y += 4) { g.fillStyle = light(color, .25); g.fillRect(-4, y, 5, 1.7); }
}

// A hover bat, drawn for the left side: an armoured shell behind, a charged bar in front.
function paintBat(color, LONG, skin) {
    const canvas = surface((WIDE + PAD * 2) * K, (LONG + PAD * 2) * K), g = canvas.getContext('2d');
    g.scale(K, K); g.translate(PAD, PAD);
    const shell = () => {
        g.beginPath(); g.moveTo(WIDE - 4, 0); g.lineTo(1, 2); g.quadraticCurveTo(-3, 5, -4, 14); g.lineTo(-4, 26); g.lineTo(-8, 32); g.lineTo(-8, LONG - 32); g.lineTo(-4, LONG - 26);
        g.lineTo(-4, LONG - 14); g.quadraticCurveTo(-3, LONG - 5, 1, LONG - 2); g.lineTo(WIDE - 4, LONG); g.closePath();
    };
    g.save(); g.translate(-2, 3); shell(); g.fillStyle = '#00000088'; g.fill(); g.restore();
    const [a, b, c, d, e] = skin.metal;
    if (skin.back) { g.save(); skin.back(g, LONG); g.restore(); }
    shell(); g.fillStyle = gradient(g, -8, 0, WIDE, 0, [0, a], [.35, b], [.55, c], [.7, d], [1, e]); g.fill();
    g.strokeStyle = '#0a0c18'; g.lineWidth = 1.2; g.stroke();
    if (skin.coat) { g.save(); shell(); g.clip(); skin.coat(g, LONG); g.restore(); shell(); g.strokeStyle = '#0a0c18'; g.lineWidth = 1.2; g.stroke(); } else paintPanels(g, LONG, color);
    // Charged bar along the striking face.
    g.fillStyle = dark(color, .55); g.beginPath(); g.roundRect(WIDE - 6, -1.5, 6, LONG + 3, 3); g.fill();
    g.fillStyle = gradient(g, WIDE - 5.4, 0, WIDE, 0, [0, color], [.55, light(color, .75)], [1, '#ffffff']); g.beginPath(); g.roundRect(WIDE - 5, -.5, 5, LONG + 1, 2.5); g.fill();
    // End caps.
    for (const y of [0, LONG - 7]) {
        g.fillStyle = gradient(g, 0, y, 0, y + 7, [0, light(color, .45)], [1, dark(color, .35)]); g.beginPath(); g.roundRect(2, y, 5, 7, 2); g.fill();
    }
    return canvas;
}
const bats = new Map();
// A still picture for the picker, standing up and facing right.
export function pictureBat(skin) {
    return paintBat(skin.color, COURT.paddleHeight, skin);
}
export function drawBat(g, side, paddle, color, pulse, t, skin = SKINS[0]) {
    const LONG = paddle.height, key = `${skin.id}/${color}/${LONG}`;
    if (!bats.has(key)) bats.set(key, paintBat(color, LONG, skin));
    const middle = paddle.y + LONG / 2, away = side ? 1 : -1;
    g.save();
    g.translate(paddle.x + WIDE / 2 + away * pulse * 5, middle);
    if (side) g.scale(-1, 1);
    g.globalCompositeOperation = 'lighter';
    // Light the bat throws on the glass, and its engine flame.
    g.save(); g.scale(.42, 1); glow(g, 10, 0, LONG * .95, color, .5 + pulse * .5); g.restore();
    for (const y of [-7, 0, 7]) glow(g, -16 - Math.sin(t * 31 + y) * 1.5, y, 8, color, .7);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(bats.get(key), -WIDE / 2 - PAD, -LONG / 2 - PAD, WIDE + PAD * 2, LONG + PAD * 2);
    if (pulse > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = fade('#ffffff', pulse * .8); g.beginPath(); g.roundRect(WIDE / 2 - 6, -LONG / 2 - 1, 7, LONG + 2, 3); g.fill(); }
    g.restore();
}

// A plasma ball; its colour shows who hit it last, and it burns hotter as it speeds up.
export function drawBall(g, x, y, color, heat, t) {
    const R = COURT.radius;
    g.save(); g.translate(x, y);
    g.fillStyle = '#00000066'; g.beginPath(); g.arc(-2, 3, R + 2, 0, 7); g.fill();
    g.globalCompositeOperation = 'lighter';
    glow(g, 0, 0, 30 + heat * 20 + Math.sin(t * 20) * 2, color, .95);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = radial(g, -2, -2, R * 1.5, [0, '#ffffff'], [.5, '#ffffff'], [.8, light(color, .55)], [1, color]);
    g.beginPath(); g.arc(0, 0, R + .5, 0, 7); g.fill();
    g.strokeStyle = fade(light(color, .6), .9); g.lineWidth = 1.3;
    for (let i = 0; i < 2; i++) { g.beginPath(); g.ellipse(0, 0, R + 5, 3.2, t * (i ? -4 : 5) + i * 1.3, .3, 2.6 + heat); g.stroke(); }
    g.restore();
}
