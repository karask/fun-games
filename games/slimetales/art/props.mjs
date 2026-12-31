import { alpha, darken, ellipse, glow, lighten, noise, poly, softPoly, vertical } from './kit.mjs';

const T = 32;

// Steel thorns in stone collars, as on the title picture.
export function drawThorn(ctx, x, y, hanging, theme, n) {
    ctx.save();
    ctx.translate(x + 16, hanging ? y : y + T);
    if (hanging) ctx.scale(1, -1);
    const spike = (dx, w, tall, lean) => {
        const tip = [dx + lean, -tall];
        poly(ctx, [[dx - w, 0], tip, [dx + w * 0.1, 0]]);
        ctx.fillStyle = vertical(ctx, -tall, 0, '#f4f7ff', '#a9b0c9', '#5d6480'); ctx.fill();
        poly(ctx, [[dx + w * 0.1, 0], tip, [dx + w, 0]]);
        ctx.fillStyle = vertical(ctx, -tall, 0, '#8a90ab', '#4a4f69', '#272a40'); ctx.fill();
        ctx.strokeStyle = alpha(theme.rim, 0.75); ctx.lineWidth = 1.1; ctx.lineJoin = 'round';
        poly(ctx, [[dx - w, 0], tip, [dx + w, 0]]); ctx.stroke();
    };
    spike(-10, 4, 15 + n * 4, -2.5);
    spike(10.5, 4, 14 + (1 - n) * 5, 2.5);
    spike(0, 7, 30, (n - 0.5) * 3);
    softPoly(ctx, [[-15, 2], [-14, -5], [14, -5], [15, 2]], 3);
    ctx.fillStyle = hanging ? '#2b2e42' : vertical(ctx, -5, 2, '#6f7590', '#2b2e42'); ctx.fill();
    ctx.fillStyle = alpha('#ffffff', 0.35);
    for (const dx of [-10, 0, 10]) { ellipse(ctx, dx, -2, 1.2, 1.2); ctx.fill(); }
    ctx.restore();
}

// ── Goo ──────────────────────────────────────────────────────

const GOO = { top: '#d4ff4a', bright: '#8cf52c', body: '#3fc21f', deep: '#0c5a1e', dark: '#053016' };

// A pool drawn as one stretch, so its surface runs unbroken.
export function drawPool(ctx, x, y, width, depth, worldX, time) {
    const wave = d => Math.sin(time * 0.045 + (worldX + d) * 0.05) * 1.8 + Math.sin(time * 0.03 - (worldX + d) * 0.021) * 1.6 + 4;
    ctx.fillStyle = vertical(ctx, y - 46, y + 6, alpha(GOO.bright, 0), alpha(GOO.bright, 0.26));
    ctx.fillRect(x, y - 46, width, 52);
    const surface = () => { for (let d = 0; d <= width; d += 8) ctx.lineTo(x + d, y + wave(d)); };
    ctx.beginPath(); ctx.moveTo(x, y + depth); surface(); ctx.lineTo(x + width, y + depth); ctx.closePath();
    ctx.fillStyle = vertical(ctx, y, y + depth, GOO.bright, GOO.body, GOO.deep); ctx.fill();
    ctx.save(); ctx.clip();
    // Swirls and pale domes that swell and pop.
    ctx.strokeStyle = alpha(GOO.top, 0.35); ctx.lineWidth = 1.6;
    for (let d = -((worldX * 1) % 58); d < width; d += 58) {
        const drift = Math.sin(time * 0.02 + (worldX + d)) * 8;
        ellipse(ctx, x + d + 20 + drift, y + 16, 15, 3.4); ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); surface();
    ctx.strokeStyle = GOO.top; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
    for (let cell = Math.floor(worldX / 46); cell * 46 < worldX + width; cell++) {
        const life = (time * 0.006 + noise(cell, 1) * 3) % 3, d = cell * 46 + noise(cell, 2) * 30 - worldX;
        if (life > 1 || d < 8 || d > width - 8) continue;
        const size = Math.sin(Math.min(life * 1.15, 1) * Math.PI / 2) * (4 + noise(cell, 3) * 4);
        const by = y + wave(d) + 1;
        ctx.fillStyle = vertical(ctx, by - size, by, '#efffa0', GOO.bright);
        ctx.beginPath(); ctx.ellipse(x + d, by, size * 1.2, size, 0, Math.PI, 0); ctx.fill();
        ellipse(ctx, x + d - size * 0.35, by - size * 0.55, size * 0.25, size * 0.17); ctx.fillStyle = '#ffffff'; ctx.fill();
    }
}

