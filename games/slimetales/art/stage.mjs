import { ellipse, makeCanvas, vertical } from './kit.mjs';
import { themes } from './themes.mjs';
import { Scenery } from './scenery.mjs';
import { Terrain } from './terrain.mjs';
import { drawBouncer, drawBrittle, drawCracked, drawFall, drawFlag, drawBridge, drawGate, drawLift, drawPiece, drawPlate, drawPool, drawSticky, drawTrack, drawWind } from './props.mjs';
import { drawCreature } from './creatures.mjs';
import { drawBoss } from './bosses.mjs';
import { SLIME_COLORS } from './slime.mjs';
import { PIECE_TIME } from '../gadgets.mjs';
import { TILE } from '../tiles.js';

const T = 32;

// Everything on screen except the slimes, particles and text.
export class Stage {
    constructor() { this.level = null; this.world = 0; this.view = { width: 0, height: 0, scale: 1 }; this.bounces = new Map(); }

    get theme() { return themes[this.world]; }

    // Choose what to show. Nothing is repainted unless it has to be.
    show(world, level = this.level) {
        if (world !== this.world) this.scenery = null;
        if (level !== this.level) { this.terrain = null; this.shapes = level && findShapes(level.map); }
        this.world = world;
        this.level = level;
        this.bounces.clear();
    }

    resize(width, height, scale) {
        const old = this.view;
        if (old.width === width && old.height === height && old.scale === scale) return;
        this.view = { width, height, scale };
        this.vignette = null;
        if (old.height !== height) this.scenery = null;
        if (old.scale !== scale) this.terrain = null;
    }

    drawScenery(ctx, camera, time) {
        const { width, height } = this.view;
        this.scenery ||= new Scenery(this.theme, height);
        const travel = this.level ? this.level.height * T - height : 0;
        const climb = travel > 0 ? Math.max(0, Math.min(1, camera.y / travel)) : 1;
        this.scenery.draw(ctx, camera, width, height, climb, time);
    }

    drawWorld(ctx, camera, time, { movers, crumbles, flags, checkpoint, gadgets, creatures, boss }) {
        const { width, height, scale } = this.view, { theme, shapes, level } = this;
        this.terrain ||= new Terrain(plainMap(level.map), theme, scale);
        const seen = (x, y, w, h) => x + w > -40 && x < width + 40 && y + h > -40 && y < height + 40;

        for (const { col, row, n } of shapes.pools) {
            const x = col * T - camera.x, y = row * T - camera.y;
            // Only the visible part of a long pool is drawn.
            const from = Math.max(0, Math.floor((-x - 40) / 8) * 8), to = Math.min(n * T, width - x + 40);
            if (to > from && y < height + 40 && y > -80) drawPool(ctx, x + from, y, to - from, T + 4, col * T + from, time);
        }
        for (const { col, row, n } of shapes.falls) {
            const x = col * T - camera.x, bottom = (row + 1) * T - camera.y;
            if (seen(x, 0, n * T, 1) && bottom > -70) drawFall(ctx, x, Math.min(-10, -camera.y), n * T, bottom, col * T, time);
        }
        for (const w of gadgets.winds) {
            const x = w.col * T - camera.x, y = w.row * T - camera.y;
            if (seen(x, y, w.w * T, w.h * T)) drawWind(ctx, x, y, w.w * T, w.h * T, time, theme);
        }
        for (const m of movers) {
            const x = m.baseX + m.width / 2 - camera.x, y = m.baseY + 10 - camera.y;
            drawTrack(ctx, x, y, x + m.rangeX, y + m.rangeY, theme);
        }
        this.terrain.draw(ctx, camera, width, height);
        for (const { col, row, n } of shapes.bouncers) {
            const x = col * T - camera.x, y = row * T - camera.y;
            if (!seen(x, y, n * T, T)) continue;
            const age = time - (this.bounces.get(`${col},${row}`) ?? -99);
            drawBouncer(ctx, x, y, n * T, age < 34 ? Math.cos(age * 0.42) * Math.exp(-age * 0.09) : 0);
        }
        for (const { col, row } of shapes.brittle) {
            const x = col * T - camera.x, y = row * T - camera.y;
            if (seen(x, y, T, T)) drawBrittle(ctx, x, y, col, crumbles.look(col, row), time);
        }
        for (const m of movers) {
            const x = m.x - camera.x, y = m.y - camera.y;
            if (seen(x, y, m.width, 20)) drawLift(ctx, x, y, m.width, time, theme);
        }
        flags.forEach((flag, i) => {
            const x = flag.col * T + 12 - camera.x, y = flag.row * T - camera.y;
            if (seen(x, y - 70, 50, 70)) drawFlag(ctx, x, y, i <= checkpoint ? 'saved' : 'waiting', time, theme);
        });
        this.drawGadgets(ctx, camera, time, gadgets, seen);
        for (const creature of creatures) {
            creature.thread = creature.kind === 'spider' ? creature.y - creature.homeY - Math.min(0, creature.rangeY) + 14 : 0;
            if (seen(creature.x - camera.x - 300, creature.y - camera.y - 40, 600, 40)) drawCreature(ctx, creature, camera, time, theme);
        }
        if (boss) drawBoss(ctx, boss, camera, time);
        const home = level.endFlag;
        if (home) drawFlag(ctx, home.col * T + 12 - camera.x, home.row * T - camera.y, 'home', time, theme);
    }

