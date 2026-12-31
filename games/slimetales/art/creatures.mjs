import { darken, ellipse, glow, lighten, poly, softPoly, vertical } from './kit.mjs';

// ── Shared parts ─────────────────────────────────────────────

export function ball(ctx, x, y, rx, ry, light, base, dark, rim, turn = 0) {
    ellipse(ctx, x, y, rx, ry, turn);
    const g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, 1, x, y, Math.max(rx, ry) * 1.2);
    g.addColorStop(0, light); g.addColorStop(0.45, base); g.addColorStop(1, dark);
    ctx.fillStyle = g; ctx.fill();
    if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = 1.4; ctx.stroke(); }
}

// `lid` 0 is wide open, 1 is shut; `angry` slants the lid.
export function eye(ctx, x, y, r, { face = 0, up = 0, lid = 0, angry = 0, side = 1, iris = '#3a1530', skin = '#333333', white = '#ffffff' } = {}) {
    ellipse(ctx, x, y, r + 1, r + 1.2); ctx.fillStyle = 'rgba(10,4,20,0.5)'; ctx.fill();
    ctx.save();
    ellipse(ctx, x, y, r, r * 1.08); ctx.fillStyle = white; ctx.fill(); ctx.clip();
    ellipse(ctx, x + face * r * 0.32, y + up * r * 0.3, r * 0.56, r * 0.62); ctx.fillStyle = iris; ctx.fill();
    ellipse(ctx, x + face * r * 0.32, y + up * r * 0.3, r * 0.32, r * 0.38); ctx.fillStyle = '#0d0412'; ctx.fill();
    ellipse(ctx, x + face * r * 0.32 - r * 0.2, y + up * r * 0.3 - r * 0.24, r * 0.17, r * 0.17); ctx.fillStyle = '#ffffff'; ctx.fill();
    if (lid || angry) {
        const edge = y - r * 1.2 + (lid + angry * 0.24) * r * 2.4;
        poly(ctx, [[x - r * 1.3, y - r * 1.6], [x + r * 1.3, y - r * 1.6], [x + r * 1.3, edge + (side > 0 ? -1 : 1) * angry * r * 0.7], [x - r * 1.3, edge + (side > 0 ? 1 : -1) * angry * r * 0.7]]);
        ctx.fillStyle = skin; ctx.fill();
    }
    ctx.restore();
}

export function dizzyEye(ctx, x, y, r, time) {
    ellipse(ctx, x, y, r, r); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#2a1238'; ctx.lineWidth = Math.max(1.2, r * 0.22);
    ctx.beginPath();
    for (let a = 0; a < 11; a += 0.4) { const d = r * 0.85 * a / 11; ctx.lineTo(x + Math.cos(a + time * 0.12) * d, y + Math.sin(a + time * 0.12) * d); }
    ctx.stroke();
}

function shadowUnder(ctx, w) { ellipse(ctx, 0, 0.5, w * 0.55, 3.2); ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fill(); }

// ── The six creatures; (0,0) is the middle of their feet ─────

