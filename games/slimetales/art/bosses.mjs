import { darken, ellipse, glow, poly, softPoly, vertical } from './kit.mjs';
import { ball, claw, dizzyEye, drawGooBall, eye, shard } from './creatures.mjs';
import { drawSlime } from './slime.mjs';
import { SlimeBody } from '../slime-body.mjs';

const SHADOW = { light: '#b78bff', base: '#4a2390', dark: '#1f0d4c', deep: '#0b0422', rim: '#d9b0ff', glow: '#8a3bff', iris: '#c0162f' };
const SHOTS = {
    thornback: null, duchess: ['#fff2c4', '#ffb25a', '#b0455a'], boiler: undefined,
    shellking: ['#f4feff', '#7fd4ff', '#2a68b8'], shadow: null,
};
const TAU = Math.PI * 2;

function stars(ctx, y, r, time) {
    for (let i = 0; i < 4; i++) {
        const a = time * 0.07 + i * TAU / 4, x = Math.cos(a) * r, dy = Math.sin(a) * r * 0.25;
        ctx.save(); ctx.translate(x, y + dy); ctx.rotate(time * 0.05 + i); ctx.beginPath();
        for (let k = 0; k < 10; k++) { const d = k % 2 ? 2.8 : 6.5; ctx.lineTo(Math.cos(k * TAU / 10) * d, Math.sin(k * TAU / 10) * d); }
        ctx.closePath(); ctx.fillStyle = '#ffe36b'; ctx.fill(); ctx.strokeStyle = '#8a5a12'; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
    }
}

function thorn(ctx, x, y, angle, long, wide) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
    poly(ctx, [[-wide, 3], [0, -long], [0, 3]]); ctx.fillStyle = vertical(ctx, -long, 3, '#fffbe8', '#cdbd92', '#6d5a3c'); ctx.fill();
    poly(ctx, [[0, 3], [0, -long], [wide, 3]]); ctx.fillStyle = vertical(ctx, -long, 3, '#c9b98c', '#85724a', '#3c2f1c'); ctx.fill();
    ctx.restore();
}