export function drawFall(ctx, x, top, width, bottom, worldX, time) {
    glow(ctx, x + width / 2, bottom - 20, 70, GOO.bright, 0.45);
    const drip = d => bottom - 3 + Math.sin(d * 0.35 + time * 0.09) * 2.5 + Math.sin(d * 0.13 - time * 0.06) * 2;
    ctx.beginPath(); ctx.moveTo(x + 1, top); ctx.lineTo(x + width - 1, top);
    for (let d = width - 1; d >= 1; d -= 4) ctx.lineTo(x + d, drip(worldX + d));
    ctx.closePath();
    const g = ctx.createLinearGradient(x, 0, x + width, 0);
    g.addColorStop(0, GOO.deep); g.addColorStop(0.2, GOO.body); g.addColorStop(0.5, GOO.bright); g.addColorStop(0.8, GOO.body); g.addColorStop(1, GOO.deep);
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.lineCap = 'round';
    for (let d = 4; d < width; d += 6) {
        const n = noise(worldX + d, 5), run = 60 + n * 60, speed = 3 + n * 2.4;
        ctx.strokeStyle = n > 0.5 ? alpha(GOO.top, 0.6) : alpha(GOO.dark, 0.3); ctx.lineWidth = 1.5 + n * 1.8;
        ctx.beginPath();
        for (let y = top - run * 2 + (time * speed + n * 300) % (run * 2); y < bottom; y += run * 2) { ctx.moveTo(x + d, y); ctx.lineTo(x + d, y + run * 0.7); }
        ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = GOO.top; ctx.lineWidth = 2;
    ctx.beginPath();
    for (let d = 1; d <= width - 1; d += 4) ctx.lineTo(x + d, drip(worldX + d));
    ctx.stroke();
    for (let k = 0; k < width / 16; k++) {
        const t = (time * 0.02 + noise(worldX + k, 6)) % 1;
        ellipse(ctx, x + 8 + k * 16 + noise(k, 7) * 6, bottom + t * t * 60, 2.4 * (1 - t), 3.6 * (1 - t)); ctx.fillStyle = GOO.bright; ctx.fill();
    }
}

// ── Mushrooms ────────────────────────────────────────────────

export function drawBouncer(ctx, x, y, width, squash) {
    const dip = squash * 7, tall = 32;
    ctx.fillStyle = ctx.createLinearGradient(x, 0, x + width, 0);
    for (const [t, c] of [[0, '#8f7a63'], [0.3, '#fff1d6'], [0.7, '#e2c9a2'], [1, '#7d6751']]) ctx.fillStyle.addColorStop(t, c);
    ctx.beginPath();
    ctx.moveTo(x + 10, y + 12); ctx.lineTo(x + width - 10, y + 12);
    ctx.quadraticCurveTo(x + width - 11, y + 24, x + width - 5, y + tall); ctx.lineTo(x + 5, y + tall);
    ctx.quadraticCurveTo(x + 11, y + 24, x + 10, y + 12); ctx.fill();
    ellipse(ctx, x + width / 2, y + 16, width / 2 - 3, 5); ctx.fillStyle = '#6b1f2e'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 2, y + 17);
    ctx.bezierCurveTo(x - 3, y + 2 + dip, x + 8, y - 2 + dip, x + 18, y - 2 + dip);
    ctx.lineTo(x + width - 18, y - 2 + dip);
    ctx.bezierCurveTo(x + width - 8, y - 2 + dip, x + width + 3, y + 2 + dip, x + width + 2, y + 17);
    ctx.quadraticCurveTo(x + width / 2, y + 11, x - 2, y + 17);
    ctx.fillStyle = vertical(ctx, y - 2, y + 17, '#ff8a6a', '#ee3f3f', '#a81d3a'); ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,190,0.8)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x + 6, y + 3 + dip); ctx.quadraticCurveTo(x + 11, y - 0.6 + dip, x + 20, y - 0.8 + dip); ctx.lineTo(x + width - 18, y - 0.8 + dip); ctx.stroke();
    ctx.fillStyle = '#fff3df';
    for (let d = 11, k = 0; d < width - 5; d += 14, k++) { ellipse(ctx, x + d, y + (k % 2 ? 9 : 5) + dip * 0.8, k % 2 ? 3 : 4.4, k % 2 ? 2.1 : 3); ctx.fill(); }
}

