// The world around Hermes, from the far city to the rain in front of it.
import { TILE, AIR, SOLID, PUDDLE, WIRE, BELT_RIGHT, BELT_LEFT, GOO, SECRET, cellAt, CRATE, GATE, isSolid as solid } from './builder.mjs?v=5';
import { laserPower, pressState, dripAt, ventOn, PRESS_HEAD } from './run.mjs?v=5';
import { piece, light, signs, sprites, CYAN, PINK, AMBER, GREEN, RED } from './art.mjs?v=5';
import { drawCrate, drawGate } from './creatures.mjs?v=5';

// The same number for the same place every time, so nothing jumps about.
export const pick = (n, salt = 0) => {
    let h = Math.imul(n + 1, 374761393) ^ Math.imul(salt + 7, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const between = (n, salt, from, to) => from + pick(n, salt) * (to - from);

const BLOCKS = 9;          // different buildings before they repeat
const BLOCK_DEPTH = 0.45;  // how fast the buildings pass, next to the street
const DETAIL = 1.5;        // pixels per unit in the prepared pictures
const CHUNK = 8;           // columns in one prepared piece of a level
const KEPT = 8;            // how many of those stay in memory

// Crates and gates come and go, so they are not part of the walls.
const isSolid = type => solid(type) && type !== CRATE && type !== GATE;

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export class Scenery {
    constructor(city, sheet) {
        this.city = city;
        this.sheet = sheet;
        this.blocks = null;
        this.halls = {};
        this.level = null;
        this.chunks = new Map();
        this.inside = 0; // how far the dog is into a hidden room, 0 to 1
    }

    prepare() {
        if (this.blocks || !this.sheet.complete || !this.sheet.naturalWidth) return;
        const all = signs();
        let x = 0;
        this.blocks = Array.from({ length: BLOCKS }, (_, i) => {
            const block = building(i, this.sheet, all);
            block.x = x;
            x += block.width + between(i, 90, 20, 150);
            return block;
        });
        this.rowWidth = x;
    }

    // Everything behind the level. Coordinates are those of the screen.
    drawBehind(ctx, camera, view, time, level) {
        this.prepare();
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(0, 0, view.width, view.height);
        if (level.theme === 'sewer' || level.theme === 'factory') this.drawHall(ctx, camera, view, time, level.theme);
        else this.drawCity(ctx, camera, view, time, level);
    }

    drawCity(ctx, camera, view, time, level) {
        const roofs = level.theme === 'roof';
        const ground = level.base - camera.y;
        // How far the camera has climbed above its place on the ground.
        const climb = level.base + view.below - view.height - camera.y;
        if (this.city.complete && this.city.naturalWidth) {
            const scale = Math.max(0.72, (view.height + 40) / 1024);
            const w = this.city.naturalWidth * scale, h = 1024 * scale;
            const y = view.height - view.below + 90 - h + Math.max(-60, climb * 0.08);
            for (let x = -(camera.x * 0.15) % w; x < view.width; x += w) ctx.drawImage(this.city, x, y, w + 0.5, h);
            // Now and then lightning brightens the sky.
            const storm = time % 11;
            if (!calm?.matches && (storm < 0.08 || (storm > 0.16 && storm < 0.4))) {
                light(ctx, view.width * between(Math.floor(time / 11), 5, 0.1, 0.9), y + h * 0.18, view.width * 0.6, h * 0.35, '150, 180, 255', storm < 0.08 ? 0.5 : (0.4 - storm) * 1.6);
            }
        }
        if (roofs) this.mist(ctx, view, 0, view.height, 'rgba(70, 30, 90, 0.34)', 'rgba(190, 70, 90, 0.16)');
        const foot = roofs ? view.height + 150 + climb * 0.3 : ground;
        this.mist(ctx, view, foot - 260, foot, 'rgba(70, 92, 130, 0)', 'rgba(70, 92, 130, 0.3)');
        if (!this.blocks) return;
        const shift = camera.x * (roofs ? 0.3 : BLOCK_DEPTH);
        for (let row = Math.floor(shift / this.rowWidth); row * this.rowWidth < shift + view.width; row++) {
            this.blocks.forEach((block, i) => {
                const x = row * this.rowWidth + block.x - shift;
                if (x > view.width + 60 || x + block.width < -60) return;
                const y = foot - block.height;
                ctx.drawImage(block.canvas, x, y, block.width, block.height);
                block.signs.forEach(({ sign, x: sx, y: sy, faulty }, n) => {
                    const beat = Math.sin(time * 23 + i) + Math.sin(time * 7.3 + n);
                    ctx.globalAlpha = faulty && !calm?.matches && beat > 1.2 ? 0.35 : 0.95;
                    ctx.drawImage(sign.canvas, x + sx - sign.pad, y + sy - sign.pad, sign.w, sign.h);
                    ctx.globalAlpha = 1;
                });
            });
        }
        if (roofs) this.mist(ctx, view, view.height - 330, view.height, 'rgba(30, 22, 52, 0)', 'rgba(46, 30, 66, 0.92)');
        else this.mist(ctx, view, ground - 130, ground, 'rgba(38, 54, 88, 0)', 'rgba(38, 54, 88, 0.5)');
    }

    // The far wall of the sewers and of the factory.
    drawHall(ctx, camera, view, time, theme) {
        if (!this.sheet.complete || !this.sheet.naturalWidth) return;
        const hall = this.halls[theme] ??= (theme === 'sewer' ? sewerWall : factoryWall)(this.sheet);
        const { width: w, height: h } = hall;
        const left = camera.x * 0.5, top = camera.y * 0.5;
        for (let y = -(((top % h) + h) % h); y < view.height; y += h) {
            for (let x = -(left % w); x < view.width; x += w) ctx.drawImage(hall.canvas, x, y, w + 0.5, h + 0.5);
        }
        if (theme === 'factory') {
            const { gear } = sprites();
            for (let n = Math.floor(camera.x * 0.65 / 620) - 1; n < (camera.x * 0.65 + view.width) / 620 + 1; n++) {
                const x = n * 620 + 200 - camera.x * 0.65, y = view.height * 0.35 + between(n + 50, 7, -60, 120) - camera.y * 0.1;
                for (const [dx, dy, size, turn] of [[0, 0, 210, 0.4], [136, 82, 130, -0.65]]) {
                    ctx.save();
                    ctx.translate(x + dx, y + dy);
                    ctx.rotate(calm?.matches ? 0 : time * turn);
                    ctx.globalAlpha = 0.85;
                    ctx.drawImage(gear, -size / 2, -size / 2, size, size);
                    ctx.restore();
                }
            }
        }
    }

    mist(ctx, view, top, bottom, from, to) {
        const fade = ctx.createLinearGradient(0, top, 0, bottom);
        fade.addColorStop(0, from);
        fade.addColorStop(1, to);
        ctx.fillStyle = fade;
        ctx.fillRect(0, top, view.width, bottom - top);
    }

    // ── The level itself, in world coordinates ──────────────────

    drawLevel(ctx, run, camera, view, time) {
        const { level } = run;
        if (!this.sheet.complete || !this.sheet.naturalWidth) return;
        if (this.level !== level) {
            this.level = level;
            this.chunks.clear();
            this.depth = depthOf(level);
            this.surfaces = null;
        }
        const first = Math.max(0, Math.floor(camera.x / TILE) - 1), last = Math.min(level.cols, Math.ceil((camera.x + view.width) / TILE) + 1);
        const wide = CHUNK * TILE;
        for (let n = Math.floor(first / CHUNK); n * CHUNK < last; n++) {
            // Half a unit of overlap hides the joins.
            ctx.drawImage(this.chunk(n), n * wide, 0, wide + 0.5, level.height);
        }
        const top = Math.max(0, Math.floor(camera.y / TILE) - 1), bottom = Math.min(level.rows, Math.ceil((camera.y + view.height) / TILE) + 1);
        for (let c = first; c < last; c++) for (let r = top; r < bottom; r++) {
            const type = level.grid[r * level.cols + c], x = c * TILE, y = r * TILE;
            if (type === PUDDLE) this.drawPuddle(ctx, x, y, time, c);
            else if (type === WIRE) this.drawWire(ctx, x, y, time, c);
            else if (type === CRATE) drawCrate(ctx, x, y);
            else if (type === GATE) for (let up = r ? 0 : 14; up >= 0; up--) drawGate(ctx, x, y - up * TILE, time, calm?.matches);
            else if (type === GOO) this.drawGoo(ctx, level, c, r, time);
            else if (type === BELT_RIGHT || type === BELT_LEFT) this.drawBelt(ctx, x, y, time, type === BELT_RIGHT ? 1 : -1);
        }
        for (let c = first - 2; c < last + 2; c++) this.drawLights(ctx, level, c, time);
        for (const g of level.gadgets) if (g.x < camera.x + view.width + 60 && g.x + g.width > camera.x - 60) this.drawGadget(ctx, level, g, time);
        for (const p of run.platforms) if (p.x < camera.x + view.width + 60 && p.x + p.width > camera.x - 60) this.drawPlatform(ctx, level, p, time, run);
    }

    // Walls that are not there, drawn over the dog's hiding place until he
    // steps in.
    drawSecrets(ctx, run, camera, view) {
        const { level, dog } = run;
        if (this.level !== level) return;
        const c0 = Math.floor((dog.x + dog.width / 2) / TILE), r0 = Math.floor((dog.y + dog.height / 2) / TILE);
        const inside = cellAt(level, c0, r0) === SECRET || (this.inside > 0.5 && level.grid[r0 * level.cols + c0] === AIR && near(level, c0, r0));
        this.inside += ((inside ? 1 : 0) - this.inside) * 0.15;
        const first = Math.max(0, Math.floor(camera.x / TILE)), last = Math.min(level.cols, Math.ceil((camera.x + view.width) / TILE));
        for (let c = first; c < last; c++) for (let r = 0; r < level.rows; r++) {
            if (level.grid[r * level.cols + c] !== SECRET) continue;
            ctx.globalAlpha = Math.abs(c - c0) < 9 ? 1 - this.inside * 0.85 : 1;
            this.drawCell(ctx, level, c, r);
            ctx.globalAlpha = 1;
        }
    }

    chunk(n) {
        const { level, chunks } = this;
        let canvas = chunks.get(n);
        if (canvas) { // the most recently used go last
            chunks.delete(n);
            chunks.set(n, canvas);
            return canvas;
        }
        canvas = Object.assign(document.createElement('canvas'), { width: CHUNK * TILE * DETAIL, height: Math.ceil(level.height * DETAIL) });
        const ctx = canvas.getContext('2d');
        ctx.scale(DETAIL, DETAIL);
        ctx.translate(-n * CHUNK * TILE, 0);
        ctx.imageSmoothingQuality = 'high';
        const first = n * CHUNK - 3, last = (n + 1) * CHUNK + 3;
        for (let c = first; c < last; c++) for (let r = 0; r < level.rows; r++) this.drawBack(ctx, level, c, r);
        for (let c = first; c < last; c++) this.drawProps(ctx, level, c);
        for (let c = first; c < last; c++) for (let r = 0; r < level.rows; r++) {
            const type = cellAt(level, c, r);
            if (isSolid(type)) this.drawCell(ctx, level, c, r);
        }
        chunks.set(n, canvas);
        if (chunks.size > KEPT) chunks.delete(chunks.keys().next().value);
        return canvas;
    }

    // The back wall of hollow places outdoors, and the far side of pits.
    drawBack(ctx, level, c, r) {
        if (level.theme === 'sewer' || level.theme === 'factory') return;
        const type = cellAt(level, c, r);
        if (isSolid(type) || type === GOO) return;
        let covered = type === SECRET;
        for (let up = r - 1; up >= 0 && !covered; up--) covered = isSolid(cellAt(level, c, up)) || cellAt(level, c, up) === SECRET;
        const x = c * TILE, y = r * TILE;
        if (covered) {
            ctx.fillStyle = '#0b0e18';
            ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
            ctx.globalAlpha = 0.55;
            piece(ctx, this.sheet, 'rubble', x, y, TILE + 0.5, TILE + 0.5, [(c % 3) / 3, (r % 3) / 3, 1 / 3, 1 / 3]);
            ctx.globalAlpha = 1;
        } else if (level.theme === 'street') {
            // Between the banks of a pit, below the lower one.
            const bank = pitBank(level, c);
            if (bank === null || r < bank) return;
            const deep = r - bank;
            ctx.fillStyle = '#05060c';
            ctx.fillRect(x, y, TILE + 0.5, TILE + 0.5);
            ctx.globalAlpha = Math.max(0, 0.5 - deep * 0.16);
            piece(ctx, this.sheet, 'rubble', x, y, TILE + 0.5, TILE + 0.5, [(c % 3) / 3, Math.min(2, deep) / 3, 1 / 3, 1 / 3]);
            ctx.globalAlpha = 1;
        }
    }

    // One block: what it is made of, its edges, and the walkway on top.
    drawCell(ctx, level, c, r) {
        const { sheet } = this, { theme } = level;
        const x = c * TILE, y = r * TILE, w = TILE + 0.5, id = c * 97 + r * 13;
        const rock = (dc, dr) => { const t = cellAt(level, c + dc, r + dr); return isSolid(t) || t === SECRET; };
        const buried = this.depth[Math.max(0, Math.min(level.cols - 1, c)) + r * level.cols] ?? 4;
        if (theme === 'street') piece(ctx, sheet, 'under', x, y, w, w, [(c % 5) / 5, (r % 5) / 5, 0.2, 0.2]);
        else if (theme === 'roof') facade(ctx, c, r, x, y, w, rock);
        else if (theme === 'sewer') bricks(ctx, c, r, x, y, w, ['#3f5558', '#364a50', '#4a6261', '#3a5053'], '#141d22');
        else {
            const roll = pick(id, 91);
            piece(ctx, sheet, roll < 0.52 ? 'panelClean' : roll < 0.8 ? 'panelRust' : roll < 0.92 ? 'panelVent' : 'panelGrate', x, y, w, w);
        }
        const shade = theme === 'roof' ? 0.1 + Math.min(0.5, buried * 0.05) : theme === 'street' ? Math.min(0.9, 0.32 + buried * 0.14) : Math.min(0.9, 0.04 + buried * 0.22);
        ctx.fillStyle = `rgba(7, 9, 18, ${shade})`;
        ctx.fillRect(x, y, w, w);

        const edge = { street: '#56637e', roof: '#5b5470', sewer: '#4d6a62', factory: '#7d6a52' }[theme];
        if (!rock(-1, 0)) { ctx.fillStyle = '#0a0d16'; ctx.fillRect(x, y, 5, w); ctx.fillStyle = edge; ctx.fillRect(x + 1, y, 2, w); }
        if (!rock(1, 0)) { ctx.fillStyle = '#0a0d16'; ctx.fillRect(x + TILE - 5, y, 5, w); ctx.fillStyle = edge; ctx.fillRect(x + TILE - 3, y, 2, w); }
        if (!rock(0, 1) && r < level.rows - 1) {
            ctx.fillStyle = '#0a0d16';
            ctx.fillRect(x, y + TILE - 9, w, 9);
            ctx.fillStyle = edge;
            ctx.fillRect(x, y + TILE - 8, w, 2);
            if (theme === 'sewer') for (let i = 0; i < 4; i++) { // slime hangs from the ceiling
                ctx.fillStyle = pick(id + i, 92) < 0.5 ? '#2f6b4a' : '#3f8a55';
                ctx.fillRect(x + i * 13 + 2, y + TILE - 3, 6, between(id + i, 93, 2, 14));
            }
        }
        if (rock(0, -1)) return;
        const type = cellAt(level, c, r);
        if (type === PUDDLE || type === BELT_RIGHT || type === BELT_LEFT) return;
        const drop = [-1, 1].some(side => !rock(side, 0) && !rock(side, 1));
        const roll = pick(c, 1);
        const name = type === WIRE ? 'slabHole' : drop || type === SECRET ? 'slabCrack' : roll < 0.35 ? 'slabA' : roll < 0.65 ? 'slabB' : roll < 0.8 ? 'slabRust' : roll < 0.95 ? 'slabWorn' : 'slabCrack';
        piece(ctx, sheet, name, x, y - 2, w, 46);
        const tint = { roof: 'rgba(70, 36, 84, 0.3)', sewer: 'rgba(24, 74, 50, 0.38)', factory: 'rgba(90, 54, 20, 0.26)' }[theme];
        if (tint) { ctx.fillStyle = tint; ctx.fillRect(x, y - 2, w, 46); }
        if (theme === 'sewer') for (let i = 0; i < 5; i++) {
            if (pick(id + i, 94) < 0.5) continue;
            ctx.fillStyle = i % 2 ? '#3f8a55' : '#2f6b4a';
            ctx.fillRect(x + i * 10, y - 2, 10, between(id + i, 95, 3, 10));
        }
        // Warning paint where the ground ends over a drop.
        for (const side of [-1, 1]) {
            if (rock(side, 0) || rock(side, 1) || rock(side, 2)) continue;
            for (let i = 0; i < 4; i++) {
                ctx.fillStyle = i % 2 ? '#16130d' : '#f2b632';
                ctx.fillRect(side < 0 ? x + 8 * i : x + TILE - 8 * (i + 1), y - 2, 8, 5);
            }
        }
    }

    drawPuddle(ctx, x, y, time, c) {
        ctx.fillStyle = '#10141f';
        ctx.fillRect(x, y - 2, TILE + 0.5, 48);
        const wave = Math.sin(time * 3 + c) * 1.5;
        piece(ctx, this.sheet, 'sludge', x + 3, y + 2 + wave, TILE - 6, 44 - wave, [0, 0.16, 1, 0.84]);
        this.sink(ctx, x + 3, y, TILE - 6, 46);
        ctx.fillStyle = '#3a4459';
        ctx.fillRect(x, y - 2, 4, 48);
        ctx.fillRect(x + TILE - 4, y - 2, 4, 48);
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(x, y - 2, 4, 3);
        ctx.fillRect(x + TILE - 4, y - 2, 4, 3);
        light(ctx, x + 25, y + 2, 62, 46, GREEN, 0.42 + Math.sin(time * 2 + c) * 0.08);
    }

    sink(ctx, x, y, w, h) {
        const depth = ctx.createLinearGradient(0, y, 0, y + h);
        depth.addColorStop(0, 'rgba(4, 20, 14, 0)');
        depth.addColorStop(1, 'rgba(4, 20, 14, 0.75)');
        ctx.fillStyle = depth;
        ctx.fillRect(x, y, w, h);
    }

    // A pool too deep to stand in.
    drawGoo(ctx, level, c, r, time) {
        const x = c * TILE, y = r * TILE;
        if (cellAt(level, c, r - 1) === GOO) return;
        let deep = 1;
        while (cellAt(level, c, r + deep) === GOO) deep++;
        const wave = n => Math.sin(time * 2.2 + n * 0.9) * 3;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(x, y + 6 + wave(c));
        ctx.quadraticCurveTo(x + 25, y + 6 + wave(c + 0.5) * 1.4, x + TILE + 0.5, y + 6 + wave(c + 1));
        ctx.lineTo(x + TILE + 0.5, y + deep * TILE);
        ctx.lineTo(x, y + deep * TILE);
        ctx.clip();
        piece(ctx, this.sheet, 'sludge', x, y, TILE + 0.5, deep * TILE, [0.05 + (c % 4) * 0.22, 0.05, 0.22, 0.95]);
        this.sink(ctx, x, y, TILE + 0.5, deep * TILE);
        ctx.restore();
        ctx.strokeStyle = '#b6ff8a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y + 6 + wave(c));
        ctx.quadraticCurveTo(x + 25, y + 6 + wave(c + 0.5) * 1.4, x + TILE + 0.5, y + 6 + wave(c + 1));
        ctx.stroke();
        light(ctx, x + 25, y, 70, 60, GREEN, 0.3);
    }

    drawWire(ctx, x, y, time, c) {
        const name = pick(c, 2) < 0.5 ? 'wireA' : 'wireB';
        const surge = Math.sin(time * 9 + c * 2) + Math.sin(time * 23 + c);
        light(ctx, x + 25, y - 30, 62, 56, '90, 170, 255', surge > 0.6 && !calm?.matches ? 0.85 : 0.55);
        ctx.save();
        ctx.translate(x + 25, y + 14);
        ctx.rotate(Math.sin(time * 5 + c) * 0.04);
        ctx.scale(1, -1);
        piece(ctx, this.sheet, name, -26, 0, 52, 70);
        ctx.globalCompositeOperation = 'lighter'; // once more, to lift it out of the dark
        piece(ctx, this.sheet, name, -26, 0, 52, 70);
        ctx.restore();
        const step = calm?.matches ? 0 : Math.floor(time * 14);
        for (const [color, width] of [['rgba(90, 170, 255, 0.55)', 6], ['#eaf8ff', 2]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(x + 6, y - 40);
            for (let i = 1; i < 5; i++) ctx.lineTo(x + 6 + i * 9, y - 40 + between(step * 5 + i, c, -10, 12));
            ctx.stroke();
        }
    }

    drawBelt(ctx, x, y, time, direction) {
        ctx.fillStyle = '#11151f';
        ctx.fillRect(x, y - 2, TILE + 0.5, 30);
        ctx.fillStyle = '#39435a';
        ctx.fillRect(x, y - 2, TILE + 0.5, 3);
        ctx.fillRect(x, y + 24, TILE + 0.5, 4);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, TILE + 0.5, 24);
        ctx.clip();
        const shift = ((time * 130 * direction) % 25 + 25) % 25;
        ctx.strokeStyle = '#f2b632';
        ctx.lineWidth = 5;
        for (let i = -1; i < 3; i++) {
            const a = x + i * 25 + shift;
            ctx.beginPath();
            ctx.moveTo(a + (direction > 0 ? 4 : 14), y + 4);
            ctx.lineTo(a + (direction > 0 ? 14 : 4), y + 12);
            ctx.lineTo(a + (direction > 0 ? 4 : 14), y + 20);
            ctx.stroke();
        }
        ctx.restore();
    }

    // ── Machines ────────────────────────────────────────────────

    drawGadget(ctx, level, g, time) {
        const x = g.x, middle = g.x + g.width / 2;
        if (g.kind === 'laser') {
            const power = laserPower(g, time);
            for (const [y, h] of [[g.top, 14], [g.floor - 12, 12]]) {
                ctx.fillStyle = '#1b2232';
                ctx.fillRect(x + 9, y, 32, h);
                ctx.fillStyle = '#6b7892';
                ctx.fillRect(x + 9, y, 32, 3);
                ctx.fillStyle = power ? '#ff6a6a' : '#5d2530';
                ctx.fillRect(x + 19, y + 4, 12, h - 6);
            }
            if (!power) return;
            const flicker = power === 1 ? 1 : Math.sin(time * 60) > 0 ? 0.5 : 0.15;
            ctx.globalAlpha = flicker;
            ctx.fillStyle = 'rgba(255, 40, 60, 0.35)';
            if (power === 1) ctx.fillRect(x + 14, g.top + 12, 22, g.floor - g.top - 22);
            ctx.fillStyle = '#ff3b4e';
            ctx.fillRect(x + 25 - 5 * power, g.top + 12, 10 * power, g.floor - g.top - 22);
            ctx.fillStyle = '#ffe3e0';
            ctx.fillRect(x + 25 - 2 * power, g.top + 12, 4 * power, g.floor - g.top - 22);
            ctx.globalAlpha = 1;
            light(ctx, x + 25, g.floor - 8, 60, 26, RED, 0.7 * flicker);
            light(ctx, x + 25, (g.top + g.floor) / 2, 46, (g.floor - g.top) / 1.6, RED, 0.35 * flicker);
        } else if (g.kind === 'press') {
            const { down, shaking } = pressState(g, time);
            const reach = (g.floor - g.top - PRESS_HEAD) * down;
            const shake = shaking && !calm?.matches ? Math.sin(time * 70) * 2.5 : 0;
            ctx.fillStyle = '#1b2232';
            ctx.fillRect(middle - 11, g.top, 22, reach + 6);
            ctx.fillStyle = '#8b98b0';
            ctx.fillRect(middle - 7, g.top, 5, reach + 6);
            const y = g.top + reach;
            piece(ctx, this.sheet, 'panelRust', x + 2 + shake, y, g.width - 4, PRESS_HEAD - 12);
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 2 + shake, y + PRESS_HEAD - 13, g.width - 4, 13);
            ctx.clip();
            for (let i = -1; i < g.width / 12; i++) {
                ctx.fillStyle = i % 2 ? '#16130d' : '#f2b632';
                ctx.beginPath();
                const a = x + i * 12 + shake;
                ctx.moveTo(a, y + PRESS_HEAD); ctx.lineTo(a + 12, y + PRESS_HEAD); ctx.lineTo(a + 24, y + PRESS_HEAD - 13); ctx.lineTo(a + 12, y + PRESS_HEAD - 13);
                ctx.fill();
            }
            ctx.restore();
            if (shaking) light(ctx, middle, y + PRESS_HEAD, g.width * 0.9, 40, RED, 0.5);
            // Where it will land.
            ctx.fillStyle = `rgba(255, 90, 70, ${shaking ? 0.5 : 0.18})`;
            ctx.fillRect(x + 4, g.floor - 3, g.width - 8, 3);
        } else if (g.kind === 'drip') {
            ctx.fillStyle = '#2f6b4a';
            ctx.fillRect(x + 15, g.top - 2, 20, 8);
            ctx.fillStyle = '#3f8a55';
            ctx.fillRect(x + 20, g.top + 4, 10, 6);
            const t = ((time / g.time + g.phase) % 1) * g.time, y = dripAt(g, time) ?? (t < 0.5 ? g.top + 4 : null);
            if (y !== null) {
                const grow = t < 0.5 ? t * 2 : 1;
                ctx.fillStyle = '#8dff5e';
                ctx.beginPath();
                ctx.moveTo(x + 25, y - 8 * grow);
                ctx.quadraticCurveTo(x + 25 + 9 * grow, y + 8 * grow, x + 25, y + 16 * grow);
                ctx.quadraticCurveTo(x + 25 - 9 * grow, y + 8 * grow, x + 25, y - 8 * grow);
                ctx.fill();
                light(ctx, x + 25, y + 8, 30, 30, GREEN, 0.5 * grow);
            } else { // it splashes
                const since = t - 0.5 - (g.floor - 8 - g.top) / 520;
                if (since >= 0 && since < 0.25) {
                    ctx.strokeStyle = `rgba(141, 255, 94, ${1 - since * 4})`;
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.ellipse(x + 25, g.floor - 2, 8 + since * 90, 3 + since * 14, 0, Math.PI, 0);
                    ctx.stroke();
                }
            }
        } else if (g.kind === 'vent') {
            const on = ventOn(g, time), tall = g.floor - g.top;
            piece(ctx, this.sheet, 'vent', x + 3, g.floor - 7, TILE - 6, 14);
            if (!on) {
                for (let i = 0; i < 2; i++) { // a few wisps show that it will blow again
                    const age = (time * 0.8 + i / 2) % 1;
                    light(ctx, x + 25 + Math.sin(age * 6 + i) * 6, g.floor - age * 40, 10 + age * 8, 10 + age * 8, '170, 200, 225', 0.3 * (1 - age));
                }
                return;
            }
            const column = ctx.createLinearGradient(0, g.top - 20, 0, g.floor);
            column.addColorStop(0, 'rgba(170, 205, 230, 0)');
            column.addColorStop(1, 'rgba(170, 205, 230, 0.3)');
            ctx.fillStyle = column;
            ctx.beginPath();
            ctx.moveTo(x + 8, g.floor); ctx.lineTo(x - 6, g.top - 20); ctx.lineTo(x + 56, g.top - 20); ctx.lineTo(x + 42, g.floor);
            ctx.fill();
            const puffs = Math.round(tall / 24);
            for (let i = 0; i < puffs; i++) {
                const age = (time * 260 / tall + i / puffs) % 1;
                light(ctx, x + 25 + Math.sin(i * 2.4 + age * 7) * (5 + age * 12), g.floor - age * (tall + 16), 15 + age * 16, 18 + age * 12, '180, 212, 235', 0.42 * (1 - age * 0.75));
            }
        }
    }

    // ── Things to stand on ──────────────────────────────────────

    drawPlatform(ctx, level, p, time, run) {
        if (p.kind === 'pipe') return this.drawPipe(ctx, level, p);
        const { x, y, width: w } = p;
        if (p.kind === 'plank') {
            if (p.gone > 0) return;
            const shake = p.worn ? Math.sin(time * 60) * 1.6 : 0;
            ctx.save();
            ctx.translate(shake, p.worn * 5);
            for (let i = 0; i < w / 50; i++) {
                ctx.fillStyle = '#171019';
                ctx.fillRect(x + i * 50, y - 1, 50, 15);
                ctx.fillStyle = pick(Math.round(x) + i, 96) < 0.5 ? '#8a6242' : '#7a5538';
                ctx.fillRect(x + i * 50 + 2, y + 1, 46, 10);
                ctx.fillStyle = '#b48a5e';
                ctx.fillRect(x + i * 50 + 2, y + 1, 46, 2);
                ctx.fillStyle = '#4e3524';
                ctx.fillRect(x + i * 50 + 10, y + 6, 22, 1.5);
                ctx.fillRect(x + i * 50 + 26, y + 3, 3, 8);
                ctx.fillStyle = '#c3ccd9';
                for (const nail of [6, 42]) ctx.fillRect(x + i * 50 + nail, y + 4, 3, 3);
            }
            ctx.restore();
        } else if (p.kind === 'awning') {
            const since = run.time - (p.sag ?? -9), dip = since < 0.5 ? Math.cos(since * 22) * 9 * (1 - since * 2) : 0;
            const foot = this.footing(level, x + w / 2, y);
            ctx.fillStyle = '#2d374c';
            for (const post of [x + 3, x + w - 7]) ctx.fillRect(post, y + 6, 4, foot - y - 6);
            light(ctx, x + w / 2, y + 20, w * 0.7, 40, PINK, 0.3);
            const stripes = Math.round(w / 12.5);
            for (let i = 0; i < stripes; i++) {
                const a = x + i * w / stripes, b = a + w / stripes + 0.5;
                const sag = at => Math.sin((at - x) / w * Math.PI) * (5 + dip);
                ctx.fillStyle = i % 2 ? '#f1e6d8' : '#e23e5c';
                ctx.beginPath();
                ctx.moveTo(a, y + sag(a)); ctx.lineTo(b, y + sag(b)); ctx.lineTo(b, y + 15 + sag(b)); ctx.arc((a + b) / 2, y + 15 + (sag(a) + sag(b)) / 2, (b - a) / 2, 0, Math.PI); ctx.lineTo(a, y + sag(a));
                ctx.fill();
                ctx.fillStyle = 'rgba(20, 8, 24, 0.3)';
                ctx.fillRect(a, y + 10 + sag((a + b) / 2), b - a, 5);
            }
        } else if (p.kind === 'raft') {
            for (let i = 0; i < w / 50; i++) piece(ctx, this.sheet, 'tubeDark', x + i * 50, y + 8, 50.5, 24);
            ctx.fillStyle = '#171019';
            ctx.fillRect(x - 3, y - 1, w + 6, 13);
            for (let i = 0; i < w / 25; i++) {
                ctx.fillStyle = i % 2 ? '#8a6242' : '#7a5538';
                ctx.fillRect(x + i * 25, y + 1, 24, 9);
                ctx.fillStyle = '#b48a5e';
                ctx.fillRect(x + i * 25, y + 1, 24, 2);
            }
        } else { // lift
            light(ctx, x + w / 2, y + 30, w * 0.6, 36, CYAN, 0.55);
            for (const side of [x + 14, x + w - 14]) {
                const jet = 10 + Math.sin(time * 40 + side) * 3;
                ctx.fillStyle = '#9ff6ff';
                ctx.beginPath(); ctx.moveTo(side - 6, y + 22); ctx.lineTo(side + 6, y + 22); ctx.lineTo(side, y + 24 + jet); ctx.fill();
            }
            for (let i = 0; i < w / 50; i++) piece(ctx, this.sheet, 'slabB', x + i * 50, y - 2, 50.5, 24, [0, 0, 1, 0.75]);
            ctx.fillStyle = '#2b3345';
            ctx.fillRect(x + 6, y + 18, 16, 6);
            ctx.fillRect(x + w - 22, y + 18, 16, 6);
            ctx.fillStyle = '#3fe0ea';
            ctx.fillRect(x, y - 2, w, 2.5);
        }
    }

    // The first ground below a point, or a little way down when there is none.
    footing(level, x, y) {
        const c = Math.floor(x / TILE);
        for (let r = Math.floor(y / TILE); r < level.rows; r++) if (isSolid(cellAt(level, c, r)) || cellAt(level, c, r) === GOO) return r * TILE + 4;
        return y + 44;
    }

    drawPipe(ctx, level, p) {
        // A thin frame carries every pipe, or a chain from the ceiling.
        for (const x of [p.x + 14, p.x + p.width - 20]) {
            const c = Math.floor((x + 3) / TILE), row = Math.floor(p.y / TILE);
            const indoors = level.theme === 'sewer' || level.theme === 'factory';
            let top = row - 1;
            while (top > row - 7 && !isSolid(cellAt(level, c, top)) && top >= 0) top--;
            if (indoors && isSolid(cellAt(level, c, top))) {
                ctx.fillStyle = '#3c475c';
                for (let y = (top + 1) * TILE; y < p.y; y += 10) ctx.fillRect(x + (y / 10 % 2 ? 1 : 0), y, 4, 7);
                continue;
            }
            const foot = this.footing(level, x + 3, p.y + 20);
            ctx.fillStyle = '#1b2232';
            ctx.fillRect(x, p.y + 20, 6, foot - p.y - 20);
            ctx.fillStyle = '#2d374c';
            ctx.fillRect(x, p.y + 20, 2, foot - p.y - 20);
        }
        const parts = Math.max(1, Math.round(p.width / 62)), w = p.width / parts;
        for (let i = 0; i < parts; i++) {
            const name = parts > 2 && i === 1 && pick(Math.round(p.x), 3) < 0.5 ? 'tubeValve' : 'tube';
            const [height, top] = name === 'tube' ? [30, 0] : [34, -3];
            piece(ctx, this.sheet, name, p.x + i * w, p.y + top, w + 0.5, height);
            if (name === 'tube') light(ctx, p.x + (i + 0.5) * w, p.y + 15, w * 0.6, 26, CYAN, 0.45);
        }
    }

    // ── Lamps, warning signs and scrap. They never hurt. ────────

    // The open walkways of a column: rows of plain ground under air.
    walkways(level, c) {
        this.surfaces ??= new Map();
        if (!this.surfaces.has(c)) {
            const rows = [];
            for (let r = 1; r < level.rows; r++) if (isSolid(cellAt(level, c, r)) && cellAt(level, c, r - 1) === AIR && c >= 0 && c < level.cols) rows.push(r);
            this.surfaces.set(c, rows);
        }
        return this.surfaces.get(c);
    }

    hasLamp(level, c) {
        const [r] = this.walkways(level, c);
        return level.theme === 'street' && c % 9 === 4 && cellAt(level, c, r) === SOLID && cellAt(level, c + 1, r) === SOLID && cellAt(level, c + 1, r - 1) === AIR && c < level.cols - 12;
    }

    drawProps(ctx, level, c) {
        const x = c * TILE, { theme } = level;
        const sprite = (image, dx, y, scale) => {
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(image, x + dx, y - image.height * scale + 3, image.width * scale, image.height * scale);
            ctx.imageSmoothingEnabled = true;
        };
        this.walkways(level, c).forEach((r, n) => {
            const y = r * TILE;
            if (cellAt(level, c, r) !== SOLID) return;
            const next = cellAt(level, c + 1, r);
            const open = n === 0 || cellAt(level, c, r - 2) === AIR;
            if (next === PUDDLE || next === WIRE) {
                ctx.fillStyle = '#39435a';
                ctx.fillRect(x + 10, y - 34, 4, 34);
                piece(ctx, this.sheet, next === PUDDLE ? 'toxic' : 'volt', x - 4, y - 62, 32, 30);
            } else if (n === 0 && this.hasLamp(level, c)) sprite(sprites().lamp, 0, y, 1.7);
            else if (theme === 'roof' && n === 0 && pick(c, 15) < 0.3 && cellAt(level, c + 1, r) === SOLID && cellAt(level, c + 1, r - 1) === AIR) {
                const roll = pick(c, 16), s = sprites();
                if (roll < 0.25) sprite(s.tank, -6, y, 1.9);
                else if (roll < 0.5) sprite(s.dish, 4, y, 1.5);
                else sprite(s.cooler, 0, y, 1.6);
            } else if (open && pick(c, 11) < 0.16) {
                ctx.globalAlpha = 0.75;
                piece(ctx, this.sheet, ['scrapA', 'scrapB', 'scrapC'][Math.floor(pick(c, 12) * 3)], x + 8, y - 23, 28, 24);
                ctx.globalAlpha = 1;
            }
        });
        // Indoors, tubes of light hang on the wall.
        if ((theme === 'sewer' || theme === 'factory') && c % 8 === 3) {
            const [r] = this.walkways(level, c);
            if (r > 2 && cellAt(level, c, r - 3) === AIR) piece(ctx, this.sheet, 'tubes', x + 8, r * TILE - 138, 34, 38);
        }
    }

    drawLights(ctx, level, c, time) {
        const [r] = this.walkways(level, c), x = c * TILE, y = r * TILE, { theme } = level;
        if (r === undefined || c < 0 || c >= level.cols) return;
        if (this.hasLamp(level, c)) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const beam = ctx.createLinearGradient(0, y - 168, 0, y);
            beam.addColorStop(0, `rgba(${CYAN}, 0.3)`);
            beam.addColorStop(1, `rgba(${CYAN}, 0.03)`);
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(x + 13, y - 167); ctx.lineTo(x + 33, y - 167); ctx.lineTo(x + 92, y); ctx.lineTo(x - 52, y);
            ctx.fill();
            ctx.restore();
            light(ctx, x + 23, y - 166, 42, 30, CYAN, 0.8);
            light(ctx, x + 12, y + 10, 95, 15, CYAN, 0.5);
        } else if ((theme === 'sewer' || theme === 'factory') && c % 8 === 3 && r > 2 && cellAt(level, c, r - 3) === AIR) {
            light(ctx, x + 25, y - 118, 120, 110, theme === 'sewer' ? '70, 200, 160' : AMBER, 0.42);
        } else if (theme === 'street' && cellAt(level, c, r) === SOLID && pick(c, 21) < 0.2) {
            light(ctx, x + 25, y + 11, 40, 8, pick(c, 22) < 0.5 ? PINK : CYAN, 0.35);
        } else if (theme === 'street' && pick(c, 13) < 0.07 && !calm?.matches) {
            for (let i = 0; i < 4; i++) { // steam from a drain
                const age = (time * 0.45 + i / 4 + pick(c, 14)) % 1;
                light(ctx, x + 25 + Math.sin(age * 5 + i) * 10, y - age * 110, 14 + age * 26, 14 + age * 22, '150, 175, 205', 0.22 * (1 - age));
            }
        }
    }

    // Indoors it is darker away from the dog.
    drawGloom(ctx, camera, view, run) {
        const { theme } = run.level;
        if (theme !== 'sewer' && theme !== 'factory') return;
        const x = run.dog.x + 30 - camera.x, y = run.dog.y + 20 - camera.y, far = Math.max(view.width, view.height) * 0.75;
        const dark = ctx.createRadialGradient(x, y, 120, x, y, far);
        dark.addColorStop(0, 'rgba(3, 6, 10, 0)');
        dark.addColorStop(1, `rgba(3, 6, 10, ${theme === 'sewer' ? 0.45 : 0.36})`);
        ctx.fillStyle = dark;
        ctx.fillRect(0, 0, view.width, view.height);
    }

    // In front of everything, in screen coordinates.
    drawRain(ctx, camera, view, time, level) {
        if (calm?.matches || level.theme === 'sewer' || level.theme === 'factory') return;
        const drops = Math.round(view.width * view.height / 5200);
        for (const [depth, speed, length, alpha] of [[0.4, 620, 13, 0.2], [1.1, 980, 24, 0.3]]) {
            ctx.strokeStyle = `rgba(165, 195, 235, ${alpha})`;
            ctx.lineWidth = depth > 1 ? 1.5 : 1;
            ctx.beginPath();
            for (let i = 0; i < drops / 2; i++) {
                const height = view.height + 60;
                const y = (pick(i, 31) * height + time * speed * between(i, 32, 0.85, 1.15)) % height - 30;
                const width = view.width + 60;
                const drift = pick(i, 33) * width - camera.x * depth - y * 0.16;
                const x = ((drift % width) + width) % width - 30;
                ctx.moveTo(x, y);
                ctx.lineTo(x - length * 0.16, y + length);
            }
            ctx.stroke();
        }
        // Splashes on the stone.
        ctx.strokeStyle = 'rgba(190, 215, 245, 0.45)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const beat = Math.floor(time * 7);
        for (let i = 0; i < view.width / 45; i++) {
            const at = camera.x + pick(beat * 40 + i, 41) * view.width, [r] = this.walkways(level, Math.floor(at / TILE));
            if (r === undefined) continue;
            const x = at - camera.x, y = r * TILE + 2 + pick(beat * 40 + i, 42) * 16 - camera.y;
            ctx.moveTo(x - 4, y - 3); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 3);
        }
        ctx.stroke();
    }
}