// Each painter draws around the middle of the boss's feet, facing right.
const PAINT = {
    thornback(ctx, s, time) {
        const dizzy = s.mode === 'dizzy' || s.mode === 'hurt', run = s.mode === 'charge';
        const paw = s.mode === 'ready' ? Math.sin(s.t * 0.7) * 5 : 0, step = run ? time * 0.6 : time * 0.08;
        const bob = run ? Math.abs(Math.sin(step)) * 4 : Math.sin(time * 0.07) * 1.5;
        for (let i = 0; i < 4; i++) {
            const x = -26 + i * 15, move = run ? Math.sin(step + i * 1.7) * 7 : i === 3 ? paw : 0;
            softPoly(ctx, [[x - 6, -16], [x + 6, -16], [x + 8 + move, 0], [x - 6 + move, 0]], 4);
            ctx.fillStyle = vertical(ctx, -16, 0, '#4c6a45', '#1c2f22'); ctx.fill();
        }
        // Head with a great horn.
        ctx.save(); ctx.translate(30, -18 - bob + (dizzy ? 5 : 0)); ctx.rotate(run ? 0.18 : dizzy ? 0.25 : 0);
        thorn(ctx, 13, -9, 0.95, 27, 6);
        ball(ctx, 0, 0, 19, 17, '#a8c78a', '#4f7547', '#1d3323', '#b9e09a');
        if (dizzy) { dizzyEye(ctx, -1, -5, 6, time); dizzyEye(ctx, 11, -4, 5.4, -time); }
        else { eye(ctx, -1, -5, 6.4, { face: 0.8, angry: 1, side: -1, skin: '#4f7547', iris: '#b3261e' }); eye(ctx, 11, -4, 5.6, { face: 0.8, angry: 1, skin: '#4f7547', iris: '#b3261e' }); }
        ctx.strokeStyle = '#14241a'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath();
        if (dizzy) { ctx.arc(6, 8, 4, 0, TAU); } else { ctx.moveTo(-3, 9); ctx.lineTo(14, 7); }
        ctx.stroke();
        if (!dizzy) for (const x of [2, 9]) { poly(ctx, [[x - 2, 8], [x + 2.4, 7.6], [x, 13]]); ctx.fillStyle = '#ffffff'; ctx.fill(); }
        ctx.restore();
        // Thorns fold away while it is dizzy, which is the sign to jump.
        const out = s.mode === 'dizzy' ? Math.max(0.12, 1 - s.t / 10) : s.mode === 'hurt' ? 0.12 : 1;
        for (let i = 0; i < 7; i++) {
            const a = -1.25 + i * 0.4;
            thorn(ctx, -8 + Math.sin(a) * 33, -14 - Math.cos(a) * 31 - bob, a, 19 * out, 6.5);
        }
        ctx.beginPath(); ctx.moveTo(-46, -12 - bob); ctx.bezierCurveTo(-48, -62 - bob, 28, -66 - bob, 29, -12 - bob); ctx.quadraticCurveTo(-8, -3 - bob, -46, -12 - bob); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -52, -8, '#d7ef8a', '#6fa83a', '#2e6a30', '#123420'); ctx.fill();
        ctx.strokeStyle = '#d8ff9a'; ctx.lineWidth = 3; ctx.stroke();
        ctx.save(); ctx.clip();
        ctx.strokeStyle = 'rgba(12,44,24,0.6)'; ctx.lineWidth = 2.5; ctx.beginPath();
        for (const x of [-30, -8, 14]) { ctx.moveTo(x, -60 - bob); ctx.quadraticCurveTo(x * 1.25, -30 - bob, x, -4 - bob); } ctx.moveTo(-50, -28 - bob); ctx.quadraticCurveTo(-8, -20 - bob, 34, -28 - bob); ctx.stroke();
        ctx.fillStyle = 'rgba(190,240,110,0.55)'; for (const [x, y, w] of [[-32, -20, 8], [6, -14, 10], [-14, -48, 9]]) { ellipse(ctx, x, y - bob, w, 3.4); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ellipse(ctx, -20, -44 - bob, 13, 4, -0.35); ctx.fill();
        ctx.restore();
        if (dizzy) stars(ctx, -70, 30, time);
    },
    duchess(ctx, s, time) {
        const flap = s.mode === 'swoop' ? 0.75 : Math.sin(time * (s.mode === 'aim' ? 0.7 : 0.3)), hurt = s.mode === 'hurt';
        glow(ctx, 0, -24, 105, '#ff9d6b', 0.55);
        for (const side of [-1, 1]) for (const lower of [1, 0]) {
            ctx.save(); ctx.translate(side * 8, lower ? -17 : -30); ctx.scale(side, 1); ctx.rotate((lower ? 0.5 : -0.2) - flap * 0.45);
            const k = lower ? 0.72 : 1;
            ctx.scale(k, k);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(8, -46, 58, -52, 66, -26); ctx.quadraticCurveTo(58, -18, 62, -6); ctx.quadraticCurveTo(50, -4, 46, 9); ctx.bezierCurveTo(30, 16, 10, 12, 0, 5); ctx.closePath();
            const g = ctx.createRadialGradient(6, -4, 4, 20, -10, 62);
            g.addColorStop(0, '#fff3c9'); g.addColorStop(0.45, lower ? '#ff8f6b' : '#ffb25f'); g.addColorStop(1, lower ? '#8a2d5e' : '#b8415c');
            ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#ffeccb'; ctx.lineWidth = 2; ctx.stroke();
            ctx.strokeStyle = 'rgba(120,35,75,0.45)'; ctx.lineWidth = 1.6; ctx.beginPath(); for (const [x, y] of [[58, -30], [56, -10], [42, 6]]) { ctx.moveTo(4, -2); ctx.quadraticCurveTo(x * 0.5, y * 0.9, x, y); } ctx.stroke();
            ellipse(ctx, 43, -22, 10, 9.4); ctx.fillStyle = '#5a1a4a'; ctx.fill(); ellipse(ctx, 43, -22, 6, 5.6); ctx.fillStyle = '#ffdc6b'; ctx.fill(); ellipse(ctx, 43, -22, 2.6, 3); ctx.fillStyle = '#2a0c2a'; ctx.fill();
            ctx.restore();
        }
        ball(ctx, 0, -14, 14, 18, '#ffe9cd', '#d08a78', '#6a2c50', '#fff0d8');
        ctx.strokeStyle = 'rgba(100,35,70,0.55)'; ctx.lineWidth = 2.4;
        for (const y of [-11, -5, 0]) { ctx.beginPath(); ctx.moveTo(-11, y); ctx.quadraticCurveTo(0, y + 5, 11, y); ctx.stroke(); }
        ctx.fillStyle = '#fff6e4'; for (let i = -5; i <= 5; i++) { ellipse(ctx, i * 3.2, -24 + Math.abs(i) * 0.6, 4.6, 5); ctx.fill(); }
        ctx.strokeStyle = '#ffe3b5'; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
            ctx.beginPath(); ctx.moveTo(side * 6, -45); ctx.quadraticCurveTo(side * 11, -62, side * 24, -62 + flap * 2); ctx.stroke();
            for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(side * (6 + i * 4), -50 - i * 3); ctx.lineTo(side * (7 + i * 5), -58 - i * 2.4); ctx.stroke(); }
        }
        ball(ctx, 0, -37, 15, 13, '#fff0d8', '#eab08a', '#8d4766', '#fff4e2');
        // A small crown.
        poly(ctx, [[-9, -47], [-10, -58], [-4.5, -52], [0, -61], [4.5, -52], [10, -58], [9, -47]]); ctx.fillStyle = vertical(ctx, -61, -47, '#fff5b0', '#ffc23a', '#b46a12'); ctx.fill(); ctx.strokeStyle = '#fff8d8'; ctx.lineWidth = 1.1; ctx.stroke();
        if (hurt) { dizzyEye(ctx, -6.4, -37, 6, time); dizzyEye(ctx, 6.4, -37, 6, -time); }
        else for (const side of [-1, 1]) {
            eye(ctx, side * 6.6, -37, 6.2, { face: s.dir * 0.6, up: 0.6, side, angry: s.mode === 'hover' ? 0.35 : 1, skin: '#c97a86', iris: '#7a1650' });
            ctx.strokeStyle = '#4a1238'; ctx.lineWidth = 1.7; ctx.beginPath(); ctx.moveTo(side * 11, -42); ctx.lineTo(side * 16, -46); ctx.moveTo(side * 12, -39.5); ctx.lineTo(side * 17.5, -41.5); ctx.stroke();
        }
        ellipse(ctx, 0, -28.5, 2.6, s.mode === 'hover' ? 1.3 : 2.6); ctx.fillStyle = '#8a1a4c'; ctx.fill();
    },
    boiler(ctx, s, time) {
        const stuck = s.mode === 'stuck', hurt = s.mode === 'hurt', shake = s.mode === 'warn' ? Math.sin(time * 1.9) * 3 : 0;
        const fire = s.mode === 'track' || s.mode === 'rise' || s.mode === 'wake';
        ctx.translate(shake, 0);
        if (fire) for (const x of [-22, 22]) {
            const long = 16 + Math.sin(time * 0.9 + x) * 5;
            glow(ctx, x, 6, 34, '#ffb03a', 0.8);
            poly(ctx, [[x - 8, -2], [x + 8, -2], [x, long]]); ctx.fillStyle = vertical(ctx, -2, long, '#fff6b0', '#ff9a2e', '#d63a1a'); ctx.fill();
        }
        for (const x of [-22, 22]) { softPoly(ctx, [[x - 12, -10], [x + 12, -10], [x + 9, 0], [x - 9, 0]], 3); ctx.fillStyle = vertical(ctx, -10, 0, '#8a7a58', '#2f281a'); ctx.fill(); }
        softPoly(ctx, [[-44, -52], [44, -52], [42, -14], [30, -5], [-30, -5], [-42, -14]], 12);
        const g = ctx.createLinearGradient(-44, 0, 44, 0); g.addColorStop(0, '#5a3a18'); g.addColorStop(0.25, '#e7a84a'); g.addColorStop(0.4, '#ffe2a0'); g.addColorStop(0.65, '#c47e2c'); g.addColorStop(1, '#4a2a10');
        ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#ffe9b8'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = 'rgba(60,34,10,0.6)'; ctx.fillRect(-43, -47, 86, 3); ctx.fillRect(-41, -15, 82, 3);
        for (let x = -36; x <= 36; x += 12) for (const y of [-50, -11]) { ellipse(ctx, x, y, 2, 2); ctx.fillStyle = '#ffe9b0'; ctx.fill(); }
        // Goo window for a mouth.
        softPoly(ctx, [[-22, -26], [22, -26], [18, -14], [-18, -14]], 5); ctx.fillStyle = '#1c2a08'; ctx.fill();
        ctx.save(); ctx.clip(); ctx.beginPath(); ctx.moveTo(-26, -10); for (let x = -26; x <= 26; x += 4) ctx.lineTo(x, -20 + Math.sin(time * 0.14 + x * 0.25) * 2); ctx.lineTo(26, -10); ctx.fillStyle = '#8cf52c'; ctx.fill();
        ctx.fillStyle = '#ffe9b0'; for (let x = -18; x <= 14; x += 9) { poly(ctx, [[x, -27], [x + 8, -27], [x + 4, -20]]); ctx.fill(); } ctx.restore();
        for (const side of [-1, 1]) {
            ellipse(ctx, side * 17, -35, 10, 10); ctx.fillStyle = '#4a2f12'; ctx.fill();
            if (stuck || hurt) dizzyEye(ctx, side * 17, -35, 7.6, time * side); else eye(ctx, side * 17, -35, 7.8, { up: 0.9, side, angry: 1, skin: '#8a5a22', iris: '#d6301a' });
        }
        // The lid: shut tight, or rattling open over glowing goo.
        const lift = stuck ? 9 + Math.sin(time * 0.35) * 3 : 0;
        if (stuck) { glow(ctx, 0, -58, 62, '#b6ff3a', 0.9); ellipse(ctx, 0, -53, 26, 5); ctx.fillStyle = '#c8ff5a'; ctx.fill(); }
        ctx.save(); ctx.translate(0, -52 - lift); ctx.rotate(stuck ? Math.sin(time * 0.3) * 0.08 : 0);
        ctx.beginPath(); ctx.moveTo(-32, 0); ctx.quadraticCurveTo(-26, -13, 0, -13); ctx.quadraticCurveTo(26, -13, 32, 0); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -13, 0, '#ffd9d0', '#e2503a', '#7a1c1c'); ctx.fill(); ctx.strokeStyle = '#ffe3d8'; ctx.lineWidth = 1.5; ctx.stroke();
        ball(ctx, 0, -15, 6, 4.5, '#ffe79a', '#c98f2c', '#6d4512'); ctx.restore();
        if (stuck) { const y = -92 + Math.sin(time * 0.15) * 5; poly(ctx, [[-11, y], [11, y], [0, y + 13]]); ctx.fillStyle = '#ffe36b'; ctx.fill(); ctx.strokeStyle = '#7a4a10'; ctx.lineWidth = 1.6; ctx.stroke(); }
    },
    shellking(ctx, s, time) {
        if (s.mode === 'roll') {
            ctx.translate(0, -34); ctx.rotate(s.x * 0.028);
            for (let i = 0; i < 9; i++) { ctx.save(); ctx.rotate(i * TAU / 9); shard(ctx, 0, -27, 13, 17, 2, i % 2 ? '#8fd8ff' : '#b3b0ff'); ctx.restore(); }
            ball(ctx, 0, 0, 33, 33, '#effcff', '#66b0ea', '#1c3f80', '#e2f9ff');
            ctx.strokeStyle = 'rgba(20,50,110,0.55)'; ctx.lineWidth = 3; ctx.beginPath(); for (let a = 0; a < 12; a += 0.3) ctx.lineTo(Math.cos(a) * a * 2.4, Math.sin(a) * a * 2.4); ctx.stroke();
            return;
        }
        const guard = s.mode === 'guard', hurt = s.mode === 'hurt', walk = time * 0.16;
        ctx.strokeStyle = '#2a5098'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
            const lift = hurt || guard ? 0 : Math.max(0, Math.sin(walk + i * 2.1 + side)) * 6;
            ctx.beginPath(); ctx.moveTo(side * (16 + i * 7), -16); ctx.lineTo(side * (30 + i * 8), -22 - lift); ctx.lineTo(side * (33 + i * 9), -2 - lift); ctx.stroke();
        }
        for (const [x, w, h, lean, tone] of [[-26, 14, 24, -10, '#8fb8ff'], [26, 14, 24, 10, '#8fd8ff'], [-13, 16, 34, -5, '#a9e8ff'], [14, 16, 32, 6, '#c0b0ff'], [0, 18, 42, 0, '#d4f6ff']]) shard(ctx, x, -42, w, hurt ? h * 0.5 : h, lean, tone);
        ctx.beginPath(); ctx.moveTo(-43, -14); ctx.bezierCurveTo(-40, -58, 40, -58, 43, -14); ctx.quadraticCurveTo(0, 2, -43, -14); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -48, -4, '#f0fdff', '#7cc4f4', '#2e66b4', '#132e66'); ctx.fill(); ctx.strokeStyle = '#e6faff'; ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(20,50,110,0.45)'; ctx.lineWidth = 2.4; ctx.beginPath(); for (const x of [-22, 22]) { ctx.moveTo(x * 0.7, -52); ctx.quadraticCurveTo(x * 1.2, -34, x * 1.3, -4); } ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)'; ellipse(ctx, -18, -40, 12, 3.6, -0.4); ctx.fill(); ctx.restore();
        for (const side of [-1, 1]) {
            if (hurt) dizzyEye(ctx, side * 13, -22, 8, time * side); else eye(ctx, side * 13, -22, 8.4, { face: s.dir * 0.7, up: guard ? -0.7 : 0, side, angry: 1, skin: '#4a8cd0', iris: '#1a4fae' });
        }
        ctx.strokeStyle = '#10264f'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-9, -8); ctx.quadraticCurveTo(0, hurt ? -13 : -11, 9, -8); ctx.stroke();
        // Claws: low while walking, crossed overhead on guard.
        for (const side of [-1, 1]) {
            const x = side * (guard ? 25 : 48), y = guard ? -74 + Math.sin(time * 0.4 + side) * 3 : -24 + Math.sin(walk + side) * 3;
            ctx.strokeStyle = '#3a72c0'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(side * 34, -22); ctx.quadraticCurveTo(side * 56, guard ? -46 : -34, x, y); ctx.stroke();
            claw(ctx, x, y, 1.35, side * (guard ? -1 : 1), guard ? 0.9 : 0.35 + Math.sin(time * 0.12) * 0.25, ['#e8fbff', '#69b4ee', '#234f9c']);
        }
        if (guard) glow(ctx, 0, -76, 60, '#8fe6ff', 0.7);
    },
};