// ── Crystal that breaks ──────────────────────────────────────

export function drawBrittle(ctx, x, y, col, state, time) {
    if (state.gone) {
        ctx.strokeStyle = 'rgba(190,240,255,0.3)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 4]);
        ctx.strokeRect(x + 3, y + 1, T - 6, 10); ctx.setLineDash([]);
        return;
    }
    const shake = state.shake ? Math.sin(time * 1.8 + col) * 1.7 : 0, n = noise(col, 3);
    ctx.save();
    ctx.translate(x + shake, y);
    glow(ctx, 16, 7, 26, '#6fdcff', state.shake ? 0.75 : 0.35);
    // Hanging shards, blunt so they do not read as thorns.
    for (const [dx, w, tall, tone] of [[2, 10, 15, '#4fa9dc'], [11, 11, 20 + n * 4, '#6cc7ee'], [21, 9, 14, '#4a9bd2']]) {
        poly(ctx, [[dx, 4], [dx + w, 4], [dx + w * 0.72, tall], [dx + w * 0.35, tall]]);
        ctx.fillStyle = vertical(ctx, 4, tall, lighten(tone, 0.45), darken(tone, 0.15)); ctx.globalAlpha = 0.9; ctx.fill();
    }
    ctx.globalAlpha = 1;
    poly(ctx, [[0.5, 0], [T - 0.5, 0], [T - 2, 8], [16, 11], [2, 8]]);
    ctx.fillStyle = vertical(ctx, 0, 10, '#f6feff', '#a7e9ff', '#5fb9e6'); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1, 0.7); ctx.lineTo(T - 1, 0.7); ctx.stroke();
    ctx.strokeStyle = state.shake ? '#1c6c96' : 'rgba(40,120,165,0.6)'; ctx.lineWidth = state.shake ? 1.7 : 1;
    ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(11, 5); ctx.lineTo(8, 9); ctx.moveTo(23, 0); ctx.lineTo(20, 4); ctx.lineTo(24, 8);
    if (state.shake) { ctx.moveTo(11, 5); ctx.lineTo(20, 4); }
    ctx.stroke();
    ctx.restore();
}

// ── Moving platform ──────────────────────────────────────────

export function drawLift(ctx, x, y, width, time, theme) {
    const lit = 0.6 + Math.sin(time * 0.08) * 0.25;
    glow(ctx, x + width / 2, y + 16, width * 0.62, '#ffc14a', 0.4 * lit);
    softPoly(ctx, [[x + 5, y + 6], [x + width - 5, y + 6], [x + width - 14, y + 20], [x + 14, y + 20]], 4);
    ctx.fillStyle = vertical(ctx, y + 6, y + 20, '#5d5346', '#241f1a'); ctx.fill();
    softPoly(ctx, [[x, y], [x + width, y], [x + width, y + 11], [x, y + 11]], 4);
    ctx.fillStyle = vertical(ctx, y, y + 11, '#ffe08a', '#e0a13a', '#8a5a1e'); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x + 4, y + 0.8, width - 8, 1.4);
    for (let d = 8; d <= width - 8; d += (width - 16) / Math.max(1, Math.round(width / 32))) {
        ellipse(ctx, x + d, y + 7, 1.9, 1.9); ctx.fillStyle = '#5c3a12'; ctx.fill();
    }
    ellipse(ctx, x + width / 2, y + 15, 5, 3); ctx.fillStyle = `rgba(255,236,150,${lit})`; ctx.fill();
}

export function drawTrack(ctx, x0, y0, x1, y1, theme) {
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = alpha(theme.rim, 0.4); ctx.lineWidth = 2; ctx.setLineDash([3, 7]); ctx.stroke(); ctx.setLineDash([]);
    for (const [x, y] of [[x0, y0], [x1, y1]]) { ellipse(ctx, x, y, 4.5, 4.5); ctx.fillStyle = '#39342c'; ctx.fill(); ctx.strokeStyle = alpha(theme.rim, 0.6); ctx.lineWidth = 1.3; ctx.stroke(); }
}

