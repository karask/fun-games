import { light, dark, fade, mix, gradient, radial, random, surface, glow } from './paint.mjs?v=stage-5';

// Faces of the championship. Every portrait is drawn in a 200 x 200 square.
// `mood` is 'calm', 'happy' (it won) or 'sad' (you won).
const add = (g, draw) => { g.save(); g.globalCompositeOperation = 'lighter'; draw(); g.restore(); };
const path = (g, points) => { g.beginPath(); g.moveTo(...points[0]); for (const p of points.slice(1)) p.length === 2 ? g.lineTo(...p) : p.length === 4 ? g.quadraticCurveTo(...p) : g.bezierCurveTo(...p); };
const oval = (g, x, y, rx, ry = rx, turn = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, 7); };
// Fills the current path as a rounded, lit form with a dark outline and a coloured rim.
function form(g, color, [x, y, r], rim = '#ffffff', line = 2.4) {
    g.fillStyle = radial(g, x - r * .35, y - r * .45, r * 1.75, [0, light(color, .42)], [.34, color], [.72, dark(color, .42)], [1, dark(color, .7)]); g.fill();
    g.save(); g.clip(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = fade(rim, .34); g.lineWidth = 7; g.translate(-3, -2); g.stroke(); g.restore();
    g.strokeStyle = dark(color, .82); g.lineWidth = line; g.stroke();
}
function shine(g, x, y, rx, ry, turn = -.5, a = .55) { g.fillStyle = fade('#ffffff', a); oval(g, x, y, rx, ry, turn); g.fill(); }
function eye(g, x, y, r, iris, mood, { slit = false, lid = .14, skin = '#333344', white = '#ffffff', brow = 0 } = {}) {
    g.save(); oval(g, x, y, r, r * 1.08); g.fillStyle = gradient(g, 0, y - r, 0, y + r, [0, mix(white, '#8a90b0', .5)], [.45, white]); g.fill(); g.save(); g.clip();
    const look = mood === 'sad' ? r * .25 : 0;
    oval(g, x, y + look, r * .66); g.fillStyle = radial(g, x, y + look + r * .2, r * .7, [0, light(iris, .55)], [.6, iris], [1, dark(iris, .55)]); g.fill();
    g.fillStyle = '#08060f'; slit ? oval(g, x, y + look, r * .15, r * .58) : oval(g, x, y + look, r * .34); g.fill();
    // Lids: slanted when confident, drooping when beaten.
    const inner = Math.sign(100 - x) || 1, drop = mood === 'sad' ? .5 : mood === 'happy' ? .12 : lid, slant = mood === 'sad' ? -.38 : brow;
    g.fillStyle = skin; g.beginPath(); g.moveTo(x - r * 1.3, y - r * 1.5); g.lineTo(x + r * 1.3, y - r * 1.5);
    g.lineTo(x + r * 1.3, y - r * 1.1 + r * 2 * (drop + slant * inner * .5)); g.lineTo(x - r * 1.3, y - r * 1.1 + r * 2 * (drop - slant * inner * .5)); g.fill();
    if (mood === 'happy') { oval(g, x, y + r * 1.35, r * 1.3, r * .7); g.fill(); }
    g.restore(); g.fillStyle = '#fff'; oval(g, x - r * .26, y - r * .22 + look, r * .19); g.fill(); oval(g, x + r * .24, y + r * .28 + look, r * .09); g.fill();
    g.strokeStyle = '#0b0814'; g.lineWidth = Math.max(1.6, r * .14); oval(g, x, y, r, r * 1.08); g.stroke(); g.restore();
}
function mouth(g, x, y, w, mood, { teeth = '', open = false, color = '#3a0d22' } = {}) {
    const bend = mood === 'sad' ? -w * .34 : mood === 'happy' ? w * .6 : w * .28;
    g.lineCap = 'round'; g.strokeStyle = '#12081a'; g.lineWidth = 3.2;
    if (mood === 'happy' || open && mood !== 'sad') {
        const lips = () => path(g, [[x - w, y], [x, y + w * .12, x + w, y], [x + w * .8, y + bend * 1.9, x, y + bend * 1.9], [x - w * .8, y + bend * 1.9, x - w, y]]);
        lips();
        g.fillStyle = color; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff7c98'; oval(g, x, y + bend * 1.9, w * .5, bend * .7); g.fill();
        if (teeth) { g.fillStyle = '#fffbe8'; if (teeth === 'sharp') for (let i = -4; i < 4; i++) { path(g, [[x + i * w / 4, y - 3], [x + (i + .5) * w / 4, y + bend * .75], [x + (i + 1) * w / 4, y - 3]]); g.fill(); } else g.fillRect(x - w, y - 4, w * 2, bend * .55 + 4); }
        g.restore(); lips(); g.stroke();
    } else {
        path(g, [[x - w, y], [x, y + bend * 1.5, x + w, y]]); g.stroke();
        if (teeth === 'sharp') { g.fillStyle = '#fffbe8'; for (const s of [-.5, .5]) { const ty = y + bend * .56; path(g, [[x + s * w - 4, ty], [x + s * w, ty + 9], [x + s * w + 4, ty]]); g.fill(); } }
    }
}
const both = draw => { draw(-1); draw(1); };
const at = (s, d) => 100 + s * d;
function fluff(g, x, y, r, color, count = 22, seed = 3, spike = .22) {
    const n = random(seed); g.beginPath();
    for (let i = 0; i <= count; i++) { const a = i / count * 6.283, q = r * (1 + (i % 2 ? spike : 0) * (.6 + n() * .7)); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
    g.closePath(); form(g, color, [x, y, r]);
}
function visor(g, x, y, w, h, tone, mood) {
    g.beginPath(); g.roundRect(x - w, y - h, w * 2, h * 2, h); g.fillStyle = gradient(g, 0, y - h, 0, y + h, [0, '#04050f'], [1, '#1b2148']); g.fill(); g.strokeStyle = '#05060e'; g.lineWidth = 3; g.stroke();
    add(g, () => both(s => {
        const ex = x + s * w * .48; g.strokeStyle = tone; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath();
        if (mood === 'happy') { g.arc(ex, y + 5, 10, 3.5, 5.9); } else if (mood === 'sad') { g.moveTo(ex - s * 9, y - 5); g.lineTo(ex + s * 9, y + 5); } else { g.moveTo(ex - 8, y); g.lineTo(ex + 8, y); }
        g.stroke(); glow(g, ex, y, 24, tone, .8);
    }));
    shine(g, x - w * .45, y - h * .55, w * .3, h * .14, 0, .35);
}

const FACES = {
    pip(g, c, m) { // Delivery drone with four rotors and a parcel strap.
        both(s => { for (const y of [62, 126]) { g.strokeStyle = '#39415f'; g.lineWidth = 9; g.beginPath(); g.moveTo(100, 100); g.lineTo(at(s, 66), y); g.stroke(); oval(g, at(s, 68), y - 5, 27, 8); g.fillStyle = fade(c, .35); g.fill(); g.strokeStyle = light(c, .5); g.lineWidth = 1.6; g.stroke(); oval(g, at(s, 68), y, 8); form(g, '#7782a8', [at(s, 68), y, 8]); } });
        g.beginPath(); g.roundRect(48, 56, 104, 92, 36); form(g, '#e9eefc', [100, 100, 62], c);
        g.fillStyle = '#ffb13b'; g.fillRect(50, 128, 100, 8); visor(g, 100, 95, 40, 22, c, m); oval(g, 100, 46, 6); form(g, '#ff4f6d', [100, 46, 6]); g.fillStyle = '#39415f'; g.fillRect(98, 50, 4, 8);
    },
    dash(g, c, m) { // Courier in a winged helmet.
        both(s => { path(g, [[at(s, 50), 74], [at(s, 96), 40], [at(s, 84), 66], [at(s, 98), 66], [at(s, 80), 86], [at(s, 92), 90], [at(s, 52), 104]]); g.closePath(); form(g, '#ffffff', [at(s, 70), 74, 30], c); });
        oval(g, 100, 108, 52, 56); form(g, '#b87352', [100, 108, 56], c); path(g, [[46, 102], [40, 40, 100, 38], [160, 40, 154, 102], [128, 84, 100, 86], [72, 84, 46, 102]]); g.closePath(); form(g, c, [100, 68, 54]);
        path(g, [[92, 40], [108, 40], [104, 86], [96, 86]]); g.fillStyle = '#e8392f'; g.fill(); both(s => eye(g, at(s, 20), 106, 13, '#3a9bff', m, { skin: '#9c5c40', brow: .35, lid: .22 })); mouth(g, 100, 136, 17, m, { teeth: 'flat' });
    },
    volt(g, c, m) { // A lady with lightning in her hair.
        path(g, [[30, 150], [10, 90, 34, 60], [26, 34, 62, 40], [74, 8, 104, 24], [140, 6, 142, 42], [180, 40, 168, 78], [192, 110, 168, 152]]); g.closePath(); form(g, '#4b2a8a', [100, 80, 78], c);
        add(g, () => { g.strokeStyle = light(c, .6); g.lineWidth = 2.6; for (const q of [[[40, 70], [54, 58], [48, 46], [70, 34]], [[160, 66], [146, 56], [156, 44], [132, 30]], [[32, 120], [44, 104], [34, 92]], [[168, 124], [156, 104], [168, 92]]]) { path(g, q); g.stroke(); glow(g, ...q[1], 26, c, .9); } });
        path(g, [[58, 92], [60, 58, 100, 56], [140, 58, 142, 92], [144, 134, 100, 164], [56, 134, 58, 92]]); form(g, '#f0c3da', [100, 105, 50], c);
        both(s => { eye(g, at(s, 20), 102, 12, '#8a3dff', m, { skin: '#9a4fd6', lid: .32, brow: .25 }); g.strokeStyle = '#2a1145'; g.lineWidth = 3; path(g, [[at(s, 32), 98], [at(s, 41), 91]]); g.stroke(); oval(g, at(s, 46), 128, 5, 9); form(g, '#7df3ff', [at(s, 46), 128, 8]); });
        mouth(g, 100, 137, 13, m, { color: '#7a0f4a' }); oval(g, 117, 124, 1.8); g.fillStyle = '#3b1830'; g.fill();
    },
    rex(g, c, m) { // A big green dinosaur boss with a gold chain.
        for (let i = 0; i < 5; i++) { path(g, [[60 + i * 20 - 9, 46 - Math.sin(i / 4 * 3.1) * 14], [60 + i * 20, 20 - Math.sin(i / 4 * 3.1) * 12], [60 + i * 20 + 9, 46 - Math.sin(i / 4 * 3.1) * 14]]); g.closePath(); form(g, '#ff9f3a', [60 + i * 20, 34, 14]); }
        oval(g, 100, 84, 62, 52); form(g, '#4fb45a', [100, 84, 62], c); oval(g, 100, 128, 70, 38); form(g, '#6fd072', [100, 124, 66], c);
        both(s => { oval(g, at(s, 14), 108, 4, 3); g.fillStyle = '#173d20'; g.fill(); eye(g, at(s, 28), 76, 15, '#ffc928', m, { slit: true, skin: '#2f7d3e', brow: .4, lid: .2 }); });
        mouth(g, 100, 134, 44, m, { teeth: 'sharp', open: true }); g.strokeStyle = '#ffd34d'; g.lineWidth = 7; g.beginPath(); g.arc(100, 120, 72, .5, 2.64); g.stroke(); oval(g, 100, 190, 11); form(g, '#ffd34d', [100, 190, 11]);
    },
    jelly(g, c, m) { // A jellyfish with see-through frills.
        for (let i = 0; i < 9; i++) { const x = 48 + i * 13; g.strokeStyle = fade(i % 2 ? light(c, .5) : '#b98bff', .85); g.lineWidth = i % 2 ? 4 : 8; g.lineCap = 'round'; path(g, [[x, 112], [x - 16, 140, x + 4, 156], [x + 18, 172, x - 2, 192]]); g.stroke(); }
        add(g, () => glow(g, 100, 84, 96, c, .6)); path(g, [[34, 116], [26, 26, 100, 24], [174, 26, 166, 116], [156, 128, 144, 114], [133, 130, 122, 115], [111, 132, 100, 116], [89, 132, 78, 115], [67, 130, 56, 114], [44, 128, 34, 116]]); form(g, c, [100, 74, 68], '#ffffff');
        for (const [x, y, r] of [[66, 50, 7], [88, 38, 5], [134, 46, 8], [150, 72, 5], [52, 76, 5]]) { oval(g, x, y, r); g.fillStyle = '#ffffff55'; g.fill(); }
        both(s => { eye(g, at(s, 24), 84, 16, '#6a3dff', m, { skin: '#e070c8' }); oval(g, at(s, 44), 100, 8, 5); g.fillStyle = '#ff4f9a66'; g.fill(); }); mouth(g, 100, 102, 9, m); shine(g, 70, 46, 18, 8);
    },
    snapper(g, c, m) { // A crab with raised claws.
        both(s => { g.strokeStyle = dark(c, .3); g.lineWidth = 11; g.lineCap = 'round'; path(g, [[at(s, 54), 124], [at(s, 86), 112], [at(s, 78), 74]]); g.stroke(); for (let i = 0; i < 3; i++) { g.lineWidth = 7; path(g, [[at(s, 52), 138 + i * 8], [at(s, 84), 142 + i * 12], [at(s, 90), 164 + i * 11]]); g.stroke(); }
            path(g, [[at(s, 64), 82], [at(s, 44), 40, at(s, 76), 18], [at(s, 72), 44], [at(s, 92), 20], [at(s, 108), 56, at(s, 86), 82]]); g.closePath(); form(g, c, [at(s, 76), 52, 34]); g.strokeStyle = dark(c, .35); g.lineWidth = 6; g.beginPath(); g.moveTo(at(s, 24), 96); g.lineTo(at(s, 26), 70); g.stroke(); });
        oval(g, 100, 130, 64, 44); form(g, c, [100, 124, 62]); for (const [x, y, r] of [[62, 120, 5], [72, 108, 4], [138, 120, 5], [128, 108, 4], [100, 104, 5]]) { oval(g, x, y, r); g.fillStyle = '#ffd9b0aa'; g.fill(); }
        both(s => eye(g, at(s, 26), 66, 17, '#2fb56a', m, { skin: dark(c, .2), brow: .35, lid: .12 })); mouth(g, 100, 136, 24, m, { teeth: 'flat' });
    },
    bubbles(g, c, m) { // An old turtle under a mossy shell.
        oval(g, 100, 92, 84, 72); form(g, '#3f7d5a', [100, 84, 82], c); for (let i = 0; i < 9; i++) { const a = 3.14 + i * .39, x = 100 + Math.cos(a) * 62, y = 88 + Math.sin(a) * 52; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.cos(k * 1.047) * 15, y + Math.sin(k * 1.047) * 14); g.closePath(); form(g, i % 2 ? '#a8864a' : '#7a9a4c', [x, y, 15]); }
        both(s => { g.strokeStyle = '#8fc46a'; g.lineWidth = 4; for (let i = 0; i < 3; i++) { path(g, [[at(s, 50 + i * 9), 46 + i * 9], [at(s, 56 + i * 10), 34 + i * 8, at(s, 50 + i * 12), 24 + i * 9]]); g.stroke(); } });
        oval(g, 100, 124, 48, 50); form(g, '#9dd489', [100, 118, 48], c); both(s => { eye(g, at(s, 21), 112, 15, '#8a5a24', m, { skin: '#78ad68', lid: .42 }); g.strokeStyle = '#f4fff0'; g.lineWidth = 6; g.lineCap = 'round'; path(g, [[at(s, 10), 92], [at(s, 26), 84, at(s, 38), 94]]); g.stroke(); g.strokeStyle = '#5b8a50'; g.lineWidth = 2; path(g, [[at(s, 36), 124], [at(s, 42), 128]]); g.stroke(); });
        mouth(g, 100, 146, 20, m); g.fillStyle = '#f4fff0'; path(g, [[84, 160], [100, 198, 116, 160], [100, 170, 84, 160]]); g.fill();
    },
    finn(g, c, m) { // A shark, head on.
        path(g, [[100, 8], [122, 30, 120, 62], [80, 62], [84, 30, 100, 8]]); form(g, '#4d78a8', [100, 36, 24], c); both(s => { path(g, [[at(s, 56), 128], [at(s, 98), 140], [at(s, 92), 168], [at(s, 50), 156]]); g.closePath(); form(g, '#4d78a8', [at(s, 74), 146, 26], c); });
        path(g, [[100, 36], [164, 46, 164, 112], [160, 176, 100, 182], [40, 176, 36, 112], [36, 46, 100, 36]]); form(g, '#5b8cc0', [100, 96, 68], c); path(g, [[46, 134], [100, 96, 154, 134], [148, 174, 100, 180], [52, 174, 46, 134]]); g.fillStyle = '#eaf6ff'; g.fill();
        both(s => { eye(g, at(s, 32), 92, 14, '#10182c', m, { skin: '#3f6a9a', brow: .5, lid: .24 }); oval(g, at(s, 9), 112, 3, 2); g.fillStyle = '#1d3350'; g.fill(); g.strokeStyle = '#2c517a'; g.lineWidth = 2.6; for (let i = 0; i < 3; i++) { path(g, [[at(s, 56 - i * 4), 116 + i * 2], [at(s, 61 - i * 4), 126, at(s, 56 - i * 4), 136]]); g.stroke(); } });
        mouth(g, 100, 138, 36, m, { teeth: 'sharp', open: true });
    },
    cinder(g, c, m) { // A little fire imp.
        add(g, () => glow(g, 100, 92, 104, '#ff6a1f', .8)); const flame = (k, color) => { path(g, [[100 - 62 * k, 130], [100 - 84 * k, 80, 100 - 44 * k, 52], [100 - 40 * k, 76, 100 - 26 * k, 74], [100 - 30 * k, 34, 100, 130 - 122 * k], [100 + 4 * k, 46, 100 + 24 * k, 66], [100 + 42 * k, 62, 100 + 44 * k, 34], [100 + 92 * k, 80, 100 + 62 * k, 130], [100 + 46 * k, 180, 100, 182], [100 - 46 * k, 180, 100 - 62 * k, 130]]); g.fillStyle = color; g.fill(); };
        flame(1, '#e6361c'); flame(.86, '#ff7a1c'); flame(.72, c); oval(g, 100, 124, 40, 38); g.fillStyle = radial(g, 92, 112, 52, [0, '#fff6c9'], [1, '#ffc23a']); g.fill();
        both(s => { eye(g, at(s, 19), 116, 14, '#d32a1a', m, { skin: '#ff9a2a', brow: .5, lid: .18 }); path(g, [[at(s, 30), 84], [at(s, 44), 56], [at(s, 48), 88]]); g.closePath(); form(g, '#5a1420', [at(s, 40), 76, 16]); }); mouth(g, 100, 142, 20, m, { teeth: 'sharp', open: true });
    },
    slag(g, c, m) { // A golem of cracked rock.
        both(s => { g.beginPath(); g.roundRect(at(s, 76) - 24, 118, 48, 56, 12); form(g, '#5a4a52', [at(s, 76), 142, 32], '#ff7a2a'); }); path(g, [[46, 52], [72, 26], [126, 22], [156, 50], [166, 110], [146, 164], [100, 178], [54, 164], [34, 112]]); g.closePath(); form(g, '#6d5a62', [100, 92, 74], '#ff7a2a', 3);
        add(g, () => { for (const q of [[[72, 28], [82, 48], [70, 62]], [[150, 54], [134, 62], [140, 78]], [[40, 120], [58, 126], [60, 148], [74, 166]], [[160, 118], [140, 130], [146, 148]], [[108, 24], [104, 40], [116, 52]]]) { path(g, q); g.strokeStyle = '#ff5a14'; g.lineWidth = 5; g.stroke(); path(g, q); g.strokeStyle = '#ffe08a'; g.lineWidth = 1.8; g.stroke(); glow(g, ...q[1], 20, '#ff6a1f', .8); } });
        path(g, [[50, 78], [100, 90], [150, 78], [150, 64], [100, 74], [50, 64]]); g.closePath(); form(g, '#4b3c44', [100, 74, 50]);
        both(s => { oval(g, at(s, 27), 96, 15, 12); g.fillStyle = '#1a0a0c'; g.fill(); add(g, () => { const low = m === 'sad' ? 4 : 0; glow(g, at(s, 27), 96 + low, 22, c, 1); oval(g, at(s, 27), 96 + low, 8, m === 'happy' ? 4 : m === 'sad' ? 4 : 7); g.fillStyle = '#fff3c0'; g.fill(); }); }); mouth(g, 100, 136, 32, m, { teeth: 'flat', open: true, color: '#ff6a1f' });
    },
    salma(g, c, m) { // A salamander racer.
        both(s => { for (let i = 0; i < 3; i++) { path(g, [[at(s, 46), 84 + i * 15], [at(s, 92 - i * 4), 54 + i * 28], [at(s, 48), 102 + i * 15]]); g.closePath(); form(g, '#ff4f5e', [at(s, 64), 84 + i * 20, 22]); } });
        path(g, [[100, 32], [158, 34, 160, 94], [160, 126, 134, 146], [100, 174, 66, 146], [40, 126, 40, 94], [42, 34, 100, 32]]); form(g, '#2b2433', [100, 92, 64], c); for (const [x, y, rx, ry] of [[100, 50, 15, 9], [66, 62, 9, 12], [134, 62, 9, 12], [56, 116, 7, 10], [144, 116, 7, 10], [100, 74, 6, 8]]) { oval(g, x, y, rx, ry); g.fillStyle = c; g.fill(); }
        both(s => { eye(g, at(s, 32), 92, 18, '#ff5a1f', m, { slit: true, skin: '#1b1622', brow: .35, lid: .16, white: '#fff3b0' }); oval(g, at(s, 7), 120, 2.4); g.fillStyle = c; g.fill(); }); mouth(g, 100, 132, 27, m); if (m !== 'sad') { g.strokeStyle = '#ff4f7a'; g.lineWidth = 4; path(g, [[108, 142], [116, 156, 110, 166]]); g.stroke(); }
    },
    anvil(g, c, m) { // A smith in an iron mask.
        both(s => { path(g, [[at(s, 30), 176], [at(s, 90), 156], [at(s, 98), 198], [at(s, 20), 198]]); g.closePath(); form(g, '#7a3a24', [at(s, 60), 176, 36], '#ff8a3a'); }); path(g, [[42, 84], [44, 28, 100, 24], [156, 28, 158, 84], [158, 150, 130, 172], [70, 172], [42, 150, 42, 84]]); form(g, '#7f88a6', [100, 90, 72], '#ff8a3a', 3);
        g.fillStyle = '#4a5270'; g.fillRect(94, 26, 12, 62); for (const [x, y] of [[54, 60], [60, 150], [146, 60], [140, 150], [100, 34]]) { oval(g, x, y, 4.4); form(g, '#d7dcf0', [x, y, 5]); }
        path(g, [[50, 88], [150, 88], [144, 112], [110, 108], [100, 124], [90, 108], [56, 112]]); g.closePath(); g.fillStyle = '#0c0a12'; g.fill(); add(g, () => both(s => { const low = m === 'sad' ? 3 : 0; glow(g, at(s, 24), 98 + low, 24, '#ff6a1f', 1); g.fillStyle = '#ffe7a8'; path(g, [[at(s, 36), 92 + (m === 'sad' ? 8 : 0)], [at(s, 12), 98], [at(s, 34), 104]]); g.fill(); }));
        for (let i = 0; i < 5; i++) { g.beginPath(); g.roundRect(70 + i * 13, 134, 7, 26, 3); g.fillStyle = m === 'happy' ? '#ff9a3a' : '#1a1622'; g.fill(); }
    },
    flurry(g, c, m) { // A snow fox.
        both(s => { path(g, [[at(s, 24), 62], [at(s, 52), 8], [at(s, 72), 78]]); g.closePath(); form(g, '#eef8ff', [at(s, 48), 46, 34], '#8f6bff'); path(g, [[at(s, 36), 58], [at(s, 51), 26], [at(s, 61), 66]]); g.closePath(); g.fillStyle = '#9fb4ff'; g.fill(); });
        path(g, [[100, 46], [150, 46, 170, 98], [158, 104], [164, 122], [146, 122], [126, 158, 100, 172], [74, 158, 54, 122], [36, 122], [42, 104], [30, 98], [50, 46, 100, 46]]); form(g, '#f4fbff', [100, 96, 66], '#8f6bff'); path(g, [[100, 52], [112, 76], [100, 104], [88, 76]]); g.fillStyle = '#a9d4ff'; g.fill();
        both(s => eye(g, at(s, 28), 98, 14, '#1fb6ff', m, { skin: '#b6d8f5', brow: .35, lid: .18 })); oval(g, 100, 138, 8, 6); g.fillStyle = '#1b2036'; g.fill(); shine(g, 98, 136, 2.6, 1.6); mouth(g, 100, 146, 14, m);
    },
    tusk(g, c, m) { // A walrus with a grand moustache.
        oval(g, 100, 96, 72, 70); form(g, '#9a6f5c', [100, 88, 72], c); for (const x of [-1, 1]) { path(g, [[100 + x * 14, 136], [100 + x * 30, 136], [100 + x * 27, 196], [100 + x * 20, 190]]); g.closePath(); form(g, '#fff6df', [100 + x * 22, 156, 22], c); }
        both(s => { oval(g, at(s, 28), 124, 34, 25, s * .2); form(g, '#c69a80', [at(s, 28), 120, 32], c); g.fillStyle = '#4d3228'; for (let i = 0; i < 6; i++) { oval(g, at(s, 18 + i % 3 * 11), 118 + Math.floor(i / 3) * 10, 1.8); g.fill(); } g.strokeStyle = '#fff6df'; g.lineWidth = 1.8; for (let i = 0; i < 4; i++) { path(g, [[at(s, 52), 118 + i * 6], [at(s, 78), 112 + i * 11, at(s, 92), 122 + i * 15]]); g.stroke(); } eye(g, at(s, 27), 78, 12, '#3b5cff', m, { skin: '#7d5646', lid: .3, brow: .2 }); });
        oval(g, 100, 102, 16, 11); form(g, '#3a2530', [100, 100, 14]); path(g, [[60, 42], [100, 8, 140, 42], [100, 30, 60, 42]]); form(g, '#e8392f', [100, 30, 34]); oval(g, 100, 16, 9); form(g, '#ffffff', [100, 16, 9]); if (m === 'sad') { oval(g, 124, 98, 4, 7); g.fillStyle = '#8fe0ff'; g.fill(); }
    },
    hoot(g, c, m) { // A snow owl scholar.
        both(s => { path(g, [[at(s, 32), 56], [at(s, 66), 14], [at(s, 64), 72]]); g.closePath(); form(g, '#d9d4f5', [at(s, 56), 46, 26], c); }); fluff(g, 100, 104, 66, '#eeecff', 30, 5, .12);
        for (let y = 0; y < 3; y++) for (let x = -2; x <= 2; x++) { path(g, [[100 + x * 19 - 6, 146 + y * 11], [100 + x * 19, 154 + y * 11, 100 + x * 19 + 6, 146 + y * 11]]); g.strokeStyle = '#8f86c4'; g.lineWidth = 2.2; g.stroke(); }
        both(s => { oval(g, at(s, 29), 92, 33); g.fillStyle = '#c9c2f2'; g.fill(); eye(g, at(s, 28), 92, 23, '#ffb52e', m, { skin: '#a79fe0', lid: .1 }); g.strokeStyle = '#ffd34d'; g.lineWidth = 3.4; oval(g, at(s, 28), 92, 27); g.stroke(); }); path(g, [[90, 108], [110, 108], [100, 134]]); g.closePath(); form(g, '#ff9f3a', [100, 116, 13]);
    },
    yeti(g, c, m) { // Grumble, a yeti woken too early.
        both(s => { path(g, [[at(s, 44), 60], [at(s, 76), 52, at(s, 78), 16], [at(s, 98), 58, at(s, 50), 84]]); form(g, '#d8c9a8', [at(s, 70), 50, 28]); }); fluff(g, 100, 102, 72, '#bfeaff', 34, 9, .24); path(g, [[52, 92], [56, 62, 100, 74], [144, 62, 148, 92], [150, 150, 100, 154], [50, 150, 52, 92]]); form(g, '#4b8fc0', [100, 102, 48], c);
        g.strokeStyle = '#e9faff'; g.lineWidth = 11; g.lineCap = 'round'; both(s => { path(g, [[at(s, 10), m === 'sad' ? 74 : 86], [at(s, 42), m === 'sad' ? 86 : 72]]); g.stroke(); eye(g, at(s, 24), 98, 12, '#ffd23f', m, { skin: '#3a78a8', brow: .5, lid: .2 }); }); oval(g, 100, 112, 9, 6); g.fillStyle = '#1d3f63'; g.fill(); mouth(g, 100, 130, 30, m, { teeth: 'sharp', open: true });
    },
    zib(g, c, m) { // A small alien with three eyes.
        both(s => { g.strokeStyle = dark(c, .35); g.lineWidth = 5; path(g, [[at(s, 20), 50], [at(s, 30), 24, at(s, 52), 18]]); g.stroke(); oval(g, at(s, 54), 18, 9); form(g, '#ff4fa8', [at(s, 54), 18, 9]); path(g, [[at(s, 58), 92], [at(s, 98), 74], [at(s, 62), 116]]); g.closePath(); form(g, c, [at(s, 74), 94, 22]); });
        path(g, [[100, 38], [166, 40, 158, 104], [150, 166, 100, 172], [50, 166, 42, 104], [34, 40, 100, 38]]); form(g, c, [100, 92, 66], '#c8fff0'); for (const [x, y, r] of [[58, 134, 6], [70, 148, 4], [144, 130, 5], [134, 146, 7]]) { oval(g, x, y, r); g.fillStyle = dark(c, .3); g.fill(); }
        eye(g, 100, 70, 19, '#ff3d8f', m, { skin: dark(c, .22) }); both(s => eye(g, at(s, 32), 102, 15, '#7a3dff', m, { skin: dark(c, .22) })); mouth(g, 100, 134, 22, m, { open: true });
    },
    comet(g, c, m) { // A robot astronaut in a bubble helmet.
        both(s => { g.beginPath(); g.roundRect(at(s, 78) - 12, 82, 24, 46, 9); form(g, '#ff7a3a', [at(s, 78), 104, 20]); }); g.beginPath(); g.roundRect(46, 156, 108, 44, 18); form(g, '#dfe6f8', [100, 176, 52], c); oval(g, 100, 98, 72); form(g, '#eef3ff', [100, 92, 72], c, 3); oval(g, 100, 100, 57, 52); g.fillStyle = radial(g, 84, 76, 92, [0, '#3a2a78'], [1, '#0a0820']); g.fill();
        g.beginPath(); g.roundRect(64, 76, 72, 56, 16); form(g, '#a9b6d8', [100, 102, 42], c); both(s => { oval(g, at(s, 18), 98, 12); g.fillStyle = '#0b1026'; g.fill(); add(g, () => { glow(g, at(s, 18), 98, 20, '#ffb02e', 1); g.strokeStyle = '#ffe6a0'; g.lineWidth = 4; g.beginPath(); m === 'sad' ? g.arc(at(s, 18), 104, 7, 3.6, 5.8) : m === 'happy' ? g.arc(at(s, 18), 102, 8, 3.3, 6.1) : g.arc(at(s, 18), 98, 5, 0, 7); g.stroke(); }); });
        g.fillStyle = '#0b1026'; g.fillRect(84, 117, 32, 8); add(g, () => { g.fillStyle = '#ffb02e'; for (let i = 0; i < 5; i++) { const h = m === 'sad' ? 1.6 : 2 + i * 7 % 5; g.fillRect(86 + i * 6, 121 - h / 2, 4, h); } }); shine(g, 66, 64, 22, 9, -.7, .4); oval(g, 100, 178, 8); form(g, '#ff3d5e', [100, 178, 8]);
    },
    nebula(g, c, m) { // A squid mystic, many-eyed.
        for (let i = 0; i < 8; i++) { const x = 44 + i * 16; path(g, [[x - 8, 124], [x - 22, 160, x + (i - 3.5) * 9, 186], [x + (i - 3.5) * 9 + 10, 190], [x + 4, 156, x + 9, 124]]); g.closePath(); form(g, i % 2 ? '#8a3dc8' : '#a84fd8', [x, 150, 24], c); }
        add(g, () => glow(g, 100, 70, 90, '#8f4bff', .6)); path(g, [[100, 4], [150, 34, 158, 92], [160, 146, 100, 148], [40, 146, 42, 92], [50, 34, 100, 4]]); form(g, '#9a45d8', [100, 80, 66], c); const r = random(4); add(g, () => { for (let i = 0; i < 26; i++) glow(g, 56 + r() * 88, 24 + r() * 100, 2 + r() * 4, ['#ffffff', c, '#7fe9ff'][i % 3], .9); });
        both(s => { eye(g, at(s, 27), 98, 17, '#ffd23f', m, { skin: '#6a2aa0', lid: .2, brow: .2, slit: true }); eye(g, at(s, 22), 62, 8, '#3fe6ff', m, { skin: '#6a2aa0' }); }); eye(g, 100, 40, 9, '#ff5fa8', m, { skin: '#6a2aa0' }); mouth(g, 100, 124, 13, m);
    },
    nova(g, c, m) { // The champion: a star-crested captain.
        add(g, () => { glow(g, 100, 80, 110, '#ffb02e', .6); g.save(); g.translate(100, 84); g.fillStyle = '#ffe89a22'; for (let i = 0; i < 14; i++) { g.rotate(.449); path(g, [[0, 0], [-9, -110], [9, -110]]); g.fill(); } g.restore(); });
        both(s => { path(g, [[at(s, 12), 172], [at(s, 60), 150], [at(s, 104), 168], [at(s, 100), 200], [at(s, 0), 200]]); g.closePath(); form(g, '#27348f', [at(s, 56), 174, 40], c); g.strokeStyle = c; g.lineWidth = 4; path(g, [[at(s, 58), 158], [at(s, 98), 172]]); g.stroke(); });
        oval(g, 100, 106, 50, 58); form(g, '#c98a66', [100, 104, 54], c); path(g, [[46, 104], [34, 34, 100, 30], [166, 34, 154, 104], [148, 84, 124, 78], [100, 88, 76, 78], [52, 84, 46, 104]]); form(g, '#f4f6ff', [100, 62, 56], c, 3);
        g.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.571 + i * .6283, q = i % 2 ? 9 : 22; g.lineTo(100 + Math.cos(a) * q, 46 + Math.sin(a) * q); } g.closePath(); form(g, '#ffc928', [100, 42, 20]); add(g, () => glow(g, 100, 46, 34, '#ffc928', .6));
        both(s => { path(g, [[at(s, 50), 88], [at(s, 78), 54], [at(s, 58), 116]]); g.closePath(); form(g, '#ffc928', [at(s, 60), 86, 20]); eye(g, at(s, 20), 108, 12, '#1f8fff', m, { skin: '#a56c4c', brow: .4, lid: .26 }); g.strokeStyle = '#5a3320'; g.lineWidth = 4; path(g, [[at(s, 9), m === 'sad' ? 88 : 96], [at(s, 33), m === 'sad' ? 96 : 89]]); g.stroke(); }); mouth(g, 100, 140, 18, m, { teeth: 'flat' });
    },
    overseer(g, c, m) { // Boss: an air-control machine with one great eye.
        both(s => { for (const [y, w] of [[64, 92], [104, 99], [144, 88]]) { path(g, [[at(s, 40), y - 10], [at(s, w), y - 20], [at(s, w + 4), y + 2], [at(s, 40), y + 14]]); g.closePath(); form(g, '#59627f', [at(s, 70), y - 6, 34], c); add(g, () => glow(g, at(s, w - 6), y - 8, 14, c, 1)); } path(g, [[at(s, 30), 44], [at(s, 52), 2], [at(s, 50), 54]]); g.closePath(); form(g, '#8b94b4', [at(s, 44), 34, 24], c); });
        g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(100 + Math.cos(i * .7854 + .3927) * 72, 102 + Math.sin(i * .7854 + .3927) * 72); g.closePath(); form(g, '#8a93b5', [100, 92, 72], c, 3);
        g.strokeStyle = '#2b3148'; g.lineWidth = 2.5; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(100 + Math.cos(i * .7854) * 48, 102 + Math.sin(i * .7854) * 48); g.lineTo(100 + Math.cos(i * .7854) * 66, 102 + Math.sin(i * .7854) * 66); g.stroke(); }
        oval(g, 100, 102, 46); g.fillStyle = '#0a0a16'; g.fill(); oval(g, 100, 102 + (m === 'sad' ? 8 : 0), 32, m === 'sad' ? 15 : m === 'happy' ? 24 : 32); g.fillStyle = radial(g, 100, 102, 34, [0, '#fff4d8'], [.3, '#ffb04a'], [.7, '#ff3d2e'], [1, '#5a0812']); g.fill(); oval(g, 100, 102 + (m === 'sad' ? 8 : 0), 8, 13); g.fillStyle = '#12040a'; g.fill();
        add(g, () => glow(g, 100, 102, 70, c, .7)); path(g, [[54, m === 'sad' ? 62 : 74], [100, m === 'sad' ? 74 : 86], [146, m === 'sad' ? 62 : 74], [138, 54], [100, 62], [62, 54]]); g.closePath(); form(g, '#4a5270', [100, 68, 46], c); g.fillStyle = '#ffcf3d'; for (let i = 0; i < 5; i++) g.fillRect(70 + i * 13, 158, 8, 6); shine(g, 84, 84, 10, 5);
    },
    krakka(g, c, m) { // Boss: the octopus queen.
        for (let i = 0; i < 7; i++) { const s = (i - 3) / 3, x = 100 + s * 50, e = 100 + s * 92, curl = i % 2 ? 1 : -1; g.lineCap = 'round'; for (const [w, tone] of [[21, dark('#b8324f', .6)], [16, '#c93f5c'], [6, light('#e0607a', .2)]]) { g.strokeStyle = tone; g.lineWidth = w; path(g, [[x, 122], [x + s * 20, 160, e, 156], [e + curl * 14, 166, e + curl * 4, 190]]); g.stroke(); } g.fillStyle = '#ffd0c0'; for (let k = 0; k < 3; k++) { oval(g, x + (e - x) * (.4 + k * .28), 146 + k * 7, 3); g.fill(); } }
        path(g, [[42, 120], [18, 70, 46, 40], [70, 12, 100, 14], [130, 12, 154, 40], [182, 70, 158, 120], [130, 150, 100, 148], [70, 150, 42, 120]]); form(g, '#d9486a', [100, 76, 76], c, 3); for (const [x, y, r] of [[52, 62, 7], [64, 42, 5], [146, 58, 8], [134, 38, 5], [156, 84, 5], [44, 88, 5]]) { oval(g, x, y, r); g.fillStyle = '#8a1f4a88'; g.fill(); }
        path(g, [[62, 34], [56, 2], [78, 18], [100, -8], [122, 18], [144, 2], [138, 34], [100, 24, 62, 34]]); form(g, '#ffd34d', [100, 16, 38]); for (const [x, t] of [[78, '#4fe3ff'], [100, '#ff4fa8'], [122, '#4fe3ff']]) { oval(g, x, 22, 4.5); form(g, t, [x, 22, 4]); }
        both(s => { eye(g, at(s, 29), 86, 20, '#ffd23f', m, { slit: true, skin: '#a82c50', brow: .55, lid: .24 }); g.strokeStyle = '#5a0f30'; g.lineWidth = 3; path(g, [[at(s, 48), 78], [at(s, 60), 68]]); g.stroke(); }); mouth(g, 100, 122, 22, m, { teeth: 'sharp', open: true });
    },
    pyrax(g, c, m) { // Boss: a fire dragon.
        add(g, () => glow(g, 100, 120, 110, '#ff5a14', .7)); both(s => { path(g, [[at(s, 34), 54], [at(s, 46), 10, at(s, 92), -4], [at(s, 84), 30, at(s, 60), 74]]); form(g, '#f0d9a8', [at(s, 58), 34, 36], '#ff8a3a'); for (let i = 0; i < 3; i++) { path(g, [[at(s, 56), 80 + i * 20], [at(s, 98 - i * 6), 76 + i * 28], [at(s, 54), 100 + i * 18]]); g.closePath(); form(g, '#a82418', [at(s, 72), 88 + i * 22, 22], c); } });
        path(g, [[100, 28], [152, 34, 156, 84], [154, 112, 134, 126], [138, 176, 100, 180], [62, 176, 66, 126], [46, 112, 44, 84], [48, 34, 100, 28]]); form(g, '#d8392a', [100, 88, 70], '#ffc04a', 3);
        for (let i = 0; i < 4; i++) { path(g, [[100 - 13 + i * 2, 46 + i * 17], [100, 32 + i * 17], [113 - i * 2, 46 + i * 17], [100, 56 + i * 17]]); g.closePath(); form(g, '#ff8a2e', [100, 44 + i * 17, 12]); }
        both(s => { eye(g, at(s, 30), 84, 15, '#ffe14f', m, { slit: true, skin: '#8f1c18', brow: .65, lid: .22, white: '#fff0a0' }); path(g, [[at(s, 8), 70], [at(s, 54), 54], [at(s, 52), 66], [at(s, 12), 82]]); g.closePath(); form(g, '#7a1512', [at(s, 32), 68, 24]); oval(g, at(s, 13), 128, 6, 4); g.fillStyle = '#3a0608'; g.fill(); add(g, () => glow(g, at(s, 13), 126, 14, '#ffb02e', m === 'sad' ? .3 : 1)); }); mouth(g, 100, 146, 28, m, { teeth: 'sharp', open: true, color: '#ff7a1c' });
    },
    rime(g, c, m) { // Boss: the ice empress.
        add(g, () => glow(g, 100, 70, 112, '#7fd6ff', .6)); for (let i = 0; i < 9; i++) { const a = -2.75 + i * .295, far = i % 2 ? 70 : 104; path(g, [[100 + Math.cos(a - .1) * 44, 92 + Math.sin(a - .1) * 44], [100 + Math.cos(a) * far, 92 + Math.sin(a) * far], [100 + Math.cos(a + .1) * 44, 92 + Math.sin(a + .1) * 44]]); g.closePath(); form(g, '#9fe4ff', [100 + Math.cos(a) * 66, 92 + Math.sin(a) * 66, 22], '#ffffff', 1.6); }
        both(s => { path(g, [[at(s, 30), 52], [at(s, 78), 76, at(s, 62), 130], [at(s, 72), 170, at(s, 54), 196], [at(s, 28), 180, at(s, 34), 120]]); form(g, '#e8f4ff', [at(s, 52), 112, 46], '#8f9bff'); }); path(g, [[56, 88], [58, 46, 100, 44], [142, 46, 144, 88], [144, 128, 100, 166], [56, 128, 56, 88]]); form(g, '#b9dcf5', [100, 98, 54], '#8f6bff');
        path(g, [[54, 82], [60, 42, 100, 40], [140, 42, 146, 82], [120, 60, 100, 74], [80, 60, 54, 82]]); form(g, '#f4faff', [100, 56, 46], '#8f9bff'); oval(g, 100, 64, 6, 9); form(g, '#b46bff', [100, 64, 8]); add(g, () => glow(g, 100, 64, 22, '#b46bff', .9));
        both(s => { eye(g, at(s, 21), 100, 13, '#6a5bff', m, { skin: '#6f9fd8', lid: .34, brow: .5 }); g.strokeStyle = '#3a4f9a'; g.lineWidth = 3; path(g, [[at(s, 34), 96], [at(s, 45), 87]]); g.stroke(); path(g, [[at(s, 20), 122], [at(s, 27), 130], [at(s, 20), 140], [at(s, 15), 130]]); g.closePath(); g.fillStyle = '#e8fbff99'; g.fill(); }); mouth(g, 100, 138, 14, m, { color: '#3a2a7a' });
    },
    maw(g, c, m) { // Boss: a star that has collapsed and learned to grin.
        add(g, () => { glow(g, 100, 100, 130, '#8f4bff', .9); g.save(); g.translate(100, 100); for (let i = 0; i < 5; i++) { g.rotate(1.2566); g.strokeStyle = fade(['#ff8f4f', '#d9a6ff', '#ffcf7a', '#8f6bff', '#ff5fa8'][i], .75); g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); for (let q = 0; q < 24; q++) { const d = 54 + q * 2.3; g.lineTo(Math.cos(q * .085) * d, Math.sin(q * .085) * d); } g.stroke(); } g.restore(); });
        for (const [half, tone] of [[false, 1], [true, 0]]) { if (half) { oval(g, 100, 100, 58); g.fillStyle = radial(g, 100, 100, 60, [0, '#000000'], [.78, '#07020f'], [.93, '#4a1f8a'], [1, '#ffd9a0']); g.fill(); add(g, () => { g.strokeStyle = '#ffe3b0'; g.lineWidth = 3; g.stroke(); }); } g.save(); g.translate(100, 112); g.rotate(-.18); g.beginPath(); g.rect(-120, half ? 0 : -60, 240, 60); g.clip(); add(g, () => { for (let k = 0; k < 9; k++) { g.strokeStyle = fade(mix('#ff7a3a', '#fff0c8', 1 - k / 9), .85 - k * .07); g.lineWidth = 3; oval(g, 0, 0, 68 + k * 3.6, 15 + k * 1.5); g.stroke(); } }); g.restore(); }
        add(g, () => both(s => { const y = m === 'sad' ? 86 : 80; glow(g, at(s, 23), y, 26, '#ffb04a', 1); path(g, m === 'sad' ? [[at(s, 36), y + 7], [at(s, 23), y - 8, at(s, 10), y - 3], [at(s, 22), y + 8, at(s, 36), y + 7]] : [[at(s, 38), y - 11], [at(s, 22), y - 6, at(s, 9), y + 6], [at(s, 28), y + 12, at(s, 38), y - 11]]); g.fillStyle = '#fff3cf'; g.fill(); }));
        g.fillStyle = '#fff3cf'; add(g, () => { for (let i = -4; i < 4; i++) { const bend = m === 'sad' ? -1 : 1, y = 112 - bend * (i + .5) ** 2 * .8; path(g, [[100 + i * 8, y - 5], [104 + i * 8, y + 7], [108 + i * 8, y - 5]]); g.fill(); } glow(g, 100, 110, 34, '#ffb04a', .5); });
    },
};
const BACK = { skyline: ['#5a2a9a', '#120a34'], lagoon: ['#1595a8', '#04263f'], magma: ['#a83214', '#220608'], aurora: ['#3a78c0', '#071a3c'], orbit: ['#6a2f9f', '#0a0624'] };

