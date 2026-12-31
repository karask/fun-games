import { alpha, darken, ellipse, glow, lighten, makeCanvas, mix, noise, poly, smoothNoise, softPoly, vertical } from './kit.mjs';
import { crystal, mushroom } from './scenery.mjs';
import { drawThorn } from './props.mjs';
import { TILE } from '../tiles.js';

const T = 32;
const CHUNK = 12;               // tiles along each side of a painted piece
const SIZE = CHUNK * T;
const KEEP = 30;                // painted pieces kept in memory

// Everything in a level that never moves: rock, its covering, thorns and
// ledges. It is painted once in square pieces, then copied to the screen.
export class Terrain {
    constructor(map, theme, scale) {
        this.map = map;
        this.theme = theme;
        this.scale = scale;
        this.rows = map.length;
        this.cols = map[0].length;
        this.pieces = new Map();
        this.shade = this.measureDepth();
    }

    // Rock carries on past the edges of the map.
    tile(c, r) {
        const row = Math.max(0, Math.min(r, this.rows - 1)), col = Math.max(0, Math.min(c, this.cols - 1));
        const tile = this.map[row][col];
        return (row !== r || col !== c) && tile !== TILE.SOLID && tile !== TILE.TOXIC ? TILE.AIR : tile;
    }
    solid(c, r) { return this.tile(c, r) === TILE.SOLID; }