// ── Flags ────────────────────────────────────────────────────

export function drawFlag(ctx, x, y, kind, time, theme) {
    const done = kind !== 'waiting', home = kind === 'home';
    const tall = home ? 66 : 50, colors = home ? ['#a8ff7a', '#2fbf4a', '#13703a'] : done ? ['#fff0a0', '#ffb52e', '#c06a12'] : ['#ff8f9e', '#cf3350', '#7a1836'];
    if (done) glow(ctx, x + 14, y - tall + 14, home ? 64 : 44, colors[1], 0.55 + Math.sin(time * 0.06) * 0.12);
    // Stone foot, pole and finial.
    ellipse(ctx, x + 2, y - 1, 10, 4); ctx.fillStyle = darken(theme.stone, 0.35); ctx.fill();
    ellipse(ctx, x + 2, y - 3, 8, 3.4); ctx.fillStyle = lighten(theme.stone, 0.18); ctx.fill();
    const pole = ctx.createLinearGradient(x, 0, x + 4, 0);
    pole.addColorStop(0, '#f1cf98'); pole.addColorStop(1, '#6f4526');
    ctx.fillStyle = pole; ctx.fillRect(x, y - tall, 4, tall - 3);
    ellipse(ctx, x + 2, y - tall - 1, 4, 4); ctx.fillStyle = '#ffd75e'; ctx.fill();
    ellipse(ctx, x + 1, y - tall - 2.4, 1.3, 1.3); ctx.fillStyle = '#ffffff'; ctx.fill();
    // Cloth rippling from the pole. A waiting flag hangs lower.
    const top = y - tall + 4 + (done ? 0 : 7), long = home ? 36 : 27, deep = home ? 23 : 17;
    const wave = d => Math.sin(time * 0.09 - d * 0.17) * d * 0.11;
    ctx.beginPath(); ctx.moveTo(x + 4, top);
    for (let d = 0; d <= long; d += 3) ctx.lineTo(x + 4 + d, top + wave(d));
    if (!home) ctx.lineTo(x + 4 + long - 7, top + deep / 2 + wave(long - 7));
    for (let d = long; d >= 0; d -= 3) ctx.lineTo(x + 4 + d, top + deep + wave(d));
    ctx.closePath();
    ctx.fillStyle = vertical(ctx, top, top + deep, ...colors); ctx.fill();
    ctx.save(); ctx.clip();
    if (home) {
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) ctx.fillRect(x + 4 + i * 6, top + j * 6 + wave(i * 6), 6, 6);
    } else {
        // A little slime drop.
        const cx = x + 15, cy = top + deep / 2 + wave(11) + 1;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath(); ctx.moveTo(cx, cy - 7); ctx.quadraticCurveTo(cx + 6, cy + 0, cx + 4.5, cy + 3); ctx.arc(cx, cy + 1.6, 4.7, 0.3, Math.PI - 0.3); ctx.quadraticCurveTo(cx - 6, cy, cx, cy - 7); ctx.fill();
    }
    for (let d = 4; d < long; d += 9) { ctx.fillStyle = `rgba(0,0,0,${0.1 + Math.sin(time * 0.09 - d * 0.17) * 0.08})`; ctx.fillRect(x + 4 + d, top - 6, 4, deep + 14); }
    ctx.restore();
}

// ── Things to work ───────────────────────────────────────────