// How many blocks lie between each block and open air, up to 5.
function depthOf(level) {
    const { cols, rows, grid } = level;
    const depth = new Uint8Array(cols * rows).fill(5);
    let edge = [];
    grid.forEach((type, i) => { if (!isSolid(type) && type !== SECRET) { depth[i] = 0; edge.push(i); } });
    for (let d = 1; d < 5; d++) {
        const next = [];
        for (const i of edge) {
            const c = i % cols;
            for (const n of [c > 0 ? i - 1 : -1, c < cols - 1 ? i + 1 : -1, i - cols, i + cols]) if (depth[n] === 5) { depth[n] = d; next.push(n); }
        }
        edge = next;
    }
    for (let i = 0; i < depth.length; i++) depth[i] = Math.max(0, depth[i] - 1);
    return depth;
}

// The row of the lower bank beside a pit, or null where there is none.
function pitBank(level, c) {
    const open = n => n > 0 && n < level.cols && !isSolid(cellAt(level, n, level.rows - 1));
    if (!open(c)) return null;
    let a = c, b = c;
    while (open(a)) a--;
    while (open(b)) b++;
    const top = n => { let r = level.rows - 1; while (r > 0 && isSolid(cellAt(level, n, r - 1))) r--; return r; };
    return Math.max(top(a), top(b));
}