    // One pixel per tile: darker the deeper it lies inside the rock.
    measureDepth() {
        const pad = 3, w = this.cols + pad * 2, h = this.rows + pad * 2;
        let depth = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => this.solid(x - pad, y - pad) ? 9 : 0));
        for (let pass = 0; pass < 5; pass++) {
            depth = depth.map((row, y) => row.map((d, x) => d && Math.min(d, 1 + Math.min(
                depth[y - 1]?.[x] ?? 9, depth[y + 1]?.[x] ?? 9, row[x - 1] ?? 9, row[x + 1] ?? 9))));
        }
        const canvas = makeCanvas(w, h), ctx = canvas.getContext('2d');
        depth.forEach((row, y) => row.forEach((d, x) => {
            ctx.fillStyle = alpha(this.theme.deep, Math.min(0.9, Math.max(0, d - 1) * 0.3));
            ctx.fillRect(x, y, 1, 1);
        }));
        return { canvas, pad };
    }

    draw(ctx, camera, width, height) {
        const x0 = Math.floor(camera.x / SIZE), x1 = Math.floor((camera.x + width) / SIZE);
        const y0 = Math.floor(camera.y / SIZE), y1 = Math.floor((camera.y + height) / SIZE);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
            const piece = this.piece(x, y);
            if (piece.canvas) ctx.drawImage(piece.canvas, x * SIZE - camera.x - 8, y * SIZE - camera.y - 8, SIZE + 16, SIZE + 16);
        }
        // Paint one piece ahead of time so running never causes a hitch.
        for (const x of [x1 + 1, x0 - 1]) for (let y = y0; y <= y1; y++) {
            if (!this.pieces.has(`${x},${y}`)) { this.piece(x, y); return; }
        }
    }

    piece(x, y) {
        const key = `${x},${y}`;
        let piece = this.pieces.get(key);
        if (piece) this.pieces.delete(key);
        else piece = { canvas: this.paint(x * CHUNK, y * CHUNK) };
        this.pieces.set(key, piece);     // most recently used last
        if (this.pieces.size > KEEP) this.pieces.delete(this.pieces.keys().next().value);
        return piece;
    }

    paint(c0, r0) {
        const c1 = c0 + CHUNK - 1, r1 = r0 + CHUNK - 1;
        const found = new Set();
        for (let r = r0 - 1; r <= r1 + 1; r++) for (let c = c0 - 1; c <= c1 + 1; c++) found.add(this.tile(c, r));
        if (![TILE.SOLID, TILE.PLATFORM, TILE.SPIKE_UP, TILE.SPIKE_DOWN].some(tile => found.has(tile))) return null;

        // Pieces overlap by 8 units so details can cross their borders. The
        // overlap is identical on both sides, since it comes from the same noise.
        const canvas = makeCanvas((SIZE + 16) * this.scale, (SIZE + 16) * this.scale);
        const ctx = canvas.getContext('2d');
        ctx.scale(canvas.width / (SIZE + 16), canvas.height / (SIZE + 16));
        ctx.translate(8 - c0 * T, 8 - r0 * T);
        const area = { c0: c0 - 2, c1: c1 + 2, r0: r0 - 2, r1: r1 + 2 };
        if (found.has(TILE.SOLID)) {
            this.decorate(ctx, area, false);
            this.rock(ctx, area);
            this.rims(ctx, area);
            this.covering(ctx, area);
            this.decorate(ctx, area, true);
        }
        this.each(area, (c, r, tile) => {
            if (tile === TILE.PLATFORM && this.tile(c - 1, r) !== TILE.PLATFORM) this.ledge(ctx, c, r);
            if (tile === TILE.SPIKE_UP || tile === TILE.SPIKE_DOWN) drawThorn(ctx, c * T, r * T, tile === TILE.SPIKE_DOWN, this.theme, noise(c, r));
        });
        // A ledge can begin left of this piece.
        for (let r = area.r0; r <= area.r1; r++) if (this.tile(area.c0 - 1, r) === TILE.PLATFORM) {
            let c = area.c0 - 1;
            while (this.tile(c - 1, r) === TILE.PLATFORM) c--;
            this.ledge(ctx, c, r);
        }
        return canvas;
    }

    each({ c0, c1, r0, r1 }, visit) {
        for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) visit(c, r, this.tile(c, r));
    }

    // ── Rock ─────────────────────────────────────────────────

    rock(ctx, area) {
        const { theme } = this;
        ctx.save();
        ctx.beginPath();
        this.each(area, (c, r, tile) => {
            if (tile !== TILE.SOLID) return;
            const right = this.solid(c + 1, r) ? 0.6 : 0, down = this.solid(c, r + 1) ? 0.6 : 0;
            ctx.rect(c * T, r * T, T + right, T + down);
        });
        ctx.clip();
        const x0 = area.c0 * T, y0 = area.r0 * T, w = (area.c1 - area.c0 + 1) * T, h = (area.r1 - area.r0 + 1) * T;
        ctx.fillStyle = theme.crack;
        ctx.fillRect(x0, y0, w, h);
        if (theme.id === 'works') this.panels(ctx, area);
        else if (theme.id === 'keep') this.bricks(ctx, x0, y0, w, h);
        else this.boulders(ctx, x0, y0, w, h);
        // Shade the depths smoothly.
        const { canvas, pad } = this.shade;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(canvas, -pad * T, -pad * T, canvas.width * T, canvas.height * T);
        ctx.restore();

        // Round off outer corners.
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        this.corners(area, (x, y, sx, sy) => {
            const q = 6;
            ctx.beginPath();
            ctx.moveTo(x - sx, y - sy); ctx.lineTo(x + sx * q, y - sy); ctx.lineTo(x + sx * q, y);
            ctx.quadraticCurveTo(x, y, x, y + sy * q);
            ctx.lineTo(x - sx, y + sy * q);
            ctx.fill();
        });
        ctx.restore();
    }

    corners(area, visit) {
        this.each(area, (c, r, tile) => {
            if (tile !== TILE.SOLID) return;
            for (const sx of [1, -1]) for (const sy of [1, -1]) {
                if (!this.solid(c - sx, r) && !this.solid(c, r - sy)) visit((c + (sx < 0 ? 1 : 0)) * T, (r + (sy < 0 ? 1 : 0)) * T, sx, sy);
            }
        });
    }

    // Irregular stones: each is the area closest to one scattered point.
    boulders(ctx, x0, y0, w, h) {
        const { theme } = this, S = 37;
        const point = (i, j) => [(i + 0.18 + noise(i, j, 1) * 0.64) * S, (j + 0.18 + noise(i, j, 2) * 0.64) * S * 0.88];
        for (let j = Math.floor(y0 / S / 0.88) - 1; j * S * 0.88 < y0 + h + S; j++) {
            for (let i = Math.floor(x0 / S) - 1; i * S < x0 + w + S; i++) {
                const [px, py] = point(i, j);
                let shape = [[px - 70, py - 70], [px + 70, py - 70], [px + 70, py + 70], [px - 70, py + 70]];
                for (let dj = -2; dj <= 2 && shape.length; dj++) for (let di = -2; di <= 2; di++) {
                    if (di || dj) shape = nearerSide(shape, px, py, ...point(i + di, j + dj), 1.3);
                }
                if (shape.length < 3) continue;
                const n = noise(i, j, 3);
                const base = mix(theme.stone, theme.stoneAlt, n);
                const tone = n > 0.5 ? lighten(base, (n - 0.5) * 0.2) : darken(base, (0.5 - n) * 0.45);
                softPoly(ctx, shape, 5);
                ctx.fillStyle = darken(tone, 0.34); ctx.fill();
                // Lit upper face, then a broken facet across it.
                const lit = shape.map(([x, y]) => [px + (x - px) * 0.86 - 0.8, py + (y - py) * 0.84 - 1.6]);
                softPoly(ctx, lit, 5);
                ctx.fillStyle = vertical(ctx, py - S * 0.5, py + S * 0.5, lighten(tone, 0.17), tone, darken(tone, 0.16)); ctx.fill();
                const a = lit[Math.floor(n * lit.length)], b = lit[Math.floor(n * lit.length + lit.length / 2) % lit.length];
                ctx.strokeStyle = alpha(theme.crack, 0.32); ctx.lineWidth = 1;
                ctx.beginPath(); ctx.moveTo((a[0] + px) / 2, (a[1] + py) / 2); ctx.lineTo(px + 3, py - 2); ctx.lineTo((b[0] + px) / 2, (b[1] + py) / 2); ctx.stroke();
                if (theme.id === 'crystal' && n > 0.82) crystal(ctx, px, py + 7, 17, theme.lights[Math.floor(n * 50) % 3], n - 0.9);
                if (theme.id === 'moss' && n < 0.13) { ellipse(ctx, px - 3, py - 5, 8, 4, 0.3); ctx.fillStyle = alpha(theme.cap, 0.6); ctx.fill(); }
                if (theme.id === 'fungus' && n > 0.86) { ellipse(ctx, px, py, 3.4, 3); ctx.fillStyle = alpha(theme.lights[0], 0.75); ctx.fill(); }
            }
        }
    }

    bricks(ctx, x0, y0, w, h) {
        const { theme } = this, bh = 16;
        for (let j = Math.floor(y0 / bh); j * bh < y0 + h; j++) {
            const bw = 32, shift = j % 2 ? 16 : 0;
            for (let i = Math.floor((x0 - shift) / bw) - 1; i * bw + shift < x0 + w; i++) {
                const n = noise(i, j, 8), x = i * bw + shift, y = j * bh;
                const tone = n > 0.5 ? lighten(theme.stone, (n - 0.5) * 0.16) : darken(theme.stoneAlt, (0.5 - n) * 0.5);
                softPoly(ctx, [[x + 1, y + 1], [x + bw - 1, y + 1], [x + bw - 1, y + bh - 1], [x + 1, y + bh - 1]], 3);
                ctx.fillStyle = darken(tone, 0.32); ctx.fill();
                softPoly(ctx, [[x + 1.8, y + 1.4], [x + bw - 2.6, y + 1.4], [x + bw - 2.6, y + bh - 3.4], [x + 1.8, y + bh - 3.4]], 3);
                ctx.fillStyle = vertical(ctx, y, y + bh, lighten(tone, 0.13), tone); ctx.fill();
                if (n > 0.86) { ctx.strokeStyle = alpha(theme.crack, 0.7); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 9, y + 2); ctx.lineTo(x + 13, y + 7); ctx.lineTo(x + 10, y + 13); ctx.stroke(); }
            }
        }
    }

    // Riveted steel plates of two tiles, with rust and the odd vent.
    panels(ctx, { c0, c1, r0, r1 }) {
        const { theme } = this, P = 64;
        for (let j = Math.floor(r0 / 2); j * 2 <= r1; j++) for (let i = Math.floor(c0 / 2); i * 2 <= c1; i++) {
            const n = noise(i, j, 9), x = i * P, y = j * P, tone = mix(theme.stone, theme.stoneAlt, n);
            ctx.fillStyle = darken(tone, 0.4); ctx.fillRect(x + 1, y + 1, P - 2, P - 2);
            softPoly(ctx, [[x + 2, y + 2], [x + P - 3, y + 2], [x + P - 3, y + P - 4], [x + 2, y + P - 4]], 4);
            ctx.fillStyle = vertical(ctx, y, y + P, lighten(tone, 0.14), tone, darken(tone, 0.12)); ctx.fill();
            if (n > 0.66) {
                for (let k = 0; k < 4; k++) {
                    ctx.fillStyle = darken(tone, 0.55); ctx.fillRect(x + 15, y + 17 + k * 8, 34, 4);
                    ctx.fillStyle = alpha('#ffffff', 0.12); ctx.fillRect(x + 15, y + 21 + k * 8, 34, 1);
                }
            } else if (n < 0.3) {
                ctx.strokeStyle = alpha(theme.crack, 0.45); ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(x + 3, y + 3); ctx.lineTo(x + P - 4, y + P - 5); ctx.stroke();
            }
            const stain = ctx.createRadialGradient(x + n * P, y + P * 0.7, 2, x + n * P, y + P * 0.7, 26);
            stain.addColorStop(0, 'rgba(150,76,30,0.32)'); stain.addColorStop(1, 'rgba(150,76,30,0)');
            ctx.fillStyle = stain; ctx.fillRect(x + 2, y + 2, P - 5, P - 6);
            for (const [dx, dy] of [[8, 8], [P - 9, 8], [8, P - 10], [P - 9, P - 10]]) {
                ellipse(ctx, x + dx, y + dy + 1, 2.6, 2.6); ctx.fillStyle = darken(tone, 0.6); ctx.fill();
                ellipse(ctx, x + dx - 0.4, y + dy, 2, 2); ctx.fillStyle = lighten(tone, 0.35); ctx.fill();
            }
        }
    }

    // A bright edge, as if lit from the cave behind.
    rims(ctx, area) {
        const { theme } = this, q = 6;
        ctx.beginPath();
        this.each(area, (c, r, tile) => {
            if (tile !== TILE.SOLID) return;
            const x = c * T, y = r * T;
            const up = !this.solid(c, r - 1), down = !this.solid(c, r + 1), left = !this.solid(c - 1, r), right = !this.solid(c + 1, r);
            if (left) { ctx.moveTo(x, y + (up ? q : 0)); ctx.lineTo(x, y + T - (down ? q : 0)); }
            if (right) { ctx.moveTo(x + T, y + (up ? q : 0)); ctx.lineTo(x + T, y + T - (down ? q : 0)); }
            if (down) { ctx.moveTo(x + (left ? q : 0), y + T); ctx.lineTo(x + T - (right ? q : 0), y + T); }
            if (up) { ctx.moveTo(x + (left ? q : 0), y); ctx.lineTo(x + T - (right ? q : 0), y); }
        });
        this.corners(area, (x, y, sx, sy) => { ctx.moveTo(x + sx * q, y); ctx.quadraticCurveTo(x, y, x, y + sy * q); });
        ctx.save();
        ctx.lineCap = 'round';
        ctx.globalCompositeOperation = 'source-atop';
        ctx.strokeStyle = alpha(theme.rim, 0.13); ctx.lineWidth = 13; ctx.stroke();
        ctx.strokeStyle = alpha(theme.rim, 0.2); ctx.lineWidth = 6; ctx.stroke();
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = alpha(theme.rim, 0.85); ctx.lineWidth = 1.5; ctx.stroke();
        ctx.restore();
    }

    // ── What grows on top ────────────────────────────────────

    covering(ctx, area) {
        for (let r = area.r0; r <= area.r1; r++) {
            for (let c = area.c0; c <= area.c1; c++) {
                if (!this.open(c, r)) continue;
                let start = c, end = c;
                while (start > area.c0 - 2 && this.open(start - 1, r)) start--;
                while (end < area.c1 + 2 && this.open(end + 1, r)) end++;
                this.cap(ctx, start * T, (end + 1) * T, r * T, !this.solid(start - 1, r) && !this.open(start - 1, r), !this.solid(end + 1, r) && !this.open(end + 1, r));
                c = end;
            }
        }
    }
    open(c, r) { return this.solid(c, r) && !this.solid(c, r - 1); }

    cap(ctx, x0, x1, y, freeLeft, freeRight) {
        const { theme } = this, row = Math.round(y / T);
        const left = x0 - (freeLeft ? 2.5 : 0), right = x1 + (freeRight ? 2.5 : 0);
        if (theme.id === 'works' || theme.id === 'keep') {
            const metal = theme.id === 'works', deep = metal ? 8 : 7;
            softPoly(ctx, [[left, y - 1.5], [right, y - 1.5], [right, y + deep], [left, y + deep]], 3);
            ctx.fillStyle = vertical(ctx, y - 2, y + deep, theme.capLight, theme.cap, theme.capDark); ctx.fill();
            ctx.save(); ctx.clip();
            if (metal) {
                ctx.fillStyle = 'rgba(25,22,10,0.78)';
                for (let x = Math.floor(left / 22) * 22; x < right; x += 22) { poly(ctx, [[x, y + deep], [x + 8, y + 1.6], [x + 17, y + 1.6], [x + 9, y + deep]]); ctx.fill(); }
            } else {
                ctx.strokeStyle = alpha(theme.crack, 0.6); ctx.lineWidth = 1.2;
                for (let x = Math.floor(left / 32) * 32; x < right; x += 32) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + deep); ctx.stroke(); }
            }
            ctx.restore();
            ctx.fillStyle = alpha('#ffffff', 0.45); ctx.fillRect(left + 2, y - 1.5, right - left - 4, 1.2);
            return;
        }
        // Moss, mycelium or frost: a soft top edge and uneven drips below.
        const frost = theme.id === 'crystal';
        const hang = x => {
            const long = smoothNoise(x / 9, row + 40), broad = smoothNoise(x / 34, row + 80);
            return 5 + broad * 5 + (long > 0.62 ? (long - 0.62) * (frost ? 30 : 36) : 0);
        };
        const outline = (grow, lift) => {
            ctx.beginPath();
            ctx.moveTo(left, y + 3);
            ctx.quadraticCurveTo(left, y - 2 - lift, left + 4, y - 2 - lift);
            for (let x = left + 8; x < right - 4; x += 8) ctx.lineTo(x, y - 2 - lift - smoothNoise(x / 11, row) * 1.6);
            ctx.quadraticCurveTo(right, y - 2 - lift, right, y + 3);
            for (let x = right; x > left; x -= 3) ctx.lineTo(x, y + hang(x) * grow);
            ctx.lineTo(left, y + hang(left) * grow);
            ctx.closePath();
        };
        outline(1.25, 0); ctx.fillStyle = theme.capDark; ctx.fill();
        outline(1, 0); ctx.fillStyle = vertical(ctx, y - 3, y + 15, theme.capLight, theme.cap, theme.capDark); ctx.fill();
        ctx.strokeStyle = alpha(lighten(theme.capLight, 0.4), 0.85); ctx.lineWidth = 1.3;
        ctx.beginPath();
        for (let x = left + 3; x < right - 2; x += 8) x === left + 3 ? ctx.moveTo(x, y - 1.8) : ctx.lineTo(x, y - 2 - smoothNoise(x / 11, row) * 1.6);
        ctx.stroke();
        ctx.fillStyle = alpha(lighten(theme.capLight, 0.25), 0.5);
        for (let x = Math.ceil(left / 13) * 13; x < right - 4; x += 13) {
            const n = noise(x, row, 6);
            if (n > 0.45) { ellipse(ctx, x + n * 5, y + 2.4 + n * 2, 2.4, 1.2, 0.2); ctx.fill(); }
        }
    }

    // Small life beside the path. Soft shapes only: pointed means danger here.
    decorate(ctx, area, front) {
        const { theme } = this;
        this.each(area, (c, r) => {
            if (!this.open(c, r) || this.tile(c, r - 1) !== TILE.AIR) return;
            const n = noise(c, r, 21), x = c * T + 6 + noise(c, r, 22) * 20, y = r * T, light = theme.lights[Math.floor(n * 97) % 3];
            if (front) {
                if (theme.id !== 'moss' && theme.id !== 'fungus') return;
                if (n > 0.72) return;
                // Blades of grass or tiny stalks.
                ctx.lineCap = 'round';
                for (let k = 0; k < 4; k++) {
                    const bx = c * T + noise(c, k, 31) * T, tall = 4 + noise(c, k, 32) * 6, lean = (noise(c, k, 33) - 0.5) * 7;
                    ctx.strokeStyle = k % 2 ? theme.capLight : theme.cap; ctx.lineWidth = 1.7;
                    ctx.beginPath(); ctx.moveTo(bx, y); ctx.quadraticCurveTo(bx, y - tall * 0.6, bx + lean, y - tall); ctx.stroke();
                    if (theme.id === 'fungus') { ellipse(ctx, bx + lean, y - tall, 1.8, 1.4); ctx.fillStyle = theme.lights[0]; ctx.fill(); }
                }
                return;
            }
            if (n < 0.7) return;
            if (theme.id === 'moss') {
                if (n > 0.86) for (const [dx, s] of [[0, 17], [11, 11], [-9, 9]]) mushroom(ctx, x + dx, y + 1, s, mix(light, theme.cap, 0.25), '#ffffff', 0.7);
                else fern(ctx, x, y, theme);
            } else if (theme.id === 'fungus') {
                for (const [dx, s] of [[0, 22], [13, 13]]) mushroom(ctx, x + dx, y + 1, s * (0.8 + n * 0.3), mix(light, theme.cap, 0.4), '#fff1dc', 0.6);
            } else if (theme.id === 'crystal') {
                glow(ctx, x, y - 6, 24, light, 0.55);
                for (const lean of [-0.9, 0.85]) crystal(ctx, x, y + 3, 14, darken(light, 0.15), lean);
                ellipse(ctx, x, y, 11, 5); ctx.fillStyle = theme.cap; ctx.fill();
            } else if (theme.id === 'works') {
                if (n > 0.86) lamp(ctx, x, y, theme); else { ctx.globalAlpha = 0.6; barrel(ctx, x, y, theme, n); ctx.globalAlpha = 1; }
            } else if (n > 0.85) lantern(ctx, x, y, theme);
            else for (const [dx, s] of [[0, 9], [9, 6], [-8, 7]]) { ellipse(ctx, x + dx, y - s * 0.4, s, s * 0.75); ctx.fillStyle = vertical(ctx, y - s, y, lighten(theme.stone, 0.12), darken(theme.stone, 0.35)); ctx.fill(); }
        });
    }

    ledge(ctx, c, r) {
        const { theme } = this;
        let n = 1;
        while (this.tile(c + n, r) === TILE.PLATFORM) n++;
        const x = c * T, y = r * T, w = n * T, [light, mid, dark] = theme.plank;
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; softPoly(ctx, [[x + 3, y + 5], [x + w - 3, y + 5], [x + w - 8, y + 17], [x + 8, y + 17]], 5); ctx.fill();
        softPoly(ctx, [[x, y], [x + w, y], [x + w - 4, y + 12], [x + 4, y + 12]], 5);
        ctx.fillStyle = dark; ctx.fill();
        softPoly(ctx, [[x + 1, y + 0.5], [x + w - 1, y + 0.5], [x + w - 4, y + 9], [x + 4, y + 9]], 4);
        ctx.fillStyle = vertical(ctx, y, y + 10, light, mid); ctx.fill();
        ctx.save(); ctx.clip();
        ctx.strokeStyle = alpha(dark, 0.55); ctx.lineWidth = 1;
        if (theme.id === 'works') {
            for (let d = 5; d < w; d += 7) { ctx.beginPath(); ctx.moveTo(x + d, y + 3); ctx.lineTo(x + d, y + 8); ctx.stroke(); }
        } else for (let k = 0; k < n * 2; k++) {
            const gx = x + noise(c, k, 3) * w, gy = y + 3.5 + noise(c, k, 4) * 4;
            ctx.beginPath(); ctx.moveTo(gx, gy); ctx.quadraticCurveTo(gx + 8, gy - 1, gx + 17, gy); ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = alpha('#ffffff', 0.5); ctx.fillRect(x + 4, y + 0.4, w - 8, 1.3);
        if (theme.id === 'moss' || theme.id === 'crystal') {
            ctx.fillStyle = theme.cap;
            for (let d = 6; d < w - 6; d += 11) if (noise(c, d, 5) > 0.45) { ellipse(ctx, x + d, y + 1.2, 7, 2.6); ctx.fill(); }
        }
    }
}