// The Shadow Slime is drawn with the player's own soft body.
const shades = new Map();
function drawShade(ctx, b, i, camera, time) {
    const key = `${i}${b.size}`;
    if (!shades.has(key)) shades.set(key, new SlimeBody(b.w, b.h));
    const body = shades.get(key), tired = b.mode === 'tired', ground = b.vy === 0;
    const crouch = b.mode === 'rest' && b.t > 0 ? Math.min(1, b.t / 30) * 0.16 : tired ? 0.28 : 0;
    if (b.beat !== time) {
        if (ground && body.air) body.impact(13);
        body.air = !ground; b.beat = time;
        body.step({ width: b.w * (1 + crouch * 0.5), height: b.h * (1 - crouch), vx: b.vx, vy: b.vy, grounded: ground, time });
    }
    const x = b.x - camera.x, y = b.y - camera.y;
    if (!tired) {
        // Dark flames: keep away.
        glow(ctx, x, y - b.h * 0.5, b.w * 1.1, '#7a2bff', 0.7);
        for (let k = 0; k < 7; k++) {
            const a = (k - 3) / 3.4, sway = Math.sin(time * 0.16 + k * 1.7) * 4, tall = b.h * (0.42 + 0.12 * Math.sin(time * 0.21 + k * 2.3));
            const fx = x + a * b.w * 0.46, fy = y - b.h * (0.95 - a * a * 0.45);
            ctx.beginPath(); ctx.moveTo(fx - b.w * 0.1, fy + 12); ctx.quadraticCurveTo(fx - b.w * 0.09, fy - tall * 0.3, fx + sway, fy - tall); ctx.quadraticCurveTo(fx + b.w * 0.11, fy - tall * 0.2, fx + b.w * 0.1, fy + 12); ctx.closePath();
            ctx.fillStyle = vertical(ctx, fy - tall, fy + 12, 'rgba(230,130,255,0.85)', 'rgba(110,40,210,0.85)', 'rgba(30,8,80,0.7)'); ctx.fill();
        }
    }
    ctx.save(); ctx.translate(x, y);
    // The face is painted for a small slime, so big ones are drawn enlarged.
    const zoom = b.w / 46, small = Object.create(body);
    small.points = body.points.map(p => ({ x: p.x / zoom, y: p.y / zoom })); small.faceX = body.faceX / zoom;
    ctx.scale(zoom, zoom);
    drawSlime(ctx, small, SHADOW, { time, facing: b.dir, vy: b.vy, grounded: ground, blink: false, gripping: 0, mood: tired ? 'squeezed' : 'effort' });
    ctx.restore();
    if (tired) { ctx.save(); ctx.translate(x, y); stars(ctx, -b.h * 0.95, b.w * 0.42, time); ctx.restore(); }
}

