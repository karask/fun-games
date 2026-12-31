import { alpha, darken, ellipse, glow, lighten, poly, vertical } from './kit.mjs';

const TONES = ['#ffcf3a', '#5ff0c8', '#ff7ac8', '#ff9a4a'];

// A cut gem that turns slowly. One already found is only an outline.
export function drawGem(ctx, x, y, { big = false, found = false, n = 0 }, time) {
    const size = big ? 17 : 9, tone = big ? '#ff5fae' : TONES[n % TONES.length];
    y += Math.sin(time * 0.05 + n * 1.3) * 3;
    ctx.save(); ctx.translate(x, y);
    const shape = [[-1, -0.25], [-0.55, -0.85], [0.55, -0.85], [1, -0.25], [0, 1]].map(([a, b]) => [a * size, b * size]);
    if (found) {
        poly(ctx, shape); ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.3; ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore(); return;
    }
    glow(ctx, 0, 0, size * (big ? 3.6 : 2.9), tone, 0.6 + Math.sin(time * 0.08 + n) * 0.15);
    if (big) {
        ctx.rotate(Math.sin(time * 0.03) * 0.12);
        ctx.strokeStyle = 'rgba(255,240,180,0.55)'; ctx.lineWidth = 2;
        for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + time * 0.012; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 23, Math.sin(a) * 23); ctx.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); ctx.stroke(); }
    }
    const turn = Math.sin(time * 0.045 + n) * 0.28;
    poly(ctx, shape); ctx.fillStyle = vertical(ctx, -size, size, lighten(tone, 0.55), tone, darken(tone, 0.45)); ctx.fill();
    const s = size, mid = turn * s;
    poly(ctx, [[-0.55 * s, -0.85 * s], [0.55 * s, -0.85 * s], [mid + 0.42 * s, -0.25 * s], [mid - 0.42 * s, -0.25 * s]]); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
    poly(ctx, [[mid - 0.42 * s, -0.25 * s], [mid + 0.42 * s, -0.25 * s], [0, s]]); ctx.fillStyle = alpha(lighten(tone, 0.5), 0.75); ctx.fill();
    poly(ctx, shape); ctx.strokeStyle = lighten(tone, 0.75); ctx.lineWidth = big ? 2 : 1.4; ctx.lineJoin = 'round'; ctx.stroke();
    const spark = (time * 0.02 + n * 0.37) % 1.6;
    if (spark < 1) { const r = Math.sin(spark * Math.PI) * size * 0.55; ctx.fillStyle = '#ffffff'; poly(ctx, [[-0.5 * s, -0.6 * s - r], [-0.5 * s + r * 0.22, -0.6 * s], [-0.5 * s, -0.6 * s + r], [-0.5 * s - r * 0.22, -0.6 * s]]); ctx.fill(); ellipse(ctx, -0.5 * s, -0.6 * s, r, r * 0.2); ctx.fill(); }
    ctx.restore();
}
