// The world around Hermes, from the far city to the rain in front of it.
import { PIT, GROUND, PUDDLE, WIRE, TILE, FLOOR_Y, LEVEL_TILES } from './run.mjs';
import { piece, light, signs, sprites, CYAN, PINK, AMBER, GREEN } from './art.mjs';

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

const calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');

export class Scenery {
    constructor(city, sheet) {
        this.city = city;
        this.sheet = sheet;
        this.blocks = null;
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

    // Everything behind the street. Coordinates are those of the screen.
    drawBehind(ctx, camera, view, time) {
        this.prepare();
        const ground = FLOOR_Y - camera.y;
        ctx.fillStyle = '#0d111d';
        ctx.fillRect(0, 0, view.width, view.height);
        if (this.city.complete && this.city.naturalWidth) {
            const scale = Math.max(0.66, (view.height - 60) / 1024);
            const w = this.city.naturalWidth * scale, h = 1024 * scale;
            const y = ground + 70 - h + (view.bottom - view.height - camera.y) * 0.1;
            for (let x = -(camera.x * 0.15) % w; x < view.width; x += w) ctx.drawImage(this.city, x, y, w + 0.5, h);
            // Now and then lightning brightens the sky.
            const storm = time % 11;
            if (!calm?.matches && (storm < 0.08 || (storm > 0.16 && storm < 0.4))) {
                light(ctx, view.width * between(Math.floor(time / 11), 5, 0.1, 0.9), y + h * 0.18, view.width * 0.6, h * 0.35, '150, 180, 255', storm < 0.08 ? 0.5 : (0.4 - storm) * 1.6);
            }
        }
        this.mist(ctx, view, ground - 260, ground, 'rgba(70, 92, 130, 0)', 'rgba(70, 92, 130, 0.3)');
        if (!this.blocks) return;
        const shift = camera.x * BLOCK_DEPTH;
        for (let row = Math.floor(shift / this.rowWidth); row * this.rowWidth < shift + view.width; row++) {
            this.blocks.forEach((block, i) => {
                const x = row * this.rowWidth + block.x - shift;
                if (x > view.width + 60 || x + block.width < -60) return;
                const y = ground - block.height;
                ctx.drawImage(block.canvas, x, y, block.width, block.height);
                block.signs.forEach(({ sign, x: sx, y: sy, faulty }, n) => {
                    const beat = Math.sin(time * 23 + i) + Math.sin(time * 7.3 + n);
                    ctx.globalAlpha = faulty && !calm?.matches && beat > 1.2 ? 0.35 : 0.95;
                    ctx.drawImage(sign.canvas, x + sx - sign.pad, y + sy - sign.pad, sign.w, sign.h);
                    ctx.globalAlpha = 1;
                });
            });
        }
        this.mist(ctx, view, ground - 130, ground, 'rgba(38, 54, 88, 0)', 'rgba(38, 54, 88, 0.5)');
    }

    mist(ctx, view, top, bottom, from, to) {
        const fade = ctx.createLinearGradient(0, top, 0, bottom);
        fade.addColorStop(0, from);
        fade.addColorStop(1, to);
        ctx.fillStyle = fade;
        ctx.fillRect(0, top, view.width, bottom - top);
    }

    // The street itself, in world coordinates.
    drawStreet(ctx, tiles, camera, view, time) {
        if (!this.blocks) return;
        const first = Math.max(0, Math.floor(camera.x / TILE) - 3), last = Math.min(LEVEL_TILES, Math.ceil((camera.x + view.width) / TILE) + 3);
        const bottom = Math.max(camera.y + view.height, FLOOR_Y + 110);
        for (let c = first; c < last; c++) this.drawProps(ctx, tiles, c, time);

        // What lies under the street: pipes, in one continuous picture.
        const under = 256;
        for (let y = FLOOR_Y + 30; y < bottom; y += under) {
            for (let x = Math.floor(camera.x / under) * under; x < camera.x + view.width; x += under) piece(ctx, this.sheet, 'under', x, y, under + 0.5, under + 0.5);
        }
        const deep = ctx.createLinearGradient(0, FLOOR_Y + 30, 0, FLOOR_Y + 300);
        deep.addColorStop(0, 'rgba(7, 9, 18, 0.5)');
        deep.addColorStop(1, 'rgba(7, 9, 18, 0.93)');
        ctx.fillStyle = deep;
        ctx.fillRect(camera.x, FLOOR_Y + 30, view.width, bottom - FLOOR_Y - 30);

        for (let c = first; c < last; c++) {
            const x = c * TILE;
            if (tiles[c] === PIT) this.drawPit(ctx, tiles, c, bottom);
            else if (tiles[c] === PUDDLE) this.drawPuddle(ctx, x, time, c);
            else {
                this.drawSlab(ctx, tiles, c);
                if (tiles[c] === WIRE) this.drawWire(ctx, x, time, c);
            }
        }
        // Wet stone: the lamps and the fire shine back from it.
        for (let c = first; c < last; c++) {
            if (hasLamp(tiles, c)) light(ctx, c * TILE + 12, FLOOR_Y + 10, 95, 15, CYAN, 0.5);
            else if (tiles[c] === GROUND && pick(c, 21) < 0.2) light(ctx, c * TILE + 25, FLOOR_Y + 11, 40, 8, pick(c, 22) < 0.5 ? PINK : CYAN, 0.35);
        }
    }

    drawSlab(ctx, tiles, c) {
        const beside = tiles[c - 1] === PIT || tiles[c + 1] === PIT;
        const roll = pick(c, 1);
        const name = tiles[c] === WIRE ? 'slabHole' : beside ? 'slabCrack' : roll < 0.35 ? 'slabA' : roll < 0.65 ? 'slabB' : roll < 0.8 ? 'slabRust' : roll < 0.95 ? 'slabWorn' : 'slabCrack';
        piece(ctx, this.sheet, name, c * TILE, FLOOR_Y - 2, TILE + 0.5, 46);
    }

    drawPit(ctx, tiles, c, bottom) {
        const x = c * TILE, y = FLOOR_Y - 2;
        ctx.fillStyle = '#05060c';
        ctx.fillRect(x, y, TILE + 0.5, bottom - y);
        let start = c;
        while (tiles[start - 1] === PIT) start--;
        const across = (c - start) / 3;
        ctx.globalAlpha = 0.5;
        piece(ctx, this.sheet, 'rubble', x, y + 14, TILE + 0.5, 150, [across, 0, 1 / 3, 1]);
        ctx.globalAlpha = 1;
        const dark = ctx.createLinearGradient(0, y, 0, y + 160);
        dark.addColorStop(0, 'rgba(4, 5, 10, 0.25)');
        dark.addColorStop(1, 'rgba(4, 5, 10, 1)');
        ctx.fillStyle = dark;
        ctx.fillRect(x, y, TILE + 0.5, bottom - y);
        // Broken edges, with warning paint so the drop is easy to see.
        for (const side of [-1, 1]) {
            if (tiles[c + side] === PIT) continue;
            const edge = side < 0 ? x : x + TILE;
            ctx.fillStyle = '#2b3345';
            for (let i = 0; i < 9; i++) {
                const reach = between(c * 9 + i, side + 3, 2, 9);
                ctx.fillRect(side < 0 ? edge : edge - reach, y + 4 + i * 5, reach, 5);
            }
            for (let i = 0; i < 4; i++) {
                ctx.fillStyle = i % 2 ? '#16130d' : '#f2b632';
                ctx.fillRect(side < 0 ? edge - 8 * (i + 1) : edge + 8 * i, y, 8, 5);
            }
        }
    }

    drawPuddle(ctx, x, time, c) {
        const y = FLOOR_Y;
        ctx.fillStyle = '#10141f';
        ctx.fillRect(x, y - 2, TILE + 0.5, 48);
        const wave = Math.sin(time * 3 + c) * 1.5;
        piece(ctx, this.sheet, 'sludge', x + 3, y + 2 + wave, TILE - 6, 44 - wave, [0, 0.16, 1, 0.84]);
        const depth = ctx.createLinearGradient(0, y, 0, y + 46);
        depth.addColorStop(0, 'rgba(4, 20, 14, 0)');
        depth.addColorStop(1, 'rgba(4, 20, 14, 0.75)');
        ctx.fillStyle = depth;
        ctx.fillRect(x + 3, y, TILE - 6, 46);
        ctx.fillStyle = '#3a4459';
        ctx.fillRect(x, y - 2, 4, 48);
        ctx.fillRect(x + TILE - 4, y - 2, 4, 48);
        ctx.fillStyle = '#8fa3b8';
        ctx.fillRect(x, y - 2, 4, 3);
        ctx.fillRect(x + TILE - 4, y - 2, 4, 3);
        light(ctx, x + 25, y + 2, 62, 46, GREEN, 0.42 + Math.sin(time * 2 + c) * 0.08);
    }

    drawWire(ctx, x, time, c) {
        const name = pick(c, 2) < 0.5 ? 'wireA' : 'wireB';
        const surge = Math.sin(time * 9 + c * 2) + Math.sin(time * 23 + c);
        light(ctx, x + 25, FLOOR_Y - 30, 62, 56, '90, 170, 255', surge > 0.6 && !calm?.matches ? 0.85 : 0.55);
        ctx.save();
        ctx.translate(x + 25, FLOOR_Y + 14);
        ctx.rotate(Math.sin(time * 5 + c) * 0.04);
        ctx.scale(1, -1);
        piece(ctx, this.sheet, name, -26, 0, 52, 70);
        ctx.globalCompositeOperation = 'lighter'; // once more, to lift it out of the dark
        piece(ctx, this.sheet, name, -26, 0, 52, 70);
        ctx.restore();
        for (const [color, width] of [['rgba(90, 170, 255, 0.55)', 6], ['#eaf8ff', 2]]) {
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.beginPath();
            ctx.moveTo(x + 6, FLOOR_Y - 40);
            const step = calm?.matches ? 0 : Math.floor(time * 14);
            for (let i = 1; i < 5; i++) ctx.lineTo(x + 6 + i * 9, FLOOR_Y - 40 + between(step * 5 + i, c, -10, 12));
            ctx.stroke();
        }
    }

    // Lamps, warning signs and scrap. They stand behind Hermes and never hurt.
    drawProps(ctx, tiles, c, time) {
        const x = c * TILE;
        if (tiles[c] !== GROUND) return;
        const next = tiles[c + 1];
        if (next === PUDDLE || next === WIRE) {
            ctx.fillStyle = '#39435a';
            ctx.fillRect(x + 10, FLOOR_Y - 34, 4, 34);
            piece(ctx, this.sheet, next === PUDDLE ? 'toxic' : 'volt', x - 4, FLOOR_Y - 62, 32, 30);
        } else if (hasLamp(tiles, c)) {
            const { lamp } = sprites();
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(lamp, x, FLOOR_Y - 185, lamp.width * 1.7, lamp.height * 1.7);
            ctx.imageSmoothingEnabled = true;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const beam = ctx.createLinearGradient(0, FLOOR_Y - 168, 0, FLOOR_Y);
            beam.addColorStop(0, `rgba(${CYAN}, 0.3)`);
            beam.addColorStop(1, `rgba(${CYAN}, 0.03)`);
            ctx.fillStyle = beam;
            ctx.beginPath();
            ctx.moveTo(x + 13, FLOOR_Y - 167);
            ctx.lineTo(x + 33, FLOOR_Y - 167);
            ctx.lineTo(x + 92, FLOOR_Y);
            ctx.lineTo(x - 52, FLOOR_Y);
            ctx.fill();
            ctx.restore();
            light(ctx, x + 23, FLOOR_Y - 166, 42, 30, CYAN, 0.8);
        } else if (pick(c, 11) < 0.16) {
            const name = ['scrapA', 'scrapB', 'scrapC'][Math.floor(pick(c, 12) * 3)];
            ctx.globalAlpha = 0.75;
            piece(ctx, this.sheet, name, x + 8, FLOOR_Y - 23, 28, 24);
            ctx.globalAlpha = 1;
        } else if (pick(c, 13) < 0.07 && !calm?.matches) {
            for (let i = 0; i < 4; i++) { // steam from a drain
                const age = (time * 0.45 + i / 4 + pick(c, 14)) % 1;
                light(ctx, x + 25 + Math.sin(age * 5 + i) * 10, FLOOR_Y - age * 110, 14 + age * 26, 14 + age * 22, '150, 175, 205', 0.22 * (1 - age));
            }
        }
    }

    drawPipe(ctx, p) {
        // A thin frame carries every pipe, so it does not float.
        ctx.fillStyle = '#1b2232';
        for (const x of [p.x + 14, p.x + p.width - 20]) {
            ctx.fillRect(x, p.y + 20, 6, FLOOR_Y - p.y - 20);
            ctx.fillStyle = '#2d374c';
            ctx.fillRect(x, p.y + 20, 2, FLOOR_Y - p.y - 20);
            ctx.fillStyle = '#1b2232';
        }
        const parts = Math.round(p.width / 62), w = p.width / parts;
        for (let i = 0; i < parts; i++) {
            const name = parts > 2 && i === 1 && pick(Math.round(p.x), 3) < 0.5 ? 'tubeValve' : 'tube';
            const [height, top] = name === 'tube' ? [30, 0] : [34, -3];
            piece(ctx, this.sheet, name, p.x + i * w, p.y + top, w + 0.5, height);
            if (name === 'tube') light(ctx, p.x + (i + 0.5) * w, p.y + 15, w * 0.6, 26, CYAN, 0.45);
        }
    }

    // In front of everything, in screen coordinates.
    drawRain(ctx, camera, view, time) {
        if (calm?.matches) return;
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
            const x = pick(beat * 40 + i, 41) * view.width, y = FLOOR_Y + 2 + pick(beat * 40 + i, 42) * 16 - camera.y;
            ctx.moveTo(x - 4, y - 3); ctx.lineTo(x, y); ctx.lineTo(x + 4, y - 3);
        }
        ctx.stroke();
    }
}

const hasLamp = (tiles, c) => c % 9 === 4 && tiles[c] === GROUND && tiles[c + 1] === GROUND && c < LEVEL_TILES - 8;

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