export function drawBoss(ctx, boss, camera, time) {
    const { s, kind, floor } = boss;
    for (const wave of s.waves) {
        const x = wave.x - camera.x, y = floor - camera.y, fade = Math.min(1, wave.life / 15), way = Math.sign(wave.v), tint = kind === 'shadow' ? '#b06bff' : '#ffd95e';
        ctx.globalAlpha = fade; glow(ctx, x, y - 8, 34, tint, 0.8);
        ctx.beginPath(); ctx.moveTo(x - way * 24, y); ctx.quadraticCurveTo(x - way * 4, y - 6, x + way * 2, y - 25); ctx.quadraticCurveTo(x + way * 15, y - 16, x + way * 11, y); ctx.closePath();
        ctx.fillStyle = vertical(ctx, y - 25, y, '#ffffff', tint, darken(tint, 0.5)); ctx.fill(); ctx.globalAlpha = 1;
    }
    for (const shot of s.shots) {
        const x = shot.x - camera.x, y = shot.y - camera.y;
        if (kind === 'thornback') {
            // Rocks: a shadow on the floor shows where they will land.
            ellipse(ctx, x, floor - camera.y, 16, 4); ctx.fillStyle = 'rgba(255,90,60,0.55)'; ctx.fill();
            if (shot.wait > 0) continue;
            ctx.save(); ctx.translate(x, y); ctx.rotate(shot.y * 0.02);
            softPoly(ctx, [[-12, -4], [-5, -12], [7, -11], [13, -1], [8, 11], [-6, 12]], 4); ctx.fillStyle = vertical(ctx, -12, 12, '#a7aecb', '#555d82', '#23283f'); ctx.fill(); ctx.strokeStyle = '#cfe6d0'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore();
        } else drawGooBall(ctx, x, y, shot.r, time, SHOTS[kind]);
    }
    if (boss.beaten && s.over > 34) return;
    ctx.save();
    if (boss.beaten) ctx.globalAlpha = 1 - s.over / 34;
    else if (s.mode === 'hurt' && s.t % 10 < 4) ctx.globalAlpha = 0.55;
    if (kind === 'shadow') { s.bodies.forEach((b, i) => drawShade(ctx, b, i, camera, time)); ctx.restore(); return; }
    if (s.mode !== 'roll' && kind !== 'boiler' && kind !== 'duchess') { ellipse(ctx, s.x - camera.x, floor - camera.y, 46, 5); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); }
    if (kind === 'boiler' && s.y < floor - 5) {
        // Where it will land.
        const near = s.mode === 'warn' || s.mode === 'drop'; ellipse(ctx, s.x - camera.x, floor - camera.y, near ? 46 : 34, near ? 6 : 4); ctx.fillStyle = near ? 'rgba(255,80,50,0.6)' : 'rgba(0,0,0,0.35)'; ctx.fill();
    }
    ctx.translate(s.x - camera.x, s.y - camera.y);
    if (kind === 'thornback') ctx.scale(s.dir || 1, 1);
    if (kind === 'duchess') ctx.rotate(s.mode === 'swoop' ? Math.sin(s.t * 0.06) * 0.15 * Math.sign(s.toX - s.fromX) : 0);
    PAINT[kind](ctx, s, time);
    ctx.restore();
}

// The boss's hearts, along the top of the screen.
export function drawHearts(ctx, x, y, boss) {
    const { hp } = boss.info, gap = 24;
    for (let i = 0; i < hp; i++) {
        const full = i < boss.s.hp, cx = x + (i - (hp - 1) / 2) * gap;
        ctx.beginPath(); ctx.moveTo(cx, y + 8); ctx.bezierCurveTo(cx - 14, y - 2, cx - 7, y - 11, cx, y - 4); ctx.bezierCurveTo(cx + 7, y - 11, cx + 14, y - 2, cx, y + 8); ctx.closePath();
        ctx.fillStyle = full ? vertical(ctx, y - 8, y + 8, '#ff9ab0', '#ee2b5a', '#8d0c3a') : 'rgba(40,24,54,0.8)'; ctx.fill();
        ctx.strokeStyle = full ? '#ffd0dc' : '#7a6a8c'; ctx.lineWidth = 1.3; ctx.stroke();
    }
}