const PAINT = {
    // A round leaf beetle, happy to be in the way.
    beetle(ctx, c, time, theme) {
        const walk = time * 0.22;
        shadowUnder(ctx, c.w);
        ctx.strokeStyle = '#1b2b22'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
            const step = Math.sin(walk + i * 2.1);
            ctx.beginPath(); ctx.moveTo(-9 + i * 8, -7); ctx.lineTo(-11 + i * 9 + step * 3, -1 - Math.max(0, Math.cos(walk + i * 2.1)) * 2.5); ctx.stroke();
        }
        const bob = Math.sin(walk * 2) * 0.7;
        ctx.strokeStyle = '#33502c'; ctx.lineWidth = 1.8;
        for (const s of [-1, 1]) {
            ctx.beginPath(); ctx.moveTo(14 + s * 2, -15 + bob); ctx.quadraticCurveTo(17 + s * 3, -25, 21 + s * 4, -25 + Math.sin(time * 0.1 + s) * 1.5); ctx.stroke();
            ellipse(ctx, 21 + s * 4, -25 + Math.sin(time * 0.1 + s) * 1.5, 1.9, 1.9); ctx.fillStyle = '#ffd75e'; ctx.fill();
        }
        ball(ctx, 13, -10 + bob, 9, 8.5, '#6d8a6a', '#334b3c', '#14231c', '#8fc08a');
        // Shell: two glossy wing cases with spots.
        ctx.beginPath(); ctx.moveTo(-18, -5 + bob); ctx.bezierCurveTo(-19, -30 + bob, 11, -32 + bob, 12, -5 + bob); ctx.quadraticCurveTo(-3, -1 + bob, -18, -5 + bob); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -27, -4, '#e8ff9a', '#7ccf3a', '#2c7a2a', '#154a22'); ctx.fill();
        ctx.strokeStyle = '#d6ff9a'; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(18,64,30,0.55)';
        for (const [x, y, r] of [[-10, -17, 3.6], [1, -21, 3], [4, -11, 3.4], [-6, -8, 2.6]]) { ellipse(ctx, x, y + bob, r, r * 0.9); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,255,255,0.6)'; ellipse(ctx, -9, -22 + bob, 5, 1.8, -0.5); ctx.fill();
        ctx.restore();
        eye(ctx, 11.5, -13 + bob, 4, { face: 0.8, side: -1, angry: 0.4, skin: '#334b3c' }); eye(ctx, 19, -12.5 + bob, 3.6, { face: 0.8, angry: 0.4, skin: '#334b3c' });
    },
    // A plated crab with a crystal growing on its back.
    crab(ctx, c, time) {
        const walk = time * 0.2;
        shadowUnder(ctx, c.w);
        ctx.strokeStyle = '#24407a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
            const lift = Math.max(0, Math.sin(walk + i * 2.4 + s)) * 3;
            ctx.beginPath(); ctx.moveTo(s * (9 + i * 4), -9); ctx.lineTo(s * (16 + i * 5), -11 - lift); ctx.lineTo(s * (18 + i * 5), -1 - lift); ctx.stroke();
        }
        for (const s of [-1, 1]) claw(ctx, s * 19, -15 + Math.sin(time * 0.08 + s) * 1.5, 0.62, s, 0.5 + Math.sin(time * 0.1) * 0.3, ['#c9f4ff', '#58a8e0', '#1f4a90']);
        for (const [x, w, h, lean, tone] of [[-9, 6, 11, -4, '#8fd8ff'], [8, 6, 12, 4, '#a9b6ff'], [0, 8, 17, 0, '#c4f2ff']]) shard(ctx, x, -20, w, h, lean, tone);
        ctx.beginPath(); ctx.moveTo(-20, -8); ctx.bezierCurveTo(-18, -27, 18, -27, 20, -8); ctx.quadraticCurveTo(0, 0, -20, -8); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -24, -3, '#e6fbff', '#79bdf0', '#2f64ad', '#17356c'); ctx.fill();
        ctx.strokeStyle = '#dff8ff'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.strokeStyle = 'rgba(20,50,110,0.5)'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.moveTo(-8, -21); ctx.lineTo(-11, -6); ctx.moveTo(8, -21); ctx.lineTo(11, -6); ctx.stroke();
        eye(ctx, -5, -10.5, 4, { side: -1, angry: 0.6, face: 0.4, skin: '#3f79c2', iris: '#123a6e' }); eye(ctx, 6, -10.5, 4, { angry: 0.6, face: 0.4, skin: '#3f79c2', iris: '#123a6e' });
    },
    // A plump moth, also a handy stepping stone.
    moth(ctx, c, time) {
        const flap = Math.sin(time * 0.55);
        glow(ctx, 0, -13, 34, '#ffcf8a', 0.4);
        for (const s of [-1, 1]) {
            ctx.save(); ctx.translate(s * 4, -16); ctx.scale(s, 1); ctx.rotate(-0.25 - flap * 0.55);
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(4, -20, 26, -20, 25, -5); ctx.bezierCurveTo(26, 6, 10, 8, 0, 2); ctx.closePath();
            ctx.fillStyle = vertical(ctx, -16, 7, '#fff0c9', '#f7a864', '#a44a5e'); ctx.fill();
            ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 1.3; ctx.stroke();
            ellipse(ctx, 16, -6, 4.4, 4); ctx.fillStyle = '#7d2d56'; ctx.fill(); ellipse(ctx, 16, -6, 2, 1.9); ctx.fillStyle = '#ffe28a'; ctx.fill();
            ctx.restore();
        }
        ball(ctx, 0, -9, 8, 9, '#ffe9cd', '#d99a78', '#7a3c50', '#fff0d8');
        ctx.strokeStyle = 'rgba(110,45,70,0.55)'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(-6, -7); ctx.quadraticCurveTo(0, -4.5, 6, -7); ctx.moveTo(-5, -3.5); ctx.quadraticCurveTo(0, -1.5, 5, -3.5); ctx.stroke();
        // Fluffy collar and feathered feelers.
        ctx.fillStyle = '#fff4df'; for (let i = -3; i <= 3; i++) { ellipse(ctx, i * 2.6, -13 + Math.abs(i) * 0.5, 2.6, 2.6); ctx.fill(); }
        ctx.strokeStyle = '#ffe3b5'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 3, -23); ctx.quadraticCurveTo(s * 5, -31, s * 11, -31 + flap); ctx.stroke(); }
        ball(ctx, 0, -19, 8, 7, '#fff0d8', '#e8b08a', '#93506a', '#fff4e2');
        eye(ctx, -3.6, -19.5, 3.7, { face: 0.3, side: -1 }); eye(ctx, 3.8, -19.5, 3.7, { face: 0.3 });
    },
    // Hangs by a thread and drops in time.
    spider(ctx, c, time, theme) {
        ctx.strokeStyle = 'rgba(230,240,255,0.55)'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, -28 - c.thread); ctx.stroke();
        ctx.strokeStyle = '#2a1d42'; ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
            const sway = Math.sin(time * 0.12 + i + s) * 2;
            ctx.beginPath(); ctx.moveTo(s * 6, -14 + i); ctx.lineTo(s * (15 + i % 2 * 3), -26 + i * 6.5 + sway); ctx.lineTo(s * (17 - i % 2 * 2), -16 + i * 6.5 + sway); ctx.stroke();
        }
        ball(ctx, 0, -18, 11.5, 11, '#b79be0', '#5d4391', '#241540', '#cdb4f5');
        ctx.fillStyle = theme.lights[0]; ctx.globalAlpha = 0.85;
        poly(ctx, [[0, -27], [4, -22.5], [0, -18], [-4, -22.5]]); ctx.fill(); ctx.globalAlpha = 1;
        ball(ctx, 0, -8, 9, 7.8, '#a78bd4', '#4d3680', '#1f1238', '#cdb4f5');
        eye(ctx, -4, -9, 4, { up: 0.7, side: -1 }); eye(ctx, 4, -9, 4, { up: 0.7 });
        eye(ctx, -8, -13, 1.8, { up: 0.6, side: -1 }); eye(ctx, 8, -13, 1.8, { up: 0.6 });
        ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { poly(ctx, [[s * 4, -3.4], [s * 1.4, -3.2], [s * 2.6, 1]]); ctx.fill(); }
    },
    // A lost flame. Only its outline is left while it is faint.
    wisp(ctx, c, time) {
        const g = c.glow, wave = (i, n) => Math.sin(time * 0.14 + i * n) * 2.2;
        const flame = () => {
            ctx.beginPath(); ctx.moveTo(0, -40 + wave(1, 1));
            ctx.bezierCurveTo(5, -31, 16, -28, 15, -14); ctx.bezierCurveTo(15, -4, 11, -1 + wave(2, 1), 8, 1 + wave(3, 1));
            ctx.quadraticCurveTo(5, -4, 1 + wave(1, 2), 2); ctx.quadraticCurveTo(-4, -4, -8, 1 + wave(2, 2));
            ctx.bezierCurveTo(-12, -2, -15, -5, -15, -14); ctx.bezierCurveTo(-16, -26, -5, -29, 0, -40 + wave(1, 1)); ctx.closePath();
        };
        if (g > 0.02) glow(ctx, 0, -16, 52, '#b06bff', g);
        ctx.globalAlpha = 0.12 + g * 0.88;
        flame(); ctx.fillStyle = vertical(ctx, -38, 2, '#ffd0ff', '#b465ff', '#5a2bd0', '#2a1378'); ctx.fill();
        ctx.save(); ctx.translate(0, -3); ctx.scale(0.62, 0.62); flame(); ctx.restore(); ctx.fillStyle = 'rgba(255,220,255,0.55)'; ctx.fill();
        ctx.globalAlpha = 0.35 + g * 0.65;
        if (g < 0.5) ctx.setLineDash([3, 5]);
        flame(); ctx.strokeStyle = '#f0c4ff'; ctx.lineWidth = 1.4; ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#1d0838';
        for (const s of [-1, 1]) { ellipse(ctx, s * 5 + c.face, -16, 3, g > 0.5 ? 4.4 : 1); ctx.fill(); }
        if (g > 0.5) {
            ctx.fillStyle = '#ffffff'; for (const s of [-1, 1]) { ellipse(ctx, s * 5 + c.face - 0.8, -17.6, 1.1, 1.3); ctx.fill(); }
            ctx.fillStyle = '#1d0838'; ellipse(ctx, c.face, -8, 2.6, 3.2); ctx.fill();
        }
        ctx.globalAlpha = 1;
    },
    // A toad-like valve that spits goo on the beat.
    spitter(ctx, c, time) {
        const w = c.windUp, puff = 1 + w * 0.16;
        shadowUnder(ctx, c.w);
        ctx.save(); ctx.scale(puff, 1 + w * 0.06);
        for (const s of [-1, 1]) ball(ctx, s * 12, -4, 7, 4.4, '#cfe87a', '#5f8a2a', '#27400f', '#d8f59a');
        ctx.beginPath(); ctx.moveTo(-17, -4); ctx.bezierCurveTo(-20, -26, -8, -30, 3, -28); ctx.bezierCurveTo(16, -27, 18, -14, 16, -4); ctx.quadraticCurveTo(0, 1, -17, -4); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -28, -2, '#ecff9c', '#9cc93a', '#4b7a22', '#1f3a12'); ctx.fill();
        ctx.strokeStyle = '#eaffb0'; ctx.lineWidth = 1.4; ctx.stroke();
        ellipse(ctx, 1, -7, 9, 5.5); ctx.fillStyle = 'rgba(240,255,190,0.4)'; ctx.fill();
        ctx.fillStyle = 'rgba(40,70,15,0.5)'; for (const [x, y, r] of [[-11, -17, 2.4], [-7, -23, 1.8], [-13, -11, 1.6]]) { ellipse(ctx, x, y, r, r); ctx.fill(); }
        // Snout: a brass valve.
        softPoly(ctx, [[10, -21], [21, -23], [21, -9], [10, -11]], 3); ctx.fillStyle = vertical(ctx, -23, -9, '#ffe79a', '#c98f2c', '#6d4512'); ctx.fill();
        ellipse(ctx, 21, -16, 3, 7); ctx.fillStyle = '#ffe79a'; ctx.fill(); ellipse(ctx, 21.4, -16, 1.9, 5); ctx.fillStyle = w ? '#c8ff4a' : '#26330c'; ctx.fill();
        ball(ctx, 1, -28, 6.4, 6, '#dcf58a', '#87b234', '#3b6018', '#eaffb0');
        eye(ctx, 1.5, -28.5, 4.4, { face: 0.7, lid: w > 0.3 ? 0.35 : 0.12, skin: '#6d9a2a', iris: '#5a3a08' });
        ctx.restore();
        if (w) glow(ctx, 23, -16, 26, '#b6ff3a', w);
    },
};

