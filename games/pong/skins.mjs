import { light, dark, fade, gradient, radial, glow, random } from './paint.mjs?v=stage-5';

// Paddles to win with tour stars. They change looks, never strength. Each is drawn
// for the left side: x runs from about -20 (behind) to 12 (the striking face).
// `back` paints behind the shell and `coat` on it, over `length` units.
const STEEL = ['#2a2f45', '#8d97b8', '#e8eeff', '#9aa4c6', '#3a4060'];
const poly = (g, points, fill, edge = '#0a0c18') => { g.beginPath(); for (const [x, y] of points) g.lineTo(x, y); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = edge; g.lineWidth = 1; g.stroke(); };
const gem = (g, x, y, r, color) => { g.fillStyle = radial(g, x - r * .3, y - r * .3, r * 1.3, [0, '#ffffff'], [.35, light(color, .3)], [1, dark(color, .4)]); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = '#0a0c18'; g.lineWidth = .8; g.stroke(); };

export const SKINS = [
    { id: 'neon', name: 'Neon', stars: 0, color: '#ff3d8f', metal: STEEL },
    { id: 'taxi', name: 'Night Cab', stars: 3, color: '#ffc81f', metal: ['#8a5a00', '#e89c00', '#ffe27a', '#ffc21f', '#b87800'],
        back(g, n) { g.fillStyle = gradient(g, -17, 0, -6, 0, [0, '#fff6c8'], [1, '#ffb300']); g.beginPath(); g.roundRect(-16, n / 2 - 10, 11, 20, 3); g.fill(); g.strokeStyle = '#1a1200'; g.stroke(); g.fillStyle = '#1a1200'; for (let y = -6; y < 7; y += 4) g.fillRect(-13.5, n / 2 + y, 5, 1.8); },
        coat(g, n) { for (let y = 0, k = 0; y < n; y += 4, k++) { g.fillStyle = k % 2 ? '#15130e' : '#fffbe8'; g.fillRect(-4, y, 4, 4); g.fillStyle = k % 2 ? '#fffbe8' : '#15130e'; g.fillRect(0, y, 4, 4); } } },
    { id: 'coral', name: 'Coral', stars: 7, color: '#ff7f66', metal: ['#7a2436', '#e0576a', '#ffc2b0', '#ff8f7a', '#9a3048'],
        back(g, n) { g.lineCap = 'round'; for (const [wide, color] of [[5.4, '#5a1428'], [3.6, '#ff6f74'], [1.2, '#ffd0c2']]) { g.strokeStyle = color; g.lineWidth = wide; for (const [y, s] of [[10, -1], [26, 1], [n / 2, -1], [n - 26, -1], [n - 10, 1]]) { g.beginPath(); g.moveTo(-3, y); g.quadraticCurveTo(-11, y, -16, y + s * 8); g.moveTo(-10, y + s); g.quadraticCurveTo(-13, y - s * 3, -18, y - s * 4); g.stroke(); } } },
        coat(g, n) { const r = random(4); for (let i = 0; i < 26; i++) { g.fillStyle = i % 2 ? '#ffe6d8cc' : '#a8304ecc'; g.beginPath(); g.arc(-7 + r() * 14, r() * n, .7 + r() * 1.1, 0, 7); g.fill(); } } },
    { id: 'shark', name: 'Shark', stars: 12, color: '#57b6ff', metal: ['#22405f', '#4a7ea8', '#8fc4e8', '#e9f6ff', '#ffffff'],
        back(g, n) { const skin = gradient(g, -20, 0, 0, 0, [0, '#1d3b5c'], [1, '#5b93bd']); poly(g, [[-3, n / 2 - 16], [-21, n / 2 + 8], [-13, n / 2 + 7], [-3, n / 2 + 14]], skin); poly(g, [[0, 6], [-15, -6], [-9, 8], [-3, 16]], skin); poly(g, [[0, n - 6], [-15, n + 6], [-9, n - 8], [-3, n - 16]], skin); },
        coat(g, n) { g.strokeStyle = '#173450'; g.lineWidth = 1.2; for (const y of [18, 21.5, 25]) { g.beginPath(); g.moveTo(-3, y); g.quadraticCurveTo(0, y + 2, 4, y); g.stroke(); } g.fillStyle = '#ffffff'; for (let y = 30; y < n - 12; y += 4) { g.beginPath(); g.moveTo(6, y); g.lineTo(1, y + 2); g.lineTo(6, y + 4); g.fill(); } gem(g, -1, 10, 2.3, '#0c1420'); } },
    { id: 'magma', name: 'Magma', stars: 18, color: '#ff6a1c', metal: ['#120c12', '#38262a', '#5c4040', '#3a2628', '#1a1014'],
        back(g, n) { const r = random(9); for (let y = 2; y < n - 6; y += 9) { const far = -10 - r() * 9; poly(g, [[-2, y - 2], [far, y + 2 + r() * 3], [far + 3, y + 9], [-2, y + 12]], gradient(g, -18, 0, -2, 0, [0, '#2a1a1e'], [1, '#5c3a36'])); } },
        coat(g, n) { for (const [wide, color] of [[3.4, '#ff3a0099'], [1.5, '#ffb02e'], [.6, '#fff3b0']]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); for (let y = 0, k = 0; y <= n; y += 5, k++) { const x = [-3, 2, -1, 4, 0][k % 5]; g.lineTo(x, y); if (k % 2) { g.lineTo(-8, y + 3); g.moveTo(x, y); } } g.stroke(); } } },
    { id: 'dragon', name: 'Dragon', stars: 25, color: '#6dff6a', metal: ['#0d4a2c', '#1f9a54', '#9cf2a0', '#3fc46e', '#12613a'],
        back(g, n) { for (let i = 0; i < 7; i++) { const y = (i + .5) * n / 7, big = 17 - Math.abs(i - 3) * 2.2; poly(g, [[-3, y - 6], [-3 - big, y + (i - 3) * 2.2], [-3, y + 6]], gradient(g, -20, 0, -3, 0, [0, '#ffe08a'], [1, '#d8761c'])); } },
        coat(g, n) { g.lineWidth = .9; for (let y = 2, k = 0; y < n; y += 4.2, k++) for (let x = -7 + k % 2 * 3; x < 9; x += 6) { g.beginPath(); g.arc(x, y, 3.2, 0, Math.PI); g.strokeStyle = '#07331eb0'; g.stroke(); g.fillStyle = '#d0ffb82e'; g.fill(); } } },
    { id: 'crystal', name: 'Crystal', stars: 32, color: '#9feaff', metal: ['#4a8fc0', '#a8e4ff', '#ffffff', '#c4f0ff', '#6ab4e0'],
        back(g, n) { const r = random(3); for (let i = 0; i < 9; i++) { const y = 4 + i * (n - 8) / 8, far = -(i % 2 ? 11 : 20) + r() * 2, lean = (i - 4) * 2.4; poly(g, [[-2, y - 4], [far + 3, y + lean - 2], [far, y + lean], [-2, y + 4]], gradient(g, -20, 0, 0, 0, [0, '#ffffff'], [.5, '#8fdcff'], [1, '#4f9fe0']), '#e8fbff'); } },
        coat(g, n) { g.fillStyle = '#ffffff80'; for (let y = -4; y < n; y += 15) { g.beginPath(); g.moveTo(-8, y + 8); g.lineTo(6, y); g.lineTo(6, y + 4); g.lineTo(-8, y + 13); g.fill(); } } },
    { id: 'royal', name: 'Royal', stars: 40, color: '#c05bff', metal: ['#6e3a00', '#d89a1c', '#fff2b0', '#f2c03a', '#8a5200'],
        back(g, n) { const gold = gradient(g, -20, 0, -2, 0, [0, '#fff3b8'], [1, '#c98412']); poly(g, [[-2, 8], [-16, 6], [-8, 19], [-19, 24], [-9, n / 2 - 7], [-20, n / 2], [-9, n / 2 + 7], [-19, n - 24], [-8, n - 19], [-16, n - 6], [-2, n - 8]], gold, '#4a2600'); for (const [x, y] of [[-16, 6], [-19, 24], [-20, n / 2], [-19, n - 24], [-16, n - 6]]) gem(g, x, y, 2.5, y === n / 2 ? '#ff3d6e' : '#c05bff'); },
        coat(g, n) { g.fillStyle = '#6a1f9a'; g.beginPath(); g.roundRect(-4, 11, 8, n - 22, 4); g.fill(); g.strokeStyle = '#fff0a8'; g.lineWidth = 1; g.stroke(); for (let y = 18; y < n - 14; y += 9.5) gem(g, 0, y, 2.6, Math.round(y) % 2 ? '#ff4f8f' : '#4fe3ff'); } },
    { id: 'galaxy', name: 'Galaxy', stars: 50, color: '#8f8aff', metal: ['#0a0626', '#2a1670', '#6a3ac8', '#2c1a7a', '#0d0830'],
        back(g, n) { g.save(); g.translate(-3, n / 2); for (const [r, color, wide] of [[18, '#ffb0f0', 1.4], [15, '#8f8aff', 2.6], [11.5, '#5fe0ff', 1.2]]) { g.strokeStyle = color; g.lineWidth = wide; g.beginPath(); g.ellipse(0, 0, r, n * .46 * r / 18, .1, Math.PI / 2, Math.PI * 1.5); g.stroke(); } g.restore(); gem(g, -17, n * .24, 3.4, '#ffb86a'); gem(g, -18, n * .7, 2.4, '#6affd8'); },
        coat(g, n) { const r = random(12); g.globalCompositeOperation = 'lighter'; glow(g, 0, n * .3, 14, '#ff4fd8', .7); glow(g, 0, n * .72, 15, '#2fb8ff', .7); for (let i = 0; i < 34; i++) { g.fillStyle = fade('#ffffff', .4 + r() * .6); g.beginPath(); g.arc(-8 + r() * 16, r() * n, .3 + r() * .75, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; } },
    { id: 'champion', name: 'Champion', stars: 60, color: '#ffe9a0', metal: ['#a8987a', '#fff8e0', '#ffffff', '#fff0c4', '#c8a860'],
        back(g, n) { for (const s of [-1, 1]) for (let i = 4; i >= 0; i--) { const y = n / 2 + s * (5 + i * 6.4), tip = n / 2 + s * (14 + i * 9); g.beginPath(); g.moveTo(-1, y - s * 5); g.quadraticCurveTo(-17, y - s * 5, -21 + i * 1.8, tip); g.quadraticCurveTo(-10, tip - s * 1, -1, y + s * 5); g.closePath(); g.fillStyle = gradient(g, -21, 0, 0, 0, [0, '#ffffff'], [.6, '#ffe9b0'], [1, '#e0a02a']); g.fill(); g.strokeStyle = '#8a5a10'; g.lineWidth = .8; g.stroke(); } },
        coat(g, n) { g.fillStyle = gradient(g, 0, 0, 0, n, [0, '#ff4f8f'], [.25, '#ffb02e'], [.5, '#fff27a'], [.75, '#4fe3a0'], [1, '#4fb8ff']); g.fillRect(-1.5, 4, 3, n - 8); gem(g, 0, n / 2, 4.6, '#ff3d6e'); } },
];
export const skinById = id => SKINS.find(skin => skin.id === id) || SKINS[0];
export const opensAt = (skin, stars) => stars >= skin.stars;