// Is part of a hidden room close by?
const near = (level, c, r) => {
    for (let dc = -4; dc <= 4; dc++) for (let dr = -2; dr <= 2; dr++) if (cellAt(level, c + dc, r + dr) === SECRET) return true;
    return false;
};

// ── What blocks are made of ─────────────────────────────────────

function bricks(ctx, c, r, x, y, w, colors, mortar) {
    ctx.fillStyle = mortar;
    ctx.fillRect(x, y, w, w);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 2; i++) {
        const id = (c * 2 + i) * 31 + (r * 4 + row) * 7, shift = row % 2 ? 12.5 : 0;
        const a = x + i * 25 + shift, width = Math.min(23, x + w - a);
        ctx.fillStyle = colors[Math.floor(pick(id, 97) * colors.length)];
        ctx.fillRect(a, y + row * 12.5 + 1, width, 10.5);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.fillRect(a, y + row * 12.5 + 1, width, 2);
        if (shift && !i) { ctx.fillStyle = colors[Math.floor(pick(id + 5, 97) * colors.length)]; ctx.fillRect(x, y + row * 12.5 + 1, 10.5, 10.5); }
    }
}

// The front of a building under its roof, with windows.
function facade(ctx, c, r, x, y, w, rock) {
    bricks(ctx, c, r, x, y, w, ['#33293f', '#2e2539', '#382d45'], '#221a2c');
    if (!rock(-1, 0) || !rock(1, 0) || !rock(0, -1) || !rock(0, 1)) return;
    const id = c * 131 + r * 17, lit = pick(id, 98);
    ctx.fillStyle = '#120e1a';
    ctx.fillRect(x + 9, y + 5, 32, 38);
    const glass = ctx.createLinearGradient(0, y, 0, y + 40);
    glass.addColorStop(0, lit < 0.2 ? '#f0b65e' : lit < 0.27 ? '#58c9d2' : '#1d1a2c');
    glass.addColorStop(1, lit < 0.2 ? '#8d4a2c' : lit < 0.27 ? '#1d5f74' : '#15121f');
    ctx.fillStyle = glass;
    ctx.fillRect(x + 12, y + 8, 26, 32);
    ctx.fillStyle = '#120e1a';
    ctx.fillRect(x + 24, y + 8, 2, 32);
    ctx.fillStyle = '#5b5470';
    ctx.fillRect(x + 7, y + 43, 36, 3);
}

