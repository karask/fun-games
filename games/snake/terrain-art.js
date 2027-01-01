import { mix, light, dark, fade, random, surface, linear, radial, disc, glow } from './paint.js';
import { gateState, trackOf } from './terrain.js';

const CELL = 20;
const PORTALS = ['#5ff5ff', '#ff7be5', '#ffd34d'];

// Joined blocks with one rounded outline, a dark front side and a lit top.
function paintBlocks(g, cells, look, seed = 3) {
    if (!cells.length) return;
    const { top, side, rim, detail } = look.block, next = random(seed), taken = new Set(cells.map(({ x, y }) => x + ',' + y));
    const has = (x, y) => taken.has(x + ',' + y);
    const layer = (shift, grow, color) => {
        g.beginPath();
        for (const { x, y } of cells) {
            g.rect(x * CELL + 4, y * CELL + 4 + shift, 12, 12);
            if (has(x + 1, y)) g.rect(x * CELL + 10, y * CELL + 4 + shift, 20, 12);
            if (has(x, y + 1)) g.rect(x * CELL + 4, y * CELL + 10 + shift, 12, 20);
            if (has(x + 1, y) && has(x, y + 1) && has(x + 1, y + 1)) g.rect(x * CELL + 10, y * CELL + 10 + shift, 20, 20);
        }
        g.fillStyle = g.strokeStyle = color; g.lineJoin = 'round'; g.lineWidth = grow;
        g.stroke(); g.fill();
    };
    g.save();
    g.globalAlpha = .5; layer(5, 9, '#000000'); g.globalAlpha = 1;
    layer(.4, 8.4, rim); layer(.4, 6.6, side); layer(-2.4, 6, mix(top, rim, .35)); layer(-2, 4.6, top);
    g.beginPath(); for (const { x, y } of cells) g.rect(x * CELL + (has(x - 1, y) ? 0 : 1.8), y * CELL + (has(x, y - 1) ? -2 : 0), CELL - (has(x - 1, y) ? 0 : 1.8) - (has(x + 1, y) ? 0 : 1.8), has(x, y + 1) ? 22 : 16.2);
    g.clip();
    for (const { x, y } of cells) {
        const px = x * CELL, py = y * CELL - 2;
        if (look.middle === 'trunks') {
            g.strokeStyle = fade(side, .7); g.lineWidth = 1; g.beginPath();
            const split = 6 + next() * 8; g.moveTo(px, py + 10); g.lineTo(px + 20, py + 9 + next() * 2); g.moveTo(px + split, py); g.lineTo(px + split, py + 10); g.moveTo(px + (split + 9) % 20, py + 10); g.lineTo(px + (split + 9) % 20, py + 20); g.stroke();
            for (let i = 0; i < 5; i++) disc(g, px + next() * 20, py + next() * (has(x, y - 1) ? 20 : 7), 1.6 + next() * 2.8, fade(mix(detail, '#0d5a3a', next() * .7), .9), 1.4 + next() * 1.6);
            if (next() < .22) { const fx = px + 4 + next() * 12, fy = py + 4 + next() * 10, color = look.bloom[Math.floor(next() * 3)]; for (let a = 0; a < 5; a++) disc(g, fx + Math.cos(a * 1.26) * 1.7, fy + Math.sin(a * 1.26) * 1.7, 1.3, color); disc(g, fx, fy, .9, '#fff6c9'); }
        } else if (look.middle === 'rays') {
            for (let i = 0; i < 4; i++) { const cx = px + next() * 20, cy = py + next() * 20, r = 1.8 + next() * 2.4, color = [detail, '#ff8fb0', '#a95cc9'][Math.floor(next() * 3)]; disc(g, cx, cy + .6, r, dark(color, .5)); disc(g, cx, cy, r, color); disc(g, cx, cy, r * .5, dark(color, .55)); disc(g, cx - r * .4, cy - r * .5, r * .22, '#ffffffcc'); }
        } else if (look.middle === 'volcanoes') {
            g.strokeStyle = fade('#000000', .45); g.lineWidth = 1.1; g.strokeRect(px + (y % 2 ? 10 : 0), py, 20, 10); g.strokeRect(px + (y % 2 ? 0 : 10), py + 10, 20, 10);
            if (next() < .6) { const sx = px + next() * 8; g.beginPath(); g.moveTo(sx, py + 2); g.lineTo(sx + 5, py + 7); g.lineTo(sx + 3, py + 11); g.lineTo(sx + 9, py + 17); g.lineJoin = 'round'; g.strokeStyle = fade('#ff5a1f', .5); g.lineWidth = 3.4; g.stroke(); g.strokeStyle = detail; g.lineWidth = 1.2; g.stroke(); }
        } else if (look.middle === 'aurora') {
            g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(px, py + 14); g.lineTo(px + 12, py); g.lineTo(px + 17, py); g.lineTo(px, py + 20); g.fill();
            g.strokeStyle = '#ffffff70'; g.lineWidth = .8; g.beginPath(); g.moveTo(px + 6 + next() * 8, py + 4); g.lineTo(px + 12, py + 10); g.lineTo(px + 10 + next() * 8, py + 17); g.stroke();
            if (!has(x, y - 1)) for (let i = 0; i < 4; i++) disc(g, px + i * 6.5, py + 2.4, 4.6, '#ffffff', 2.6 + next() * 1.6);
        } else {
            g.strokeStyle = fade(detail, .5); g.lineWidth = .8; g.beginPath(); g.moveTo(px, py + 20); g.lineTo(px + 20, py); g.stroke();
            for (let i = 0; i < 5; i++) disc(g, px + next() * 20, py + next() * 20, .4 + next() * .7, '#ffffffcc');
            if (next() < .25) glow(g, px + 10, py + 10, 7, look.bloom[Math.floor(next() * 4)], .8);
        }
    }
    g.restore();
}