export function claw(ctx, x, y, size, side, open, [light, base, dark]) {
    ctx.save(); ctx.translate(x, y); ctx.scale(size * side, size);
    for (const jaw of [1, -1]) {
        ctx.save(); ctx.rotate(jaw * -open * 0.5);
        ctx.beginPath(); ctx.moveTo(-6, 0); ctx.bezierCurveTo(-6, -14 * jaw, 12, -19 * jaw, 21, -8 * jaw); ctx.quadraticCurveTo(12, -8 * jaw, 9, -1 * jaw); ctx.closePath();
        ctx.fillStyle = vertical(ctx, -16, 16, light, base, dark); ctx.fill();
        ctx.strokeStyle = lighten(light, 0.4); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
    }
    ball(ctx, -5, 0, 7, 7, light, base, dark, null);
    ctx.restore();
}

export function shard(ctx, x, y, w, h, lean, tone) {
    poly(ctx, [[x - w / 2, y + 5], [x - w * 0.4 + lean * 0.6, y - h * 0.65], [x + lean, y - h], [x + lean * 0.3, y + 5]]); ctx.fillStyle = lighten(tone, 0.45); ctx.fill();
    poly(ctx, [[x + lean * 0.3, y + 5], [x + lean, y - h], [x + w * 0.45 + lean * 0.6, y - h * 0.6], [x + w / 2, y + 5]]); ctx.fillStyle = darken(tone, 0.2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1; poly(ctx, [[x - w / 2, y + 5], [x - w * 0.4 + lean * 0.6, y - h * 0.65], [x + lean, y - h], [x + w * 0.45 + lean * 0.6, y - h * 0.6], [x + w / 2, y + 5]]); ctx.stroke();
}

export function drawGooBall(ctx, x, y, r, time, colors = ['#f2ff9a', '#8cf52c', '#2a8a1a']) {
    glow(ctx, x, y, r * 3, colors[1], 0.6);
    ball(ctx, x, y, r * (1 + Math.sin(time * 0.4) * 0.08), r * (1 - Math.sin(time * 0.4) * 0.08), ...colors, lighten(colors[0], 0.5));
    ellipse(ctx, x - r * 0.3, y - r * 0.35, r * 0.26, r * 0.18, -0.5); ctx.fillStyle = '#ffffff'; ctx.fill();
}

export function drawCreature(ctx, creature, camera, time, theme) {
    if (creature.shot) drawGooBall(ctx, creature.shot.x - camera.x, creature.shot.y - camera.y, creature.shot.r, time);
    if (creature.dead) return;
    ctx.save();
    ctx.translate(creature.x - camera.x, creature.y - camera.y);
    if (creature.face < 0 && !['spider', 'wisp'].includes(creature.kind)) ctx.scale(-1, 1);
    PAINT[creature.kind](ctx, creature, time, theme);
    ctx.restore();
}
