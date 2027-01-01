// The readers who wait for a newspaper. Kostas has a painted picture; everyone
// else is drawn here as pixel art, looking left, towards the dog.
import { pixelArt, shape, oval, rect } from './art.mjs?v=5';

export const WIDE = 76, TALL = 96; // pixels; the feet stand at the bottom

const mix = (hex, other, part) => {
    const at = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
    return '#' + [0, 1, 2].map(i => Math.round(at(hex, i) * (1 - part) + at(other, i) * part).toString(16).padStart(2, '0')).join('');
};
const dark = (c, n = 0.35) => mix(c, '#0c0a1c', n), pale = (c, n = 0.3) => mix(c, '#ffe9c4', n);

const line = (c, color, width, points) => {
    c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); points.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
};
// A sleeve from the shoulder over the elbow to a hand.
const arm = (c, cloth, skin, points, glove) => {
    line(c, dark(cloth), 9, points); line(c, cloth, 7, points.map(([x, y]) => [x - 0.5, y - 0.5]));
    line(c, pale(cloth, 0.18), 2, points.map(([x, y]) => [x - 2, y - 2]));
    const [x, y] = points.at(-1); oval(c, dark(glove ?? skin, 0.25), x, y + 1, 4.4); oval(c, glove ?? skin, x - 0.5, y, 3.6);
};

function legs(c, { trousers, boots = '#3a2c28', skirt }) {
    for (const [x, tone] of [[42, dark(trousers, 0.3)], [30, trousers]]) {
        shape(c, tone, [[x - 1, 58], [x + 9, 58], [x + 8, 87], [x, 87]]);
        shape(c, dark(tone, 0.3), [[x + 6, 60], [x + 9, 58], [x + 8, 87], [x + 5, 87]]);
        line(c, dark(tone, 0.35), 1, [[x + 1, 72], [x + 5, 74]]);
        shape(c, boots, [[x - 4, 95], [x - 3, 90], [x, 86], [x + 9, 86], [x + 9, 95]]);
        rect(c, pale(boots, 0.25), x - 1, 88, 6, 1); rect(c, dark(boots, 0.6), x - 4, 93, 13, 2);
    }
    if (skirt) { shape(c, skirt, [[27, 52], [51, 52], [56, 78], [24, 78]]); shape(c, dark(skirt), [[44, 54], [51, 52], [56, 78], [47, 78]]); for (const x of [30, 37, 43]) line(c, dark(skirt, 0.22), 1, [[x, 60], [x - 1, 77]]); }
}

function body(c, { cloth, hem = 61, wide = 0, open, belt }) {
    const l = 25 - wide, r = 53 + wide;
    shape(c, cloth, [[33, 31], [45, 31], [r, 36], [r + 1, hem], [l, hem], [l, 37]]);
    shape(c, dark(cloth, 0.28), [[46, 32], [r, 36], [r + 1, hem], [47, hem]]);
    shape(c, pale(cloth, 0.16), [[33, 32], [30, 34], [l + 2, 38], [l + 2, 48], [l + 5, 40]]);
    for (const [a, b] of [[[l + 4, hem - 8], [l + 9, hem - 6]], [[45, 44], [49, 47]]]) line(c, dark(cloth, 0.35), 1, [a, b]);
    if (open) { shape(c, open, [[34, 31], [43, 31], [41, hem], [34, hem]]); shape(c, dark(open, 0.25), [[39, 33], [43, 31], [41, hem], [38, hem]]); line(c, dark(cloth, 0.5), 1, [[34, 33], [33, hem]]); line(c, dark(cloth, 0.5), 1, [[43, 33], [42, hem]]); }
    if (belt) { rect(c, belt, l, 56, r - l, 4); rect(c, '#e8c25a', 35, 56, 5, 4); rect(c, dark(belt, 0.5), 37, 57, 2, 2); }
}