function hall(width, height, draw) {
    const canvas = Object.assign(document.createElement('canvas'), { width: width * DETAIL, height: height * DETAIL });
    const ctx = canvas.getContext('2d');
    ctx.scale(DETAIL, DETAIL);
    draw(ctx);
    return { canvas, width, height };
}

const sewerWall = sheet => hall(700, 500, ctx => {
    for (let c = 0; c < 14; c++) for (let r = 0; r < 10; r++) bricks(ctx, c + 40, r, c * TILE, r * TILE, TILE + 0.5, ['#17222b', '#141d26', '#1a2730'], '#0c1219');
    for (const x of [60, 410]) { // arches into the dark
        ctx.fillStyle = '#2a3a3f';
        ctx.beginPath(); ctx.arc(x + 110, 210, 122, Math.PI, 0); ctx.lineTo(x + 232, 440); ctx.lineTo(x - 12, 440); ctx.fill();
        const deep = ctx.createLinearGradient(0, 100, 0, 430);
        deep.addColorStop(0, '#070b0e');
        deep.addColorStop(1, '#0f2420');
        ctx.fillStyle = deep;
        ctx.beginPath(); ctx.arc(x + 110, 210, 104, Math.PI, 0); ctx.lineTo(x + 214, 430); ctx.lineTo(x + 6, 430); ctx.fill();
        light(ctx, x + 110, 420, 130, 70, '50, 190, 110', 0.35);
    }
    for (const x of [318, 352, 672]) for (let y = 0; y < 500; y += 125) piece(ctx, sheet, 'vpipe', x, y, 30, 126);
    for (const x of [120, 500]) piece(ctx, sheet, 'vent', x + 18, 22, 46, 46);
    ctx.fillStyle = 'rgba(6, 12, 16, 0.42)';
    ctx.fillRect(0, 0, 700, 500);
});