// Keep the part of a shape nearer to (px,py) than to (qx,qy), less a gap.
function nearerSide(shape, px, py, qx, qy, gap) {
    const nx = qx - px, ny = qy - py, length = Math.hypot(nx, ny);
    const limit = (qx * qx + qy * qy - px * px - py * py) / 2 - gap * length;
    const kept = [];
    for (let i = 0; i < shape.length; i++) {
        const a = shape[i], b = shape[(i + 1) % shape.length];
        const da = a[0] * nx + a[1] * ny - limit, db = b[0] * nx + b[1] * ny - limit;
        if (da <= 0) kept.push(a);
        if (da < 0 !== db < 0) { const t = da / (da - db); kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    }
    return kept;
}

function fern(ctx, x, y, theme) {
    ctx.lineCap = 'round';
    for (const lean of [-1, -0.45, 0.4, 0.95]) {
        ctx.strokeStyle = darken(theme.cap, 0.12); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean * 6, y - 15, x + lean * 17, y - 13 + Math.abs(lean) * 5); ctx.stroke();
        for (let k = 1; k < 5; k++) { ellipse(ctx, x + lean * 17 * k / 5, y - 14 * Math.sin(k / 5 * 2), 3.6, 1.8, lean); ctx.fillStyle = theme.cap; ctx.fill(); }
    }
}
function barrel(ctx, x, y, theme, n) {
    ctx.fillStyle = ctx.createLinearGradient(x - 9, 0, x + 9, 0);
    const color = n > 0.78 ? '#7a6a2c' : '#4d6650';
    ctx.fillStyle.addColorStop(0, darken(color, 0.3)); ctx.fillStyle.addColorStop(0.35, lighten(color, 0.22)); ctx.fillStyle.addColorStop(1, darken(color, 0.5));
    ctx.fillRect(x - 9, y - 23, 18, 23);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(x - 9, y - 17, 18, 2); ctx.fillRect(x - 9, y - 8, 18, 2);
    ellipse(ctx, x, y - 23, 9, 2.6); ctx.fillStyle = lighten(color, 0.3); ctx.fill();
}
function lamp(ctx, x, y, theme) {
    ctx.fillStyle = '#2c2f27'; ctx.fillRect(x - 1.5, y - 26, 3, 26); ctx.fillRect(x - 6, y - 2, 12, 2);
    glow(ctx, x, y - 30, 34, theme.lights[0], 0.8);
    ellipse(ctx, x, y - 30, 5, 6); ctx.fillStyle = '#fff0b0'; ctx.fill();
}
function lantern(ctx, x, y, theme) {
    glow(ctx, x, y - 10, 36, theme.lights[0], 0.8);
    ctx.fillStyle = '#1d1428'; ctx.fillRect(x - 7, y - 3, 14, 3); ctx.fillRect(x - 6, y - 19, 12, 3);
    ctx.fillStyle = '#ffd890'; ctx.fillRect(x - 4, y - 16, 8, 13);
    ctx.strokeStyle = '#1d1428'; ctx.lineWidth = 1.6; ctx.strokeRect(x - 5, y - 17, 10, 15);
    ctx.beginPath(); ctx.arc(x, y - 20, 4, Math.PI, 0); ctx.stroke();
}