export function drawPlate(ctx, x, y, width, plate, theme, time) {
    const dip = plate.down ? 3 : 0, light = plate.down ? '#9dff7a' : plate.whole ? '#c08bff' : '#ff9a4a';
    glow(ctx, x + width / 2, y - 3, width * 0.7, light, 0.55 + Math.sin(time * 0.08) * 0.15);
    softPoly(ctx, [[x - 4, y + 1], [x + 3, y - 4], [x + width - 3, y - 4], [x + width + 4, y + 1]], 2);
    ctx.fillStyle = vertical(ctx, y - 4, y + 1, lighten(theme.stone, 0.35), darken(theme.stone, 0.3)); ctx.fill();
    softPoly(ctx, [[x + 5, y - 8 + dip], [x + width - 5, y - 8 + dip], [x + width - 4, y - 3], [x + 4, y - 3]], 3);
    ctx.fillStyle = vertical(ctx, y - 8 + dip, y - 3, lighten(light, 0.55), light, darken(light, 0.35)); ctx.fill();
    if (!plate.whole || plate.down) return;
    // A faint slime shows who belongs here.
    const cx = x + width / 2, r = 15 + Math.sin(time * 0.07) * 1.5;
    ctx.beginPath(); ctx.moveTo(cx - r - 3, y - 11); ctx.bezierCurveTo(cx - r - 5, y - 11 - r * 2.2, cx + r + 5, y - 11 - r * 2.2, cx + r + 3, y - 11); ctx.closePath();
    ctx.fillStyle = 'rgba(208,170,255,0.2)'; ctx.fill(); ctx.strokeStyle = 'rgba(230,210,255,0.8)'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.setLineDash([]);
}

// A bridge of light, there only while its plate is held.
export function drawBridge(ctx, x, y, width, there, time) {
    if (there < 0.98) {
        ctx.strokeStyle = 'rgba(208,170,255,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([7, 7]);
        ctx.strokeRect(x + 2, y + 2, width - 4, 14); ctx.setLineDash([]);
    }
    if (there < 0.03) return;
    ctx.save(); ctx.globalAlpha *= there;
    for (let d = T; d < width; d += T * 2) glow(ctx, x + d, y + 8, 48, '#a45cff', 0.5);
    ctx.fillStyle = vertical(ctx, y, y + 18, '#f6ebff', '#b67bff', '#5b27b0'); ctx.beginPath(); ctx.roundRect(x, y, width, 17, 5); ctx.fill();
    for (let d = 0; d < width; d += 16) {
        const shine = 0.25 + 0.25 * Math.sin(time * 0.1 - d * 0.05);
        ctx.fillStyle = `rgba(255,255,255,${shine})`; ctx.fillRect(x + d + 2, y + 5, 12, 7);
    }
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 4, y + 1); ctx.lineTo(x + width - 4, y + 1); ctx.stroke();
    ctx.restore();
}

export function drawGate(ctx, x, y, tall, open, theme) {
    const cut = tall * open;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 6, y, T + 12, tall); ctx.clip();
    ctx.translate(0, -cut);
    for (const dx of [4, 13, 22]) {
        const bar = ctx.createLinearGradient(x + dx, 0, x + dx + 6, 0);
        bar.addColorStop(0, '#f1dca0'); bar.addColorStop(0.4, '#b98a3c'); bar.addColorStop(1, '#4d3213');
        ctx.fillStyle = bar; ctx.fillRect(x + dx, y, 6, tall - 8);
        poly(ctx, [[x + dx - 1, y + tall - 9], [x + dx + 7, y + tall - 9], [x + dx + 3, y + tall]]); ctx.fill();
    }
    for (let d = 14; d < tall - 10; d += 34) {
        ctx.fillStyle = vertical(ctx, y + d, y + d + 8, '#ffe9b0', '#a87830', '#4d3213'); ctx.fillRect(x + 1, y + d, T - 2, 8);
        ctx.fillStyle = '#5b3b14'; for (const dx of [7, 16, 25]) { ellipse(ctx, x + dx, y + d + 4, 1.8, 1.8); ctx.fill(); }
    }
    ctx.restore();
    ctx.fillStyle = vertical(ctx, y - 3, y + 7, lighten(theme.stone, 0.3), darken(theme.stone, 0.4)); ctx.fillRect(x - 5, y - 3, T + 10, 9);
}