const factoryWall = sheet => hall(800, 560, ctx => {
    for (let c = 0; c < 10; c++) for (let r = 0; r < 7; r++) piece(ctx, sheet, pick(c * 9 + r, 99) < 0.7 ? 'panelClean' : 'panelRust', c * 80, r * 80, 80.5, 80.5);
    ctx.fillStyle = 'rgba(10, 12, 22, 0.66)';
    ctx.fillRect(0, 0, 800, 560);
    for (const x of [50, 430]) { // windows to the furnace hall, with drones on the rail
        ctx.fillStyle = '#0c0e17';
        ctx.fillRect(x, 120, 320, 210);
        const fire = ctx.createLinearGradient(0, 130, 0, 320);
        fire.addColorStop(0, '#2a1626');
        fire.addColorStop(0.6, '#7a3222');
        fire.addColorStop(1, '#d9782e');
        ctx.fillStyle = fire;
        ctx.fillRect(x + 10, 130, 300, 190);
        ctx.fillStyle = '#170f19';
        for (let i = 0; i < 7; i++) { const h = between(i + x, 88, 20, 90); ctx.fillRect(x + 14 + i * 43, 320 - h, between(i + x, 89, 16, 34), h); }
        ctx.fillRect(x + 10, 150, 300, 5);
        ctx.imageSmoothingEnabled = false;
        for (let i = 0; i < 4; i++) {
            ctx.fillRect(x + 48 + i * 74, 150, 3, 22);
            ctx.drawImage(sprites().droneOff, x + 20 + i * 74, 164, 60, 46);
        }
        ctx.imageSmoothingEnabled = true;
        ctx.fillStyle = '#0c0e17';
        for (const bar of [105, 210]) ctx.fillRect(x + bar, 120, 8, 210);
        light(ctx, x + 160, 300, 220, 130, AMBER, 0.3);
    }
    piece(ctx, sheet, 'under', 380, 360, 200, 200);
    for (const y of [20, 380, 470]) for (let x = 0; x < 800; x += 100) piece(ctx, sheet, 'tubeDark', x, y, 100.5, 46);
    ctx.fillStyle = 'rgba(10, 10, 20, 0.36)';
    ctx.fillRect(0, 0, 800, 560);
});