// Everything that never moves, painted once onto the board.
export function paintTerrain(g, terrain, width, height, look) {
    for (const mover of terrain.movers) {
        const { x, y, w, h } = trackOf(mover), along = mover.axis === 'x';
        g.fillStyle = fade('#000000', .35); g.beginPath(); g.roundRect(x * CELL + 3, y * CELL + 3, w * CELL - 6, h * CELL - 6, 7); g.fill();
        g.strokeStyle = fade(look.line, .35); g.lineWidth = 1; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]);
        g.strokeStyle = fade(look.line, .28); g.lineWidth = 1.5; g.beginPath();
        if (along) { g.moveTo(x * CELL + 10, (y + h / 2) * CELL); g.lineTo((x + w) * CELL - 10, (y + h / 2) * CELL); } else { g.moveTo((x + w / 2) * CELL, y * CELL + 10); g.lineTo((x + w / 2) * CELL, (y + h) * CELL - 10); }
        g.stroke();
    }
    for (const { x, y } of terrain.gates) {
        const px = x * CELL, py = y * CELL;
        g.fillStyle = linear(g, px, py, px, py + 20, [0, '#3a3f55'], [1, '#171a2a']); g.beginPath(); g.roundRect(px + 1, py + 1, 18, 18, 4); g.fill();
        g.strokeStyle = fade(look.gate[0], .6); g.lineWidth = 1; g.stroke();
        for (const dx of [5, 10, 15]) for (const dy of [6, 14]) { disc(g, px + dx, py + dy, 1.9, '#05060f'); disc(g, px + dx, py + dy, .9, fade(look.gate[0], .7)); }
    }
    paintBlocks(g, terrain.walls, look);
    if (terrain.wrap) for (const [x0, y0, x1, y1] of [[0, 0, 0, 16], [0, height, 0, height - 16], [0, 0, 16, 0], [width, 0, width - 16, 0]]) {
        g.fillStyle = linear(g, x0, y0, x1, y1, [0, fade(look.edge, .55)], [1, fade(look.edge, 0)]); g.fillRect(0, 0, width, height);
    }
}

const between = (from, to, t) => from + (to - from) * t;