function head(c, { skin, hair, old, smile = true, brows = dark(hair ?? '#3a2c28', 0.2) }) {
    rect(c, dark(skin, 0.35), 34, 25, 9, 8);
    oval(c, dark(skin, 0.25), 46.5, 18, 2.6, 3.6);                     // ear
    oval(c, skin, 38, 17, 9.2, 10.8);
    shape(c, dark(skin, 0.18), [[43, 9], [47, 14], [47, 21], [42, 27], [39, 27.5], [43, 21]]);
    oval(c, pale(skin, 0.28), 33.5, 12.5, 3.4, 2.6);
    for (const x of [33, 40]) { rect(c, '#fff8ea', x - 1, 15, 4, 3); rect(c, '#2a1c2c', x - 1, 15, 2, 3); rect(c, brows, x - 2, 12, 5, 1.4); }
    shape(c, dark(skin, 0.22), [[36, 16], [33.5, 21], [37, 21.5]]);     // nose
    oval(c, mix(skin, '#e0506a', 0.35), 31.5, 21, 2, 1.4); oval(c, mix(skin, '#e0506a', 0.3), 42, 21.500, 2.2, 1.5);
    if (smile) { line(c, dark(skin, 0.6), 1.3, [[33, 23.5], [36, 25], [40, 23.500]]); } else line(c, dark(skin, 0.6), 1.3, [[33, 24], [39, 24]]);
    if (old) { line(c, dark(skin, 0.3), 1, [[30, 19], [31, 22]]); line(c, dark(skin, 0.3), 1, [[43, 15], [45, 14]]); line(c, dark(skin, 0.3), 1, [[43, 17], [45, 18]]); }
}

const moustache = (c, color) => { shape(c, color, [[36, 21], [29, 22], [27, 25], [32, 25], [36, 23.5], [41, 25], [45, 24], [42, 21.5]]); line(c, pale(color, 0.25), 1, [[31, 22.500], [35, 22]]); };
const beard = (c, color) => { shape(c, color, [[29, 18], [31, 22], [36, 21.5], [43, 22], [47, 15], [47, 26], [41, 35], [36, 36], [31, 31]]); shape(c, dark(color, 0.2), [[43, 22], [47, 15], [47, 26], [41, 35], [39, 34]]); line(c, dark(color, 0.7), 1.3, [[34, 25], [39, 25]]); for (const x of [34, 38, 42]) line(c, pale(color, 0.35), 1, [[x, 28], [x - 1, 32]]); };
const wrench = (c, x, y, turn, size = 1) => { c.save(); c.translate(x, y); c.rotate(turn); c.scale(size, size); rect(c, '#6b7892', -2, -14, 5, 24); rect(c, '#c3ccd9', -2, -14, 2, 24); oval(c, '#8b98b0', 0, -16, 6, 5.5); c.clearRect(-2, -23, 4, 7); c.restore(); };