export function drawCracked(ctx, x, y, col, row, theme) {
    const n = noise(col, row, 4);
    softPoly(ctx, [[x + 0.5, y + 0.5], [x + T - 0.5, y + 0.5], [x + T - 0.5, y + T - 0.5], [x + 0.5, y + T - 0.5]], 4);
    ctx.fillStyle = vertical(ctx, y, y + T, lighten(theme.stone, 0.42), lighten(theme.stone, 0.16), darken(theme.stone, 0.15)); ctx.fill();
    ctx.strokeStyle = lighten(theme.rim, 0.3); ctx.lineWidth = 1.3; ctx.stroke();
    ctx.strokeStyle = theme.crack; ctx.lineWidth = 2.4; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(x + 10 + n * 8, y + 1); ctx.lineTo(x + 14, y + 11); ctx.lineTo(x + 7, y + 19); ctx.lineTo(x + 13, y + 31);
    ctx.moveTo(x + 14, y + 11); ctx.lineTo(x + 24, y + 15); ctx.lineTo(x + 31, y + 10 + n * 6); ctx.moveTo(x + 24, y + 15); ctx.lineTo(x + 21, y + 25); ctx.lineTo(x + 26, y + 31); ctx.moveTo(x + 7, y + 19); ctx.lineTo(x + 1, y + 17); ctx.stroke();
}

// Glistening moss under a ceiling, to cling to.
export function drawSticky(ctx, x, y, width, time) {
    glow(ctx, x + width / 2, y + 4, Math.min(width * 0.6, 90), '#ff7ae0', 0.35);
    const drip = d => 7 + Math.sin(d * 0.21) * 3 + Math.sin(d * 0.47 + 1) * 2.5 + Math.sin(time * 0.05 + d * 0.1) * 1.2;
    ctx.beginPath(); ctx.moveTo(x, y - 5); ctx.lineTo(x + width, y - 5);
    for (let d = width; d >= 0; d -= 4) ctx.lineTo(x + d, y + drip(d));
    ctx.closePath(); ctx.fillStyle = vertical(ctx, y - 5, y + 12, '#8a2a86', '#ff6ad2', '#ffb6f0'); ctx.fill();
    ctx.strokeStyle = '#ffd6f8'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let d = 0; d <= width; d += 4) ctx.lineTo(x + d, y + drip(d)); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; for (let d = 9; d < width; d += 23) { ellipse(ctx, x + d, y + 2.5, 3.6, 1.3); ctx.fill(); }
}

export function drawWind(ctx, x, y, width, tall, time, theme) {
    ctx.fillStyle = vertical(ctx, y, y + tall, alpha(theme.glow, 0.03), alpha(theme.glow, 0.34)); ctx.fillRect(x, y, width, tall);
    ctx.lineCap = 'round';
    for (let i = 0; i < width / 6; i++) {
        const n = noise(i, 8), t = (time * (0.009 + n * 0.006) + n * 5) % 1, px = x + 6 + (i * 6 + n * 7) % (width - 10), long = 22 + n * 22;
        const py = y + tall * (1 - t);
        ctx.globalAlpha = Math.sin(t * Math.PI) * 0.9; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6 + n * 1.4;
        ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + Math.sin(time * 0.06 + i) * 6, py - long / 2, px, py - long); ctx.stroke();
    }
    ctx.globalAlpha = 1;
}

// The bit of slime left behind, with a ring that shows how long it will stay.
export function drawPiece(ctx, x, y, colors, left, time) {
    const wobble = Math.sin(time * 0.13) * 1.2;
    glow(ctx, x, y - 7, 30, colors.glow, 0.6);
    ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.bezierCurveTo(x - 14, y - 19 + wobble, x + 14, y - 19 + wobble, x + 15, y); ctx.closePath();
    ctx.fillStyle = vertical(ctx, y - 15, y, colors.light, colors.base, colors.dark); ctx.fill(); ctx.strokeStyle = colors.rim; ctx.lineWidth = 1.5; ctx.stroke();
    for (const s of [-1, 1]) { ellipse(ctx, x + s * 4.5, y - 7, 3, 3.3); ctx.fillStyle = '#ffffff'; ctx.fill(); ellipse(ctx, x + s * 4.5, y - 6.6, 1.6, 1.9); ctx.fillStyle = '#1d0a28'; ctx.fill(); }
    if (left < 0.3 && time % 16 < 8) return;
    ctx.lineWidth = 3.4; ctx.strokeStyle = 'rgba(10,4,20,0.6)'; ellipse(ctx, x, y - 32, 8, 8); ctx.stroke();
    ctx.strokeStyle = left < 0.3 ? '#ff7a5a' : '#ffffff'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x, y - 32, 8, -Math.PI / 2, -Math.PI / 2 + left * Math.PI * 2); ctx.stroke();
}