export function createTerrainArt(look, scale) {
    const blocks = new Map();
    const block = ({ w, h }) => {
        const key = w + 'x' + h;
        if (!blocks.has(key)) {
            const canvas = surface((w + 1) * CELL * scale, (h + 1) * CELL * scale), g = canvas.getContext('2d');
            g.scale(scale, scale); g.translate(CELL / 2, CELL / 2);
            const bright = { ...look, block: { ...look.block, rim: '#ffffff', top: light(look.block.top, .15) } };
            paintBlocks(g, Array.from({ length: w * h }, (_, i) => ({ x: i % w, y: Math.floor(i / w) })), bright, 9);
            blocks.set(key, canvas);
        }
        return blocks.get(key);
    };

    function flame(g, x, y, size, clock, reduced) {
        const [hot, core] = look.gate, flicker = k => reduced ? 0 : Math.sin(clock * (11 + k * 3) + x * 1.7 + y * 2.3 + k * 2);
        for (const dx of [-5.5, 0, 5.5]) for (const [color, k] of [[fade(hot, .8), 1], [mix(hot, core, .55), .68], [core, .36]]) {
            const tall = (15 + flicker(dx) * 3) * size * k, w = (5.2 + flicker(dx + 1)) * k * Math.min(1, size + .25), cx = x + dx, base = y + 8;
            g.fillStyle = color; g.beginPath(); g.moveTo(cx - w, base - w * .6);
            g.quadraticCurveTo(cx - w, base - tall * .6, cx + flicker(dx + 2) * 1.8, base - tall - 2); g.quadraticCurveTo(cx + w, base - tall * .6, cx + w, base - w * .6);
            g.quadraticCurveTo(cx, base + w * .7, cx - w, base - w * .6); g.fill();
        }
    }

    // Under the snakes: gates, movers and the burrow.
    function under(g, game, { time, progress, stepMs, clock, reduced }) {
        const { terrain } = game, bodies = new Set(game.players.flatMap(({ segments }) => segments).map(({ x, y }) => x + ',' + y));
        burrow(g, terrain.exit, clock, reduced);
        for (const gate of terrain.gates) {
            const { closed, soon } = gateState(time, gate.group), x = gate.x * CELL + 10, y = gate.y * CELL + 10;
            if (bodies.has(gate.x + ',' + gate.y)) continue;
            if (closed) { if (!reduced) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x, y, 24, look.gate[0], .35); g.restore(); } flame(g, x, y, 1, clock, reduced); }
            else if (soon) flame(g, x, y, reduced ? .3 : .22 + .12 * Math.sin(clock * 24), clock, reduced);
        }
        for (const mover of terrain.movers) {
            const t = mover.last ? Math.min(1, (mover.moved + progress * stepMs) / mover.ms) : 1, from = mover.last || mover;
            const x = between(from.x, mover.x, t) * CELL, y = between(from.y, mover.y, t) * CELL;
            g.drawImage(block(mover), x - CELL / 2, y - CELL / 2, (mover.w + 1) * CELL, (mover.h + 1) * CELL);
        }
    }

    function burrow(g, { x, y, open }, clock, reduced) {
        const cx = x * CELL + 10, cy = y * CELL + 10, pulse = reduced ? .5 : .5 + .5 * Math.sin(clock * 4);
        if (open) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, cx, cy, 34 + pulse * 8, '#ffe98a', .6); g.restore(); }
        for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; disc(g, cx + Math.cos(a) * 11, cy + Math.sin(a) * 9.6 + 1.2, 4, dark(look.block.side, .35)); disc(g, cx + Math.cos(a) * 11, cy + Math.sin(a) * 9.6, 3.7, open ? mix(look.block.top, '#ffe98a', .45) : look.block.top, 3.1); }
        disc(g, cx, cy, 9.4, open ? radial(g, cx, cy, 9.4, [0, '#000000'], [.7, '#1a0d05'], [1, '#6a4a1a']) : '#2b2119', 8.2);
        if (open) {
            if (reduced) return;
            g.strokeStyle = fade('#fff2b0', 1 - (clock * .9 % 1)); g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 12 + (clock * .9 % 1) * 20, 0, Math.PI * 2); g.stroke();
            return;
        }
        g.strokeStyle = '#8a6238'; g.lineWidth = 2.6; g.lineCap = 'round';
        for (const dy of [-4.4, 0, 4.4]) { const w = 7.6 - Math.abs(dy) * .5; g.beginPath(); g.moveTo(cx - w, cy + dy); g.lineTo(cx + w, cy + dy); g.stroke(); }
        g.strokeStyle = '#4d3318'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx - 3, cy - 6); g.lineTo(cx - 3, cy + 6); g.moveTo(cx + 3, cy - 6); g.lineTo(cx + 3, cy + 6); g.stroke();
    }

    // Over the snakes, so a body seems to sink into them.
    function over(g, game, { clock, reduced }) {
        game.terrain.portals.forEach((pair, index) => pair.forEach(({ x, y }, twin) => {
            const color = PORTALS[index % PORTALS.length], cx = x * CELL + 10, cy = y * CELL + 10, spin = reduced ? 0 : clock * (twin ? -2.4 : 2.4);
            if (!reduced) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, cx, cy, 26, color, .5); g.restore(); }
            disc(g, cx, cy, 12, radial(g, cx, cy, 12, [0, '#02020c'], [.45, dark(color, .75)], [.85, dark(color, .2)], [1, light(color, .4)]));
            g.lineCap = 'round';
            for (let arm = 0; arm < 3; arm++) { g.strokeStyle = fade(light(color, .5), .85); g.lineWidth = 1.5; g.beginPath(); for (let i = 0; i <= 10; i++) { const a = spin + arm * 2.094 + i * .26, r = 11 - i * .92; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.stroke(); }
        }));
    }
    return { under, over };
}