    drawGadgets(ctx, camera, time, gadgets, seen) {
        const { theme, shapes } = this;
        for (const { col, row, n } of shapes.sticky) {
            const x = col * T - camera.x, y = (row + 1) * T - camera.y;
            if (seen(x, y, n * T, 12)) drawSticky(ctx, x, y, n * T, time);
        }
        for (const { col, row } of shapes.cracked) {
            const x = col * T - camera.x, y = row * T - camera.y;
            if (seen(x, y, T, T) && !gadgets.broken.has(`${col},${row}`)) drawCracked(ctx, x, y, col, row, theme);
        }
        for (const gate of gadgets.gates) {
            // The gate slides rather than vanishing.
            gate.drawn = (gate.drawn ?? 0) + ((gate.open ? 0.93 : 0) - (gate.drawn ?? 0)) * 0.2;
            const x = gate.col * T - camera.x, y = gate.row * T - camera.y;
            if (gate.bridge) { if (seen(x, y, gate.w * T, T)) drawBridge(ctx, x, y, gate.w * T, 1 - gate.drawn / 0.93, time); }
            else if (seen(x, y, T, gate.h * T)) drawGate(ctx, x, y, gate.h * T, gate.drawn, theme);
        }
        for (const plate of gadgets.plates) {
            const x = plate.col * T - camera.x, y = plate.row * T - camera.y;
            if (seen(x, y - 10, plate.w * T, 12)) drawPlate(ctx, x, y, plate.w * T, plate, theme, time);
        }
        gadgets.pieces.forEach((piece, i) => {
            if (!piece) return;
            const plate = gadgets.plates[piece.plate];
            drawPiece(ctx, (plate.col + plate.w / 2) * T - camera.x, plate.row * T - 4 - camera.y, SLIME_COLORS[i], piece.left / PIECE_TIME, time);
        });
    }

    bounced(col, row, time) {
        const pad = this.shapes?.bouncers.find(b => b.row === row && col >= b.col && col < b.col + b.n);
        if (pad) this.bounces.set(`${pad.col},${pad.row}`, time);
    }

    // Darker edges draw the eye to the middle.
    drawVignette(ctx) {
        const { width, height } = this.view;
        if (!this.vignette) {
            this.vignette = makeCanvas(160, 160);
            const g = this.vignette.getContext('2d'), fade = g.createRadialGradient(80, 80, 45, 80, 80, 113);
            fade.addColorStop(0, 'rgba(3,2,12,0)'); fade.addColorStop(1, 'rgba(3,2,12,0.62)');
            g.fillStyle = fade; g.fillRect(0, 0, 160, 160);
            g.fillStyle = vertical(g, 0, 20, 'rgba(3,2,12,0.5)', 'rgba(3,2,12,0)'); g.fillRect(0, 0, 160, 20);
        }
        ctx.drawImage(this.vignette, 0, 0, width, height);
    }
}

// The painted rock leaves out anything that can move or break.
function plainMap(map) {
    return map.map(row => row.map(tile => tile === TILE.STICKY ? TILE.SOLID : tile === TILE.CRACKED || tile === TILE.GATE ? TILE.AIR : tile));
}

// Group tiles into the shapes that are drawn as one.
function findShapes(map) {
    const shapes = { pools: [], falls: [], bouncers: [], brittle: [], sticky: [], cracked: [] }, width = map[0].length;
    const fallEnd = col => {
        if (map[0][col] !== TILE.TOXIC) return -1;
        let row = 0;
        while (map[row + 1]?.[col] === TILE.TOXIC) row++;
        return row;
    };
    for (let col = 0; col < width; col++) {
        const row = fallEnd(col);
        if (row < 0) continue;
        const last = shapes.falls.at(-1);
        if (last && last.row === row && last.col + last.n === col) last.n++;
        else shapes.falls.push({ col, row, n: 1 });
    }
    const runs = (row, matches, list) => {
        for (let col = 0; col < width; col++) {
            if (!matches(col)) continue;
            const start = col;
            while (col + 1 < width && matches(col + 1)) col++;
            list.push({ col: start, row, n: col - start + 1 });
        }
    };
    map.forEach((tiles, row) => {
        runs(row, col => tiles[col] === TILE.TOXIC && row > fallEnd(col), shapes.pools);
        runs(row, col => tiles[col] === TILE.BOUNCE, shapes.bouncers);
        runs(row, col => tiles[col] === TILE.STICKY, shapes.sticky);
        tiles.forEach((tile, col) => {
            if (tile === TILE.CRUMBLE) shapes.brittle.push({ col, row });
            if (tile === TILE.CRACKED) shapes.cracked.push({ col, row });
        });
    });
    return shapes;
}

// A small slime for the scoreboard.
export function drawBadge(ctx, x, y, colors, alive) {
    ctx.beginPath();
    ctx.moveTo(x - 11, y + 7); ctx.quadraticCurveTo(x - 9, y - 9, x, y - 9); ctx.quadraticCurveTo(x + 9, y - 9, x + 11, y + 7); ctx.closePath();
    ctx.fillStyle = alive ? vertical(ctx, y - 9, y + 7, colors.light, colors.base, colors.dark) : '#4a4658'; ctx.fill();
    ctx.strokeStyle = alive ? colors.rim : '#777389'; ctx.lineWidth = 1.2; ctx.stroke();
    for (const side of [-1, 1]) {
        ellipse(ctx, x + side * 4, y - 0.5, 2.9, alive ? 3.3 : 0.7); ctx.fillStyle = '#ffffff'; ctx.fill();
        if (alive) { ellipse(ctx, x + side * 4 + 0.5, y, 1.5, 1.8); ctx.fillStyle = '#1d0a28'; ctx.fill(); }
    }
}
