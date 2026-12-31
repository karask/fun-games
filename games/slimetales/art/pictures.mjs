import { ellipse, glow, makeCanvas, poly, vertical } from './kit.mjs';
import { themes } from './themes.mjs';
import { Scenery } from './scenery.mjs';
import { drawSlime } from './slime.mjs';
import { drawBoss } from './bosses.mjs';
import { drawGem } from './gems.mjs';
import { SlimeBody } from '../slime-body.mjs';
import { Boss } from '../bosses.mjs';

// Backgrounds for the world map, painted once.
export function paintPanel(world, width, height) {
    const canvas = makeCanvas(width, height), ctx = canvas.getContext('2d');
    const zoom = height / 420;
    ctx.scale(zoom, zoom);
    new Scenery(themes[world], 420).draw(ctx, { x: 260 + world * 130, y: 0 }, width / zoom, 420, 1, 0);
    ctx.fillStyle = 'rgba(6,4,20,0.22)'; ctx.fillRect(0, 0, width / zoom, 420);
    return canvas;
}

export function paintBossFace(kind, size) {
    const canvas = makeCanvas(size, size), ctx = canvas.getContext('2d');
    const boss = new Boss(kind, { left: 0, right: 640, floor: 400 });
    boss.s.mode = kind === 'thornback' ? 'ready' : kind === 'duchess' ? 'hover' : kind === 'boiler' ? 'track' : 'walk';
    boss.s.dir = 1;
    if (kind === 'boiler') boss.s.y = 397;
    const { x, y } = kind === 'shadow' ? boss.s.bodies[0] : boss.s, wide = kind === 'duchess' ? 150 : kind === 'shellking' ? 160 : 125;
    ctx.scale(size / wide, size / wide);
    // A few frames let the soft body settle.
    for (let i = 0; i < 20; i++) drawBoss(ctx, boss, { x: 9999, y: 0 }, i);
    drawBoss(ctx, boss, { x: x - wide / 2, y: y - wide * (kind === 'duchess' ? 0.72 : 0.84) }, 21);
    return canvas;
}

export function paintSlime(colors, size) {
    const canvas = makeCanvas(size, size), ctx = canvas.getContext('2d');
    ctx.scale(size / 60, size / 60); ctx.translate(30, 51);
    drawSlime(ctx, new SlimeBody(38, 38), colors, { time: 0, facing: 1, vy: 0, grounded: true, blink: false, gripping: 0, mood: 'calm' });
    return canvas;
}

// ── Story scenes ─────────────────────────────────────────────

const actors = new Map();
function body(name) { if (!actors.has(name)) actors.set(name, new SlimeBody(36, 38)); return actors.get(name); }

export function drawScene(ctx, stage, cast, colors, time) {
    const { width, height } = stage.view, floor = height * (height > width ? 0.72 : height < 450 ? 0.56 : 0.62), theme = stage.theme;
    stage.drawScenery(ctx, { x: 300 + time * 0.25, y: 0 }, time);
    // A hill to stand on.
    ctx.beginPath(); ctx.moveTo(-10, height + 10); ctx.lineTo(-10, floor + 46); ctx.quadraticCurveTo(width / 2, floor - 34, width + 10, floor + 46); ctx.lineTo(width + 10, height + 10); ctx.closePath();
    ctx.fillStyle = vertical(ctx, floor - 10, height, theme.stone, theme.near, theme.deep); ctx.fill();
    ctx.strokeStyle = theme.cap; ctx.lineWidth = 12; ctx.stroke(); ctx.strokeStyle = theme.capLight; ctx.lineWidth = 3; ctx.stroke();
    const gap = Math.min(150, width / (cast.length + 0.6)), zoom = Math.min(2.1, height / 300);
    cast.forEach((who, i) => {
        const x = width / 2 + (i - (cast.length - 1) / 2) * gap, y = floor + 5;
        ctx.save(); ctx.translate(x, y);
        if (who === 'slime' || who === 'friend') {
            const soft = body(who), hop = Math.max(0, Math.sin(time * 0.07 + i * 2)) * 9;
            soft.step({ width: 36, height: 38, vx: 0, vy: hop > 0.5 ? -3 : 0, grounded: hop < 0.5, time });
            ctx.translate(0, -hop); ctx.scale(zoom, zoom);
            const face = i < (cast.length - 1) / 2 ? 1 : i > (cast.length - 1) / 2 ? -1 : 1;
            drawSlime(ctx, soft, who === 'slime' ? colors : { light: '#d0b4ff', base: '#7a46d8', dark: '#3a1a86', deep: '#1a0a44', rim: '#e6d2ff', glow: '#9a5bff', iris: '#3a1470' },
                { time, facing: face, vy: 0, grounded: hop < 0.5, blink: time % 190 < 7, gripping: 0, mood: cast.includes('friend') ? 'happy' : 'calm' });
        } else if (who === 'light') {
            const beat = 1 + Math.sin(time * 0.05) * 0.08; ctx.translate(0, -62 * zoom);
            glow(ctx, 0, 0, 120 * beat * zoom, '#ffd77a', 1); glow(ctx, 0, 0, 60 * zoom, '#ffffff', 0.9);
            for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6 + time * 0.006, r = (k % 2 ? 44 : 56) * beat; ctx.save(); ctx.scale(zoom, zoom); ctx.rotate(a); poly(ctx, [[-3, 22], [3, 22], [0, r]]); ctx.fillStyle = 'rgba(255,236,160,0.8)'; ctx.fill(); ctx.restore(); }
            ellipse(ctx, 0, 0, 19 * zoom, 19 * zoom); ctx.fillStyle = '#fffbe2'; ctx.fill();
        } else if (who === 'gem') {
            ctx.scale(zoom, zoom); drawGem(ctx, 0, -32, { big: true, n: 0 }, time); drawGem(ctx, 34, -54, { n: 1 }, time); drawGem(ctx, 58, -26, { n: 3 }, time);
        } else drawBossAt(ctx, who, zoom, time);
        ctx.restore();
    });
    stage.drawVignette(ctx);
}

const bosses = new Map();
function drawBossAt(ctx, kind, zoom, time) {
    if (!bosses.has(kind)) {
        const boss = new Boss(kind, { left: -400, right: 400, floor: 0 });
        boss.s.mode = kind === 'thornback' ? 'ready' : kind === 'duchess' ? 'hover' : kind === 'boiler' ? 'track' : 'walk';
        Object.assign(boss.s, { x: 0, y: kind === 'duchess' ? -55 : kind === 'boiler' ? -48 : 0 });
        if (boss.s.bodies) boss.s.bodies[0].x = 0;
        bosses.set(kind, boss);
    }
    ctx.scale(zoom * 0.95, zoom * 0.95);
    drawBoss(ctx, bosses.get(kind), { x: 0, y: Math.sin(time * 0.05) * (kind === 'duchess' || kind === 'boiler' ? 6 : 0) }, time);
}