// ── Buildings ───────────────────────────────────────────────────

function building(n, sheet, allSigns) {
    const columns = 4 + Math.floor(pick(n, 50) * 4), floors = 3 + Math.floor(pick(n, 51) * 4);
    const cell = 46, floor = 58, shop = 118;
    const width = columns * cell + 24, roof = 46, height = roof + floors * floor + shop;
    const canvas = Object.assign(document.createElement('canvas'), { width: Math.ceil(width * DETAIL), height: Math.ceil(height * DETAIL) });
    const ctx = canvas.getContext('2d');
    ctx.scale(DETAIL, DETAIL);
    const rect = (color, x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, Math.round(w / 2) * 2, Math.round(h / 2) * 2); };
    const [wall, shade, edge] = [['#232b3d', '#1a2030', '#3b475f'], ['#2b2836', '#201d29', '#4a4359'], ['#22303a', '#18232b', '#3b5260']][n % 3];

    // Wall with worn courses of brick, and a roof that time has broken.
    rect(wall, 0, roof, width, height - roof);
    for (let i = 0; i < width / 10; i++) {
        const rise = between(n * 100 + i, 52, 0, pick(n, 53) < 0.5 ? 26 : 8);
        rect(wall, i * 10, roof - rise, 10, rise + 2);
        rect(edge, i * 10, roof - rise, 10, 2);
    }
    for (let i = 0; i < floors * columns * 6; i++) {
        rect(pick(n * 1000 + i, 54) < 0.7 ? shade : edge, pick(n * 1000 + i, 55) * width, roof + pick(n * 1000 + i, 56) * (height - roof), between(n * 1000 + i, 57, 6, 16), 2);
    }
    rect(edge, 0, roof, 2, height - roof);
    rect(shade, width - 10, roof, 10, height - roof);
    // Aerials
    for (let i = 0; i < 2; i++) {
        const x = between(n * 7 + i, 58, 20, width - 20), h = between(n * 7 + i, 59, 16, 40);
        rect('#151a28', x, roof - h, 2, h);
        rect('#151a28', x - 6, roof - h + 6, 14, 2);
    }

    for (let f = 0; f < floors; f++) {
        const y = roof + 12 + f * floor;
        rect(shade, 0, y + 44, width, 4);
        rect(edge, 0, y + 42, width, 2);
        for (let c = 0; c < columns; c++) {
            const id = n * 400 + f * 20 + c, x = 16 + c * cell, roll = pick(id, 60);
            rect('#0d111c', x - 2, y - 2, 30, 38);
            if (roll < 0.17 || (roll > 0.94)) {
                const warm = roll < 0.17;
                const glass = ctx.createLinearGradient(0, y, 0, y + 34);
                glass.addColorStop(0, warm ? '#f0b65e' : '#58c9d2');
                glass.addColorStop(1, warm ? '#8d4a2c' : '#1d5f74');
                ctx.fillStyle = glass;
                ctx.fillRect(x, y, 26, 34);
                if (pick(id, 61) < 0.35) for (let b = 0; b < 5; b++) rect('rgba(30, 20, 30, 0.55)', x, y + b * 6, 26, 2);
                else if (pick(id, 61) < 0.6) { // somebody is home
                    rect('#2a1a24', x + 8, y + 16, 10, 18);
                    rect('#2a1a24', x + 10, y + 8, 6, 8);
                } else { rect('rgba(120, 40, 50, 0.7)', x, y, 6, 34); rect('rgba(120, 40, 50, 0.7)', x + 20, y, 6, 34); }
                light(ctx, x + 13, y + 17, 34, 36, warm ? AMBER : CYAN, 0.28);
            } else {
                rect('#121827', x, y, 26, 34);
                rect('#1c2539', x + 2, y + 2, 8, 30);
                if (roll > 0.8) { rect('#4b4238', x - 2, y + 6, 30, 6); rect('#3b342d', x - 2, y + 20, 30, 6); } // boarded up
            }
            rect('#0d111c', x + 12, y, 2, 34);
            if (pick(id, 62) < 0.14) { // air conditioner
                rect('#4b566c', x + 2, y + 34, 22, 14);
                rect('#1b2232', x + 6, y + 36, 10, 10);
            }
        }
    }
    const pipeX = width - 24;
    for (let y = roof + 8; y < height - shop; y += 88) piece(ctx, sheet, 'vpipe', pipeX, y, 18, 89);

    // Ground floor: a lit shop front or a shutter, and a door.
    const y = height - shop;
    rect(shade, 0, y, width, shop);
    rect(edge, 0, y, width, 4);
    if (pick(n, 70) < 0.6) {
        const warm = pick(n, 71) < 0.6, w = width - 100;
        const glass = ctx.createLinearGradient(0, y + 30, 0, y + 100);
        glass.addColorStop(0, warm ? '#d99a4c' : '#3aa7b5');
        glass.addColorStop(1, warm ? '#4b2a24' : '#15384a');
        rect('#0b0e18', 12, y + 26, w, 78);
        ctx.fillStyle = glass;
        ctx.fillRect(16, y + 30, w - 8, 70);
        for (let i = 0; i < w / 20 - 1; i++) { // goods in the window
            const h = between(n * 50 + i, 72, 10, 30);
            rect('rgba(20, 14, 26, 0.85)', 22 + i * 20, y + 100 - h, between(n * 50 + i, 73, 8, 16), h);
        }
        rect('#0b0e18', 12 + w / 2, y + 28, 4, 74);
        for (let i = 0; i < w / 14; i++) rect(i % 2 ? (warm ? '#7c2f3a' : '#235a6b') : '#a9a7a8', 10 + i * 14, y + 16, 14, 12); // awning
        rect('rgba(0, 0, 0, 0.45)', 10, y + 24, w + 6, 4);
        light(ctx, 12 + w / 2, y + 66, w * 0.7, 70, warm ? AMBER : CYAN, 0.3);
    } else piece(ctx, sheet, 'shutter', 12, y + 12, width - 92, 104);
    piece(ctx, sheet, 'door', width - 70, y + 14, 48, 104);

    // Push the whole block back into the night, so Hermes stands out.
    ctx.globalCompositeOperation = 'source-atop';
    const night = ctx.createLinearGradient(0, 0, 0, height);
    night.addColorStop(0, 'rgba(12, 16, 32, 0.3)');
    night.addColorStop(1, 'rgba(12, 16, 32, 0.5)');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, width, height);

    const placed = [];
    const main = allSigns[n % allSigns.length], second = allSigns[(n + 5) % allSigns.length];
    for (const [sign, high] of [[main, 1], [second, 0]]) {
        const w = sign.w - sign.pad * 2, h = sign.h - sign.pad * 2, upright = h > w;
        if (w > width - 10) continue;
        placed.push(upright
            ? { sign, x: high ? -10 : width - w - 4, y: roof + 20 }
            : { sign, x: high ? (width - w) / 2 - 10 : 8, y: high ? y - 20 : roof + floor - 12 });
        // Two signs never share a spot.
        const [a, b] = placed;
        if (b && !(b.sign.h > b.sign.w) && a.sign.h > a.sign.w) b.x = width - w - 6;
    }
    placed.forEach((s, i) => { s.faulty = pick(n * 3 + i, 80) < 0.35; });
    return { canvas, width, height, signs: placed };
}