const DRAW = {
    eleni(c) { // baker
        legs(c, { trousers: '#6b5a6e', skirt: '#a33a52' });
        arm(c, '#a33a52', '#dba07a', [[50, 38], [55, 50], [49, 57]]);
        body(c, { cloth: '#a33a52', wide: 2 });
        shape(c, '#f4ead6', [[31, 36], [45, 36], [50, 76], [27, 76]]); shape(c, '#cfc0a8', [[43, 37], [45, 36], [50, 76], [45, 76]]); // apron
        rect(c, '#e2d3b8', 32, 56, 12, 9); for (const [x, y] of [[34, 48], [40, 68], [31, 70]]) oval(c, '#fffaf0', x, y, 2.4, 1.6);
        head(c, { skin: '#dba07a', hair: '#c9c2c0', old: true });
        oval(c, '#b9b2b4', 39, 6, 10, 5); oval(c, '#d9d3d2', 36, 4.5, 7, 3); shape(c, '#b9b2b4', [[28, 9], [32, 6], [30, 15]]); shape(c, '#9a9298', [[46, 5], [49, 12], [47, 18], [44, 9]]); oval(c, '#b9b2b4', 48, 4, 4.5); // bun
        arm(c, '#a33a52', '#dba07a', [[28, 39], [22, 49], [18, 52]]);
        c.save(); c.translate(15, 49); c.rotate(-0.25); oval(c, '#8a4f22', 0, 1, 13, 6.5); oval(c, '#c98238', 0, 0, 12, 5.5); oval(c, '#eab868', -2, -1.5, 9, 2.6); for (const x of [-6, 0, 6]) line(c, '#8a4f22', 1.4, [[x - 1, -4], [x + 2, 2]]); c.restore();
    },
    manolis(c) { // souvlaki cook
        legs(c, { trousers: '#3b4257' });
        arm(c, '#e8e2d6', '#c98a60', [[53, 39], [58, 50], [52, 58]]);
        body(c, { cloth: '#e8e2d6', wide: 5, hem: 64 });
        shape(c, '#c23a3a', [[29, 46], [51, 46], [55, 74], [25, 74]]); shape(c, '#8c2634', [[46, 46], [51, 46], [55, 74], [49, 74]]); line(c, '#8c2634', 2, [[30, 46], [34, 33]]); line(c, '#8c2634', 2, [[50, 46], [44, 33]]); rect(c, '#a53034', 33, 58, 13, 8);
        head(c, { skin: '#c98a60', hair: '#2a2026' }); shape(c, '#2a2026', [[44, 9], [48, 11], [48, 19], [45, 17]]); moustache(c, '#2a2026');
        shape(c, '#f6f1e6', [[29, 11], [28, 2], [34, -1], [43, -1], [49, 3], [47, 11]]); rect(c, '#cfc6b4', 29, 8, 18, 3); line(c, '#d9d0be', 1, [[35, 1], [35, 7]]); line(c, '#d9d0be', 1, [[41, 1], [41, 7]]); // cook's hat
        arm(c, '#e8e2d6', '#c98a60', [[24, 41], [17, 46], [15, 38]]);
        line(c, '#d9c9a0', 1.6, [[15, 44], [13, 12]]); for (const [i, color] of ['#8a4526', '#c23a3a', '#a55a2c', '#5f9a3c', '#8a4526'].entries()) { rect(c, dark(color, 0.3), 9, 14 + i * 4.6, 9, 4.4); rect(c, color, 9, 14 + i * 4.6, 7, 3); }
    },
    dina(c) { // electrician
        legs(c, { trousers: '#2f5578' });
        arm(c, '#e07a2a', '#8d5a3c', [[51, 38], [56, 49], [51, 57]], '#4b566c');
        body(c, { cloth: '#e07a2a', open: '#39435a', belt: '#5a3a28' });
        rect(c, '#ffe98a', 25, 45, 8, 3); rect(c, '#ffe98a', 43, 45, 10, 3);
        line(c, '#1b2232', 3, [[46, 60], [52, 66], [47, 73], [54, 76]]); line(c, '#ffd45e', 1, [[46, 60], [52, 66], [47, 73], [54, 76]]);
        head(c, { skin: '#8d5a3c', hair: '#1f1620' });
        for (const [x, y] of [[47, 13], [49, 18], [49, 23], [47, 27]]) oval(c, '#1f1620', x, y, 4, 4); oval(c, '#4a3040', 48, 15, 1.6);
        shape(c, '#c98a1c', [[25, 11], [28, 4], [34, 0], [43, 0], [49, 5], [51, 11]]); shape(c, '#f6c744', [[28, 9], [30, 4], [35, 1], [42, 1], [46, 5], [47, 9]]); rect(c, '#fff0b0', 34, 2, 6, 1.5); rect(c, '#e0a52c', 24, 9, 24, 2.4); oval(c, '#e6fdff', 31, 6, 3); oval(c, '#7fe9ff', 31, 6, 2);
        arm(c, '#e07a2a', '#8d5a3c', [[27, 39], [20, 47], [15, 42]], '#4b566c');
        oval(c, '#fff6c0', 14, 31, 6, 7); oval(c, '#ffd45e', 15, 32, 5, 5.5); rect(c, '#8b98b0', 11, 37, 7, 5); rect(c, '#56637e', 11, 39, 7, 1); // a bulb that works
    },
    aris(c) { // pigeon boy
        c.save(); c.translate(7, 20); c.scale(0.8, 0.8);
        legs(c, { trousers: '#4a5a3a', boots: '#b04a3a' });
        arm(c, '#3a8f9a', '#d9a47c', [[50, 38], [57, 46], [60, 40]]);
        body(c, { cloth: '#3a8f9a' }); rect(c, '#f2c04a', 26, 44, 27, 4); rect(c, '#e8e2d6', 26, 50, 27, 3);
        line(c, '#8a6242', 3, [[32, 32], [50, 58]]); shape(c, '#8a6242', [[44, 54], [57, 54], [58, 67], [45, 67]]); rect(c, '#b48a5e', 45, 55, 11, 2); // seed bag
        head(c, { skin: '#d9a47c', hair: '#5a3422' });
        shape(c, '#5a3422', [[28, 14], [27, 6], [33, 1], [43, 0], [49, 6], [49, 17], [46, 13], [43, 8], [38, 11], [33, 8], [31, 13]]); shape(c, '#8a5a38', [[31, 7], [35, 3], [42, 2], [38, 5], [34, 6]]);
        arm(c, '#3a8f9a', '#d9a47c', [[27, 39], [18, 42], [12, 36]]);
        c.restore();
        const pigeon = (x, y, way, tone = '#8b98b0') => { c.save(); c.translate(x, y); c.scale(way, 1); shape(c, dark(tone), [[6, 0], [15, 4], [6, 5]]); oval(c, tone, 0, 1, 8, 5); oval(c, dark(tone, 0.3), 3, 0, 6, 3); oval(c, '#4a7a78', -6, -4, 3.6); oval(c, '#9a6ab0', -5, -1.500, 3, 2); rect(c, '#ff8a4a', -7, -5, 1.6, 1.6); shape(c, '#f2c04a', [[-9, -4], [-12, -3], [-9, -2]]); line(c, '#e0607a', 1, [[-1, 6], [-1, 9]]); line(c, '#e0607a', 1, [[2, 6], [2, 9]]); c.restore(); };
        pigeon(15, 40, 1); pigeon(40, 13, -1, '#c3ccd9'); pigeon(62, 42, -1, '#6b7892');
        pigeon(9, 87, 1, '#aebbd2');
    },
    sofia(c) { // window cleaner
        shape(c, '#3a5a8a', [[56, 76], [73, 76], [71, 95], [58, 95]]); shape(c, '#5f8ac0', [[58, 78], [65, 78], [65, 94], [60, 94]]); oval(c, '#8fd4f0', 64.500, 76, 8.5, 2.6); for (const [x, y, r] of [[60, 74, 3], [66, 73, 3.6], [71, 75, 2]]) oval(c, '#f2fbff', x, y, r); // bucket
        legs(c, { trousers: '#4a5f8c', boots: '#e0b03a' });
        arm(c, '#d8dde8', '#e6b596', [[51, 38], [57, 48], [54, 58]], '#f2a63a');
        body(c, { cloth: '#d8dde8' }); shape(c, '#4a5f8c', [[30, 44], [47, 44], [52, 62], [26, 62]]); line(c, '#4a5f8c', 3, [[31, 45], [33, 33]]); line(c, '#4a5f8c', 3, [[46, 45], [44, 33]]); rect(c, '#36486e', 34, 48, 9, 7); for (const x of [31, 45]) rect(c, '#e8c25a', x, 44, 2, 2);
        head(c, { skin: '#e6b596', hair: '#b5502a' });
        shape(c, '#b5502a', [[28, 16], [28, 7], [34, 2], [43, 2], [48, 7], [50, 16], [56, 22], [52, 28], [47, 20], [44, 9], [36, 9], [31, 12]]); shape(c, '#e07a42', [[31, 8], [35, 4], [42, 4], [37, 7]]); rect(c, '#3aa6b0', 28, 6, 20, 3); // ponytail and headband
        arm(c, '#d8dde8', '#e6b596', [[27, 39], [18, 40], [13, 30]], '#f2a63a');
        line(c, '#8b98b0', 2, [[14, 38], [10, 10]]); rect(c, '#39435a', 1, 7, 18, 3.4); rect(c, '#1b2232', 1, 5, 18, 2); oval(c, '#e6fdff', 4, 14, 1.4); oval(c, '#e6fdff', 16, 16, 1.800);
    },
    thanasis(c) { // old captain with a telescope
        line(c, '#5a3a28', 3, [[14, 50], [4, 94]]); line(c, '#8a5a38', 3, [[14, 50], [24, 94]]); line(c, '#6f4630', 3, [[14, 50], [14, 92]]);
        c.save(); c.translate(15, 44); c.rotate(0.42); rect(c, '#7a5220', -17, -5, 15, 10); rect(c, '#d9a441', -17, -5, 15, 4); rect(c, '#5e3c18', -3, -4, 13, 8); rect(c, '#c08a34', -3, -4, 13, 3); rect(c, '#f6dc8a', -19, -6, 3, 12); rect(c, '#f6dc8a', 9, -4, 2.5, 8); c.restore();
        legs(c, { trousers: '#2b3352' });
        arm(c, '#2b3a6a', '#d9a080', [[51, 39], [57, 50], [51, 58]]);
        body(c, { cloth: '#2b3a6a', wide: 2, hem: 68, open: '#e8e2d6' }); for (const y of [40, 47, 54, 61]) { rect(c, '#f2c04a', 30, y, 2, 2); rect(c, '#f2c04a', 45, y, 2, 2); } rect(c, '#f2c04a', 49, 55, 9, 1.5);
        head(c, { skin: '#d9a080', hair: '#e8e6ea', old: true }); beard(c, '#e8e6ea'); shape(c, '#d0ccd6', [[45, 9], [49, 12], [48, 20], [45, 17]]);
        shape(c, '#f4f4f8', [[27, 6], [31, 0], [45, -1], [51, 5], [48, 8], [29, 8]]); rect(c, '#1b2440', 29, 7, 19, 4); shape(c, '#10131d', [[24, 11], [30, 10], [38, 11], [30, 13]]); oval(c, '#f2c04a', 36, 8.500, 2.4);
        arm(c, '#2b3a6a', '#d9a080', [[27, 41], [22, 52], [25, 47]]);
    },
    irini(c) { // scientist
        legs(c, { trousers: '#3b4257' });
        arm(c, '#eef2f6', '#b9805c', [[51, 38], [56, 49], [50, 58]], '#4fae7a');
        body(c, { cloth: '#eef2f6', hem: 76, open: '#3f6a8c' }); rect(c, '#c3ccd9', 45, 44, 7, 1); rect(c, '#e23e5c', 46, 41, 1.5, 4); rect(c, '#2f8a9c', 49, 41, 1.500, 4);
        head(c, { skin: '#b9805c', hair: '#3a2a3e' });
        shape(c, '#3a2a3e', [[28, 15], [27, 7], [33, 1], [44, 1], [50, 8], [50, 26], [46, 27], [46, 14], [43, 8], [33, 9]]); shape(c, '#6a5072', [[31, 7], [35, 3], [42, 3], [36, 6]]);
        rect(c, '#39435a', 27, 6, 22, 2.400); for (const x of [32, 40]) { oval(c, '#56637e', x, 6.500, 4.2, 3.6); oval(c, '#8dffb0', x, 6.500, 2.8, 2.300); rect(c, '#f2fff6', x - 2, 5, 2, 1); } // goggles
        arm(c, '#eef2f6', '#b9805c', [[27, 39], [19, 47], [14, 41]], '#4fae7a');
        shape(c, '#cfe9ee', [[11, 22], [17, 22], [17, 29], [23, 40], [5, 40], [11, 29]]); shape(c, '#4fd04a', [[9.5, 32], [18.500, 32], [22, 39], [6, 39]]); oval(c, '#c6ff9a', 12, 35, 1.6); oval(c, '#c6ff9a', 16, 37, 1.2); rect(c, '#eafcff', 11, 22, 1.5, 9); oval(c, '#9aff7a', 14, 17, 2); oval(c, '#9aff7a', 17, 12, 1.4); // flask
    },
    yiannis(c) { // fisherman
        legs(c, { trousers: '#3a4a3c', boots: '#2f5a4a' });
        arm(c, '#e6b422', '#c08862', [[52, 39], [56, 50], [47, 55]]);
        body(c, { cloth: '#e6b422', wide: 3, hem: 74 }); line(c, '#a87a14', 1, [[38, 34], [38, 73]]); for (const y of [42, 52, 62]) rect(c, '#5a3a28', 36, y, 4, 2);
        head(c, { skin: '#c08862', hair: '#8a8078', old: true }); beard(c, '#8a8078');
        shape(c, '#a87a14', [[22, 13], [28, 9], [47, 9], [56, 15], [47, 13], [29, 13]]); shape(c, '#e6b422', [[28, 10], [31, 1], [37, -2], [44, 0], [48, 10]]); shape(c, '#f8d865', [[31, 8], [33, 2], [38, 0], [37, 8]]);
        line(c, '#6f4630', 2.4, [[42, 62], [20, 30], [4, 4]]); line(c, '#a5794c', 1, [[41, 61], [19, 29], [4, 4]]); line(c, '#dfe6f2', 0.9, [[4, 4], [3, 50]]); oval(c, '#39435a', 32, 47, 3.4);
        shape(c, '#15171f', [[0, 50], [6, 50], [6, 60], [12, 62], [12, 66], [0, 66]]); rect(c, '#56637e', 1, 51, 2, 10); // he caught a boot
        arm(c, '#e6b422', '#c08862', [[26, 41], [22, 50], [29, 50]]);
    },
    petros(c) { // plumber
        legs(c, { trousers: '#35507a' });
        arm(c, '#b0433a', '#dba888', [[55, 39], [60, 50], [53, 57]]);
        body(c, { cloth: '#b0433a', wide: 7, hem: 64 }); shape(c, '#35507a', [[26, 46], [52, 46], [60, 66], [19, 66]]); shape(c, '#25395c', [[47, 46], [52, 46], [60, 66], [50, 66]]); line(c, '#35507a', 3.5, [[28, 47], [32, 33]]); line(c, '#35507a', 3.5, [[50, 47], [45, 33]]); rect(c, '#25395c', 33, 50, 12, 9); for (const x of [27, 48]) rect(c, '#e8c25a', x, 46, 3, 3);
        head(c, { skin: '#dba888', hair: '#7a3a22' }); moustache(c, '#8c4526'); shape(c, '#7a3a22', [[45, 10], [49, 12], [48, 20], [45, 17]]);
        shape(c, '#1f6a5a', [[28, 9], [30, 2], [37, -1], [44, 0], [49, 9]]); shape(c, '#3a9a82', [[31, 7], [33, 2], [39, 0], [37, 7]]); shape(c, '#154a40', [[21, 11], [29, 7], [48, 8], [48, 10.5], [30, 11]]);
        wrench(c, 13, 34, -0.15, 1.35); arm(c, '#b0433a', '#dba888', [[23, 41], [15, 49], [13, 42]]);
    },
    roula(c) { // night guard with a torch
        legs(c, { trousers: '#232a44' });
        arm(c, '#3a4a78', '#e0b08c', [[51, 38], [57, 49], [51, 57]]);
        body(c, { cloth: '#3a4a78', belt: '#1a1420' }); shape(c, '#14182a', [[36, 32], [40, 32], [39.500, 50], [38, 53], [36.500, 50]]); oval(c, '#f2c04a', 30, 42, 2.6, 3); rect(c, '#e8e2d6', 45, 41, 6, 2.5); rect(c, '#15171f', 49, 50, 5, 9); line(c, '#15171f', 1.200, [[53, 50], [53, 44]]); rect(c, '#ff4a4a', 50, 51, 1.5, 1.500);
        head(c, { skin: '#e0b08c', hair: '#4a4450', old: true });
        shape(c, '#4a4450', [[43, 8], [50, 9], [52, 20], [48, 27], [45, 23], [47, 15]]); shape(c, '#8a8490', [[47, 10], [50, 13], [50, 20]]);
        shape(c, '#232a44', [[27, 7], [30, 0], [45, -1], [52, 5], [49, 9]]); rect(c, '#141a30', 28, 7, 21, 4); shape(c, '#0c0f1c', [[22, 12], [29, 10], [39, 11], [30, 13.500]]); oval(c, '#f2c04a', 35, 4, 2.6); // cap
        arm(c, '#3a4a78', '#e0b08c', [[27, 39], [21, 48], [17, 47]]);
        rect(c, '#1b2232', 7, 44, 14, 6); rect(c, '#4b566c', 7, 44, 14, 2); rect(c, '#39435a', 3, 42, 5, 10); rect(c, '#fff3c0', 2, 43, 2, 8);
    },
    unit7(c) { // a friendly robot
        for (const x of [29, 42]) { rect(c, '#39435a', x + 2, 62, 5, 24); rect(c, '#8b98b0', x + 2, 62, 2, 24); oval(c, '#56637e', x + 4.500, 74, 4.5); shape(c, '#2f8a9c', [[x - 3, 95], [x, 86], [x + 9, 86], [x + 11, 95]]); rect(c, '#7fe9ff', x, 87, 6, 1.500); }
        line(c, '#39435a', 5, [[54, 41], [62, 52], [57, 62]]); line(c, '#8b98b0', 2, [[53, 40], [61, 51], [56, 61]]); oval(c, '#2f8a9c', 57, 64, 4.6);
        shape(c, '#1f6a7c', [[24, 34], [54, 34], [57, 62], [21, 62]]); shape(c, '#3fb0c4', [[26, 36], [45, 36], [46, 60], [24, 60]]); rect(c, '#a6f0f8', 26, 36, 18, 1.5);
        rect(c, '#10202a', 29, 42, 14, 11); line(c, '#8dffb0', 1.2, [[30, 48], [33, 48], [35, 44], [37, 51], [39, 48], [42, 48]]); rect(c, '#c26a35', 48, 50, 6, 8); rect(c, '#8c4526', 50, 53, 4, 5); rect(c, '#dfe6f2', 27, 57, 1.5, 1.5); rect(c, '#dfe6f2', 43, 57, 1.5, 1.5);
        rect(c, '#39435a', 35, 28, 7, 7); rect(c, '#8b98b0', 35, 30, 7, 1); rect(c, '#8b98b0', 35, 33, 7, 1);
        shape(c, '#56637e', [[24, 10], [28, 6], [50, 6], [53, 10], [53, 27], [49, 30], [28, 30], [24, 27]]); shape(c, '#aebbd2', [[26, 11], [29, 8], [45, 8], [46, 28], [29, 28], [26, 26]]); rect(c, '#e8eef8', 29, 8, 15, 1.5);
        rect(c, '#10202a', 27, 12, 18, 11); for (const x of [32, 40]) { oval(c, '#7fe9ff', x, 17, 3, 3.6); rect(c, '#fff', x - 2, 15, 2, 2); } line(c, '#7fe9ff', 1.2, [[33, 25.500], [36, 27], [39, 25.500]]); oval(c, '#39435a', 53, 18, 3.5, 5);
        line(c, '#8b98b0', 1.6, [[39, 6], [41, -1]]); oval(c, '#ff5a8c', 41, -1, 2.6);
        line(c, '#39435a', 5, [[25, 41], [16, 48], [10, 40]]); line(c, '#8b98b0', 2, [[24, 40], [15, 47], [9, 39]]); oval(c, '#2f8a9c', 10, 38, 4.4); line(c, '#3fb0c4', 2.500, [[8, 35], [5, 29]]); line(c, '#3fb0c4', 2.500, [[11, 34], [12, 28]]); line(c, '#3fb0c4', 2.5, [[14, 36], [18, 31]]); // it waves
    },
    maya(c) { // engineer with a tablet
        legs(c, { trousers: '#4a3a5c', boots: '#8a8fa6' });
        arm(c, '#5b3f8a', '#a86a48', [[51, 38], [56, 48], [46, 51]]);
        body(c, { cloth: '#5b3f8a', open: '#e8e2d6', hem: 66 }); shape(c, '#7a5ab0', [[29, 31], [34, 30], [32, 42], [27, 37]]); shape(c, '#4a3072', [[44, 30], [50, 33], [49, 40], [44, 38]]);
        head(c, { skin: '#a86a48', hair: '#1a1420' });
        shape(c, '#1a1420', [[28, 13], [27, 6], [34, 0], [45, 0], [51, 7], [50, 19], [46, 20], [45, 11], [38, 7], [32, 10]]); shape(c, '#e23e9a', [[28, 13], [27, 6], [33, 1], [36, 1], [32, 8], [31, 14]]); shape(c, '#ff8ac8', [[29, 7], [33, 2], [31, 8]]);
        for (const x of [33, 40.500]) { c.strokeStyle = '#1b2232'; c.lineWidth = 1.2; c.strokeRect(x - 3, 13.5, 6, 5); } line(c, '#1b2232', 1.200, [[43, 15], [47, 15]]);
        c.save(); c.translate(24, 47); c.rotate(-0.22); rect(c, '#1b2232', -12, -8, 24, 17); rect(c, '#103a4a', -10, -6, 20, 13); for (const [x, y, w] of [[-8, -4, 9], [-8, -1, 14], [-8, 2, 6], [0, 2, 7]]) rect(c, '#7fe9ff', x, y, w, 1.4); c.restore();
        arm(c, '#5b3f8a', '#a86a48', [[27, 39], [19, 49], [16, 52]]);
    }
};

export const PEOPLE = {
    kostas: 'Kostas', eleni: 'Eleni', manolis: 'Manolis', dina: 'Dina', aris: 'Aris', sofia: 'Sofia', thanasis: 'Thanasis',
    irini: 'Irini', yiannis: 'Yiannis', petros: 'Petros', roula: 'Roula', unit7: 'Unit 7', maya: 'Maya'
};

const drawn = new Map();
export function person(who) {
    if (!drawn.has(who)) drawn.set(who, pixelArt(WIDE + 2, TALL + 6, c => { c.translate(1, 5); DRAW[who](c); }, [14, 10, 24]));
    return drawn.get(who);
}