// Only the face, without its backdrop: a boss looms under the glass with this.
const figures = new Map();
export function figure(foe, mood = 'calm') {
    const key = `${foe.id}/${mood}`;
    if (!figures.has(key)) { const canvas = surface(480, 480), g = canvas.getContext('2d'); g.scale(2.4, 2.4); g.translate(100, 104); g.scale(.9, .9); g.translate(-100, -100); g.lineJoin = 'round'; FACES[foe.id](g, foe.color, mood); figures.set(key, canvas); }
    return figures.get(key);
}

const made = new Map();
export function portrait(foe, size = 200, mood = 'calm') {
    const key = `${foe.id}/${size}/${mood}`;
    if (made.has(key)) return made.get(key);
    const canvas = surface(size, size), g = canvas.getContext('2d'), [near, far] = BACK[foe.world];
    g.scale(size / 200, size / 200);
    g.fillStyle = radial(g, 100, 70, 150, [0, near], [1, far]); g.fillRect(0, 0, 200, 200);
    add(g, () => { glow(g, 100, 100, 130, foe.color, .28); });
    g.save(); g.translate(100, 104); g.scale(.9, .9); g.translate(-100, -100); g.lineJoin = 'round'; FACES[foe.id](g, foe.color, mood); g.restore();
    made.set(key, canvas);
    return canvas;
}
