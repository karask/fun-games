import { alpha, darken, ellipse, glow, lighten } from './kit.mjs';

export const SLIME_COLORS = [
    { light: '#ff9cf4', base: '#ee2bd6', dark: '#8d0c92', deep: '#4e0560', rim: '#ffc4f8', glow: '#ff4be0', iris: '#5a1668' },
    { light: '#9beaff', base: '#1fa9f2', dark: '#0c55a8', deep: '#062c63', rim: '#d2f6ff', glow: '#3cc4ff', iris: '#123a78' },
];

const PINK = SLIME_COLORS[0], BLUE = SLIME_COLORS[1];
export function shades(base) {
    if (base === PINK.base) return PINK;
    if (base === BLUE.base) return BLUE;
    return { light: lighten(base, 0.48), base, dark: darken(base, 0.45), deep: darken(base, 0.76), rim: lighten(base, 0.72), glow: lighten(base, 0.1), iris: darken(base, 0.62) };
}

// Thirty steps round the colour wheel; each is worked out only once.
const wheel = [];
export function rainbow(time) {
    const step = Math.floor(time / 7) % 30;
    return wheel[step] ||= shades('#' + [0, 8, 4].map(n => {
        const k = (n + step * 0.4) % 12;
        return Math.round(255 * (0.56 - 0.42 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
    }).join(''));
}

// `look` holds what the slime is doing; the body supplies its soft outline.
export function drawSlime(ctx, body, colors, look) {
    const points = body.points;
    const left = Math.min(...points.map(p => p.x)), right = Math.max(...points.map(p => p.x));
    const top = Math.min(...points.map(p => p.y)), bottom = Math.max(...points.map(p => p.y));
    const cx = (left + right) / 2, cy = (top + bottom) / 2, rx = Math.max(1, (right - left) / 2), ry = Math.max(1, (bottom - top) / 2);

    glow(ctx, cx, cy, Math.max(rx, ry) * 2.5, colors.glow, 0.5);
    if (look.grounded) {
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ellipse(ctx, cx, 1, rx * 1.12, 3.4); ctx.fill();
        // A wet skirt where it meets the ground.
        const l = look.wallLeft ? 0 : 5, r = look.wallRight ? 0 : 5;
        ctx.beginPath();
        ctx.moveTo(left - l, 0.5);
        ctx.quadraticCurveTo(left + 1, -1.5, left + 2, -ry * 0.55);
        ctx.lineTo(right - 2, -ry * 0.55);
        ctx.quadraticCurveTo(right - 1, -1.5, right + r, 0.5);
        ctx.closePath();
        ctx.fillStyle = colors.dark; ctx.fill();
        ctx.strokeStyle = colors.rim; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(left - l, 0); ctx.quadraticCurveTo(left + 1, -1.5, left + 2, -ry * 0.5); ctx.moveTo(right + r, 0); ctx.quadraticCurveTo(right - 1, -1.5, right - 2, -ry * 0.5); ctx.stroke();
    }

    body.trace(ctx);
    const g = ctx.createRadialGradient(cx - rx * 0.25, cy - ry * 0.45, 1, cx, cy + ry * 0.1, Math.max(rx, ry) * 1.25);
    g.addColorStop(0, colors.light); g.addColorStop(0.38, colors.base); g.addColorStop(0.82, colors.dark); g.addColorStop(1, colors.deep);
    ctx.fillStyle = g; ctx.fill();

    ctx.save();
    ctx.clip();
    // Light pooling low in the jelly, and bubbles drifting up through it.
    const pool = ctx.createRadialGradient(cx + rx * 0.2, bottom - ry * 0.3, 1, cx + rx * 0.2, bottom - ry * 0.3, rx * 0.95);
    pool.addColorStop(0, alpha(colors.light, 0.5)); pool.addColorStop(1, alpha(colors.light, 0));
    ctx.fillStyle = pool; ctx.fillRect(left, top, rx * 2, ry * 2);
    for (let i = 0; i < 4; i++) {
        const t = (look.time * 0.0042 * (1 + i * 0.23) + i * 0.29) % 1;
        const bx = cx + Math.sin(i * 2.4 + look.time * 0.02) * rx * 0.62, by = bottom - t * ry * 1.9, size = 1 + i % 3 * 0.55;
        ctx.globalAlpha = Math.sin(t * Math.PI) * 0.65;
        ctx.strokeStyle = colors.rim; ctx.lineWidth = 0.8; ellipse(ctx, bx, by, size, size); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    body.trace(ctx);
    ctx.strokeStyle = alpha(colors.deep, 0.45); ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = colors.rim; ctx.lineWidth = 2.6; ctx.stroke();
    // Wet highlights.
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ellipse(ctx, cx - rx * 0.4, top + ry * 0.33, rx * 0.25, ry * 0.12, -0.5); ctx.fill();
    ellipse(ctx, cx - rx * 0.7, top + ry * 0.68, rx * 0.075, ry * 0.085, 0); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    ellipse(ctx, cx + rx * 0.42, top + ry * 0.3, rx * 0.17, ry * 0.07, 0.5); ctx.fill();
    ellipse(ctx, cx + rx * 0.62, bottom - ry * 0.36, rx * 0.07, ry * 0.12, 0.3); ctx.fill();
    drawFace(ctx, cx + body.faceX - look.gripping * rx * 0.3, top + ry * 0.95, rx, ry, colors, look);
    ctx.restore();
}

function drawFace(ctx, x, y, rx, ry, colors, look) {
    const { mood } = look;
    const eyeW = Math.min(7.4, rx * 0.4), wide = mood === 'scared' ? 1.14 : 1;
    const eyeH = Math.min(8.2, ry * 0.5) * wide * (look.blink ? 0.09 : mood === 'squeezed' ? 0.72 : 1);
    for (const side of [-1, 1]) {
        const ex = x + side * rx * 0.43 + look.facing * rx * 0.07;
        if (look.blink || mood === 'happy') {
            ctx.strokeStyle = colors.deep; ctx.lineWidth = 2; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(ex, y + (look.blink ? -2 : 2.5), eyeW * 0.72, look.blink ? 0.35 : Math.PI + 0.35, look.blink ? Math.PI - 0.35 : -0.35); ctx.stroke();
            continue;
        }
        ellipse(ctx, ex, y + 0.9, eyeW + 1, eyeH + 0.9); ctx.fillStyle = alpha(colors.deep, 0.55); ctx.fill();
        ellipse(ctx, ex, y, eyeW, eyeH);
        const white = ctx.createRadialGradient(ex - 1, y - 2, 1, ex, y, eyeW * 1.2);
        white.addColorStop(0, '#ffffff'); white.addColorStop(1, '#d9d3ee');
        ctx.fillStyle = white; ctx.fill();
        const small = mood === 'scared' ? 0.36 : 0.56;
        const px = ex + (look.gripping || look.facing) * eyeW * 0.26, py = y + Math.max(-eyeH * 0.32, Math.min(eyeH * 0.32, look.vy * 0.32));
        ellipse(ctx, px, py, eyeW * small, Math.min(eyeH * 0.92, eyeW * small * 1.12)); ctx.fillStyle = colors.iris; ctx.fill();
        ellipse(ctx, px, py, eyeW * small * 0.6, eyeW * small * 0.68); ctx.fillStyle = '#12051c'; ctx.fill();
        ctx.fillStyle = '#ffffff';
        ellipse(ctx, px - eyeW * 0.17, py - eyeH * 0.2, eyeW * 0.2, eyeW * 0.2); ctx.fill();
        ellipse(ctx, px + eyeW * 0.2, py + eyeH * 0.18, eyeW * 0.09, eyeW * 0.09); ctx.fill();
        if (mood === 'effort') {
            ctx.strokeStyle = colors.deep; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(ex - side * eyeW * 0.8, y - eyeH * 0.75); ctx.lineTo(ex + side * eyeW * 0.8, y - eyeH * 1.15); ctx.stroke();
        }
    }
    const mx = x + look.facing * rx * 0.07, my = y + Math.min(8.2, ry * 0.5) * 0.98;
    ctx.strokeStyle = colors.deep; ctx.fillStyle = colors.deep; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'scared' || mood === 'happy') {
        if (mood === 'happy') ctx.arc(mx, my - 1, 4, 0, Math.PI); else ctx.ellipse(mx, my + 1, 2.3, 3, 0, 0, Math.PI * 2);
        ctx.fill();
    } else if (mood === 'effort' || mood === 'squeezed') {
        ctx.moveTo(mx - 3.4, my); ctx.quadraticCurveTo(mx - 1.7, my - 1.8, mx, my); ctx.quadraticCurveTo(mx + 1.7, my + 1.8, mx + 3.4, my); ctx.stroke();
    } else { ctx.arc(mx, my - 2.4, 3.6, 0.35, Math.PI - 0.35); ctx.stroke(); }
}
